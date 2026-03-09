const STORAGE_KEY = 'weight-entries-v1';

const entryForm = document.getElementById('entry-form');
const dateInput = document.getElementById('date');
const weightInput = document.getElementById('weight');
const entriesBody = document.getElementById('entries');
const summary = document.getElementById('summary');
const resetButton = document.getElementById('reset');

dateInput.value = new Date().toISOString().slice(0, 10);

let entries = readEntries();
render();

entryForm.addEventListener('submit', (event) => {
  event.preventDefault();

  const date = dateInput.value;
  const weight = Number(weightInput.value);

  if (!date || Number.isNaN(weight)) {
    return;
  }

  entries = entries.filter((entry) => entry.date !== date);
  entries.push({ date, weight });
  entries.sort((a, b) => a.date.localeCompare(b.date));

  saveEntries(entries);
  render();

  weightInput.value = '';
  weightInput.focus();
});

resetButton.addEventListener('click', () => {
  if (!window.confirm('全ての記録を削除しますか？')) {
    return;
  }

  entries = [];
  saveEntries(entries);
  render();
});

function render() {
  renderSummary();
  renderEntries();
}

function renderSummary() {
  summary.innerHTML = '';

  if (entries.length === 0) {
    summary.innerHTML = '<li class="summary-item">データがありません。</li>';
    return;
  }

  const latest = entries.at(-1);
  const first = entries[0];
  const delta = latest.weight - first.weight;
  const avg7 = movingAverage(7).at(-1);

  const items = [
    `最新: ${latest.weight.toFixed(1)} kg (${latest.date})`,
    `開始比: ${formatDelta(delta)} kg`,
    `7日平均: ${avg7.toFixed(1)} kg`,
    `記録数: ${entries.length} 件`,
  ];

  summary.innerHTML = items.map((item) => `<li class="summary-item">${item}</li>`).join('');
}

function renderEntries() {
  entriesBody.innerHTML = '';
  const avgs = movingAverage(7);

  [...entries].reverse().forEach((entry, reverseIndex) => {
    const actualIndex = entries.length - 1 - reverseIndex;
    const row = document.createElement('tr');

    row.innerHTML = `
      <td>${entry.date}</td>
      <td>${entry.weight.toFixed(1)}</td>
      <td>${avgs[actualIndex].toFixed(1)}</td>
      <td><button class="inline-button" data-date="${entry.date}" type="button">削除</button></td>
    `;

    entriesBody.appendChild(row);
  });

  entriesBody.querySelectorAll('.inline-button').forEach((button) => {
    button.addEventListener('click', () => {
      const date = button.dataset.date;
      entries = entries.filter((entry) => entry.date !== date);
      saveEntries(entries);
      render();
    });
  });
}

function movingAverage(period) {
  return entries.map((_, index) => {
    const start = Math.max(0, index - period + 1);
    const segment = entries.slice(start, index + 1);
    const total = segment.reduce((sum, item) => sum + item.weight, 0);
    return total / segment.length;
  });
}

function readEntries() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .filter((item) => item && typeof item.date === 'string' && typeof item.weight === 'number')
      .sort((a, b) => a.date.localeCompare(b.date));
  } catch {
    return [];
  }
}

function saveEntries(nextEntries) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(nextEntries));
}

function formatDelta(value) {
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(1)}`;
}
