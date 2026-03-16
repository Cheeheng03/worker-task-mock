const STORAGE_KEY = "worker_task_mock_v3";

const VIEW_MAP = {
  access: { label: "User & Access", icon: "users" },
  scheduling: { label: "Task Scheduling", icon: "calendar" },
  kanban: { label: "Kanban Monitor", icon: "kanban" },
  mytasks: { label: "My Tasks", icon: "checklist" },
};

const STATUS_TO_COLUMN = {
  "To Do": "todo",
  Doing: "doing",
  Review: "review",
  Completed: "completed",
};

const COLUMN_TO_STATUS = {
  todo: "To Do",
  doing: "Doing",
  review: "Review",
  completed: "Completed",
};

let state = loadState();

const appEl = document.getElementById("app");
appEl.addEventListener("click", handleClick);
appEl.addEventListener("change", handleChange);
appEl.addEventListener("submit", handleSubmit);
appEl.addEventListener("dragstart", handleDragStart);
appEl.addEventListener("dragover", handleDragOver);
appEl.addEventListener("dragleave", handleDragLeave);
appEl.addEventListener("drop", handleDrop);
appEl.addEventListener("dragend", handleDragEnd);

const dragState = {
  taskId: "",
};
const generatedAvatarCache = new Map();

render();

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version === 3) {
        applyDefaultAvatarMappings(parsed.users);
        if (!parsed.ui) {
          parsed.ui = {};
        }
        if (typeof parsed.ui.reviewTaskId !== "string") {
          parsed.ui.reviewTaskId = "";
        }
        if (typeof parsed.ui.taskDialogTaskId !== "string") {
          parsed.ui.taskDialogTaskId = "";
        }
        return parsed;
      }
    }
  } catch (error) {
    console.warn("Failed to load state", error);
  }
  return createInitialState();
}

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function createInitialState() {
  const roles = [
    {
      id: "role-superadmin",
      name: "SuperAdmin",
      permissions: [
        "role.manage",
        "user.create",
        "user.assignRole",
        "scope.manage",
        "invite.send",
        "task.schedule",
        "task.publish",
        "kanban.review",
        "kanban.customize",
      ],
      scopes: ["tenant:all", "property:all", "dashboard:all"],
    },
    {
      id: "role-admin",
      name: "Admin",
      permissions: ["task.schedule", "task.publish", "kanban.review", "kanban.customize"],
      scopes: ["tenant:all", "property:all", "dashboard:ops"],
    },
    {
      id: "role-cleaner",
      name: "Cleaner",
      permissions: ["task.viewOwn", "task.start", "task.checklist", "task.submitReview"],
      scopes: ["task:assigned_only", "dashboard:none"],
    },
    {
      id: "role-maintenance",
      name: "Maintenance",
      permissions: ["task.viewOwn", "task.start", "task.checklist", "task.submitReview"],
      scopes: ["task:assigned_only", "dashboard:none"],
    },
  ];

  const users = [
    {
      id: "u-super-1",
      name: "Alicia Tan",
      email: "alicia@ops.local",
      title: "Platform SuperAdmin",
      phone: "+60-111111111",
      avatar: "/profiles/alicia-tan.jpg",
      accountType: "superadmin",
      active: true,
      roles: ["role-superadmin"],
      properties: ["prop-1", "prop-2", "prop-3", "prop-4"],
      scopes: {
        taskAccess: "all",
        dashboardAccess: true,
        propertyScope: ["prop-1", "prop-2", "prop-3", "prop-4"],
      },
      availability: {},
      inviteStatus: "active",
    },
    {
      id: "u-admin-1",
      name: "Ravi Kumar",
      email: "ravi@ops.local",
      title: "Operations Admin",
      phone: "+60-122222222",
      avatar: "/profiles/ravi-kumar.jpg",
      accountType: "admin",
      active: true,
      roles: ["role-admin"],
      properties: ["prop-1", "prop-2", "prop-3", "prop-4"],
      scopes: {
        taskAccess: "all",
        dashboardAccess: true,
        propertyScope: ["prop-1", "prop-2", "prop-3", "prop-4"],
      },
      availability: {},
      inviteStatus: "active",
    },
    {
      id: "u-emp-1",
      name: "Nora Lim",
      email: "nora@ops.local",
      title: "Cleaner",
      phone: "+60-133333333",
      avatar: "/profiles/nora-lim.jpg",
      accountType: "employee",
      active: true,
      roles: ["role-cleaner"],
      properties: ["prop-1", "prop-2"],
      scopes: {
        taskAccess: "assigned_only",
        dashboardAccess: false,
        propertyScope: ["prop-1", "prop-2"],
      },
      availability: {},
      inviteStatus: "active",
    },
    {
      id: "u-emp-2",
      name: "Sam Wong",
      email: "sam@ops.local",
      title: "Cleaner",
      phone: "+60-144444444",
      avatar: "/profiles/sam-wong.jpg",
      accountType: "employee",
      active: true,
      roles: ["role-cleaner"],
      properties: ["prop-2", "prop-3"],
      scopes: {
        taskAccess: "assigned_only",
        dashboardAccess: false,
        propertyScope: ["prop-2", "prop-3"],
      },
      availability: {},
      inviteStatus: "active",
    },
    {
      id: "u-emp-3",
      name: "Ivy Chan",
      email: "ivy@ops.local",
      title: "Maintenance",
      phone: "+60-155555555",
      avatar: "/profiles/ivy-chan.jpg",
      accountType: "employee",
      active: true,
      roles: ["role-maintenance"],
      properties: ["prop-1", "prop-3", "prop-4"],
      scopes: {
        taskAccess: "assigned_only",
        dashboardAccess: false,
        propertyScope: ["prop-1", "prop-3", "prop-4"],
      },
      availability: {},
      inviteStatus: "active",
    },
  ];

  const properties = [
    {
      id: "prop-1",
      name: "Skyline Suites",
      buildings: [
        {
          id: "b-a",
          name: "Tower A",
          floors: [
            { id: "f-a1", name: "Floor 1", units: ["A101", "A102", "A103"] },
            { id: "f-a2", name: "Floor 2", units: ["A201", "A202"] },
          ],
        },
      ],
    },
    {
      id: "prop-2",
      name: "Marina Home",
      buildings: [
        {
          id: "b-b",
          name: "Block B",
          floors: [
            { id: "f-b1", name: "Floor 5", units: ["B501", "B502"] },
            { id: "f-b2", name: "Floor 6", units: ["B601", "B602", "B603"] },
          ],
        },
      ],
    },
    {
      id: "prop-3",
      name: "Riverfront Loft",
      buildings: [
        {
          id: "b-c",
          name: "North Wing",
          floors: [
            { id: "f-c1", name: "Floor 3", units: ["N301", "N302"] },
            { id: "f-c2", name: "Floor 4", units: ["N401", "N402"] },
          ],
        },
      ],
    },
    {
      id: "prop-4",
      name: "Garden Stay",
      buildings: [
        {
          id: "b-d",
          name: "Main Block",
          floors: [{ id: "f-d1", name: "Ground", units: ["G01", "G02", "G03"] }],
        },
      ],
    },
  ];

  const templates = [
    {
      id: "tpl-clean-standard",
      name: "Cleaning - Standard Turnover",
      category: "cleaning",
      items: [
        "Strip bed and replace linens",
        "Disinfect bathroom surfaces",
        "Restock toiletries",
        "Sweep and mop floors",
      ],
    },
    {
      id: "tpl-clean-deep",
      name: "Cleaning - Deep Clean",
      category: "cleaning",
      items: [
        "Dust vents and fan blades",
        "Sanitize kitchen appliances",
        "Steam mop all tiles",
        "Inspect stains and report",
      ],
    },
    {
      id: "tpl-maint-basic",
      name: "Maintenance - Basic Inspection",
      category: "maintenance",
      items: [
        "Check AC and thermostat",
        "Inspect plumbing leaks",
        "Test all lights",
        "Verify lock and latch",
      ],
    },
  ];

  const labels = [
    { id: "lbl-urgent", name: "Urgent", color: "#ef4444" },
    { id: "lbl-normal", name: "Normal", color: "#f59e0b" },
    { id: "lbl-low", name: "Low", color: "#10b981" },
  ];

  const initialTask = {
    id: "task-seed-1",
    title: "Unit A101 turnover clean",
    requiredRoleIds: ["role-cleaner"],
    templateIds: ["tpl-clean-standard"],
    checklistItems: templates[0].items.map((text, idx) => ({ id: "chk-" + (idx + 1), text, done: false })),
    location: {
      propertyId: "prop-1",
      propertyName: "Skyline Suites",
      buildingName: "Tower A",
      floorName: "Floor 1",
      unit: "A101",
    },
    date: new Date().toISOString().slice(0, 10),
    priority: "High",
    notes: "Guest arrives at 5pm.",
    labelIds: ["lbl-urgent"],
    assigneeId: "u-emp-1",
    status: "To Do",
    columnId: "todo",
    review: null,
    photos: [],
    published: true,
    draft: false,
    createdBy: "u-admin-1",
    cleanupAt: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  return {
    version: 3,
    sessionUserId: "",
    permissionsCatalog: [
      { key: "role.manage", description: "Create and update custom roles" },
      { key: "user.create", description: "Create employee account" },
      { key: "user.assignRole", description: "Assign one or many roles" },
      { key: "scope.manage", description: "Manage tenant/property scope" },
      { key: "invite.send", description: "Send activation invite" },
      { key: "task.schedule", description: "Create and schedule tasks" },
      { key: "task.publish", description: "Publish assignments" },
      { key: "kanban.review", description: "Review and complete tasks" },
      { key: "kanban.customize", description: "Customize columns and labels" },
      { key: "task.viewOwn", description: "View own assigned tasks" },
      { key: "task.start", description: "Start assigned task" },
      { key: "task.checklist", description: "Update checklist items" },
      { key: "task.submitReview", description: "Submit task for review" },
    ],
    roles,
    users,
    properties,
    templates,
    labels,
    kanbanColumns: [
      { id: "todo", title: "To Do", system: true },
      { id: "doing", title: "Doing", system: true },
      { id: "review", title: "Review", system: true },
      { id: "completed", title: "Completed", system: true },
    ],
    taskDrafts: [],
    tasks: [initialTask],
    assignmentDraft: {},
    notifications: [],
    inviteTokens: [],
    serviceLog: [
      {
        id: uid("log"),
        timestamp: new Date().toISOString(),
        service: "System",
        message: "Mock state initialized.",
        level: "info",
      },
    ],
    ui: {
      currentView: "access",
      sidebarCollapsed: false,
      loginSelectedUserId: "u-super-1",
      superadmin: {
        editRoleId: "new",
        selectedEmployeeId: "u-emp-1",
        simulateInviteFailure: false,
      },
      scheduling: {
        employeeFilterRole: "",
        employeeFilterTitle: "",
        employeeFilterName: "",
        selectedEmployees: users.filter((u) => u.accountType === "employee" && u.active).map((u) => u.id),
        assignmentMode: "auto",
        formLocation: getDefaultLocation(properties[0]),
        selectedTemplateIds: [],
        checklistDraftItems: [],
      },
      kanbanSettingsOpen: false,
      reviewTaskId: "",
      taskDialogTaskId: "",
    },
  };
}

function getDefaultLocation(property) {
  const building = property.buildings[0];
  const floor = building.floors[0];
  return {
    propertyId: property.id,
    buildingId: building.id,
    floorId: floor.id,
    unit: floor.units[0],
  };
}

function handleClick(event) {
  const actionEl = event.target.closest("[data-action]");
  if (!actionEl) {
    return;
  }
  const action = actionEl.dataset.action;

  if (action === "toggle-sidebar") {
    state.ui.sidebarCollapsed = !state.ui.sidebarCollapsed;
    commit(false);
    return;
  }

  if (action === "sign-out") {
    state.sessionUserId = "";
    state.ui.taskDialogTaskId = "";
    state.ui.reviewTaskId = "";
    logEvent("Auth Service", "Session ended.");
    commit();
    return;
  }

  if (action === "switch-view") {
    state.ui.currentView = actionEl.dataset.view;
    commit(false);
    return;
  }

  if (action === "open-kanban-settings") {
    state.ui.kanbanSettingsOpen = true;
    commit(false);
    return;
  }

  if (action === "close-kanban-settings") {
    state.ui.kanbanSettingsOpen = false;
    commit(false);
    return;
  }

  if (action === "open-review-modal") {
    state.ui.reviewTaskId = actionEl.dataset.taskId || "";
    state.ui.taskDialogTaskId = "";
    commit(false);
    return;
  }

  if (action === "close-review-modal") {
    state.ui.reviewTaskId = "";
    commit(false);
    return;
  }

  if (action === "open-task-dialog") {
    state.ui.taskDialogTaskId = actionEl.dataset.taskId || "";
    state.ui.reviewTaskId = "";
    commit(false);
    return;
  }

  if (action === "close-task-dialog") {
    state.ui.taskDialogTaskId = "";
    commit(false);
    return;
  }

  if (action === "send-invite") {
    const employeeId = state.ui.superadmin.selectedEmployeeId;
    const employee = state.users.find((u) => u.id === employeeId);
    if (!employee) {
      return;
    }
    if (state.ui.superadmin.simulateInviteFailure) {
      employee.inviteStatus = "failed";
      logEvent("Notification Service", "Activation invite failed for " + employee.name + ".", "danger");
    } else {
      const token = uid("invite");
      state.inviteTokens.push({ token, userId: employee.id, createdAt: new Date().toISOString() });
      employee.inviteStatus = "sent";
      logEvent("Auth Service", "Activation link generated for " + employee.name + ".");
      logEvent("Notification Service", "Activation invite delivered to " + employee.email + ".", "ok");
    }
    commit();
    return;
  }

  if (action === "activate-employee") {
    const employee = state.users.find((u) => u.id === actionEl.dataset.userId);
    if (!employee) {
      return;
    }
    employee.active = true;
    employee.inviteStatus = "active";
    logEvent("Auth Service", "Employee account activated for " + employee.name + ".", "ok");
    commit();
    return;
  }

  if (action === "remove-draft") {
    const draftId = actionEl.dataset.draftId;
    state.taskDrafts = state.taskDrafts.filter((draft) => draft.id !== draftId);
    delete state.assignmentDraft[draftId];
    logEvent("Task Service", "Draft removed from batch.", "warn");
    commit();
    return;
  }

  if (action === "select-visible-employees") {
    const visibleIds = getFilteredEmployees().map((employee) => employee.id);
    const merged = new Set(state.ui.scheduling.selectedEmployees);
    visibleIds.forEach((id) => merged.add(id));
    state.ui.scheduling.selectedEmployees = Array.from(merged);
    commit(false);
    return;
  }

  if (action === "clear-visible-employees") {
    const visibleIds = new Set(getFilteredEmployees().map((employee) => employee.id));
    state.ui.scheduling.selectedEmployees = state.ui.scheduling.selectedEmployees.filter((id) => !visibleIds.has(id));
    commit(false);
    return;
  }

  if (action === "generate-auto") {
    generateAutoAssignment();
    commit();
    return;
  }

  if (action === "publish-batch") {
    publishDraftBatch();
    commit();
    return;
  }

  if (action === "run-cleanup") {
    runCleanup(true);
    commit();
    return;
  }

  if (action === "delete-task") {
    const user = getCurrentUser();
    if (!user || (user.accountType !== "admin" && user.accountType !== "superadmin")) {
      return;
    }
    const taskId = actionEl.dataset.taskId || "";
    const task = findTask(taskId);
    if (!task) {
      return;
    }
    const ok = window.confirm(`Delete task "${task.title}"? This will remove it from local storage.`);
    if (!ok) {
      return;
    }
    state.tasks = state.tasks.filter((item) => item.id !== taskId);
    if (state.ui.taskDialogTaskId === taskId) {
      state.ui.taskDialogTaskId = "";
    }
    if (state.ui.reviewTaskId === taskId) {
      state.ui.reviewTaskId = "";
    }
    logEvent("Task Service", "Task deleted by admin: " + task.title + ".", "warn");
    commit();
    return;
  }

  if (action === "start-task") {
    updateTaskStatus(actionEl.dataset.taskId, "Doing");
    logEvent("Task Service", "Task moved To Do -> Doing.");
    commit();
    return;
  }

  if (action === "undo-start") {
    updateTaskStatus(actionEl.dataset.taskId, "To Do");
    logEvent("Task Service", "Task reverted to To Do.", "warn");
    commit();
    return;
  }

  if (action === "submit-review") {
    const task = findTask(actionEl.dataset.taskId);
    if (!task) {
      return;
    }
    if (!task.checklistItems.every((item) => item.done)) {
      alert("All checklist items must be checked before submission.");
      return;
    }
    updateTaskStatus(task.id, "Review");
    logEvent("Task Service", "Task submitted for review.");
    logEvent("Notification Service", "Admin review notification queued.", "ok");
    commit();
    return;
  }

  if (action === "undo-completion") {
    const task = findTask(actionEl.dataset.taskId);
    if (!task || task.status !== "Review") {
      return;
    }
    updateTaskStatus(task.id, "Doing");
    logEvent("Task Service", "Review submission undone by employee.", "warn");
    commit();
    return;
  }

  if (action === "add-photo") {
    const taskId = actionEl.dataset.taskId;
    const input = document.getElementById("photo-dialog-file-" + taskId) || document.getElementById("photo-file-" + taskId);
    if (input) {
      input.click();
    }
    return;
  }

  if (action === "remove-photo") {
    const taskId = actionEl.dataset.taskId || "";
    const photoIndex = Number(actionEl.dataset.photoIndex || -1);
    const task = findTask(taskId);
    if (!task || photoIndex < 0 || photoIndex >= task.photos.length) {
      return;
    }
    task.photos.splice(photoIndex, 1);
    task.updatedAt = new Date().toISOString();
    logEvent("Task Service", "Photo proof removed from task " + task.title + ".", "warn");
    commit();
    return;
  }

  if (action === "add-checklist-item") {
    const input = document.getElementById("checklist-new-item-input");
    const text = input ? input.value.trim() : "";
    if (!text) {
      return;
    }
    state.ui.scheduling.checklistDraftItems.push({
      id: uid("custom-check"),
      text,
      isCustom: true,
    });
    if (input) {
      input.value = "";
    }
    renderChecklistComposerInPlace();
    return;
  }

  if (action === "remove-checklist-item") {
    const itemId = actionEl.dataset.itemId;
    state.ui.scheduling.checklistDraftItems = state.ui.scheduling.checklistDraftItems.filter((item) => item.id !== itemId);
    renderChecklistComposerInPlace();
    return;
  }
}

function handleChange(event) {
  const target = event.target;

  if (target.id === "login-account-select") {
    state.ui.loginSelectedUserId = target.value;
    commit(false);
    return;
  }

  if (target.id === "sa-role-select") {
    state.ui.superadmin.editRoleId = target.value;
    commit(false);
    return;
  }

  if (target.id === "sa-employee-select") {
    state.ui.superadmin.selectedEmployeeId = target.value;
    commit(false);
    return;
  }

  if (target.id === "simulate-invite-failure") {
    state.ui.superadmin.simulateInviteFailure = target.checked;
    commit(false);
    return;
  }

  if (target.id === "assignment-mode") {
    state.ui.scheduling.assignmentMode = target.value;
    commit(false);
    return;
  }

  if (target.matches("input[data-template-pick='true']")) {
    const selectedTemplateIds = getCheckedValues(target.form, "templateIds");
    syncChecklistComposerFromTemplates(selectedTemplateIds);
    renderChecklistComposerInPlace();
    return;
  }

  if (target.matches("input[data-check-edit='true']")) {
    const item = state.ui.scheduling.checklistDraftItems.find((checkItem) => checkItem.id === target.dataset.itemId);
    if (!item) {
      return;
    }
    item.text = target.value;
    return;
  }

  if (target.id === "employee-filter-role") {
    state.ui.scheduling.employeeFilterRole = target.value;
    commit(false);
    return;
  }

  if (target.id === "employee-filter-title") {
    state.ui.scheduling.employeeFilterTitle = target.value;
    commit(false);
    return;
  }

  if (target.id === "employee-filter-name") {
    state.ui.scheduling.employeeFilterName = target.value;
    commit(false);
    return;
  }

  if (target.matches("input[data-employee-select='true']")) {
    const employeeId = target.dataset.employeeId;
    if (target.checked) {
      if (!state.ui.scheduling.selectedEmployees.includes(employeeId)) {
        state.ui.scheduling.selectedEmployees.push(employeeId);
      }
    } else {
      state.ui.scheduling.selectedEmployees = state.ui.scheduling.selectedEmployees.filter((id) => id !== employeeId);
    }
    commit(false);
    return;
  }

  if (target.id === "draft-property") {
    const property = state.properties.find((item) => item.id === target.value);
    if (property) {
      state.ui.scheduling.formLocation = getDefaultLocation(property);
      commit(false);
    }
    return;
  }

  if (target.id === "draft-building") {
    state.ui.scheduling.formLocation.buildingId = target.value;
    const property = state.properties.find((item) => item.id === state.ui.scheduling.formLocation.propertyId);
    if (!property) {
      return;
    }
    const building = property.buildings.find((item) => item.id === target.value) || property.buildings[0];
    const floor = building.floors[0];
    state.ui.scheduling.formLocation.floorId = floor.id;
    state.ui.scheduling.formLocation.unit = floor.units[0];
    commit(false);
    return;
  }

  if (target.id === "draft-floor") {
    state.ui.scheduling.formLocation.floorId = target.value;
    const floor = getSelectedFloor();
    if (floor) {
      state.ui.scheduling.formLocation.unit = floor.units[0];
      commit(false);
    }
    return;
  }

  if (target.id === "draft-unit") {
    state.ui.scheduling.formLocation.unit = target.value;
    commit(false);
    return;
  }

  if (target.matches("select[data-assignment-draft='true']")) {
    state.assignmentDraft[target.dataset.draftId] = target.value;
    commit(false);
    return;
  }

  if (target.matches("select[data-column-move='true']")) {
    const moved = moveTaskToColumn(target.dataset.taskId, target.value, false);
    if (moved) {
      commit();
    } else {
      commit(false);
    }
    return;
  }

  if (target.matches("input[data-check-item='true']")) {
    const task = findTask(target.dataset.taskId);
    if (!task || task.status !== "Doing") {
      return;
    }
    const item = task.checklistItems.find((check) => check.id === target.dataset.itemId);
    if (!item) {
      return;
    }
    item.done = target.checked;
    task.updatedAt = new Date().toISOString();
    commit(false);
    return;
  }

  if (target.matches("input[data-photo-file='true']")) {
    const task = findTask(target.dataset.taskId);
    if (!task || task.status !== "Doing") {
      return;
    }
    const files = Array.from(target.files || []);
    if (files.length === 0) {
      return;
    }
    files.forEach((file) => task.photos.push(file.name));
    task.updatedAt = new Date().toISOString();
    logEvent("Task Service", `${files.length} photo proof file(s) attached to task ${task.title}.`, "info");
    target.value = "";
    commit();
  }
}

function handleDragStart(event) {
  const card = event.target.closest("[data-task-drag='true']");
  if (!card) {
    return;
  }
  dragState.taskId = card.dataset.taskId;
  card.classList.add("dragging");
  if (event.dataTransfer) {
    event.dataTransfer.setData("text/plain", dragState.taskId);
    event.dataTransfer.effectAllowed = "move";
  }
}

function handleDragOver(event) {
  const zone = event.target.closest("[data-drop-column]");
  if (!zone) {
    return;
  }
  event.preventDefault();
  clearDropIndicators();
  zone.classList.add("drop-over");
}

function handleDragLeave(event) {
  const zone = event.target.closest("[data-drop-column]");
  if (!zone) {
    return;
  }
  zone.classList.remove("drop-over");
}

function handleDrop(event) {
  const zone = event.target.closest("[data-drop-column]");
  if (!zone) {
    return;
  }
  event.preventDefault();
  const taskId = dragState.taskId || (event.dataTransfer ? event.dataTransfer.getData("text/plain") : "");
  const targetColumnId = zone.dataset.dropColumn;
  clearDropIndicators();
  if (!taskId || !targetColumnId) {
    return;
  }
  const moved = moveTaskToColumn(taskId, targetColumnId, true);
  if (moved) {
    commit();
  }
}

function handleDragEnd() {
  dragState.taskId = "";
  clearDropIndicators();
  document.querySelectorAll(".task-card.dragging").forEach((node) => node.classList.remove("dragging"));
}

function handleSubmit(event) {
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) {
    return;
  }

  const formType = form.dataset.form;
  if (!formType) {
    return;
  }

  event.preventDefault();

  if (formType === "mock-login") {
    const data = new FormData(form);
    const userId = (data.get("userId") || "").toString();
    if (!userId) {
      alert("Select an account to continue.");
      return;
    }
    state.sessionUserId = userId;
    setDefaultViewForCurrentUser();
    logEvent("Auth Service", "Session authenticated.");
    commit();
    return;
  }

  if (formType === "create-role") {
    saveRoleForm(form);
    commit();
    return;
  }

  if (formType === "create-employee") {
    createEmployeeForm(form);
    commit();
    return;
  }

  if (formType === "save-employee-access") {
    saveEmployeeAccessForm(form);
    commit();
    return;
  }

  if (formType === "add-draft-task") {
    addTaskDraftForm(form);
    commit();
    return;
  }

  if (formType === "add-column") {
    const title = (new FormData(form).get("columnTitle") || "").toString().trim();
    if (!title) {
      return;
    }
    state.kanbanColumns.push({ id: uid("col"), title, system: false });
    logEvent("Task Service", "Custom Kanban column created: " + title + ".", "ok");
    commit();
    return;
  }

  if (formType === "save-label") {
    const data = new FormData(form);
    const name = (data.get("labelName") || "").toString().trim();
    const color = (data.get("labelColor") || "").toString().trim();
    if (!name || !color) {
      return;
    }
    state.labels.push({ id: uid("lbl"), name, color });
    logEvent("Task Service", "Label saved: " + name + ".", "ok");
    commit();
    return;
  }

  if (formType === "complete-review") {
    const data = new FormData(form);
    const taskId = (data.get("taskId") || "").toString();
    const score = Number(data.get("score") || 0);
    const feedback = (data.get("feedback") || "").toString().trim();
    const task = findTask(taskId);
    if (!task) {
      return;
    }
    task.review = {
      score,
      feedback,
      reviewedBy: getCurrentUser().id,
      reviewedAt: new Date().toISOString(),
    };
    updateTaskStatus(taskId, "Completed");
    task.cleanupAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    state.ui.reviewTaskId = "";
    logEvent("Task Service", "Task reviewed and marked Completed.", "ok");
    commit();
  }
}

