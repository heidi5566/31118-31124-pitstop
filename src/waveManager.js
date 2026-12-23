import {
  CANVAS_WIDTH,
  STAGE_DATA,
  FOX_FORMS,
  DEFAULT_LANE_Y,
  ACHIEVEMENTS
} from './config.js';
import { sfx } from './audio.js';

/**
 * 關卡波數、季節劇情奇遇、角色進化與結局時間軸管理模組
 */
export class WaveManager {
  constructor(player, enemyManager, sceneManager, skillSystem) {
    this.player = player;
    this.enemyManager = enemyManager;
    this.sceneManager = sceneManager;
    this.skillSystem = skillSystem;

    // 遊戲主狀態:
    // INTRO | COMBAT | WAVE_ADVANCE | DIALOGUE | EVENT_COMBAT |
    // STAGE_TRANSITION | ACHIEVEMENT_END | WINTER_ENDING | TO_BE_CONTINUED | GAMEOVER
    this.state = 'INTRO';
    this.stageIdx = 0;
    this.waveIdx = 0;
    this.stateTimer = 0;
    this.transitionPhase = 0;

    // 劇情與道具狀態
    this.hasHerb = false;
    this.hasMoonBlessing = false;
    this.interactionCount = 0; // 春、夏、秋 完成互動總次數 (0~3)
    this.activeEvent = null;   // 'sage_battle' | 'slime_battle'
    this.activeNpc = null;     // { key, name, x, y }
    this.dialogue = null;      // { speaker, portraitKey, text, options: [{ label, action }] }
    this.achievement = null;   // { title, subtitle, icon, timer, duration, kind }
    this.endingStep = 0;       // 冬季結局 5 步驟 (0..4)

    // 統計資料
    this.totalRunTime = 0;
    this.totalKills = 0;
    this.totalDamageTaken = 0;
    this.stageCompletedBanner = null;
    this.evolveBanner = null;
  }

  getCurrentStage() {
    return STAGE_DATA[this.stageIdx];
  }

  resetToHome() {
    this.enemyManager.clearAll();
    this.skillSystem.clearAll();
    this.stageIdx = 0;
    this.waveIdx = 0;
    this.hasHerb = false;
    this.hasMoonBlessing = false;
    this.interactionCount = 0;
    this.activeEvent = null;
    this.activeNpc = null;
    this.dialogue = null;
    this.achievement = null;
    this.endingStep = 0;
    this.stageCompletedBanner = null;
    this.evolveBanner = null;
    this.sceneManager.setStage(0);
    this.sceneManager.cameraX = 0;
    this.player.reset(0);
    this.state = 'INTRO';
    sfx.stopBgm();
  }

  startNewGame() {
    this.stageIdx = 0;
    this.waveIdx = 0;
    this.totalRunTime = 0;
    this.totalKills = 0;
    this.totalDamageTaken = 0;
    this.hasHerb = false;
    this.hasMoonBlessing = false;
    this.interactionCount = 0;
    this.activeEvent = null;
    this.activeNpc = null;
    this.dialogue = null;
    this.achievement = null;
    this.endingStep = 0;
    this.stageCompletedBanner = null;
    this.evolveBanner = null;

    this.enemyManager.clearAll();
    this.skillSystem.clearAll();
    this.sceneManager.setStage(0);
    this.sceneManager.cameraX = 0;
    this.player.reset(0);

    this.state = 'COMBAT';
    this.spawnCurrentWave();
    sfx.setSeasonBgm(0);
  }

  spawnCurrentWave() {
    const st = this.getCurrentStage();
    const count = st.waveCounts[this.waveIdx] || 5;
    this.enemyManager.clearAll();
    this.enemyManager.spawnWave(st.enemyType, count, this.waveIdx);
  }

