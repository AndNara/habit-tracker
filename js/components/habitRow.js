import { HABIT_MAP } from '../data/habits.js';

// Renders a single habit row (boolean toggle or 1-5 rating scale).
// `entry` is the DailyEntry for the row's date (or null). `onChange(habitId, value)`
// fires on every tap for autosave.
export function createHabitRow(habit, entry, onChange, { readOnlyFutureLocked = false } = {}) {
  const row = document.createElement('div');
  row.className = 'habit-row';

  const icon = document.createElement('div');
  icon.className = 'habit-icon';
  icon.style.background = `var(--${habit.color}-dim)`;
  icon.style.color = `var(--${habit.color})`;
  icon.textContent = habit.icon || '●';
  row.appendChild(icon);

  const info = document.createElement('div');
  info.className = 'habit-info';
  const name = document.createElement('div');
  name.className = 'habit-name';
  name.textContent = habit.label;
  const meta = document.createElement('div');
  meta.className = 'habit-meta';
  meta.textContent = habit.weeklyTarget ? `${habit.meta} · ${habit.weeklyTarget}/7 days` : habit.meta;
  info.appendChild(name);
  info.appendChild(meta);
  row.appendChild(info);

  const dependsOn = habit.dependsOn;
  const dependencyLocked = Boolean(dependsOn && entry?.[dependsOn] !== true);
  const locked = readOnlyFutureLocked || dependencyLocked;

  if (habit.type === 'boolean') {
    const value = entry?.[habit.id] === true;
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = `toggle-pill${value ? ' on' : ''}`;
    pill.setAttribute('role', 'switch');
    pill.setAttribute('aria-checked', String(value));
    pill.setAttribute('aria-label', habit.label);
    const knob = document.createElement('div');
    knob.className = 'knob';
    if (value) knob.style.background = `var(--${habit.color})`;
    pill.appendChild(knob);
    pill.disabled = locked;
    pill.addEventListener('click', () => onChange(habit.id, !value));
    row.appendChild(pill);
  } else if (habit.type === 'rating') {
    const scale = document.createElement('div');
    scale.className = 'rating-scale';
    const current = entry?.[habit.id];
    for (let i = 1; i <= 5; i++) {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = `rating-dot${current === i ? ' on' : ''}`;
      if (current === i) {
        dot.style.background = `var(--${habit.color})`;
        dot.style.borderColor = `var(--${habit.color})`;
      }
      dot.textContent = String(i);
      dot.setAttribute('aria-label', `${habit.label}: ${i}`);
      dot.disabled = locked;
      dot.addEventListener('click', () => onChange(habit.id, current === i ? null : i));
      scale.appendChild(dot);
    }
    row.appendChild(scale);
  }

  if (dependencyLocked) {
    row.classList.add('disabled');
  }

  return row;
}

export function habitById(id) {
  return HABIT_MAP[id];
}