function saveRoleForm(form) {
  const data = new FormData(form);
  const roleId = (data.get("roleId") || "new").toString();
  const roleName = (data.get("roleName") || "").toString().trim();
  const permissions = getCheckedValues(form, "permissions");
  const tenantScope = (data.get("tenantScope") || "all").toString();
  const propertyScopeMode = (data.get("propertyScopeMode") || "all").toString();
  const dashboardScope = (data.get("dashboardScope") || "ops").toString();
  const rolePropertyScope = getCheckedValues(form, "rolePropertyScope");
  if (!roleName || permissions.length === 0) {
    alert("Role name and at least one permission are required.");
    return;
  }

  if (propertyScopeMode === "selected" && rolePropertyScope.length === 0) {
    alert("Select at least one property when Property scope mode is set to Selected properties.");
    return;
  }

  const scopes = buildScopeRulesFromConfig({
    tenantScope,
    propertyScopeMode,
    propertyIds: rolePropertyScope,
    dashboardScope,
  });

  if (roleId !== "new") {
    const role = state.roles.find((item) => item.id === roleId);
    if (!role) {
      return;
    }
    role.name = roleName;
    role.permissions = permissions;
    role.scopes = scopes;
    logEvent("RBAC Service", "Role updated: " + roleName + ".", "ok");
  } else {
    const newRole = { id: uid("role"), name: roleName, permissions, scopes };
    state.roles.push(newRole);
    state.ui.superadmin.editRoleId = newRole.id;
    logEvent("RBAC Service", "Custom role created: " + roleName + ".", "ok");
  }
}

