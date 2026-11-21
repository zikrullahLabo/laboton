export default function LoadingIndicator({
  label,
  inline = false,
}: {
  label: string;
  inline?: boolean;
}) {
  return (
    <span className={inline ? 'loading-inline' : 'loading-block'} role="status">
      <span className="loading-spinner" aria-hidden="true" />
      {label}
    </span>
  );
}
