import { test } from 'node:test';
import assert from 'node:assert/strict';
import { placeLabels } from '../js/improver/figure.js';

test('labels go to the side their dot is on, at its height, and never overlap', () => {
  const points = [
    { id: 'A', x: 100, y: 200 }, { id: 'B', x: 120, y: 210 },   // left, too close together
    { id: 'C', x: 900, y: 500 }, { id: 'D', x: 880, y: 990 }    // right, the last one near the bottom
  ];
  const at = placeLabels(points, 1000, 1000, 48);
  assert.deepEqual([at.A.side, at.B.side, at.C.side, at.D.side], ['L', 'L', 'R', 'R']);
  assert.equal(at.A.y, 200);
  assert.equal(at.B.y, 248);          // pushed down to keep the gap
  assert.equal(at.C.y, 500);
  assert.equal(at.D.y, 976);          // kept inside the figure
});

test('a column that runs off the bottom is pushed back up', () => {
  const points = [{ id: 'A', x: 10, y: 95 }, { id: 'B', x: 10, y: 96 }, { id: 'C', x: 10, y: 97 }];
  const at = placeLabels(points, 200, 100, 30);
  assert.deepEqual([at.A.y, at.B.y, at.C.y], [25, 55, 85]);
});
