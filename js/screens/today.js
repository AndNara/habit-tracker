import { HABITS, CORE_HABIT_IDS } from '../data/habits.js';
import { getEntry, setEntryField, setNote } from '../storage.js';
import {
  todayStr, addDays, formatLong, isFuture, isWithinBackfillWindow,
} from '../utils/dates.js';
import { createHabitRow } from '../components/habitRow.js';

let selectedDate = todayStr();

export function render(container) {
  container.innerHTML = '';

  const topbar = document.createElement('div');
  topbar.className = 'topbar';
  topbar.innerHTML = '<h1>Today</h1>';
  container.appendChild(topbar);

  const dateHeader = document.createElement('div');
  dateHeader.className = 'date-header';

  const prevBtn = document.createElement('button');
  prevBtn.className = 'date-nav-btn';
  prevBtn.textContent = '‹';
  prevBtn.setAttribute('aria-label', 'Previous day');
  prevBtn.disabled = !isWithinBackfillWindow(addDays(selectedDate, -1));
  prevBtn.addEventListener('click', () => {
    const prev = addDays(selectedDate, -1);
    if (isWithinBackfillWindow(prev)) {
      selectedDate = prev;
      render(container);
    }
  });

  const display = document.createElement('div');
  display.className = 'date-display';
  const main = document.createElement('div');
  main.className = 'date-main';
  main.textContent = formatLong(selectedDate);
  const sub = document.createElement('div');
  sub.className = 'date-sub';
  sub.textContent = selectedDate;
  display.appendChild(main);
  display.appendChild(sub);

  const nextBtn = document.createElement('button');
  nextBtn.className = 'date-nav-btn';
  nextBtn.textContent = '›';
  nextBtn.setAttribute('aria-label', 'Next day');
  nextBtn.disabled = isFuture(addDays(selectedDate, 1));
  nextBtn.addEventListener('click', () => {
    const next = addDays(selectedDate, 1);
    if (!isFuture(next)) {
      selectedDate = next;
      render(container);
    }
  });

  dateHeader.appendChild(prevBtn);
  dateHeader.appendChild(display);
  dateHeader.appendChild(nextBtn);
  container.appendChild(dateHeader);

  if (selectedDate !== todayStr()) {
    const warn = document.createElement('div');
    warn.className = 'backfill-warning';
    warn.textContent = 'Editing a past day — up to 7 days back.';
    container.appendChild(warn);
  }

  const entry = getEntry(selectedDate);

  const loggedCount = CORE_HABIT_IDS.filter(id => {
    const v = entry?.[id];
    return v === true || typeof v === 'number';
  }).length;

  const progress = document.createElement('div');
  progress.className = 'progress-banner';
  const track = document.createElement('div');
  track.className = 'progress-track';
  const fill = document.createElement('div');
  fill.className = 'progress-fill';
  fill.style.width = `${Math.round((loggedCount / CORE_HABIT_IDS.length) * 100)}%`;
  track.appendChild(fill);
  const label = document.createElement('div');
  label.className = 'progress-label';
  label.textContent = `${loggedCount}/${CORE_HABIT_IDS.length} logged`;
  progress.appendChild(track);
  progress.appendChild(label);
  container.appendChild(progress);

  const list = document.createElement('div');
  list.className = 'habit-list';

  const handleChange = (habitId, value) => {
    setEntryField(selectedDate, habitId, value);
    if (habitId === 'deepwork_done' && value === false) {
      setEntryField(selectedDate, 'deepwork_focus', null);
    }
    render(container);
  };

  for (const habit of HABITS) {
    list.appendChild(createHabitRow(habit, entry, handleChange));
  }
  container.appendChild(list);

  const noteField = document.createElement('div');
  noteField.className = 'note-field';
  const noteInput = document.createElement('input');
  noteInput.type = 'text';
  noteInput.placeholder = 'Add a quick note for the day…';
  noteInput.value = entry?.note || '';
  noteInput.setAttribute('aria-label', 'Note for the day');
  noteInput.addEventListener('input', () => {
    setNote(selectedDate, noteInput.value);
  });
  noteField.appendChild(noteInput);
  container.appendChild(noteField);

  const spacer = document.createElement('div');
  spacer.className = 'bottom-space';
  container.appendChild(spacer);
}

export function resetToToday() {
  selectedDate = todayStr();
}
