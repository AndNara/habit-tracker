// Authoritative habit seed data — from PRD §4. Do not invent additional habits.
export const HABITS = [
  {
    id: 'kettlebell',
    label: 'Kettlebell training',
    meta: '30 min',
    why: 'Strength is the foundation — it also improves sleep and mood.',
    type: 'boolean',
    weeklyTarget: 5,
    color: 'kettlebell',
    icon: '\u{1F3CB}',
    reflection: 'What got in the way of your kettlebell sessions this week?',
  },
  {
    id: 'deepwork_done',
    label: 'Deep-work block',
    meta: '60–90 min',
    why: 'One protected block beats a day of fragmented attention.',
    type: 'boolean',
    weeklyTarget: 5,
    color: 'deepwork',
    icon: '◆',
    reflection: 'What made it hard to protect a deep-work block this week?',
  },
  {
    id: 'deepwork_focus',
    label: 'Deep-work focus rating',
    meta: 'Quality of the block',
    why: 'Tracks quality, not just completion, of the deep-work block.',
    type: 'rating',
    dependsOn: 'deepwork_done',
    weeklyTarget: null,
    color: 'deepwork',
    reflection: null,
  },
  {
    id: 'lights_out',
    label: 'Lights out before 23:00',
    meta: 'Sleep timing',
    why: 'Sleep timing matters as much as duration for recovery.',
    type: 'boolean',
    weeklyTarget: 5,
    color: 'sleep',
    icon: '\u{1F319}',
    reflection: 'What kept you up past 23:00 most nights this week?',
  },
  {
    id: 'no_phone',
    label: 'No phone in bed',
    meta: 'Every night',
    why: 'Protects sleep onset and gives your brain a real off-switch.',
    type: 'boolean',
    weeklyTarget: 7,
    color: 'nophone',
    icon: '\u{1F4F5}',
    reflection: 'What pulled your phone into bed with you this week?',
  },
  {
    id: 'protein_meals',
    label: '2–3 protein-rich meals',
    meta: 'Per day',
    why: 'Steady protein supports training recovery and keeps energy stable.',
    type: 'boolean',
    weeklyTarget: 5,
    color: 'nutrition',
    icon: '◎',
    reflection: 'What made it hard to get enough protein-rich meals this week?',
  },
  {
    id: 'sleep_quality',
    label: 'Sleep quality',
    meta: 'How rested you felt',
    why: 'A quick pulse-check catches fatigue before it becomes burnout.',
    type: 'rating',
    weeklyTarget: null,
    color: 'sleep',
    reflection: 'What dragged your sleep quality down this week?',
  },
  {
    id: 'family_time',
    label: 'Family / wind-down time',
    meta: 'Daily',
    why: 'Keeps the whole system sustainable, not just the training.',
    type: 'boolean',
    weeklyTarget: 5,
    color: 'family',
    icon: '\u{1F46A}',
    reflection: 'What crowded out family / wind-down time this week?',
  },
];

export const HABIT_MAP = Object.fromEntries(HABITS.map(h => [h.id, h]));

// The 7 "daily habit entries" the PRD counts toward "logged today" progress.
// deepwork_focus is a conditional bonus field, not part of the 7.
export const CORE_HABIT_IDS = HABITS.filter(h => h.id !== 'deepwork_focus').map(h => h.id);

// Boolean habits that count toward "100% of the day's checkbox habits" on the calendar.
export const CHECKBOX_HABIT_IDS = HABITS.filter(h => h.type === 'boolean').map(h => h.id);

export const RATING_HABIT_IDS = HABITS.filter(h => h.type === 'rating').map(h => h.id);
