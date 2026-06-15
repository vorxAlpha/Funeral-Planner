import { STEPS } from '@/lib/steps';

const baseTasks = {
  '1': [
    { id: 't-1', step_id: '1', task: 'Notify close family members', assigned_to: 'Asha', status: 'open' },
    { id: 't-2', step_id: '1', task: 'Locate will and key documents', assigned_to: 'Ravi', status: 'complete' }
  ],
  '2': [{ id: 't-3', step_id: '2', task: 'Contact two funeral homes for availability', assigned_to: 'Mina', status: 'open' }]
};

const baseUpdates = {
  '1': [
    { id: 'u-1', step_id: '1', user: 'John', message: 'Hospital paperwork is complete.', timestamp: '2026-06-14T09:15:00.000Z' },
    { id: 'u-2', step_id: '1', user: 'Priya', message: 'Family group call scheduled for 7 PM.', timestamp: '2026-06-14T10:05:00.000Z' }
  ],
  '3': [{ id: 'u-3', step_id: '3', user: 'John', message: 'Suggested Buddhist chanting support.', timestamp: '2026-06-14T10:40:00.000Z' }]
};

const defaultFamily = [
  { name: 'Asha', phone: '', role: 'Primary coordinator' },
  { name: 'Ravi', phone: '', role: 'Documents and legal' },
  { name: 'Mina', phone: '', role: 'Service logistics' }
];

let adminStore = defaultFamily.map((admin) => ({ ...admin }));

function defaultStep(stepId) {
  const step = STEPS.find((item) => item.id === String(stepId));
  return {
    step: {
      step_id: String(stepId),
      title: step ? step.title : 'Unknown Step',
      status: 'Not started',
      notes: ''
    },
    tasks: baseTasks[String(stepId)] || [],
    updates: (baseUpdates[String(stepId)] || []).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)),
    family: adminStore.map((admin) => ({ ...admin }))
  };
}

const memoryStore = {};

const guestStore = {
  families: [
    {
      id: 'gf-1',
      family_name: 'Patel Family',
      note: 'Need 2 vegetarian plates',
      created_at: '2026-06-14T12:00:00.000Z'
    }
  ],
  members: [
    {
      id: 'gm-1',
      family_id: 'gf-1',
      first_name: 'Anita',
      middle_name: '',
      last_name: 'Patel',
      type: 'adult',
      created_at: '2026-06-14T12:10:00.000Z'
    },
    {
      id: 'gm-2',
      family_id: 'gf-1',
      first_name: 'Rohan',
      middle_name: '',
      last_name: 'Patel',
      type: 'child',
      created_at: '2026-06-14T12:11:00.000Z'
    }
  ]
};

export function getMockStepData(stepId) {
  if (!memoryStore[String(stepId)]) {
    memoryStore[String(stepId)] = defaultStep(stepId);
  }
  memoryStore[String(stepId)].family = adminStore.map((admin) => ({ ...admin }));
  return structuredClone(memoryStore[String(stepId)]);
}

export function saveMockNotes(stepId, notes) {
  const data = getMockStepData(stepId);
  data.step.notes = notes;
  data.step.status = deriveStatus(data.tasks);
  memoryStore[String(stepId)] = data;
  return structuredClone(data);
}

export function upsertMockTask(stepId, taskPayload) {
  const data = getMockStepData(stepId);
  const taskId = taskPayload.id || `t-${Date.now()}`;
  const idx = data.tasks.findIndex((task) => task.id === taskId);
  const maxOrder = data.tasks.reduce((max, task) => Math.max(max, Number(task.task_order || 0)), 0);

  const taskRecord = {
    id: taskId,
    step_id: String(stepId),
    task: taskPayload.task || '',
    notes: taskPayload.notes || '',
    assigned_to: taskPayload.assigned_to || '',
    status: taskPayload.status === 'complete' ? 'complete' : 'open',
    task_order: Number(taskPayload.task_order || (idx >= 0 ? data.tasks[idx].task_order : maxOrder + 1))
  };

  if (idx >= 0) {
    data.tasks[idx] = { ...data.tasks[idx], ...taskRecord };
  } else {
    data.tasks.unshift(taskRecord);
  }

  data.step.status = deriveStatus(data.tasks);
  memoryStore[String(stepId)] = data;
  return structuredClone(data);
}

export function deleteMockTask(stepId, payload) {
  const data = getMockStepData(stepId);
  const taskId = String(payload.id || '').trim();
  if (!taskId) return structuredClone(data);

  data.tasks = data.tasks.filter((task) => String(task.id) !== taskId);
  data.tasks = normalizeTaskOrder(data.tasks);
  data.step.status = deriveStatus(data.tasks);
  memoryStore[String(stepId)] = data;
  return structuredClone(data);
}

export function reorderMockTasks(stepId, payload) {
  const data = getMockStepData(stepId);
  const orderedIds = Array.isArray(payload.ordered_ids) ? payload.ordered_ids.map(String) : [];
  if (!orderedIds.length) return structuredClone(data);

  const map = new Map(data.tasks.map((task) => [String(task.id), task]));
  const reordered = [];

  orderedIds.forEach((id) => {
    const task = map.get(id);
    if (task) reordered.push(task);
    map.delete(id);
  });

  map.forEach((task) => reordered.push(task));
  data.tasks = normalizeTaskOrder(reordered);
  memoryStore[String(stepId)] = data;
  return structuredClone(data);
}

