import type { ReactNode } from 'react';

interface FormFieldProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  /** Ocupa todas las columnas de una rejilla de formulario. */
  fullWidth?: boolean;
  children: ReactNode;
}

export function FormField({ id, label, error, hint, fullWidth, children }: FormFieldProps) {
  return (
    <div className={fullWidth ? 'hs-field hs-field--full' : 'hs-field'}>
      <label className="hs-field-label" htmlFor={id}>
        {label}
      </label>
      {children}
      {hint && !error ? (
        <p className="hs-field-hint" id={`${id}-hint`}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p className="hs-field-error" id={`${id}-error`} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
