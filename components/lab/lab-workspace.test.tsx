import { beforeEach, describe, expect, it, vi } from "vitest"
import type { ReactNode } from "react"
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { testLabs } from "@/lib/lab/test-fixtures"

const {
  saveLabSession,
  executeLab,
  getLabSession,
  sendLabHeartbeat,
  completeLab,
  uncompleteLab,
  resetLabSession,
  runLabChecks,
} = vi.hoisted(() => ({
  saveLabSession: vi.fn(),
  executeLab: vi.fn(),
  getLabSession: vi.fn(),
  sendLabHeartbeat: vi.fn(),
  completeLab: vi.fn(),
  uncompleteLab: vi.fn(),
  resetLabSession: vi.fn(),
  runLabChecks: vi.fn(),
}))

vi.mock("@/actions/lab-sessions", () => ({
  saveLabSession,
  executeLab,
  getLabSession,
  sendLabHeartbeat,
  completeLab,
  uncompleteLab,
  resetLabSession,
  runLabChecks,
}))

vi.mock("@/components/lab/code-editor", () => ({
  default: ({
    value,
    onChange,
  }: {
    value: string
    onChange: (value: string) => void
  }) => (
    <textarea
      aria-label="editor"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  ),
}))

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))

// Mobile layout keeps the DOM small and skips the resizable-panel setup.
vi.mock("@/lib/lab/use-media-query", () => ({
  useMediaQuery: () => false,
}))

import LabWorkspace from "./lab-workspace"

const SAVE_DEBOUNCE_MS = 1000

beforeEach(() => {
  saveLabSession.mockReset().mockResolvedValue({
    ok: true,
    status: "in_progress",
    lastActiveAt: "",
  })
  executeLab.mockReset().mockResolvedValue({
    ok: true,
    stdout: "",
    stderr: "",
    exitCode: 0,
  })
  getLabSession.mockReset().mockResolvedValue({
    ok: true,
    currentCode: null,
    workspace: {},
    status: "in_progress",
    lastActiveAt: null,
  })
  sendLabHeartbeat.mockReset().mockResolvedValue({ ok: true })
  completeLab.mockReset().mockResolvedValue({ ok: true })
  uncompleteLab.mockReset().mockResolvedValue({ ok: true })
  resetLabSession.mockReset().mockResolvedValue({ ok: true })
})

async function renderWorkspace() {
  render(<LabWorkspace lab={testLabs[0]} />)
  await act(async () => {})
}

describe("LabWorkspace autosave", () => {
  it("debounces edits into a single save after the idle window", async () => {
    vi.useFakeTimers()
    try {
      await renderWorkspace()
      fireEvent.change(screen.getByLabelText("editor"), {
        target: { value: "print(1)" },
      })
      expect(saveLabSession).not.toHaveBeenCalled()

      await vi.advanceTimersByTimeAsync(SAVE_DEBOUNCE_MS)

      expect(saveLabSession).toHaveBeenCalledTimes(1)
      expect(saveLabSession).toHaveBeenCalledWith(
        testLabs[0].id,
        expect.stringContaining("print(1)"),
        undefined,
        expect.objectContaining({ code_by_step: expect.any(Object) })
      )
    } finally {
      vi.useRealTimers()
    }
  })

  it("flushes pending edits when the workspace unmounts", async () => {
    const { unmount } = render(
      <LabWorkspace lab={testLabs[0]} />
    )
    await act(async () => {})

    fireEvent.change(screen.getByLabelText("editor"), {
      target: { value: "print(2)" },
    })
    expect(saveLabSession).not.toHaveBeenCalled()

    unmount()

    expect(saveLabSession).toHaveBeenCalledTimes(1)
    expect(saveLabSession).toHaveBeenCalledWith(
      testLabs[0].id,
      expect.stringContaining("print(2)"),
      undefined,
      expect.objectContaining({ code_by_step: expect.any(Object) })
    )
  })
})

describe("LabWorkspace completion", () => {
  async function completeEveryStep(user: ReturnType<typeof userEvent.setup>) {
    await user.click(screen.getByRole("tab", { name: /Steps/ }))
    const titles = testLabs[0].steps.map((step) => step.title)
    for (let i = 0; i < titles.length; i++) {
      if (i > 0) {
        await user.click(
          screen.getByRole("button", { name: new RegExp(titles[i]) })
        )
      }
      await user.click(screen.getByRole("button", { name: "Mark as done" }))
    }
  }

  it("auto-completes when the last step is marked done", async () => {
    const user = userEvent.setup()
    await renderWorkspace()

    await completeEveryStep(user)

    await waitFor(() =>
      expect(completeLab).toHaveBeenCalledWith(testLabs[0].id)
    )
    expect(
      screen.getByRole("button", { name: /Completed/ })
    ).toBeDisabled()
  })

  it("re-enables the complete button after a done step is undone", async () => {
    const user = userEvent.setup()
    await renderWorkspace()

    await completeEveryStep(user)
    await waitFor(() => expect(completeLab).toHaveBeenCalled())

    await user.click(screen.getAllByRole("button", { name: "Undo" })[0])

    await waitFor(() =>
      expect(uncompleteLab).toHaveBeenCalledWith(testLabs[0].id)
    )
    expect(
      screen.getByRole("button", { name: "Mark as Complete" })
    ).toBeEnabled()
  })
})

