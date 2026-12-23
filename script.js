const STORAGE_KEY = "taskflow_tasks";
const THEME_KEY = "taskflow_theme";
const AUTH_KEY = "taskflow_authenticated";
const USER_KEY = "taskflow_user";

const defaultTasks = [
  { id: crypto.randomUUID(), title: "Review project proposal", category: "Work", priority: "High", date: new Date().toISOString().slice(0, 10), completed: false },
  { id: crypto.randomUUID(), title: "Complete mathematics assignment", category: "College", priority: "Medium", date: new Date().toISOString().slice(0, 10), completed: false },
  { id: crypto.randomUUID(), title: "Morning workout", category: "Personal", priority: "Low", date: new Date().toISOString().slice(0, 10), completed: true },
  { id: crypto.randomUUID(), title: "Plan weekly meals", category: "Personal", priority: "Medium", date: new Date().toISOString().slice(0, 10), completed: false },
  { id: crypto.randomUUID(), title: "Team stand-up meeting", category: "Work", priority: "Low", date: new Date().toISOString().slice(0, 10), completed: true }
];

let tasks = loadTasks();
let activeCategory = "all";
let activeFilter = "all";
let sortNewest = false;

const elements = {
  taskList: document.getElementById("taskList"),
  totalTasks: document.getElementById("totalTasks"),
  completedTasks: document.getElementById("completedTasks"),
  pendingTasks: document.getElementById("pendingTasks"),
  completedPercent: document.getElementById("completedPercent"),
  progressRing: document.getElementById("progressRing"),
  progressText: document.getElementById("progressText"),
  navAllCount: document.getElementById("navAllCount"),
  taskModal: document.getElementById("taskModal"),
  taskForm: document.getElementById("taskForm"),
  taskId: document.getElementById("taskId"),
  taskTitle: document.getElementById("taskTitle"),
  taskCategory: document.getElementById("taskCategory"),
  taskDate: document.getElementById("taskDate"),
  taskPriority: document.getElementById("taskPriority"),
  modalTitle: document.getElementById("modalTitle"),
  saveTaskButton: document.getElementById("saveTaskButton"),
  filterMenu: document.getElementById("filterMenu"),
  filterLabel: document.getElementById("filterLabel"),
  toast: document.getElementById("toast")
};

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : defaultTasks;
  } catch {
    return defaultTasks;
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function escapeHtml(value) {
  const div = document.createElement("div");
  div.textContent = value;
  return div.innerHTML;
}

function categoryColor(category) {
  return { Personal: "#8379ff", College: "#5d90ff", Work: "#52d9a8", Other: "#f3a86a" }[category] || "#8379ff";
}

function formatDate(dateString) {
  if (!dateString) return "No due date";
  const date = new Date(`${dateString}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (date.getTime() === today.getTime()) return "Today";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function getVisibleTasks() {
  let visible = [...tasks];
  if (activeCategory !== "all") visible = visible.filter(task => task.category === activeCategory);
  if (activeFilter === "completed") visible = visible.filter(task => task.completed);
  if (activeFilter === "pending") visible = visible.filter(task => !task.completed);
  if (sortNewest) visible.reverse();
  return visible;
}

function render() {
  const visible = getVisibleTasks();
  elements.taskList.innerHTML = "";

  if (visible.length === 0) {
    elements.taskList.innerHTML = `
      <div class="empty-state">
        <div>
          <svg viewBox="0 0 24 24"><path d="M9 11l2 2 4-5M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/></svg>
          <strong>No tasks here</strong>
          <span>Add a task or change the current filter</span>
        </div>
      </div>`;
  } else {
    visible.forEach(task => {
      const item = document.createElement("article");
      item.className = `task-item${task.completed ? " completed" : ""}`;
      item.dataset.id = task.id;
      item.innerHTML = `
        <button class="check-button" aria-label="${task.completed ? "Mark incomplete" : "Mark complete"}">
          <svg viewBox="0 0 24 24"><path d="M5 12l4 4L19 7"/></svg>
        </button>
        <div class="task-copy">
          <strong>${escapeHtml(task.title)}</strong>
          <div class="task-meta">
            <span class="task-category" style="--category-color:${categoryColor(task.category)}">${escapeHtml(task.category)}</span>
            <span>•</span>
            <span>${formatDate(task.date)}</span>
          </div>
        </div>
        <span class="priority-badge ${task.priority.toLowerCase()}">${escapeHtml(task.priority)}</span>
        <div class="task-actions">
          <button class="task-action edit-action" aria-label="Edit task"><svg viewBox="0 0 24 24"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z"/></svg></button>
          <button class="task-action delete-action" aria-label="Delete task"><svg viewBox="0 0 24 24"><path d="M3 6h18M8 6V3h8v3M19 6l-1 15H6L5 6M10 10v7M14 10v7"/></svg></button>
        </div>`;
      elements.taskList.appendChild(item);
    });
  }
  renderStats();
  renderCategoryCounts();
  renderWeekChart();
}

function renderStats() {
  const total = tasks.length;
  const completed = tasks.filter(task => task.completed).length;
  const pending = total - completed;
  const percent = total ? Math.round(completed / total * 100) : 0;
  elements.totalTasks.textContent = total;
  elements.completedTasks.textContent = completed;
  elements.pendingTasks.textContent = pending;
  elements.completedPercent.textContent = `${percent}%`;
  elements.progressText.textContent = `${percent}%`;
  elements.progressRing.style.background = `conic-gradient(var(--orange) ${percent}%, #34364e ${percent}% )`;
  elements.navAllCount.textContent = total;
  document.getElementById("weekCompleted").textContent = completed;
  document.getElementById("weekPending").textContent = pending;
}

function renderCategoryCounts() {
  ["Personal", "College", "Work", "Other"].forEach(category => {
    const count = tasks.filter(task => task.category === category).length;
    document.querySelector(`[data-category-count="${category}"]`).textContent = count;
  });
}

function renderWeekChart() {
  const chart = document.getElementById("weekChart");
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const today = new Date().getDay();
  const todayIndex = today === 0 ? 6 : today - 1;
  const completed = tasks.filter(task => task.completed).length;
  const pending = tasks.filter(task => !task.completed).length;
  chart.innerHTML = days.map((day, index) => {
    const variation = index === todayIndex ? 1 : 0.45 + (index % 4) * 0.18;
    const completedHeight = Math.max(8, Math.round((completed ? 70 : 20) * variation));
    const pendingHeight = Math.max(8, Math.round((pending ? 48 : 18) * (1.15 - index * 0.05)));
    return `<div class="day-column${index === todayIndex ? " today" : ""}">
      <div class="bars">
        <div class="bar completed" style="height:${completedHeight}px"></div>
        <div class="bar pending" style="height:${pendingHeight}px"></div>
      </div>
      <span class="day-label">${day}</span>
    </div>`;
  }).join("");
}

function openModal(task = null) {
  elements.taskForm.reset();
  document.querySelectorAll(".priority-option").forEach(button => button.classList.toggle("active", button.dataset.priority === "Medium"));
  elements.taskPriority.value = "Medium";
  if (task) {
    elements.modalTitle.textContent = "Edit task";
    elements.saveTaskButton.textContent = "Save changes";
    elements.taskId.value = task.id;
    elements.taskTitle.value = task.title;
    elements.taskCategory.value = task.category;
    elements.taskDate.value = task.date || "";
    elements.taskPriority.value = task.priority;
    document.querySelectorAll(".priority-option").forEach(button => button.classList.toggle("active", button.dataset.priority === task.priority));
  } else {
    elements.modalTitle.textContent = "Add a new task";
    elements.saveTaskButton.textContent = "Create task";
    elements.taskId.value = "";
    elements.taskDate.value = new Date().toISOString().slice(0, 10);
  }
  elements.taskModal.classList.add("open");
  elements.taskModal.setAttribute("aria-hidden", "false");
  setTimeout(() => elements.taskTitle.focus(), 100);
}

function closeModal() {
  elements.taskModal.classList.remove("open");
  elements.taskModal.setAttribute("aria-hidden", "true");
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => elements.toast.classList.remove("show"), 2200);
}

document.getElementById("openTaskModal").addEventListener("click", () => openModal());
document.getElementById("addTaskRow").addEventListener("click", () => openModal());
document.getElementById("closeTaskModal").addEventListener("click", closeModal);
document.getElementById("cancelTaskModal").addEventListener("click", closeModal);
elements.taskModal.addEventListener("click", event => { if (event.target === elements.taskModal) closeModal(); });

elements.taskForm.addEventListener("submit", event => {
  event.preventDefault();
  const id = elements.taskId.value;
  const taskData = {
    title: elements.taskTitle.value.trim(),
    category: elements.taskCategory.value,
    date: elements.taskDate.value,
    priority: elements.taskPriority.value
  };
  if (!taskData.title) return;
  if (id) {
    const task = tasks.find(item => item.id === id);
    Object.assign(task, taskData);
    showToast("Task updated");
  } else {
    tasks.unshift({ id: crypto.randomUUID(), ...taskData, completed: false });
    showToast("Task created");
  }
  saveTasks();
  closeModal();
  render();
});

document.querySelectorAll(".priority-option").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".priority-option").forEach(option => option.classList.remove("active"));
    button.classList.add("active");
    elements.taskPriority.value = button.dataset.priority;
  });
});