  /**
   * 啟動季節事件對話 (不切換場景，背景遊戲進度暫停)
   */
  startSeasonEvent(stageIdx) {
    this.skillSystem.clearAll();
    this.player.isMoving = false;
    this.player.facingRight = true;

    if (stageIdx === 0) {
      // 1. 春季結束後 -> 賢者登場
      this.activeNpc = { key: 'sage', name: '賢者', x: 740, y: DEFAULT_LANE_Y };
      this.state = 'DIALOGUE';
      this.dialogue = {
        speaker: '春林奇遇',
        portraitKey: 'sage',
        text: '前方出現了一位散發神秘氣息的白袍賢者，是否與賢者對話？',
        options: [
          { label: '是', action: 'spring_talk_yes' },
          { label: '否', action: 'skip_to_next_stage' }
        ]
      };
    } else if (stageIdx === 1) {
      // 2. 夏季結束後 -> 月亮女神登場
      this.activeNpc = { key: 'moonGoddess', name: '月亮女神', x: 740, y: DEFAULT_LANE_Y };
      this.state = 'DIALOGUE';
      this.dialogue = {
        speaker: '夏空奇遇',
        portraitKey: 'moonGoddess',
        text: '柔和星輝之中現身了月亮女神，是否與月亮女神對話？',
        options: [
          { label: '是', action: 'summer_talk_yes' },
          { label: '否', action: 'skip_to_next_stage' }
        ]
      };
    } else if (stageIdx === 2) {
      // 3. 秋季結束後 -> 魔女登場
      this.activeNpc = { key: 'witchNpc', name: '魔女', x: 740, y: DEFAULT_LANE_Y };
      this.state = 'DIALOGUE';
      this.dialogue = {
        speaker: '秋林奇遇',
        portraitKey: 'witchNpc',
        text: '楓林幽暗處傳來一聲輕笑，現身了神祕魔女，是否與魔女對話？',
        options: [
          { label: '是', action: 'autumn_talk_yes' },
          { label: '否', action: 'skip_to_next_stage' }
        ]
      };
    }
  }

  /**
   * 第 4 關（冬之神域）開局若持有草藥，詢問是否恢復至全滿血量
   */
  startWinterHerbPrompt() {
    this.skillSystem.clearAll();
    this.player.isMoving = false;
    this.player.facingRight = true;
    this.activeNpc = null;
    this.state = 'DIALOGUE';
    this.dialogue = {
      speaker: '冬之試煉・草藥',
      portraitKey: 'herb',
      text: `踏入最終【冬之神域】前，行囊中仍保有珍貴的【草藥】（目前血量 ${Math.ceil(this.player.hp)} / ${this.player.maxHp}），是否使用草藥將血量恢復至全滿？`,
      options: [
        { label: '是（恢復全滿）', action: 'winter_use_herb_yes' },
        { label: '否（保留草藥）', action: 'winter_use_herb_no' }
      ]
    };
  }

