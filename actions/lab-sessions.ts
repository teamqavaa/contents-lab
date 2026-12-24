"use server"

import { cookies } from "next/headers"

import { COURSES_API_URL } from "@/lib/coursesApi"
import type { Language } from "@/lib/lab/languages"
import type { Lab, LabStep } from "@/lib/lab/types"

type ApiObjective = {
  id: string
  order: number
  title: string
  content: string
  hint: string | null
  starter_code: string | null
  checks_count?: number
}

type ApiLab = {
  id: string
  slug: string
  title: string
  description: string | null
  language: Language
  status: string
  difficulty: Lab["difficulty"]
  starter_code?: string | null
  objectives: ApiObjective[]
}

/** Lab sans étape (libre pratique) : une seule étape ouverte, avec la description et le code de départ du lab. */
const PRACTICE_STEP_TITLE = "Free practice"
const PRACTICE_STEP_CONTENT =
  "This lab has no guided steps: write and run any code you like. Your work is saved automatically."


const UNAUTHORIZED_MESSAGE = "Your session has expired. Please sign in again."

function toLab(apiLab: ApiLab): Lab {
  const steps: LabStep[] = (apiLab.objectives ?? [])
    .slice()
    .sort((a, b) => a.order - b.order)
    .map((objective) => ({
      id: objective.id,
      order: objective.order,
      title: objective.title,
      content: objective.content,
      hint: objective.hint,
      // Étape sans code de départ : celui du lab (annoncé ainsi à l'auteur dans LabForm)
      starterCode: objective.starter_code || apiLab.starter_code || null,
      checksCount: objective.checks_count ?? 0,
    }))
  if (steps.length === 0) {
    steps.push({
      id: `${apiLab.id}-practice`,
      order: 1,
      title: PRACTICE_STEP_TITLE,
      content: apiLab.description?.trim() || PRACTICE_STEP_CONTENT,
      hint: null,
      starterCode: apiLab.starter_code || null,
    })
  }

  return {
    id: apiLab.id,
    slug: apiLab.slug,
    title: apiLab.title,
    language: apiLab.language,
    difficulty: apiLab.difficulty,
    steps,
  }
}

async function accessToken(): Promise<string | null> {
  return (await cookies()).get("access_token")?.value ?? null
}

async function publicFetch(path: string, options: RequestInit = {}): Promise<Response> {
  return fetch(`${COURSES_API_URL}${path}`, {
    ...options,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers as Record<string, string> | undefined),
    },
  })
}

async function authedFetch(
  path: string,
  options: RequestInit = {}
): Promise<Response | null> {
  const token = await accessToken()
  if (!token) return null

  return fetch(`${COURSES_API_URL}${path}`, {
    ...options,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(options.headers as Record<string, string> | undefined),
    },
  })
}

/** Espace de travail complet d'un lab, enregistré par courses-api (LabSession.workspace). */
export type LabWorkspaceState = {
  code_by_step?: Record<string, string>
  step_status?: Record<string, string>
  hints_revealed?: Record<string, boolean>
  open_step_ids?: string[]
}

export type GetLabSessionResult =
  | {
      ok: true
      currentCode: string | null
      workspace: LabWorkspaceState
      status: string
      completedSteps: number
      practiceSeconds: number
      attempts: number
      lastActiveAt: string | null
    }
  | { ok: false; message: string; unauthorized?: boolean }

export async function getLabSession(labId: string): Promise<GetLabSessionResult> {
  try {
    const res = await authedFetch(`/api/sessions/${labId}/`)
    if (!res) return { ok: false, message: UNAUTHORIZED_MESSAGE, unauthorized: true }
    if (res.status === 401) {
      return { ok: false, message: UNAUTHORIZED_MESSAGE, unauthorized: true }
    }
    if (!res.ok) {
      return { ok: false, message: `Session load failed (status ${res.status})` }
    }
    const data = await res.json()
    return {
      ok: true,
      currentCode: data.current_code ?? null,
      workspace: (data.workspace ?? {}) as LabWorkspaceState,
      status: data.status,
      completedSteps: data.completed_steps ?? 0,
      practiceSeconds: data.practice_seconds ?? 0,
      attempts: data.attempts ?? 0,
      lastActiveAt: data.last_active_at ?? null,
    }
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Unknown error",
    }
  }
}

export type SaveLabSessionResult =
  | {
      ok: true
      status: string
      completedSteps: number
      practiceSeconds: number
      attempts: number
      lastActiveAt: string
    }
  | { ok: false; message: string; unauthorized?: boolean }

