import React from 'react';
import { TETROMINOES, getShapeMatrix } from '../engine/tetrisEngine';

const FACE_BY_TYPE = {
  I: 'wink',
  O: 'happy',
  T: 'star',
  S: 'chill',
  Z: 'cheeky',
  J: 'cool',
  L: 'spark',
};

/**
 * 單顆魔法氣泡方塊元件（支援同組氣泡相連圓角、Q 彈高光與可愛表情）
 */
export function BubbleCell({
  type,
  isGhost = false,
  isClearing = false,
  showFace = true,
  neighbors = {},
}) {
  if (!type) {
    return <div className="board-cell board-cell--empty" />;
  }

  const def = TETROMINOES[type];
  if (!def) return <div className="board-cell board-cell--empty" />;

  if (isGhost) {
    return (
      <div
        className="board-cell board-cell--ghost"
        style={{
          borderColor: def.bubbleColor,
          backgroundColor: `${def.bubbleColor}22`,
        }}
      />
    );
  }

  const { top, right, bottom, left } = neighbors;
  const rTL = !top && !left ? '46%' : '18%';
  const rTR = !top && !right ? '46%' : '18%';
  const rBR = !bottom && !right ? '46%' : '18%';
  const rBL = !bottom && !left ? '46%' : '18%';

  const face = FACE_BY_TYPE[type] || 'happy';

  return (
    <div
      className={`board-cell board-cell--bubble ${isClearing ? 'board-cell--clearing' : ''}`}
      style={{
        background: `radial-gradient(circle at 32% 28%, ${def.highlight} 0%, ${def.bubbleColor} 52%, ${def.shadow} 100%)`,
        borderColor: def.border,
        borderRadius: `${rTL} ${rTR} ${rBR} ${rBL}`,
        boxShadow: `inset 0 2px 4px rgba(255,255,255,0.65), inset 0 -3px 5px ${def.shadow}aa, 0 2px 5px rgba(45, 22, 54, 0.25)`,
      }}
    >
      <span className="bubble-gloss" />
      {showFace && (
        <span className={`bubble-face bubble-face--${face}`} aria-hidden="true">
          <i className="eye eye--left" />
          <i className="eye eye--right" />
          <i className="mouth" />
        </span>
      )}
    </div>
  );
}

/**
 * Hold 與 Next 預覽迷你方塊組件
 */
export function PiecePreview({ type, size = 'md' }) {
  if (!type || !TETROMINOES[type]) {
    return <div className={`piece-preview piece-preview--${size} piece-preview--empty`}>無</div>;
  }

  const matrix = getShapeMatrix(type, 0);
  // 裁切空白邊界以保持預覽置中
  let minR = matrix.length;
  let maxR = -1;
  let minC = matrix[0].length;
  let maxC = -1;

  for (let r = 0; r < matrix.length; r += 1) {
    for (let c = 0; c < matrix[r].length; c += 1) {
      if (matrix[r][c]) {
        minR = Math.min(minR, r);
        maxR = Math.max(maxR, r);
        minC = Math.min(minC, c);
        maxC = Math.max(maxC, c);
      }
    }
  }

  const rows = maxR - minR + 1;
  const cols = maxC - minC + 1;

  return (
    <div
      className={`piece-preview piece-preview--${size}`}
      style={{
        gridTemplateColumns: `repeat(${cols}, 1fr)`,
        gridTemplateRows: `repeat(${rows}, 1fr)`,
      }}
    >
      {Array.from({ length: rows }).map((_, rIdx) =>
        Array.from({ length: cols }).map((__, cIdx) => {
          const r = minR + rIdx;
          const c = minC + cIdx;
          const filled = Boolean(matrix[r][c]);
          if (!filled) {
            return <div key={`${r}-${c}`} className="preview-cell preview-cell--empty" />;
          }
          return (
            <div key={`${r}-${c}`} className="preview-cell">
              <BubbleCell
                type={type}
                showFace={rIdx === 0 && cIdx === 0}
                neighbors={{
                  top: r > minR && Boolean(matrix[r - 1][c]),
                  bottom: r < maxR && Boolean(matrix[r + 1][c]),
                  left: c > minC && Boolean(matrix[r][c - 1]),
                  right: c < maxC && Boolean(matrix[r][c + 1]),
                }}
              />
            </div>
          );
        })
      )}
    </div>
  );
}