export function addMockUpdate(stepId, updatePayload) {
  const data = getMockStepData(stepId);
  const newUpdate = {
    id: `u-${Date.now()}`,
    step_id: String(stepId),
    user: updatePayload.user,
    message: updatePayload.message,
    timestamp: new Date().toISOString()
  };

  data.updates.unshift(newUpdate);
  memoryStore[String(stepId)] = data;
  return structuredClone(data);
}

export function getMockGuestListData() {
  const families = [...guestStore.families]
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((family) => {
      const members = guestStore.members.filter((member) => member.family_id === family.id);
      return {
        ...family,
        members,
        adult_count: members.filter((member) => member.type === 'adult').length,
        child_count: members.filter((member) => member.type === 'child').length
      };
    });

  return {
    families
  };
}

export function addMockGuestFamily(payload) {
  const family = {
    id: `gf-${Date.now()}`,
    family_name: payload.family_name || '',
    note: payload.note || '',
    created_at: new Date().toISOString()
  };

  guestStore.families.unshift(family);
  return getMockGuestListData();
}

export function addMockGuestMember(payload) {
  const member = {
    id: `gm-${Date.now()}`,
    family_id: String(payload.family_id || ''),
    first_name: payload.first_name || '',
    middle_name: payload.middle_name || '',
    last_name: payload.last_name || '',
    type: payload.type === 'child' ? 'child' : 'adult',
    created_at: new Date().toISOString()
  };

  guestStore.members.unshift(member);
  return getMockGuestListData();
}

export function deleteMockGuestFamily(payload) {
  const familyId = String(payload.id || payload.family_id || '').trim();
  if (!familyId) return getMockGuestListData();

  guestStore.families = guestStore.families.filter((family) => String(family.id) !== familyId);
  guestStore.members = guestStore.members.filter((member) => String(member.family_id) !== familyId);
  return getMockGuestListData();
}

export function updateMockGuestMember(payload) {
  const memberId = String(payload.id || '').trim();
  if (!memberId) return getMockGuestListData();

  const idx = guestStore.members.findIndex((member) => member.id === memberId);
  if (idx === -1) return getMockGuestListData();

  const existing = guestStore.members[idx];
  guestStore.members[idx] = {
    ...existing,
    first_name: payload.first_name || '',
    middle_name: payload.middle_name || '',
    last_name: payload.last_name || '',
    type: payload.type === 'child' ? 'child' : 'adult'
  };

  return getMockGuestListData();
}

export function deleteMockGuestMember(payload) {
  const memberId = String(payload.id || '').trim();
  if (!memberId) return getMockGuestListData();

  guestStore.members = guestStore.members.filter((member) => member.id !== memberId);
  return getMockGuestListData();
}

export function getMockAdminsData() {
  return {
    admins: adminStore.map((admin, idx) => ({ id: String(idx + 1), ...admin }))
  };
}

export function addMockAdmin(payload) {
  const name = String(payload.name || '').trim();
  if (!name) return getMockAdminsData();

  const record = {
    name,
    phone: String(payload.phone || '').trim(),
    role: String(payload.role || '').trim()
  };

  const exists = adminStore.some((admin) => admin.name.toLowerCase() === record.name.toLowerCase());
  if (!exists) {
    adminStore = [record, ...adminStore];
  }

  return getMockAdminsData();
}

export function deleteMockAdmin(payload) {
  const name = String(payload.name || '').trim().toLowerCase();
  if (!name) return getMockAdminsData();

  adminStore = adminStore.filter((admin) => String(admin.name || '').trim().toLowerCase() !== name);
  return getMockAdminsData();
}

// --- Schedule store (Step 4) ---
let scheduleStore = {
  event_pool: [],
  days: [{ id: 'day-1', label: 'Day 1', scheduledItems: [] }]
};

export function getMockScheduleData() {
  return structuredClone(scheduleStore);
}

export function saveMockScheduleData(payload) {
  scheduleStore = {
    event_pool: Array.isArray(payload.event_pool) ? payload.event_pool : [],
    days: Array.isArray(payload.days) ? payload.days : [{ id: 'day-1', label: 'Day 1', scheduledItems: [] }]
  };
  return structuredClone(scheduleStore);
}

// --- Seating store (Step 10) ---
let seatingStore = { tables: [], assignments: {} };

export function getMockSeatingData() {
  return structuredClone(seatingStore);
}

export function saveMockSeatingData(payload) {
  seatingStore = {
    tables: Array.isArray(payload.tables) ? payload.tables : [],
    assignments: payload.assignments && typeof payload.assignments === 'object' ? { ...payload.assignments } : {}
  };
  return structuredClone(seatingStore);
}

function deriveStatus(tasks) {
  if (!tasks.length) return 'Not started';
  const completed = tasks.filter((task) => task.status === 'complete').length;
  if (completed === 0) return 'In progress';
  if (completed === tasks.length) return 'Complete';
  return 'In progress';
}

function normalizeTaskOrder(tasks) {
  return tasks.map((task, index) => ({ ...task, task_order: index + 1 }));
}