export async function saveLabSession(
  labId: string,
  currentCode: string,
  completedSteps?: number,
  workspace?: LabWorkspaceState
): Promise<SaveLabSessionResult> {
  try {
    const res = await authedFetch(`/api/sessions/${labId}/`, {
      method: "POST",
      body: JSON.stringify({
        current_code: currentCode,
        completed_steps: completedSteps,
        workspace,
      }),
    })
    if (!res) return { ok: false, message: UNAUTHORIZED_MESSAGE, unauthorized: true }
    if (res.status === 401) {
      return { ok: false, message: UNAUTHORIZED_MESSAGE, unauthorized: true }
    }
    if (!res.ok) {
      return { ok: false, message: `Save failed (status ${res.status})` }
    }
    const data = await res.json()
    return {
      ok: true,
      status: data.status,
      completedSteps: data.completed_steps ?? 0,
      practiceSeconds: data.practice_seconds ?? 0,
      attempts: data.attempts ?? 0,
      lastActiveAt: data.last_active_at,
    }
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Unknown error",
    }
  }
}

export async function sendLabHeartbeat(labId: string): Promise<{ ok: boolean }> {
  try {
    const res = await authedFetch(`/api/sessions/${labId}/heartbeat/`, {
      method: "POST",
    })
    return { ok: Boolean(res?.ok) }
  } catch {
    return { ok: false }
  }
}

export type GetLabResult =
  | { ok: true; lab: Lab }
  | {
      ok: false
      status: number
      message: string
      /** Lab d'un cours non suivi (403 enrollment_required) : cours à rejoindre */
      course?: { slug: string; title: string }
    }

export async function getLab(labRef: string): Promise<GetLabResult> {
  try {
    // Token envoyé s'il existe : l'auteur d'un brouillon et les admins peuvent l'ouvrir (aperçu)
    const token = await accessToken()
    const res = await publicFetch(`/api/labs/${encodeURIComponent(labRef)}/`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      if (res.status === 403 && data?.code === "enrollment_required") {
        return {
          ok: false,
          status: 403,
          message: String(data.detail || "This lab is part of a course: enrol in the course to open it."),
          course: data.course ? { slug: String(data.course), title: String(data.course_title || "") } : undefined,
        }
      }
      return {
        ok: false,
        status: res.status,
        message: `Lab load failed (status ${res.status})`,
      }
    }
    const apiLab: ApiLab = await res.json()
    return { ok: true, lab: toLab(apiLab) }
  } catch (err) {
    return {
      ok: false,
      status: 0,
      message: err instanceof Error ? err.message : "Unknown error",
    }
  }
}

export type GetLabsResult =
  | { ok: true; labs: Lab[] }
  | { ok: false; message: string }

