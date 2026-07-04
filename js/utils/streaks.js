import { HABITS, HABIT_MAP, CHECKBOX_HABIT_IDS } from '../data/habits.js';
import {
  addDays, compareDateStr, startOfWeek, weekDates, todayStr,
} from './dates.js';

const BOOLEAN_HABITS = HABITS.filter(h => h.type === 'boolean');
const RATING_HABITS = HABITS.filter(h => h.type === 'rating');

// ---------- Daily streaks (boolean habits only) ----------

// Consecutive calendar days ending today-or-yesterday where habit === true.
// A gap breaks it; an unlogged/false "today" doesn't retroactively break
// yesterday's streak (today is still "in progress").
export function activeDailyStreak(habitId, entries, today = todayStr()) {
  let count = 0;
  let cursor;
  if (entries[today]?.[habitId] === true) {
    count++;
    cursor = addDays(today, -1);
  } else {
    cursor = addDays(today, -1);
  }
  while (entries[cursor]?.[habitId] === true) {
    count++;
    cursor = addDays(cursor, -1);
  }
  return count;
}

export function longestDailyStreakAllTime(habitId, entries, today = todayStr()) {
  const dates = Object.keys(entries);
  if (!dates.length) return 0;
  const minDate = dates.reduce((a, b) => (a < b ? a : b));
  let run = 0;
  let max = 0;
  let cursor = minDate;
  while (compareDateStr(cursor, today) <= 0) {
    if (entries[cursor]?.[habitId] === true) {
      run++;
      if (run > max) max = run;
    } else {
      run = 0;
    }
    cursor = addDays(cursor, 1);
  }
  return max;
}

// ---------- Weekly streaks (boolean habits with a weekly target) ----------

function weekCount(habitId, weekStart, entries) {
  return weekDates(weekStart).reduce((n, d) => n + (entries[d]?.[habitId] === true ? 1 : 0), 0);
}

function weekMet(habitId, weekStart, entries) {
  const habit = HABIT_MAP[habitId];
  if (!habit?.weeklyTarget) return false;
  return weekCount(habitId, weekStart, entries) >= habit.weeklyTarget;
}

function lastCompletedWeekStart(today = todayStr()) {
  return addDays(startOfWeek(today), -7);
}

export function activeWeeklyStreak(habitId, entries, today = todayStr()) {
  let count = 0;
  let ws = lastCompletedWeekStart(today);
  while (weekMet(habitId, ws, entries)) {
    count++;
    ws = addDays(ws, -7);
  }
  return count;
}

export function longestWeeklyStreakAllTime(habitId, entries, today = todayStr()) {
  const dates = Object.keys(entries);
  if (!dates.length) return 0;
  const minDate = dates.reduce((a, b) => (a < b ? a : b));
  const lastWs = lastCompletedWeekStart(today);
  let ws = startOfWeek(minDate);
  let run = 0;
  let max = 0;
  while (compareDateStr(ws, lastWs) <= 0) {
    if (weekMet(habitId, ws, entries)) {
      run++;
      if (run > max) max = run;
    } else {
      run = 0;
    }
    ws = addDays(ws, 7);
  }
  return max;
}

// ---------- Hero "Current Streak" (§6) ----------
// Prefer the habit with the most weeks of active weekly-target adherence;
// fall back to the best active daily streak if no weekly streak is active.
export function computeCurrentStreakHero(entries, today = todayStr()) {
  let best = null;
  for (const habit of BOOLEAN_HABITS) {
    if (!habit.weeklyTarget) continue;
    const value = activeWeeklyStreak(habit.id, entries, today);
    if (value > 0 && (!best || value > best.value)) {
      best = { type: 'weekly', habitId: habit.id, value };
    }
  }
  if (best) return best;
  for (const habit of BOOLEAN_HABITS) {
    const value = activeDailyStreak(habit.id, entries, today);
    if (value > 0 && (!best || value > best.value)) {
      best = { type: 'daily', habitId: habit.id, value };
    }
  }
  return best || { type: 'weekly', habitId: null, value: 0 };
}

export function longestDailyAllTimeAcrossHabits(entries, today = todayStr()) {
  let best = null;
  for (const habit of BOOLEAN_HABITS) {
    const value = longestDailyStreakAllTime(habit.id, entries, today);
    if (!best || value > best.value) best = { habitId: habit.id, value };
  }
  return best || { habitId: null, value: 0 };
}

export function longestWeeklyAllTimeAcrossHabits(entries, today = todayStr()) {
  let best = null;
  for (const habit of BOOLEAN_HABITS) {
    if (!habit.weeklyTarget) continue;
    const value = longestWeeklyStreakAllTime(habit.id, entries, today);
    if (!best || value > best.value) best = { habitId: habit.id, value };
  }
  return best || { habitId: null, value: 0 };
}

// ---------- Rating averages (no streaks per §6) ----------

export function ratingAverage(habitId, entries, dateList) {
  const values = dateList
    .map(d => entries[d]?.[habitId])
    .filter(v => typeof v === 'number');
  if (!values.length) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export function rollingAverage(habitId, entries, days, today = todayStr()) {
  const dateList = Array.from({ length: days }, (_, i) => addDays(today, -i));
  return ratingAverage(habitId, entries, dateList);
}

export function ytdAverage(habitId, entries, today = todayStr()) {
  const year = today.slice(0, 4);
  const dateList = Object.keys(entries).filter(d => d.startsWith(year) && compareDateStr(d, today) <= 0);
  return ratingAverage(habitId, entries, dateList);
}

// ---------- Stats banner / tiles ----------

const ALL_HABIT_IDS = HABITS.map(h => h.id);

function loggedFieldCount(entry) {
  if (!entry) return 0;
  let n = 0;
  for (const id of ALL_HABIT_IDS) {
    const v = entry[id];
    if (v === true || typeof v === 'number') n++;
  }
  return n;
}

export function totalLoggedThisYear(entries, today = todayStr()) {
  const year = today.slice(0, 4);
  return Object.entries(entries)
    .filter(([d]) => d.startsWith(year))
    .reduce((sum, [, entry]) => sum + loggedFieldCount(entry), 0);
}

export function monthlyTotalsThisYear(entries, today = todayStr()) {
  const year = Number(today.slice(0, 4));
  const currentMonth = Number(today.slice(5, 7)) - 1;
  const totals = new Array(currentMonth + 1).fill(0);
  for (const [d, entry] of Object.entries(entries)) {
    const y = Number(d.slice(0, 4));
    const m = Number(d.slice(5, 7)) - 1;
    if (y === year && m <= currentMonth) {
      totals[m] += loggedFieldCount(entry);
    }
  }
  return totals;
}

export function habitCountThisYear(habitId, entries, today = todayStr()) {
  const year = today.slice(0, 4);
  return Object.entries(entries)
    .filter(([d]) => d.startsWith(year) && entries[d]?.[habitId] === true)
    .length;
}

// ---------- Calendar ----------

export function dayLogStatus(dateStr, entries) {
  const entry = entries[dateStr];
  if (!entry) return { logged: false, full: false };
  const logged = loggedFieldCount(entry) > 0;
  const full = CHECKBOX_HABIT_IDS.every(id => entry[id] === true);
  return { logged, full };
}

export { BOOLEAN_HABITS, RATING_HABITS };
