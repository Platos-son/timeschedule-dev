let activities = [];
let editingIndex = null;
let justDuplicated = false;
let GRID_START_HOUR = 7;
let lastKnownDay = new Date().getDay();

// ---------- DOM CACHE ----------
const overlay = document.getElementById('form-overlay');
const grid = document.getElementById('grid');
const timeColumn = document.querySelector('.time-column');
const gridStartSelect = document.getElementById('grid-start-select');
const addBtn = document.getElementById('add-btn');
const modeBtn = document.getElementById('mode-btn');
const cancelBtn = document.getElementById('cancel-btn');
const saveBtn = document.getElementById('save-btn');
const deleteBtn = document.getElementById('delete-btn');
const duplicateBtn = document.getElementById('duplicate-btn');
const themeBtn = document.getElementById('theme-btn');
const themeOverlay = document.getElementById('theme-overlay');
const themeCardsContainer = document.getElementById('theme-cards');
const themeCloseBtn = document.getElementById('theme-close-btn');
const settingsBtn = document.getElementById('settings-btn');

// Form inputs
const inputName = document.getElementById('input-name');
const inputDay = document.getElementById('input-day');
const inputStart = document.getElementById('input-start');
const inputEnd = document.getElementById('input-end');
const inputCategory = document.getElementById('input-category');

// ---------- CONSTANTS ----------
const DAYS_MAP = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

const THEMES = [
  {
    id: 'default',
    name: 'Ufficio',
    colors: {
      bg: '#f5f5f7',
      card: '#ffffff',
      accent: '#1d1d1f',
      bar1: '#4a7c9e',
      bar2: '#5a6b7d',
      bar3: '#3d7a5a'
  }},{
    id: 'pastel',
    name: 'Pastello',
    colors: {
      bg: '#f4f6f9',
      card: '#ffffff',
      accent: '#2b3a4a',
      bar1: 'rgb(164, 234, 230)',
      bar2: 'rgb(180, 202, 238)',
      bar3: 'rgb(77, 129, 179)'
    }
  }
];

// ---------- PERSISTENCE ----------
function loadFromStorage() {
  const saved = localStorage.getItem('activities');
  if (saved !== null) {
    try {
      activities = JSON.parse(saved);
    } catch (e) {
      console.error("Error loading activities:", e);
      activities = [];
    }
  }

  const savedStart = localStorage.getItem('gridStartHour');
  if (savedStart !== null) {
    GRID_START_HOUR = parseInt(savedStart, 10);
    gridStartSelect.value = GRID_START_HOUR;
  }
}

function saveToStorage() {
  localStorage.setItem('activities', JSON.stringify(activities));
  localStorage.setItem('gridStartHour', GRID_START_HOUR);
}

// ---------- HELPERS ----------
function convertTimeString(timeString) {
  if (!timeString) return 0;
  const parts = timeString.split(':');
  const hours = parseInt(parts[0], 10);
  const minutes = parseInt(parts[1], 10);
  return hours + minutes / 60;
}

function computeBlockPosition(startString, endString, gridStartHour, hourHeight) {
  const start = convertTimeString(startString);
  const end = convertTimeString(endString);
  const top = (start - gridStartHour) * hourHeight;
  const height = (end - start) * hourHeight;
  return { top, height };
}

function getHourHeight() {
  return parseFloat(
    getComputedStyle(document.documentElement).getPropertyValue('--hour-height')
  ) || 60;
}

// ---------- RENDERING ----------
function renderTimeColumn() {
  const header = timeColumn.querySelector('.time-header');
  timeColumn.innerHTML = '';
  if (header) timeColumn.appendChild(header);

  for (let hour = GRID_START_HOUR; hour <= 23; hour++) {
    const span = document.createElement('span');
    span.textContent = String(hour).padStart(2, '0') + ':00';
    timeColumn.appendChild(span);
  }
}

function renderActivities() {
  const hourHeight = getHourHeight();
  
  document.querySelectorAll('.day-body').forEach(body => {
    body.querySelectorAll('.block').forEach(block => block.remove());
  });

  activities.forEach((activity, index) => {
    const column = document.querySelector(`.day-column[data-day="${activity.day}"]`);
    if (!column) return;
    const body = column.querySelector('.day-body');
    if (!body) return;

    const block = document.createElement('div');
    block.className = 'block cat-' + activity.category;
    block.dataset.start = activity.start;
    block.dataset.end = activity.end;
    block.dataset.index = index;

    const duration = Math.round(
      (convertTimeString(activity.end) - convertTimeString(activity.start)) * 60
    );

    block.innerHTML = `${activity.name}<br>${duration}min`;

    const timer = document.createElement('span');
    timer.className = 'timer';
    block.appendChild(timer);

    body.appendChild(block);

    const pos = computeBlockPosition(activity.start, activity.end, GRID_START_HOUR, hourHeight);
    block.style.top = pos.top + 'px';
    block.style.height = pos.height + 'px';
  });
}

