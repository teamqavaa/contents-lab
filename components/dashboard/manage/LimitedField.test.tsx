import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { LimitedInput, LimitedTextarea } from "./LimitedField"

describe("LimitedField counter", () => {
  it("shows the limit in characters for a long text", () => {
    render(<LimitedTextarea name="prerequisites" aria-label="Prerequisites" maxLength={2000} />)
    expect(screen.getByText("0 / 2,000 characters")).toBeInTheDocument()
    fireEvent.input(screen.getByLabelText("Prerequisites"), { target: { value: "Basic Python" } })
    expect(screen.getByText("12 / 2,000 characters")).toBeInTheDocument()
  })

  it("shows the limit in characters for a short text", () => {
    render(<LimitedInput name="title" aria-label="Title" maxLength={120} defaultValue="Python" />)
    expect(screen.getByText("6 / 120 characters")).toBeInTheDocument()
  })
})
