import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

const router = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn() }))
vi.mock("next/navigation", () => ({ useRouter: () => router }))
const manage = vi.hoisted(() => ({ saveCourseAction: vi.fn() }))
vi.mock("@/actions/manageCourses", () => manage)

import CourseForm from "./CourseForm"

const categories = [{ id: "cat-1", label: "Web" }]

function fill(label: RegExp, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

function fillAll() {
  fill(/^Title/, "Intro to React")
  fill(/^Subtitle/, "Components and hooks")
  fill(/^Description/, "Learn React from scratch.")
  fill(/^Prerequisites/, "JavaScript basics")
  fill(/^Who is this course for/, "Beginners")
  fill(/^Category/, "cat-1")
  fill(/^Price \(USD\)/, "49")
  fill(/^Thumbnail URL/, "https://example.com/thumb.png")
  fill(/^Promo video/, "https://www.youtube.com/watch?v=abcdefghijk")
}

beforeEach(() => {
  manage.saveCourseAction.mockReset()
  router.replace.mockReset()
})

describe("CourseForm", () => {
  it("requires every field and does not call the API while one is missing", () => {
    render(<CourseForm categories={categories} isAdmin={false} />)
    fireEvent.click(screen.getByRole("button", { name: /create course/i }))

    expect(screen.getByRole("alert")).toHaveTextContent("Please fill in all the required fields.")
    expect(screen.getAllByText("This field is required.").length).toBeGreaterThanOrEqual(7)
    expect(screen.getByText(/Add a thumbnail/)).toBeInTheDocument()
    expect(manage.saveCourseAction).not.toHaveBeenCalled()
  })

  it("treats whitespace as empty", () => {
    render(<CourseForm categories={categories} isAdmin={false} />)
    fillAll()
    fill(/^Subtitle/, "   ")
    fireEvent.click(screen.getByRole("button", { name: /create course/i }))

    expect(screen.getByText("This field is required.")).toBeInTheDocument()
    expect(manage.saveCourseAction).not.toHaveBeenCalled()
  })

  it("confirms the creation at once, then opens the course editor", async () => {
    manage.saveCourseAction.mockResolvedValue({ ok: true, message: "Course created.", createdSlug: "intro-to-react" })
    render(<CourseForm categories={categories} isAdmin={false} />)
    fillAll()
    fireEvent.click(screen.getByRole("button", { name: /create course/i }))

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Course created."))
    expect(router.replace).toHaveBeenCalledWith("/dashboard/manage-courses/intro-to-react?created=1")
    expect(screen.queryByRole("button", { name: /create course/i })).not.toBeInTheDocument()
  })
})
