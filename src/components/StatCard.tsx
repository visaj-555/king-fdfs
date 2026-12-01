interface Props {
  label: string;
  value: string | number;
  hint?: string;
}

export function StatCard({ label, value, hint }: Props) {
  return (
    <div className="stat-card">
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {hint ? <div style={{ marginTop: 6, fontSize: 12, color: 'var(--muted)' }}>{hint}</div> : null}
    </div>
  );
}
