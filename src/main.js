import { Player } from './player.js';

// ==========================================
// 【組員模組預留引入區塊】
// 範例：
// import { ObstacleManager } from './obstacles.js'; // 障礙物管理
// import { ScoreBoard } from './score.js';          // 計分板
// import { SoundEffect } from './audio.js';         // 音效管理
// ==========================================

// 初始化 Canvas
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// 實例化玩家綠色方塊
const player = new Player(canvas.width, canvas.height);

// ==========================================
// 【組員模組實例化預留區塊】
// const obstacles = new ObstacleManager(canvas.width, canvas.height);
// const score = new ScoreBoard();
// ==========================================

// 鍵盤輸入監聽
const keys = {};

window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

// 遊戲主循環 (Game Loop)
function gameLoop() {
  // 1. 清除畫布
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 2. 邏輯更新 (Update)
  player.update(keys);
  // 【組員更新邏輯預留】：例如 obstacles.update(); score.update();

  // 3. 畫面繪製 (Render)
  player.draw(ctx);
  // 【組員繪製邏輯預留】：例如 obstacles.draw(ctx); score.draw(ctx);

  // 4. 循環呼叫下一幀
  requestAnimationFrame(gameLoop);
}

// 啟動遊戲循環
requestAnimationFrame(gameLoop);
