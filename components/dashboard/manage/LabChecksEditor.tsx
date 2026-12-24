'use client';

import { Plus, Trash2 } from 'lucide-react';

import type { LabCheck } from '@/actions/manageLabs';
import { inputClass } from '@/components/dashboard/manage/CourseForm';

// Même limite que courses-api (lab/checks.py, MAX_CHECKS)
const MAX_CHECKS = 10;

interface LabChecksEditorProps {
  idPrefix: string;
  checks: LabCheck[];
  onChange: (checks: LabCheck[]) => void;
}

const labelClass = 'flex flex-col gap-1.5 text-xs font-medium text-neutral-700';

/** Tests d'une étape, lancés par l'apprenant avec « Run tests ». */
export default function LabChecksEditor({ idPrefix, checks, onChange }: LabChecksEditorProps) {
  const update = (index: number, patch: Partial<LabCheck>) =>
    onChange(checks.map((check, i) => (i === index ? { ...check, ...patch } : check)));

  return (
    <fieldset className="flex flex-col gap-3 rounded-xl bg-neutral-50 p-3">
      <legend className="sr-only">Tests</legend>
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-sm font-medium text-neutral-700">Tests</p>
          <p className="text-xs text-neutral-500">
            Run by the learner with “Run tests”. The test code runs after the learner&apos;s code and its output must
            match the expected output. Leave the test code empty to compare the whole program output.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm shrink-0"
          disabled={checks.length >= MAX_CHECKS}
          onClick={() => onChange([...checks, { name: '', code: '', expected: '', hint: '' }])}
        >
          <Plus className="w-3.5 h-3.5" /> Add test
        </button>
      </div>
      {checks.map((check, index) => {
        const id = `${idPrefix}-check-${index}`;
        return (
          <div key={index} className="grid gap-3 rounded-lg border border-neutral-200 bg-white p-3 md:grid-cols-2">
            <label htmlFor={`${id}-name`} className={labelClass}>
              Test name *
              <input id={`${id}-name`} required maxLength={200} value={check.name} onChange={(e) => update(index, { name: e.target.value })} className={inputClass} />
            </label>
            <label htmlFor={`${id}-hint`} className={labelClass}>
              Hint when it fails
              <input id={`${id}-hint`} maxLength={1000} value={check.hint ?? ''} onChange={(e) => update(index, { hint: e.target.value })} className={inputClass} />
            </label>
            <label htmlFor={`${id}-code`} className={labelClass}>
              Test code
              <textarea id={`${id}-code`} rows={2} spellCheck={false} placeholder="print(add(1, 2))" value={check.code ?? ''} onChange={(e) => update(index, { code: e.target.value })} className={`${inputClass} font-mono text-xs`} />
            </label>
            <label htmlFor={`${id}-expected`} className={labelClass}>
              Expected output *
              <textarea id={`${id}-expected`} required rows={2} spellCheck={false} placeholder="3" value={check.expected} onChange={(e) => update(index, { expected: e.target.value })} className={`${inputClass} font-mono text-xs`} />
            </label>
            <button type="button" aria-label={`Delete test ${index + 1}`} className="btn btn-ghost btn-sm justify-self-start !text-red-600" onClick={() => onChange(checks.filter((_, i) => i !== index))}>
              <Trash2 className="w-3.5 h-3.5" /> Delete test
            </button>
          </div>
        );
      })}
    </fieldset>
  );
}