elements.taskList.addEventListener("click", event => {
  const item = event.target.closest(".task-item");
  if (!item) return;
  const task = tasks.find(entry => entry.id === item.dataset.id);
  if (event.target.closest(".check-button")) {
    task.completed = !task.completed;
    saveTasks();
    render();
    showToast(task.completed ? "Task completed" : "Task reopened");
  }
  if (event.target.closest(".edit-action")) openModal(task);
  if (event.target.closest(".delete-action")) {
    tasks = tasks.filter(entry => entry.id !== task.id);
    saveTasks();
    render();
    showToast("Task deleted");
  }
});

document.querySelectorAll(".category-item").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".category-item").forEach(item => item.classList.remove("selected"));
    document.querySelector(".nav-item[data-view]").classList.remove("active");
    button.classList.add("selected");
    activeCategory = button.dataset.category;
    document.getElementById("viewTitle").textContent = `${activeCategory} tasks`;
    document.getElementById("taskListTitle").textContent = `${activeCategory} tasks`;
    render();
  });
});

document.querySelector(".nav-item[data-view='all']").addEventListener("click", event => {
  activeCategory = "all";
  document.querySelectorAll(".category-item").forEach(item => item.classList.remove("selected"));
  event.currentTarget.classList.add("active");
  document.getElementById("taskListTitle").textContent = "Today’s tasks";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const email = localStorage.getItem(USER_KEY) || "yash@example.com";
  const firstName = getDisplayName(email).split(" ")[0];
  document.getElementById("viewTitle").innerHTML = `${greeting}, ${escapeHtml(firstName)} <span>👋</span>`;
  render();
});

