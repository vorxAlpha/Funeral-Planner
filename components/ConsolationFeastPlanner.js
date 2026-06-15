'use client';

import { useEffect, useMemo, useState } from 'react';
import { getGuestListData, getSeatingData, saveSeatingData } from '@/lib/api';

function memberEmoji(type) {
  return String(type) === 'child' ? '🧒' : '🧑';
}

export default function ConsolationFeastPlanner() {
  const [families, setFamilies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tables, setTables] = useState([]);
  const [memberAssignments, setMemberAssignments] = useState({});

  useEffect(() => {
    async function loadAll() {
      setLoading(true);
      const [guestResult, seatingResult] = await Promise.all([getGuestListData(), getSeatingData()]);
      setFamilies(Array.isArray(guestResult.families) ? guestResult.families : []);
      setTables(Array.isArray(seatingResult.tables) ? seatingResult.tables : []);
      setMemberAssignments(
        seatingResult.assignments && typeof seatingResult.assignments === 'object'
          ? seatingResult.assignments
          : {}
      );
      setLoading(false);
    }
    loadAll();
  }, []);

  const memberIndex = useMemo(() => {
    const index = {};
    families.forEach((family) => {
      (family.members || []).forEach((member) => {
        index[String(member.id)] = { ...member, family_id: family.id, family_name: family.family_name };
      });
    });
    return index;
  }, [families]);

  const availableFamilies = useMemo(() => {
    return families
      .map((family) => {
        const unseatedMembers = (family.members || []).filter((member) => !memberAssignments[String(member.id)]);
        return {
          ...family,
          members: unseatedMembers
        };
      })
      .filter((family) => family.members.length > 0);
  }, [families, memberAssignments]);

  async function persist(nextTables, nextAssignments) {
    await saveSeatingData({ tables: nextTables, assignments: nextAssignments });
  }

  function addTable() {
    const nextTables = [
      ...tables,
      { id: `table-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, label: `Table ${tables.length + 1}` }
    ];
    setTables(nextTables);
    persist(nextTables, memberAssignments);
  }

  function deleteTable(tableId) {
    const nextTables = tables.filter((table) => table.id !== tableId);
    const nextAssignments = { ...memberAssignments };
    Object.keys(nextAssignments).forEach((memberId) => {
      if (nextAssignments[memberId] === tableId) delete nextAssignments[memberId];
    });
    setTables(nextTables);
    setMemberAssignments(nextAssignments);
    persist(nextTables, nextAssignments);
  }

  function unassignMember(memberId) {
    const nextAssignments = { ...memberAssignments };
    delete nextAssignments[String(memberId)];
    setMemberAssignments(nextAssignments);
    persist(tables, nextAssignments);
  }

  function onDropToGuests(event) {
    event.preventDefault();
    let payload;
    try {
      payload = JSON.parse(event.dataTransfer.getData('application/json'));
    } catch {
      return;
    }
    if (!payload) return;
    if (payload.type === 'member') {
      unassignMember(payload.memberId);
    }
  }

  function onDragStartFamily(event, familyId) {
    event.dataTransfer.setData('application/json', JSON.stringify({ type: 'family', familyId }));
  }

  function onDragStartMember(event, familyId, memberId) {
    event.dataTransfer.setData('application/json', JSON.stringify({ type: 'member', familyId, memberId }));
  }

  function onDropToTable(event, tableId) {
    event.preventDefault();

    let payload;
    try {
      payload = JSON.parse(event.dataTransfer.getData('application/json'));
    } catch {
      return;
    }

    if (!payload || !payload.type) return;

    if (payload.type === 'family') {
      const familyId = String(payload.familyId || '');
      if (!familyId) return;

      const family = families.find((item) => String(item.id) === familyId);
      if (!family) return;

      const nextAssignments = { ...memberAssignments };
      (family.members || []).forEach((member) => {
        const id = String(member.id);
        if (!nextAssignments[id]) nextAssignments[id] = tableId;
      });
      setMemberAssignments(nextAssignments);
      persist(tables, nextAssignments);
      return;
    }

    if (payload.type === 'member') {
      const memberId = String(payload.memberId || '');
      if (!memberId) return;
      const nextAssignments = { ...memberAssignments, [memberId]: tableId };
      setMemberAssignments(nextAssignments);
      persist(tables, nextAssignments);
    }
  }

  function tableData(tableId) {
    const memberIds = Object.keys(memberAssignments).filter((memberId) => memberAssignments[memberId] === tableId);
    const seatedMembers = memberIds.map((memberId) => memberIndex[memberId]).filter(Boolean);

    const familiesAtTableMap = {};
    seatedMembers.forEach((member) => {
      const familyId = String(member.family_id);
      if (!familiesAtTableMap[familyId]) {
        familiesAtTableMap[familyId] = {
          id: familyId,
          family_name: member.family_name || 'Family',
          members: []
        };
      }
      familiesAtTableMap[familyId].members.push(member);
    });

    const familiesAtTable = Object.values(familiesAtTableMap);
    const adults = seatedMembers.filter((member) => String(member.type) !== 'child').length;
    const children = seatedMembers.filter((member) => String(member.type) === 'child').length;

    return {
      familiesAtTable,
      adults,
      children
    };
  }

  return (
    <section className="space-y-4">
      <article
        className="rounded-xl border border-border bg-card p-5 shadow-calm"
        onDragOver={(event) => event.preventDefault()}
        onDrop={onDropToGuests}
      >
        <h3 className="mb-3 text-lg font-semibold text-textMain">Guests <span className="text-xs font-normal text-textSubtle">(drag members here to unseat)</span></h3>

        {loading ? (
          <p className="text-sm text-textSubtle">Loading guest list...</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {availableFamilies.map((family) => (
              <div
                key={family.id}
                draggable
                onDragStart={(event) => onDragStartFamily(event, family.id)}
                className="rounded-lg border border-border bg-surface p-3"
              >
                <p className="text-sm font-semibold text-textMain">{family.family_name}</p>
                <ul className="mt-2 space-y-1">
                  {(family.members || []).map((member) => (
                    <li
                      key={member.id}
                      draggable
                      onDragStart={(event) => onDragStartMember(event, family.id, member.id)}
                      className="rounded-md border border-border bg-white px-2 py-1 text-xs text-textMain"
                    >
                      {memberEmoji(member.type)} {[member.first_name, member.middle_name, member.last_name].filter(Boolean).join(' ')}
                    </li>
                  ))}
                  {!family.members?.length ? <li className="text-xs text-textSubtle">No members listed.</li> : null}
                </ul>
              </div>
            ))}
            {!availableFamilies.length ? <p className="text-sm text-textSubtle">All guests are currently seated.</p> : null}
          </div>
        )}
      </article>

      <article className="rounded-xl border border-border bg-card p-5 shadow-calm">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="text-lg font-semibold text-textMain">Guest seating</h3>
          <button
            type="button"
            onClick={addTable}
            className="rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white"
          >
            Add table
          </button>
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {tables.map((table) => {
            const info = tableData(table.id);
            return (
              <div
                key={table.id}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => onDropToTable(event, table.id)}
                className="rounded-lg border border-border bg-surface p-3"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-textMain">{table.label}</p>
                  <div className="flex items-center gap-2">
                    <div className="text-[11px] text-textSubtle">
                      🧑 {info.adults} | 🧒 {info.children}
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteTable(table.id)}
                      className="rounded border border-red-300 bg-red-50 px-2 py-0.5 text-[10px] text-red-700"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {info.familiesAtTable.map((family) => (
                    <div key={family.id} className="rounded-md border border-border bg-white p-2 text-xs text-textMain">
                      <p className="font-semibold">{family.family_name}</p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {(family.members || []).map((member) => (
                          <span
                            key={member.id}
                            draggable
                            onDragStart={(event) => onDragStartMember(event, family.id, member.id)}
                            className="cursor-grab rounded bg-surface px-1.5 py-0.5"
                          >
                            {memberEmoji(member.type)} {member.first_name || member.last_name || 'Guest'}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}

                  {!info.familiesAtTable.length ? (
                    <p className="text-xs text-textSubtle">Drag a family or member here.</p>
                  ) : null}
                </div>
              </div>
            );
          })}
          {!tables.length ? <p className="text-sm text-textSubtle">No tables yet. Click Add table to begin seating.</p> : null}
        </div>
      </article>
    </section>
  );
}
