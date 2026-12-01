import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isHealthTab, isSubTab, planLine, statRows, streakLine, techniqueGroups } from '../js/viewmodels/health.js';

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

test('stat rows say what the next point needs', () => {
  const stat = (over) => ({ from: 'test', points: 0, gained: 0, measured: true, pastPoints: null, pastBest: null, best: null, unit: 'reps', steps: [10, 20, 30], next: 10, percent: 0, ...over });
  const rows = statRows(fitness({ stats: [
    stat({ id: 'STR', name: 'Strength', points: 2, gained: 1, best: 23, next: 30, percent: 30, pastBest: 35, pastPoints: 3 }),
    stat({ id: 'COR', name: 'Core', measured: false, unit: 'seconds', steps: [60, 90] }),
    stat({ id: 'AGI', name: 'Agility', points: 3, best: 31, next: null, percent: 100 }),
    { id: 'DIS', name: 'Discipline', from: 'checks', points: 1, count: 9, next: 14, percent: 28.6, gained: null, measured: true, pastPoints: null }
  ] }));
  assert.deepEqual([rows[0].percent, rows[0].note], [30, 'Best: 23 reps · next point at 30 reps · +1 since your first test · old record: 35 reps (STR 3)']);
  assert.equal(rows[1].note, 'Not tested yet. The first point is at 60 seconds');
  assert.equal(rows[2].note, 'Best: 31 reps · every step reached');
  assert.equal(rows[3].note, '9 days so far · 5 more for the next point');
});
