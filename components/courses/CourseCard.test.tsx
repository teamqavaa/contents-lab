import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

vi.mock("@/components/media/CoverImage", () => ({ default: () => null }))
vi.mock("./AddToCartButton", () => ({ default: () => null }))

import CourseCard from "./CourseCard"

const course = {
  id: "c1", title: "Python", subtitle: "", description: "", image: "", duration: "2h", lessonsCount: 4,
  rating: 4.5, price: 0, level: "beginner", slug: "python",
}
const progress = { percentage: 50, completedLessons: 2, totalLessons: 4, href: "/course/python/learn" }

describe("CourseCard in progress mode", () => {
  it("links to the player for an available course", () => {
    render(<CourseCard course={course} progress={progress} />)
    expect(screen.getByRole("link", { name: "Continue" })).toHaveAttribute("href", "/course/python/learn")
  })

  it("shows a suspended badge instead of the resume button", () => {
    render(<CourseCard course={course} progress={{ ...progress, suspended: true }} />)
    expect(screen.getByRole("status")).toHaveTextContent("Temporarily suspendedPlease check back later.")
    expect(screen.queryByRole("link", { name: "Continue" })).not.toBeInTheDocument()
  })
})
