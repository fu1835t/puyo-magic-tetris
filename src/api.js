import config from './config';
import { calculateScoreFromEvents } from './engine/scoring';

const MOCK_DB_KEY = 'puyo_magic_tetris_mock_records';

export function isUsingMock() {
  const url = config.GOOGLE_APP_SCRIPT_URL;
  return !url || url.includes('YOUR_SCRIPT_ID');
}

function readMockDb() {
  try {
    const raw = localStorage.getItem(MOCK_DB_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeMockDb(db) {
  try {
    localStorage.setItem(MOCK_DB_KEY, JSON.stringify(db));
  } catch (err) {
    console.warn('寫入本機模擬資料庫失敗:', err);
  }
}

function formatNowTaipei() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}/${pad(now.getMonth() + 1)}/${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

function buildMockLeaderboard(db, limit = 10) {
  return Object.values(db)
    .sort((a, b) => {
      if (b.highScore !== a.highScore) return b.highScore - a.highScore;
      return a.attempts - b.attempts;
    })
    .slice(0, limit);
}

function submitLocalMock(userId, events) {
  const graded = calculateScoreFromEvents(events, config.PASS_THRESHOLD);
  const db = readMockDb();
  const timestamp = formatNowTaipei();

  const existing = db[userId] || {
    userId,
    attempts: 0,
    highScore: 0,
    firstPassScore: null,
    lastPlayedAt: timestamp,
  };

  existing.attempts += 1;
  existing.highScore = Math.max(existing.highScore, graded.score);
  existing.lastPlayedAt = timestamp;

  if (existing.firstPassScore === null && graded.passed) {
    existing.firstPassScore = graded.score;
  }

  db[userId] = existing;
  writeMockDb(db);

  return {
    ...graded,
    stats: existing,
    leaderboard: buildMockLeaderboard(db, 10),
    isMock: true,
  };
}

/**
 * 將本局方塊鎖定與消行明細送交 Google Apps Script 計算成績並寫入「Tetris」工作表
 */
export async function submitGameResult(userId, events, durationSec) {
  if (isUsingMock()) {
    return submitLocalMock(userId, events);
  }

  const payload = {
    action: 'submitGame',
    userId,
    events,
    durationSec: Math.max(0, Math.round(durationSec)),
    passThreshold: config.PASS_THRESHOLD,
  };

  try {
    const response = await fetch(config.GOOGLE_APP_SCRIPT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`伺服器結算錯誤（HTTP ${response.status}）`);
    }

    const data = await response.json();
    if (data.error) {
      throw new Error(data.error);
    }

    return {
      ...data,
      isMock: false,
    };
  } catch (err) {
    console.warn('送出至 Google Apps Script 失敗，改以本機模擬模式結算:', err);
    const fallback = submitLocalMock(userId, events);
    fallback.fallbackReason = err.message;
    return fallback;
  }
}

/**
 * 查詢 Top 10 最高分排行榜
 */
export async function fetchLeaderboard(limit = 10) {
  if (isUsingMock()) {
    return {
      leaderboard: buildMockLeaderboard(readMockDb(), limit),
      isMock: true,
    };
  }

  const endpoint = `${config.GOOGLE_APP_SCRIPT_URL}?action=getLeaderboard&limit=${limit}`;
  try {
    const response = await fetch(endpoint, {
      method: 'GET',
      mode: 'cors',
    });

    if (!response.ok) {
      throw new Error(`讀取排行榜失敗（HTTP ${response.status}）`);
    }

    const data = await response.json();
    if (data.error) {
      throw new Error(data.error);
    }

    return {
      leaderboard: Array.isArray(data.leaderboard) ? data.leaderboard : [],
      isMock: false,
    };
  } catch (err) {
    console.warn('無法自 Google Apps Script 讀取排行榜，切換至本機資料:', err);
    return {
      leaderboard: buildMockLeaderboard(readMockDb(), limit),
      isMock: true,
      fallbackReason: err.message,
    };
  }
}

/**
 * 查詢單一玩家戰績
 */
export async function fetchPlayerStats(userId) {
  const cleanId = String(userId || '').trim();
  if (!cleanId) return { stats: null, isMock: isUsingMock() };

  if (isUsingMock()) {
    const db = readMockDb();
    return {
      stats: db[cleanId] || null,
      isMock: true,
    };
  }

  const endpoint = `${config.GOOGLE_APP_SCRIPT_URL}?action=getPlayerStats&userId=${encodeURIComponent(cleanId)}`;
  try {
    const response = await fetch(endpoint, {
      method: 'GET',
      mode: 'cors',
    });

    if (!response.ok) {
      throw new Error(`查詢戰績失敗（HTTP ${response.status}）`);
    }

    const data = await response.json();
    if (data.error) {
      throw new Error(data.error);
    }

    return {
      stats: data.stats || null,
      isMock: false,
    };
  } catch (err) {
    console.warn('查詢雲端戰績失敗，切換至本機資料:', err);
    const db = readMockDb();
    return {
      stats: db[cleanId] || null,
      isMock: true,
      fallbackReason: err.message,
    };
  }
}