document.getElementById("filterButton").addEventListener("click", event => {
  event.stopPropagation();
  elements.filterMenu.classList.toggle("open");
});

elements.filterMenu.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  activeFilter = button.dataset.filter;
  elements.filterMenu.querySelectorAll("button").forEach(item => item.classList.remove("selected"));
  button.classList.add("selected");
  elements.filterLabel.textContent = activeFilter === "all" ? "All" : activeFilter === "pending" ? "Pending" : "Completed";
  elements.filterMenu.classList.remove("open");
  render();
});

document.addEventListener("click", () => elements.filterMenu.classList.remove("open"));
document.getElementById("sortButton").addEventListener("click", () => {
  sortNewest = !sortNewest;
  render();
  showToast(sortNewest ? "Newest tasks first" : "Original order");
});

document.getElementById("menuButton").addEventListener("click", () => document.getElementById("sidebar").classList.toggle("open"));

const authScreen = document.getElementById("authScreen");
const appShell = document.getElementById("appShell");
const loginForm = document.getElementById("loginForm");
const loginEmail = document.getElementById("loginEmail");
const loginPassword = document.getElementById("loginPassword");
const authError = document.getElementById("authError");

function getDisplayName(email) {
  const name = email.split("@")[0].replace(/[._-]+/g, " ").trim();
  return name ? name.replace(/\b\w/g, letter => letter.toUpperCase()) : "Yash Sharma";
}

function applyLoggedInUser(email) {
  const displayName = getDisplayName(email);
  document.querySelector(".profile-copy strong").textContent = displayName;
  document.querySelector(".avatar").textContent = displayName.split(" ").map(part => part[0]).join("").slice(0, 2).toUpper();
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  document.getElementById("viewTitle").innerHTML = `${greeting}, ${escapeHtml(displayName.split(" ")[0])} <span>👋</span>`;
}

function showApp() {
  authScreen.classList.add("hidden");
  appShell.hidden = false;
  const email = localStorage.getItem(USER_KEY) || "yash@example.com";
  applyLoggedInUser(email);
  render();
}

function showLogin() {
  authScreen.classList.remove("hidden");
  appShell.hidden = true;
  authError.textContent = "";
  loginPassword.value = "";
  setTimeout(() => loginEmail.focus(), 100);
}

loginForm.addEventListener("submit", event => {
  event.preventDefault();
  const email = loginEmail.value.trim();
  const password = loginPassword.value;
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    authError.textContent = "Please enter a valid email address.";
    loginEmail.focus();
    return;
  }
  if (password.length < 4) {
    authError.textContent = "Password must be at least 4 characters.";
    loginPassword.focus();
    return;
  }
  localStorage.setItem(AUTH_KEY, "true");
  localStorage.setItem(USER_KEY, email);
  showApp();
  showToast("Welcome back");
});

document.getElementById("passwordToggle").addEventListener("click", event => {
  const isPassword = loginPassword.type === "password";
  loginPassword.type = isPassword ? "text" : "password";
  event.currentTarget.textContent = isPassword ? "Hide" : "Show";
  event.currentTarget.setAttribute("aria-label", isPassword ? "Hide password" : "Show password");
});

document.getElementById("logoutButton").addEventListener("click", () => {
  localStorage.removeItem(AUTH_KEY);
  showLogin();
});

document.getElementById("themeButton").addEventListener("click", () => {
  document.body.classList.toggle("light");
  const isLight = document.body.classList.contains("light");
  document.getElementById("themeToggle").classList.toggle("on", !isLight);
  localStorage.setItem(THEME_KEY, isLight ? "light" : "dark");
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") closeModal();
});

const now = new Date();
document.getElementById("todayDate").textContent = now.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" }).toUpperCase();
const hour = now.getHours();
const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
document.getElementById("viewTitle").innerHTML = `${greeting}, Yash <span>👋</span>`;

if (localStorage.getItem(THEME_KEY) === "light") {
  document.body.classList.add("light");
  document.getElementById("themeToggle").classList.remove("on");
}

if (localStorage.getItem(AUTH_KEY) === "true") {
  showApp();
} else {
  showLogin();
}
