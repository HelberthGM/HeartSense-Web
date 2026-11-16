/** Error de una sección del perfil con su botón «Reintentar» (repite solo esa petición). */
export function SectionError({ text, error, onRetry }: { text: string; error: string; onRetry: () => void }) {
  return (
    <div className="profile-error" role="alert">
      <p>
        {text} {error}
      </p>
      <button type="button" className="profile-retry" onClick={onRetry}>
        Reintentar
      </button>
    </div>
  );
}
