import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOARD_COLS,
  BOARD_TOTAL_ROWS,
  PIECE_TYPES,
  createEmptyBoard,
  createBag,
  isValidPosition,
  tryRotate,
  getGhostY,
  lockPieceAndClearLines,
  getDropIntervalMs,
} from '../src/engine/tetrisEngine.js';

test('7-Bag 隨機生成器每袋必包含全部 7 種不重複方塊', () => {
  const bag = createBag();
  assert.equal(bag.length, 7);
  assert.deepEqual([...bag].sort(), [...PIECE_TYPES].sort());
});

test('SRS 靠牆旋轉應透過踢牆偏移成功旋轉且不越界', () => {
  const board = createEmptyBoard();
  const wallT = { type: 'T', rotation: 1, x: -1, y: 10 };
  // 狀態 1 為右側凸出；在 x=-1 時合法，順時針轉成狀態 2 需向右踢牆 (+1)
  assert.equal(isValidPosition(board, wallT.type, wallT.rotation, wallT.x, wallT.y), true);
  const rotated = tryRotate(board, wallT, 1);
  assert.ok(rotated);
  assert.equal(rotated.rotation, 2);
  assert.ok(rotated.x >= 0);
});

test('幽靈落點計算與鎖定消行應正確下移上方氣泡', () => {
  const board = createEmptyBoard();
  const bottomRow = BOARD_TOTAL_ROWS - 1;
  // 在最底列填滿 0..5 與 8..9，只留第 6、7 格（放 O 型方塊）
  for (let c = 0; c < BOARD_COLS; c += 1) {
    if (c !== 6 && c !== 7) {
      board[bottomRow][c] = { type: 'J', pieceId: 1 };
    }
  }
  // 倒數第二列第 0 格放一顆干擾方塊，應在消掉底列後下移至 bottomRow
  board[bottomRow - 1][0] = { type: 'L', pieceId: 2 };

  const pieceO = { type: 'O', rotation: 0, x: 5, y: 2 };
  const ghostY = getGhostY(board, pieceO);
  assert.equal(ghostY, bottomRow - 1);

  const locked = lockPieceAndClearLines(board, { ...pieceO, y: ghostY }, 3);
  assert.equal(locked.linesCleared, 1);
  assert.deepEqual(locked.clearedRows, [bottomRow]);
  assert.equal(locked.board[bottomRow][0]?.type, 'L');
  assert.equal(locked.board[bottomRow][6]?.type, 'O');
});

test('等級越高下落間隔越短且不低於下限 90ms', () => {
  assert.ok(getDropIntervalMs(1) > getDropIntervalMs(5));
  assert.equal(getDropIntervalMs(30), 90);
});
