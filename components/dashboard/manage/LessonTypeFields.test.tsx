import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const manage = vi.hoisted(() => ({ getLessonLabOptions: vi.fn() }))
vi.mock("@/actions/manageCourses", () => manage)
vi.mock("@/actions/manageQuizzes", () => ({ getManagedQuiz: vi.fn(), saveQuizAction: vi.fn() }))
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }))

import type { CatalogLesson } from "@/actions/catalog"
import LessonTypeFields from "./LessonTypeFields"

function renderForm(lesson?: CatalogLesson) {
  render(
    <form aria-label="lesson">
      <select name="lesson_type" defaultValue={lesson?.lesson_type ?? "VIDEO"} aria-label="Lesson type">
        <option value="VIDEO">Video</option>
        <option value="ARTICLE">Article</option>
        <option value="QUIZ">Quiz</option>
        <option value="LAB">Lab</option>
      </select>
      <LessonTypeFields lesson={lesson} />
    </form>
  )
  return screen.getByRole("form", { name: "lesson" }) as HTMLFormElement
}

// Fenêtre du quiz rendue dans document.body (portail) : démonter React avant que vitest-setup vide la page
afterEach(cleanup)

const changeType = (value: string) =>
  fireEvent.change(screen.getByLabelText("Lesson type"), { target: { value } })

beforeEach(() => {
  manage.getLessonLabOptions.mockReset().mockResolvedValue([
    { id: "lab-1", slug: "lists", title: "Lists", language: "python" },
  ])
})

describe("LessonTypeFields", () => {
  it("adds nothing to a video lesson form", () => {
    const form = renderForm()
    const data = new FormData(form)
    expect(data.has("content")).toBe(false)
    expect(data.has("lab")).toBe(false)
  })

  it("shows the text field for an article", () => {
    const form = renderForm()
    changeType("ARTICLE")
    fireEvent.change(screen.getByLabelText("Lesson text"), { target: { value: "Hello" } })
    expect(new FormData(form).get("content")).toBe("Hello")
  })

  it("lists published labs for a lab lesson and keeps the current lab selected", async () => {
    const lesson = {
      id: "l1", title: "Practice", slug: null, description: "", lesson_type: "LAB", duration_in_minutes: 0,
      order: 1, is_preview: false, is_published: true, video: null, lab: "lab-1",
      lab_details: { id: "lab-1", slug: "lists", title: "Lists", language: "python" },
    } satisfies CatalogLesson
    const form = renderForm(lesson)
    const select = await screen.findByLabelText("Practice lab")
    expect(select).toHaveValue("lab-1")
    expect(new FormData(form).get("lab")).toBe("lab-1")
    expect(manage.getLessonLabOptions).toHaveBeenCalledTimes(1)
  })

  it("tells a new quiz lesson that the quiz editor opens once it is added", () => {
    renderForm()
    changeType("QUIZ")
    expect(screen.getByText(/the quiz editor then opens/i)).toBeInTheDocument()
  })

  it("shows the Create quiz button inside a saved quiz lesson", () => {
    renderForm({
      id: "l-quiz", title: "Checkpoint", slug: "checkpoint", description: "", lesson_type: "QUIZ", duration_in_minutes: 5,
      order: 1, is_preview: false, is_published: true, video: null, quiz: null,
    })
    fireEvent.click(screen.getByRole("button", { name: /create quiz/i }))
    expect(screen.getByRole("dialog", { name: "Quiz of Checkpoint" })).toBeInTheDocument()
    expect(screen.getByLabelText("Question 1 statement")).toBeInTheDocument()
  })
})
