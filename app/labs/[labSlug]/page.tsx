import { notFound, redirect } from "next/navigation"
import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft, Lock } from "lucide-react"

import LabWorkspace from "@/components/lab/lab-workspace"
import { getLab } from "@/actions/lab-sessions"
import { requireLabSession } from "@/lib/lab/session"
import { PAGE_DESCRIPTIONS } from "@/lib/seo"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ labSlug: string }>
}): Promise<Metadata> {
  const { labSlug } = await params
  const result = await getLab(labSlug)
  if (!result.ok) return { title: "Practice lab" }
  const title = `${result.lab.title} · Practice lab`
  // Page réservée aux connectés (requireLabSession) : titre propre, pas d'indexation
  return { title, description: PAGE_DESCRIPTIONS.labs, robots: { index: false, follow: false } }
}

export default async function LabPage({
  params,
  searchParams,
}: {
  params: Promise<{ labSlug: string }>
  // Ouvert depuis une leçon LAB du lecteur : ?course=<slug du cours>&lesson=<id de la leçon>
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const { labSlug } = await params
  await requireLabSession(`/labs/${labSlug}`)
  const result = await getLab(labSlug)

  // A missing lab ref stays a clean 404; any other failure (backend down,
  // network) throws so the error boundary renders with a retry button.
  if (!result.ok) {
    if (result.status === 404) notFound()
    // Lab d'un cours : réservé à ses inscrits
    if (result.status === 403) {
      const course = result.course
      return (
        <main className="flex min-h-dvh items-center justify-center bg-[#f5f5fa] px-4">
          <div className="max-w-md rounded-2xl bg-white p-8 text-center shadow-sm">
            <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#ece9fd] text-[#4f3fd6]">
              <Lock className="h-5 w-5" aria-hidden />
            </span>
            <h1 className="text-xl font-semibold text-neutral-900">This lab is part of a course</h1>
            <p className="mt-2 text-sm text-neutral-600">
              {course?.title
                ? `Enrol in “${course.title}” to open this lab and track your progress.`
                : result.message}
            </p>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
              {course && (
                <Link href={`/courses/${encodeURIComponent(course.slug)}`} className="btn btn-primary">
                  View the course
                </Link>
              )}
              <Link href="/dashboard/labs" className="btn btn-light">
                Back to my labs
              </Link>
            </div>
          </div>
        </main>
      )
    }
    throw new Error(result.message)
  }

  // Legacy UUID URLs still resolve through the API, then move to the slug.
  if (result.lab.slug !== labSlug) {
    redirect(`/labs/${result.lab.slug}`)
  }

  // Retour vers la leçon du cours (chemin interne construit ici, paramètres validés)
  const query = (await searchParams) ?? {}
  const course = typeof query.course === "string" ? query.course : ""
  const lesson = typeof query.lesson === "string" ? query.lesson : ""
  if (/^[a-z0-9-]+$/i.test(course) && /^[0-9a-f-]{36}$/i.test(lesson)) {
    return (
      <>
        <LabWorkspace lab={result.lab} />
        <Link
          href={`/course/${course}/learn#${lesson}`}
          className="btn btn-dark btn-sm fixed bottom-4 left-4 z-50 shadow-lg"
        >
          <ArrowLeft className="h-4 w-4" /> Back to lesson
        </Link>
      </>
    )
  }

  return <LabWorkspace lab={result.lab} />
}
