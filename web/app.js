const STORAGE_KEY = 'weight-entries-v1';

const { todayLocal, parseEntries, upsertEntry, removeEntry, movingAverage, formatDelta, summarize } = window.WeightLogic;

const entryForm = document.getElementById('entry-form');
const dateInput = document.getElementById('date');
const weightInput = document.getElementById('weight');
const entriesBody = document.getElementById('entries');
const summary = document.getElementById('summary');
const resetButton = document.getElementById('reset');

dateInput.value = todayLocal();

let entries = readEntries();
render();

entryForm.addEventListener('submit', (event) => {
  event.preventDefault();

  if (weightInput.value.trim() === '') {
    return;
  }

  const nextEntries = upsertEntry(entries, dateInput.value, Number(weightInput.value));
  if (!nextEntries) {
    return;
  }

  commit(nextEntries);

  weightInput.value = '';
  weightInput.focus();
});

resetButton.addEventListener('click', () => {
  if (!window.confirm('全ての記録を削除しますか？')) {
    return;
  }

  commit([]);
});

// 削除ボタンは行ごとに作り直されるので、親でまとめて受ける
entriesBody.addEventListener('click', (event) => {
  const button = event.target.closest('.inline-button');
  if (!button) {
    return;
  }

  commit(removeEntry(entries, button.dataset.date));
});

function commit(nextEntries) {
  entries = nextEntries;
  saveEntries(entries);
  render();
}

function render() {
  renderSummary();
  renderEntries();
}

function renderSummary() {
  const result = summarize(entries);

  const items = result
    ? [
        `最新: ${result.latest.weight.toFixed(1)} kg (${result.latest.date})`,
        `開始比: ${formatDelta(result.delta)} kg`,
        `7日平均: ${result.average.toFixed(1)} kg`,
        `記録数: ${result.count} 件`,
      ]
    : ['データがありません。'];

  summary.replaceChildren(
    ...items.map((text) => {
      const item = document.createElement('li');
      item.className = 'summary-item';
      item.textContent = text;
      return item;
    }),
  );
}

function renderEntries() {
  const avgs = movingAverage(entries, 7);

  const rows = entries.map((entry, index) => {
    const row = document.createElement('tr');

    for (const text of [entry.date, entry.weight.toFixed(1), avgs[index].toFixed(1)]) {
      const cell = document.createElement('td');
      cell.textContent = text;
      row.appendChild(cell);
    }

    const button = document.createElement('button');
    button.className = 'inline-button';
    button.type = 'button';
    button.dataset.date = entry.date;
    button.textContent = '削除';

    const actionCell = document.createElement('td');
    actionCell.appendChild(button);
    row.appendChild(actionCell);

    return row;
  });

  // 新しい記録を上に表示する
  entriesBody.replaceChildren(...rows.reverse());
}

function readEntries() {
  try {
    return parseEntries(localStorage.getItem(STORAGE_KEY));
  } catch {
    return [];
  }
}

function saveEntries(nextEntries) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextEntries));
  } catch (error) {
    // 保存容量の上限やプライベートモードで失敗しても、画面の操作は続けられるようにする
    console.error('記録を保存できませんでした', error);
  }
}
