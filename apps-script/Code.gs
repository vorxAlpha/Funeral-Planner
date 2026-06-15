const SHEET_STEPS = 'steps';
const SHEET_TASKS = 'tasks';
const SHEET_UPDATES = 'updates';
const SHEET_FAMILY = 'family';
const SHEET_GUEST_FAMILIES = 'guest_families';
const SHEET_GUEST_MEMBERS = 'guest_members';
const SHEET_APP_STATE = 'app_state';

function doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    const path = String(params.path || '').trim();

    if (path === 'data' || params.step_id) {
      return jsonResponse(getStepPayload_(params.step_id));
    }

    if (path === 'guest-list') {
      return jsonResponse(getGuestListPayload_());
    }

    if (path === 'admins') {
      return jsonResponse(getAdminsPayload_());
    }

    if (path === 'schedule') {
      return jsonResponse(getAppState_('schedule', { event_pool: [], days: [{ id: 'day-1', label: 'Day 1', scheduledItems: [] }] }));
    }

    if (path === 'seating') {
      return jsonResponse(getAppState_('seating', { tables: [], assignments: {} }));
    }

    return jsonResponse({ error: 'Missing route or step_id' }, 400);
  } catch (error) {
    return jsonResponse({ error: error.message || 'Unexpected server error' }, 500);
  }
}

function doPost(e) {
  try {
    const body = parseRequestBody_(e);
    const params = (e && e.parameter) || {};
    const route = String(body.route || params.path || '').trim();

    if (route === 'update' || (body.user && body.message)) {
      addUpdate_(body);
      return jsonResponse(getStepPayload_(body.step_id));
    }

    if (route === 'task' || Object.prototype.hasOwnProperty.call(body, 'task')) {
      upsertTask_(body);
      return jsonResponse(getStepPayload_(body.step_id));
    }

    if (route === 'task-delete') {
      deleteTask_(body);
      return jsonResponse(getStepPayload_(body.step_id));
    }

    if (route === 'task-reorder') {
      reorderTasks_(body);
      return jsonResponse(getStepPayload_(body.step_id));
    }

    if (route === 'notes' || Object.prototype.hasOwnProperty.call(body, 'notes')) {
      saveNotes_(body);
      return jsonResponse(getStepPayload_(body.step_id));
    }

    if (route === 'guest-family' || Object.prototype.hasOwnProperty.call(body, 'family_name')) {
      addGuestFamily_(body);
      return jsonResponse(getGuestListPayload_());
    }

    if (route === 'guest-member' || Object.prototype.hasOwnProperty.call(body, 'family_id')) {
      addGuestMember_(body);
      return jsonResponse(getGuestListPayload_());
    }

    if (route === 'guest-family-delete') {
      deleteGuestFamily_(body);
      return jsonResponse(getGuestListPayload_());
    }

    if (route === 'guest-member-update') {
      updateGuestMember_(body);
      return jsonResponse(getGuestListPayload_());
    }

    if (route === 'guest-member-delete') {
      deleteGuestMember_(body);
      return jsonResponse(getGuestListPayload_());
    }

    if (route === 'admin-delete') {
      deleteAdmin_(body);
      return jsonResponse(getAdminsPayload_());
    }

    if (route === 'admin-add' || (!route && Object.prototype.hasOwnProperty.call(body, 'name'))) {
      addAdmin_(body);
      return jsonResponse(getAdminsPayload_());
    }

    if (route === 'schedule-save') {
      saveAppState_('schedule', { event_pool: body.event_pool || [], days: body.days || [] });
      return jsonResponse(getAppState_('schedule', { event_pool: [], days: [] }));
    }

    if (route === 'seating-save') {
      saveAppState_('seating', { tables: body.tables || [], assignments: body.assignments || {} });
      return jsonResponse(getAppState_('seating', { tables: [], assignments: {} }));
    }

    return jsonResponse({ error: 'Unknown route' }, 400);
  } catch (error) {
    return jsonResponse({ error: error.message || 'Unexpected server error' }, 500);
  }
}

function parseRequestBody_(e) {
  const params = (e && e.parameter) || {};
  const raw = e && e.postData && e.postData.contents ? e.postData.contents : '';

  if (!raw) return { ...params };

  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return { ...params, ...parsed };
    }
  } catch (jsonError) {
    // Ignore and fallback to URL-encoded parsing.
  }

  const formBody = {};
  raw.split('&').forEach((chunk) => {
    if (!chunk) return;
    const parts = chunk.split('=');
    const key = decodeURIComponent(parts[0] || '').trim();
    const value = decodeURIComponent((parts.slice(1).join('=') || '').replace(/\+/g, ' '));
    if (key) formBody[key] = value;
  });

  return { ...params, ...formBody };
}

