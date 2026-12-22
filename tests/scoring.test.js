import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateScoreFromEvents } from '../src/engine/scoring.js';

test('計算單、雙、三、四行消除與下落加分', () => {
  const events = [
    { linesCleared: 1, softDropCells: 4, hardDropCells: 5 },  // 100*1 + 4 + 10 = 114
    { linesCleared: 4, softDropCells: 0, hardDropCells: 10 }, // 800*1 + 50*(2-1)*1 + 20 = 870
    { linesCleared: 0, softDropCells: 2, hardDropCells: 3 },  // reset combo, +8
    { linesCleared: 2, softDropCells: 0, hardDropCells: 0 },  // 300*1 = 300
  ];

  const res = calculateScoreFromEvents(events, 1500);
  assert.equal(res.score, 1292);
  assert.equal(res.passed, false);
  assert.equal(res.totalLines, 7);
  assert.equal(res.level, 1);
  assert.equal(res.breakdown.singleCount, 1);
  assert.equal(res.breakdown.doubleCount, 1);
  assert.equal(res.breakdown.tetrisCount, 1);
  assert.equal(res.breakdown.maxCombo, 2);
});

test('累積超過 10 行後應正確升級並套用等級倍率，達標 1500 分即通關', () => {
  const events = [
    { linesCleared: 4, softDropCells: 0, hardDropCells: 0 }, // Lv1: 800
    { linesCleared: 4, softDropCells: 0, hardDropCells: 0 }, // Lv1: 800 + 50 = 850 (totalLines -> 8)
    { linesCleared: 3, softDropCells: 0, hardDropCells: 0 }, // Lv1: 500 + 100 = 600 (totalLines -> 11, Lv -> 2)
    { linesCleared: 1, softDropCells: 0, hardDropCells: 0 }, // Lv2: 100*2 + 50*3*2 = 500
  ];

  const res = calculateScoreFromEvents(events, 1500);
  assert.equal(res.totalLines, 12);
  assert.equal(res.level, 2);
  assert.equal(res.score, 800 + 850 + 600 + 500);
  assert.equal(res.passed, true);
});
