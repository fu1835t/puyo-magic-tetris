import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { fetchLeaderboard, isUsingMock } from '../api';
import config from '../config';

export function HomeScreen({ initialUserId = '', onStartGame }) {
  const [userId, setUserId] = useState(initialUserId);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('leaderboard');
  const [leaderboard, setLeaderboard] = useState([]);
  const [loadingBoard, setLoadingBoard] = useState(true);
  const [mockMode, setMockMode] = useState(isUsingMock());

  useEffect(() => {
    let active = true;
    setLoadingBoard(true);
    fetchLeaderboard(10).then((res) => {
      if (!active) return;
      setLeaderboard(res.leaderboard || []);
      setMockMode(Boolean(res.isMock));
      setLoadingBoard(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = userId.trim();
    if (!trimmed) {
      setError('請先輸入玩家 ID 才能開始遊戲');
      return;
    }
    if (trimmed.length > 64) {
      setError('玩家 ID 長度不可超過 64 字元');
      return;
    }
    setError('');
    onStartGame(trimmed);
  };

  return (
    <div className="home-container">
      <div className="floating-bubbles-bg" aria-hidden="true">
        <span className="bg-orb bg-orb--1" />
        <span className="bg-orb bg-orb--2" />
        <span className="bg-orb bg-orb--3" />
        <span className="bg-orb bg-orb--4" />
      </div>

      <motion.div
        className="home-card"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <div className="home-header">
          <div className="brand-badge">PUYO MAGIC TETRIS</div>
          <h1 className="home-title">魔法氣泡俄羅斯方塊</h1>
          <p className="home-subtitle">
            融合 Q 彈魔法氣泡與經典俄羅斯方塊，挑戰連擊消行並締造最高紀錄
          </p>
          <div className={`status-pill ${mockMode ? 'status-pill--mock' : 'status-pill--cloud'}`}>
            {mockMode ? '本機模擬紀錄模式（尚未設定 Apps Script 網址）' : '已連線 Google Sheets 雲端紀錄'}
          </div>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          <label className="input-label" htmlFor="player-id-input">
            玩家 ID（將記錄至 Google Sheets「Tetris」工作表）
          </label>
          <div className="input-row">
            <input
              id="player-id-input"
              type="text"
              className="id-input"
              placeholder="請輸入您的 ID（例如：JF001 或暱稱）"
              value={userId}
              maxLength={64}
              onChange={(e) => {
                setUserId(e.target.value);
                if (error) setError('');
              }}
              autoFocus
            />
            <button type="submit" className="btn btn--primary btn--start">
              開始遊戲
            </button>
          </div>
          {error && <p className="form-error">{error}</p>}
        </form>

        <div className="info-panel">
          <div className="tab-bar">
            <button
              type="button"
              className={`tab-btn ${activeTab === 'leaderboard' ? 'tab-btn--active' : ''}`}
              onClick={() => setActiveTab('leaderboard')}
            >
              Top 10 排行榜
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === 'rules' ? 'tab-btn--active' : ''}`}
              onClick={() => setActiveTab('rules')}
            >
              計分與操作說明
            </button>
          </div>

          {activeTab === 'leaderboard' ? (
            <div className="leaderboard-box">
              {loadingBoard ? (
                <div className="empty-state">讀取排行榜資料中...</div>
              ) : leaderboard.length === 0 ? (
                <div className="empty-state">目前尚無遊玩紀錄，成為第一位魔法氣泡冠軍吧！</div>
              ) : (
                <div className="table-scroll">
                  <table className="rank-table">
                    <thead>
                      <tr>
                        <th>名次</th>
                        <th>玩家 ID</th>
                        <th>最高分</th>
                        <th>第一次通關</th>
                        <th>闖關次數</th>
                      </tr>
                    </thead>
                    <tbody>
                      {leaderboard.map((row, idx) => (
                        <tr key={row.userId}>
                          <td>
                            <span className={`rank-badge rank-badge--${idx + 1}`}>{idx + 1}</span>
                          </td>
                          <td className="td-id">{row.userId}</td>
                          <td className="td-score">{Number(row.highScore || 0).toLocaleString()}</td>
                          <td>
                            {row.firstPassScore !== null && row.firstPassScore !== undefined
                              ? Number(row.firstPassScore).toLocaleString()
                              : '未通關'}
                          </td>
                          <td>{row.attempts}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : (
            <div className="rules-box">
              <div className="rules-grid">
                <div className="rule-item">
                  <h3>通關與計分規則</h3>
                  <ul>
                    <li>單局目標：達到 <strong>{config.PASS_THRESHOLD.toLocaleString()} 分</strong> 即達成通關，可繼續衝刺高分。</li>
                    <li>消行得分：1 行 100、2 行 300、3 行 500、4 行 800（乘以當前等級）。</li>
                    <li>連擊加分：連續消行觸發 Chain，每次額外加 50 × (連擊數 - 1) × 等級。</li>
                    <li>加速獎勵：軟降 +1 分／格、硬降 +2 分／格，每消 10 行升 1 級。</li>
                  </ul>
                </div>
                <div className="rule-item">
                  <h3>鍵盤與觸控操作</h3>
                  <ul>
                    <li><strong>← / →</strong>（或 A / D）：左右移動氣泡方塊</li>
                    <li><strong>↑ / X</strong>：順時針旋轉，<strong>Z</strong>：逆時針旋轉</li>
                    <li><strong>↓ / S</strong>：加速軟降（Soft Drop）</li>
                    <li><strong>空白鍵 Space</strong>：直接落地硬降（Hard Drop）</li>
                    <li><strong>C / Shift</strong>：暫存方塊（Hold），<strong>P</strong>：暫停</li>
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