function getStepPayload_(stepId) {
  const normalizedStepId = String(stepId || '').trim();
  if (!normalizedStepId) throw new Error('step_id is required');

  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const steps = readRows_(ss.getSheetByName(SHEET_STEPS));
  const tasks = readRows_(ss.getSheetByName(SHEET_TASKS));
  const updates = readRows_(ss.getSheetByName(SHEET_UPDATES));
  const family = readRows_(ss.getSheetByName(SHEET_FAMILY));

  const step =
    steps.find((row) => String(row.step_id) === normalizedStepId) ||
    { step_id: normalizedStepId, title: '', status: 'Not started', notes: '' };

  const filteredTasks = tasks.filter((row) => String(row.step_id) === normalizedStepId);
  filteredTasks.sort((a, b) => Number(a.task_order || 9999) - Number(b.task_order || 9999));
  const filteredUpdates = updates
    .filter((row) => String(row.step_id) === normalizedStepId)
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  step.status = deriveStatus_(filteredTasks, step.status);

  return {
    step,
    tasks: filteredTasks,
    updates: filteredUpdates,
    family
  };
}

function upsertTask_(payload) {
  const stepId = String(payload.step_id || '').trim();
  if (!stepId) throw new Error('step_id is required for task');

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_TASKS);
  const rows = readRows_(sheet);
  const id = payload.id ? String(payload.id) : String(new Date().getTime());

  const record = {
    id,
    step_id: stepId,
    task: payload.task || '',
    notes: payload.notes || '',
    assigned_to: payload.assigned_to || '',
    status: payload.status === 'complete' ? 'complete' : 'open',
    task_order: String(payload.task_order || getNextTaskOrder_(rows, stepId))
  };

  const idx = rows.findIndex((row) => String(row.id) === id);
  if (idx === -1) {
    appendRow_(sheet, record);
  } else {
    record.task_order = String(payload.task_order || rows[idx].task_order || getNextTaskOrder_(rows, stepId));
    writeRowByIndex_(sheet, idx + 2, record);
  }

  refreshStepStatus_(ss, stepId);
}

function deleteTask_(payload) {
  const stepId = String(payload.step_id || '').trim();
  const taskId = String(payload.id || '').trim();
  if (!stepId) throw new Error('step_id is required for task delete');
  if (!taskId) throw new Error('id is required for task delete');

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_TASKS);
  const rows = readRows_(sheet);
  const idx = rows.findIndex((row) => String(row.id) === taskId && String(row.step_id) === stepId);
  if (idx === -1) throw new Error('task not found');

  sheet.deleteRow(idx + 2);
  normalizeTaskOrder_(sheet, stepId);
  refreshStepStatus_(ss, stepId);
}

function reorderTasks_(payload) {
  const stepId = String(payload.step_id || '').trim();
  if (!stepId) throw new Error('step_id is required for task reorder');

  const orderedIds = Array.isArray(payload.ordered_ids)
    ? payload.ordered_ids.map(String)
    : String(payload.ordered_ids || '')
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean);
  if (!orderedIds.length) throw new Error('ordered_ids is required for task reorder');

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_TASKS);
  const rows = readRows_(sheet);
  const targetRows = rows
    .map((row, idx) => ({ ...row, _rowIndex: idx + 2 }))
    .filter((row) => String(row.step_id) === stepId);

  const byId = {};
  targetRows.forEach((row) => {
    byId[String(row.id)] = row;
  });

  let order = 1;
  orderedIds.forEach((id) => {
    const row = byId[id];
    if (!row) return;
    row.task_order = String(order++);
    writeRowByIndex_(sheet, row._rowIndex, row);
    delete byId[id];
  });

  Object.keys(byId).forEach((id) => {
    const row = byId[id];
    row.task_order = String(order++);
    writeRowByIndex_(sheet, row._rowIndex, row);
  });
}

function addUpdate_(payload) {
  const stepId = String(payload.step_id || '').trim();
  if (!stepId) throw new Error('step_id is required for update');

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_UPDATES);

  appendRow_(sheet, {
    id: String(new Date().getTime()),
    step_id: stepId,
    user: payload.user || 'Anonymous',
    message: payload.message || '',
    timestamp: new Date().toISOString()
  });
}

