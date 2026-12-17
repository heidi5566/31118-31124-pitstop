import { BGM_ASSETS } from './config.js';

/**
 * 原生 Web Audio 音效合成 + 四季背景音樂系統
 */
class SoundSystem {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmTracks = {};
    this.desiredBgmKey = null;
    this.currentBgmKey = null;
  }

  getBgmTrack(key) {
    if (!this.bgmTracks[key] && typeof Audio !== 'undefined') {
      const audio = new Audio(BGM_ASSETS[key]);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0.36;
      this.bgmTracks[key] = audio;
    }
    return this.bgmTracks[key] || null;
  }

  tryResumeDesiredBgm() {
    if (this.muted || !this.desiredBgmKey) return;
    const track = this.getBgmTrack(this.desiredBgmKey);
    if (track && track.paused) {
      track.play().catch(() => {});
    }
  }

  /**
   * 依關卡切換背景音樂：春夏 (0,1) -> 春夏音樂；秋冬 (2,3) -> 秋冬音樂
   */
  setSeasonBgm(stageIdx) {
    const targetKey = stageIdx <= 1 ? 'springSummer' : 'autumnWinter';
    const switching = this.currentBgmKey && this.currentBgmKey !== targetKey;
    if (switching) {
      const prev = this.bgmTracks[this.currentBgmKey];
      if (prev) {
        prev.pause();
        prev.currentTime = 0;
      }
    }
    this.desiredBgmKey = targetKey;
    this.currentBgmKey = targetKey;
    this.tryResumeDesiredBgm();
  }

  stopBgm() {
    this.desiredBgmKey = null;
    this.currentBgmKey = null;
    Object.values(this.bgmTracks).forEach((track) => {
      if (track) {
        track.pause();
        track.currentTime = 0;
      }
    });
  }

  ensure() {
    if (this.muted) return null;
    this.tryResumeDesiredBgm();
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  tone(freqStart, freqEnd, duration, type = 'triangle', volume = 0.16, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.005, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playJump(jumpCount = 1) {
    if (jumpCount === 1) {
      this.tone(210, 520, 0.14, 'square', 0.12);
    } else {
      this.tone(360, 820, 0.16, 'triangle', 0.16);
    }
  }

  playDash() {
    this.tone(320, 140, 0.12, 'sine', 0.14);
  }

  playBasicAttack() {
    this.tone(540, 260, 0.09, 'triangle', 0.13);
  }

  playSkill(formIdx) {
    if (formIdx === 0) {
      // 水攻擊：水泡湧動音
      this.tone(280, 620, 0.16, 'sine', 0.18);
      this.tone(420, 840, 0.22, 'sine', 0.14, 0.06);
    } else if (formIdx === 1) {
      // 雪攻擊：寒風結晶清脆音
      this.tone(720, 1180, 0.18, 'triangle', 0.14);
      this.tone(940, 440, 0.28, 'sine', 0.12, 0.05);
    } else if (formIdx === 2) {
      // 冰錐攻擊：高速連發銳音
      for (let i = 0; i < 3; i++) {
        this.tone(950 + i * 120, 380, 0.1, 'sawtooth', 0.09, i * 0.055);
      }
    } else {
      // 光攻擊：天尊聖光轟鳴
      this.tone(220, 880, 0.35, 'triangle', 0.2);
      this.tone(554, 1108, 0.4, 'sine', 0.16, 0.05);
      this.tone(659, 1318, 0.45, 'sine', 0.14, 0.1);
    }
  }

  playHit() {
    this.tone(190, 85, 0.08, 'square', 0.12);
  }

  playEnemyDie() {
    this.tone(320, 110, 0.16, 'sawtooth', 0.12);
  }

  playPlayerHit() {
    this.tone(220, 75, 0.18, 'sawtooth', 0.18);
  }

  playWaveClear() {
    [440, 554, 659].forEach((f, i) => this.tone(f, f * 1.05, 0.18, 'triangle', 0.14, i * 0.08));
  }

  playEvolve() {
    [392, 494, 587, 784, 988].forEach((f, i) => this.tone(f, f * 1.06, 0.28, 'triangle', 0.18, i * 0.09));
  }

  playVictory() {
    [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, f, 0.35, 'triangle', 0.18, i * 0.11));
  }

  playGameOver() {
    this.tone(300, 90, 0.55, 'sawtooth', 0.2);
  }
}

export const sfx = new SoundSystem();