function parseRoleScope(scopes) {
  const config = {
    tenantScope: "all",
    propertyScopeMode: "all",
    propertyIds: [],
    dashboardScope: "ops",
  };

  let hasSpecificProperties = false;
  for (const rule of scopes || []) {
    if (rule.startsWith("tenant:")) {
      const value = rule.slice("tenant:".length);
      if (value) {
        config.tenantScope = value;
      }
      continue;
    }
    if (rule.startsWith("property:")) {
      const value = rule.slice("property:".length);
      if (value === "all") {
        config.propertyScopeMode = "all";
        config.propertyIds = [];
        hasSpecificProperties = false;
      } else if (value) {
        hasSpecificProperties = true;
        config.propertyIds.push(value);
      }
      continue;
    }
    if (rule.startsWith("dashboard:")) {
      const value = rule.slice("dashboard:".length);
      if (value) {
        config.dashboardScope = value;
      }
    }
  }

  if (hasSpecificProperties) {
    config.propertyScopeMode = "selected";
    const validPropertyIds = new Set(state.properties.map((property) => property.id));
    config.propertyIds = config.propertyIds.filter((propertyId) => validPropertyIds.has(propertyId));
  }

  if (!["none", "ops", "all"].includes(config.dashboardScope)) {
    config.dashboardScope = "ops";
  }
  if (config.tenantScope !== "all") {
    config.tenantScope = "all";
  }

  return config;
}

function buildScopeRulesFromConfig(config) {
  const scopes = [];
  scopes.push("tenant:all");
  if (config.propertyScopeMode === "selected") {
    config.propertyIds.forEach((propertyId) => scopes.push(`property:${propertyId}`));
  } else {
    scopes.push("property:all");
  }
  scopes.push(`dashboard:${config.dashboardScope || "ops"}`);
  return scopes;
}

function createEmployeeForm(form) {
  const data = new FormData(form);
  const name = (data.get("name") || "").toString().trim();
  const email = (data.get("email") || "").toString().trim();
  const phone = (data.get("phone") || "").toString().trim();
  const title = (data.get("title") || "").toString().trim();
  if (!name || !email) {
    alert("Employee name and email are required.");
    return;
  }
  const employee = {
    id: uid("u-emp"),
    name,
    email,
    phone,
    title: title || "Employee",
    accountType: "employee",
    active: false,
    roles: [],
    properties: [],
    scopes: {
      taskAccess: "assigned_only",
      dashboardAccess: false,
      propertyScope: [],
    },
    availability: {},
    inviteStatus: "pending",
  };
  state.users.push(employee);
  state.ui.superadmin.selectedEmployeeId = employee.id;
  logEvent("User Service", "Employee account created: " + name + " (inactive until activation).", "ok");
}

function saveEmployeeAccessForm(form) {
  const employeeId = state.ui.superadmin.selectedEmployeeId;
  const employee = state.users.find((item) => item.id === employeeId);
  if (!employee) {
    return;
  }
  const roleIds = getCheckedValues(form, "assignedRoles");
  const propertyIds = getCheckedValues(form, "propertyScope");
  const taskAccess = (new FormData(form).get("taskAccess") || "assigned_only").toString();
  const dashboardAccess = form.querySelector("input[name='dashboardAccess']").checked;
  employee.roles = roleIds;
  employee.properties = propertyIds;
  employee.scopes = {
    taskAccess,
    dashboardAccess,
    propertyScope: propertyIds,
  };
  logEvent("RBAC Service", "User-role mapping and access scope saved for " + employee.name + ".", "ok");
}

function addTaskDraftForm(form) {
  const data = new FormData(form);
  const title = (data.get("title") || "").toString().trim();
  const date = (data.get("date") || "").toString();
  const priority = (data.get("priority") || "Normal").toString();
  const notes = (data.get("notes") || "").toString().trim();
  const requiredRoleIds = getCheckedValues(form, "requiredRoles");
  const templateIds = state.ui.scheduling.selectedTemplateIds || [];
  const selectedLabelId = (data.get("labelId") || "").toString();
  const labelIds = selectedLabelId ? [selectedLabelId] : [];
  if (!title || !date || templateIds.length === 0 || requiredRoleIds.length === 0) {
    alert("Task title, date, template, and at least one role are required.");
    return;
  }

  const location = state.ui.scheduling.formLocation;
  const property = state.properties.find((item) => item.id === location.propertyId);
  const building = property ? property.buildings.find((item) => item.id === location.buildingId) : null;
  const floor = building ? building.floors.find((item) => item.id === location.floorId) : null;

  const checklist = (state.ui.scheduling.checklistDraftItems || [])
    .map((item) => ({ id: uid("chk"), text: item.text.trim(), done: false }))
    .filter((item) => item.text);

  if (checklist.length === 0) {
    alert("Checklist cannot be empty. Select templates and/or add checklist items.");
    return;
  }

  const draft = {
    id: uid("draft"),
    title,
    requiredRoleIds,
    templateIds,
    checklistItems: checklist,
    location: {
      propertyId: location.propertyId,
      propertyName: property ? property.name : "-",
      buildingName: building ? building.name : "-",
      floorName: floor ? floor.name : "-",
      unit: location.unit,
    },
    date,
    priority,
    notes,
    labelIds,
    createdBy: getCurrentUser().id,
    status: "draft",
  };

  state.taskDrafts.push(draft);
  state.assignmentDraft[draft.id] = "";
  state.ui.scheduling.selectedTemplateIds = [];
  state.ui.scheduling.checklistDraftItems = [];
  logEvent("Checklist Service", "Template items loaded and merged for draft task.", "info");
  logEvent("Task Service", "Task draft added to batch: " + title + ".", "ok");
}

function generateAutoAssignment() {
  if (state.taskDrafts.length === 0) {
    alert("Create at least one draft task first.");
    return;
  }

  const selectedEmployeeIds = state.ui.scheduling.selectedEmployees;
  if (selectedEmployeeIds.length === 0) {
    alert("Select at least one eligible employee.");
    return;
  }

  const loadCounter = {};
  selectedEmployeeIds.forEach((id) => {
    loadCounter[id] = getEmployeeCurrentLoad(id);
  });

  let unassignedCount = 0;
  for (const draft of state.taskDrafts) {
    const candidates = getEligibleEmployeesForDraft(draft).filter((employee) => selectedEmployeeIds.includes(employee.id));
    if (candidates.length === 0) {
      state.assignmentDraft[draft.id] = "";
      unassignedCount += 1;
      continue;
    }
    candidates.sort((a, b) => loadCounter[a.id] - loadCounter[b.id]);
    const chosen = candidates[0];
    state.assignmentDraft[draft.id] = chosen.id;
    loadCounter[chosen.id] += 1;
  }

  logEvent("Scheduler", "Auto assignment proposal generated.", "ok");
  if (unassignedCount > 0) {
    logEvent("Scheduler", unassignedCount + " task(s) still unassigned. Manual adjustment needed.", "warn");
  }
}

