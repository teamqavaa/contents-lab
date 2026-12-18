import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"

import type { CatalogLesson } from "@/actions/catalog"
import LessonPreview from "./LessonPreview"

// La fenêtre est rendue dans document.body (portail) : démonter React avant que vitest-setup vide la page
afterEach(cleanup)

const base: CatalogLesson = {
  id: "l1", title: "How Websites Work", slug: "how-websites-work", description: "Requests and responses.",
  lesson_type: "VIDEO", duration_in_minutes: 8, order: 1, is_preview: true, is_published: true,
  video: { id: "v1", title: "How Websites Work", provider: "YOUTUBE", video_url: "https://www.youtube.com/watch?v=abcdefghijk" },
}

function open(lesson: CatalogLesson, audience: "manager" | "public" = "manager") {
  render(<LessonPreview lesson={lesson} audience={audience} />)
  fireEvent.click(screen.getByRole("button", { name: `Preview lesson "${lesson.title}"` }))
  return screen.getByRole("dialog", { name: lesson.title })
}

describe("LessonPreview", () => {
  it("opens the video of the lesson in an embeddable player", () => {
    const dialog = open(base)
    const frame = dialog.querySelector("iframe")!
    expect(frame.src).toBe("https://www.youtube-nocookie.com/embed/abcdefghijk?rel=0&modestbranding=1&playsinline=1")
    expect(dialog).toHaveTextContent("Requests and responses.")
  })

  it("shows the text of an article lesson", () => {
    const dialog = open({ ...base, lesson_type: "ARTICLE", video: null, content: "HTTP is a protocol." })
    expect(dialog).toHaveTextContent("HTTP is a protocol.")
    expect(dialog.querySelector("iframe")).toBeNull()
  })

  it("says when a video lesson has no video yet", () => {
    expect(open({ ...base, video: null })).toHaveTextContent("No video has been added to this lesson yet.")
  })

  it("closes with Escape and the close button", () => {
    open(base)
    fireEvent.keyDown(document, { key: "Escape" })
    expect(screen.queryByRole("dialog")).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: /preview lesson/i }))
    fireEvent.click(screen.getByRole("button", { name: "Close preview" }))
    expect(screen.queryByRole("dialog")).toBeNull()
  })

  it("does not link to a course lab or list attachments on the public page", () => {
    const lesson: CatalogLesson = {
      ...base, lesson_type: "LAB", video: null,
      lab_details: { id: "lab1", slug: "dom-lab", title: "DOM lab", language: "javascript" },
      resources: [{ id: "r1", title: "Slides", resource_type: "PDF", file: "https://x/slides.pdf", external_url: null, is_published: true }],
    }
    const dialog = open(lesson, "public")
    expect(dialog).toHaveTextContent("DOM lab")
    expect(screen.queryByRole("link", { name: "Open the lab" })).toBeNull()
    expect(dialog).not.toHaveTextContent("Slides")
  })
})