  /**
   * 處理滑鼠點擊對話選項
   */
  handleDialogueChoice(action) {
    if (this.state !== 'DIALOGUE' && !(this.state === 'WINTER_ENDING' && this.endingStep === 3)) return;

    if (action === 'skip_to_next_stage') {
      this.dialogue = null;
      this.activeNpc = null;
      this.beginStageTransition();
      return;
    }

    // --- 春季賢者分支 ---
    if (action === 'spring_talk_yes') {
      this.dialogue = {
        speaker: '賢者',
        portraitKey: 'sage',
        text: '「年輕的小狐狸，想從老夫手中取得靈藥嗎？若能勝過我的火焰試煉，這株草藥便歸你了！」',
        options: [
          { label: '接受', action: 'spring_accept_fight' },
          { label: '拒絕', action: 'skip_to_next_stage' }
        ]
      };
      return;
    }
    if (action === 'spring_accept_fight') {
      this.dialogue = null;
      this.activeNpc = null;
      this.activeEvent = 'sage_battle';
      this.state = 'EVENT_COMBAT';
      this.enemyManager.spawnBossSage();
      return;
    }

    // --- 夏季月亮女神分支 ---
    if (action === 'summer_talk_yes') {
      if (this.hasHerb) {
        this.dialogue = {
          speaker: '月亮女神',
          portraitKey: 'moonGoddess',
          text: '「我受傷了，請問你能找到草藥治療我嗎？」（你正好持有草藥！）',
          options: [
            { label: '給予', action: 'summer_give_herb' },
            { label: '不給', action: 'skip_to_next_stage' }
          ]
        };
      } else {
        this.dialogue = {
          speaker: '月亮女神',
          portraitKey: 'moonGoddess',
          text: '「我受傷了，請問你能找到草藥治療我嗎？」',
          options: [
            { label: '我去幫你找找', action: 'summer_find_herb_fight' },
            { label: '我無法幫助你', action: 'skip_to_next_stage' }
          ]
        };
      }
      return;
    }
    if (action === 'summer_give_herb') {
      this.hasHerb = false;
      this.hasMoonBlessing = true;
      this.player.attackMultiplier = Number((this.player.attackMultiplier * 1.1).toFixed(4));
      this.interactionCount++;
      sfx.playEvolve();
      this.dialogue = {
        speaker: '月亮女神',
        portraitKey: 'moonGoddess',
        text: '「感謝你的仁慈與草藥！請收下月神祝福——你的攻擊力將永久提升 10%！」',
        options: [
          { label: '繼續前往下一場景', action: 'skip_to_next_stage' }
        ]
      };
      return;
    }
    if (action === 'summer_find_herb_fight') {
      this.dialogue = null;
      this.activeNpc = null;
      this.activeEvent = 'slime_battle';
      this.state = 'EVENT_COMBAT';
      this.enemyManager.spawnSlimePack();
      return;
    }

    // --- 秋季魔女分支 ---
    if (action === 'autumn_talk_yes') {
      this.dialogue = {
        speaker: '魔女',
        portraitKey: 'witchNpc',
        text: '「給我一點你的毛髮，直接助你幻化成人好不好？」',
        options: [
          { label: '好', action: 'autumn_agree_stewed' },
          { label: '不要', action: 'autumn_refuse_survive' }
        ]
      };
      return;
    }
    if (action === 'autumn_agree_stewed') {
      this.dialogue = null;
      this.activeNpc = null;
      this.triggerEndingAchievement(ACHIEVEMENTS.STEWED);
      return;
    }
    if (action === 'autumn_refuse_survive') {
      this.interactionCount++;
      this.dialogue = null;
      this.activeNpc = null;
      this.beginStageTransition();
      return;
    }

    // --- 冬季結局魔王台詞確認 ---
    if (action === 'demon_lord_finish') {
      this.dialogue = null;
      this.endingStep = 4;
      this.state = 'TO_BE_CONTINUED';
      return;
    }

    // --- 第 4 關開局草藥恢復血量詢問 ---
    if (action === 'winter_use_herb_yes') {
      this.player.hp = this.player.maxHp;
      this.player.displayHp = this.player.maxHp;
      this.hasHerb = false;
      this.dialogue = null;
      sfx.playEvolve();
      this.state = 'COMBAT';
      this.spawnCurrentWave();
      return;
    }
    if (action === 'winter_use_herb_no') {
      this.dialogue = null;
      this.state = 'COMBAT';
      this.spawnCurrentWave();
    }
  }

  triggerEndingAchievement(achDef) {
    this.skillSystem.clearAll();
    this.enemyManager.clearAll();
    this.activeEvent = null;
    this.state = 'ACHIEVEMENT_END';
    this.achievement = {
      ...achDef,
      timer: achDef.duration
    };
    sfx.stopBgm();
    sfx.playGameOver();
  }

  beginStageTransition() {
    const st = this.getCurrentStage();
    this.activeEvent = null;
    this.activeNpc = null;
    this.dialogue = null;
    this.state = 'STAGE_TRANSITION';
    this.stateTimer = 0;
    this.transitionPhase = 0;
    this.stageCompletedBanner = {
      stageName: st.name,
      waves: st.totalWaves,
      oldForm: FOX_FORMS[this.stageIdx].name
    };
    sfx.playWaveClear();
  }

  beginWinterEnding() {
    this.skillSystem.clearAll();
    this.enemyManager.clearAll();
    this.activeNpc = null;
    this.dialogue = null;
    this.state = 'WINTER_ENDING';
    this.endingStep = 0; // Step 0: 變身為狐妖
    this.stateTimer = 0;
    this.player.foxDemonMode = true;
    this.player.evolveAuraTimer = 1.6;
    this.player.facingRight = true;
    sfx.playVictory();
  }

