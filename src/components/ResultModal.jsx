import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { motion } from 'framer-motion';
import { submitGameResult } from '../api';
import config from '../config';

export function ResultModal({ userId, sessionResult, onPlayAgain, onBackHome }) {
  const [loading, setLoading] = useState(true);
  const [serverData, setServerData] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMsg('');

    submitGameResult(userId, sessionResult.events, sessionResult.durationSec)
      .then((res) => {
        if (!active) return;
        setServerData(res);
        setLoading(false);

        if (res.passed) {
          confetti({
            particleCount: 110,
            spread: 75,
            origin: { y: 0.6 },
            colors: ['#ec4899', '#a855f7', '#22d3ee', '#facc15', '#4ade80'],
          });
        }
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(err.message || '成績結算失敗');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId, sessionResult]);

  const finalResult = serverData || sessionResult.localSummary;
  const breakdown = finalResult?.breakdown || {};
  const stats = serverData?.stats;
  const leaderboard = serverData?.leaderboard || [];

  return (
    <div className="result-backdrop">
      <motion.div
        className="result-modal"
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.28 }}
      >
        {loading ? (
          <div className="result-loading">
            <div className="spinner-orb" />
            <h2>正在傳送遊戲明細至 Google Apps Script 計算成績...</h2>
            <p>同步寫入「Tetris」工作表與排行榜中</p>
          </div>
        ) : (
          <>
            <div className="result-header">
              <div className={`result-badge ${finalResult.passed ? 'result-badge--pass' : 'result-badge--fail'}`}>
                {finalResult.passed ? '挑戰成功 · 已達成通關' : '挑戰結束 · 尚未達標'}
              </div>
              <h2 className="result-score">{Number(finalResult.score || 0).toLocaleString()} 分</h2>
              <p className="result-sub">
                玩家 ID：<strong>{userId}</strong> ｜ 通關門檻：{config.PASS_THRESHOLD.toLocaleString()} 分
              </p>
              {serverData?.isMock && (
                <div className="mock-notice">
                  目前為本機模擬模式結算
                  {serverData.fallbackReason ? `（連線備援原因：${serverData.fallbackReason}）` : ''}
                </div>
              )}
              {errorMsg && <div className="form-error">{errorMsg}</div>}
            </div>

            <div className="result-sections">
              <div className="result-card">
                <h3>本局操作明細（後端重算結果）</h3>
                <div className="breakdown-grid">
                  <div><span>單行消除</span><strong>{breakdown.singleCount || 0} 次</strong></div>
                  <div><span>雙行消除</span><strong>{breakdown.doubleCount || 0} 次</strong></div>
                  <div><span>三行消除</span><strong>{breakdown.tripleCount || 0} 次</strong></div>
                  <div><span>四行 Tetris</span><strong>{breakdown.tetrisCount || 0} 次</strong></div>
                  <div><span>最高連擊</span><strong>{breakdown.maxCombo || 0} 連擊</strong></div>
                  <div><span>達成等級</span><strong>Lv.{finalResult.level || 1}</strong></div>
                  <div><span>消行總數</span><strong>{finalResult.totalLines || 0} 行</strong></div>
                  <div><span>下落加分</span><strong>{breakdown.dropBonusTotal || 0} 分</strong></div>
                </div>
              </div>

              {stats && (
                <div className="result-card">
                  <h3>「Tetris」工作表玩家紀錄</h3>
                  <div className="breakdown-grid">
                    <div><span>闖關次數</span><strong>{stats.attempts} 次</strong></div>
                    <div><span>歷史最高分</span><strong>{Number(stats.highScore || 0).toLocaleString()} 分</strong></div>
                    <div>
                      <span>第一次通關分數</span>
                      <strong>
                        {stats.firstPassScore !== null && stats.firstPassScore !== undefined
                          ? `${Number(stats.firstPassScore).toLocaleString()} 分`
                          : '尚未通關'}
                      </strong>
                    </div>
                    <div className="breakdown-full"><span>最近遊玩時間</span><strong>{stats.lastPlayedAt || '-'}</strong></div>
                  </div>
                </div>
              )}
            </div>

            {leaderboard.length > 0 && (
              <div className="result-card result-card--board">
                <h3>最新 Top 10 排行榜</h3>
                <div className="table-scroll table-scroll--compact">
                  <table className="rank-table">
                    <thead>
                      <tr>
                        <th>名次</th>
                        <th>玩家 ID</th>
                        <th>最高分</th>
                        <th>第一次通關分數</th>
                        <th>闖關次數</th>
                      </tr>
                    </thead>
                    <tbody>
                      {leaderboard.map((row, idx) => (
                        <tr key={row.userId} className={row.userId === userId ? 'row-highlight' : ''}>
                          <td>{idx + 1}</td>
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
              </div>
            )}

            <div className="result-actions">
              <button type="button" className="btn btn--primary" onClick={onPlayAgain}>
                再玩一局
              </button>
              <button type="button" className="btn btn--ghost" onClick={onBackHome}>
                返回首頁切換 ID
              </button>
            </div>
          </>
        )}
      </motion.div>
    </div>
  );
}
