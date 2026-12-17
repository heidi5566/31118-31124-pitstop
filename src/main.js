import { CANVAS_WIDTH, CANVAS_HEIGHT } from './config.js';
import { SceneManager } from './scene.js';
import { Player } from './player.js';
import { EnemyManager } from './enemies.js';
import { SkillSystem } from './skills.js';
import { WaveManager } from './waveManager.js';
import { UIRenderer } from './ui.js';
import { sfx } from './audio.js';

/**
 * 遊戲主入口與核心循環 (Game Loop)
 * 整合四季場景、主角進化、2.5D 深度排序、NPC 奇遇對話、成就與結局時間軸
 */
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const sceneManager = new SceneManager();
const player = new Player();
const enemyManager = new EnemyManager();
const skillSystem = new SkillSystem();
const waveManager = new WaveManager(player, enemyManager, sceneManager, skillSystem);
const ui = new UIRenderer();

const keys = {};
const mousePos = { x: -1, y: -1 };
let isPaused = false;

function isFightingState() {
  return waveManager.state === 'COMBAT' || waveManager.state === 'EVENT_COMBAT';
}

function handleBasicAttack() {
  if (isFightingState() && !isPaused && player.canBasicAttack()) {
    player.triggerBasicAttack();
    skillSystem.castBasicAttack(player);
  }
}

function handleSpecialSkill() {
  if (isFightingState() && !isPaused && player.canUseSkill()) {
    player.triggerSkill();
    skillSystem.castSpecialSkill(player);
  }
}

function handleJump() {
  if (isFightingState() && !isPaused) {
    player.tryJump();
  }
}

function handleDash() {
  if (isFightingState() && !isPaused) {
    player.tryDash(keys);
  }
}

function toCanvasCoords(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * CANVAS_WIDTH,
    y: ((clientY - rect.top) / rect.height) * CANVAS_HEIGHT
  };
}

canvas.addEventListener('mousemove', (e) => {
  const pt = toCanvasCoords(e.clientX, e.clientY);
  mousePos.x = pt.x;
  mousePos.y = pt.y;
});

