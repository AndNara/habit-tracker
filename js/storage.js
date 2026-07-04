const ENTRIES_KEY = 'habit-tracker:entries';
const REVIEWS_KEY = 'habit-tracker:reviews';
const SCHEMA_VERSION = 1;

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch (e) {
    console.error(`Failed to read ${key} from storage`, e);
    return fallback;
  }
}

function writeJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

// ---------- Daily entries: { [date]: DailyEntry } ----------

export function getAllEntries() {
  return readJSON(ENTRIES_KEY, {});
}

export function getEntry(date) {
  return getAllEntries()[date] || null;
}

export function setEntryField(date, field, value) {
  const entries = getAllEntries();
  const existing = entries[date] || { date };
  entries[date] = { ...existing, [field]: value };
  writeJSON(ENTRIES_KEY, entries);
  return entries[date];
}

export function setNote(date, note) {
  return setEntryField(date, 'note', note);
}

// ---------- Weekly reviews: { [weekStart]: WeeklyReview } ----------

export function getAllReviews() {
  return readJSON(REVIEWS_KEY, {});
}

export function getReview(weekStart) {
  return getAllReviews()[weekStart] || null;
}

export function setReview(weekStart, fields) {
  const reviews = getAllReviews();
  const existing = reviews[weekStart] || { weekStart, whatSlipped: '', whatWentWell: '', intention: '' };
  reviews[weekStart] = { ...existing, ...fields };
  writeJSON(REVIEWS_KEY, reviews);
  return reviews[weekStart];
}

// ---------- Export / Import ----------

export function exportData() {
  return {
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    entries: getAllEntries(),
    reviews: getAllReviews(),
  };
}

export function downloadExport() {
  const data = exportData();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `habit-tracker-backup-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function importData(json) {
  if (!json || typeof json !== 'object') {
    throw new Error('Invalid backup file: not a JSON object.');
  }
  const { entries, reviews } = json;
  if (entries && typeof entries !== 'object') throw new Error('Invalid backup file: "entries" is malformed.');
  if (reviews && typeof reviews !== 'object') throw new Error('Invalid backup file: "reviews" is malformed.');
  writeJSON(ENTRIES_KEY, entries || {});
  writeJSON(REVIEWS_KEY, reviews || {});
}

export function importFromFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const json = JSON.parse(reader.result);
        importData(json);
        resolve();
      } catch (e) {
        reject(e);
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}
