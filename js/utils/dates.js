// All date math is done on local calendar days using "YYYY-MM-DD" strings
// to avoid timezone drift from Date's UTC internals.

export function todayStr() {
  return toDateStr(new Date());
}

export function toDateStr(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function fromDateStr(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(dateStr, n) {
  const d = fromDateStr(dateStr);
  d.setDate(d.getDate() + n);
  return toDateStr(d);
}

export function compareDateStr(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

// Monday-based week start for the week containing dateStr.
export function startOfWeek(dateStr) {
  const d = fromDateStr(dateStr);
  const dow = d.getDay(); // 0 = Sun .. 6 = Sat
  const diff = dow === 0 ? -6 : 1 - dow; // days to subtract to reach Monday
  d.setDate(d.getDate() + diff);
  return toDateStr(d);
}

export function endOfWeek(weekStart) {
  return addDays(weekStart, 6);
}

export function weekDates(weekStart) {
  return Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
}

export function isFuture(dateStr, referenceToday = todayStr()) {
  return compareDateStr(dateStr, referenceToday) > 0;
}

export const BACKFILL_DAYS = 7;

export function minAllowedDate(referenceToday = todayStr()) {
  return addDays(referenceToday, -BACKFILL_DAYS);
}

export function isWithinBackfillWindow(dateStr, referenceToday = todayStr()) {
  return !isFuture(dateStr, referenceToday) && compareDateStr(dateStr, minAllowedDate(referenceToday)) >= 0;
}

const DOW_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DOW_LABELS_SHORT = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const MONTH_LABELS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_LETTER = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

export function dayOfWeekLabel(dateStr, short = false) {
  const d = fromDateStr(dateStr);
  return (short ? DOW_LABELS_SHORT : DOW_LABELS)[d.getDay()];
}

export function formatLong(dateStr, referenceToday = todayStr()) {
  const d = fromDateStr(dateStr);
  const label = `${DOW_LABELS[d.getDay()]}, ${MONTH_SHORT[d.getMonth()]} ${d.getDate()}`;
  if (dateStr === referenceToday) return `Today · ${label}`;
  if (dateStr === addDays(referenceToday, -1)) return `Yesterday · ${label}`;
  return label;
}

export function formatMonthYear(year, monthIndex) {
  return `${MONTH_LABELS[monthIndex]} ${year}`;
}

export function monthLetter(monthIndex) {
  return MONTH_LETTER[monthIndex];
}

export function monthShort(monthIndex) {
  return MONTH_SHORT[monthIndex];
}

export function daysInMonth(year, monthIndex) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

// Offset (0=Mon..6=Sun) of the 1st of the month, for a Mon-first calendar grid.
export function monthStartOffset(year, monthIndex) {
  const dow = new Date(year, monthIndex, 1).getDay(); // 0=Sun..6=Sat
  return dow === 0 ? 6 : dow - 1;
}
