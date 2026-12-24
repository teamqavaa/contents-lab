'use client';

// Champ texte avec longueur maximale (même limite que courses-api) et compteur « 12 / 120 characters ».
import { useState, type InputHTMLAttributes, type TextareaHTMLAttributes } from 'react';

type Common = { maxLength: number; defaultValue?: string | null; counterId?: string };

function Counter({ length, max, id }: { length: number; max: number; id?: string }) {
  const near = length >= max * 0.9;
  return (
    <span id={id} aria-live="polite" className={`self-end text-xs font-normal ${near ? 'text-amber-700' : 'text-neutral-400'}`}>
      {length.toLocaleString('en-US')} / {max.toLocaleString('en-US')} characters
    </span>
  );
}

export function LimitedInput({ maxLength, defaultValue, ...props }: Common & Omit<InputHTMLAttributes<HTMLInputElement>, 'defaultValue' | 'maxLength'>) {
  const [length, setLength] = useState((defaultValue ?? '').length);
  const counterId = `${props.id ?? props.name}-count`;
  return (
    <>
      <input
        {...props}
        maxLength={maxLength}
        defaultValue={defaultValue ?? ''}
        aria-describedby={counterId}
        onInput={(event) => setLength(event.currentTarget.value.length)}
      />
      <Counter length={length} max={maxLength} id={counterId} />
    </>
  );
}

export function LimitedTextarea({ maxLength, defaultValue, ...props }: Common & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'defaultValue' | 'maxLength'>) {
  const [length, setLength] = useState((defaultValue ?? '').length);
  const counterId = `${props.id ?? props.name}-count`;
  return (
    <>
      <textarea
        {...props}
        maxLength={maxLength}
        defaultValue={defaultValue ?? ''}
        aria-describedby={counterId}
        onInput={(event) => setLength(event.currentTarget.value.length)}
      />
      <Counter length={length} max={maxLength} id={counterId} />
    </>
  );
}