function renderCurrentTimeLine() {
  document.querySelectorAll('.current-time-line').forEach(el => el.remove());

  const now = new Date();
  const currentHour = now.getHours() + now.getMinutes() / 60;
  if (currentHour < GRID_START_HOUR || currentHour > 24) return;

  const hourHeight = getHourHeight();
  const top = (currentHour - GRID_START_HOUR) * hourHeight;
  const todayString = DAYS_MAP[now.getDay()];
  const todayColumn = document.querySelector(`.day-column[data-day="${todayString}"]`);
  if (!todayColumn) return;

  const body = todayColumn.querySelector('.day-body');
  if (!body) return;

  const line = document.createElement('div');
  line.className = 'current-time-line';
  line.style.top = top + 'px';
  body.appendChild(line);
}

function updateTimers() {
  const now = new Date();
  const currentHour = now.getHours() + now.getMinutes() / 60;
  const todayString = DAYS_MAP[now.getDay()];

  document.querySelectorAll('.block').forEach(block => {
    const timerElement = block.querySelector('.timer');
    if (!timerElement) return;

    const parentColumn = block.closest('.day-column');
    if (!parentColumn) return;

    if (parentColumn.dataset.day !== todayString) {
      timerElement.textContent = "";
      return;
    }

    const startNumber = convertTimeString(block.dataset.start);
    const endNumber = convertTimeString(block.dataset.end);

    if (currentHour < startNumber) {
      timerElement.textContent = "non cominciato";
    } else if (currentHour >= startNumber && currentHour < endNumber) {
      const totalMinutesLeft = Math.round((endNumber - currentHour) * 60);
      const hoursLeft = Math.floor(totalMinutesLeft / 60);
      const minutesLeft = totalMinutesLeft % 60;
      
      if (hoursLeft === 0) { timerElement.textContent = `cominciato: ${minutesLeft}min rimanenti`;} 
      else { timerElement.textContent = `cominciato: ${hoursLeft}h ${minutesLeft}min rimanenti`;}
    } else { timerElement.textContent = "terminato"; }});
}

// ---------- FORM ----------
function openForm(index = null) {
  overlay.hidden = false;
  editingIndex = index;

  if (index === null) {
    // Add new
    deleteBtn.hidden = true;
    duplicateBtn.hidden = true;
    inputName.value = '';
    inputStart.value = '';
    inputEnd.value = '';
    inputDay.selectedIndex = 0;
    inputCategory.selectedIndex = 0;
  } else {
    const activity = activities[index];
    inputName.value = activity.name;
    inputDay.value = activity.day;
    inputStart.value = activity.start;
    inputEnd.value = activity.end;
    inputCategory.value = activity.category;

    deleteBtn.hidden = false;
    duplicateBtn.hidden = justDuplicated;
    if (justDuplicated) justDuplicated = false;
  }
}

function closeForm() {
  overlay.hidden = true;
  editingIndex = null;
  justDuplicated = false;
}

function saveActivity() {
  const name = inputName.value.trim();
  const day = inputDay.value;
  const start = inputStart.value;
  const end = inputEnd.value;
  const category = inputCategory.value;

  if (name === '') {
    alert("Inserisci un nome per l'attività.");
    return;
  }
  if (start === '' || end === '') {
    alert("Inserisci un orario di inizio e di fine.");
    return;
  }
  if (convertTimeString(end) <= convertTimeString(start)) {
    alert("L'orario di fine deve essere successivo a quello di inizio.");
    return;
  }

  const newActivity = { name, day, start, end, category };

  if (editingIndex === null) {
    activities.push(newActivity);
  } else {
    activities[editingIndex] = newActivity;
  }

  saveToStorage();
  renderActivities();
  updateTimers();
  closeForm();
}

function deleteActivity() {
  if (editingIndex === null) return;
  if (!confirm("Sei sicuro di voler eliminare questa attività?")) return;

  activities.splice(editingIndex, 1);
  saveToStorage();
  renderActivities();
  updateTimers();
  closeForm();
}

function duplicateActivity() {
  if (editingIndex === null) return;

  const original = activities[editingIndex];
  const copy = { ...original };
  activities.push(copy);
  saveToStorage();
  renderActivities();
  updateTimers();

  justDuplicated = true;
  openForm(activities.length - 1);
}