function publishDraftBatch() {
  if (state.taskDrafts.length === 0) {
    alert("No task draft to publish.");
    return;
  }

  const missing = state.taskDrafts.filter((draft) => !state.assignmentDraft[draft.id]);
  if (missing.length > 0) {
    alert("All drafts need an assignee before publish.");
    return;
  }

  const publishedAt = new Date().toISOString();
  for (const draft of state.taskDrafts) {
    const assigneeId = state.assignmentDraft[draft.id];
    const task = {
      id: uid("task"),
      title: draft.title,
      requiredRoleIds: draft.requiredRoleIds,
      templateIds: draft.templateIds,
      checklistItems: draft.checklistItems.map((item) => ({ ...item, done: false })),
      location: { ...draft.location },
      date: draft.date,
      priority: draft.priority,
      notes: draft.notes,
      labelIds: draft.labelIds,
      assigneeId,
      status: "To Do",
      columnId: "todo",
      review: null,
      photos: [],
      published: true,
      draft: false,
      createdBy: draft.createdBy,
      cleanupAt: null,
      createdAt: publishedAt,
      updatedAt: publishedAt,
    };
    state.tasks.push(task);

    state.notifications.push({
      id: uid("notif"),
      userId: assigneeId,
      type: "task_assigned",
      taskId: task.id,
      createdAt: publishedAt,
    });
  }

  logEvent("Task Service", "Tasks and assignments published.", "ok");
  logEvent("Notification Service", state.taskDrafts.length + " assignment notification(s) queued.", "ok");

  state.taskDrafts = [];
  state.assignmentDraft = {};
}

function updateTaskStatus(taskId, status) {
  const task = findTask(taskId);
  if (!task) {
    return;
  }
  task.status = status;
  task.columnId = STATUS_TO_COLUMN[status] || task.columnId;
  task.updatedAt = new Date().toISOString();
}

function runCleanup(forceNow) {
  const now = Date.now();
  const before = state.tasks.length;
  state.tasks = state.tasks.filter((task) => {
    if (!task.cleanupAt) {
      return true;
    }
    const due = new Date(task.cleanupAt).getTime() <= now;
    return !(due || forceNow);
  });
  const removed = before - state.tasks.length;
  if (removed > 0 && forceNow) {
    logEvent("Task Service", removed + " completed task(s) removed after retention.", "ok");
  } else if (forceNow) {
    logEvent("Task Service", "No completed task reached retention threshold yet.", "info");
  }
}

function findTask(taskId) {
  return state.tasks.find((task) => task.id === taskId);
}

function getCurrentUser() {
  return state.users.find((user) => user.id === state.sessionUserId) || null;
}

function setDefaultViewForCurrentUser() {
  const user = getCurrentUser();
  if (!user) {
    state.ui.currentView = "";
    return;
  }
  const views = getAllowedViews(user);
  if (!views.includes(state.ui.currentView)) {
    state.ui.currentView = views[0];
  }
}

function getAllowedViews(user) {
  if (!user) {
    return [];
  }
  if (user.accountType === "superadmin") {
    return ["access", "scheduling", "kanban"];
  }
  if (user.accountType === "admin") {
    return ["scheduling", "kanban"];
  }
  return ["mytasks"];
}

function getRoleName(roleId) {
  const role = state.roles.find((item) => item.id === roleId);
  return role ? role.name : roleId;
}

function getEmployeePool() {
  return state.users.filter((user) => user.accountType === "employee" && user.active);
}

function getFilteredEmployees() {
  const roleFilter = state.ui.scheduling.employeeFilterRole;
  const titleFilter = state.ui.scheduling.employeeFilterTitle.trim().toLowerCase();
  const nameFilter = state.ui.scheduling.employeeFilterName.trim().toLowerCase();

  return getEmployeePool().filter((employee) => {
    const roleMatch = !roleFilter || employee.roles.includes(roleFilter);
    const titleMatch = !titleFilter || employee.title.toLowerCase().includes(titleFilter);
    const nameMatch = !nameFilter || employee.name.toLowerCase().includes(nameFilter);
    return roleMatch && titleMatch && nameMatch;
  });
}

function getSelectedProperty() {
  const propertyId = state.ui.scheduling.formLocation.propertyId;
  return state.properties.find((property) => property.id === propertyId) || state.properties[0];
}

function getSelectedBuilding() {
  const property = getSelectedProperty();
  return (
    property.buildings.find((building) => building.id === state.ui.scheduling.formLocation.buildingId) ||
    property.buildings[0]
  );
}

function getSelectedFloor() {
  const building = getSelectedBuilding();
  return building.floors.find((floor) => floor.id === state.ui.scheduling.formLocation.floorId) || building.floors[0];
}

function syncChecklistComposerFromTemplates(selectedTemplateIds) {
  state.ui.scheduling.selectedTemplateIds = [...selectedTemplateIds];
  const existingItems = state.ui.scheduling.checklistDraftItems || [];
  const existingBySourceId = new Map(existingItems.filter((item) => item.sourceId).map((item) => [item.sourceId, item]));
  const customItems = existingItems.filter((item) => item.isCustom);

  const templateItems = [];
  selectedTemplateIds.forEach((templateId) => {
    const template = state.templates.find((item) => item.id === templateId);
    if (!template) {
      return;
    }
    template.items.forEach((text, idx) => {
      const sourceId = `tpl:${templateId}:${idx}`;
      const existing = existingBySourceId.get(sourceId);
      templateItems.push({
        id: existing ? existing.id : uid("tpl-check"),
        text: existing ? existing.text : text,
        isCustom: false,
        sourceId,
      });
    });
  });

  state.ui.scheduling.checklistDraftItems = [...templateItems, ...customItems];
}

function renderChecklistComposerMarkup() {
  const items = state.ui.scheduling.checklistDraftItems || [];
  return `
    <div class="checklist-editor">
      <div class="checklist-editor-list">
        ${
          items.length > 0
            ? items
                .map(
                  (item) => `
                    <div class="checklist-edit-row">
                      <input data-check-edit="true" data-item-id="${item.id}" value="${escapeHtml(item.text)}" />
                      <button type="button" class="ghost checklist-remove" data-action="remove-checklist-item" data-item-id="${item.id}" aria-label="Remove checklist item">Remove</button>
                    </div>
                  `,
                )
                .join("")
            : `<div class="muted">Select template(s) to load checklist, then adjust items as needed.</div>`
        }
      </div>
      <div class="checklist-editor-add">
        <input id="checklist-new-item-input" placeholder="Add checklist item" />
        <button type="button" class="secondary" data-action="add-checklist-item">Add</button>
      </div>
    </div>
  `;
}

function renderChecklistComposerInPlace() {
  const container = document.getElementById("draft-checklist-editor");
  if (!container) {
    return;
  }
  container.innerHTML = renderChecklistComposerMarkup();
}

function getCheckedValues(form, name) {
  return Array.from(form.querySelectorAll(`input[name='${name}']:checked`)).map((input) => input.value);
}

function getEmployeeCurrentLoad(employeeId) {
  return state.tasks.filter((task) => task.assigneeId === employeeId && task.status !== "Completed").length;
}

function getEligibleEmployeesForDraft(draft) {
  return getEmployeePool().filter((employee) => {
    const roleMatch = draft.requiredRoleIds.some((roleId) => employee.roles.includes(roleId));
    const propertyMatch = employee.properties.includes(draft.location.propertyId);
    return roleMatch && propertyMatch;
  });
}

function getColumnName(columnId) {
  const column = state.kanbanColumns.find((item) => item.id === columnId);
  return column ? column.title : columnId;
}

function getColumnThemeClass(columnId) {
  if (columnId === "todo") {
    return "col-theme-todo";
  }
  if (columnId === "doing") {
    return "col-theme-doing";
  }
  if (columnId === "review") {
    return "col-theme-review";
  }
  if (columnId === "completed") {
    return "col-theme-completed";
  }
  return "col-theme-custom";
}

function getUserName(userId) {
  const user = state.users.find((item) => item.id === userId);
  return user ? user.name : "Unassigned";
}

function renderNavIcon(iconName) {
  if (iconName === "users") {
    return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 11a3 3 0 1 0-2.9-3.8A3 3 0 0 0 16 11Zm-8 0a3 3 0 1 0-2.9-3.8A3 3 0 0 0 8 11Zm0 2c-2.4 0-6 1.2-6 3.5V19h12v-2.5C14 14.2 10.4 13 8 13Zm8 0c-.3 0-.6 0-1 .1 1.2.9 2 2.1 2 3.4V19h7v-2.5c0-2.3-3.6-3.5-8-3.5Z"/></svg>`;
  }
  if (iconName === "calendar") {
    return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 2h2v2h6V2h2v2h3v18H4V4h3V2Zm11 8H6v10h12V10Z"/></svg>`;
  }
  if (iconName === "kanban") {
    return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6v7H4V4Zm10 0h6v4h-6V4ZM4 13h6v7H4v-7Zm10-3h6v10h-6V10Z"/></svg>`;
  }
  if (iconName === "checklist") {
    return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5h11v2H9V5Zm0 6h11v2H9v-2Zm0 6h11v2H9v-2ZM4.7 5.3 6.2 6.8l-1.4 1.4L2 5.4 3.4 4l1.3 1.3Zm0 6 1.5 1.5-1.4 1.4L2 11.4 3.4 10l1.3 1.3Zm0 6 1.5 1.5-1.4 1.4L2 17.4 3.4 16l1.3 1.3Z"/></svg>`;
  }
  return "";
}

function renderUserAvatar(user) {
  const avatarSrc = escapeHtml(getAvatarSrc(user));
  return `<img class="session-avatar" src="${avatarSrc}" alt="${escapeHtml(user.name)}" />`;
}

function clearDropIndicators() {
  appEl.querySelectorAll("[data-drop-column].drop-over").forEach((node) => node.classList.remove("drop-over"));
}

function moveTaskToColumn(taskId, targetColumnId, fromDrag) {
  const task = findTask(taskId);
  const user = getCurrentUser();
  if (!task || !user) {
    return false;
  }

  if (task.columnId === targetColumnId) {
    return false;
  }

  if (user.accountType === "employee" && task.assigneeId !== user.id) {
    return false;
  }

  const nextStatus = COLUMN_TO_STATUS[targetColumnId];
  const checklistDone = task.checklistItems.every((item) => item.done);

  if (user.accountType === "employee" && nextStatus === "Review" && !checklistDone) {
    alert("Complete all checklist items before moving to Review.");
    return false;
  }

  if (user.accountType === "employee" && nextStatus === "Completed") {
    alert("Completed status is set by admin review.");
    return false;
  }

  task.columnId = targetColumnId;
  if (nextStatus) {
    task.status = nextStatus;
  }
  task.updatedAt = new Date().toISOString();

  if (nextStatus === "Review") {
    logEvent("Notification Service", "Admin review notification queued.", "ok");
  }
  if (nextStatus === "Completed" && !task.cleanupAt) {
    task.cleanupAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  }

  const actionType = fromDrag ? "drag" : "manual move";
  logEvent("Task Service", `Task moved by ${actionType} to ${getColumnName(targetColumnId)}.`, "info");
  return true;
}

