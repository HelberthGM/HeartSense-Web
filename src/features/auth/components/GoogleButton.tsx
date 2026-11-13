interface GoogleButtonProps {
  onClick: () => void;
}

export function GoogleButton({ onClick }: GoogleButtonProps) {
  return (
    <button type="button" className="hs-google-button" onClick={onClick}>
      <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
        <path d="M21.35 12.24c0-.7-.06-1.37-.18-2.02H12v3.83h5.24a4.48 4.48 0 0 1-1.94 2.94v2.45h3.14c1.84-1.69 2.91-4.18 2.91-7.2Z" />
        <path d="M12 21.6c2.62 0 4.82-.87 6.44-2.36l-3.14-2.45c-.87.58-1.98.93-3.3.93-2.53 0-4.68-1.71-5.45-4.01H3.3v2.53A9.72 9.72 0 0 0 12 21.6Z" />
        <path d="M6.55 13.71A5.84 5.84 0 0 1 6.24 12c0-.6.11-1.17.31-1.71V7.76H3.3A9.72 9.72 0 0 0 2.4 12c0 1.56.37 3.04 1.03 4.35l3.12-2.64Z" />
        <path d="M12 6.28c1.43 0 2.71.49 3.72 1.46l2.79-2.79A9.36 9.36 0 0 0 12 2.4a9.72 9.72 0 0 0-8.7 5.36l3.25 2.53C7.32 7.99 9.47 6.28 12 6.28Z" />
      </svg>
      Continuar con Google
    </button>
  );
}