describe("LabWorkspace step order", () => {
  it("re-locks the following step when a done step is undone", async () => {
    const user = userEvent.setup()
    await renderWorkspace()

    await user.click(screen.getByRole("tab", { name: /Steps/ }))

    const secondTrigger = screen.getByRole("button", {
      name: /Index and slice/,
    })
    expect(secondTrigger).toHaveAttribute("aria-disabled", "true")

    await user.click(screen.getByRole("button", { name: "Mark as done" }))
    expect(secondTrigger).toHaveAttribute("aria-disabled", "false")

    await user.click(screen.getByRole("button", { name: "Undo" }))
    expect(secondTrigger).toHaveAttribute("aria-disabled", "true")
  })
})

describe("LabWorkspace per-step code", () => {
  async function openStep(user: ReturnType<typeof userEvent.setup>, stepTitle: RegExp) {
    await user.click(screen.getByRole("button", { name: stepTitle }))
  }

  it("loads the starter code of the step that becomes active", async () => {
    const user = userEvent.setup()
    await renderWorkspace()

    expect(screen.getByLabelText("editor")).toHaveValue(
      testLabs[0].steps[0].starterCode
    )

    await user.click(screen.getByRole("tab", { name: /Steps/ }))
    await user.click(screen.getByRole("button", { name: "Mark as done" }))
    await openStep(user, /Index and slice/)

    await user.click(screen.getByRole("tab", { name: /Editor/ }))
    expect(screen.getByLabelText("editor")).toHaveValue(
      testLabs[0].steps[1].starterCode
    )
  })

  it("keeps each step's edits when the student switches away and back", async () => {
    const user = userEvent.setup()
    await renderWorkspace()

    await user.click(screen.getByRole("tab", { name: /Steps/ }))
    await user.click(screen.getByRole("button", { name: "Mark as done" }))
    await openStep(user, /Index and slice/)

    await user.click(screen.getByRole("tab", { name: /Editor/ }))
    const step2Code = "print('step2 edited')"
    fireEvent.change(screen.getByLabelText("editor"), {
      target: { value: step2Code },
    })

    await user.click(screen.getByRole("tab", { name: /Steps/ }))
    await openStep(user, /Create your first list/)
    await user.click(screen.getByRole("tab", { name: /Editor/ }))
    expect(screen.getByLabelText("editor")).toHaveValue(
      testLabs[0].steps[0].starterCode
    )

    await user.click(screen.getByRole("tab", { name: /Steps/ }))
    await openStep(user, /Index and slice/)
    await user.click(screen.getByRole("tab", { name: /Editor/ }))
    expect(screen.getByLabelText("editor")).toHaveValue(step2Code)
  })

  it("returns to the first step's starter code after a restart", async () => {
    const user = userEvent.setup()
    await renderWorkspace()

    fireEvent.change(screen.getByLabelText("editor"), {
      target: { value: "print(123)" },
    })

    await user.click(screen.getByRole("button", { name: /Restart lab/ }))
    const dialog = await screen.findByRole("alertdialog")
    await user.click(within(dialog).getByRole("button", { name: "Restart lab" }))
    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
    )

    expect(screen.getByLabelText("editor")).toHaveValue(
      testLabs[0].steps[0].starterCode
    )
  })
})
describe("LabWorkspace restore", () => {
  const lab = testLabs[0]
  const firstStep = lab.steps[0].id

  beforeEach(() => {
    window.localStorage.clear()
  })

  it("restores the copy saved on this device even when the session cannot be loaded", async () => {
    window.localStorage.setItem(`lab:${lab.id}:code`, JSON.stringify({ [firstStep]: "print('local')" }))
    getLabSession.mockResolvedValue({ ok: false, message: "expired", unauthorized: true })

    await renderWorkspace()

    expect((screen.getByLabelText("editor") as HTMLTextAreaElement).value).toBe("print('local')")
  })

  it("restores the server workspace when it is newer than the local copy (another device)", async () => {
    window.localStorage.setItem(`lab:${lab.id}:code`, JSON.stringify({ [firstStep]: "print('old')" }))
    window.localStorage.setItem(`lab:${lab.id}:savedAt`, "2026-01-01T00:00:00Z")
    getLabSession.mockResolvedValue({
      ok: true,
      currentCode: "print('server')",
      workspace: { code_by_step: { [firstStep]: "print('server')" } },
      status: "active",
      lastActiveAt: "2026-06-01T00:00:00Z",
    })

    await renderWorkspace()

    await waitFor(() =>
      expect((screen.getByLabelText("editor") as HTMLTextAreaElement).value).toBe("print('server')")
    )
  })

  it("keeps the local copy when it is newer than the server workspace", async () => {
    window.localStorage.setItem(`lab:${lab.id}:code`, JSON.stringify({ [firstStep]: "print('newer local')" }))
    window.localStorage.setItem(`lab:${lab.id}:savedAt`, "2026-06-02T00:00:00Z")
    getLabSession.mockResolvedValue({
      ok: true,
      currentCode: "print('server')",
      workspace: { code_by_step: { [firstStep]: "print('server')" } },
      status: "active",
      lastActiveAt: "2026-06-01T00:00:00Z",
    })

    await renderWorkspace()

    expect((screen.getByLabelText("editor") as HTMLTextAreaElement).value).toBe("print('newer local')")
  })
})

