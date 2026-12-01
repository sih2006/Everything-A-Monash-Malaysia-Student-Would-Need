import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkLine, isHealthTab, isSubTab, planLine, statRows, streakLine, techniqueGroups } from '../js/viewmodels/health.js';

const fitness = (over = {}) => ({
  plan: { state: 'during', session: 'legs', week: 1, dayNumber: 3, daysToStart: 0 },
  progress: { done: 2, of: 28, percent: 7 }, streak: 2, missedYesterday: false, stats: [], ...over
});

test('tabs: four main tabs, and small tabs only inside Physical and Mental', () => {
  assert.deepEqual([isHealthTab('stats'), isHealthTab('kitchen')], [true, false]);
  assert.deepEqual([isSubTab('physical', 'gear'), isSubTab('mental', 'gear'), isSubTab('stats', 'plan')], [true, false, false]);
});

test('the plan line says where you are, before, during and after the four weeks', () => {
  assert.equal(planLine(fitness()).title, 'Day 3 of 28 · Week 1');
  assert.match(planLine(fitness()).text, /legs day\. 2 days trained/);
  assert.equal(planLine(fitness({ plan: { state: 'before', session: 'upper', daysToStart: 1 } })).title, 'Starts in 1 day');
  assert.equal(planLine(fitness({ plan: { state: 'not set', session: 'light' } })).title, 'No start day yet');
  assert.equal(planLine(fitness({ plan: { state: 'after', session: 'legs' } })).tone, 'good');
});

test('the streak line: a count, a nudge to start, or never miss twice', () => {
  assert.deepEqual(streakLine(fitness()), { text: '2 days in a row.', tone: 'good' });
  assert.equal(streakLine(fitness({ streak: 0 })).tone, '');
  assert.equal(streakLine(fitness({ streak: 0, missedYesterday: true })).tone, 'warn');
});

test('techniques come in their groups, with missing equipment and where the plan uses them', () => {
  const guide = {
    groups: { physical: ['Legs', 'Core'], mental: ['Habits'] },
    sessions: { legs: { name: 'Legs', items: [{ technique: 'split-squat' }] } },
    abs: { name: 'Ab circuit', items: [{ technique: 'plank' }] },
    flexibility: { name: 'Flexibility', items: [] },
    checks: [{ id: 'abs', technique: 'plank' }, { id: 'main', technique: null }],
    techniques: [
      { id: 'split-squat', area: 'physical', group: 'Legs', needs: ['Sturdy chair'] },
      { id: 'plank', area: 'physical', group: 'Core', needs: ['Yoga mat'] },
      { id: 'never-miss-twice', area: 'mental', group: 'Habits', needs: [] }
    ]
  };
  const groups = techniqueGroups(guide, 'physical', ['Yoga mat']);
  assert.deepEqual(groups.map((g) => g.group), ['Legs', 'Core']);
  assert.deepEqual(groups[0].techniques[0].missing, ['Sturdy chair']);
  assert.deepEqual(groups[1].techniques[0].usedIn, ['Ab circuit', 'Daily check list']);
  assert.deepEqual(techniqueGroups(guide, 'mental').map((g) => g.techniques.length), [1]);
});

test('stat rows: a rating from 1 to 99, what it came from, and what you should manage at your best', () => {
  const t = (id, name, unit, pastBest = null, pastRating = null) => ({ id, name, unit, needs: [], pastBest, pastRating });
  const rows = statRows(fitness({ stats: [
    { id: 'STR', name: 'Strength', from: 'test', rating: 25, measured: true, change: 3, now: 27, sources: [{ id: 'pushups', name: 'Push-ups in a row', unit: 'reps', value: 20 }],
      aims: [{ text: 'do 25 push-ups in a row' }], tests: [t('pushups', 'Push-ups in a row', 'reps', 35, 36)] },
    { id: 'COR', name: 'Core', from: 'test', rating: null, measured: false, change: null, now: null, sources: [],
      aims: [{ text: 'hold a plank for 55 seconds' }], tests: [t('plank', 'Plank', 'seconds')] },
    { id: 'DIS', name: 'Discipline', from: 'checks', rating: 10, measured: true, change: null, now: null, count: 9, nextDays: { rating: 20, days: 5 }, sources: [], aims: [], tests: [] }
  ] }));
  assert.deepEqual([rows[0].percent, rows[0].note], [25, 'Push-ups in a row: 20 reps · old record 35 reps = 36 · a check today would give 27']);
  assert.equal(rows[0].aim, 'At STR 25 you should be able to do 25 push-ups in a row if you give it everything.');
  assert.deepEqual([rows[1].note, rows[1].aim], ['Not rated yet', 'At your level, your first test should reach: hold a plank for 55 seconds.']);
  assert.deepEqual([rows[2].note, rows[2].aim], ['9 days in the last year · 5 more for 20', '']);
});

test('the check line: none yet, today, or how many days away', () => {
  const at = (check) => checkLine(fitness({ check }));
  assert.equal(at({ next: null }).title, 'No stat checks yet');
  assert.equal(at({ next: '2026-12-07', today: true, grace: 2 }).tone, 'warn');
  assert.equal(at({ next: '2026-12-07', today: false, inDays: 5, provisional: true }).title, 'First stat check in 5 days');
  assert.equal(at({ next: '2026-12-21', today: false, inDays: 1, provisional: false, number: 1 }).title, 'Next stat check tomorrow');
});
