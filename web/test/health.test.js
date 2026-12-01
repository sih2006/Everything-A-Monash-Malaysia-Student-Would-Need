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

test('stat rows: the bar fills towards your old record, or else towards your highest stat', () => {
  const stat = (over) => ({ from: 'test', points: 0, gained: 0, measured: true, pastPoints: null, best: null, unit: 'reps', testName: 'Push-ups in a row', how: '', why: '', ...over });
  const rows = statRows(fitness({ stats: [
    stat({ id: 'STR', name: 'Strength', points: 20, gained: 4, best: 20, pastPoints: 40 }),
    stat({ id: 'COR', name: 'Core', points: 0, measured: false, testName: 'Plank' }),
    { id: 'DIS', name: 'Discipline', from: 'checks', points: 5, gained: null, measured: true, pastPoints: null }
  ] }));
  assert.deepEqual([rows[0].percent, rows[0].note], [50, 'Best: 20 reps · +4 since your first test · old record 40']);
  assert.match(rows[1].note, /Not tested yet: record "Plank"/);
  assert.deepEqual([rows[2].percent, rows[2].note], [25, 'from the last 30 days']);   // 5 of the highest stat, 20
});
