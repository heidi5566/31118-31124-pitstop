import { STAGE_DATA, FOX_FORMS, DEFAULT_LANE_Y } from './config.js';
import { sfx } from './audio.js';

/**
 * 關卡波數、場景切換與角色進化流程管理模組
 * 嚴格控制：春(3波) -> 夏(5波) -> 秋(7波) -> 冬(10波)，共 25 波
 */
export class WaveManager {
  constructor(player, enemyManager, sceneManager, skillSystem) {
    this.player = player;
    this.enemyManager = enemyManager;
    this.sceneManager = sceneManager;
    this.skillSystem = skillSystem;

    this.state = 'INTRO'; // INTRO | COMBAT | WAVE_ADVANCE | STAGE_TRANSITION | VICTORY | GAMEOVER
    this.stageIdx = 0;
    this.waveIdx = 0; // 0-based
    this.stateTimer = 0;
    this.transitionPhase = 0;

    // 統計資料 (用於結算畫面)
    this.totalRunTime = 0;
    this.totalKills = 0;
    this.totalDamageTaken = 0;
    this.stageCompletedBanner = null;
    this.evolveBanner = null;
  }

  getCurrentStage() {
    return STAGE_DATA[this.stageIdx];
  }

  startNewGame() {
    this.stageIdx = 0;
    this.waveIdx = 0;
    this.totalRunTime = 0;
    this.totalKills = 0;
    this.totalDamageTaken = 0;
    this.stageCompletedBanner = null;
    this.evolveBanner = null;

    this.enemyManager.clearAll();
    this.skillSystem.clearAll();
    this.sceneManager.setStage(0);
    this.sceneManager.cameraX = 0;
    this.player.reset(0);

    this.state = 'COMBAT';
    this.spawnCurrentWave();
  }

  spawnCurrentWave() {
    const st = this.getCurrentStage();
    const count = st.waveCounts[this.waveIdx] || 5;
    this.enemyManager.clearAll();
    this.enemyManager.spawnWave(st.enemyType, count, this.waveIdx);
  }

  update(dt, keys, isPaused) {
    if (isPaused) return;

    if (this.state === 'INTRO') {
      this.sceneManager.update(dt, 0);
      this.player.update(dt, keys, false);
      return;
    }

    if (this.state === 'VICTORY' || this.state === 'GAMEOVER') {
      this.sceneManager.update(dt, 0);
      this.player.update(dt, keys, false);
      this.skillSystem.update(dt, this.player, this.enemyManager);
      return;
    }

    this.totalRunTime += dt;

    // 追蹤本幀前敵人數量以精確計算擊殺數
    const prevAlive = this.enemyManager.getAliveOrDyingCount();

    if (this.state === 'COMBAT') {
      this.sceneManager.update(dt, 28); // 戰鬥中微幅鏡頭流動感
      const hpBefore = this.player.hp;
      this.player.update(dt, keys, true);
      if (this.player.hp < hpBefore) {
        this.totalDamageTaken += Math.round(hpBefore - this.player.hp);
      }

      this.enemyManager.update(dt, this.player, this.skillSystem);
      this.skillSystem.update(dt, this.player, this.enemyManager);

      const nowAlive = this.enemyManager.getAliveOrDyingCount();
      if (nowAlive < prevAlive) {
        this.totalKills += (prevAlive - nowAlive);
      }

      // 檢查玩家死亡
      if (this.player.hp <= 0) {
        this.state = 'GAMEOVER';
        sfx.playGameOver();
        return;
      }

      // 嚴格判定：當前波所有敵人皆死亡（死亡動畫也播完）才算完成該波
      if (nowAlive === 0) {
        const st = this.getCurrentStage();
        this.skillSystem.enemyProjectiles = [];

        if (this.waveIdx + 1 < st.totalWaves) {
          // 進入下一波前進過場
          this.state = 'WAVE_ADVANCE';
          this.stateTimer = 1.45;
          sfx.playWaveClear();
        } else {
          // 該季節全部波數完成！
          if (this.stageIdx + 1 < STAGE_DATA.length) {
            this.state = 'STAGE_TRANSITION';
            this.stateTimer = 0;
            this.transitionPhase = 0;
            this.stageCompletedBanner = {
              stageName: st.name,
              waves: st.totalWaves,
              oldForm: FOX_FORMS[this.stageIdx].name
            };
            sfx.playWaveClear();
          } else {
            // 第四季冬之神域 10 波全部完成 -> 全破勝利！
            this.state = 'VICTORY';
            this.player.evolveAuraTimer = 3.0;
            sfx.playVictory();
          }
        }
      }
      return;
    }

    if (this.state === 'WAVE_ADVANCE') {
      // 主角明顯向右跑動前進，鏡頭跟隨滾動
      this.stateTimer -= dt;
      this.sceneManager.update(dt, 330);
      this.player.updateAutoAdvance(dt, 220, DEFAULT_LANE_Y);
      this.skillSystem.update(dt, this.player, this.enemyManager);

      if (this.stateTimer <= 0 || keys['KeyF']) {
        this.waveIdx++;
        this.state = 'COMBAT';
        this.spawnCurrentWave();
      }
      return;
    }

    if (this.state === 'STAGE_TRANSITION') {
      this.stateTimer += dt;
      this.skillSystem.update(dt, this.player, this.enemyManager);

      // Phase 0 (0.0s ~ 1.3s): 顯示場景完成，主角向右奔馳前進
      if (this.transitionPhase === 0) {
        this.sceneManager.update(dt, 420);
        this.player.updateAutoAdvance(dt, 300, DEFAULT_LANE_Y);
        if (this.stateTimer >= 1.3) {
          this.transitionPhase = 1;
          this.stateTimer = 0;

          // 切換季節場景並觸發進化！
          this.stageIdx++;
          this.waveIdx = 0;
          this.sceneManager.setStage(this.stageIdx);
          this.player.evolveTo(this.stageIdx);
          sfx.playEvolve();

          const newForm = FOX_FORMS[this.stageIdx];
          const newStage = STAGE_DATA[this.stageIdx];
          this.evolveBanner = {
            formName: newForm.name,
            formTitle: newForm.title,
            stageName: newStage.name,
            skillName: newForm.skillName,
            unlockNote: newForm.unlockNote
          };
        }
      } else if (this.transitionPhase === 1) {
        // Phase 1 (0.0s ~ 2.4s): 進化短暫停頓發光、型態與新技能展示
        this.sceneManager.update(dt, 90);
        this.player.update(dt, {}, false);
        this.player.isMoving = false;
        if (this.stateTimer >= 2.4) {
          this.transitionPhase = 2;
          this.stateTimer = 0;
        }
      } else {
        // Phase 2 (0.0s ~ 0.8s): 進入新季節站位並開戰第 1 波
        this.sceneManager.update(dt, 260);
        this.player.updateAutoAdvance(dt, 220, DEFAULT_LANE_Y);
        if (this.stateTimer >= 0.8) {
          this.stageCompletedBanner = null;
          this.evolveBanner = null;
          this.state = 'COMBAT';
          this.spawnCurrentWave();
        }
      }
    }
  }
}