window.addEventListener('keydown', (e) => {
  sfx.ensure();

  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    e.preventDefault();
  }

  // Esc 切換暫停選單 (對話中與結局中不可暫停)
  if (e.code === 'Escape') {
    if (isFightingState() || waveManager.state === 'WAVE_ADVANCE') {
      isPaused = !isPaused;
    }
    return;
  }

  // 介紹畫面開始
  if (waveManager.state === 'INTRO') {
    if (e.code === 'Enter' || e.code === 'Space') {
      waveManager.startNewGame();
    }
    return;
  }

  // 暫停畫面快速重開
  if (isPaused) {
    if (e.code === 'KeyR') {
      isPaused = false;
      waveManager.startNewGame();
    }
    return;
  }

  // 未完待續 / 陣亡畫面
  if (waveManager.state === 'TO_BE_CONTINUED') {
    if (e.code === 'Enter' || e.code === 'KeyR') {
      waveManager.resetToHome();
    }
    return;
  }
  if (waveManager.state === 'GAMEOVER') {
    if (e.code === 'Enter' || e.code === 'KeyR') {
      waveManager.startNewGame();
    }
    return;
  }

  // 對話狀態禁止鍵盤操作對話或推進
  if (!isFightingState() && waveManager.state !== 'WAVE_ADVANCE') {
    return;
  }

  const isRepeat = !!keys[e.code];
  keys[e.code] = true;

  if (!isRepeat) {
    if (e.code === 'Space') handleJump();
    else if (e.code === 'KeyJ') handleBasicAttack();
    else if (e.code === 'KeyK' || e.code === 'KeyE') handleSpecialSkill();
    else if (e.code === 'KeyL' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') handleDash();
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

canvas.addEventListener('mousedown', (e) => {
  sfx.ensure();
  const pt = toCanvasCoords(e.clientX, e.clientY);
  const mx = pt.x;
  const my = pt.y;

  if (waveManager.state === 'INTRO') {
    waveManager.startNewGame();
    return;
  }

  // 所有對話選項一律使用滑鼠點擊觸發
  if (waveManager.state === 'DIALOGUE' || (waveManager.state === 'WINTER_ENDING' && waveManager.endingStep === 3)) {
    const choice = ui.hitTestDialogue(mx, my);
    if (choice) {
      waveManager.handleDialogueChoice(choice);
    }
    return;
  }

  if (isPaused) {
    const hit = ui.hitTestButtons(mx, my);
    if (hit === 'resume') isPaused = false;
    else if (hit === 'restart') {
      isPaused = false;
      waveManager.startNewGame();
    }
    return;
  }

  if (waveManager.state === 'TO_BE_CONTINUED') {
    const hit = ui.hitTestButtons(mx, my);
    if (hit === 'home') waveManager.resetToHome();
    return;
  }

  if (waveManager.state === 'GAMEOVER') {
    const hit = ui.hitTestButtons(mx, my);
    if (hit === 'home') waveManager.startNewGame();
    return;
  }

  if (isFightingState()) {
    const hitBtn = ui.hitTestButtons(mx, my);
    if (hitBtn === 'basic') handleBasicAttack();
    else if (hitBtn === 'skill') handleSpecialSkill();
    else if (hitBtn === 'jump') handleJump();
    else if (hitBtn === 'dash') handleDash();
    else if (e.button === 0) handleBasicAttack();
  }
});

// 2.5D 景深繪製排序 (依地面 Y 座標由遠到近繪製)
function renderActorsDepthSorted(ctx) {
  const renderList = [
    { y: player.y, draw: () => player.draw(ctx) },
    ...enemyManager.enemies.map((e) => ({
      y: e.y + (e.type === 'eagle' ? 12 : 0),
      draw: () => enemyManager.drawEnemy(ctx, e)
    }))
  ];

  if (waveManager.activeNpc) {
    renderList.push({
      y: waveManager.activeNpc.y,
      draw: () => ui.drawActiveNpc(ctx, waveManager)
    });
  }

  renderList.sort((a, b) => a.y - b.y);
  for (const item of renderList) {
    item.draw();
  }
}

let lastTime = performance.now();

function gameLoop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (!isPaused && isFightingState() && keys['KeyJ']) {
    handleBasicAttack();
  }

  // 1. 更新邏輯
  waveManager.update(dt, keys, isPaused);

  // 2. 繪製背景與 2.5D 舞台
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  sceneManager.drawBackground(ctx);

  // 3. 2.5D 深度排序繪製主角、NPC 與敵人
  renderActorsDepthSorted(ctx);

  // 4. 繪製技能彈道、黏液地面障礙、命中特效與飄浮傷害數字
  skillSystem.draw(ctx);

  // 5. 繪製飄落前景粒子
  sceneManager.drawForegroundParticles(ctx);

  // 6. 繪製 HUD 與各階段視窗
  ui.drawHUD(ctx, waveManager, player, enemyManager);

  if (waveManager.state === 'STAGE_TRANSITION') {
    ui.drawStageTransition(ctx, waveManager);
  } else if (waveManager.state === 'DIALOGUE') {
    ui.drawDialogueOverlay(ctx, waveManager, mousePos);
  } else if (waveManager.state === 'ACHIEVEMENT_END') {
    ui.drawAchievement(ctx, waveManager.achievement);
  } else if (waveManager.state === 'WINTER_ENDING') {
    if (waveManager.endingStep === 0) {
      ui.drawWinterTransformBanner(ctx);
    } else if (waveManager.endingStep === 1 && waveManager.achievement) {
      ui.drawAchievement(ctx, waveManager.achievement);
    } else if (waveManager.endingStep === 3 && waveManager.dialogue) {
      ui.drawDialogueOverlay(ctx, waveManager, mousePos);
    }
  } else if (waveManager.state === 'INTRO') {
    ui.drawIntroOverlay(ctx);
  } else if (waveManager.state === 'TO_BE_CONTINUED' || waveManager.state === 'GAMEOVER') {
    ui.drawEndOverlay(ctx, waveManager, player);
  }

  if (isPaused && (isFightingState() || waveManager.state === 'WAVE_ADVANCE')) {
    ui.drawPauseOverlay(ctx, waveManager, player);
  }

  requestAnimationFrame(gameLoop);
}

window.__FOX_GAME__ = {
  waveManager,
  player,
  enemyManager,
  sceneManager,
  skillSystem,
  ui,
  sfx
};

requestAnimationFrame(gameLoop);
