/**
 * =========================================================================
 * 魔法氣泡俄羅斯方塊 - 獨立 Google Apps Script 後端程式碼
 * =========================================================================
 *
 * 專案規範：
 * 1. 目標試算表：「遊戲紀錄」（ID：1TVc1jughyss_74Unv2_mWedRj4iYRcmZTOZyi6AhhQ4）
 * 2. 「Tetris」工作表欄位（共 5 欄）：
 *    ID、闖關次數、最高分、第一次通關分數、最近遊玩時間
 * 3. 後端計分：接收前端方塊鎖定與消行事件明細，由後端重算分數與檢核合理性
 * 4. 通關防覆蓋保護：若同 ID 已存在「第一次通關分數」，後續遊玩不覆蓋該欄位
 * 5. 獨立部署：透過 SpreadsheetApp.openById 直接存取目標試算表，不覆蓋既有其他遊戲後端
 *
 * 部署指引：
 * 步驟一：前往 https://script.google.com/ 建立「新專案」。
 * 步驟二：將本檔案全部內容貼入 Code.gs 並儲存。
 * 步驟三：點選上方「執行」> 選擇「setupSheets」函式並執行一次（首次需授權存取試算表）。
 * 步驟四：點選右上角「部署」>「新增部署作業」：
 *         - 種類選取「網頁應用程式」
 *         - 說明：魔法氣泡俄羅斯方塊 API
 *         - 執行身分：我自己 (Me)
 *         - 誰可以存取：所有人 (Anyone)
 * 步驟五：複製部署完成獲得的「網頁應用程式網址」，填入前端 .env (GOOGLE_APP_SCRIPT_URL)。
 */

var SPREADSHEET_ID = '1TVc1jughyss_74Unv2_mWedRj4iYRcmZTOZyi6AhhQ4';
var SHEET_TETRIS = 'Tetris';

var LINE_BASE_SCORES = {
  0: 0,
  1: 100,
  2: 300,
  3: 500,
  4: 800
};

/**
 * 取得目標試算表實例（支援獨立 Apps Script 專案與試算表綁定專案）
 */
