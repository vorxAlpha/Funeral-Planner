'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import ConsolationFeastPlanner from '@/components/ConsolationFeastPlanner';
import ServicePlanningScheduler from '@/components/ServicePlanningScheduler';
import StepLayout from '@/components/StepLayout';
import TaskList from '@/components/TaskList';
import UpdatesFeed from '@/components/UpdatesFeed';
import { addUpdate, deleteTask, getStepData, reorderTasks, saveTask } from '@/lib/api';
import { getStepTitle } from '@/lib/steps';

const EMPTY_STATE = {
  step: {
    step_id: '',
    title: '',
    status: 'Not started',
    notes: ''
  },
  tasks: [],
  updates: [],
  family: []
};

export default function StepScreen({ stepId }) {
  const [data, setData] = useState(EMPTY_STATE);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const safeStepId = useMemo(() => String(stepId || '1'), [stepId]);

  const load = useCallback(async () => {
    setLoading(true);
    const result = await getStepData(safeStepId);
    setData({
      ...EMPTY_STATE,
      ...result,
      step: {
        ...EMPTY_STATE.step,
        ...(result.step || {}),
        step_id: safeStepId,
        title: result.step?.title || getStepTitle(safeStepId)
      },
      tasks: Array.isArray(result.tasks) ? result.tasks : [],
      updates: Array.isArray(result.updates) ? result.updates : [],
      family: Array.isArray(result.family) ? result.family : []
    });
    setLoading(false);
  }, [safeStepId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleSaveTask(payload) {
    setBusy(true);
    const result = await saveTask(safeStepId, payload);
    setData((prev) => ({ ...prev, ...result }));
    setBusy(false);
  }

  async function handleDeleteTask(payload) {
    setBusy(true);
    const result = await deleteTask(safeStepId, payload);
    setData((prev) => ({ ...prev, ...result }));
    setBusy(false);
  }

  async function handleReorderTasks(payload) {
    setBusy(true);
    const result = await reorderTasks(safeStepId, payload);
    setData((prev) => ({ ...prev, ...result }));
    setBusy(false);
  }

  async function handleAddUpdate(payload) {
    setBusy(true);
    const result = await addUpdate(safeStepId, payload);
    setData((prev) => ({ ...prev, ...result }));
    setBusy(false);
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl rounded-xl border border-border bg-card p-8 text-sm text-textSubtle shadow-calm">
        Loading step details...
      </div>
    );
  }

  return (
    <StepLayout title={data.step.title || getStepTitle(safeStepId)} status={data.step.status}>
      <TaskList
        tasks={data.tasks}
        family={data.family}
        onSaveTask={handleSaveTask}
        onDeleteTask={handleDeleteTask}
        onReorderTasks={handleReorderTasks}
        busy={busy}
      />

      {safeStepId === '4' ? <ServicePlanningScheduler /> : null}
      {safeStepId === '10' ? <ConsolationFeastPlanner /> : null}

      <UpdatesFeed updates={data.updates} onAddUpdate={handleAddUpdate} busy={busy} />
    </StepLayout>
  );
}