function saveNotes_(payload) {
  const stepId = String(payload.step_id || '').trim();
  if (!stepId) throw new Error('step_id is required for notes');

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_STEPS);
  const rows = readRows_(sheet);
  const idx = rows.findIndex((row) => String(row.step_id) === stepId);

  if (idx === -1) {
    appendRow_(sheet, {
      step_id: stepId,
      title: payload.title || '',
      status: 'Not started',
      notes: payload.notes || ''
    });
  } else {
    const row = rows[idx];
    row.notes = payload.notes || '';
    writeRowByIndex_(sheet, idx + 2, row);
  }
}

function getGuestListPayload_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const families = readRows_(ss.getSheetByName(SHEET_GUEST_FAMILIES)).sort(
    (a, b) => new Date(b.created_at) - new Date(a.created_at)
  );
  const members = readRows_(ss.getSheetByName(SHEET_GUEST_MEMBERS));

  return {
    families: families.map((family) => {
      const familyMembers = members.filter((member) => String(member.family_id) === String(family.id));
      return {
        ...family,
        members: familyMembers,
        adult_count: familyMembers.filter((member) => String(member.type) === 'adult').length,
        child_count: familyMembers.filter((member) => String(member.type) === 'child').length
      };
    })
  };
}

function addGuestFamily_(payload) {
  const familyName = String(payload.family_name || '').trim();
  if (!familyName) throw new Error('family_name is required');

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_GUEST_FAMILIES);
  appendRow_(sheet, {
    id: String(new Date().getTime()),
    family_name: familyName,
    note: payload.note || '',
    created_at: new Date().toISOString()
  });
}

function addGuestMember_(payload) {
  const familyId = String(payload.family_id || '').trim();
  if (!familyId) throw new Error('family_id is required');

  const firstName = String(payload.first_name || '').trim();
  const lastName = String(payload.last_name || '').trim();
  if (!firstName && !lastName) throw new Error('first_name or last_name is required');

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_GUEST_MEMBERS);
  appendRow_(sheet, {
    id: String(new Date().getTime()),
    family_id: familyId,
    first_name: firstName,
    middle_name: payload.middle_name || '',
    last_name: lastName,
    type: String(payload.type) === 'child' ? 'child' : 'adult',
    created_at: new Date().toISOString()
  });
}

function deleteGuestFamily_(payload) {
  const familyId = String(payload.id || payload.family_id || '').trim();
  if (!familyId) throw new Error('id is required');

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const familiesSheet = ss.getSheetByName(SHEET_GUEST_FAMILIES);
  const membersSheet = ss.getSheetByName(SHEET_GUEST_MEMBERS);

  const familyRows = readRows_(familiesSheet);
  const familyIdx = familyRows.findIndex((row) => String(row.id) === familyId);
  if (familyIdx === -1) throw new Error('family not found');

  const memberRows = readRows_(membersSheet)
    .map((row, idx) => ({ ...row, _rowIndex: idx + 2 }))
    .filter((row) => String(row.family_id) === familyId)
    .sort((a, b) => b._rowIndex - a._rowIndex);

  memberRows.forEach((row) => {
    membersSheet.deleteRow(row._rowIndex);
  });

  familiesSheet.deleteRow(familyIdx + 2);
}

function updateGuestMember_(payload) {
  const memberId = String(payload.id || '').trim();
  if (!memberId) throw new Error('id is required');

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_GUEST_MEMBERS);
  const rows = readRows_(sheet);
  const idx = rows.findIndex((row) => String(row.id) === memberId);
  if (idx === -1) throw new Error('member not found');

  const row = rows[idx];
  row.first_name = String(payload.first_name || '').trim();
  row.middle_name = String(payload.middle_name || '').trim();
  row.last_name = String(payload.last_name || '').trim();
  row.type = String(payload.type) === 'child' ? 'child' : 'adult';

  if (!row.first_name && !row.last_name) {
    throw new Error('first_name or last_name is required');
  }

  writeRowByIndex_(sheet, idx + 2, row);
}

function deleteGuestMember_(payload) {
  const memberId = String(payload.id || '').trim();
  if (!memberId) throw new Error('id is required');

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_GUEST_MEMBERS);
  const rows = readRows_(sheet);
  const idx = rows.findIndex((row) => String(row.id) === memberId);
  if (idx === -1) throw new Error('member not found');

  sheet.deleteRow(idx + 2);
}

function getAdminsPayload_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const admins = readRows_(ss.getSheetByName(SHEET_FAMILY));
  return {
    admins: admins.map((admin, idx) => ({
      id: String(idx + 1),
      name: admin.name || '',
      phone: admin.phone || '',
      role: admin.role || ''
    }))
  };
}

