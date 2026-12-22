import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  BOARD_COLS,
  BOARD_BUFFER_ROWS,
  BOARD_TOTAL_ROWS,
  BOARD_VISIBLE_ROWS,
  TETROMINOES,
  createEmptyBoard,
  ensureQueue,
  spawnPiece,
  getShapeMatrix,
  isValidPosition,
  tryMove,
  tryRotate,
  getGhostY,
  lockPieceAndClearLines,
  getDropIntervalMs,
} from '../engine/tetrisEngine';
import { calculateScoreFromEvents } from '../engine/scoring';
import config from '../config';
import soundEngine from '../sound';
import { BubbleCell, PiecePreview } from './BubbleCell';
import { MagicMascot } from './MagicMascot';

const LOCK_DELAY_MS = 500;
const MAX_LOCK_RESETS = 15;

export function GameBoard({ userId, onFinishGame, onQuitToHome }) {
  const gameRef = useRef(null);
  const rafRef = useRef(null);
  const lastFrameRef = useRef(0);
  const dropAccRef = useRef(0);
  const lockTimerRef = useRef(0);
  const lockResetsRef = useRef(0);
  const softDropRef = useRef(0);
  const particleIdRef = useRef(1);
  const passedAnnouncedRef = useRef(false);

  const [, setRenderTick] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [sfxMuted, setSfxMuted] = useState(false);
  const [bgmMuted, setBgmMuted] = useState(false);
  const [bannerText, setBannerText] = useState('');
  const [passToast, setPassToast] = useState(false);
  const [particles, setParticles] = useState([]);

  const initGameState = useCallback(() => {
    const initialQueue = ensureQueue([], 7);
    const firstType = initialQueue.shift();
    const activePiece = spawnPiece(firstType);

    gameRef.current = {
      board: createEmptyBoard(),
      activePiece,
      queue: ensureQueue(initialQueue, 6),
      holdType: null,
      holdUsed: false,
      events: [],
      pieceIdCounter: 1,
      startTimeMs: performance.now(),
      isOver: false,
      stats: calculateScoreFromEvents([], config.PASS_THRESHOLD),
    };
    dropAccRef.current = 0;
    lockTimerRef.current = 0;
    lockResetsRef.current = 0;
    softDropRef.current = 0;
    passedAnnouncedRef.current = false;
    setBannerText('');
    setPassToast(false);
    setParticles([]);
    setRenderTick((t) => t + 1);
  }, []);

  useEffect(() => {
    initGameState();
    soundEngine.startBgm();
    return () => {
      soundEngine.stopBgm();
    };
  }, [initGameState]);

  const spawnClearParticles = useCallback((clearedRows, snapshotBoard) => {
    const newParticles = [];
    clearedRows.forEach((rowIdx) => {
      const visibleRow = rowIdx - BOARD_BUFFER_ROWS;
      if (visibleRow < 0) return;
      for (let c = 0; c < BOARD_COLS; c += 1) {
        const cell = snapshotBoard[rowIdx][c];
        const color = cell && TETROMINOES[cell.type] ? TETROMINOES[cell.type].bubbleColor : '#f472b6';
        newParticles.push({
          id: particleIdRef.current++,
          row: visibleRow,
          col: c,
          color,
        });
      }
    });
    if (newParticles.length > 0) {
      setParticles((prev) => [...prev, ...newParticles]);
      window.setTimeout(() => {
        const ids = new Set(newParticles.map((p) => p.id));
        setParticles((prev) => prev.filter((p) => !ids.has(p.id)));
      }, 520);
    }
  }, []);

  const triggerEndGame = useCallback(() => {
    const g = gameRef.current;
    if (!g || g.isOver) return;
    g.isOver = true;
    soundEngine.stopBgm();
    soundEngine.playGameOver();
    const durationSec = Math.max(1, Math.round((performance.now() - g.startTimeMs) / 1000));
    setRenderTick((t) => t + 1);
    onFinishGame({
      events: [...g.events],
      durationSec,
      localSummary: g.stats,
    });
  }, [onFinishGame]);

  const commitLock = useCallback(
    (hardDropCells = 0) => {
      const g = gameRef.current;
      if (!g || g.isOver) return;

      const snapshotBoard = g.board.map((row) => [...row]);
      const piece = g.activePiece;
      g.pieceIdCounter += 1;

      const result = lockPieceAndClearLines(g.board, piece, g.pieceIdCounter);
      const elapsedMs = Math.max(0, Math.round(performance.now() - g.startTimeMs));

      g.events.push({
        linesCleared: result.linesCleared,
        softDropCells: softDropRef.current,
        hardDropCells,
        elapsedMs,
      });

      softDropRef.current = 0;
      dropAccRef.current = 0;
      lockTimerRef.current = 0;
      lockResetsRef.current = 0;
      g.board = result.board;
      g.stats = calculateScoreFromEvents(g.events, config.PASS_THRESHOLD);

      if (result.linesCleared > 0) {
        spawnClearParticles(result.clearedRows, snapshotBoard);
        soundEngine.playClear(result.linesCleared, g.stats.currentCombo);
        const labelByLines = { 1: 'Single', 2: 'Double!', 3: 'Triple!!', 4: 'TETRIS!!' };
        const comboText = g.stats.currentCombo >= 2 ? ` · ${g.stats.currentCombo} Chain!` : '';
        setBannerText(`${labelByLines[result.linesCleared] || 'Clear!'}${comboText}`);
        window.setTimeout(() => {
          setBannerText('');
        }, 1200);
      } else if (hardDropCells > 0) {
        soundEngine.playHardDrop();
      } else {
        soundEngine.playLock();
      }

      if (!passedAnnouncedRef.current && g.stats.passed) {
        passedAnnouncedRef.current = true;
        soundEngine.playPass();
        setPassToast(true);
        window.setTimeout(() => setPassToast(false), 3200);
      }

      // 產生下一顆方塊
      const queue = ensureQueue(g.queue, 6);
      const nextType = queue.shift();
      const nextPiece = spawnPiece(nextType);
      g.queue = ensureQueue(queue, 5);
      g.holdUsed = false;

      if (
        result.toppedOut ||
        !isValidPosition(g.board, nextPiece.type, nextPiece.rotation, nextPiece.x, nextPiece.y)
      ) {
        g.activePiece = nextPiece;
        triggerEndGame();
        return;
      }

      g.activePiece = nextPiece;
      setRenderTick((t) => t + 1);
    },
    [spawnClearParticles, triggerEndGame]
  );

  const handleMove = useCallback(
    (dx) => {
      const g = gameRef.current;
      if (!g || g.isOver || isPaused) return;
      const moved = tryMove(g.board, g.activePiece, dx, 0);
      if (moved) {
        g.activePiece = moved;
        soundEngine.playMove();
        if (
          !isValidPosition(g.board, moved.type, moved.rotation, moved.x, moved.y + 1) &&
          lockResetsRef.current < MAX_LOCK_RESETS
        ) {
          lockTimerRef.current = 0;
          lockResetsRef.current += 1;
        }
        setRenderTick((t) => t + 1);
      }
    },
    [isPaused]
  );

  const handleSoftDrop = useCallback(() => {
    const g = gameRef.current;
    if (!g || g.isOver || isPaused) return;
    const moved = tryMove(g.board, g.activePiece, 0, 1);
    if (moved) {
      g.activePiece = moved;
      softDropRef.current += 1;
      dropAccRef.current = 0;
      setRenderTick((t) => t + 1);
    } else {
      commitLock(0);
    }
  }, [commitLock, isPaused]);

  const handleHardDrop = useCallback(() => {
    const g = gameRef.current;
    if (!g || g.isOver || isPaused) return;
    const ghostY = getGhostY(g.board, g.activePiece);
    const distance = Math.max(0, ghostY - g.activePiece.y);
    g.activePiece = {
      ...g.activePiece,
      y: ghostY,
    };
    commitLock(distance);
  }, [commitLock, isPaused]);

  const handleRotate = useCallback(
    (dir = 1) => {
      const g = gameRef.current;
      if (!g || g.isOver || isPaused) return;
      const rotated = tryRotate(g.board, g.activePiece, dir);
      if (rotated) {
        g.activePiece = rotated;
        soundEngine.playRotate();
        if (
          !isValidPosition(g.board, rotated.type, rotated.rotation, rotated.x, rotated.y + 1) &&
          lockResetsRef.current < MAX_LOCK_RESETS
        ) {
          lockTimerRef.current = 0;
          lockResetsRef.current += 1;
        }
        setRenderTick((t) => t + 1);
      }
    },
    [isPaused]
  );

  const handleHold = useCallback(() => {
    const g = gameRef.current;
    if (!g || g.isOver || isPaused || g.holdUsed) return;

    const currentType = g.activePiece.type;
    let nextPiece;
    if (g.holdType) {
      nextPiece = spawnPiece(g.holdType);
      g.holdType = currentType;
    } else {
      g.holdType = currentType;
      const queue = ensureQueue(g.queue, 6);
      const nextType = queue.shift();
      g.queue = ensureQueue(queue, 5);
      nextPiece = spawnPiece(nextType);
    }

    if (!isValidPosition(g.board, nextPiece.type, nextPiece.rotation, nextPiece.x, nextPiece.y)) {
      return;
    }

    g.activePiece = nextPiece;
    g.holdUsed = true;
    softDropRef.current = 0;
    dropAccRef.current = 0;
    lockTimerRef.current = 0;
    lockResetsRef.current = 0;
    soundEngine.playHold();
    setRenderTick((t) => t + 1);
  }, [isPaused]);

  const togglePause = useCallback(() => {
    setIsPaused((prev) => {
      const next = !prev;
      if (next) {
        soundEngine.stopBgm();
      } else if (!bgmMuted) {
        soundEngine.startBgm();
      }
      return next;
    });
  }, [bgmMuted]);

  // 主遊戲迴圈（Gravity + Lock Delay）
  useEffect(() => {
    lastFrameRef.current = performance.now();

    const tick = (now) => {
      const dt = Math.min(100, Math.max(0, now - lastFrameRef.current));
      lastFrameRef.current = now;

      const g = gameRef.current;
      if (g && !g.isOver && !isPaused) {
        const piece = g.activePiece;
        const canFall = isValidPosition(g.board, piece.type, piece.rotation, piece.x, piece.y + 1);

        if (canFall) {
          lockTimerRef.current = 0;
          dropAccRef.current += dt;
          const interval = getDropIntervalMs(g.stats.level);
          if (dropAccRef.current >= interval) {
            dropAccRef.current -= interval;
            const moved = tryMove(g.board, piece, 0, 1);
            if (moved) {
              g.activePiece = moved;
              setRenderTick((t) => t + 1);
            }
          }
        } else {
          lockTimerRef.current += dt;
          if (lockTimerRef.current >= LOCK_DELAY_MS) {
            commitLock(0);
          }
        }
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, [commitLock, isPaused]);

  // 鍵盤操作監聽
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;

      switch (e.code) {
        case 'ArrowLeft':
        case 'KeyA':
          e.preventDefault();
          handleMove(-1);
          break;
        case 'ArrowRight':
        case 'KeyD':
          e.preventDefault();
          handleMove(1);
          break;
        case 'ArrowDown':
        case 'KeyS':
          e.preventDefault();
          handleSoftDrop();
          break;
        case 'ArrowUp':
        case 'KeyX':
          e.preventDefault();
          handleRotate(1);
          break;
        case 'KeyZ':
          e.preventDefault();
          handleRotate(-1);
          break;
        case 'Space':
          e.preventDefault();
          handleHardDrop();
          break;
        case 'KeyC':
        case 'ShiftLeft':
        case 'ShiftRight':
          e.preventDefault();
          handleHold();
          break;
        case 'KeyP':
        case 'Escape':
          e.preventDefault();
          togglePause();
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleMove, handleSoftDrop, handleHardDrop, handleRotate, handleHold, togglePause]);

  const g = gameRef.current;
  if (!g) return null;

  const { board, activePiece, queue, holdType, holdUsed, stats, isOver } = g;
  const liveScore = stats.score + softDropRef.current;
  const isPassedLive = liveScore >= config.PASS_THRESHOLD;
  const progressPct = Math.min(100, Math.round((liveScore / config.PASS_THRESHOLD) * 100));

  // 建立合成顯示盤面（固定方塊 + 幽靈方塊 + 作用中方塊）
  const ghostY = getGhostY(board, activePiece);
  const activeShape = getShapeMatrix(activePiece.type, activePiece.rotation);

  const activeCellsMap = new Map();
  const ghostCellsMap = new Map();
  for (let r = 0; r < activeShape.length; r += 1) {
    for (let c = 0; c < activeShape[r].length; c += 1) {
      if (!activeShape[r][c]) continue;
      const gx = activePiece.x + c;
      const gy = ghostY + r;
      if (gy >= BOARD_BUFFER_ROWS && gy < BOARD_TOTAL_ROWS) {
        ghostCellsMap.set(`${gy},${gx}`, activePiece.type);
      }
      const ax = activePiece.x + c;
      const ay = activePiece.y + r;
      if (ay >= BOARD_BUFFER_ROWS && ay < BOARD_TOTAL_ROWS) {
        activeCellsMap.set(`${ay},${ax}`, activePiece.type);
      }
    }
  }

  // 判斷精靈應援情緒
  const hasDangerStack = board
    .slice(BOARD_BUFFER_ROWS, BOARD_BUFFER_ROWS + 4)
    .some((row) => row.some((cell) => cell !== null));

  let mascotMood = 'idle';
  if (isOver) mascotMood = 'gameover';
  else if (stats.currentCombo >= 2 || bannerText) mascotMood = 'chain';
  else if (hasDangerStack) mascotMood = 'danger';
  else if (isPassedLive) mascotMood = 'passed';

  return (
    <div className="game-shell">
      {/* 頂部玩家狀態與控制列 */}
      <header className="game-topbar">
        <div className="topbar-left">
          <span className="player-pill">玩家 ID：{userId}</span>
          {isPassedLive ? (
            <span className="pass-pill pass-pill--ok">已達通關門檻</span>
          ) : (
            <span className="pass-pill">目標：{config.PASS_THRESHOLD.toLocaleString()} 分</span>
          )}
        </div>
        <div className="topbar-actions">
          <button
            type="button"
            className={`btn btn--ghost ${sfxMuted ? 'btn--muted' : ''}`}
            onClick={() => {
              const next = !sfxMuted;
              setSfxMuted(next);
              soundEngine.setSfxMuted(next);
            }}
          >
            音效：{sfxMuted ? '關' : '開'}
          </button>
          <button
            type="button"
            className={`btn btn--ghost ${bgmMuted ? 'btn--muted' : ''}`}
            onClick={() => {
              const next = !bgmMuted;
              setBgmMuted(next);
              soundEngine.setBgmMuted(next);
            }}
          >
            音樂：{bgmMuted ? '關' : '開'}
          </button>
          <button type="button" className="btn btn--ghost" onClick={togglePause}>
            {isPaused ? '繼續' : '暫停'}
          </button>
          <button type="button" className="btn btn--finish" onClick={triggerEndGame}>
            結束並結算
          </button>
        </div>
      </header>

      {/* 主遊戲三欄佈局 */}
      <main className="game-arena">
        {/* 左側：Hold 與精靈應援 */}
        <aside className="side-column side-column--left">
          <div className={`side-card ${holdUsed ? 'side-card--dim' : ''}`}>
            <div className="side-card-title">HOLD 暫存 (C)</div>
            <div className="preview-stage">
              <PiecePreview type={holdType} size="md" />
            </div>
          </div>

          <MagicMascot mood={mascotMood} combo={stats.currentCombo} />
        </aside>

        {/* 中央：10 x 20 魔法氣泡棋盤 */}
        <section className="board-stage">
          <div className="board-frame">
            <div className="tetris-grid" role="grid" aria-label="魔法氣泡俄羅斯方塊棋盤">
              {Array.from({ length: BOARD_VISIBLE_ROWS }).map((_, visR) => {
                const r = visR + BOARD_BUFFER_ROWS;
                return Array.from({ length: BOARD_COLS }).map((__, c) => {
                  const key = `${r},${c}`;
                  const activeType = activeCellsMap.get(key);
                  const boardCell = board[r][c];
                  const ghostType = ghostCellsMap.get(key);

                  if (activeType) {
                    return (
                      <BubbleCell
                        key={key}
                        type={activeType}
                        showFace={visR % 2 === 0 && c % 2 === 0}
                        neighbors={{
                          top: activeCellsMap.has(`${r - 1},${c}`),
                          bottom: activeCellsMap.has(`${r + 1},${c}`),
                          left: activeCellsMap.has(`${r},${c - 1}`),
                          right: activeCellsMap.has(`${r},${c + 1}`),
                        }}
                      />
                    );
                  }

                  if (boardCell) {
                    const pid = boardCell.pieceId;
                    return (
                      <BubbleCell
                        key={key}
                        type={boardCell.type}
                        showFace={(r + c) % 3 === 0}
                        neighbors={{
                          top: r > BOARD_BUFFER_ROWS && board[r - 1][c]?.pieceId === pid,
                          bottom: r < BOARD_TOTAL_ROWS - 1 && board[r + 1][c]?.pieceId === pid,
                          left: c > 0 && board[r][c - 1]?.pieceId === pid,
                          right: c < BOARD_COLS - 1 && board[r][c + 1]?.pieceId === pid,
                        }}
                      />
                    );
                  }

                  if (ghostType) {
                    return <BubbleCell key={key} type={ghostType} isGhost />;
                  }

                  return <BubbleCell key={key} type={null} />;
                });
              })}
            </div>

            {/* 氣泡爆破粒子層 */}
            {particles.length > 0 && (
              <div className="particles-overlay" aria-hidden="true">
                {particles.map((pt) => (
                  <span
                    key={pt.id}
                    className="pop-particle"
                    style={{
                      top: `${(pt.row / BOARD_VISIBLE_ROWS) * 100}%`,
                      left: `${(pt.col / BOARD_COLS) * 100}%`,
                      backgroundColor: pt.color,
                    }}
                  />
                ))}
              </div>
            )}

            {/* 消行與連擊漂浮橫幅 */}
            {bannerText && <div className="combo-banner">{bannerText}</div>}

            {/* 達成通關通知 */}
            {passToast && (
              <div className="pass-toast">
                已達成 {config.PASS_THRESHOLD.toLocaleString()} 分通關門檻！可繼續挑戰更高分
              </div>
            )}

            {/* 暫停遮罩 */}
            {isPaused && (
              <div className="pause-overlay">
                <div className="pause-box">
                  <h2>遊戲暫停中</h2>
                  <button type="button" className="btn btn--primary" onClick={togglePause}>
                    繼續挑戰
                  </button>
                  <button type="button" className="btn btn--ghost" onClick={onQuitToHome}>
                    放棄本局返回首頁
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 右側：Next 預覽與計分儀表板 */}
        <aside className="side-column side-column--right">
          <div className="side-card">
            <div className="side-card-title">NEXT 預覽</div>
            <div className="next-list">
              {queue.slice(0, 3).map((type, idx) => (
                <div key={`${type}-${idx}`} className="next-slot">
                  <PiecePreview type={type} size={idx === 0 ? 'md' : 'sm'} />
                </div>
              ))}
            </div>
          </div>

          <div className="side-card stats-card">
            <div className="stat-block">
              <span className="stat-label">目前分數</span>
              <span className="stat-value stat-value--score">{liveScore.toLocaleString()}</span>
            </div>

            <div className="progress-wrap">
              <div className="progress-head">
                <span>通關進度</span>
                <span>{progressPct}%</span>
              </div>
              <div className="progress-track">
                <div
                  className={`progress-fill ${isPassedLive ? 'progress-fill--done' : ''}`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <div className="stat-row">
              <div className="stat-mini">
                <span className="stat-label">等級</span>
                <span className="stat-value">Lv.{stats.level}</span>
              </div>
              <div className="stat-mini">
                <span className="stat-label">消除行數</span>
                <span className="stat-value">{stats.totalLines}</span>
              </div>
            </div>

            <div className="stat-row">
              <div className="stat-mini">
                <span className="stat-label">目前連擊</span>
                <span className="stat-value">{stats.currentCombo}</span>
              </div>
              <div className="stat-mini">
                <span className="stat-label">最大連擊</span>
                <span className="stat-value">{stats.breakdown.maxCombo}</span>
              </div>
            </div>
          </div>
        </aside>
      </main>

      {/* 手機 / 平板觸控虛擬按鍵列 */}
      <div className="touch-controls" aria-label="觸控操作按鈕">
        <div className="touch-group">
          <button type="button" className="touch-btn" onClick={() => handleMove(-1)}>
            左移
          </button>
          <button type="button" className="touch-btn" onClick={handleSoftDrop}>
            軟降
          </button>
          <button type="button" className="touch-btn" onClick={() => handleMove(1)}>
            右移
          </button>
        </div>
        <div className="touch-group">
          <button type="button" className="touch-btn touch-btn--accent" onClick={() => handleRotate(-1)}>
            左轉
          </button>
          <button type="button" className="touch-btn touch-btn--accent" onClick={() => handleRotate(1)}>
            右轉
          </button>
          <button type="button" className="touch-btn touch-btn--drop" onClick={handleHardDrop}>
            硬降
          </button>
          <button type="button" className="touch-btn" onClick={handleHold}>
            暫存
          </button>
        </div>
      </div>
    </div>
  );
}
