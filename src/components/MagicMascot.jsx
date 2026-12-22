import React from 'react';

const MOOD_LINES = {
  idle: '準備施放魔法氣泡！',
  chain: '連鎖魔力爆發中！',
  passed: '已達成通關！衝刺最高分！',
  danger: '頂端快滿了，小心應戰！',
  gameover: '魔力耗盡，結算成績中...',
};

/**
 * 原創魔法氣泡精靈應援角色（隨遊戲狀態切換表情與應援台詞）
 */
export function MagicMascot({ mood = 'idle', combo = 0 }) {
  const bubbleColor =
    mood === 'passed'
      ? '#f59e0b'
      : mood === 'danger'
        ? '#fb7185'
        : mood === 'chain'
          ? '#a855f7'
          : '#ec4899';

  const message =
    mood === 'chain' && combo >= 2
      ? `${combo} 連擊！魔力加倍！`
      : MOOD_LINES[mood] || MOOD_LINES.idle;

  return (
    <div className={`mascot-card mascot-card--${mood}`}>
      <div className="mascot-avatar-wrap">
        <svg viewBox="0 0 120 120" className="mascot-svg" role="img" aria-label="魔法氣泡精靈">
          <defs>
            <radialGradient id="spriteBody" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#fff1f9" />
              <stop offset="42%" stopColor={bubbleColor} />
              <stop offset="100%" stopColor="#6d28d9" />
            </radialGradient>
            <linearGradient id="wizardHat" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#6366f1" />
              <stop offset="100%" stopColor="#4338ca" />
            </linearGradient>
          </defs>

          {/* 魔法星星光環（通關或連擊時顯示） */}
          {(mood === 'passed' || mood === 'chain') && (
            <g className="mascot-sparkles">
              <circle cx="18" cy="40" r="3.5" fill="#fde047" />
              <circle cx="102" cy="36" r="4" fill="#fde047" />
              <circle cx="24" cy="94" r="2.5" fill="#67e8f9" />
              <circle cx="98" cy="92" r="3" fill="#f9a8d4" />
            </g>
          )}

          {/* 精靈果凍本體 */}
          <path
            d="M60 28 C84 28 100 46 100 71 C100 94 84 106 60 106 C36 106 20 94 20 71 C20 46 36 28 60 28 Z"
            fill="url(#spriteBody)"
            stroke="#ffffff"
            strokeWidth="3.5"
          />

          {/* 魔法小帽 */}
          <path d="M36 36 L60 8 L84 36 Z" fill="url(#wizardHat)" stroke="#fef08a" strokeWidth="2.5" strokeLinejoin="round" />
          <ellipse cx="60" cy="36" rx="28" ry="6" fill="#4f46e5" stroke="#fef08a" strokeWidth="2" />
          <circle cx="60" cy="23" r="3.8" fill="#fde047" />

          {/* 高光 */}
          <ellipse cx="42" cy="52" rx="9" ry="5" transform="rotate(-24 42 52)" fill="#ffffff" opacity="0.65" />

          {/* 腮紅 */}
          <ellipse cx="38" cy="76" rx="6" ry="3.5" fill="#fda4af" opacity="0.85" />
          <ellipse cx="82" cy="76" rx="6" ry="3.5" fill="#fda4af" opacity="0.85" />

          {/* 表情 */}
          {mood === 'danger' ? (
            <>
              <circle cx="46" cy="67" r="6" fill="#ffffff" />
              <circle cx="74" cy="67" r="6" fill="#ffffff" />
              <circle cx="46" cy="67" r="2.6" fill="#1e1b4b" />
              <circle cx="74" cy="67" r="2.6" fill="#1e1b4b" />
              <ellipse cx="60" cy="83" rx="6" ry="5" fill="#1e1b4b" />
              <path d="M90 50 Q96 58 90 63 Q84 58 90 50 Z" fill="#38bdf8" />
            </>
          ) : mood === 'gameover' ? (
            <>
              <path d="M40 63 L52 71 M52 63 L40 71" stroke="#1e1b4b" strokeWidth="3" strokeLinecap="round" />
              <path d="M68 63 L80 71 M80 63 L68 71" stroke="#1e1b4b" strokeWidth="3" strokeLinecap="round" />
              <path d="M52 84 Q60 79 68 84" fill="none" stroke="#1e1b4b" strokeWidth="3" strokeLinecap="round" />
            </>
          ) : mood === 'chain' || mood === 'passed' ? (
            <>
              <path d="M40 69 Q46 61 52 69" fill="none" stroke="#1e1b4b" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M68 69 Q74 61 80 69" fill="none" stroke="#1e1b4b" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M50 78 Q60 91 70 78 Z" fill="#be123c" stroke="#1e1b4b" strokeWidth="2.5" />
            </>
          ) : (
            <>
              <circle cx="46" cy="68" r="5" fill="#1e1b4b" />
              <circle cx="74" cy="68" r="5" fill="#1e1b4b" />
              <circle cx="44" cy="66" r="1.8" fill="#ffffff" />
              <circle cx="72" cy="66" r="1.8" fill="#ffffff" />
              <path d="M52 80 Q60 87 68 80" fill="none" stroke="#1e1b4b" strokeWidth="3" strokeLinecap="round" />
            </>
          )}
        </svg>
      </div>
      <div className="mascot-speech">{message}</div>
    </div>
  );
}