function render() {
  const user = getCurrentUser();
  if (!user) {
    renderLogin();
    return;
  }

  setDefaultViewForCurrentUser();
  runCleanup(false);

  const allowedViews = getAllowedViews(user);
  const isCollapsed = !!state.ui.sidebarCollapsed;
  appEl.innerHTML = `
    <div class="app-shell ${isCollapsed ? "collapsed" : ""}">
      <aside class="sidebar">
        <div class="sidebar-top">
          <button class="collapse-btn" data-action="toggle-sidebar" title="${isCollapsed ? "Expand" : "Collapse"}">
            ${isCollapsed ? ">" : "<"}
          </button>
          <div class="brand">
            <h1>Worker Task</h1>
            <p>Operations Mock</p>
          </div>
        </div>
        <nav class="nav">
          ${allowedViews
            .map(
              (view) => `
                <button data-action="switch-view" data-view="${view}" class="${state.ui.currentView === view ? "active" : ""}">
                  <span class="nav-icon">${renderNavIcon(VIEW_MAP[view].icon)}</span>
                  <span class="nav-text">${VIEW_MAP[view].label}</span>
                </button>
              `,
            )
            .join("")}
        </nav>
        <div class="sidebar-foot">
          <div class="session-card">
            <div class="session-user-wrap">
              ${renderUserAvatar(user)}
              <div class="session-user">${escapeHtml(user.name)}</div>
              <div class="session-role">${escapeHtml(user.title)} (${user.accountType})</div>
            </div>
          </div>
          <div class="sidebar-actions">
            <button class="ghost" data-action="sign-out">Sign Out</button>
          </div>
        </div>
      </aside>

      <main class="content">
        ${renderTopBar(user)}
        ${renderCurrentView(user)}
      </main>
      ${renderTaskDialog(user)}
    </div>
  `;
}

function renderLogin() {
  const accounts = state.users.filter((user) => user.active);
  const selected = state.ui.loginSelectedUserId || (accounts[0] ? accounts[0].id : "");
  const selectedUser = accounts.find((user) => user.id === selected) || accounts[0];
  appEl.innerHTML = `
    <div class="login-shell">
      <div class="login-overlay"></div>
      <div class="login-card">
        <div class="login-icon">WT</div>
        <div class="login-head">
          <h2>Sign In to Worker Task</h2>
          <p class="muted">Choose an account profile to enter the mock app.</p>
        </div>
        <form data-form="mock-login" class="login-form">
          <label>Account</label>
          <select id="login-account-select" name="userId">
            ${accounts
              .map(
                (user) =>
                  `<option value="${user.id}" ${user.id === selected ? "selected" : ""}>${escapeHtml(user.name)} (${user.accountType})</option>`,
              )
              .join("")}
          </select>
          <div class="login-preview">
            <strong>${selectedUser ? escapeHtml(selectedUser.name) : "-"}</strong>
            <span>${selectedUser ? escapeHtml(selectedUser.title) : ""}</span>
          </div>
          <button class="login-submit" type="submit">Get Started</button>
        </form>
      </div>
    </div>
  `;
}

function renderTopBar(user) {
  return `
    <section class="topbar">
      <div class="topbar-row">
        <div>
          <h2>${VIEW_MAP[state.ui.currentView].label}</h2>
          <small>${escapeHtml(user.name)} (${user.accountType}) | Role-based experience with mock Auth + RBAC</small>
        </div>
        ${
          state.ui.currentView === "kanban"
            ? `<button class="icon-btn" data-action="open-kanban-settings" title="Kanban settings" aria-label="Kanban settings">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 6h8v2H4V6Zm0 10h16v2H4v-2Zm10-5h6v2h-6v-2Z"/>
                  <circle cx="15" cy="7" r="2"/>
                  <circle cx="8" cy="12" r="2"/>
                  <circle cx="12" cy="17" r="2"/>
                </svg>
              </button>`
            : ""
        }
      </div>
    </section>
  `;
}

function renderCurrentView(user) {
  if (state.ui.currentView === "access") {
    return renderAccessView();
  }
  if (state.ui.currentView === "scheduling") {
    return renderSchedulingView();
  }
  if (state.ui.currentView === "kanban") {
    return renderKanbanView();
  }
  if (state.ui.currentView === "mytasks") {
    return renderEmployeeView(user);
  }
  return `<div class="panel">Unknown view.</div>`;
}

function renderAccessView() {
  const editableRole = state.roles.find((role) => role.id === state.ui.superadmin.editRoleId);
  const selectedEmployee =
    state.users.find((item) => item.id === state.ui.superadmin.selectedEmployeeId && item.accountType === "employee") ||
    state.users.find((item) => item.accountType === "employee");

  if (selectedEmployee) {
    state.ui.superadmin.selectedEmployeeId = selectedEmployee.id;
  }

  const rolePermissions = editableRole ? editableRole.permissions : [];
  const roleScopeConfig = parseRoleScope(editableRole ? editableRole.scopes : ["tenant:all", "property:all", "dashboard:ops"]);
  const roleScopePreview = buildScopeRulesFromConfig(roleScopeConfig).join(", ");

  return `
    <section class="panel-grid">
      <article class="panel col-6">
        <h3>Role Definition (RBAC)</h3>
        <p class="subtle">Create/update custom role, attach fixed system permissions, and scope rules.</p>
        <form data-form="create-role">
          <div class="form-row">
            <div class="half">
              <label>Existing role</label>
              <select id="sa-role-select" name="roleId">
                <option value="new" ${state.ui.superadmin.editRoleId === "new" ? "selected" : ""}>Create New Role</option>
                ${state.roles
                  .map(
                    (role) =>
                      `<option value="${role.id}" ${role.id === state.ui.superadmin.editRoleId ? "selected" : ""}>${escapeHtml(role.name)}</option>`,
                  )
                  .join("")}
              </select>
            </div>
            <div class="half">
              <label>Role name</label>
              <input name="roleName" value="${escapeHtml(editableRole ? editableRole.name : "")}" placeholder="Custom role name" />
            </div>
          </div>
          <div class="form-row">
            <div>
              <label>Permissions (fixed catalog)</label>
              <div class="checklist">
                ${state.permissionsCatalog
                  .map(
                    (perm) => `
                      <label class="check-row">
                        <span>${perm.key} - ${escapeHtml(perm.description)}</span>
                        <input type="checkbox" name="permissions" value="${perm.key}" ${rolePermissions.includes(perm.key) ? "checked" : ""} />
                      </label>
                    `,
                  )
                  .join("")}
              </div>
            </div>
          </div>
          <div class="form-row">
            <div>
              <label>Scope Builder</label>
            </div>
          </div>
          <div class="form-row">
            <div class="third">
              <label>Tenant</label>
              <select name="tenantScope">
                <option value="all" ${roleScopeConfig.tenantScope === "all" ? "selected" : ""}>All tenant data</option>
              </select>
            </div>
            <div class="third">
              <label>Properties</label>
              <select name="propertyScopeMode">
                <option value="all" ${roleScopeConfig.propertyScopeMode === "all" ? "selected" : ""}>All properties</option>
                <option value="selected" ${roleScopeConfig.propertyScopeMode === "selected" ? "selected" : ""}>Selected properties</option>
              </select>
            </div>
            <div class="third">
              <label>Dashboard level</label>
              <select name="dashboardScope">
                <option value="none" ${roleScopeConfig.dashboardScope === "none" ? "selected" : ""}>No dashboard access</option>
                <option value="ops" ${roleScopeConfig.dashboardScope === "ops" ? "selected" : ""}>Operations dashboard</option>
                <option value="all" ${roleScopeConfig.dashboardScope === "all" ? "selected" : ""}>All dashboards</option>
              </select>
            </div>
          </div>
          <div class="form-row">
            <div>
              <label>Specific properties (used when Properties = Selected properties)</label>
              <div class="checklist">
                ${state.properties
                  .map(
                    (property) => `
                      <label class="check-row">
                        <span>${escapeHtml(property.name)}</span>
                        <input type="checkbox" name="rolePropertyScope" value="${property.id}" ${
                          roleScopeConfig.propertyIds.includes(property.id) ? "checked" : ""
                        } />
                      </label>
                    `,
                  )
                  .join("")}
              </div>
              <div class="scope-preview">Generated scope: ${escapeHtml(roleScopePreview)}</div>
            </div>
          </div>
          <button class="primary" type="submit">Save Role Definition</button>
        </form>
      </article>

      <article class="panel col-6">
        <h3>Create Employee + Assign Access</h3>
        <p class="subtle">Create user profile, map one/multiple roles, set eligibility scope, and send activation invite.</p>

        <form data-form="create-employee">
          <div class="form-row">
            <div class="half"><input name="name" placeholder="Employee name" required /></div>
            <div class="half"><input name="email" placeholder="Email" type="email" required /></div>
          </div>
          <div class="form-row">
            <div class="half"><input name="phone" placeholder="Phone" /></div>
            <div class="half"><input name="title" placeholder="Job title" /></div>
          </div>
          <button class="secondary" type="submit">Create Employee Account</button>
        </form>

        <hr />

        <form data-form="save-employee-access">
          <div class="form-row">
            <div>
              <label>Employee</label>
              <select id="sa-employee-select">
                ${state.users
                  .filter((item) => item.accountType === "employee")
                  .map(
                    (item) =>
                      `<option value="${item.id}" ${selectedEmployee && selectedEmployee.id === item.id ? "selected" : ""}>${escapeHtml(item.name)} (${item.inviteStatus})</option>`,
                  )
                  .join("")}
              </select>
            </div>
          </div>

          <div class="form-row">
            <div>
              <label>Assign one or multiple roles</label>
              <div class="checklist">
                ${state.roles
                  .filter((role) => role.id !== "role-superadmin")
                  .map(
                    (role) => `
                      <label class="check-row">
                        <span>${escapeHtml(role.name)}</span>
                        <input type="checkbox" name="assignedRoles" value="${role.id}" ${
                          selectedEmployee && selectedEmployee.roles.includes(role.id) ? "checked" : ""
                        } />
                      </label>
                    `,
                  )
                  .join("")}
              </div>
            </div>
          </div>

          <div class="form-row">
            <div class="half">
              <label>Task access</label>
              <select name="taskAccess">
                <option value="assigned_only" ${selectedEmployee && selectedEmployee.scopes.taskAccess === "assigned_only" ? "selected" : ""}>Assigned tasks only</option>
                <option value="all" ${selectedEmployee && selectedEmployee.scopes.taskAccess === "all" ? "selected" : ""}>All tasks</option>
              </select>
            </div>
            <div class="half">
              <label class="inline-check">
                <input type="checkbox" name="dashboardAccess" ${selectedEmployee && selectedEmployee.scopes.dashboardAccess ? "checked" : ""} />
                Dashboard access enabled
              </label>
            </div>
          </div>

          <div class="form-row">
            <div>
              <label>Property eligibility scope</label>
              <div class="checklist">
                ${state.properties
                  .map(
                    (property) => `
                      <label class="check-row">
                        <span>${escapeHtml(property.name)}</span>
                        <input type="checkbox" name="propertyScope" value="${property.id}" ${
                          selectedEmployee && selectedEmployee.properties.includes(property.id) ? "checked" : ""
                        } />
                      </label>
                    `,
                  )
                  .join("")}
              </div>
            </div>
          </div>

          <div class="access-actions">
            <div class="access-actions-main">
              <button class="primary" type="submit">Save User-Role + Scope Mapping</button>
              <button type="button" class="secondary" data-action="send-invite">Send Activation Invite</button>
              ${
                selectedEmployee && selectedEmployee.inviteStatus === "sent"
                  ? `<button type="button" class="success" data-action="activate-employee" data-user-id="${selectedEmployee.id}">Simulate Account Activation</button>`
                  : ""
              }
            </div>
            <label class="inline-check invite-toggle">
              <input type="checkbox" id="simulate-invite-failure" ${state.ui.superadmin.simulateInviteFailure ? "checked" : ""} />
              Simulate invite failure
            </label>
          </div>
        </form>
      </article>

      <article class="panel col-12">
        <h3>Employee Access Snapshot</h3>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Status</th>
              <th>Roles</th>
              <th>Task Scope</th>
              <th>Dashboard</th>
              <th>Property Scope</th>
            </tr>
          </thead>
          <tbody>
            ${state.users
              .filter((item) => item.accountType === "employee")
              .map(
                (item) => `
                  <tr>
                    <td>${escapeHtml(item.name)}</td>
                    <td>${renderInviteStatus(item.inviteStatus, item.active)}</td>
                    <td>${item.roles.map((roleId) => escapeHtml(getRoleName(roleId))).join(", ") || "-"}</td>
                    <td>${escapeHtml(item.scopes.taskAccess)}</td>
                    <td>${item.scopes.dashboardAccess ? "Yes" : "No"}</td>
                    <td>${item.properties.map((propId) => escapeHtml(getPropertyName(propId))).join(", ") || "-"}</td>
                  </tr>
                `,
              )
              .join("")}
          </tbody>
        </table>
      </article>
    </section>
  `;
}

