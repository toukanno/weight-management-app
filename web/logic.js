// 体重記録の純粋なロジック。DOM や localStorage に依存しないので、
// ブラウザ（<script>）と Node.js のテストの両方から使える。
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.WeightLogic = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MIN_WEIGHT = 20;
  const MAX_WEIGHT = 300;
  const DAY_MS = 24 * 60 * 60 * 1000;

  // 端末のタイムゾーンでの今日の日付（YYYY-MM-DD）。
  // toISOString() は UTC なので、日本では午前9時まで前日になってしまう。
  function todayLocal(now = new Date()) {
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // YYYY-MM-DD を日数（UTC 基準の通し番号）に変換する。不正な日付は NaN。
  function dayNumber(date) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
    if (!match) return NaN;
    const [year, month, day] = match.slice(1).map(Number);
    const time = Date.UTC(year, month - 1, day);
    const parsed = new Date(time);
    if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) {
      return NaN;
    }
    return time / DAY_MS;
  }

  function isValidDate(date) {
    return typeof date === 'string' && !Number.isNaN(dayNumber(date));
  }

  function isValidWeight(weight) {
    return typeof weight === 'number' && Number.isFinite(weight) && weight >= MIN_WEIGHT && weight <= MAX_WEIGHT;
  }

  function sortEntries(entries) {
    return [...entries].sort((a, b) => a.date.localeCompare(b.date));
  }

  // 保存データを検証して、日付順の配列にして返す。壊れた項目は捨てる。
  // 同じ日付が複数あれば後のものを採用する。
  function normalizeEntries(value) {
    if (!Array.isArray(value)) return [];
    const byDate = new Map();
    for (const item of value) {
      if (item && isValidDate(item.date) && isValidWeight(item.weight)) {
        byDate.set(item.date, { date: item.date, weight: item.weight });
      }
    }
    return sortEntries([...byDate.values()]);
  }

  function parseEntries(raw) {
    if (!raw) return [];
    try {
      return normalizeEntries(JSON.parse(raw));
    } catch {
      return [];
    }
  }

  // 記録を追加する。同じ日付は上書き。入力が不正なら null を返す。
  function upsertEntry(entries, date, weight) {
    if (!isValidDate(date) || !isValidWeight(weight)) return null;
    const rest = entries.filter((entry) => entry.date !== date);
    return sortEntries([...rest, { date, weight }]);
  }

  function removeEntry(entries, date) {
    return entries.filter((entry) => entry.date !== date);
  }

  // 各記録について、その日を含む直近 days 日間（暦日）の平均を返す。
  // 記録が飛び飛びでも、古い記録が平均に混ざらない。
  function movingAverage(entries, days = 7) {
    const numbers = entries.map((entry) => dayNumber(entry.date));
    let start = 0;
    let total = 0;
    return entries.map((entry, index) => {
      total += entry.weight;
      while (numbers[index] - numbers[start] >= days) {
        total -= entries[start].weight;
        start += 1;
      }
      return total / (index - start + 1);
    });
  }

  function formatDelta(value) {
    const rounded = Number(value.toFixed(1));
    const sign = rounded > 0 ? '+' : '';
    return `${sign}${rounded.toFixed(1)}`;
  }

  function summarize(entries, days = 7) {
    if (entries.length === 0) return null;
    const latest = entries[entries.length - 1];
    const first = entries[0];
    const averages = movingAverage(entries, days);
    return {
      latest,
      first,
      delta: latest.weight - first.weight,
      average: averages[averages.length - 1],
      count: entries.length,
    };
  }

  return {
    MIN_WEIGHT,
    MAX_WEIGHT,
    todayLocal,
    isValidDate,
    isValidWeight,
    normalizeEntries,
    parseEntries,
    upsertEntry,
    removeEntry,
    movingAverage,
    formatDelta,
    summarize,
  };
});
