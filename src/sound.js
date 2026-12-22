class MagicSoundEngine {
  constructor() {
    this.ctx = null;
    this.sfxMuted = false;
    this.bgmMuted = false;
    this.bgmTimer = null;
    this.bgmStep = 0;
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone(freq, duration = 0.08, type = 'sine', volume = 0.12, slideTo = null, delay = 0) {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const startTime = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), startTime + duration);
      }

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    } catch {
      // 忽略瀏覽器音訊限制錯誤
    }
  }

  playMove() {
    this.playTone(460, 0.045, 'sine', 0.07, 520);
  }

  playRotate() {
    this.playTone(540, 0.07, 'triangle', 0.1, 760);
  }

  playHold() {
    this.playTone(620, 0.07, 'sine', 0.09, 440);
    this.playTone(720, 0.08, 'sine', 0.09, 880, 0.05);
  }

  playHardDrop() {
    this.playTone(220, 0.11, 'triangle', 0.16, 95);
    this.playTone(420, 0.06, 'sine', 0.08, 280, 0.02);
  }

  playLock() {
    this.playTone(260, 0.05, 'sine', 0.07, 190);
  }

  playClear(lines = 1, combo = 1) {
    const baseNotes = [523.25, 659.25, 783.99, 1046.5];
    const pitchBoost = Math.pow(1.06, Math.min(8, Math.max(0, combo - 1)));
    const count = Math.min(4, Math.max(1, lines));

    for (let i = 0; i < count + 1; i += 1) {
      const note = baseNotes[i % baseNotes.length] * pitchBoost * (i >= 4 ? 1.25 : 1);
      this.playTone(note, 0.14, 'triangle', 0.14, note * 1.12, i * 0.055);
    }
  }

  playPass() {
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    fanfare.forEach((freq, idx) => {
      this.playTone(freq, 0.18, 'triangle', 0.15, null, idx * 0.08);
    });
  }

  playGameOver() {
    const notes = [440, 392, 349.23, 293.66];
    notes.forEach((freq, idx) => {
      this.playTone(freq, 0.2, 'sawtooth', 0.08, freq * 0.9, idx * 0.12);
    });
  }

  startBgm() {
    if (this.bgmMuted || this.bgmTimer) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // 輕快可愛的魔法氣泡旋律循環（C 大調五聲音階變奏）
    const melody = [
      523.25, 659.25, 783.99, 659.25,
      880.00, 783.99, 659.25, 587.33,
      523.25, 587.33, 659.25, 783.99,
      659.25, 587.33, 523.25, 0,
    ];

    this.bgmTimer = window.setInterval(() => {
      if (this.bgmMuted || !this.ctx) return;
      const freq = melody[this.bgmStep % melody.length];
      this.bgmStep += 1;
      if (!freq) return;

      try {
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.032, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.24);
      } catch {
        // 忽略音訊失敗
      }
    }, 260);
  }

  stopBgm() {
    if (this.bgmTimer) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  setSfxMuted(muted) {
    this.sfxMuted = muted;
  }

  setBgmMuted(muted) {
    this.bgmMuted = muted;
    if (muted) {
      this.stopBgm();
    } else {
      this.startBgm();
    }
  }
}

export const soundEngine = new MagicSoundEngine();
export default soundEngine;
