'use client';

// lib/useUnsavedChanges.ts — prévient l'utilisateur avant de quitter une page dont un formulaire a des
// modifications non enregistrées : fermeture / rechargement de l'onglet (beforeunload) et clic sur un lien
// interne (le routeur de Next n'émet pas d'événement de navigation à intercepter).
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

export const UNSAVED_MESSAGE = 'You have unsaved changes. Leave this page and lose them?';

// Formulaires modifiés de la page (plusieurs éditeurs peuvent coexister : cours + programme)
const dirtyForms = new Set<symbol>();

function onBeforeUnload(event: BeforeUnloadEvent) {
  if (dirtyForms.size === 0) return;
  event.preventDefault();
  event.returnValue = UNSAVED_MESSAGE;
}

function onLinkClick(event: MouseEvent) {
  if (dirtyForms.size === 0 || event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = (event.target as Element | null)?.closest?.('a[href]');
  if (!(link instanceof HTMLAnchorElement) || link.target === '_blank' || link.hasAttribute('download')) return;
  const url = new URL(link.href, window.location.href);
  if (url.origin !== window.location.origin) return;
  if (url.pathname === window.location.pathname && url.search === window.location.search) return;
  if (!window.confirm(UNSAVED_MESSAGE)) {
    event.preventDefault();
    event.stopPropagation();
  } else {
    dirtyForms.clear();
  }
}

let listeners = 0;
function attach() {
  if (listeners++ === 0) {
    window.addEventListener('beforeunload', onBeforeUnload);
    document.addEventListener('click', onLinkClick, true);
  }
}
function detach() {
  if (--listeners === 0) {
    window.removeEventListener('beforeunload', onBeforeUnload);
    document.removeEventListener('click', onLinkClick, true);
  }
}

/**
 * Suit les saisies dans `formRef` : `dirty` passe à true au premier changement, `markClean()` le remet à
 * false (après un enregistrement réussi ou une annulation).
 */
export function useUnsavedChanges(formRef: RefObject<HTMLFormElement | null>) {
  const id = useRef(Symbol('form'));
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    const key = id.current;
    attach();
    return () => {
      dirtyForms.delete(key);
      detach();
    };
  }, []);

  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    const markDirty = () => {
      dirtyForms.add(id.current);
      setDirty(true);
    };
    form.addEventListener('input', markDirty);
    form.addEventListener('change', markDirty);
    return () => {
      form.removeEventListener('input', markDirty);
      form.removeEventListener('change', markDirty);
    };
  }, [formRef]);

  const markClean = useCallback(() => {
    dirtyForms.delete(id.current);
    setDirty(false);
  }, []);

  return { dirty, markClean };
}

/** true si un formulaire suivi de la page a des modifications non enregistrées. */
export function hasUnsavedChanges(): boolean {
  return dirtyForms.size > 0;
}
