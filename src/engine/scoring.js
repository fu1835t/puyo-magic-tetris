export const LINE_BASE_SCORES = {
  0: 0,
  1: 100,
  2: 300,
  3: 500,
  4: 800,
};

/**
 * 依每顆方塊鎖定事件明細計算總分與通關狀態（與 Google Apps Script 後端公式完全一致）
 * @param {Array<{linesCleared:number, softDropCells?:number, hardDropCells?:number, elapsedMs?:number}>} events
 * @param {number} passThreshold
 */
export function calculateScoreFromEvents(events = [], passThreshold = 1500) {
  let totalLines = 0;
  let combo = 0;
  let maxCombo = 0;
  let comboBonusTotal = 0;
  let dropBonusTotal = 0;
  let lineScoreTotal = 0;
  let singleCount = 0;
  let doubleCount = 0;
  let tripleCount = 0;
  let tetrisCount = 0;

  for (let i = 0; i < events.length; i += 1) {
    const ev = events[i] || {};
    const linesCleared = Number.parseInt(ev.linesCleared, 10) || 0;
    const softDropCells = Math.max(0, Number.parseInt(ev.softDropCells, 10) || 0);
    const hardDropCells = Math.max(0, Number.parseInt(ev.hardDropCells, 10) || 0);

    const currentLevel = Math.floor(totalLines / 10) + 1;
    dropBonusTotal += softDropCells * 1 + hardDropCells * 2;

    if (linesCleared > 0) {
      const base = LINE_BASE_SCORES[linesCleared] || 0;
      lineScoreTotal += base * currentLevel;

      combo += 1;
      if (combo > maxCombo) maxCombo = combo;
      if (combo >= 2) {
        comboBonusTotal += 50 * (combo - 1) * currentLevel;
      }

      if (linesCleared === 1) singleCount += 1;
      else if (linesCleared === 2) doubleCount += 1;
      else if (linesCleared === 3) tripleCount += 1;
      else if (linesCleared === 4) tetrisCount += 1;

      totalLines += linesCleared;
    } else {
      combo = 0;
    }
  }

  const score = Math.max(0, lineScoreTotal + comboBonusTotal + dropBonusTotal);
  const level = Math.floor(totalLines / 10) + 1;

  return {
    score,
    passed: score >= passThreshold,
    passThreshold,
    level,
    totalLines,
    currentCombo: combo,
    breakdown: {
      singleCount,
      doubleCount,
      tripleCount,
      tetrisCount,
      maxCombo,
      lineScoreTotal,
      comboBonusTotal,
      dropBonusTotal,
    },
  };
}
