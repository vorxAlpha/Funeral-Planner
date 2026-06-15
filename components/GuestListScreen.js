'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  addGuestFamily,
  addGuestMember,
  deleteGuestFamily,
  deleteGuestMember,
  getGuestListData,
  updateGuestMember
} from '@/lib/api';

function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString();
}

function MemberComposer({ onSubmit, busy }) {
  const [form, setForm] = useState({
    first_name: '',
    middle_name: '',
    last_name: '',
    type: 'adult'
  });

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!form.first_name.trim() && !form.last_name.trim()) return;
    await onSubmit({
      first_name: form.first_name.trim(),
      middle_name: form.middle_name.trim(),
      last_name: form.last_name.trim(),
      type: form.type
    });
    setForm({ first_name: '', middle_name: '', last_name: '', type: 'adult' });
  }

  return (
    <form className="mt-3 rounded-lg border border-border bg-surface p-3" onSubmit={handleSubmit}>
      <div className="grid gap-2 md:grid-cols-3">
        <input
          type="text"
          value={form.first_name}
          onChange={(event) => updateField('first_name', event.target.value)}
          placeholder="First name"
          className="rounded-md border border-border bg-white px-3 py-2 text-sm outline-none ring-accent/30 transition focus:ring"
        />
        <input
          type="text"
          value={form.middle_name}
          onChange={(event) => updateField('middle_name', event.target.value)}
          placeholder="Middle name"
          className="rounded-md border border-border bg-white px-3 py-2 text-sm outline-none ring-accent/30 transition focus:ring"
        />
        <input
          type="text"
          value={form.last_name}
          onChange={(event) => updateField('last_name', event.target.value)}
          placeholder="Last name"
          className="rounded-md border border-border bg-white px-3 py-2 text-sm outline-none ring-accent/30 transition focus:ring"
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => updateField('type', 'adult')}
          className={[
            'rounded-md border px-3 py-1.5 text-sm',
            form.type === 'adult' ? 'border-accent bg-accent text-white' : 'border-border bg-white text-textMain'
          ].join(' ')}
        >
          🧑 Adult
        </button>
        <button
          type="button"
          onClick={() => updateField('type', 'child')}
          className={[
            'rounded-md border px-3 py-1.5 text-sm',
            form.type === 'child' ? 'border-accent bg-accent text-white' : 'border-border bg-white text-textMain'
          ].join(' ')}
        >
          🧒 Child
        </button>
        <button
          type="submit"
          disabled={busy}
          className="ml-auto rounded-md bg-accent px-4 py-1.5 text-sm font-medium text-white disabled:opacity-60"
        >
          Add member
        </button>
      </div>
    </form>
  );
}

