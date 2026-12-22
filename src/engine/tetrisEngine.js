export const BOARD_COLS = 10;
export const BOARD_VISIBLE_ROWS = 20;
export const BOARD_BUFFER_ROWS = 2;
export const BOARD_TOTAL_ROWS = BOARD_VISIBLE_ROWS + BOARD_BUFFER_ROWS;

export const PIECE_TYPES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

/**
 * 7 種魔法氣泡方塊定義（含果凍主色、高光色、邊框色與 SRS 4 向矩陣）
 */
export const TETROMINOES = {
  I: {
    name: '青空氣泡',
    bubbleColor: '#22d3ee',
    highlight: '#cffafe',
    shadow: '#0891b2',
    border: '#0e7490',
    shapes: [
      [
        [0, 0, 0, 0],
        [1, 1, 1, 1],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ],
      [
        [0, 0, 1, 0],
        [0, 0, 1, 0],
        [0, 0, 1, 0],
        [0, 0, 1, 0],
      ],
      [
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [1, 1, 1, 1],
        [0, 0, 0, 0],
      ],
      [
        [0, 1, 0, 0],
        [0, 1, 0, 0],
        [0, 1, 0, 0],
        [0, 1, 0, 0],
      ],
    ],
  },
  O: {
    name: '檸檬氣泡',
    bubbleColor: '#facc15',
    highlight: '#fef9c3',
    shadow: '#ca8a04',
    border: '#a16207',
    shapes: [
      [
        [0, 1, 1, 0],
        [0, 1, 1, 0],
        [0, 0, 0, 0],
      ],
      [
        [0, 1, 1, 0],
        [0, 1, 1, 0],
        [0, 0, 0, 0],
      ],
      [
        [0, 1, 1, 0],
        [0, 1, 1, 0],
        [0, 0, 0, 0],
      ],
      [
        [0, 1, 1, 0],
        [0, 1, 1, 0],
        [0, 0, 0, 0],
      ],
    ],
  },
  T: {
    name: '紫葡氣泡',
    bubbleColor: '#c084fc',
    highlight: '#f3e8ff',
    shadow: '#9333ea',
    border: '#7e22ce',
    shapes: [
      [
        [0, 1, 0],
        [1, 1, 1],
        [0, 0, 0],
      ],
      [
        [0, 1, 0],
        [0, 1, 1],
        [0, 1, 0],
      ],
      [
        [0, 0, 0],
        [1, 1, 1],
        [0, 1, 0],
      ],
      [
        [0, 1, 0],
        [1, 1, 0],
        [0, 1, 0],
      ],
    ],
  },
  S: {
    name: '青蘋氣泡',
    bubbleColor: '#4ade80',
    highlight: '#dcfce7',
    shadow: '#16a34a',
    border: '#15803d',
    shapes: [
      [
        [0, 1, 1],
        [1, 1, 0],
        [0, 0, 0],
      ],
      [
        [0, 1, 0],
        [0, 1, 1],
        [0, 0, 1],
      ],
      [
        [0, 0, 0],
        [0, 1, 1],
        [1, 1, 0],
      ],
      [
        [1, 0, 0],
        [1, 1, 0],
        [0, 1, 0],
      ],
    ],
  },
  Z: {
    name: '草莓氣泡',
    bubbleColor: '#fb7185',
    highlight: '#ffe4e6',
    shadow: '#e11d48',
    border: '#be123c',
    shapes: [
      [
        [1, 1, 0],
        [0, 1, 1],
        [0, 0, 0],
      ],
      [
        [0, 0, 1],
        [0, 1, 1],
        [0, 1, 0],
      ],
      [
        [0, 0, 0],
        [1, 1, 0],
        [0, 1, 1],
      ],
      [
        [0, 1, 0],
        [1, 1, 0],
        [1, 0, 0],
      ],
    ],
  },
  J: {
    name: '藍莓氣泡',
    bubbleColor: '#60a5fa',
    highlight: '#dbeafe',
    shadow: '#2563eb',
    border: '#1d4ed8',
    shapes: [
      [
        [1, 0, 0],
        [1, 1, 1],
        [0, 0, 0],
      ],
      [
        [0, 1, 1],
        [0, 1, 0],
        [0, 1, 0],
      ],
      [
        [0, 0, 0],
        [1, 1, 1],
        [0, 0, 1],
      ],
      [
        [0, 1, 0],
        [0, 1, 0],
        [1, 1, 0],
      ],
    ],
  },
  L: {
    name: '蜜橘氣泡',
    bubbleColor: '#fb923c',
    highlight: '#ffedd5',
    shadow: '#ea580c',
    border: '#c2410c',
    shapes: [
      [
        [0, 0, 1],
        [1, 1, 1],
        [0, 0, 0],
      ],
      [
        [0, 1, 0],
        [0, 1, 0],
        [0, 1, 1],
      ],
      [
        [0, 0, 0],
        [1, 1, 1],
        [1, 0, 0],
      ],
      [
        [1, 1, 0],
        [0, 1, 0],
        [0, 1, 0],
      ],
    ],
  },
};