  update(dt, keys, isPaused, moveAxis = null) {
    if (isPaused) return;

    if (this.state === 'INTRO' || this.state === 'TO_BE_CONTINUED' || this.state === 'GAMEOVER') {
      this.sceneManager.update(dt, 0);
      this.player.update(dt, keys, false);
      this.skillSystem.update(dt, this.player, this.enemyManager);
      return;
    }

    // 對話暫停背景遊戲進度
    if (this.state === 'DIALOGUE') {
      this.player.animTimer += dt;
      return;
    }

    // 結局性成就 (game over / 被燉來吃)：顯示幾秒後自動跳回首頁
    if (this.state === 'ACHIEVEMENT_END' && this.achievement) {
      this.achievement.timer -= dt;
      if (this.achievement.timer <= 0) {
        this.resetToHome();
      }
      return;
    }

    // 冬季結局 5 步驟自動時間軸
    if (this.state === 'WINTER_ENDING') {
      this.stateTimer += dt;
      this.skillSystem.update(dt, this.player, this.enemyManager);

      if (this.endingStep === 0) {
        // 1. 角色變身為狐妖
        this.sceneManager.update(dt, 0);
        this.player.update(dt, {}, false);
        this.player.isMoving = false;
        if (this.stateTimer >= 1.5) {
          this.endingStep = 1;
          this.stateTimer = 0;
          // 2. 依完成互動次數結算過場性成就
          const achDef =
            this.interactionCount === 0
              ? ACHIEVEMENTS.SOLO_HERO
              : this.interactionCount <= 2
                ? ACHIEVEMENTS.BORROW_STRENGTH
                : ACHIEVEMENTS.FOX_ADVENTURE;
          this.achievement = { ...achDef, timer: achDef.duration };
          sfx.playEvolve();
        }
      } else if (this.endingStep === 1) {
        // 2. 過場性成就顯示數秒後自動消失並繼續劇情
        this.sceneManager.update(dt, 0);
        this.player.update(dt, {}, false);
        this.achievement.timer -= dt;
        if (this.achievement.timer <= 0) {
          this.achievement = null;
          this.endingStep = 2;
          this.stateTimer = 0;
        }
      } else if (this.endingStep === 2) {
        // 3. 主角退場：狐妖繼續向右走直到完全走出畫面外消失
        this.sceneManager.update(dt, 180);
        this.player.animTimer += dt;
        this.player.isMoving = true;
        this.player.facingRight = true;
        this.player.x += 340 * dt;
        if (this.player.x > CANVAS_WIDTH + 135) {
          this.endingStep = 3;
          this.stateTimer = 0;
          // 4. 魔王登場並顯示台詞
          this.activeNpc = { key: 'demonLord', name: '魔王', x: 760, y: DEFAULT_LANE_Y + 10 };
          this.dialogue = {
            speaker: '魔王',
            portraitKey: 'demonLord',
            text: '「哎呀，看來又有新鮮的玩物出現了」',
            options: [
              { label: '……（未完待續）', action: 'demon_lord_finish' }
            ]
          };
        }
      } else if (this.endingStep === 3) {
        // 4. 魔王台詞顯示後自動切入「未完待續」(亦可點擊提前進入)
        this.sceneManager.update(dt, 0);
        if (this.stateTimer >= 4.0) {
          this.dialogue = null;
          this.endingStep = 4;
          this.state = 'TO_BE_CONTINUED';
        }
      }
      return;
    }

    this.totalRunTime += dt;

    // 追蹤本幀前敵人數量
    const prevAlive = this.enemyManager.getAliveOrDyingCount();

    // --- 常規戰鬥 / 奇遇戰鬥 (賢者戰 & 夏季小怪戰) ---
    if (this.state === 'COMBAT' || this.state === 'EVENT_COMBAT') {
      this.sceneManager.update(dt, 28);
      const hpBefore = this.player.hp;
      this.player.update(dt, keys, true, moveAxis);
      if (this.player.hp < hpBefore) {
        this.totalDamageTaken += Math.round(hpBefore - this.player.hp);
      }

      this.enemyManager.update(dt, this.player, this.skillSystem);
      this.skillSystem.update(dt, this.player, this.enemyManager);

      const nowAlive = this.enemyManager.getAliveOrDyingCount();
      if (nowAlive < prevAlive) {
        this.totalKills += (prevAlive - nowAlive);
      }

      // 失敗檢查
      if (this.player.hp <= 0) {
        if (this.state === 'EVENT_COMBAT') {
          // 賢者戰或夏季小怪戰失敗 -> 觸發成就 game over -> 自動跳回首頁
          this.triggerEndingAchievement(ACHIEVEMENTS.GAME_OVER);
        } else {
          this.state = 'GAMEOVER';
          sfx.stopBgm();
          sfx.playGameOver();
        }
        return;
      }

      // 勝利清場檢查
      if (nowAlive === 0) {
        this.skillSystem.clearAll();

        if (this.state === 'EVENT_COMBAT') {
          if (this.activeEvent === 'sage_battle') {
            // 打贏賢者 -> 獲得草藥，計入 1 次完成互動
            this.hasHerb = true;
            this.interactionCount++;
            this.activeEvent = null;
            this.activeNpc = { key: 'sage', name: '賢者', x: 740, y: DEFAULT_LANE_Y };
            this.state = 'DIALOGUE';
            sfx.playEvolve();
            this.dialogue = {
              speaker: '賢者',
              portraitKey: 'sage',
              text: '「果然好身手！這株珍貴的【草藥】便贈予你了，祝你一路順風。」（右上角已獲得草藥）',
              options: [
                { label: '收下草藥，繼續前進', action: 'skip_to_next_stage' }
              ]
            };
          } else if (this.activeEvent === 'slime_battle') {
            // 打贏夏季小怪 -> 獲得草藥並自動給予月亮女神 -> 永久 +10% 攻擊力，計入 1 次完成互動
            this.hasHerb = false;
            this.hasMoonBlessing = true;
            this.player.attackMultiplier = Number((this.player.attackMultiplier * 1.1).toFixed(4));
            this.interactionCount++;
            this.activeEvent = null;
            this.activeNpc = { key: 'moonGoddess', name: '月亮女神', x: 740, y: DEFAULT_LANE_Y };
            this.state = 'DIALOGUE';
            sfx.playEvolve();
            this.dialogue = {
              speaker: '月亮女神',
              portraitKey: 'moonGoddess',
              text: '「你成功擊退小怪找回草藥了！我已收下草藥治癒傷勢，賜予你【月亮祝福：攻擊力永久 +10%】！」',
              options: [
                { label: '感謝女神，繼續前進', action: 'skip_to_next_stage' }
              ]
            };
          }
          return;
        }

        // 常規季節波數清空
        const st = this.getCurrentStage();
        if (this.waveIdx + 1 < st.totalWaves) {
          this.state = 'WAVE_ADVANCE';
          this.stateTimer = 1.45;
          sfx.playWaveClear();
        } else {
          // 該季節全部波數打完！
          if (this.stageIdx < 3) {
            // 春/夏/秋 結束後：場景先不切換，觸發對應季節 NPC 奇遇對話事件！
            this.startSeasonEvent(this.stageIdx);
          } else {
            // 冬季第 10 波結束後：執行 5 步驟結局動畫時間軸！
            this.beginWinterEnding();
          }
        }
      }
      return;
    }

    if (this.state === 'WAVE_ADVANCE') {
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

      if (this.transitionPhase === 0) {
        this.sceneManager.update(dt, 420);
        this.player.updateAutoAdvance(dt, 300, DEFAULT_LANE_Y);
        if (this.stateTimer >= 1.3) {
          this.transitionPhase = 1;
          this.stateTimer = 0;

          this.stageIdx++;
          this.waveIdx = 0;
          this.sceneManager.setStage(this.stageIdx);
          this.player.evolveTo(this.stageIdx);
          sfx.setSeasonBgm(this.stageIdx);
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
        this.sceneManager.update(dt, 90);
        this.player.update(dt, {}, false);
        this.player.isMoving = false;
        if (this.stateTimer >= 2.4) {
          this.transitionPhase = 2;
          this.stateTimer = 0;
        }
      } else {
        this.sceneManager.update(dt, 260);
        this.player.updateAutoAdvance(dt, 220, DEFAULT_LANE_Y);
        if (this.stateTimer >= 0.8) {
          this.stageCompletedBanner = null;
          this.evolveBanner = null;
          if (this.stageIdx === 3 && this.hasHerb) {
            this.startWinterHerbPrompt();
          } else {
            this.state = 'COMBAT';
            this.spawnCurrentWave();
          }
        }
      }
    }
  }
}