// ---------- DAY VIEW ----------
function setActiveDay(day) {
  document.querySelectorAll('.day-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.day === day);
  });

  document.querySelectorAll('.day-column').forEach(col => {
    col.classList.toggle('active', col.dataset.day === day);
  });
}

function markToday() {
  const todayString = DAYS_MAP[new Date().getDay()];
  document.querySelectorAll('.day-column').forEach(col => {
    col.classList.toggle('is-today', col.dataset.day === todayString);
  });
}

// ---------- MODE (Single Day / Week) ----------
function toggleMode() {
  const isSingle = grid.classList.toggle('single-day-view');
  modeBtn.textContent = isSingle ? "Settimana" : "Giornata";
}

// ---------- Themes ----------
function applyTheme(themeId) {
  document.documentElement.setAttribute('data-theme', themeId);
  localStorage.setItem('theme', themeId);
  updateActiveThemeCard(themeId);
}

function loadTheme() {
  const savedTheme = localStorage.getItem('theme') || 'default';
  applyTheme(savedTheme);
}

function renderThemeCards() {
  themeCardsContainer.innerHTML = '';
  const currentTheme = localStorage.getItem('theme') || 'default';

  THEMES.forEach(theme => {
    const card = document.createElement('div');
    card.className = 'theme-card' + (theme.id === currentTheme ? ' active' : '');
    card.dataset.themeId = theme.id;

    card.innerHTML = `
      <div class="theme-preview" style="background:${theme.colors.bg}">
        <div class="preview-bar primary" style="background:${theme.colors.bar1}"></div>
        <div class="preview-bar" style="background:${theme.colors.bar2}"></div>
        <div class="preview-bar" style="background:${theme.colors.bar3}"></div>
      </div>
      <div class="theme-name" style="background:${theme.colors.card}; color:${theme.colors.accent}">
        ${theme.name}
      </div>
    `;

    card.addEventListener('click', () => {
      applyTheme(theme.id);
      renderThemeCards();
    });

    themeCardsContainer.appendChild(card);
  });
}

function updateActiveThemeCard(themeId) {
  document.querySelectorAll('.theme-card').forEach(card => {
    card.classList.toggle('active', card.dataset.themeId === themeId);
  });
}

// ---------- EVENT LISTENERS ----------
addBtn.addEventListener('click', () => openForm(null));
cancelBtn.addEventListener('click', closeForm);
saveBtn.addEventListener('click', saveActivity);
deleteBtn.addEventListener('click', deleteActivity);
duplicateBtn.addEventListener('click', duplicateActivity);

overlay.addEventListener('click', (e) => {
  if (e.target === overlay) closeForm();
});

grid.addEventListener('click', (e) => {
  const block = e.target.closest('.block');
  if (block) {
    const index = parseInt(block.dataset.index, 10);
    if (!isNaN(index)) openForm(index);
  }
});

modeBtn.addEventListener('click', toggleMode);

gridStartSelect.addEventListener('change', (e) => {
  GRID_START_HOUR = parseInt(e.target.value, 10);
  saveToStorage();
  renderTimeColumn();
  renderActivities();
  updateTimers();
  renderCurrentTimeLine();
});

document.querySelectorAll('.day-btn').forEach(btn => {
  btn.addEventListener('click', () => setActiveDay(btn.dataset.day));
});

themeBtn.addEventListener('click', () => {
  themeOverlay.hidden = false;
  renderThemeCards();
});

settingsBtn.addEventListener('click', () => location.href = 'settings.html');

themeCloseBtn.addEventListener('click', () => {
  themeOverlay.hidden = true;
});

themeOverlay.addEventListener('click', (e) => {
  if (e.target === themeOverlay) themeOverlay.hidden = true;
});

// ---------- INIT ----------
function init() {
  loadFromStorage();
  loadTheme();
  renderThemeCards();

  setActiveDay(DAYS_MAP[new Date().getDay()]);
  markToday();

  renderTimeColumn();
  renderActivities();
  updateTimers();
  renderCurrentTimeLine();

  setInterval(() => {
    const currentDay = new Date().getDay();
    if (currentDay !== lastKnownDay) {
      lastKnownDay = currentDay;
      setActiveDay(DAYS_MAP[currentDay]);
      markToday();
    }
    renderCurrentTimeLine();
    updateTimers();
  }, 60000);

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js')
        .then(reg => console.log('Service Worker registered:', reg))
        .catch(err => console.log('SW registration failed:', err));
    });
  }
}

init();