/** `timeoutMs` : au-delà, échec (la page s'affiche sans attendre une API lente). */
export async function getLabs(timeoutMs?: number): Promise<GetLabsResult> {
  try {
    // Token envoyé s'il existe : les labs d'un cours ne sont listés qu'à ses inscrits
    const token = await accessToken()
    const res = await publicFetch(`/api/labs/`, {
      signal: timeoutMs ? AbortSignal.timeout(timeoutMs) : undefined,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    if (!res.ok) {
      return { ok: false, message: `Lab list failed (status ${res.status})` }
    }
    const apiLabs: ApiLab[] = await res.json()
    // Listes publiques : labs publiés seulement (avec le token, un admin recevrait aussi les brouillons)
    return { ok: true, labs: apiLabs.filter((lab) => lab.status === "published").map(toLab) }
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Unknown error",
    }
  }
}

export type ExecuteLabParams = {
  language: Language
  version: string
  filename: string
  code: string
}

export type ExecuteLabResult =
  | { ok: true; stdout: string; stderr: string; exitCode: number | null }
  | { ok: false; kind: "rate_limited"; message: string }
  | { ok: false; kind: "validation"; message: string }
  | { ok: false; kind: "timeout"; message: string }
  | { ok: false; kind: "piston_unreachable"; message: string }
  | { ok: false; kind: "network"; message: string }
  | { ok: false; kind: "unauthorized"; message: string }
  | { ok: false; kind: "unexpected"; message: string }

export type CheckResult = {
  name: string
  passed: boolean
  expected: string
  actual: string
  error: string
  hint: string
}

export type RunChecksResult =
  | { ok: true; passed: number; total: number; results: CheckResult[] }
  | Extract<ExecuteLabResult, { ok: false }>

/** « Run tests » : vérifications d'une étape, exécutées par courses-api. */
export async function runLabChecks(labId: string, stepId: string, code: string): Promise<RunChecksResult> {
  try {
    const res = await authedFetch(`/api/sessions/${labId}/check/`, {
      method: "POST",
      body: JSON.stringify({ objective_id: stepId, code }),
    })
    if (!res || res.status === 401) return { ok: false, kind: "unauthorized", message: UNAUTHORIZED_MESSAGE }
    const data = await res.json().catch(() => ({}))
    if (res.ok && Array.isArray(data.results)) {
      return { ok: true, passed: data.passed, total: data.total, results: data.results }
    }
    const message = data.error || data.detail || `The tests could not run (status ${res.status}).`
    if (res.status === 429) return { ok: false, kind: "rate_limited", message }
    if (res.status === 502) return { ok: false, kind: "piston_unreachable", message }
    return { ok: false, kind: "unexpected", message }
  } catch (err) {
    return { ok: false, kind: "network", message: err instanceof Error ? err.message : "Network request failed" }
  }
}

export async function executeLab(params: ExecuteLabParams): Promise<ExecuteLabResult> {
  let res: Response | null
  try {
    res = await authedFetch("/api/execute/", {
      method: "POST",
      body: JSON.stringify(params),
    })
  } catch (err) {
    return {
      ok: false,
      kind: "network",
      message: err instanceof Error ? err.message : "Network request failed",
    }
  }

  if (!res) {
    return { ok: false, kind: "unauthorized", message: UNAUTHORIZED_MESSAGE }
  }

  if (res.status === 401) {
    return { ok: false, kind: "unauthorized", message: UNAUTHORIZED_MESSAGE }
  }

  if (res.status === 429) {
    const data = await res.json().catch(() => ({}))
    return {
      ok: false,
      kind: "rate_limited",
      message: data.error || "Rate limit exceeded. Please wait before running again.",
    }
  }

  if (res.status === 400) {
    const data = await res.json().catch(() => ({}))
    return {
      ok: false,
      kind: "validation",
      message:
        data.error || "Invalid request — check language, version, filename, and code.",
    }
  }

  if (res.status === 504) {
    return { ok: false, kind: "timeout", message: "Execution timed out." }
  }

  if (res.status === 502) {
    const data = await res.json().catch(() => ({}))
    return {
      ok: false,
      kind: "piston_unreachable",
      message: data.error || "Could not reach the code execution service.",
    }
  }

  if (!res.ok) {
    const text = await res.text().catch(() => "")
    return { ok: false, kind: "unexpected", message: `Status ${res.status}: ${text}` }
  }

  const data = await res.json().catch(() => null)
  if (!data || !data.run) {
    return {
      ok: false,
      kind: "unexpected",
      message: "Unexpected response format from execution API.",
    }
  }

  return {
    ok: true,
    stdout: data.run.stdout || "",
    stderr: data.run.stderr || "",
    exitCode: data.run.code ?? null,
  }
}

export type CompleteLabResult =
  | { ok: true }
  | { ok: false; message: string; unauthorized?: boolean }

export async function completeLab(labId: string): Promise<CompleteLabResult> {
  return sessionAction(labId, "complete")
}

export async function uncompleteLab(labId: string): Promise<CompleteLabResult> {
  return sessionAction(labId, "uncomplete")
}

export async function resetLabSession(labId: string): Promise<CompleteLabResult> {
  return sessionAction(labId, "reset")
}

async function sessionAction(
  labId: string,
  action: "complete" | "uncomplete" | "reset"
): Promise<CompleteLabResult> {
  try {
    const res = await authedFetch(`/api/sessions/${labId}/${action}/`, {
      method: "POST",
    })
    if (!res) return { ok: false, message: UNAUTHORIZED_MESSAGE, unauthorized: true }
    if (res.status === 401) {
      return { ok: false, message: UNAUTHORIZED_MESSAGE, unauthorized: true }
    }
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      return {
        ok: false,
        message: data.message || data.error || `${action} failed (status ${res.status})`,
      }
    }
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Unknown error",
    }
  }
}

/** Progression de l'utilisateur sur ses labs (courses-api GET /api/progress/), indexée par id de lab. */
export type LabProgressSummary = { status: string; progressPercent: number }

export async function getMyLabProgress(): Promise<Record<string, LabProgressSummary>> {
  try {
    const res = await authedFetch(`/api/progress/`)
    if (!res || !res.ok) return {}
    const rows: { lab_id: string; status: string; progress_percent: number }[] = await res.json()
    return Object.fromEntries(
      rows.map((row) => [String(row.lab_id), { status: row.status, progressPercent: row.progress_percent ?? 0 }])
    )
  } catch {
    return {}
  }
}
