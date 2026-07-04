import { HABITS } from '../data/habits.js';
import { getEntry, setEntryField, setNote } from '../storage.js';
import {
  todayStr, addDays, startOfWeek, endOfWeek, weekDates, dayOfWeekLabel,
  monthShort, fromDateStr, isFuture, compareDateStr,
} from '../utils/dates.js';
import { createHabitRow } from '../components/habitRow.js';

let weekStart = startOfWeek(todayStr());
let selectedDate = todayStr();

function weekRangeLabel(ws) {
  const we = endOfWeek(ws);
  const a = fromDateStr(ws);
  const b = fromDateStr(we);
  const startLabel = `${monthShort(a.getMonth())} ${a.getDate()}`;
  const endLabel = a.getMonth() === b.getMonth() ? `${b.getDate()}` : `${monthShort(b.getMonth())} ${b.getDate()}`;
  return `${startLabel} – ${endLabel}`;
}

export function render(container) {
  container.innerHTML = '';
  const today = todayStr();
  const currentWeekStart = startOfWeek(today);

  const topbar = document.createElement('div');
  topbar.className = 'topbar';
  topbar.innerHTML = '<h1>Week</h1>';
  container.appendChild(topbar);

  const nav = document.createElement('div');
  nav.className = 'week-nav';

  const prevBtn = document.createElement('button');
  prevBtn.className = 'date-nav-btn';
  prevBtn.textContent = '‹';
  prevBtn.setAttribute('aria-label', 'Previous week');
  prevBtn.addEventListener('click', () => {
    weekStart = addDays(weekStart, -7);
    render(container);
  });

  const label = document.createElement('div');
  label.style.textAlign = 'center';
  const wl = document.createElement('div');
  wl.className = 'week-label';
  wl.textContent = weekRangeLabel(weekStart);
  const ws = document.createElement('div');
  ws.className = 'week-sub';
  ws.textContent = weekStart === currentWeekStart ? 'THIS WEEK' : '';
  label.appendChild(wl);
  label.appendChild(ws);

  const nextBtn = document.createElement('button');
  nextBtn.className = 'date-nav-btn';
  nextBtn.textContent = '›';
  nextBtn.setAttribute('aria-label', 'Next week');
  nextBtn.disabled = weekStart >= currentWeekStart;
  nextBtn.addEventListener('click', () => {
    if (weekStart < currentWeekStart) {
      weekStart = addDays(weekStart, 7);
      render(container);
    }
  });

  nav.appendChild(prevBtn);
  nav.appendChild(label);
  nav.appendChild(nextBtn);
  container.appendChild(nav);

  const dates = weekDates(weekStart);
  if (compareDateStr(selectedDate, dates[0]) < 0 || compareDateStr(selectedDate, dates[6]) > 0) {
    selectedDate = dates.find(d => !isFuture(d)) || dates[0];
  }

  const tableWrap = document.createElement('div');
  tableWrap.className = 'week-table-wrap';
  const table = document.createElement('table');
  table.className = 'week-table';

  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  headRow.appendChild(document.createElement('th'));
  dates.forEach(d => {
    const th = document.createElement('th');
    th.textContent = dayOfWeekLabel(d, true);
    if (d === today) th.classList.add('today-col');
    headRow.appendChild(th);
  });
  const totalTh = document.createElement('th');
  totalTh.textContent = 'Total';
  headRow.appendChild(totalTh);
  thead.appendChild(headRow);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');

  for (const habit of HABITS) {
    const tr = document.createElement('tr');
    const nameTd = document.createElement('td');
    nameTd.className = 'habit-name-cell';
    const dot = document.createElement('span');
    dot.className = 'habit-dot';
    dot.style.background = `var(--${habit.color})`;
    nameTd.appendChild(dot);
    const nameText = document.createElement('span');
    nameText.className = 'habit-name-text';
    nameText.textContent = habit.label;
    nameTd.appendChild(nameText);
    tr.appendChild(nameTd);

    let trueCount = 0;
    const ratings = [];

    for (const d of dates) {
      const td = document.createElement('td');
      const entry = getEntry(d);
      const future = isFuture(d);
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'week-cell';
      if (d === selectedDate) cell.classList.add('selected');
      if (future) cell.classList.add('future');

      const dependencyUnmet = habit.dependsOn && entry?.[habit.dependsOn] !== true;

      if (habit.type === 'boolean') {
        const value = entry?.[habit.id] === true;
        if (value) {
          trueCount++;
          cell.classList.add('on');
          cell.style.background = `var(--${habit.color})`;
          cell.textContent = '✓';
        } else {
          cell.textContent = '·';
        }
        cell.disabled = future;
        cell.setAttribute('aria-label', `${habit.label} on ${d}`);
        cell.addEventListener('click', () => {
          selectedDate = d;
          setEntryField(d, habit.id, !value);
          render(container);
        });
      } else {
        const value = entry?.[habit.id];
        if (typeof value === 'number') {
          ratings.push(value);
          cell.textContent = String(value);
        } else {
          cell.textContent = '–';
        }
        cell.disabled = future || dependencyUnmet;
        if (dependencyUnmet) cell.classList.add('future');
        cell.setAttribute('aria-label', `${habit.label} on ${d}`);
        cell.addEventListener('click', () => {
          selectedDate = d;
          render(container);
        });
      }
      td.appendChild(cell);
      tr.appendChild(td);
    }

    const totalTd = document.createElement('td');
    if (habit.type === 'boolean') {
      const span = document.createElement('span');
      span.className = `total-val ${trueCount >= habit.weeklyTarget ? 'met' : 'miss'}`;
      span.textContent = `${trueCount}/${habit.weeklyTarget}`;
      totalTd.appendChild(span);
    } else {
      const avg = ratings.length ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1) : '–';
      totalTd.innerHTML = `<span class="total-val">${avg}</span>`;
    }
    tr.appendChild(totalTd);

    tbody.appendChild(tr);
  }

  table.appendChild(tbody);
  tableWrap.appendChild(table);
  container.appendChild(tableWrap);

  const editor = document.createElement('div');
  editor.className = 'day-editor';
  const head = document.createElement('div');
  head.className = 'de-head';
  const d = fromDateStr(selectedDate);
  head.textContent = `Editing ${dayOfWeekLabel(selectedDate)}, ${monthShort(d.getMonth())} ${d.getDate()}${selectedDate === today ? ' (Today)' : ''}`;
  editor.appendChild(head);

  const list = document.createElement('div');
  list.className = 'habit-list';
  list.style.padding = '0';
  const entry = getEntry(selectedDate);
  const locked = isFuture(selectedDate);
  const handleChange = (habitId, value) => {
    setEntryField(selectedDate, habitId, value);
    if (habitId === 'deepwork_done' && value === false) {
      setEntryField(selectedDate, 'deepwork_focus', null);
    }
    render(container);
  };
  for (const habit of HABITS) {
    list.appendChild(createHabitRow(habit, entry, handleChange, { readOnlyFutureLocked: locked }));
  }
  editor.appendChild(list);

  const noteField = document.createElement('div');
  noteField.className = 'note-field';
  noteField.style.margin = '10px 0 0';
  const noteInput = document.createElement('input');
  noteInput.type = 'text';
  noteInput.placeholder = 'Add a quick note for the day…';
  noteInput.value = entry?.note || '';
  noteInput.disabled = locked;
  noteInput.addEventListener('input', () => setNote(selectedDate, noteInput.value));
  noteField.appendChild(noteInput);
  editor.appendChild(noteField);

  container.appendChild(editor);

  const spacer = document.createElement('div');
  spacer.className = 'bottom-space';
  container.appendChild(spacer);
}