export default function GuestListScreen() {
  const [data, setData] = useState({ families: [] });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [showFamilyForm, setShowFamilyForm] = useState(false);
  const [familyDraft, setFamilyDraft] = useState({ family_name: '', note: '' });
  const [expandedFamilies, setExpandedFamilies] = useState({});
  const [editingMemberId, setEditingMemberId] = useState('');
  const [memberDraft, setMemberDraft] = useState({
    first_name: '',
    middle_name: '',
    last_name: '',
    type: 'adult'
  });

  async function load() {
    setLoading(true);
    const result = await getGuestListData();
    setData({ families: Array.isArray(result.families) ? result.families : [] });
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  const families = useMemo(() => data.families || [], [data.families]);
  const totals = useMemo(() => {
    return families.reduce(
      (acc, family) => {
        acc.adults += Number(family.adult_count || 0);
        acc.children += Number(family.child_count || 0);
        return acc;
      },
      { adults: 0, children: 0 }
    );
  }, [families]);

  useEffect(() => {
    setExpandedFamilies((prev) => {
      const next = { ...prev };
      families.forEach((family) => {
        if (next[family.id] === undefined) {
          next[family.id] = true;
        }
      });
      return next;
    });
  }, [families]);

  function toggleFamilyExpanded(familyId) {
    setExpandedFamilies((prev) => ({ ...prev, [familyId]: !prev[familyId] }));
  }

  async function handleAddFamily(event) {
    event.preventDefault();
    if (!familyDraft.family_name.trim()) return;

    setBusy(true);
    const result = await addGuestFamily({
      family_name: familyDraft.family_name.trim(),
      note: familyDraft.note.trim()
    });
    const nextFamilies = Array.isArray(result.families) ? result.families : [];
    setData({ families: nextFamilies });
    if (nextFamilies[0]?.id) {
      setExpandedFamilies((prev) => ({ ...prev, [nextFamilies[0].id]: true }));
    }
    setFamilyDraft({ family_name: '', note: '' });
    setShowFamilyForm(false);
    setBusy(false);
  }

  async function handleAddMember(familyId, payload) {
    setBusy(true);
    const result = await addGuestMember({ family_id: familyId, ...payload });
    setData({ families: Array.isArray(result.families) ? result.families : [] });
    setExpandedFamilies((prev) => ({ ...prev, [familyId]: true }));
    setBusy(false);
  }

  function startEditingMember(member) {
    setEditingMemberId(member.id);
    setMemberDraft({
      first_name: member.first_name || '',
      middle_name: member.middle_name || '',
      last_name: member.last_name || '',
      type: member.type === 'child' ? 'child' : 'adult'
    });
  }

  function cancelEditingMember() {
    setEditingMemberId('');
    setMemberDraft({ first_name: '', middle_name: '', last_name: '', type: 'adult' });
  }

  async function handleUpdateMember(memberId) {
    if (!memberDraft.first_name.trim() && !memberDraft.last_name.trim()) return;

    setBusy(true);
    const result = await updateGuestMember({
      id: memberId,
      first_name: memberDraft.first_name.trim(),
      middle_name: memberDraft.middle_name.trim(),
      last_name: memberDraft.last_name.trim(),
      type: memberDraft.type
    });
    setData({ families: Array.isArray(result.families) ? result.families : [] });
    cancelEditingMember();
    setBusy(false);
  }

  async function handleDeleteMember(memberId) {
    const confirmed = window.confirm('Delete this family member entry?');
    if (!confirmed) return;

    setBusy(true);
    const result = await deleteGuestMember({ id: memberId });
    setData({ families: Array.isArray(result.families) ? result.families : [] });
    if (editingMemberId === memberId) {
      cancelEditingMember();
    }
    setBusy(false);
  }

  async function handleDeleteFamily(family) {
    const memberCount = Array.isArray(family.members) ? family.members.length : 0;
    const confirmed = window.confirm(
      memberCount
        ? `Delete ${family.family_name} and ${memberCount} member${memberCount === 1 ? '' : 's'}?`
        : `Delete ${family.family_name}?`
    );
    if (!confirmed) return;

    setBusy(true);
    try {
      const result = await deleteGuestFamily({ id: family.id });
      if (!Array.isArray(result.families)) {
        throw new Error('Delete did not return an updated guest list');
      }

      setData({ families: result.families });
      setExpandedFamilies((prev) => {
        const next = { ...prev };
        delete next[family.id];
        return next;
      });
      if (Array.isArray(family.members) && family.members.some((member) => member.id === editingMemberId)) {
        cancelEditingMember();
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to delete family right now.';
      window.alert(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto w-full max-w-5xl pb-28">
      <header className="rounded-xl border border-border bg-card p-5 shadow-calm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-textMain">Guest list</h2>
            <p className="mt-1 text-sm text-textSubtle">Track each family, names, and the number of adults and children attending.</p>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="rounded-full bg-accentSoft px-3 py-1 text-textMain">Adults: {totals.adults}</span>
            <span className="rounded-full bg-accentSoft px-3 py-1 text-textMain">Children: {totals.children}</span>
          </div>
        </div>
      </header>

      {loading ? (
        <div className="mt-4 rounded-xl border border-border bg-card p-6 text-sm text-textSubtle shadow-calm">
          Loading guest list...
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {families.map((family) => (
            <article key={family.id} className="rounded-xl border border-border bg-card p-4 shadow-calm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-semibold text-textMain">{family.family_name}</h3>
                  {family.note ? <p className="text-sm text-textSubtle">{family.note}</p> : null}
                  {family.created_at ? (
                    <p className="text-xs text-textSubtle">Added: {formatDate(family.created_at)}</p>
                  ) : null}
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <span className="rounded-full bg-accentSoft px-3 py-1 text-textMain">Adults: {family.adult_count || 0}</span>
                  <span className="rounded-full bg-accentSoft px-3 py-1 text-textMain">Children: {family.child_count || 0}</span>
                  <button
                    type="button"
                    onClick={() => toggleFamilyExpanded(family.id)}
                    disabled={busy}
                    className="rounded-md border border-border bg-white px-3 py-1 text-xs font-medium text-textMain"
                  >
                    {expandedFamilies[family.id] ? 'Done editing' : 'Edit family'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteFamily(family)}
                    disabled={busy}
                    className="rounded-md border border-red-300 bg-red-50 px-3 py-1 text-xs font-medium text-red-700 disabled:opacity-60"
                  >
                    Delete family
                  </button>
                </div>
              </div>

              {expandedFamilies[family.id] ? (
                <>
                  <ul className="mt-3 space-y-2">
                    {(family.members || []).map((member) => (
                      <li key={member.id} className="rounded-md border border-border p-2 text-sm text-textMain">
                        {editingMemberId === member.id ? (
                          <div className="space-y-2">
                            <div className="grid gap-2 md:grid-cols-3">
                              <input
                                type="text"
                                value={memberDraft.first_name}
                                onChange={(event) => setMemberDraft((prev) => ({ ...prev, first_name: event.target.value }))}
                                placeholder="First name"
                                className="rounded-md border border-border bg-white px-2 py-1.5 text-sm outline-none"
                              />
                              <input
                                type="text"
                                value={memberDraft.middle_name}
                                onChange={(event) => setMemberDraft((prev) => ({ ...prev, middle_name: event.target.value }))}
                                placeholder="Middle name"
                                className="rounded-md border border-border bg-white px-2 py-1.5 text-sm outline-none"
                              />
                              <input
                                type="text"
                                value={memberDraft.last_name}
                                onChange={(event) => setMemberDraft((prev) => ({ ...prev, last_name: event.target.value }))}
                                placeholder="Last name"
                                className="rounded-md border border-border bg-white px-2 py-1.5 text-sm outline-none"
                              />
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setMemberDraft((prev) => ({ ...prev, type: 'adult' }))}
                                className={[
                                  'rounded-md border px-2 py-1 text-xs',
                                  memberDraft.type === 'adult'
                                    ? 'border-accent bg-accent text-white'
                                    : 'border-border bg-white text-textMain'
                                ].join(' ')}
                              >
                                🧑 Adult
                              </button>
                              <button
                                type="button"
                                onClick={() => setMemberDraft((prev) => ({ ...prev, type: 'child' }))}
                                className={[
                                  'rounded-md border px-2 py-1 text-xs',
                                  memberDraft.type === 'child'
                                    ? 'border-accent bg-accent text-white'
                                    : 'border-border bg-white text-textMain'
                                ].join(' ')}
                              >
                                🧒 Child
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateMember(member.id)}
                                disabled={busy}
                                className="ml-auto rounded-md bg-accent px-3 py-1 text-xs font-medium text-white disabled:opacity-60"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={cancelEditingMember}
                                className="rounded-md border border-border bg-white px-3 py-1 text-xs text-textMain"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium">
                              {[member.first_name, member.middle_name, member.last_name].filter(Boolean).join(' ')}
                            </span>
                            <span className="text-textSubtle">({member.type === 'child' ? 'Child' : 'Adult'})</span>
                            <button
                              type="button"
                              onClick={() => startEditingMember(member)}
                              className="ml-auto rounded-md border border-border bg-white px-2 py-1 text-xs text-textMain"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteMember(member.id)}
                              className="rounded-md border border-red-300 bg-red-50 px-2 py-1 text-xs text-red-700"
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </li>
                    ))}
                    {!family.members?.length ? <li className="text-sm text-textSubtle">No members added yet.</li> : null}
                  </ul>

                  <MemberComposer onSubmit={(payload) => handleAddMember(family.id, payload)} busy={busy} />
                </>
              ) : (
                <p className="mt-3 text-sm text-textSubtle">Collapsed. Click Edit family to continue changes.</p>
              )}
            </article>
          ))}

          {!families.length ? (
            <div className="rounded-xl border border-border bg-card p-6 text-sm text-textSubtle shadow-calm">
              No families added yet. Use the Add family button in the bottom-right corner.
            </div>
          ) : null}
        </div>
      )}

      {showFamilyForm ? (
        <form
          onSubmit={handleAddFamily}
          className="fixed bottom-20 right-4 z-20 w-[min(460px,calc(100vw-2rem))] rounded-xl border border-border bg-card p-4 shadow-calm"
        >
          <h4 className="mb-2 text-base font-semibold text-textMain">Add family</h4>
          <div className="space-y-2">
            <input
              type="text"
              value={familyDraft.family_name}
              onChange={(event) => setFamilyDraft((prev) => ({ ...prev, family_name: event.target.value }))}
              placeholder="Family name"
              className="w-full rounded-md border border-border bg-white px-3 py-2 text-sm outline-none ring-accent/30 transition focus:ring"
            />
            <textarea
              value={familyDraft.note}
              onChange={(event) => setFamilyDraft((prev) => ({ ...prev, note: event.target.value }))}
              placeholder="Note"
              rows={2}
              className="w-full rounded-md border border-border bg-white px-3 py-2 text-sm outline-none ring-accent/30 transition focus:ring"
            />
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowFamilyForm(false)}
              className="rounded-md border border-border px-3 py-1.5 text-sm text-textMain"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-md bg-accent px-4 py-1.5 text-sm font-medium text-white disabled:opacity-60"
            >
              Save family
            </button>
          </div>
        </form>
      ) : null}

      <button
        type="button"
        onClick={() => setShowFamilyForm(true)}
        className="fixed bottom-5 right-5 z-20 rounded-full bg-accent px-5 py-3 text-sm font-semibold text-white shadow-calm"
      >
        Add family
      </button>
    </section>
  );
}
