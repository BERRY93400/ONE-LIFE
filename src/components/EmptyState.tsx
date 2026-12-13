export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <section className="card empty">
      <h2>{title}</h2>
      {children}
    </section>
  );
}
