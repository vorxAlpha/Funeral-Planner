import {
  addMockAdmin,
  addMockGuestFamily,
  addMockGuestMember,
  addMockUpdate,
  deleteMockAdmin,
  deleteMockGuestFamily,
  deleteMockTask,
  deleteMockGuestMember,
  getMockAdminsData,
  getMockGuestListData,
  getMockScheduleData,
  getMockSeatingData,
  getMockStepData,
  saveMockNotes,
  saveMockScheduleData,
  saveMockSeatingData,
  reorderMockTasks,
  updateMockGuestMember,
  upsertMockTask
} from '@/lib/mockData';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();

function buildUrl(route, query = {}) {
  const url = new URL(API_BASE);
  if (route) {
    url.searchParams.set('path', route);
  }
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      url.searchParams.set(key, String(value));
    }
  });
  return url.toString();
}

async function request(route, options = {}, query = {}) {
  if (!API_BASE) {
    throw new Error('API base URL is not configured');
  }

  const headers = {
    ...(options.headers || {})
  };

  // Apps Script web apps handle JSON payloads reliably when sent as text/plain,
  // which also avoids browser CORS preflight for simple POST requests.
  if (options.body && !headers['Content-Type'] && !headers['content-type']) {
    headers['Content-Type'] = 'text/plain;charset=utf-8';
  }

  const response = await fetch(buildUrl(route, query), {
    headers,
    cache: 'no-store',
    ...options
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Request failed: ${response.status}`);
  }

  const data = await response.json();
  if ((typeof data.status === 'number' && data.status >= 400) || data.error) {
    throw new Error(data.error || `API error: ${data.status}`);
  }

  return data;
}

export async function getStepData(stepId) {
  try {
    return await request('data', {}, { step_id: stepId });
  } catch {
    return getMockStepData(stepId);
  }
}

export async function saveNotes(stepId, notes) {
  try {
    return await request('notes', {
      method: 'POST',
      body: JSON.stringify({ route: 'notes', step_id: String(stepId), notes })
    });
  } catch {
    return saveMockNotes(stepId, notes);
  }
}

export async function saveTask(stepId, taskPayload) {
  try {
    return await request('task', {
      method: 'POST',
      body: JSON.stringify({ route: 'task', step_id: String(stepId), ...taskPayload })
    });
  } catch {
    return upsertMockTask(stepId, taskPayload);
  }
}

export async function deleteTask(stepId, taskPayload) {
  try {
    return await request('task-delete', {
      method: 'POST',
      body: JSON.stringify({ route: 'task-delete', step_id: String(stepId), ...taskPayload })
    });
  } catch {
    return deleteMockTask(stepId, taskPayload);
  }
}

export async function reorderTasks(stepId, taskPayload) {
  try {
    return await request('task-reorder', {
      method: 'POST',
      body: JSON.stringify({ route: 'task-reorder', step_id: String(stepId), ...taskPayload })
    });
  } catch {
    return reorderMockTasks(stepId, taskPayload);
  }
}

export async function addUpdate(stepId, updatePayload) {
  try {
    return await request('update', {
      method: 'POST',
      body: JSON.stringify({ route: 'update', step_id: String(stepId), ...updatePayload })
    });
  } catch {
    return addMockUpdate(stepId, updatePayload);
  }
}

export async function getGuestListData() {
  try {
    return await request('guest-list');
  } catch {
    return getMockGuestListData();
  }
}

export async function addGuestFamily(payload) {
  try {
    return await request('guest-family', {
      method: 'POST',
      body: JSON.stringify({ route: 'guest-family', ...payload })
    });
  } catch {
    return addMockGuestFamily(payload);
  }
}

export async function addGuestMember(payload) {
  try {
    return await request('guest-member', {
      method: 'POST',
      body: JSON.stringify({ route: 'guest-member', ...payload })
    });
  } catch {
    return addMockGuestMember(payload);
  }
}

export async function deleteGuestFamily(payload) {
  try {
    return await request('guest-family-delete', {
      method: 'POST',
      body: JSON.stringify({ route: 'guest-family-delete', ...payload })
    });
  } catch {
    return deleteMockGuestFamily(payload);
  }
}

export async function updateGuestMember(payload) {
  try {
    return await request('guest-member-update', {
      method: 'POST',
      body: JSON.stringify({ route: 'guest-member-update', ...payload })
    });
  } catch {
    return updateMockGuestMember(payload);
  }
}

export async function deleteGuestMember(payload) {
  try {
    return await request('guest-member-delete', {
      method: 'POST',
      body: JSON.stringify({ route: 'guest-member-delete', ...payload })
    });
  } catch {
    return deleteMockGuestMember(payload);
  }
}

export async function getAdminsData() {
  try {
    return await request('admins');
  } catch {
    return getMockAdminsData();
  }
}

export async function addAdmin(payload) {
  try {
    return await request('admin-add', {
      method: 'POST',
      body: JSON.stringify({ route: 'admin-add', ...payload })
    });
  } catch {
    return addMockAdmin(payload);
  }
}

export async function deleteAdmin(payload) {
  try {
    return await request('admin-delete', {
      method: 'POST',
      body: JSON.stringify({ route: 'admin-delete', ...payload })
    });
  } catch {
    return deleteMockAdmin(payload);
  }
}

export async function getScheduleData() {
  try {
    return await request('schedule');
  } catch {
    return getMockScheduleData();
  }
}

export async function saveScheduleData(payload) {
  try {
    return await request('schedule-save', {
      method: 'POST',
      body: JSON.stringify({ route: 'schedule-save', event_pool: payload.event_pool, days: payload.days })
    });
  } catch {
    return saveMockScheduleData(payload);
  }
}

export async function getSeatingData() {
  try {
    return await request('seating');
  } catch {
    return getMockSeatingData();
  }
}

export async function saveSeatingData(payload) {
  try {
    return await request('seating-save', {
      method: 'POST',
      body: JSON.stringify({ route: 'seating-save', tables: payload.tables, assignments: payload.assignments })
    });
  } catch {
    return saveMockSeatingData(payload);
  }
}
