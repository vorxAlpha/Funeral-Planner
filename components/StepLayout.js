import StatusBadge from '@/components/StatusBadge';

export default function StepLayout({ title, status, children }) {
  return (
    <section className="mx-auto w-full max-w-5xl space-y-4">
      <header className="rounded-xl border border-border bg-card p-5 shadow-calm">
        <p className="mb-1 text-sm text-textSubtle">Planning Step</p>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-2xl font-semibold tracking-tight text-textMain">{title}</h2>
          <StatusBadge status={status} />
        </div>
      </header>
      {children}
    </section>
  );
}
