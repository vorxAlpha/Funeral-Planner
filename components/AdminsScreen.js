'use client';

import { useEffect, useState } from 'react';
import { addAdmin, deleteAdmin, getAdminsData } from '@/lib/api';

export default function AdminsScreen() {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState({ name: '', phone: '', role: '' });

  async function loadAdmins() {
    setLoading(true);
    const result = await getAdminsData();
    setAdmins(Array.isArray(result.admins) ? result.admins : []);
    setLoading(false);
  }

  useEffect(() => {
    loadAdmins();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!draft.name.trim()) return;

    setBusy(true);
    const result = await addAdmin({
      name: draft.name.trim(),
      phone: draft.phone.trim(),
      role: draft.role.trim()
    });
    setAdmins(Array.isArray(result.admins) ? result.admins : []);
    setDraft({ name: '', phone: '', role: '' });
    setBusy(false);
  }

  async function handleRemoveAdmin(name) {
    const confirmed = window.confirm(`Remove ${name} from admins?`);
    if (!confirmed) return;

    setBusy(true);
    const result = await deleteAdmin({ name });
    setAdmins(Array.isArray(result.admins) ? result.admins : []);
    setBusy(false);
  }

  return (
    <section className="mx-auto w-full max-w-4xl space-y-4">
      <header className="rounded-xl border border-border bg-card p-5 shadow-calm">
        <h2 className="text-2xl font-semibold tracking-tight text-textMain">Admins</h2>
        <p className="mt-1 text-sm text-textSubtle">
          These names appear in the Assigned to dropdown on all planning step tasks.
        </p>
      </header>

      <form className="rounded-xl border border-border bg-card p-5 shadow-calm" onSubmit={handleSubmit}>
        <h3 className="mb-3 text-lg font-semibold text-textMain">Add admin</h3>
        <div className="grid gap-2 md:grid-cols-3">
          <input
            type="text"
            placeholder="Name"
            value={draft.name}
            onChange={(event) => setDraft((prev) => ({ ...prev, name: event.target.value }))}
            className="rounded-md border border-border bg-white px-3 py-2 text-sm outline-none ring-accent/30 transition focus:ring"
          />
          <input
            type="text"
            placeholder="Phone (optional)"
            value={draft.phone}
            onChange={(event) => setDraft((prev) => ({ ...prev, phone: event.target.value }))}
            className="rounded-md border border-border bg-white px-3 py-2 text-sm outline-none ring-accent/30 transition focus:ring"
          />
          <input
            type="text"
            placeholder="Role (optional)"
            value={draft.role}
            onChange={(event) => setDraft((prev) => ({ ...prev, role: event.target.value }))}
            className="rounded-md border border-border bg-white px-3 py-2 text-sm outline-none ring-accent/30 transition focus:ring"
          />
        </div>
        <div className="mt-3 flex justify-end">
          <button
            type="submit"
            disabled={busy}
            className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
          >
            Add admin
          </button>
        </div>
      </form>

      <section className="rounded-xl border border-border bg-card p-5 shadow-calm">
        <h3 className="mb-3 text-lg font-semibold text-textMain">Current admins</h3>
        {loading ? (
          <p className="text-sm text-textSubtle">Loading admins...</p>
        ) : (
          <ul className="space-y-2">
            {admins.map((admin) => (
              <li key={admin.id} className="rounded-md border border-border p-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-textMain">{admin.name}</p>
                    <p className="text-xs text-textSubtle">
                      {admin.role || 'No role'}{admin.phone ? ` | ${admin.phone}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveAdmin(admin.name)}
                    disabled={busy}
                    className="rounded-md border border-red-300 bg-red-50 px-3 py-1 text-xs font-medium text-red-700 disabled:opacity-60"
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
            {!admins.length ? <li className="text-sm text-textSubtle">No admins added yet.</li> : null}
          </ul>
        )}
      </section>
    </section>
  );
}
