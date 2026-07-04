import { HABITS } from '../data/habits.js';
import { getEntry, getReview, setReview, getAllReviews } from '../storage.js';
import {
  todayStr, addDays, startOfWeek, endOfWeek, weekDates, compareDateStr, fromDateStr, monthShort,
} from '../utils/dates.js';

const BOOLEAN_HABITS = HABITS.filter(h => h.type === 'boolean');

let selectedWeekStart = null;

function weekLabel(ws) {
  const we = endOfWeek(ws);
  const a = fromDateStr(ws);
  const b = fromDateStr(we);
  const startLabel = `${monthShort(a.getMonth())} ${a.getDate()}`;
  const endLabel = a.getMonth() === b.getMonth() ? `${b.getDate()}` : `${monthShort(b.getMonth())} ${b.getDate()}`;
  return `${startLabel}–${endLabel}`;
}

function weeklyTotals(ws) {
  const dates = weekDates(ws);
  return BOOLEAN_HABITS.map(habit => {
    const count = dates.reduce((n, d) => n + (getEntry(d)?.[habit.id] === true ? 1 : 0), 0);
    return { habit, count, ratio: habit.weeklyTarget ? count / habit.weeklyTarget : 1 };
  });
}

function worstAdherenceHabit(totals) {
  return totals.reduce((worst, t) => (!worst || t.ratio < worst.ratio ? t : worst), null);
}

export function completedWeeksList(today = todayStr(), limit = 8) {
  const weeks = [];
  let ws = addDays(startOfWeek(today), -7);
  for (let i = 0; i < limit; i++) {
    weeks.push(ws);
    ws = addDays(ws, -7);
  }
  return weeks;
}

export function hasPendingReview(today = todayStr()) {
  const lastWeek = addDays(startOfWeek(today), -7);
  return !getReview(lastWeek);
}

export function render(container) {
  container.innerHTML = '';
  const today = todayStr();
  const weeks = completedWeeksList(today);
  if (!selectedWeekStart || compareDateStr(selectedWeekStart, weeks[0]) > 0) {
    selectedWeekStart = weeks[0];
  }

  const topbar = document.createElement('div');
  topbar.className = 'topbar';
  topbar.innerHTML = '<h1>Review</h1>';
  container.appendChild(topbar);

  const picker = document.createElement('div');
  picker.className = 'review-week-picker';
  weeks.forEach(ws => {
    const btn = document.createElement('button');
    btn.textContent = weekLabel(ws);
    if (ws === selectedWeekStart) btn.classList.add('active');
    btn.addEventListener('click', () => {
      selectedWeekStart = ws;
      render(container);
    });
    picker.appendChild(btn);
  });
  container.appendChild(picker);

  const totals = weeklyTotals(selectedWeekStart);
  const totalsGrid = document.createElement('div');
  totalsGrid.className = 'totals-grid';
  totals.forEach(({ habit, count }) => {
    const row = document.createElement('div');
    row.className = 'totals-row';
    const met = count >= habit.weeklyTarget;
    row.innerHTML = `
      <span class="habit-dot" style="background:var(--${habit.color})"></span>
      <span class="tr-name">${habit.label}</span>
      <span class="tr-val ${met ? 'met' : 'miss'}">${count}/${habit.weeklyTarget}</span>
    `;
    totalsGrid.appendChild(row);
  });
  container.appendChild(totalsGrid);

  const worst = worstAdherenceHabit(totals);
  if (worst && worst.habit.reflection) {
    const card = document.createElement('div');
    card.className = 'reflection-card';
    card.innerHTML = `
      <div class="rc-label">Worth reflecting on</div>
      <div class="rc-habit">${worst.habit.label} — ${worst.count}/${worst.habit.weeklyTarget}</div>
      <div class="rc-question">${worst.habit.reflection}</div>
    `;
    container.appendChild(card);
  }

  const review = getReview(selectedWeekStart) || { whatSlipped: '', whatWentWell: '', intention: '' };

  const fields = [
    { key: 'whatWentWell', label: 'What went best?', placeholder: 'A win worth repeating…' },
    { key: 'whatSlipped', label: 'What slipped?', placeholder: 'Be honest — no judgment…' },
    { key: 'intention', label: 'One small intention for next week', placeholder: 'Keep it small and specific…' },
  ];

  fields.forEach(f => {
    const field = document.createElement('div');
    field.className = 'journal-field';
    const labelEl = document.createElement('label');
    labelEl.textContent = f.label;
    labelEl.htmlFor = `review-${f.key}`;
    const textarea = document.createElement('textarea');
    textarea.id = `review-${f.key}`;
    textarea.placeholder = f.placeholder;
    textarea.value = review[f.key] || '';
    textarea.addEventListener('input', () => {
      setReview(selectedWeekStart, { [f.key]: textarea.value });
    });
    field.appendChild(labelEl);
    field.appendChild(textarea);
    container.appendChild(field);
  });

  const hint = document.createElement('div');
  hint.className = 'save-hint';
  hint.textContent = 'Saved automatically as you type.';
  container.appendChild(hint);

  const historySection = document.createElement('div');
  historySection.className = 'history-section';
  historySection.innerHTML = '<div class="section-label">Past reviews</div>';
  const allReviews = getAllReviews();
  const history = Object.values(allReviews)
    .filter(r => (r.whatWentWell || r.whatSlipped || r.intention) && r.weekStart !== selectedWeekStart)
    .sort((a, b) => compareDateStr(b.weekStart, a.weekStart));

  if (!history.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = 'No past reviews yet.';
    historySection.appendChild(empty);
  } else {
    history.forEach(r => {
      const item = document.createElement('div');
      item.className = 'history-item';
      const week = document.createElement('div');
      week.className = 'hi-week';
      week.textContent = weekLabel(r.weekStart);
      item.appendChild(week);
      if (r.whatWentWell) {
        const t = document.createElement('div');
        t.className = 'hi-text';
        t.textContent = `Best: ${r.whatWentWell}`;
        item.appendChild(t);
      }
      if (r.intention) {
        const t = document.createElement('div');
        t.className = 'hi-text';
        t.textContent = `Intention: ${r.intention}`;
        item.appendChild(t);
      }
      item.addEventListener('click', () => {
        selectedWeekStart = r.weekStart;
        render(container);
      });
      historySection.appendChild(item);
    });
  }
  container.appendChild(historySection);

  const spacer = document.createElement('div');
  spacer.className = 'bottom-space';
  container.appendChild(spacer);
}