function getTargetSpreadsheet() {
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

/**
 * 處理 HTTP GET 請求（健康檢查、Top 10 排行榜、單一玩家戰績）
 */
function doGet(e) {
  try {
    var params = e ? e.parameter : {};
    var action = params.action || 'getLeaderboard';

    if (action === 'ping') {
      return sendJsonResponse({
        ok: true,
        sheet: SHEET_TETRIS,
        spreadsheetId: SPREADSHEET_ID
      });
    }

    var spreadsheet = getTargetSpreadsheet();
    var sheet = ensureTetrisSheet(spreadsheet, false);

    if (action === 'getLeaderboard') {
      var limit = parseInt(params.limit, 10) || 10;
      limit = Math.max(1, Math.min(50, limit));
      return sendJsonResponse({
        leaderboard: sheet ? buildLeaderboard(sheet, limit) : []
      });
    }

    if (action === 'getPlayerStats') {
      var userId = String(params.userId || '').trim();
      if (!userId) {
        return sendJsonResponse({ error: '使用者 ID 不可為空' });
      }
      return sendJsonResponse({
        stats: sheet ? findPlayerStats(sheet, userId) : null
      });
    }

    return sendJsonResponse({ error: '無效之操作請求：' + action });
  } catch (error) {
    return sendJsonResponse({ error: '伺服器執行錯誤：' + error.message });
  }
}

/**
 * 處理 HTTP POST 請求（接收遊玩明細、後端重算分數並寫入「Tetris」工作表）
 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return sendJsonResponse({ error: '未接收到有效之請求內文' });
    }

    var requestData = JSON.parse(e.postData.contents);
    var action = requestData.action || 'submitGame';

    if (action !== 'submitGame') {
      return sendJsonResponse({ error: '無效之操作請求：' + action });
    }

    var userId = String(requestData.userId || '').trim();
    if (!userId) {
      return sendJsonResponse({ error: '使用者 ID 不可為空' });
    }
    if (userId.length > 64) {
      return sendJsonResponse({ error: '使用者 ID 長度不可超過 64 字元' });
    }

    var events = Array.isArray(requestData.events) ? requestData.events : [];
    var durationSec = Math.max(0, Number(requestData.durationSec) || 0);
    var passThreshold = parseInt(requestData.passThreshold, 10) || 1500;

    lock.waitLock(15000);
    var result = gradeAndRecordGame(userId, events, durationSec, passThreshold);
    return sendJsonResponse(result);
  } catch (error) {
    return sendJsonResponse({ error: '處理遊戲成績時發生錯誤：' + error.message });
  } finally {
    try {
      lock.releaseLock();
    } catch (ignore) {}
  }
}

/**
 * 依前端方塊鎖定與消行明細重算成績，進行合理性檢查並寫入「Tetris」工作表
 */
function gradeAndRecordGame(userId, events, durationSec, passThreshold) {
  if (durationSec > 7200) {
    throw new Error('單局遊玩時間超出合理上限，已拒絕計分。');
  }

  var maxAllowedEvents = Math.max(300, Math.ceil((durationSec + 5) * 6));
  if (events.length > maxAllowedEvents) {
    throw new Error('回傳操作次數超出合理範圍，已拒絕計分。');
  }

  var totalLines = 0;
  var combo = 0;
  var maxCombo = 0;
  var comboBonusTotal = 0;
  var dropBonusTotal = 0;
  var lineScoreTotal = 0;
  var singleCount = 0;
  var doubleCount = 0;
  var tripleCount = 0;
  var tetrisCount = 0;
  var maxAllowedMs = (durationSec + 5) * 1000;

  for (var i = 0; i < events.length; i++) {
    var ev = events[i] || {};
    var linesCleared = parseInt(ev.linesCleared, 10);
    var softDropCells = parseInt(ev.softDropCells, 10) || 0;
    var hardDropCells = parseInt(ev.hardDropCells, 10) || 0;
    var elapsedMs = Number(ev.elapsedMs);

    if (isNaN(linesCleared) || linesCleared < 0 || linesCleared > 4) {
      throw new Error('操作明細包含無效的消行數量。');
    }
    if (softDropCells < 0 || softDropCells > 40 || hardDropCells < 0 || hardDropCells > 24) {
      throw new Error('操作明細包含異常的下落格數。');
    }
    if (!isNaN(elapsedMs) && (elapsedMs < 0 || elapsedMs > maxAllowedMs)) {
      throw new Error('操作明細包含超出單局時間範圍的時間戳記。');
    }

    var currentLevel = Math.floor(totalLines / 10) + 1;
    var dropPoints = softDropCells * 1 + hardDropCells * 2;
    dropBonusTotal += dropPoints;

    if (linesCleared > 0) {
      var base = LINE_BASE_SCORES[linesCleared] || 0;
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

  var finalScore = Math.max(0, lineScoreTotal + comboBonusTotal + dropBonusTotal);
  var finalLevel = Math.floor(totalLines / 10) + 1;
  var passed = finalScore >= passThreshold;
  var now = new Date();
  var timestamp = Utilities.formatDate(now, 'Asia/Taipei', 'yyyy/MM/dd HH:mm:ss');

  var spreadsheet = getTargetSpreadsheet();
  var sheet = ensureTetrisSheet(spreadsheet, true);
  var playerStats = recordToTetrisSheet(sheet, userId, finalScore, passed, timestamp);
  var leaderboard = buildLeaderboard(sheet, 10);

  return {
    score: finalScore,
    passed: passed,
    passThreshold: passThreshold,
    level: finalLevel,
    totalLines: totalLines,
    breakdown: {
      singleCount: singleCount,
      doubleCount: doubleCount,
      tripleCount: tripleCount,
      tetrisCount: tetrisCount,
      maxCombo: maxCombo,
      lineScoreTotal: lineScoreTotal,
      comboBonusTotal: comboBonusTotal,
      dropBonusTotal: dropBonusTotal
    },
    stats: playerStats,
    leaderboard: leaderboard
  };
}

/**
 * 寫入或更新「Tetris」工作表資料
 * 欄位順序（共 5 欄）：ID、闖關次數、最高分、第一次通關分數、最近遊玩時間
 */
function recordToTetrisSheet(sheet, userId, currentScore, isPassed, timestamp) {
  var data = sheet.getDataRange().getValues();
  var targetRowIndex = -1;

  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]).trim() === userId) {
      targetRowIndex = i + 1; // 1-based row index
      break;
    }
  }

  if (targetRowIndex === -1) {
    var firstPassScoreVal = isPassed ? currentScore : '';
    var newRow = [
      userId,            // ID
      1,                 // 闖關次數
      currentScore,      // 最高分
      firstPassScoreVal, // 第一次通關分數
      timestamp          // 最近遊玩時間
    ];

    sheet.appendRow(newRow);

    return {
      userId: userId,
      attempts: 1,
      highScore: currentScore,
      firstPassScore: firstPassScoreVal !== '' ? Number(firstPassScoreVal) : null,
      lastPlayedAt: timestamp
    };
  }

  var currentRow = data[targetRowIndex - 1];
  var prevAttempts = parseInt(currentRow[1], 10) || 0;
  var prevHighScore = parseInt(currentRow[2], 10) || 0;
  var prevFirstPassScore = currentRow[3];

  var newAttempts = prevAttempts + 1;
  var newHighScore = Math.max(prevHighScore, currentScore);

  var hasPassedBefore = (
    prevFirstPassScore !== '' &&
    prevFirstPassScore !== null &&
    prevFirstPassScore !== undefined
  );

  var finalFirstPassScore = prevFirstPassScore;
  if (!hasPassedBefore && isPassed) {
    finalFirstPassScore = currentScore;
  }

  var updatedRow = [
    userId,
    newAttempts,
    newHighScore,
    (finalFirstPassScore !== '' && finalFirstPassScore !== null && finalFirstPassScore !== undefined) ? finalFirstPassScore : '',
    timestamp
  ];

  sheet.getRange(targetRowIndex, 1, 1, 5).setValues([updatedRow]);

  return {
    userId: userId,
    attempts: newAttempts,
    highScore: newHighScore,
    firstPassScore: (finalFirstPassScore !== '' && finalFirstPassScore !== null && finalFirstPassScore !== undefined) ? Number(finalFirstPassScore) : null,
    lastPlayedAt: timestamp
  };
}