function renderSchedulingView() {
  const selectedProperty = getSelectedProperty();
  if (state.ui.scheduling.formLocation.propertyId !== selectedProperty.id) {
    state.ui.scheduling.formLocation = getDefaultLocation(selectedProperty);
  }

  const selectedBuilding = getSelectedBuilding();
  const selectedFloor = getSelectedFloor();

  const filteredEmployees = getFilteredEmployees();

  return `
    <section class="panel-grid">
      <article class="panel col-8">
        <h3>Create Task Draft Batch</h3>
        <p class="subtle">For each task: title, templates, location, required roles, date, priority, notes, labels.</p>
        <form data-form="add-draft-task">
          <div class="form-row">
            <div><input name="title" placeholder="Task title" required /></div>
          </div>

          <div class="form-row">
            <div>
              <label>Templates (choose one or more)</label>
              <div class="checklist">
                ${state.templates
                  .map(
                    (template) => `
                      <label class="check-row">
                        <span>${escapeHtml(template.name)}</span>
                        <input type="checkbox" data-template-pick="true" name="templateIds" value="${template.id}" ${
                          (state.ui.scheduling.selectedTemplateIds || []).includes(template.id) ? "checked" : ""
                        } />
                      </label>
                    `,
                  )
                  .join("")}
              </div>
            </div>
          </div>

          <div class="form-row">
            <div>
              <label>Checklist (editable)</label>
              <div id="draft-checklist-editor">
                ${renderChecklistComposerMarkup()}
              </div>
            </div>
          </div>

          <div class="form-row">
            <div class="half">
              <label>Property</label>
              <select id="draft-property">
                ${state.properties
                  .map(
                    (property) =>
                      `<option value="${property.id}" ${property.id === state.ui.scheduling.formLocation.propertyId ? "selected" : ""}>${escapeHtml(property.name)}</option>`,
                  )
                  .join("")}
              </select>
            </div>
            <div class="half">
              <label>Building</label>
              <select id="draft-building">
                ${selectedProperty.buildings
                  .map(
                    (building) =>
                      `<option value="${building.id}" ${building.id === state.ui.scheduling.formLocation.buildingId ? "selected" : ""}>${escapeHtml(building.name)}</option>`,
                  )
                  .join("")}
              </select>
            </div>
          </div>

          <div class="form-row">
            <div class="half">
              <label>Floor</label>
              <select id="draft-floor">
                ${selectedBuilding.floors
                  .map(
                    (floor) =>
                      `<option value="${floor.id}" ${floor.id === state.ui.scheduling.formLocation.floorId ? "selected" : ""}>${escapeHtml(floor.name)}</option>`,
                  )
                  .join("")}
              </select>
            </div>
            <div class="half">
              <label>Unit</label>
              <select id="draft-unit">
                ${selectedFloor.units
                  .map(
                    (unit) =>
                      `<option value="${unit}" ${unit === state.ui.scheduling.formLocation.unit ? "selected" : ""}>${escapeHtml(unit)}</option>`,
                  )
                  .join("")}
              </select>
            </div>
          </div>

          <div class="form-row">
            <div>
              <label>Required roles</label>
              <div class="checklist">
                ${state.roles
                  .filter((role) => role.id !== "role-superadmin")
                  .map(
                    (role) => `
                      <label class="check-row">
                        <span>${escapeHtml(role.name)}</span>
                        <input type="checkbox" name="requiredRoles" value="${role.id}" />
                      </label>
                    `,
                  )
                  .join("")}
              </div>
            </div>
          </div>

          <div class="form-row">
            <div class="third">
              <label>Date</label>
              <input name="date" type="date" value="${new Date().toISOString().slice(0, 10)}" required />
            </div>
            <div class="third">
              <label>Priority</label>
              <select name="priority">
                <option>Low</option>
                <option selected>Normal</option>
                <option>High</option>
              </select>
            </div>
            <div class="third">
              <label>Labels</label>
              <div class="label-segmented">
                ${state.labels
                  .map(
                    (label) => `
                      <label class="seg-pill">
                        <input type="radio" name="labelId" value="${label.id}" ${label.name === "Normal" ? "checked" : ""} />
                        <span>${escapeHtml(label.name)}</span>
                      </label>
                    `,
                  )
                  .join("")}
              </div>
            </div>
          </div>

          <div class="form-row">
            <div><textarea name="notes" placeholder="Notes / special instructions"></textarea></div>
          </div>

          <button class="primary" type="submit">Add Task Draft</button>
        </form>
      </article>

      <article class="panel col-4">
        <h3>Employee Eligibility + Assignment</h3>
        <p class="subtle">Filter by role, title, name. All eligible employees selected by default.</p>

        <div class="form-row">
          <div class="third">
            <label>Role</label>
            <select id="employee-filter-role">
              <option value="">All</option>
              ${state.roles
                .filter((role) => role.id !== "role-superadmin")
                .map(
                  (role) =>
                    `<option value="${role.id}" ${state.ui.scheduling.employeeFilterRole === role.id ? "selected" : ""}>${escapeHtml(role.name)}</option>`,
                )
                .join("")}
            </select>
          </div>
          <div class="third">
            <label>Title</label>
            <input id="employee-filter-title" value="${escapeHtml(state.ui.scheduling.employeeFilterTitle)}" placeholder="Cleaner" />
          </div>
          <div class="third">
            <label>Name</label>
            <input id="employee-filter-name" value="${escapeHtml(state.ui.scheduling.employeeFilterName)}" placeholder="Search name" />
          </div>
        </div>

        <div class="inline-actions">
          <button type="button" class="secondary" data-action="select-visible-employees">Select Visible</button>
          <button type="button" class="ghost" data-action="clear-visible-employees">Deselect Visible</button>
        </div>

        <div class="checklist" style="margin-top:8px; max-height:220px;">
          ${filteredEmployees
            .map(
              (employee) => `
                <label class="check-row">
                  <span>${escapeHtml(employee.name)} (${escapeHtml(employee.title)})</span>
                  <input type="checkbox" data-employee-select="true" data-employee-id="${employee.id}" ${
                    state.ui.scheduling.selectedEmployees.includes(employee.id) ? "checked" : ""
                  } />
                </label>
              `,
            )
            .join("") || `<div class="muted">No eligible employees found.</div>`}
        </div>

        <hr />

        <label>Assignment mode</label>
        <select id="assignment-mode">
          <option value="auto" ${state.ui.scheduling.assignmentMode === "auto" ? "selected" : ""}>Auto Assign</option>
          <option value="manual" ${state.ui.scheduling.assignmentMode === "manual" ? "selected" : ""}>Manual Assign</option>
        </select>

        <div class="inline-actions" style="margin-top:8px;">
          ${state.ui.scheduling.assignmentMode === "auto" ? `<button class="warn" type="button" data-action="generate-auto">Generate Auto Proposal</button>` : ""}
          <button class="success" type="button" data-action="publish-batch" ${state.taskDrafts.length === 0 ? "disabled" : ""}>Publish Schedule</button>
        </div>

        ${renderAssignmentDrafts()}
      </article>

      <article class="panel col-12">
        <h3>Draft Batch</h3>
        <table>
          <thead>
            <tr>
              <th>Task</th>
              <th>Location</th>
              <th>Roles</th>
              <th>Date</th>
              <th>Labels</th>
              <th>Draft Status</th>
            </tr>
          </thead>
          <tbody>
            ${state.taskDrafts
              .map(
                (draft) => `
                  <tr>
                    <td>
                      ${escapeHtml(draft.title)}
                      <div><button type="button" class="ghost" data-action="remove-draft" data-draft-id="${draft.id}">Remove</button></div>
                    </td>
                    <td>${escapeHtml(draft.location.propertyName)} / ${escapeHtml(draft.location.unit)}</td>
                    <td>${draft.requiredRoleIds.map((roleId) => escapeHtml(getRoleName(roleId))).join(", ")}</td>
                    <td>${escapeHtml(draft.date)}</td>
                    <td>${renderLabels(draft.labelIds)}</td>
                    <td><span class="badge info">${escapeHtml(draft.status)}</span></td>
                  </tr>
                `,
              )
              .join("") || `<tr><td colspan="6" class="muted">No draft tasks in this scheduling batch yet.</td></tr>`}
          </tbody>
        </table>
      </article>
    </section>
  `;
}

function renderAssignmentDrafts() {
  if (state.taskDrafts.length === 0) {
    return `<p class="muted" style="margin-top:10px;">No draft tasks to assign yet.</p>`;
  }

  return `
    <div style="margin-top:10px; max-height:240px; overflow:auto;">
      ${state.taskDrafts
        .map((draft) => {
          const eligible = getEligibleEmployeesForDraft(draft).filter((employee) =>
            state.ui.scheduling.selectedEmployees.includes(employee.id),
          );
          const current = state.assignmentDraft[draft.id] || "";
          return `
            <div class="task-card">
              <h5>${escapeHtml(draft.title)}</h5>
              <div class="task-meta">${escapeHtml(draft.location.propertyName)} / ${escapeHtml(draft.location.unit)}</div>
              <select data-assignment-draft="true" data-draft-id="${draft.id}">
                <option value="">Unassigned</option>
                ${eligible
                  .map(
                    (employee) =>
                      `<option value="${employee.id}" ${employee.id === current ? "selected" : ""}>${escapeHtml(employee.name)}</option>`,
                  )
                  .join("")}
              </select>
            </div>
          `;
        })
        .join("")}
    </div>
  `;
}

