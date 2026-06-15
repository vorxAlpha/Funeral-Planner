'use client';

import { useMemo, useState } from 'react';

export default function TaskList({ tasks, family, onSaveTask, onDeleteTask, onReorderTasks, busy }) {
  const [draftTask, setDraftTask] = useState('');
  const [draftAssignee, setDraftAssignee] = useState('');
  const [draggedTaskId, setDraggedTaskId] = useState('');
  const [expandedTaskId, setExpandedTaskId] = useState('');
  const [noteDrafts, setNoteDrafts] = useState({});

  const orderedTasks = useMemo(() => {
    return [...tasks].sort((a, b) => {
      const orderA = Number(a.task_order || 9999);
      const orderB = Number(b.task_order || 9999);
      return orderA - orderB;
    });
  }, [tasks]);

  async function handleAddTask(event) {
    event.preventDefault();
    if (!draftTask.trim()) return;

    await onSaveTask({
      task: draftTask.trim(),
      notes: '',
      assigned_to: draftAssignee.trim(),
      status: 'open'
    });

    setDraftTask('');
    setDraftAssignee('');
  }

  function onDragStart(taskId) {
    setDraggedTaskId(taskId);
  }

  async function onDropTask(targetTaskId) {
    if (!draggedTaskId || draggedTaskId === targetTaskId) {
      setDraggedTaskId('');
      return;
    }

    const ids = orderedTasks.map((task) => String(task.id));
    const from = ids.indexOf(String(draggedTaskId));
    const to = ids.indexOf(String(targetTaskId));
    if (from < 0 || to < 0) {
      setDraggedTaskId('');
      return;
    }

    const next = [...ids];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setDraggedTaskId('');
    await onReorderTasks({ ordered_ids: next });
  }

  async function handleDeleteTask(taskId) {
    const confirmed = window.confirm('Delete this task?');
    if (!confirmed) return;
    await onDeleteTask({ id: taskId });
  }

  function toggleExpanded(task) {
    setExpandedTaskId((prev) => (prev === String(task.id) ? '' : String(task.id)));
    setNoteDrafts((prev) => ({ ...prev, [task.id]: task.notes || '' }));
  }

  async function handleSaveTaskNotes(task) {
    await onSaveTask({
      id: task.id,
      task: task.task,
      notes: noteDrafts[task.id] || '',
      assigned_to: task.assigned_to,
      status: task.status,
      task_order: task.task_order
    });
  }

  return (
    <section className="rounded-xl border border-border bg-card p-5 shadow-calm">
      <h3 className="mb-3 text-lg font-semibold text-textMain">Checklist</h3>

      <form className="mb-4 grid gap-2 sm:grid-cols-[1fr_200px_auto]" onSubmit={handleAddTask}>
        <input
          type="text"
          placeholder="Add task"
          value={draftTask}
          onChange={(event) => setDraftTask(event.target.value)}
          className="rounded-md border border-border bg-white px-3 py-2 text-sm outline-none ring-accent/30 transition focus:ring"
        />

        <select
          value={draftAssignee}
          onChange={(event) => setDraftAssignee(event.target.value)}
          className="rounded-md border border-border bg-white px-3 py-2 text-sm outline-none ring-accent/30 transition focus:ring"
        >
          <option value="">Assign to</option>
          {family.map((member) => (
            <option key={member.name} value={member.name}>
              {member.name}
            </option>
          ))}
        </select>

        <button
          type="submit"
          disabled={busy}
          className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition hover:opacity-95 disabled:opacity-60"
        >
          Add
        </button>
      </form>

      <ul className="space-y-2">
        {orderedTasks.map((task) => (
          <li
            key={task.id}
            draggable={!busy}
            onDragStart={() => onDragStart(task.id)}
            onDragOver={(event) => event.preventDefault()}
            onDrop={() => onDropTask(task.id)}
            className={[
              'rounded-md border border-border p-3',
              draggedTaskId === String(task.id) ? 'opacity-60' : ''
            ].join(' ')}
          >
            <div className="w-full">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleExpanded(task)}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left text-sm text-textMain"
                >
                  <span className="cursor-move text-textSubtle" title="Drag to reorder">
                    ::
                  </span>
                  <input
                    type="checkbox"
                    checked={task.status === 'complete'}
                    onChange={(event) =>
                      onSaveTask({
                        id: task.id,
                        task: task.task,
                        notes: task.notes || '',
                        assigned_to: task.assigned_to,
                        status: event.target.checked ? 'complete' : 'open',
                        task_order: task.task_order
                      })
                    }
                    onClick={(event) => event.stopPropagation()}
                    className="mt-0.5"
                  />
                  <span className={['truncate', task.status === 'complete' ? 'line-through text-textSubtle' : ''].join(' ')}>
                    {task.task}
                  </span>
                  {task.notes ? (
                    <span className="hidden max-w-[260px] truncate text-xs text-textSubtle md:inline">
                      - {task.notes}
                    </span>
                  ) : null}
                </button>

                <span className="hidden text-xs text-textSubtle sm:inline">Assigned:</span>
                <select
                  value={task.assigned_to || ''}
                  onChange={(event) =>
                    onSaveTask({
                      id: task.id,
                      task: task.task,
                      notes: task.notes || '',
                      assigned_to: event.target.value,
                      status: task.status,
                      task_order: task.task_order
                    })
                  }
                  className="w-28 rounded-md border border-border bg-white px-2 py-1 text-xs outline-none"
                >
                  <option value="">Unassigned</option>
                  {family.map((member) => (
                    <option key={member.name} value={member.name}>
                      {member.name}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => handleDeleteTask(task.id)}
                  disabled={busy}
                  className="rounded-md border border-red-300 bg-red-50 px-2 py-1 text-xs text-red-700 disabled:opacity-60"
                >
                  Delete
                </button>
              </div>

              {expandedTaskId === String(task.id) ? (
                <div className="mt-2 space-y-2 rounded-md border border-border bg-white p-3">
                  <div className="rounded-md border border-border bg-surface p-2 text-xs text-textMain">
                    <span className="font-medium text-textSubtle">Notes:</span>{' '}
                    <span className="break-words whitespace-pre-wrap">{task.notes || 'No notes yet.'}</span>
                  </div>
                  <label className="block text-xs font-medium text-textSubtle">Edit notes</label>
                  <textarea
                    rows={4}
                    value={noteDrafts[task.id] ?? task.notes ?? ''}
                    onChange={(event) =>
                      setNoteDrafts((prev) => ({
                        ...prev,
                        [task.id]: event.target.value
                      }))
                    }
                    className="w-full rounded-md border border-border bg-white px-3 py-2 text-sm leading-relaxed outline-none ring-accent/30 transition focus:ring"
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleSaveTaskNotes(task)}
                      disabled={busy}
                      className="rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white disabled:opacity-60"
                    >
                      Save notes
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </li>
        ))}
        {!orderedTasks.length ? <li className="text-sm text-textSubtle">No tasks added yet.</li> : null}
      </ul>
    </section>
  );
}
