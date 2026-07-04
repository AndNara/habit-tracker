import { HABIT_MAP } from '../data/habits.js';
import { getAllEntries, downloadExport, importFromFile } from '../storage.js';
import {
  todayStr, formatMonthYear, monthLetter, daysInMonth, monthStartOffset, fromDateStr,
} from '../utils/dates.js';
import {
  computeCurrentStreakHero, longestDailyAllTimeAcrossHabits, longestWeeklyAllTimeAcrossHabits,
  totalLoggedThisYear, monthlyTotalsThisYear, habitCountThisYear, dayLogStatus,
  rollingAverage, ytdAverage,
} from '../utils/streaks.js';

let calYear;
let calMonth;
let toastTimer = null;

function resetCalendarToToday() {
  const d = fromDateStr(todayStr());
  calYear = d.getFullYear();
  calMonth = d.getMonth();
}
resetCalendarToToday();

function showToast(container, message) {
  const existing = container.querySelector('.toast');
  if (existing) existing.remove();
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  container.appendChild(toast);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.remove(), 2600);
}

export function render(container) {
  container.innerHTML = '';
  const entries = getAllEntries();
  const today = todayStr();

  const topbar = document.createElement('div');
  topbar.className = 'topbar';
  topbar.innerHTML = '<h1>Insights</h1>';
  container.appendChild(topbar);

  // ---------- Streaks ----------
  const streakSection = document.createElement('div');
  streakSection.className = 'section';
  streakSection.innerHTML = '<div class="section-label">Streaks</div>';

  const streakRow = document.createElement('div');
  streakRow.className = 'streak-row';

  const hero = computeCurrentStreakHero(entries, today);
  const heroHabit = hero.habitId ? HABIT_MAP[hero.habitId] : null;
  const heroEl = document.createElement('div');
  heroEl.className = 'streak-hero';
  const heroUnitLabel = hero.value === 0
    ? 'Log a habit to start a streak'
    : hero.type === 'weekly'
      ? `Weeks of hitting your ${heroHabit.label.toLowerCase()} target`
      : `Days of ${heroHabit.label.toLowerCase()}`;
  heroEl.innerHTML = `
    <div>
      <div class="label">Current Streak</div>
      <div class="num">${hero.value}</div>
      <div class="unit">${heroUnitLabel}</div>
    </div>
  `;
  const chain = document.createElement('div');
  chain.className = 'chain';
  const chainLen = Math.max(8, hero.value);
  for (let i = 0; i < chainLen; i++) {
    const ring = document.createElement('div');
    ring.className = `ring${i < hero.value ? ' lit' : ''}`;
    chain.appendChild(ring);
  }
  heroEl.appendChild(chain);
  streakRow.appendChild(heroEl);

  const side = document.createElement('div');
  side.className = 'streak-side';

  const longestDaily = longestDailyAllTimeAcrossHabits(entries, today);
  const longestWeekly = longestWeeklyAllTimeAcrossHabits(entries, today);

  const dailyCard = document.createElement('div');
  dailyCard.className = 'streak-card';
  dailyCard.innerHTML = `
    <div class="sub"><b>Longest Daily Streak</b>${longestDaily.habitId ? HABIT_MAP[longestDaily.habitId].label : '—'}</div>
    <div class="val rust">${longestDaily.value}<span class="unitxs"> days</span></div>
  `;
  const weeklyCard = document.createElement('div');
  weeklyCard.className = 'streak-card';
  weeklyCard.innerHTML = `
    <div class="sub"><b>Longest Weekly Streak</b>${longestWeekly.habitId ? `${HABIT_MAP[longestWeekly.habitId].label} target hit` : '—'}</div>
    <div class="val indigo">${longestWeekly.value}<span class="unitxs"> weeks</span></div>
  `;
  side.appendChild(dailyCard);
  side.appendChild(weeklyCard);
  streakRow.appendChild(side);

  streakSection.appendChild(streakRow);
  container.appendChild(streakSection);

  // ---------- Stats ----------
  const statsSection = document.createElement('div');
  statsSection.className = 'section';
  statsSection.innerHTML = '<div class="section-label">Stats</div>';

  const banner = document.createElement('div');
  banner.className = 'stats-banner';
  const total = totalLoggedThisYear(entries, today);
  const monthly = monthlyTotalsThisYear(entries, today);
  const maxMonthly = Math.max(1, ...monthly);
  const currentMonthIdx = Number(today.slice(5, 7)) - 1;

  const left = document.createElement('div');
  left.className = 'left';
  left.innerHTML = `<div class="n">${total}</div><div class="l">Habits Logged This Year</div>`;
  banner.appendChild(left);

  const right = document.createElement('div');
  const spark = document.createElement('div');
  spark.className = 'spark';
  monthly.forEach((v, i) => {
    const bar = document.createElement('div');
    const height = Math.round((v / maxMonthly) * 36) + 8;
    bar.className = `bar${i === currentMonthIdx ? '' : ' dim'}`;
    bar.style.height = `${height}px`;
    spark.appendChild(bar);
  });
  const sparkLabels = document.createElement('div');
  sparkLabels.className = 'spark-labels';
  monthly.forEach((_, i) => {
    const span = document.createElement('span');
    span.textContent = monthLetter(i);
    sparkLabels.appendChild(span);
  });
  right.appendChild(spark);
  right.appendChild(sparkLabels);
  banner.appendChild(right);
  statsSection.appendChild(banner);

  const tiles = document.createElement('div');
  tiles.className = 'tiles';
  const tileDefs = [
    { cls: 'a', icon: '\u{1F3CB}', id: 'kettlebell', label: 'Kettlebell<br>Sessions' },
    { cls: 'b', icon: '◆', id: 'deepwork_done', label: 'Deep Work<br>Blocks' },
    { cls: 'c', icon: '◎', id: 'protein_meals', label: 'Protein Meals<br>Logged' },
  ];
  for (const t of tileDefs) {
    const tile = document.createElement('div');
    tile.className = `tile ${t.cls}`;
    const count = habitCountThisYear(t.id, entries, today);
    tile.innerHTML = `<div class="icon">${t.icon}</div><div><div class="tn">${count}</div><div class="tl">${t.label}</div></div>`;
    tiles.appendChild(tile);
  }
  statsSection.appendChild(tiles);

  const averages = document.createElement('div');
  averages.className = 'averages';
  const focus7 = rollingAverage('deepwork_focus', entries, 7, today);
  const sleep7 = rollingAverage('sleep_quality', entries, 7, today);
  const focusYtd = ytdAverage('deepwork_focus', entries, today);
  const sleepYtd = ytdAverage('sleep_quality', entries, today);
  averages.innerHTML = `
    <div class="avg-card">
      <div class="al">Deep-work focus · 7-day avg</div>
      <div class="av" style="color:var(--deepwork)">${focus7 !== null ? focus7.toFixed(1) : '–'}</div>
    </div>
    <div class="avg-card">
      <div class="al">Sleep quality · 7-day avg</div>
      <div class="av" style="color:var(--sleep)">${sleep7 !== null ? sleep7.toFixed(1) : '–'}</div>
    </div>
  `;
  statsSection.appendChild(averages);
  const ytdNote = document.createElement('div');
  ytdNote.className = 'save-hint';
  ytdNote.textContent = `Year-to-date — focus ${focusYtd !== null ? focusYtd.toFixed(1) : '–'}, sleep ${sleepYtd !== null ? sleepYtd.toFixed(1) : '–'}`;
  statsSection.appendChild(ytdNote);

  container.appendChild(statsSection);

  // ---------- Calendar ----------
  const calSection = document.createElement('div');
  calSection.className = 'section';
  const cal = document.createElement('div');
  cal.className = 'cal';

  const calHead = document.createElement('div');
  calHead.className = 'cal-head';
  const month = document.createElement('div');
  month.className = 'month';
  month.textContent = formatMonthYear(calYear, calMonth);
  const navWrap = document.createElement('div');
  navWrap.className = 'nav';
  const prevBtn = document.createElement('button');
  prevBtn.textContent = '‹';
  prevBtn.setAttribute('aria-label', 'Previous month');
  prevBtn.addEventListener('click', () => {
    calMonth -= 1;
    if (calMonth < 0) { calMonth = 11; calYear -= 1; }
    render(container);
  });
  const nextBtn = document.createElement('button');
  nextBtn.textContent = '›';
  nextBtn.setAttribute('aria-label', 'Next month');
  const now = fromDateStr(today);
  const isCurrentMonth = calYear === now.getFullYear() && calMonth === now.getMonth();
  nextBtn.disabled = isCurrentMonth;
  nextBtn.addEventListener('click', () => {
    if (isCurrentMonth) return;
    calMonth += 1;
    if (calMonth > 11) { calMonth = 0; calYear += 1; }
    render(container);
  });
  navWrap.appendChild(prevBtn);
  navWrap.appendChild(nextBtn);
  calHead.appendChild(month);
  calHead.appendChild(navWrap);
  cal.appendChild(calHead);

  const grid = document.createElement('div');
  grid.className = 'cal-grid';
  ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].forEach(d => {
    const el = document.createElement('div');
    el.className = 'dow';
    el.textContent = d;
    grid.appendChild(el);
  });

  const offset = monthStartOffset(calYear, calMonth);
  const totalDays = daysInMonth(calYear, calMonth);
  for (let i = 0; i < offset; i++) {
    const blank = document.createElement('div');
    blank.className = 'day blank';
    grid.appendChild(blank);
  }
  for (let d = 1; d <= totalDays; d++) {
    const dateStr = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const cell = document.createElement('div');
    cell.className = `day${dateStr === today ? ' today' : ''}`;
    cell.textContent = String(d);
    if (dateStr <= today) {
      const status = dayLogStatus(dateStr, entries);
      if (status.logged) {
        const dot = document.createElement('div');
        dot.className = `dot${status.full ? ' full' : ''}`;
        cell.appendChild(dot);
      }
    }
    grid.appendChild(cell);
  }
  cal.appendChild(grid);

  const legend = document.createElement('div');
  legend.className = 'cal-legend';
  legend.innerHTML = `
    <span><span class="lg-dot" style="background:var(--ember)"></span>Logged</span>
    <span><span class="lg-dot" style="background:var(--success)"></span>100% day</span>
  `;
  cal.appendChild(legend);

  calSection.appendChild(cal);
  container.appendChild(calSection);

  // ---------- Data (export / import) ----------
  const dataSection = document.createElement('div');
  dataSection.className = 'section';
  dataSection.innerHTML = '<div class="section-label">Data</div>';
  const actions = document.createElement('div');
  actions.className = 'data-actions';

  const exportBtn = document.createElement('button');
  exportBtn.textContent = '↓ Export backup';
  exportBtn.addEventListener('click', () => {
    downloadExport();
    showToast(container, 'Backup downloaded');
  });

  const importBtn = document.createElement('button');
  importBtn.textContent = '↑ Import backup';
  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = 'application/json';
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    try {
      await importFromFile(file);
      showToast(container, 'Backup restored');
      render(container);
    } catch (e) {
      showToast(container, `Import failed: ${e.message}`);
    }
    fileInput.value = '';
  });
  importBtn.addEventListener('click', () => fileInput.click());

  actions.appendChild(exportBtn);
  actions.appendChild(importBtn);
  actions.appendChild(fileInput);
  dataSection.appendChild(actions);
  container.appendChild(dataSection);

  const spacer = document.createElement('div');
  spacer.className = 'bottom-space';
  container.appendChild(spacer);
}
