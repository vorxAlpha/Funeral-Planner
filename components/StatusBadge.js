const STYLE_MAP = {
  'Not started': 'bg-slate-100 text-slate-700',
  'In progress': 'bg-amber-100 text-amber-800',
  Complete: 'bg-emerald-100 text-emerald-800'
};

export default function StatusBadge({ status }) {
  const style = STYLE_MAP[status] || STYLE_MAP['Not started'];

  return (
    <span className={["inline-flex w-fit items-center rounded-full px-3 py-1 text-sm font-medium", style].join(' ')}>
      {status || 'Not started'}
    </span>
  );
}