function renderKanbanView() {
  const visibleTasks = state.tasks;
  const total = visibleTasks.length;
  const todo = visibleTasks.filter((task) => task.status === "To Do").length;
  const doing = visibleTasks.filter((task) => task.status === "Doing").length;
  const review = visibleTasks.filter((task) => task.status === "Review").length;
  const completed = visibleTasks.filter((task) => task.status === "Completed").length;

  return `
    <section class="panel-grid">
      <article class="panel col-12">
        <div class="kanban-metrics">
          <div class="kpi"><span class="muted">Total</span><strong>${total}</strong></div>
          <div class="kpi"><span class="muted">To Do</span><strong>${todo}</strong></div>
          <div class="kpi"><span class="muted">Doing</span><strong>${doing}</strong></div>
          <div class="kpi"><span class="muted">Review</span><strong>${review}</strong></div>
          <div class="kpi"><span class="muted">Completed</span><strong>${completed}</strong></div>
        </div>
      </article>

      <article class="panel col-12">
        <h3>Org Kanban Board (Admin/SuperAdmin)</h3>
        <p class="subtle">Realtime simulation: employee start/submit updates this board automatically.</p>
        <div class="kanban-wrap">
          ${state.kanbanColumns
            .map((column) => {
              const cards = visibleTasks.filter((task) => task.columnId === column.id);
              return `
                <div class="kanban-column" data-drop-column="${column.id}">
                  <h4 class="kanban-col-title ${getColumnThemeClass(column.id)}">
                    <span>${escapeHtml(column.title)}</span>
                    <span class="badge info">${cards.length}</span>
                  </h4>
                  <div class="kanban-cards">
                    ${cards.map((task) => renderKanbanCard(task)).join("") || `<div class="muted">No tasks</div>`}
                  </div>
                </div>
              `;
            })
            .join("")}
        </div>
      </article>

      ${
        state.ui.kanbanSettingsOpen
          ? `
        <div class="modal-backdrop" data-action="close-kanban-settings"></div>
        <section class="modal-card" role="dialog" aria-label="Kanban settings">
          <div class="modal-head">
            <h3>Kanban Settings</h3>
            <button class="icon-btn" data-action="close-kanban-settings" aria-label="Close settings">✕</button>
          </div>
          <div class="modal-body">
            <form data-form="add-column">
              <label>Custom column title</label>
              <input name="columnTitle" placeholder="Escalated / Discussion" required />
              <button class="secondary" type="submit" style="margin-top:8px;">Add Column</button>
            </form>
            <hr />
            <form data-form="save-label">
              <label>Label name</label>
              <input name="labelName" placeholder="VIP Guest" required />
              <label style="margin-top:8px; display:block;">Color</label>
              <input name="labelColor" type="color" value="#f59e0b" />
              <button class="secondary" type="submit" style="margin-top:8px;">Save Label</button>
            </form>
            <hr />
            <button class="warn" data-action="run-cleanup">Run Retention Cleanup Now</button>
          </div>
        </section>
      `
          : ""
      }
      ${renderReviewModal()}
    </section>
  `;
}

function renderKanbanCard(task) {
  const assigneeName = getUserName(task.assigneeId);
  const employee = getUserName(task.assigneeId);
  const isReview = task.status === "Review";
  const retentionText = task.cleanupAt ? `Cleanup: ${formatDateTime(task.cleanupAt)}` : "";
  return `
    <div class="task-card" draggable="true" data-task-drag="true" data-task-id="${task.id}">
      <div class="task-card-head">
        <div class="task-title-row">
          ${renderAssigneeAvatar(task.assigneeId, assigneeName)}
          <h5>${escapeHtml(task.title)}</h5>
        </div>
        <button type="button" class="task-expand-btn" data-action="open-task-dialog" data-task-id="${task.id}" aria-label="Open expanded task dialog">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 3H3v6h2V6.4l4.9 4.9 1.4-1.4L6.4 5H9V3Zm6 0v2h2.6l-4.9 4.9 1.4 1.4L19 6.4V9h2V3h-6Zm-3.7 9.7L6.4 17.6V15H4v6h6v-2H7.4l4.9-4.9-1.4-1.4Zm1.4 1.4 4.9 4.9H15v2h6v-6h-2v2.6l-4.9-4.9-1.4 1.4Z"/>
          </svg>
        </button>
      </div>
      <div class="task-meta">
        <span>${escapeHtml(task.location.propertyName)} / ${escapeHtml(task.location.unit)}</span>
        <span>Assignee: ${escapeHtml(employee)}</span>
      </div>
      <div>${renderLabels(task.labelIds)}</div>
      <select data-column-move="true" data-task-id="${task.id}">
        ${state.kanbanColumns
          .map((column) => `<option value="${column.id}" ${column.id === task.columnId ? "selected" : ""}>Move to ${escapeHtml(column.title)}</option>`)
          .join("")}
      </select>
      ${isReview ? `<button class="primary" data-action="open-review-modal" data-task-id="${task.id}">Review</button>` : ""}
      ${task.review ? `<div class="badge ok">Score: ${task.review.score}/10</div><div class="muted">${escapeHtml(task.review.feedback || "No feedback")}</div>` : ""}
      ${retentionText ? `<div class="muted">${retentionText}</div>` : ""}
    </div>
  `;
}

function renderReviewModal() {
  const taskId = state.ui.reviewTaskId || "";
  if (!taskId) {
    return "";
  }
  const task = findTask(taskId);
  if (!task) {
    return "";
  }
  const assignee = state.users.find((user) => user.id === task.assigneeId);
  const checklistDoneCount = task.checklistItems.filter((item) => item.done).length;
  const checklistTotal = task.checklistItems.length;

  return `
    <div class="modal-backdrop" data-action="close-review-modal"></div>
    <section class="review-modal-card" role="dialog" aria-label="Task review">
      <div class="modal-head">
        <h3>Review Task Submission</h3>
        <button class="icon-btn" data-action="close-review-modal" aria-label="Close review modal">✕</button>
      </div>
      <div class="modal-body">
        <div class="review-summary">
          <div class="task-title-row">
            ${renderAssigneeAvatar(task.assigneeId, assignee ? assignee.name : "Unassigned")}
            <h4>${escapeHtml(task.title)}</h4>
          </div>
          <p class="muted">${escapeHtml(task.location.propertyName)} / ${escapeHtml(task.location.unit)}</p>
          <p class="muted">Assignee: ${escapeHtml(assignee ? assignee.name : "Unassigned")} | Submitted: ${escapeHtml(formatDateTime(task.updatedAt))}</p>
        </div>

        <div class="review-info-grid">
          <div class="review-info-block">
            <strong>Checklist (${checklistDoneCount}/${checklistTotal})</strong>
            <div class="checklist" style="max-height:160px;">
              ${task.checklistItems
                .map(
                  (item) => `
                    <label class="check-row">
                      <span>${escapeHtml(item.text)}</span>
                      <input type="checkbox" ${item.done ? "checked" : ""} disabled />
                    </label>
                  `,
                )
                .join("")}
            </div>
          </div>

          <div class="review-info-block">
            <strong>Photos</strong>
            ${
              task.photos.length > 0
                ? `<div class="checklist" style="max-height:160px;">${task.photos.map((photo) => `<div class="check-row"><span>${escapeHtml(photo)}</span></div>`).join("")}</div>`
                : `<p class="muted">No photo proof uploaded.</p>`
            }
            ${task.notes ? `<p class="muted"><strong>Notes:</strong> ${escapeHtml(task.notes)}</p>` : ""}
          </div>
        </div>

        <form data-form="complete-review">
          <input type="hidden" name="taskId" value="${taskId}" />
          <div class="form-row">
            <div class="quarter">
              <label>Score</label>
              <input name="score" type="number" min="1" max="10" value="8" required />
            </div>
            <div class="half">
              <label>Feedback</label>
              <input name="feedback" placeholder="Review comments" />
            </div>
            <div class="quarter" style="display:flex;align-items:end;gap:8px;">
              <button class="ghost" type="button" data-action="close-review-modal">Cancel</button>
              <button class="success" type="submit">Complete</button>
            </div>
          </div>
        </form>
      </div>
    </section>
  `;
}

function renderEmployeeView(user) {
  const mine = state.tasks.filter((task) => task.assigneeId === user.id);
  const pending = mine.filter((task) => task.status === "To Do" || task.status === "Doing");
  const byStatus = {
    "To Do": mine.filter((task) => task.status === "To Do"),
    Doing: mine.filter((task) => task.status === "Doing"),
    Review: mine.filter((task) => task.status === "Review"),
    Completed: mine.filter((task) => task.status === "Completed"),
  };

  return `
    <section class="panel-grid">
      <article class="panel col-4">
        <h3>My Pending Jobs</h3>
        <p class="subtle">Your tasks that still need action.</p>
        <div class="kpi-grid">
          <div class="kpi">
            <span class="muted">To Start</span>
            <strong>${byStatus["To Do"].length}</strong>
          </div>
          <div class="kpi">
            <span class="muted">In Progress</span>
            <strong>${byStatus.Doing.length}</strong>
          </div>
          <div class="kpi">
            <span class="muted">Waiting Review</span>
            <strong>${byStatus.Review.length}</strong>
          </div>
        </div>
        <div class="employee-pending-list">
          ${pending
            .map(
              (task) => `
                <div class="pending-job-row">
                  <div class="pending-job-main">
                    <strong>${escapeHtml(task.title)}</strong>
                    <div class="muted">${escapeHtml(task.location.propertyName)} / ${escapeHtml(task.location.unit)}</div>
                  </div>
                  <div class="pending-job-actions">
                    <span class="badge ${task.status === "Doing" ? "info" : "warn"}">${escapeHtml(task.status)}</span>
                    ${
                      task.status === "To Do"
                        ? `<button type="button" class="ghost" data-action="start-task" data-task-id="${task.id}">Start</button>`
                        : ""
                    }
                  </div>
                </div>
              `,
            )
            .join("") || `<div class="muted">No pending jobs.</div>`}
        </div>
      </article>

      <article class="panel col-8">
        <h3>Employee Kanban</h3>
        <div class="kanban-wrap">
          ${Object.keys(byStatus)
            .map(
              (status) => `
                <div class="kanban-column" data-drop-column="${STATUS_TO_COLUMN[status]}">
                  <h4 class="kanban-col-title ${getColumnThemeClass(STATUS_TO_COLUMN[status])}">
                    <span>${status}</span>
                    <span class="badge info">${byStatus[status].length}</span>
                  </h4>
                  <div class="kanban-cards">
                    ${byStatus[status].map((task) => renderEmployeeTaskCard(task)).join("") || `<div class="muted">No tasks</div>`}
                  </div>
                </div>
              `,
            )
            .join("")}
        </div>
      </article>
    </section>
  `;
}