/**
 * 查詢單一玩家統計資料
 */
function findPlayerStats(sheet, userId) {
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    if (String(row[0]).trim() === userId) {
      return {
        userId: userId,
        attempts: parseInt(row[1], 10) || 0,
        highScore: parseInt(row[2], 10) || 0,
        firstPassScore: row[3] !== '' && row[3] !== null ? Number(row[3]) : null,
        lastPlayedAt: row[4] ? String(row[4]) : ''
      };
    }
  }
  return null;
}

/**
 * 建立 Top N 最高分排行榜
 */
function buildLeaderboard(sheet, limit) {
  var data = sheet.getDataRange().getValues();
  var players = [];

  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    var id = String(row[0] || '').trim();
    if (!id) continue;

    players.push({
      userId: id,
      attempts: parseInt(row[1], 10) || 0,
      highScore: parseInt(row[2], 10) || 0,
      firstPassScore: row[3] !== '' && row[3] !== null ? Number(row[3]) : null,
      lastPlayedAt: row[4] ? String(row[4]) : ''
    });
  }

  players.sort(function(a, b) {
    if (b.highScore !== a.highScore) return b.highScore - a.highScore;
    return a.attempts - b.attempts;
  });

  return players.slice(0, limit);
}

/**
 * 安全取得或建立「Tetris」工作表（絕不清空既有資料與其他工作表）
 */
function ensureTetrisSheet(spreadsheet, createIfMissing) {
  var sheet = spreadsheet.getSheetByName(SHEET_TETRIS);
  if (!sheet) {
    if (!createIfMissing) return null;
    sheet = spreadsheet.insertSheet(SHEET_TETRIS);
  }

  if (sheet.getLastRow() === 0) {
    var headers = [
      'ID',
      '闖關次數',
      '最高分',
      '第一次通關分數',
      '最近遊玩時間'
    ];
    sheet.appendRow(headers);

    var headerRange = sheet.getRange(1, 1, 1, 5);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#7c3aed');
    headerRange.setFontColor('#ffffff');
    headerRange.setHorizontalAlignment('center');

    sheet.setColumnWidth(1, 150);
    sheet.setColumnWidth(2, 110);
    sheet.setColumnWidth(3, 110);
    sheet.setColumnWidth(4, 150);
    sheet.setColumnWidth(5, 190);

    sheet.setFrozenRows(1);
  }

  return sheet;
}

/**
 * 手動執行：安全初始化「Tetris」工作表
 */
function setupSheets() {
  var spreadsheet = getTargetSpreadsheet();
  ensureTetrisSheet(spreadsheet, true);
  Logger.log('「' + SHEET_TETRIS + '」工作表已確認並設置完成。');
}

/**
 * 輔助函式：產生 JSON 回應
 */
function sendJsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