// SRS 標準踢牆偏移表（y 軸向下為正，故與數學直角座標系相反）
const JLSTZ_KICKS = {
  '0->1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '1->0': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '1->2': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '2->1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '2->3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '3->2': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '3->0': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '0->3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
};

const I_KICKS = {
  '0->1': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  '1->0': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  '1->2': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
  '2->1': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  '2->3': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  '3->2': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  '3->0': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  '0->3': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
};

export function createEmptyBoard() {
  return Array.from({ length: BOARD_TOTAL_ROWS }, () => Array(BOARD_COLS).fill(null));
}

export function createBag() {
  const bag = [...PIECE_TYPES];
  for (let i = bag.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

export function ensureQueue(queue, minLength = 5) {
  const nextQueue = [...queue];
  while (nextQueue.length < minLength) {
    nextQueue.push(...createBag());
  }
  return nextQueue;
}

export function getShapeMatrix(type, rotation = 0) {
  const def = TETROMINOES[type];
  const idx = ((rotation % 4) + 4) % 4;
  return def.shapes[idx];
}

export function spawnPiece(type) {
  return {
    type,
    rotation: 0,
    x: 3,
    y: type === 'I' ? 0 : 1,
  };
}

export function isValidPosition(board, type, rotation, posX, posY) {
  const shape = getShapeMatrix(type, rotation);
  for (let r = 0; r < shape.length; r += 1) {
    for (let c = 0; c < shape[r].length; c += 1) {
      if (!shape[r][c]) continue;
      const x = posX + c;
      const y = posY + r;
      if (x < 0 || x >= BOARD_COLS || y >= BOARD_TOTAL_ROWS) {
        return false;
      }
      if (y >= 0 && board[y][x] !== null) {
        return false;
      }
    }
  }
  return true;
}

export function tryMove(board, piece, dx, dy) {
  if (isValidPosition(board, piece.type, piece.rotation, piece.x + dx, piece.y + dy)) {
    return {
      ...piece,
      x: piece.x + dx,
      y: piece.y + dy,
    };
  }
  return null;
}

export function tryRotate(board, piece, direction = 1) {
  const from = piece.rotation;
  const to = ((from + direction) % 4 + 4) % 4;

  if (piece.type === 'O') {
    return { ...piece, rotation: to };
  }

  const key = `${from}->${to}`;
  const kicks = piece.type === 'I' ? I_KICKS[key] : JLSTZ_KICKS[key];
  if (!kicks) return null;

  for (let i = 0; i < kicks.length; i += 1) {
    const [dx, dy] = kicks[i];
    if (isValidPosition(board, piece.type, to, piece.x + dx, piece.y + dy)) {
      return {
        ...piece,
        rotation: to,
        x: piece.x + dx,
        y: piece.y + dy,
      };
    }
  }
  return null;
}

export function getGhostY(board, piece) {
  let y = piece.y;
  while (isValidPosition(board, piece.type, piece.rotation, piece.x, y + 1)) {
    y += 1;
  }
  return y;
}

export function lockPieceAndClearLines(board, piece, pieceId = 1) {
  const nextBoard = board.map((row) => [...row]);
  const shape = getShapeMatrix(piece.type, piece.rotation);
  let hasVisibleCell = false;

  for (let r = 0; r < shape.length; r += 1) {
    for (let c = 0; c < shape[r].length; c += 1) {
      if (!shape[r][c]) continue;
      const x = piece.x + c;
      const y = piece.y + r;
      if (y >= BOARD_BUFFER_ROWS) {
        hasVisibleCell = true;
      }
      if (y >= 0 && y < BOARD_TOTAL_ROWS && x >= 0 && x < BOARD_COLS) {
        nextBoard[y][x] = {
          type: piece.type,
          pieceId,
        };
      }
    }
  }

  const clearedRows = [];
  const survivingRows = [];

  for (let r = 0; r < BOARD_TOTAL_ROWS; r += 1) {
    const isFull = nextBoard[r].every((cell) => cell !== null);
    if (isFull) {
      clearedRows.push(r);
    } else {
      survivingRows.push(nextBoard[r]);
    }
  }

  while (survivingRows.length < BOARD_TOTAL_ROWS) {
    survivingRows.unshift(Array(BOARD_COLS).fill(null));
  }

  return {
    board: survivingRows,
    clearedRows,
    linesCleared: clearedRows.length,
    toppedOut: !hasVisibleCell && clearedRows.length === 0,
  };
}

export function getDropIntervalMs(level = 1) {
  return Math.max(90, Math.round(820 * Math.pow(0.84, Math.max(0, level - 1))));
}
