'use client';

// Pièces jointes d'une leçon : fichiers (PDF, Office, ZIP, texte ; 10 MB max) stockés par courses-api,
// ou liens externes. Affichées aux apprenants dans l'onglet Resources du lecteur.
import { useRouter } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';
import { ExternalLink, FileText, Loader2, Paperclip, Trash2 } from 'lucide-react';

import type { CatalogResource } from '@/actions/catalog';
import { addLessonResourceAction, deleteResourceAction, type ActionResult } from '@/actions/manageCourses';
import { DOCUMENT_ACCEPT, DOCUMENT_EXTENSIONS, LIMITS, checkDocumentFile } from '@/lib/courseRules';
import { inputClass } from './CourseForm';

export default function LessonAttachments({ lessonId, resources }: { lessonId: string; resources: CatalogResource[] }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();
  const [mode, setMode] = useState<'file' | 'link'>('file');
  const [message, setMessage] = useState<ActionResult | null>(null);

  const run = (action: () => Promise<ActionResult>, after?: () => void) =>
    startTransition(async () => {
      const result = await action();
      setMessage(result);
      if (result.ok) {
        after?.();
        router.refresh();
      }
    });

  const onFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    const error = file ? checkDocumentFile(file) : null;
    if (error) {
      event.currentTarget.value = '';
      setMessage({ ok: false, message: error });
    } else {
      setMessage(null);
    }
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    formData.set('lesson', lessonId);
    if (mode === 'file') formData.delete('external_url');
    else formData.delete('file');
    run(() => addLessonResourceAction(formData), () => formRef.current?.reset());
  };

  return (
    <section className="flex flex-col gap-2 border-t border-[#e6e2fd] pt-3" aria-label="Lesson attachments">
      <p className="flex items-center gap-1.5 text-sm font-semibold text-neutral-800">
        <Paperclip className="w-4 h-4" aria-hidden="true" /> Attachments
      </p>

      {resources.length > 0 ? (
        <ul className="flex flex-col gap-1">
          {resources.map((resource) => {
            const href = resource.file || resource.external_url || '';
            return (
              <li key={resource.id} className="flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm">
                {resource.resource_type === 'EXTERNAL_LINK'
                  ? <ExternalLink className="w-4 h-4 text-neutral-400" aria-hidden="true" />
                  : <FileText className="w-4 h-4 text-neutral-400" aria-hidden="true" />}
                <a href={href} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 truncate text-[#4f3fd6] hover:underline">
                  {resource.title}
                </a>
                {resource.file_size_formatted && resource.resource_type !== 'EXTERNAL_LINK' && (
                  <span className="text-xs text-neutral-500">{resource.file_size_formatted}</span>
                )}
                <button
                  type="button"
                  disabled={pending}
                  className="btn btn-secondary btn-sm btn-icon !text-red-600"
                  aria-label={`Delete attachment ${resource.title}`}
                  onClick={() => window.confirm(`Delete the attachment "${resource.title}"?`) && run(() => deleteResourceAction(resource.id))}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-xs text-neutral-500">No attachment yet.</p>
      )}

      <form ref={formRef} onSubmit={submit} className="flex flex-col gap-2 md:flex-row md:items-start">
        <select value={mode} onChange={(e) => setMode(e.target.value as 'file' | 'link')} aria-label="Attachment kind" className={`${inputClass} md:w-32`}>
          <option value="file">File</option>
          <option value="link">Link</option>
        </select>
        <input name="title" required maxLength={LIMITS.resourceTitle} placeholder="Attachment title" aria-label="Attachment title" className={`${inputClass} md:flex-1`} />
        {mode === 'file' ? (
          <input
            name="file"
            type="file"
            required
            accept={DOCUMENT_ACCEPT}
            onChange={onFile}
            aria-label="Attachment file"
            title={`${DOCUMENT_EXTENSIONS.map((e) => e.toUpperCase()).join(', ')} · 10 MB max`}
            className={`${inputClass} md:flex-1 file:mr-3 file:rounded-[var(--radius-btn)] file:border-0 file:bg-[#ece9fd] file:px-3 file:py-1 file:text-[#4f3fd6]`}
          />
        ) : (
          <input name="external_url" type="url" required maxLength={200} placeholder="https://…" aria-label="Attachment link" className={`${inputClass} md:flex-1`} />
        )}
        <button type="submit" disabled={pending} className="btn btn-dark btn-sm md:mt-1">
          {pending && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Attach
        </button>
      </form>
      <p className="text-xs text-neutral-400">Files: PDF, DOCX, XLSX, PPTX, ZIP, TXT, MD or CSV · 10 MB max. Videos: use a YouTube or Vimeo link on the lesson.</p>
      {message && (
        <p role="status" className={`text-xs ${message.ok ? 'text-emerald-700' : 'text-red-600'}`}>{message.message}</p>
      )}
    </section>
  );
}
