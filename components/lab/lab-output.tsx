"use client"

import { CircleCheck, CircleX, Lightbulb, Terminal } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/lab/ui/alert"
import { ScrollArea } from "@/components/lab/ui/scroll-area"
import { cn } from "@/lib/utils"
import type { RunOutput } from "./lab-types"

export type LabOutputProps = {
  runOutput: RunOutput
  className?: string
}

function LabChecks({ checks }: { checks: NonNullable<RunOutput["checks"]> }) {
  const allPassed = checks.passed === checks.total
  return (
    <div className="space-y-3 text-sm">
      <p role="status" className={cn("font-medium", allPassed ? "text-emerald-500" : "text-amber-500")}>
        {checks.passed} of {checks.total} checks passed
      </p>
      <ul className="space-y-2">
        {checks.results.map((check, index) => (
          <li key={index} className="rounded-md border bg-background p-3">
            <p className="flex items-center gap-2 font-medium text-foreground">
              {check.passed ? (
                <CircleCheck className="size-4 shrink-0 text-emerald-500" aria-hidden />
              ) : (
                <CircleX className="size-4 shrink-0 text-destructive" aria-hidden />
              )}
              <span className="sr-only">{check.passed ? "Passed:" : "Failed:"}</span>
              {check.name}
            </p>
            {!check.passed && (
              <div className="mt-2 space-y-2">
                {check.error ? (
                  <pre className="whitespace-pre-wrap font-mono text-xs text-destructive">{check.error}</pre>
                ) : (
                  <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 font-mono text-xs">
                    <dt className="text-muted-foreground">Expected</dt>
                    <dd className="whitespace-pre-wrap text-foreground">{check.expected}</dd>
                    <dt className="text-muted-foreground">Got</dt>
                    <dd className="whitespace-pre-wrap text-foreground">{check.actual || "(no output)"}</dd>
                  </dl>
                )}
                {check.hint && (
                  <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                    <Lightbulb className="size-3.5 shrink-0" aria-hidden />
                    {check.hint}
                  </p>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      {allPassed && <p className="text-xs text-muted-foreground">Mark the step as done to continue.</p>}
    </div>
  )
}

export function LabOutput({ runOutput, className }: LabOutputProps) {
  return (
    <div
      className={cn(
        "flex h-full flex-col overflow-hidden rounded-lg border bg-muted/30",
        className
      )}
    >
      <div className="flex shrink-0 items-center gap-1.5 border-b px-3 py-2">
        <Terminal className="size-4 text-muted-foreground" />
        <span className="text-sm font-medium">Output</span>
      </div>

      <div className="min-h-0 flex-1 p-3">
        <ScrollArea className="h-full">
          {runOutput.checks ? (
            <LabChecks checks={runOutput.checks} />
          ) : runOutput.status === "idle" ? (
            <Alert>
              <Terminal />
              <AlertTitle>No output yet</AlertTitle>
              <AlertDescription>{runOutput.text}</AlertDescription>
            </Alert>
          ) : (
            <pre
              className={cn(
                "whitespace-pre-wrap rounded-md border bg-background p-3 font-mono text-sm text-foreground",
                runOutput.status === "error" && "text-destructive"
              )}
            >
              {runOutput.text}
            </pre>
          )}
        </ScrollArea>
      </div>
    </div>
  )
}