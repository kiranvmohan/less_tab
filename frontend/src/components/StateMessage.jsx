export function ErrorBanner({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="form-error mb-4" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      ⚠ {message}
      {onRetry && <button className="btn btn-ghost btn-sm" onClick={onRetry}>Retry</button>}
    </div>
  );
}
