import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import PublishIssues from "./PublishIssues"

describe("PublishIssues", () => {
  it("warns that a broken published course is hidden from learners", () => {
    render(<PublishIssues status="published" issues={["Add a lesson first to these modules: Data structures."]} />)
    expect(screen.getByRole("note")).toHaveTextContent(
      "Hidden from learners: Add a lesson first to these modules: Data structures.",
    )
  })

  it("warns that a draft is not ready to publish", () => {
    render(<PublishIssues status="draft" issues={["Add at least one module with a lesson before publishing this course."]} />)
    expect(screen.getByRole("note")).toHaveTextContent("Not ready to publish: Add at least one module")
  })

  it("shows nothing for a complete course or an older API without the field", () => {
    const { container, rerender } = render(<PublishIssues status="published" issues={[]} />)
    expect(container).toBeEmptyDOMElement()
    rerender(<PublishIssues status="published" />)
    expect(container).toBeEmptyDOMElement()
  })
})
