const indexBtn = document.getElementById('index-btn');
const resetBtn = document.getElementById('reset-btn');

const SETTINGS = [
  '--color-study', '--color-work', '--color-sport', '--color-creativity',
  '--color-freetime', '--color-meal', '--color-health', '--color-rest',
  '--primary-text-color', '--secondary-text-color', '--tertiary-text-color',
  '--buttons-text-color', '--block-text-color', '--hours-text-color',
  '--delete-button-text-color', '--day-button-text-color', '--cancel-button-text-color'
];

const STORAGE_KEY = 'customVariables';

function toHex(color) {
  color = (color || '').trim();
  if (/^#[0-9a-f]{6}$/i.test(color)) return color;
  const m = color.match(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/);
  if (m) return '#' + [m[1], m[2], m[3]]
    .map(n => (+n).toString(16).padStart(2, '0')).join('');
  return '#000000';
}

function getComputedVar(name) {
  return getComputedStyle(document.documentElement)
    .getPropertyValue(name).trim();
}

function loadStore() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); }
  catch { return {}; }
}

function saveStore(store) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function init() {
  const saved = loadStore();

  for (const [name, value] of Object.entries(saved)) {
    document.documentElement.style.setProperty(name, value);
  }

  SETTINGS.forEach(name => {
    const input = document.getElementById(name);
    if (!input) return;

    const current = saved[name] || getComputedVar(name);
    input.value = current ? toHex(current) : '#000000';

    input.addEventListener('input', () => {
      const value = input.value;
      document.documentElement.style.setProperty(name, value);

      const store = loadStore();
      store[name] = value;
      saveStore(store);
    });
  });
}

indexBtn.addEventListener('click', () => location.href = 'index.html');

resetBtn.addEventListener('click', () => {
  localStorage.removeItem(STORAGE_KEY);
  SETTINGS.forEach(name => document.documentElement.style.removeProperty(name));
  location.reload();
});

init();