function addAdmin_(payload) {
  const name = String(payload.name || '').trim();
  if (!name) throw new Error('name is required');

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_FAMILY);
  const rows = readRows_(sheet);
  const exists = rows.some((row) => String(row.name || '').toLowerCase() === name.toLowerCase());
  if (exists) return;

  appendRow_(sheet, {
    name,
    phone: String(payload.phone || '').trim(),
    role: String(payload.role || '').trim()
  });
}

function deleteAdmin_(payload) {
  const name = String(payload.name || '').trim().toLowerCase();
  if (!name) throw new Error('name is required');

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_FAMILY);
  const rows = readRows_(sheet);
  const idx = rows.findIndex((row) => String(row.name || '').trim().toLowerCase() === name);
  if (idx === -1) throw new Error('admin not found');

  sheet.deleteRow(idx + 2);
}

function getNextTaskOrder_(rows, stepId) {
  const max = rows
    .filter((row) => String(row.step_id) === String(stepId))
    .reduce((acc, row) => Math.max(acc, Number(row.task_order || 0)), 0);
  return max + 1;
}

function normalizeTaskOrder_(sheet, stepId) {
  const rows = readRows_(sheet)
    .map((row, idx) => ({ ...row, _rowIndex: idx + 2 }))
    .filter((row) => String(row.step_id) === String(stepId))
    .sort((a, b) => Number(a.task_order || 9999) - Number(b.task_order || 9999));

  rows.forEach((row, index) => {
    row.task_order = String(index + 1);
    writeRowByIndex_(sheet, row._rowIndex, row);
  });
}

function refreshStepStatus_(ss, stepId) {
  const taskRows = readRows_(ss.getSheetByName(SHEET_TASKS)).filter((row) => String(row.step_id) === stepId);
  const stepsSheet = ss.getSheetByName(SHEET_STEPS);
  const stepRows = readRows_(stepsSheet);
  const idx = stepRows.findIndex((row) => String(row.step_id) === stepId);

  if (idx === -1) return;

  const row = stepRows[idx];
  row.status = deriveStatus_(taskRows, row.status || 'Not started');
  writeRowByIndex_(stepsSheet, idx + 2, row);
}

function deriveStatus_(tasks, fallbackStatus) {
  if (!tasks.length) return fallbackStatus || 'Not started';
  const completed = tasks.filter((task) => String(task.status) === 'complete').length;
  if (completed === 0) return 'In progress';
  if (completed === tasks.length) return 'Complete';
  return 'In progress';
}

function readRows_(sheet) {
  if (!sheet) throw new Error('Missing required sheet');

  const values = sheet.getDataRange().getValues();
  if (!values.length) return [];

  const headers = values[0].map(String);
  return values.slice(1).filter((row) => row.join('') !== '').map((row) => {
    const out = {};
    headers.forEach((header, i) => {
      out[header] = row[i];
    });
    return out;
  });
}

function appendRow_(sheet, obj) {
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(String);
  const row = headers.map((header) => (obj[header] === undefined ? '' : obj[header]));
  sheet.appendRow(row);
}

function writeRowByIndex_(sheet, rowIndex, obj) {
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(String);
  const row = headers.map((header) => (obj[header] === undefined ? '' : obj[header]));
  sheet.getRange(rowIndex, 1, 1, headers.length).setValues([row]);
}

function getAppState_(key, defaultValue) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_APP_STATE);
  if (!sheet) return defaultValue;

  const rows = readRows_(sheet);
  const row = rows.find((r) => String(r.key) === key);
  if (!row || !row.value) return defaultValue;

  try {
    return JSON.parse(String(row.value));
  } catch {
    return defaultValue;
  }
}

function saveAppState_(key, value) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_APP_STATE);
  if (!sheet) throw new Error('app_state sheet not found — add a tab named app_state with columns: key, value');

  const rows = readRows_(sheet);
  const idx = rows.findIndex((r) => String(r.key) === key);
  const jsonValue = JSON.stringify(value);

  if (idx === -1) {
    appendRow_(sheet, { key, value: jsonValue });
  } else {
    writeRowByIndex_(sheet, idx + 2, { key, value: jsonValue });
  }
}

function jsonResponse(payload, status) {
  return ContentService.createTextOutput(
    JSON.stringify({ status: status || 200, ...payload })
  ).setMimeType(ContentService.MimeType.JSON);
}
