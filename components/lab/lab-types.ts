import type { CheckResult } from "@/actions/lab-sessions"

export type StepStatus = "done" | "in_progress" | "locked"

export type SaveStatus = "idle" | "saving" | "saved" | "failed"

export type RunOutput = {
  text: string
  status: "idle" | "running" | "success" | "error"
  /** Résultat de « Run tests » ; absent pour une simple exécution. */
  checks?: { passed: number; total: number; results: CheckResult[] }
}