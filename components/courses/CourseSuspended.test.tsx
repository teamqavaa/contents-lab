import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import CourseSuspended from "./CourseSuspended"

describe("CourseSuspended", () => {
  it("tells the learner the course is suspended and links back to the dashboard", () => {
    render(<CourseSuspended />)
    expect(screen.getByRole("heading", { name: "Course temporarily suspended" })).toBeInTheDocument()
    expect(screen.getByText("Please check back later.")).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Back to my dashboard" })).toHaveAttribute("href", "/dashboard")
  })
})
