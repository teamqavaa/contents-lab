import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

const router = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn() }))
vi.mock("next/navigation", () => ({ useRouter: () => router }))
const manage = vi.hoisted(() => ({ saveCourseAction: vi.fn() }))
vi.mock("@/actions/manageCourses", () => manage)

import type { CatalogCourse } from "@/actions/catalog"
import { hasUnsavedChanges } from "@/lib/useUnsavedChanges"
import CourseForm from "./CourseForm"

const categories = [{ id: "cat-1", label: "Web" }]
const savedCourse = {
  slug: "intro-to-react", title: "Intro to React", subtitle: "Components and hooks", description: "Learn React.",
  prerequisites: "JavaScript basics", target_audience: "Beginners", category_details: { id: "cat-1", name: "Web" },
  level: "beginner", language: "english", price: "49.00", discount_price: "0.00", status: "draft",
  thumbnail: "https://example.com/thumb.png", promo_video_url: "https://www.youtube.com/watch?v=abcdefghijk",
} as unknown as CatalogCourse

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

  it("removes the thumbnail of an existing course and saves without it", async () => {
    manage.saveCourseAction.mockResolvedValue({ ok: true, message: "Course saved.", thumbnail: null })
    render(<CourseForm course={savedCourse} categories={categories} isAdmin={false} />)
    expect(screen.getByAltText("Thumbnail preview")).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "Remove thumbnail" }))

    expect(screen.queryByAltText("Thumbnail preview")).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Remove thumbnail" })).not.toBeInTheDocument()
    expect(hasUnsavedChanges()).toBe(true)

    fireEvent.click(screen.getByRole("button", { name: /save changes/i }))
    await waitFor(() => expect(manage.saveCourseAction).toHaveBeenCalled())
    expect(manage.saveCourseAction.mock.calls[0][1].get("thumbnail")).toBe("")
  })

  it("removes the thumbnail after a refused file without keeping its error", async () => {
    manage.saveCourseAction.mockResolvedValue({ ok: true, message: "Course saved.", thumbnail: null })
    render(<CourseForm course={savedCourse} categories={categories} isAdmin={false} />)
    const input = screen.getByLabelText(/^Or upload a thumbnail/)
    fireEvent.change(input, { target: { files: [new File(["text"], "notes.txt", { type: "text/plain" })] } })
    expect(input).toHaveAttribute("aria-invalid", "true")

    fireEvent.click(screen.getByRole("button", { name: "Remove thumbnail" }))
    expect(input).not.toHaveAttribute("aria-invalid")
    fireEvent.click(screen.getByRole("button", { name: /save changes/i }))
    await waitFor(() => expect(manage.saveCourseAction).toHaveBeenCalled())
  })

  it("hides the old preview when the thumbnail URL is cleared by hand", () => {
    render(<CourseForm course={savedCourse} categories={categories} isAdmin={false} />)
    fireEvent.input(screen.getByLabelText(/^Thumbnail URL/), { target: { value: "" } })
    expect(screen.queryByAltText("Thumbnail preview")).not.toBeInTheDocument()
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