describe("LabWorkspace tests and restart", () => {
  const lab = { ...testLabs[0], steps: testLabs[0].steps.map((step) => ({ ...step, checksCount: 2 })) }
  const editor = () => screen.getByLabelText("editor") as HTMLTextAreaElement

  async function renderLab(value = lab) {
    await act(async () => {
      render(<LabWorkspace lab={value} />)
    })
  }

  async function restart(user: ReturnType<typeof userEvent.setup>) {
    await user.click(screen.getByRole("button", { name: /Restart lab/ }))
    const dialog = await screen.findByRole("alertdialog")
    await user.click(within(dialog).getByRole("button", { name: "Restart lab" }))
    return dialog
  }

  beforeEach(() => {
    window.localStorage.clear()
    runLabChecks.mockReset()
  })

  it("shows X of Y checks passed with the hint of the failed check", async () => {
    runLabChecks.mockResolvedValue({
      ok: true,
      passed: 1,
      total: 2,
      results: [
        { name: "Prints the list", passed: true, expected: "1", actual: "1", error: "", hint: "" },
        { name: "Adds an item", passed: false, expected: "[1, 2]", actual: "[1]", error: "", hint: "Use append." },
      ],
    })
    const user = userEvent.setup()
    await renderLab()
    await user.click(screen.getByRole("button", { name: "Run tests" }))

    expect(await screen.findByText("1 of 2 checks passed")).toBeInTheDocument()
    expect(screen.getByText("Use append.")).toBeInTheDocument()
    expect(screen.getByText("[1, 2]")).toBeInTheDocument()
    expect(runLabChecks).toHaveBeenCalledWith(lab.id, lab.steps[0].id, lab.steps[0].starterCode)
  })

  it("tells when the execution service is down instead of failing the checks", async () => {
    runLabChecks.mockResolvedValue({ ok: false, kind: "piston_unreachable", message: "down" })
    const user = userEvent.setup()
    await renderLab()
    await user.click(screen.getByRole("button", { name: "Run tests" }))
    expect(await screen.findByText(/temporarily unavailable/)).toBeInTheDocument()
    expect(screen.queryByText(/checks passed/)).not.toBeInTheDocument()
  })

  it("disables Run tests on a step without tests", async () => {
    await renderLab(testLabs[0] as typeof lab)
    expect(screen.getByRole("button", { name: "Run tests" })).toBeDisabled()
  })

  it("drops the pending save on restart so the old code is not written back", async () => {
    const user = userEvent.setup()
    await renderLab()
    saveLabSession.mockClear()
    fireEvent.change(editor(), { target: { value: "print(123)" } })
    await restart(user)
    await waitFor(() => expect(editor().value).toBe(lab.steps[0].starterCode))
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, SAVE_DEBOUNCE_MS + 200))
    })
    expect(saveLabSession).not.toHaveBeenCalled()
  })

  it("keeps the work and shows the error when the restart fails", async () => {
    resetLabSession.mockResolvedValue({ ok: false, message: "Your session has expired." })
    const user = userEvent.setup()
    await renderLab()
    fireEvent.change(editor(), { target: { value: "print(123)" } })
    const dialog = await restart(user)
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("could not be restarted")
    expect(editor().value).toBe("print(123)")
  })
})
