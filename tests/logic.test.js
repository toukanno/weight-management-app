const test = require('node:test');
const assert = require('node:assert/strict');
const logic = require('../web/logic.js');

const entry = (date, weight) => ({ date, weight });

test('todayLocal は端末のタイムゾーンの日付を返す', () => {
  // 月・日が1桁でもゼロ埋めする
  assert.equal(logic.todayLocal(new Date(2026, 0, 5, 8, 30)), '2026-01-05');
  // 日付が変わる直前・直後（ローカル時刻）
  assert.equal(logic.todayLocal(new Date(2026, 11, 31, 23, 59)), '2026-12-31');
  assert.equal(logic.todayLocal(new Date(2027, 0, 1, 0, 0)), '2027-01-01');
});

test('日付と体重の検証', () => {
  assert.equal(logic.isValidDate('2026-02-28'), true);
  assert.equal(logic.isValidDate('2026-02-30'), false);
  assert.equal(logic.isValidDate('2026-2-3'), false);
  assert.equal(logic.isValidDate(''), false);
  assert.equal(logic.isValidDate(20260228), false);

  assert.equal(logic.isValidWeight(20), true);
  assert.equal(logic.isValidWeight(300), true);
  assert.equal(logic.isValidWeight(19.9), false);
  assert.equal(logic.isValidWeight(300.1), false);
  assert.equal(logic.isValidWeight(NaN), false);
  assert.equal(logic.isValidWeight(Infinity), false);
  assert.equal(logic.isValidWeight('60'), false);
});

test('upsertEntry は日付順に追加し、同じ日付は上書きする', () => {
  let entries = [];
  entries = logic.upsertEntry(entries, '2026-03-02', 61);
  entries = logic.upsertEntry(entries, '2026-03-01', 62);
  assert.deepEqual(entries, [entry('2026-03-01', 62), entry('2026-03-02', 61)]);

  const updated = logic.upsertEntry(entries, '2026-03-01', 60.5);
  assert.deepEqual(updated, [entry('2026-03-01', 60.5), entry('2026-03-02', 61)]);
  // 元の配列は変更しない
  assert.equal(entries[0].weight, 62);
});

test('upsertEntry は不正な入力を受け付けない', () => {
  const entries = [entry('2026-03-01', 62)];
  assert.equal(logic.upsertEntry(entries, '', 60), null);
  assert.equal(logic.upsertEntry(entries, '2026-13-01', 60), null);
  assert.equal(logic.upsertEntry(entries, '2026-03-02', 0), null);
  assert.equal(logic.upsertEntry(entries, '2026-03-02', NaN), null);
});

test('removeEntry は指定した日付だけ削除する', () => {
  const entries = [entry('2026-03-01', 62), entry('2026-03-02', 61)];
  assert.deepEqual(logic.removeEntry(entries, '2026-03-01'), [entry('2026-03-02', 61)]);
  assert.deepEqual(logic.removeEntry(entries, '2026-03-09'), entries);
});

test('parseEntries は壊れた保存データを捨てて整列する', () => {
  assert.deepEqual(logic.parseEntries(null), []);
  assert.deepEqual(logic.parseEntries(''), []);
  assert.deepEqual(logic.parseEntries('{壊れたJSON'), []);
  assert.deepEqual(logic.parseEntries('{"date":"2026-03-01"}'), []);

  const raw = JSON.stringify([
    entry('2026-03-02', 61),
    null,
    entry('<img src=x onerror=alert(1)>', 60),
    entry('2026-03-01', '62'),
    entry('2026-03-03', 9999),
    entry('2026-03-01', 62),
    entry('2026-03-02', 60),
  ]);
  assert.deepEqual(logic.parseEntries(raw), [entry('2026-03-01', 62), entry('2026-03-02', 60)]);
});

test('movingAverage は記録数ではなく暦の7日間で平均する', () => {
  const entries = [
    entry('2026-03-01', 70),
    entry('2026-03-02', 68),
    entry('2026-03-07', 66),
    entry('2026-03-08', 64),
    entry('2026-04-01', 60),
  ];
  const averages = logic.movingAverage(entries, 7);

  assert.equal(averages[0], 70);
  assert.equal(averages[1], 69);
  // 3/1〜3/7 の7日間
  assert.equal(averages[2], (70 + 68 + 66) / 3);
  // 3/2〜3/8。3/1 は8日前なので含めない
  assert.equal(averages[3], (68 + 66 + 64) / 3);
  // 3週間以上空いたあとは、その日の記録だけ
  assert.equal(averages[4], 60);
});

test('movingAverage は月またぎ・年またぎ・空配列を扱える', () => {
  assert.deepEqual(logic.movingAverage([], 7), []);

  const entries = [entry('2026-12-28', 60), entry('2027-01-03', 62), entry('2027-01-04', 64)];
  const averages = logic.movingAverage(entries, 7);
  assert.equal(averages[1], 61);
  assert.equal(averages[2], 63);
});

test('formatDelta は符号を付け、-0.0 を表示しない', () => {
  assert.equal(logic.formatDelta(1.25), '+1.3');
  assert.equal(logic.formatDelta(-2), '-2.0');
  assert.equal(logic.formatDelta(0), '0.0');
  assert.equal(logic.formatDelta(-0.04), '0.0');
  assert.equal(logic.formatDelta(0.04), '0.0');
});

test('summarize は最新・開始比・7日平均・件数をまとめる', () => {
  assert.equal(logic.summarize([]), null);

  const entries = [entry('2026-03-01', 70), entry('2026-03-20', 66), entry('2026-03-21', 65)];
  const result = logic.summarize(entries);
  assert.deepEqual(result.latest, entry('2026-03-21', 65));
  assert.deepEqual(result.first, entry('2026-03-01', 70));
  assert.equal(result.delta, -5);
  assert.equal(result.average, 65.5);
  assert.equal(result.count, 3);
});
