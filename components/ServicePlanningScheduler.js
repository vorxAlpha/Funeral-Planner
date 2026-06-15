'use client';

import { useEffect, useMemo, useState } from 'react';
import { getScheduleData, saveScheduleData } from '@/lib/api';

const SLOT_MINUTES = 15;
const TOTAL_SLOTS = 96;
const ROW_HEIGHT = 20;
const EVENT_COLORS = ['#111827', '#7c2d12', '#1f2937', '#065f46', '#7e22ce', '#0c4a6e', '#7f1d1d', '#1e3a8a'];

function formatSlotLabel(slotIndex) {
  const totalMinutes = slotIndex * SLOT_MINUTES;
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

function toSlotDuration(minutes) {
  const parsed = Number(minutes || 0);
  if (!parsed || parsed < SLOT_MINUTES) return 1;
  return Math.max(1, Math.round(parsed / SLOT_MINUTES));
}

function isRangeFree(startSlot, durationSlots, scheduledItems, ignoreId = '') {
  const endSlot = startSlot + durationSlots;
  return !scheduledItems.some((item) => {
    if (ignoreId && String(item.id) === String(ignoreId)) return false;
    const itemEnd = item.startSlot + item.durationSlots;
    return startSlot < itemEnd && endSlot > item.startSlot;
  });
}

function findAvailableStart(startSlot, durationSlots, scheduledItems, ignoreId = '') {
  const maxStart = TOTAL_SLOTS - durationSlots;
  for (let cursor = Math.max(0, startSlot); cursor <= maxStart; cursor += 1) {
    if (isRangeFree(cursor, durationSlots, scheduledItems, ignoreId)) {
      return cursor;
    }
  }
  return null;
}

export default function ServicePlanningScheduler() {
  const [eventDraft, setEventDraft] = useState({ name: '', description: '', duration: '30' });
  const [eventPool, setEventPool] = useState([]);
  const [colorIndex, setColorIndex] = useState(0);
  const [days, setDays] = useState([{ id: 'day-1', label: 'Day 1', scheduledItems: [] }]);
  const [activeDayId, setActiveDayId] = useState('day-1');
  const [selectedScheduledId, setSelectedScheduledId] = useState('');
  const [selectedDescriptionDraft, setSelectedDescriptionDraft] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const result = await getScheduleData();
      const loadedPool = Array.isArray(result.event_pool) ? result.event_pool : [];
      const loadedDays = Array.isArray(result.days) && result.days.length
        ? result.days
        : [{ id: 'day-1', label: 'Day 1', scheduledItems: [] }];
      setEventPool(loadedPool);
      setDays(loadedDays);
      setActiveDayId(loadedDays[0].id);
      setColorIndex(loadedPool.length);
      setLoading(false);
    }
    load();
  }, []);

  const timeSlots = useMemo(() => Array.from({ length: TOTAL_SLOTS }, (_, i) => i), []);
  const activeDay = useMemo(() => days.find((day) => day.id === activeDayId) || days[0], [days, activeDayId]);
  const activeScheduledItems = activeDay?.scheduledItems || [];
  const selectedScheduledItem = useMemo(
    () => activeScheduledItems.find((item) => item.id === selectedScheduledId) || null,
    [activeScheduledItems, selectedScheduledId]
  );

  useEffect(() => {
    setSelectedDescriptionDraft(selectedScheduledItem?.description || '');
  }, [selectedScheduledItem]);

  function applyDayUpdate(currentDays, currentActiveDayId, updater) {
    return currentDays.map((day) => {
      if (day.id !== currentActiveDayId) return day;
      const items = day.scheduledItems || [];
      return { ...day, scheduledItems: typeof updater === 'function' ? updater(items) : updater };
    });
  }

  async function persist(nextPool, nextDays) {
    await saveScheduleData({ event_pool: nextPool, days: nextDays });
  }

  function handleAddEvent(event) {
    event.preventDefault();
    const name = eventDraft.name.trim();
    if (!name) return;

    const durationSlots = toSlotDuration(eventDraft.duration);
    const nextColor = EVENT_COLORS[colorIndex % EVENT_COLORS.length];
    const newEvent = {
      id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name,
      description: eventDraft.description.trim(),
      durationSlots,
      color: nextColor
    };
    const nextPool = [newEvent, ...eventPool];
    setEventPool(nextPool);
    setColorIndex((prev) => prev + 1);
    setEventDraft({ name: '', description: '', duration: '30' });
    persist(nextPool, days);
  }

  function handleDragStartFromPool(item, dragEvent) {
    dragEvent.dataTransfer.setData('application/json', JSON.stringify({ source: 'pool', eventId: item.id }));
  }

  function handleDragStartFromSchedule(item, dragEvent) {
    dragEvent.dataTransfer.setData('application/json', JSON.stringify({ source: 'schedule', scheduledId: item.id }));
  }

  function handleDrop(slotIndex, dragEvent) {
    dragEvent.preventDefault();
    let payload;
    try { payload = JSON.parse(dragEvent.dataTransfer.getData('application/json')); } catch { return; }
    if (!payload || !payload.source) return;

    if (payload.source === 'pool') {
      const droppedEvent = eventPool.find((item) => item.id === payload.eventId);
      if (!droppedEvent) return;

      const targetStart = findAvailableStart(slotIndex, droppedEvent.durationSlots, activeScheduledItems);
      if (targetStart === null) { window.alert('No available space for this event in the remaining timeline.'); return; }

      const newItem = {
        id: `sch-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        eventId: droppedEvent.id,
        name: droppedEvent.name,
        description: droppedEvent.description || '',
        durationSlots: droppedEvent.durationSlots,
        startSlot: targetStart,
        color: droppedEvent.color
      };
      const nextDays = applyDayUpdate(days, activeDayId, (prev) => [...prev, newItem]);
      const nextPool = eventPool.filter((item) => item.id !== droppedEvent.id);
      setDays(nextDays);
      setEventPool(nextPool);
      persist(nextPool, nextDays);
      return;
    }

    if (payload.source === 'schedule') {
      const dragged = activeScheduledItems.find((item) => item.id === payload.scheduledId);
      if (!dragged) return;

      const targetStart = findAvailableStart(slotIndex, dragged.durationSlots, activeScheduledItems, dragged.id);
      if (targetStart === null) { window.alert('No available space to move this event there.'); return; }

      const nextDays = applyDayUpdate(days, activeDayId, (prev) =>
        prev.map((item) => (item.id === dragged.id ? { ...item, startSlot: targetStart } : item))
      );
      setDays(nextDays);
      persist(eventPool, nextDays);
    }
  }

  function unscheduleEvent(scheduledId) {
    const item = activeScheduledItems.find((entry) => entry.id === scheduledId);
    if (!item) return;

    const nextDays = applyDayUpdate(days, activeDayId, (prev) => prev.filter((entry) => entry.id !== scheduledId));
    const nextPool = [
      { id: item.eventId, name: item.name, description: item.description || '', durationSlots: item.durationSlots, color: item.color },
      ...eventPool
    ];
    setDays(nextDays);
    setEventPool(nextPool);
    if (selectedScheduledId === scheduledId) setSelectedScheduledId('');
    persist(nextPool, nextDays);
  }

  function deleteScheduledEvent(scheduledId) {
    const nextDays = applyDayUpdate(days, activeDayId, (prev) => prev.filter((entry) => entry.id !== scheduledId));
    setDays(nextDays);
    if (selectedScheduledId === scheduledId) setSelectedScheduledId('');
    persist(eventPool, nextDays);
  }

  function saveScheduledDescription() {
    if (!selectedScheduledItem) return;
    const trimmed = selectedDescriptionDraft.trim();
    const nextDays = applyDayUpdate(days, activeDayId, (prev) =>
      prev.map((item) => (item.id === selectedScheduledItem.id ? { ...item, description: trimmed } : item))
    );
    setDays(nextDays);
    persist(eventPool, nextDays);
  }

  function deletePoolEvent(eventId) {
    const nextPool = eventPool.filter((item) => item.id !== eventId);
    setEventPool(nextPool);
    persist(nextPool, days);
  }

  function handleAddDay() {
    const nextNumber = days.length + 1;
    const nextDay = { id: `day-${nextNumber}-${Date.now()}`, label: `Day ${nextNumber}`, scheduledItems: [] };
    const nextDays = [...days, nextDay];
    setDays(nextDays);
    setActiveDayId(nextDay.id);
    persist(eventPool, nextDays);
  }

  if (loading) {
    return (
      <section className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="rounded-xl border border-border bg-card p-6 text-sm text-textSubtle shadow-calm">Loading schedule...</div>
      </section>
    );
  }

  return (
    <section className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <article className="rounded-xl border border-border bg-card p-4 shadow-calm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-semibold text-textMain">24-hour schedule (15 min slots)</h3>
          <button type="button" onClick={handleAddDay} className="rounded-md border border-border bg-white px-3 py-1.5 text-xs font-medium text-textMain">
            Add day
          </button>
        </div>

        <div className="mb-3 flex flex-wrap gap-2">
          {days.map((day) => (
            <button
              key={day.id}
              type="button"
              onClick={() => setActiveDayId(day.id)}
              className={['rounded-md px-3 py-1.5 text-xs font-medium transition-colors', day.id === activeDayId ? 'bg-accent text-white' : 'border border-border bg-white text-textMain'].join(' ')}
            >
              {day.label}
            </button>
          ))}
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[640px]">
            <div className="grid grid-cols-[72px_1fr]">
              <div className="text-xs font-medium text-textSubtle">Time</div>
              <div className="text-xs font-medium text-textSubtle">Schedule</div>
            </div>
            <div className="grid grid-cols-[72px_1fr]">
              <div>
                {timeSlots.map((slot) => (
                  <div key={`label-${slot}`} className="h-5 pr-2 text-right text-[10px] text-textSubtle">
                    {slot % 4 === 0 ? formatSlotLabel(slot) : ''}
                  </div>
                ))}
              </div>
              <div className="relative" style={{ height: `${TOTAL_SLOTS * ROW_HEIGHT}px` }}>
                <div className="absolute inset-0">
                  {timeSlots.map((slot) => (
                    <div key={`drop-${slot}`} onDragOver={(event) => event.preventDefault()} onDrop={(event) => handleDrop(slot, event)} className="h-5 border-b border-border/70" />
                  ))}
                </div>
                {activeScheduledItems.map((item) => (
                  <div
                    key={item.id}
                    draggable
                    onDragStart={(event) => handleDragStartFromSchedule(item, event)}
                    onClick={() => setSelectedScheduledId(item.id)}
                    className="absolute left-1 right-1 cursor-grab rounded px-2 py-1 text-xs text-white"
                    style={{ top: `${item.startSlot * ROW_HEIGHT + 1}px`, height: `${item.durationSlots * ROW_HEIGHT - 2}px`, backgroundColor: item.color || '#111827' }}
                    title={`${item.name} (${item.durationSlots * SLOT_MINUTES} min)`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="line-clamp-2 break-words">{item.name}</span>
                      <div className="flex items-center gap-1">
                        <button type="button" onClick={() => unscheduleEvent(item.id)} onMouseDown={(e) => e.stopPropagation()} className="rounded border border-white/30 px-1 text-[10px]" title="Move back to event list">pool</button>
                        <button type="button" onClick={() => deleteScheduledEvent(item.id)} onMouseDown={(e) => e.stopPropagation()} className="rounded border border-white/30 px-1 text-[10px]" title="Delete event">del</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </article>

      <article className="relative rounded-xl border border-border bg-card p-4 shadow-calm">
        <h3 className="mb-3 text-lg font-semibold text-textMain">Add events and duration</h3>
        <form onSubmit={handleAddEvent} className="space-y-2">
          <input type="text" value={eventDraft.name} onChange={(event) => setEventDraft((prev) => ({ ...prev, name: event.target.value }))} placeholder="Event name" className="w-full rounded-md border border-border bg-white px-3 py-2 text-sm outline-none ring-accent/30 transition focus:ring" />
          <textarea value={eventDraft.description} onChange={(event) => setEventDraft((prev) => ({ ...prev, description: event.target.value }))} placeholder="Event description (optional)" rows={3} className="w-full rounded-md border border-border bg-white px-3 py-2 text-sm leading-relaxed outline-none ring-accent/30 transition focus:ring" />
          <label className="block text-xs font-medium text-textSubtle">Duration (minutes)</label>
          <select value={eventDraft.duration} onChange={(event) => setEventDraft((prev) => ({ ...prev, duration: event.target.value }))} className="w-full rounded-md border border-border bg-white px-3 py-2 text-sm outline-none ring-accent/30 transition focus:ring">
            {[15, 30, 45, 60, 75, 90, 105, 120, 150, 180, 210, 240].map((mins) => (
              <option key={mins} value={String(mins)}>{mins} minutes</option>
            ))}
          </select>
          <button type="submit" className="w-full rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition hover:opacity-95">Add event</button>
        </form>

        <div className="mt-4 space-y-2">
          <p className="text-xs font-medium text-textSubtle">Drag these into the schedule</p>
          {eventPool.map((item) => (
            <div
              key={item.id}
              draggable
              onDragStart={(event) => handleDragStartFromPool(item, event)}
              className="cursor-grab rounded px-2 py-2 text-xs text-white"
              style={{ height: `${Math.max(24, item.durationSlots * 14)}px`, backgroundColor: item.color || '#111827' }}
              title={`${item.durationSlots * SLOT_MINUTES} min`}
            >
              <div className="flex items-start justify-between gap-1">
                <p className="line-clamp-2 break-words">{item.name}</p>
                <button type="button" onClick={() => deletePoolEvent(item.id)} className="rounded border border-white/30 px-1 text-[10px]" title="Delete event">del</button>
              </div>
              {item.description ? <p className="mt-1 line-clamp-2 break-words text-[10px] text-white/90">{item.description}</p> : null}
            </div>
          ))}
          {!eventPool.length ? <p className="text-xs text-textSubtle">No unscheduled events.</p> : null}
        </div>

        {selectedScheduledItem ? (
          <div className="absolute inset-0 z-10 rounded-xl border border-border bg-card/95 p-4 backdrop-blur-sm">
            <div className="mb-2 flex items-start justify-between gap-2">
              <h4 className="text-base font-semibold text-textMain">Event details</h4>
              <button type="button" onClick={() => setSelectedScheduledId('')} className="rounded-md border border-border bg-white px-2 py-1 text-xs text-textMain">Close</button>
            </div>
            <div className="space-y-2 text-sm text-textMain">
              <p><span className="font-medium">Name:</span> {selectedScheduledItem.name}</p>
              <p><span className="font-medium">Duration:</span> {selectedScheduledItem.durationSlots * SLOT_MINUTES} minutes</p>
              <p><span className="font-medium">Start:</span> {formatSlotLabel(selectedScheduledItem.startSlot)}</p>
              <div>
                <p className="mb-1 font-medium">Description:</p>
                <textarea
                  value={selectedDescriptionDraft}
                  onChange={(event) => setSelectedDescriptionDraft(event.target.value)}
                  rows={4}
                  className="w-full rounded-md border border-border bg-surface p-2 text-sm leading-relaxed text-textMain outline-none ring-accent/30 transition focus:ring"
                  placeholder="No description provided."
                />
                <div className="mt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={saveScheduledDescription}
                    className="rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white"
                  >
                    Save description
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </article>
    </section>
  );
}
