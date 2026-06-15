'use client';

import { useMemo, useState } from 'react';

function formatTimestamp(timestamp) {
  if (!timestamp) return 'Just now';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return 'Just now';
  return date.toLocaleString();
}

export default function UpdatesFeed({ updates, onAddUpdate, busy }) {
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');

  const sortedUpdates = useMemo(() => {
    return [...updates].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  }, [updates]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!name.trim() || !message.trim()) return;

    await onAddUpdate({ user: name.trim(), message: message.trim() });

    setMessage('');
  }

  return (
    <section className="rounded-xl border border-border bg-card p-5 shadow-calm">
      <h3 className="mb-3 text-lg font-semibold text-textMain">Updates Feed</h3>

      <ul className="mb-4 max-h-72 space-y-2 overflow-y-auto pr-1">
        {sortedUpdates.map((update) => (
          <li key={update.id} className="rounded-md border border-border p-3">
            <div className="mb-1 flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-textMain">{update.user}</p>
              <p className="text-xs text-textSubtle">{formatTimestamp(update.timestamp)}</p>
            </div>
            <p className="text-sm text-textMain">{update.message}</p>
          </li>
        ))}
        {!sortedUpdates.length ? <li className="text-sm text-textSubtle">No updates yet.</li> : null}
      </ul>

      <form onSubmit={handleSubmit} className="grid gap-2 sm:grid-cols-[170px_1fr_auto]">
        <input
          type="text"
          placeholder="Your name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          className="rounded-md border border-border bg-white px-3 py-2 text-sm outline-none ring-accent/30 transition focus:ring"
        />

        <input
          type="text"
          placeholder="Share an update"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          className="rounded-md border border-border bg-white px-3 py-2 text-sm outline-none ring-accent/30 transition focus:ring"
        />

        <button
          type="submit"
          disabled={busy}
          className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition hover:opacity-95 disabled:opacity-60"
        >
          Submit
        </button>
      </form>
    </section>
  );
}
