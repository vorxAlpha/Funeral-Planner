'use client';

import { useEffect, useMemo, useState } from 'react';
import { getAdminsData, getStepData } from '@/lib/api';
import { STEPS } from '@/lib/steps';

export default function YourTasksScreen() {
  const [admins, setAdmins] = useState([]);
  const [selectedAdmin, setSelectedAdmin] = useState('');
  const [tasksByStep, setTasksByStep] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      const [adminsResult, allStepResults] = await Promise.all([
        getAdminsData(),
        Promise.all(STEPS.map((step) => getStepData(step.id)))
      ]);

      const adminList = Array.isArray(adminsResult.admins) ? adminsResult.admins : [];
      setAdmins(adminList);

      const nextTasksByStep = {};
      STEPS.forEach((step, index) => {
        const tasks = Array.isArray(allStepResults[index]?.tasks) ? allStepResults[index].tasks : [];
        nextTasksByStep[step.id] = tasks;
      });

      setTasksByStep(nextTasksByStep);
      if (adminList.length) {
        setSelectedAdmin((prev) => prev || adminList[0].name);
      }
      setLoading(false);
    }

    loadData();
  }, []);

  const filteredSections = useMemo(() => {
    const selected = String(selectedAdmin || '').trim().toLowerCase();

    return STEPS.map((step) => {
      const allTasks = Array.isArray(tasksByStep[step.id]) ? tasksByStep[step.id] : [];
      const incompleteAssignedOrUnassigned = allTasks.filter((task) => {
        const assigned = String(task.assigned_to || '').trim().toLowerCase();
        const isIncomplete = String(task.status || 'open').toLowerCase() !== 'complete';
        const isUnassigned = !assigned;
        return isIncomplete && (assigned === selected || isUnassigned);
      });

      return {
        ...step,
        tasks: incompleteAssignedOrUnassigned
      };
    });
  }, [selectedAdmin, tasksByStep]);

  const unassignedCount = useMemo(() => {
    return STEPS.reduce((count, step) => {
      const allTasks = Array.isArray(tasksByStep[step.id]) ? tasksByStep[step.id] : [];
      const perStep = allTasks.filter((task) => {
        const assigned = String(task.assigned_to || '').trim();
        const isIncomplete = String(task.status || 'open').toLowerCase() !== 'complete';
        return isIncomplete && !assigned;
      }).length;
      return count + perStep;
    }, 0);
  }, [tasksByStep]);

  return (
    <section className="mx-auto w-full max-w-5xl space-y-4">
      <header className="rounded-xl border border-border bg-card p-5 shadow-calm">
        <h2 className="text-2xl font-semibold tracking-tight text-textMain">Your tasks</h2>
        <p className="mt-1 text-sm text-textSubtle">
          Select an admin to view all incomplete assigned checklist items grouped by section.
        </p>
      </header>

      <section className="rounded-xl border border-border bg-card p-5 shadow-calm">
        <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <label htmlFor="which-admin" className="mb-2 block text-sm font-medium text-textMain">
              Which admin
            </label>
            <select
              id="which-admin"
              value={selectedAdmin}
              onChange={(event) => setSelectedAdmin(event.target.value)}
              className="w-full max-w-sm rounded-md border border-border bg-white px-3 py-2 text-sm outline-none ring-accent/30 transition focus:ring"
            >
              {!admins.length ? <option value="">No admins available</option> : null}
              {admins.map((admin) => (
                <option key={admin.id} value={admin.name}>
                  {admin.name}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800">
            <p className="font-medium">Unassigned tasks</p>
            <p>{unassignedCount}</p>
          </div>
        </div>
      </section>

      {loading ? (
        <section className="rounded-xl border border-border bg-card p-6 text-sm text-textSubtle shadow-calm">
          Loading assigned tasks...
        </section>
      ) : (
        <div className="space-y-3">
          {filteredSections.map((section) => (
            <section key={section.id} className="rounded-xl border border-border bg-card p-4 shadow-calm">
              <h3 className="text-lg font-semibold text-textMain">
                {section.id}. {section.title}
              </h3>
              <ul className="mt-2 space-y-2">
                {section.tasks.map((task) => (
                  <li
                    key={task.id}
                    className={[
                      'rounded-md border p-3 text-sm text-textMain',
                      String(task.assigned_to || '').trim()
                        ? 'border-border bg-surface'
                        : 'border-amber-300 bg-amber-100'
                    ].join(' ')}
                  >
                    {task.task}
                    {!String(task.assigned_to || '').trim() ? (
                      <span className="ml-2 rounded bg-amber-200 px-2 py-0.5 text-xs font-medium text-amber-900">
                        Unassigned
                      </span>
                    ) : null}
                  </li>
                ))}
                {!section.tasks.length ? (
                  <li className="text-sm text-textSubtle">No incomplete items assigned or unassigned in this section.</li>
                ) : null}
              </ul>
            </section>
          ))}
        </div>
      )}
    </section>
  );
}
