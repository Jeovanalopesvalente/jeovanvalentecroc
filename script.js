const taskListEl = document.getElementById('task-list');
const form = document.getElementById('task-form');
const input = document.getElementById('new-task');
const counterEl= document.getElementById('task-counter');
const clearBtn = document.getElementById('clear-completed');
const filterButtons = document.querySelectorAll('.filter-btn');
const emptyMessage = document.getElementById('empty-message');

let tasks = [];
let currentFilter = 'all';
const STORAGE_KEY = 'todo_tasks_v1';


window.addEventListener('load', init);
function init() {
  loadTasks();
  bindEvents();
  renderTasks();
}


function bindEvents() {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    addTask(text);
    input.value = '';
    input.focus();
  });

  clearBtn.addEventListener('click', () => {
    clearCompleted();
  });

  filterButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelector('.filter-btn.active').classList.remove('active');
      btn.classList.add('active');
      currentFilter = btn.dataset.filter;
      renderTasks();
    });
  });
}


function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}
function loadTasks() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) tasks = parsed;
  } catch (err) {
    console.error('Erro ao ler localStorage:', err);
  }
}


function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function addTask(text) {
  const task = { id: generateId(), text, completed: false };
  tasks.unshift(task);
  saveTasks();
  renderTasks({ highlightId: task.id });
}

function toggleTask(id) {
  const t = tasks.find(x => x.id === id);
  if (!t) return;
  t.completed = !t.completed;
  saveTasks();
  renderTasks();
}

function editTask(id) {
  const idx = tasks.findIndex(t => t.id === id);
  if (idx === -1) return;
  const li = document.querySelector(`li[data-id="${id}"]`);
  const span = li?.querySelector('.task-text');
  if (!span) return;

  const inputEdit = document.createElement('input');
  inputEdit.type = 'text';
  inputEdit.value = tasks[idx].text;
  inputEdit.className = 'inline-edit';
  inputEdit.style.padding = '8px';
  inputEdit.style.borderRadius = '6px';
  inputEdit.style.border = '1px solid #5d5e54ff';
  inputEdit.style.width = '100%';
  span.replaceWith(inputEdit);
  inputEdit.focus();
  inputEdit.select();

  function finalize() {
    const v = inputEdit.value.trim();
    if (v) {
      tasks[idx].text = v;
      saveTasks();
    }
    renderTasks();
  }

  inputEdit.addEventListener('blur', finalize);
  inputEdit.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      inputEdit.blur();
    } else if (e.key === 'Escape') {
      renderTasks();
    }
  });
}

function deleteTask(id) {

  const li = document.querySelector(`li[data-id="${id}"]`);
  if (!li) {
    tasks = tasks.filter(t => t.id !== id);
    saveTasks();
    renderTasks();
    return;
  }
  li.classList.add('removing');
  li.addEventListener('animationend', () => {
    tasks = tasks.filter(t => t.id !== id);
    saveTasks();
    renderTasks();
  }, { once: true });
}

function clearCompleted() {
  if (!tasks.some(t => t.completed)) return;

  const completedIds = tasks.filter(t => t.completed).map(t => t.id);
  completedIds.forEach(id => {
    const li = document.querySelector(`li[data-id="${id}"]`);
    if (li) li.classList.add('removing');
  });

  setTimeout(() => {
    tasks = tasks.filter(t => !t.completed);
    saveTasks();
    renderTasks();
  }, 220);
}


function renderTasks(options = {}) {

  taskListEl.innerHTML = '';
  const filtered = tasks.filter(t => {
    if (currentFilter === 'pending') return !t.completed;
    if (currentFilter === 'completed') return t.completed;
    return true;
  });

  if (filtered.length === 0) {
    emptyMessage.hidden = false;
  } else {
    emptyMessage.hidden = true;
  }

  filtered.forEach(task => {
    const li = document.createElement('li');
    li.className = 'task-item';
    li.dataset.id = task.id;
    if (task.completed) li.classList.add('completed');

    const left = document.createElement('div');
    left.className = 'task-left';

    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.className = 'task-checkbox';
    cb.checked = task.completed;
    cb.setAttribute('aria-label', `Marcar tarefa ${task.text}`);
    cb.addEventListener('change', () => toggleTask(task.id));

    const span = document.createElement('span');
    span.className = 'task-text';
    span.textContent = task.text;
    span.title = task.text;

    left.appendChild(cb);
    left.appendChild(span);

    const actions = document.createElement('div');
    actions.className = 'task-actions';

    const editBtn = document.createElement('button');
    editBtn.className = 'icon-btn edit';
    editBtn.textContent = 'Editar';
    editBtn.addEventListener('click', () => editTask(task.id));

    const delBtn = document.createElement('button');
    delBtn.className = 'icon-btn delete';
    delBtn.textContent = 'Excluir';
    delBtn.addEventListener('click', () => deleteTask(task.id));

    actions.appendChild(editBtn);
    actions.appendChild(delBtn);

    li.appendChild(left);
    li.appendChild(actions);

    if (options.highlightId && options.highlightId === task.id) {
      li.classList.add('adding');
      setTimeout(() => li.classList.remove('adding'), 260);
    }

    taskListEl.appendChild(li);
  });

 updateCounter();
}

function updateCounter() {
      const pending = tasks.filter(t => !t.completed).length;
    counterEl.textContent = `${pending} < Não concluida`;
}