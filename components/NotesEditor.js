'use client';

import { useEffect, useState } from 'react';

export default function NotesEditor({ initialNotes, onSave, busy }) {
  const [value, setValue] = useState(initialNotes || '');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setValue(initialNotes || '');
    setSaved(false);
  }, [initialNotes]);

  async function handleSubmit(event) {
    event.preventDefault();
    await onSave(value);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  }

  return (
    <section className="rounded-xl border border-border bg-card p-5 shadow-calm">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-lg font-semibold text-textMain">Shared Notes</h3>
        {saved ? <span className="text-xs text-emerald-700">Saved</span> : null}
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <textarea
          value={value}
          onChange={(event) => setValue(event.target.value)}
          rows={6}
          placeholder="Capture important details for this step..."
          className="w-full rounded-md border border-border bg-white p-3 text-sm leading-relaxed outline-none ring-accent/30 transition focus:ring"
        />

        <button
          type="submit"
          disabled={busy}
          className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition hover:opacity-95 disabled:opacity-60"
        >
          Save Notes
        </button>
      </form>
    </section>
  );
}