function renderEmployeeTaskCard(task) {
  const checklistDone = task.checklistItems.every((item) => item.done);
  const checklistDoneCount = task.checklistItems.filter((item) => item.done).length;
  const checklistTotal = task.checklistItems.length;
  const checklistVisible = task.status !== "To Do";
  const assigneeName = getUserName(task.assigneeId);
  return `
    <div class="task-card" draggable="true" data-task-drag="true" data-task-id="${task.id}">
      <div class="task-card-head">
        <div class="task-title-row">
          ${renderAssigneeAvatar(task.assigneeId, assigneeName)}
          <h5>${escapeHtml(task.title)}</h5>
        </div>
        <button type="button" class="task-expand-btn" data-action="open-task-dialog" data-task-id="${task.id}" aria-label="Open expanded task dialog">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 3H3v6h2V6.4l4.9 4.9 1.4-1.4L6.4 5H9V3Zm6 0v2h2.6l-4.9 4.9 1.4 1.4L19 6.4V9h2V3h-6Zm-3.7 9.7L6.4 17.6V15H4v6h6v-2H7.4l4.9-4.9-1.4-1.4Zm1.4 1.4 4.9 4.9H15v2h6v-6h-2v2.6l-4.9-4.9-1.4 1.4Z"/>
          </svg>
        </button>
      </div>
      <div class="task-meta">
        <span>${escapeHtml(task.location.propertyName)} / ${escapeHtml(task.location.unit)}</span>
        <span>Priority: ${escapeHtml(task.priority)}</span>
      </div>
      <div>${renderLabels(task.labelIds)}</div>

      ${
        checklistVisible
          ? `
            <div class="task-checklist">
              <div class="task-checklist-head">
                <span>Checklist</span>
                <span class="muted">${checklistDoneCount}/${checklistTotal}</span>
              </div>
              <div class="task-checklist-list">
                ${task.checklistItems
                  .map((item) => {
                    const inputId = `task-${task.id}-item-${item.id}`;
                    return `
                      <label class="task-check-row" for="${inputId}">
                        <span>${escapeHtml(item.text)}</span>
                        <input id="${inputId}" type="checkbox" data-check-item="true" data-task-id="${task.id}" data-item-id="${item.id}" ${item.done ? "checked" : ""} ${
                          task.status !== "Doing" ? "disabled" : ""
                        } />
                      </label>
                    `;
                  })
                  .join("")}
              </div>
            </div>
          `
          : `<div class="task-checklist-muted">Checklist appears after you click <strong>Start Task</strong>.</div>`
      }

      <div class="inline-actions">
        ${task.status === "To Do" ? `<button class="primary" data-action="start-task" data-task-id="${task.id}">Start Task</button>` : ""}
        ${task.status === "Doing" ? `<button class="ghost" data-action="undo-start" data-task-id="${task.id}">Undo Start</button>` : ""}
      </div>

      ${
        task.status === "Doing"
          ? `
            <div class="inline-actions">
              <input class="file-picker-hidden" id="photo-file-${task.id}" type="file" accept="image/*" multiple data-photo-file="true" data-task-id="${task.id}" />
              <button class="secondary" data-action="add-photo" data-task-id="${task.id}">Upload Photo</button>
              <span class="muted">Optional proof photo(s)</span>
            </div>
          `
          : ""
      }
      ${task.status !== "To Do" ? (task.photos.length > 0 ? `<div class="muted">Photos: ${task.photos.map((photo) => escapeHtml(photo)).join(", ")}</div>` : `<div class="muted">No photo uploaded.</div>`) : ""}

      <div class="inline-actions">
        ${task.status === "Doing" ? `<button class="warn" data-action="submit-review" data-task-id="${task.id}" ${!checklistDone ? "disabled" : ""}>Submit for Review</button>` : ""}
        ${task.status === "Review" ? `<button class="danger" data-action="undo-completion" data-task-id="${task.id}">Undo Completion</button>` : ""}
      </div>

      ${task.status === "Review" ? `<span class="badge warn">Waiting admin review</span>` : ""}
      ${task.review ? `<span class="badge ok">Reviewed: ${task.review.score}/10</span>` : ""}
    </div>
  `;
}

function renderTaskDialog(viewer) {
  const taskId = state.ui.taskDialogTaskId || "";
  if (!taskId) {
    return "";
  }
  const task = findTask(taskId);
  if (!task) {
    return "";
  }
  if (viewer.accountType === "employee" && task.assigneeId !== viewer.id) {
    return "";
  }

  const assignee = state.users.find((user) => user.id === task.assigneeId);
  const checklistDone = task.checklistItems.every((item) => item.done);
  const checklistDoneCount = task.checklistItems.filter((item) => item.done).length;
  const isEmployeeView = viewer.accountType === "employee";

  return `
    <div class="modal-backdrop" data-action="close-task-dialog"></div>
    <section class="task-dialog-card" role="dialog" aria-label="Task details">
      <div class="modal-head">
        <h3>Task Details</h3>
        <button class="icon-btn" data-action="close-task-dialog" aria-label="Close task dialog">✕</button>
      </div>
      <div class="modal-body">
        <div class="review-summary">
          <div class="task-title-row">
            ${renderAssigneeAvatar(task.assigneeId, assignee ? assignee.name : "Unassigned")}
            <h4>${escapeHtml(task.title)}</h4>
          </div>
          <p class="muted">${escapeHtml(task.location.propertyName)} / ${escapeHtml(task.location.buildingName)} / ${escapeHtml(task.location.floorName)} / ${
            escapeHtml(task.location.unit)
          }</p>
          <p class="muted">Assignee: ${escapeHtml(assignee ? assignee.name : "Unassigned")} | Status: ${escapeHtml(task.status)} | Priority: ${escapeHtml(task.priority)}</p>
          <div style="margin-top:8px;">${renderLabels(task.labelIds)}</div>
          ${task.notes ? `<p class="muted" style="margin-top:8px;"><strong>Notes:</strong> ${escapeHtml(task.notes)}</p>` : ""}
        </div>

        <div class="review-info-grid">
          <div class="review-info-block">
            <strong>Checklist (${checklistDoneCount}/${task.checklistItems.length})</strong>
            <div class="checklist" style="max-height:220px;">
              ${task.checklistItems
                .map((item) => {
                  const inputId = `dialog-task-${task.id}-item-${item.id}`;
                  return `
                    <label class="check-row" for="${inputId}">
                      <span>${escapeHtml(item.text)}</span>
                      <input id="${inputId}" type="checkbox" data-check-item="true" data-task-id="${task.id}" data-item-id="${item.id}" ${item.done ? "checked" : ""} ${
                        task.status !== "Doing" || !isEmployeeView ? "disabled" : ""
                      } />
                    </label>
                  `;
                })
                .join("")}
            </div>
          </div>

          <div class="review-info-block">
            <strong>Photo Proof</strong>
            ${
              isEmployeeView && task.status === "Doing"
                ? `
                  <div class="inline-actions" style="margin-bottom:8px;">
                    <input class="file-picker-hidden" id="photo-dialog-file-${task.id}" type="file" accept="image/*" multiple data-photo-file="true" data-task-id="${task.id}" />
                    <button class="secondary" data-action="add-photo" data-task-id="${task.id}">Upload Photo</button>
                  </div>
                `
                : ""
            }
            ${
              task.photos.length > 0
                ? `<div class="checklist" style="max-height:220px;">${task.photos
                    .map(
                      (photo, index) => `
                        <div class="check-row">
                          <span>${escapeHtml(photo)}</span>
                          ${
                            isEmployeeView && task.status === "Doing"
                              ? `<button type="button" class="ghost" data-action="remove-photo" data-task-id="${task.id}" data-photo-index="${index}">Remove</button>`
                              : ""
                          }
                        </div>
                      `,
                    )
                    .join("")}</div>`
                : `<p class="muted">No photo proof uploaded.</p>`
            }
          </div>
        </div>

        <div class="inline-actions" style="justify-content:flex-end;">
          <button class="ghost" data-action="close-task-dialog">Close</button>
          ${
            isEmployeeView
              ? `
                ${task.status === "To Do" ? `<button class="primary" data-action="start-task" data-task-id="${task.id}">Start Task</button>` : ""}
                ${task.status === "Doing" ? `<button class="ghost" data-action="undo-start" data-task-id="${task.id}">Undo Start</button>` : ""}
                ${task.status === "Doing" ? `<button class="warn" data-action="submit-review" data-task-id="${task.id}" ${!checklistDone ? "disabled" : ""}>Submit for Review</button>` : ""}
                ${task.status === "Review" ? `<button class="danger" data-action="undo-completion" data-task-id="${task.id}">Undo Completion</button>` : ""}
              `
              : `
                <select data-column-move="true" data-task-id="${task.id}">
                  ${state.kanbanColumns
                    .map((column) => `<option value="${column.id}" ${column.id === task.columnId ? "selected" : ""}>Move to ${escapeHtml(column.title)}</option>`)
                    .join("")}
                </select>
                ${task.status === "Review" ? `<button class="primary" data-action="open-review-modal" data-task-id="${task.id}">Review</button>` : ""}
                <button class="danger" data-action="delete-task" data-task-id="${task.id}">Delete Task</button>
              `
          }
        </div>
      </div>
    </section>
  `;
}

function renderLabels(labelIds) {
  if (!labelIds || labelIds.length === 0) {
    return "<span class='muted'>No labels</span>";
  }
  return labelIds
    .map((labelId) => {
      const label = state.labels.find((item) => item.id === labelId);
      if (!label) {
        return "";
      }
      return `<span class="label-chip" style="background:${label.color}33;border-color:${label.color};">${escapeHtml(label.name)}</span>`;
    })
    .join(" ");
}

function renderInviteStatus(status, active) {
  if (active && status === "active") {
    return `<span class="badge ok">Active</span>`;
  }
  if (status === "sent") {
    return `<span class="badge info">Invite Sent</span>`;
  }
  if (status === "failed") {
    return `<span class="badge danger">Invite Failed</span>`;
  }
  if (status === "pending") {
    return `<span class="badge warn">Pending Setup</span>`;
  }
  return `<span class="badge warn">${escapeHtml(status)}</span>`;
}

function getPropertyName(propertyId) {
  const property = state.properties.find((item) => item.id === propertyId);
  return property ? property.name : propertyId;
}

function logEvent(service, message, level = "info") {
  state.serviceLog.unshift({
    id: uid("log"),
    timestamp: new Date().toISOString(),
    service,
    message,
    level,
  });
  state.serviceLog = state.serviceLog.slice(0, 80);
}

function commit(shouldPersist = true) {
  if (shouldPersist) {
    persist();
  }
  render();
}

function formatDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }
  return date.toLocaleString();
}

function uid(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 7)}${Date.now().toString(36).slice(-4)}`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function applyDefaultAvatarMappings(users) {
  if (!Array.isArray(users)) {
    return;
  }

  const avatarByUserId = {
    "u-super-1": "/profiles/alicia-tan.jpg",
    "u-admin-1": "/profiles/ravi-kumar.jpg",
    "u-emp-1": "/profiles/nora-lim.jpg",
    "u-emp-2": "/profiles/sam-wong.jpg",
    "u-emp-3": "/profiles/ivy-chan.jpg",
  };

  users.forEach((user) => {
    if (!user) {
      return;
    }
    const mappedAvatar = avatarByUserId[user.id];
    if (mappedAvatar && !user.avatar) {
      user.avatar = mappedAvatar;
    }
  });
}

function renderAssigneeAvatar(userId, fallbackName) {
  const user = state.users.find((item) => item.id === userId);
  const name = user ? user.name : fallbackName || "Unassigned";
  const src = escapeHtml(getAvatarSrc(user || { name, avatar: "" }));
  return `<img class="task-assignee-avatar" src="${src}" alt="${escapeHtml(name)}" title="${escapeHtml(name)}" />`;
}

function getAvatarSrc(user) {
  const explicitAvatar = user && typeof user.avatar === "string" ? user.avatar.trim() : "";
  if (explicitAvatar) {
    return explicitAvatar;
  }
  const name = user && user.name ? user.name : "User";
  return getGeneratedAvatarDataUri(name);
}

function getGeneratedAvatarDataUri(name) {
  const cacheKey = name || "User";
  if (generatedAvatarCache.has(cacheKey)) {
    return generatedAvatarCache.get(cacheKey);
  }

  const palette = [
    ["#D6E9FF", "#21518D"],
    ["#DBF5E8", "#1B6A46"],
    ["#FFE8D6", "#8D4A1F"],
    ["#F1E1FF", "#5A2B86"],
    ["#FFE4EC", "#8A254A"],
    ["#E8ECFF", "#303B8F"],
  ];

  let hash = 0;
  for (let i = 0; i < cacheKey.length; i += 1) {
    hash = (hash << 5) - hash + cacheKey.charCodeAt(i);
    hash |= 0;
  }
  const [bgColor, textColor] = palette[Math.abs(hash) % palette.length];
  const initials = cacheKey
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "U";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bgColor}"/><stop offset="1" stop-color="#ffffff"/></linearGradient></defs><rect width="96" height="96" rx="48" fill="url(#g)"/><text x="48" y="55" text-anchor="middle" font-family="SF Pro Text, -apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif" font-size="34" font-weight="640" fill="${textColor}">${initials}</text></svg>`;
  const uri = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  generatedAvatarCache.set(cacheKey, uri);
  return uri;
}
