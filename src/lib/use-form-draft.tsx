"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";

type DraftValues = Record<string, string>;

export function useFormDraft(key: string, open: boolean, onRestore?: (values: DraftValues) => void) {
  const formRef = useRef<HTMLFormElement>(null);
  const [hasDraft, setHasDraft] = useState(false);
  const [ready, setReady] = useState(false);
  const restoreRef = useRef(onRestore);
  restoreRef.current = onRestore;

  const saveDraft = useCallback((form = formRef.current) => {
    if (!form) return;
    const values: DraftValues = {};
    new FormData(form).forEach((value, name) => {
      if (typeof value === "string") values[name] = value;
    });
    localStorage.setItem(key, JSON.stringify(values));
    setHasDraft(true);
  }, [key]);

  const clearDraft = useCallback(() => {
    localStorage.removeItem(key);
    setHasDraft(false);
  }, [key]);

  useEffect(() => {
    if (!open) { setReady(false); return; }
    const raw = localStorage.getItem(key);
    setHasDraft(Boolean(raw));
    if (!raw) { setReady(true); return; }
    try {
      const values = JSON.parse(raw) as DraftValues;
      restoreRef.current?.(values);
      requestAnimationFrame(() => {
        const form = formRef.current;
        if (!form) return;
        Object.entries(values).forEach(([name, value]) => {
          const field = form.elements.namedItem(name);
          if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement) field.value = value;
        });
      });
    } catch { clearDraft(); }
    setReady(true);
  }, [open, key, clearDraft]);

  const onInput = (event: FormEvent<HTMLFormElement>) => saveDraft(event.currentTarget);
  return { formRef, hasDraft, ready, saveDraft, clearDraft, onInput };
}

export function DraftHint({ hasDraft, imageWarning = false }: { hasDraft: boolean; imageWarning?: boolean }) {
  return <p className="draft-hint" role="status">{hasDraft ? "Draft saved automatically on this device." : "Your progress will be saved automatically."}{imageWarning && " Images must be selected again when you return."}</p>;
}
