import { CANVAS_WIDTH, LANE_MIN_Y, LANE_MAX_Y } from './config.js';
import { sfx } from './audio.js';

let NEXT_ENEMY_ID = 1;

/**
 * 敵人實例類別
 */
class Enemy {
  constructor(type, x, y, waveIndex, isElite = false) {
    this.id = NEXT_ENEMY_ID++;
    this.type = type; // 'mon3' | 'eagle' | 'witch' | 'wizard'
    this.isElite = isElite;
    this.x = x;
    this.y = y;
    this.flyHeight = type === 'eagle' ? 46 : 0;

    // 依敵人類型與波次設定數值
    const waveScale = 1 + waveIndex * 0.14;
    if (type === 'mon3') {
      this.maxHp = Math.round(58 * waveScale);
      this.speed = 115 + waveIndex * 10;
      this.damage = 10;
      this.attackRange = 74;
      this.attackCooldownMax = 1.65;
      this.hitRadius = 32;
      this.hitHeight = 64;
      this.dieDuration = 0.65;
      this.isRanged = false;
    } else if (type === 'sage') {
      // 春季奇遇 BOSS：賢者（普通遠程「火攻擊」）
      this.maxHp = 210;
      this.speed = 110;
      this.damage = 16;
      this.attackRange = 640;
      this.attackCooldownMax = 1.95;
      this.hitRadius = 38;
      this.hitHeight = 148;
      this.dieDuration = 0.75;
      this.isRanged = true;
    } else if (type === 'slime') {
      // 夏季奇遇敵人：小怪（會在地板吐出黏液）
      this.maxHp = 95;
      this.speed = 145;
      this.damage = 11;
      this.attackRange = 780;
      this.attackCooldownMax = 2.0;
      this.hitRadius = 32;
      this.hitHeight = 64;
      this.dieDuration = 0.65;
      this.isRanged = false;
    } else if (type === 'eagle') {
      this.maxHp = Math.round(78 * waveScale);
      this.speed = 155 + waveIndex * 10;
      this.damage = 13;
      this.attackRange = 86;
      this.attackCooldownMax = 1.55;
      this.hitRadius = 40;
      this.hitHeight = 68;
      this.dieDuration = 0.55;
      this.isRanged = false;
    } else if (type === 'witch') {
      this.variant = Math.random() < 0.35 || isElite ? 'light' : 'dark';
      this.maxHp = Math.round((isElite ? 145 : 102) * waveScale);
      this.speed = 105 + waveIndex * 6;
      this.damage = isElite ? 16 : 13;
      this.attackRange = 540 + Math.random() * 140;
      this.attackCooldownMax = isElite ? 1.8 : 2.2;
      this.hitRadius = 30;
      this.hitHeight = 76;
      this.dieDuration = 0.58;
      this.isRanged = true;
    } else {
      // wizard
      this.maxHp = Math.round((isElite ? 220 : 138) * waveScale);
      this.speed = 96 + waveIndex * 5;
      this.damage = isElite ? 20 : 16;
      this.attackRange = 590 + Math.random() * 150;
      this.attackCooldownMax = isElite ? 1.7 : 2.15;
      this.hitRadius = 32;
      this.hitHeight = 82;
      this.dieDuration = 0.68;
      this.isRanged = true;
    }

    this.hp = this.maxHp;
    this.displayHp = this.maxHp;

    // 狀態機: 'enter' -> 'chase' | 'windup' | 'attack' | 'hurt' -> 'dying' -> 'dead'
    this.state = 'enter';
    this.stateTimer = 0;
    this.animTimer = Math.random() * 2;
    this.attackCooldown = type === 'slime' ? (0.35 + Math.random() * 0.45) : (0.5 + Math.random() * 0.9);
    this.hasStruckInSwing = false;

    // 異常狀態 (雪攻擊緩速、冰錐冰凍)
    this.slowTimer = 0;
    this.freezeTimer = 0;
    this.enteredArena = false;
  }

  isAlive() {
    return this.state !== 'dying' && this.state !== 'dead' && this.hp > 0;
  }

  takeDamage(amount, slowDuration = 0, freezeDuration = 0) {
    if (!this.isAlive()) return;
    this.hp = Math.max(0, this.hp - amount);

    if (slowDuration > 0) this.slowTimer = Math.max(this.slowTimer, slowDuration);
    if (freezeDuration > 0) this.freezeTimer = Math.max(this.freezeTimer, freezeDuration);

    // 擊退一小步 (不會退到畫面外太遠)
    this.x = Math.min(CANVAS_WIDTH - 48, this.x + 14);

    if (this.hp <= 0) {
      this.state = 'dying';
      this.stateTimer = this.dieDuration;
      sfx.playEnemyDie();
    } else {
      // 短暫受傷硬直表現
      if (this.state !== 'windup' && this.state !== 'attack') {
        this.state = 'hurt';
        this.stateTimer = 0.22;
      } else {
        this.hurtFlash = 0.16;
      }
    }
  }

  update(dt, player, skillSystem) {
    this.animTimer += dt;

    // 延遲黃色血條平滑下降
    if (this.displayHp > this.hp) {
      this.displayHp = Math.max(this.hp, this.displayHp - 130 * dt);
    }

    if (this.state === 'dying') {
      this.stateTimer -= dt;
      if (this.type === 'eagle') {
        this.flyHeight = Math.max(0, this.flyHeight - 100 * dt);
      }
      if (this.stateTimer <= 0) {
        this.state = 'dead';
      }
      return;
    }

    if (this.state === 'dead') return;

    if (this.hurtFlash > 0) this.hurtFlash -= dt;
    if (this.slowTimer > 0) this.slowTimer -= dt;
    if (this.freezeTimer > 0) {
      this.freezeTimer -= dt;
      return; // 冰凍時暫時定身無法移動或攻擊
    }

    if (this.attackCooldown > 0) {
      this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    }

    const moveSpeed = this.speed * (this.slowTimer > 0 ? 0.45 : 1.0);

    // 先從右側進入畫面內
    if (this.state === 'enter') {
      this.x -= moveSpeed * 1.15 * dt;
      if (this.x <= CANVAS_WIDTH - 85) {
        this.enteredArena = true;
        this.state = 'chase';
      }
      return;
    }

    if (this.state === 'hurt') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.state = 'chase';
      }
      return;
    }

    const dxToPlayer = this.x - player.x;
    const dyToPlayer = player.y - this.y;
    const dist2D = Math.hypot(dxToPlayer, dyToPlayer);

    // 攻擊前搖 (紅色預告，方便玩家用 L / W / S / Space 閃避)
    if (this.state === 'windup') {
      this.stateTimer -= dt;
      if (this.type === 'eagle') {
        // 老鷹蓄力俯衝微降
        this.flyHeight = Math.max(24, this.flyHeight - 30 * dt);
      }
      if (this.stateTimer <= 0) {
        this.state = 'attack';
        this.stateTimer = this.type === 'wizard' ? 0.52 : 0.42;
        this.hasStruckInSwing = false;
      }
      return;
    }

    // 攻擊出手
    if (this.state === 'attack') {
      this.stateTimer -= dt;
      if (!this.hasStruckInSwing && this.stateTimer <= 0.24) {
        this.hasStruckInSwing = true;

        if (this.isRanged) {
          // 賢者火攻擊 / 美魔女 / 巫師：發射遠程法球向左飛向主角
          const aimDx = player.x - (this.x - 24);
          const aimDy = player.y - this.y;
          const len = Math.hypot(aimDx, aimDy) || 1;
          const projSpeed = this.type === 'wizard' ? 410 : this.type === 'sage' ? 390 : 355;
          const style = this.type === 'sage' ? 'sage_fire' : this.type;
          skillSystem.spawnEnemyProjectile(
            this.x - 28,
            this.y,
            34,
            (aimDx / len) * projSpeed,
            (aimDy / len) * projSpeed * 0.75,
            this.damage,
            style
          );
        } else if (this.type === 'slime') {
          // 夏季小怪技能：往地板吐出黏液障礙物（接觸扣血與緩速）
          const targetX = Math.max(120, Math.min(CANVAS_WIDTH - 120, (this.x + player.x) * 0.5));
          const targetY = Math.max(LANE_MIN_Y + 12, Math.min(LANE_MAX_Y - 12, player.y + (Math.random() - 0.5) * 32));
          skillSystem.spawnSlimePuddle(targetX, targetY);
          const hitDistX = Math.abs(this.x - player.x);
          const hitDistY = Math.abs(this.y - player.y);
          if (hitDistX < 75 && hitDistY < 45 && player.jumpZ < 50) {
            if (player.takeDamage(this.damage)) {
              skillSystem.spawnFloatingText(player.x, player.y - player.jumpZ - 85, `-${this.damage}`, '#ef4444', 22);
            }
          }
        } else {
          // 近戰突襲 (mon3 / 老鷹)
          const hitDistX = Math.abs(this.x - player.x);
          const hitDistY = Math.abs(this.y - player.y);
          if (hitDistX < this.attackRange + 28 && hitDistY < 48 && player.jumpZ < 68) {
            if (player.takeDamage(this.damage)) {
              skillSystem.spawnFloatingText(player.x, player.y - player.jumpZ - 85, `-${this.damage}`, '#ef4444', 22);
            }
          }
        }
      }

      if (this.stateTimer <= 0) {
        this.state = 'chase';
        this.attackCooldown = this.attackCooldownMax;
        if (this.type === 'eagle') this.flyHeight = 46;
      }
      return;
    }

    // 追擊 / 走位邏輯
    if (this.isRanged) {
      // 遠程法師：進入射程且與玩家線道大致對齊後即可施法
      const targetX = Math.max(player.x + 280, Math.min(CANVAS_WIDTH - 105, this.x));
      if (this.x > targetX + 18) {
        this.x -= moveSpeed * dt;
      } else if (dxToPlayer < 170 && this.x < CANVAS_WIDTH - 120) {
        // 太近時稍微後退拉開距離
        this.x += moveSpeed * 0.65 * dt;
      }

      if (Math.abs(dyToPlayer) > 22) {
        this.y += Math.sign(dyToPlayer) * moveSpeed * 0.68 * dt;
      }

      if (this.attackCooldown <= 0 && dxToPlayer > 80 && dxToPlayer <= this.attackRange && Math.abs(dyToPlayer) < 60) {
        this.state = 'windup';
        this.stateTimer = 0.48;
      }
    } else {
      // 近戰 (mon3 / 老鷹)：朝主角方向前進並對齊線道
      const stopX = player.x + 56;
      if (Math.abs(this.x - stopX) > 12) {
        this.x += Math.sign(stopX - this.x) * moveSpeed * dt;
      }
      if (Math.abs(dyToPlayer) > 12) {
        this.y += Math.sign(dyToPlayer) * moveSpeed * 0.72 * dt;
      }

      if (this.attackCooldown <= 0 && dist2D <= this.attackRange + 24 && Math.abs(dyToPlayer) < (this.type === 'slime' ? 95 : 38)) {
        this.state = 'windup';
        this.stateTimer = 0.42;
      }
    }

    // 確保已經進場的敵人絕對不會卡在畫面外
    if (this.enteredArena) {
      this.x = Math.max(105, Math.min(CANVAS_WIDTH - 75, this.x));
    }
    this.y = Math.max(LANE_MIN_Y, Math.min(LANE_MAX_Y, this.y));
  }
}

/**
 * 敵人管理與素材繪製模組
 */
export class EnemyManager {
  constructor() {
    this.enemies = [];
    this.assets = this.loadAssets();
  }

  loadImage(src) {
    const img = new Image();
    img.src = src;
    img.ready = false;
    img.onload = () => { img.ready = true; };
    return img;
  }

  loadAssets() {
    return {
      mon3Idle: this.loadImage('./assets/enemies/mon3_idle.png'),
      mon3Attack: this.loadImage('./assets/enemies/mon3_attack.png'),
      mon3Die: this.loadImage('./assets/enemies/mon3_die.png'),
      slimeIdle: this.loadImage('./assets/enemies/slime_idle.png'),
      slimeAttack: this.loadImage('./assets/enemies/slime_attack.png'),
      slimeDie: this.loadImage('./assets/enemies/slime_die.png'),
      sage: this.loadImage('./assets/npcs/sage.png'),
      eagle: this.loadImage('./assets/eagle_flying.png'),
      witchDark: this.loadImage('./美魔女/PNG/48x64/mage-dark.png'),
      witchLight: this.loadImage('./美魔女/PNG/48x64/mage-light.png'),
      wizardIdle: this.loadImage('./巫師/mage zip/mage_idle.png'),
      wizardWalk: this.loadImage('./巫師/mage zip/walk left.png'),
      wizardAttack: this.loadImage('./巫師/mage zip/attack left.png')
    };
  }

  clearAll() {
    this.enemies = [];
  }

  /**
   * 依關卡與波數生成整波敵人 (全部從畫面右側出現)
   */
  spawnWave(type, count, waveIndex) {
    for (let i = 0; i < count; i++) {
      const spawnX = CANVAS_WIDTH - 30 + (i % 3) * 75 + Math.floor(i / 3) * 85 + Math.random() * 25;
      const laneRatio = count === 1 ? 0.5 : i / (count - 1);
      const spawnY = LANE_MIN_Y + 24 + laneRatio * (LANE_MAX_Y - LANE_MIN_Y - 48) + (Math.random() - 0.5) * 20;
      const isElite = (waveIndex >= 4 && i === count - 1);
      this.enemies.push(new Enemy(type, spawnX, Math.max(LANE_MIN_Y, Math.min(LANE_MAX_Y, spawnY)), waveIndex, isElite));
    }
  }

  spawnBossSage() {
    this.clearAll();
    const sage = new Enemy('sage', 920, (LANE_MIN_Y + LANE_MAX_Y) / 2, 1, false);
    sage.enteredArena = true;
    sage.state = 'chase';
    this.enemies.push(sage);
  }

  spawnSlimePack() {
    this.clearAll();
    for (let i = 0; i < 3; i++) {
      const sy = LANE_MIN_Y + 38 + i * 62;
      this.enemies.push(new Enemy('slime', 980 + i * 85, sy, 1, false));
    }
  }

  /**
   * 目前尚未完全死亡消散的敵人數量 (用於波次推進判斷)
   */
  getAliveOrDyingCount() {
    return this.enemies.filter((e) => e.state !== 'dead').length;
  }

  getActiveCombatCount() {
    return this.enemies.filter((e) => e.isAlive()).length;
  }

  update(dt, player, skillSystem) {
    // 更新所有敵人
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.update(dt, player, skillSystem);
      if (e.state === 'dead') {
        this.enemies.splice(i, 1);
      }
    }

    // 敵人之間柔和分離力 + 與主角避免模型過度重疊穿插
    for (let i = 0; i < this.enemies.length; i++) {
      const a = this.enemies[i];
      if (!a.isAlive()) continue;

      // 敵我最小距離推離
      const pdx = a.x - player.x;
      const pdy = a.y - player.y;
      const pDist = Math.hypot(pdx, pdy);
      if (pDist > 0.1 && pDist < 42 && player.jumpZ < 30) {
        const push = (42 - pDist) * 0.5;
        a.x += (pdx / pDist) * push;
        a.y += (pdy / pDist) * push * 0.5;
      }

      // 敵敵分離
      for (let j = i + 1; j < this.enemies.length; j++) {
        const b = this.enemies[j];
        if (!b.isAlive()) continue;
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const d = Math.hypot(dx, dy);
        if (d > 0.1 && d < 46) {
          const push = (46 - d) * 0.35;
          a.x += (dx / d) * push;
          a.y += (dy / d) * push;
          b.x -= (dx / d) * push;
          b.y -= (dy / d) * push;
        }
      }
    }
  }

  drawEnemy(ctx, e) {
    ctx.save();

    // 1. 地面陰影 (老鷹在空中時影子依然貼地，展現飛行高度)
    const shadowScale = e.type === 'eagle' ? 0.85 : 1.0;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    ctx.beginPath();
    ctx.ellipse(e.x, e.y + 4, 28 * shadowScale, 9 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // 攻擊前搖紅色警戒圈 (參考 Mountain Patrol 紅色預告)
    if (e.state === 'windup') {
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.9)';
      ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + 2, 34, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    const bob = e.type === 'eagle' ? Math.sin(e.animTimer * 7) * 7 : 0;
    const drawY = e.y - e.flyHeight + bob;

    // 死亡淡出或冰凍濾鏡
    if (e.state === 'dying') {
      ctx.globalAlpha = Math.max(0, e.stateTimer / e.dieDuration);
    }

    ctx.save();
    ctx.translate(e.x, drawY);
    if (e.state === 'hurt' || e.hurtFlash > 0) {
      ctx.filter = 'brightness(1.85) contrast(1.2)';
    } else if (e.freezeTimer > 0) {
      ctx.filter = 'hue-rotate(165deg) brightness(1.35) saturate(1.4)';
    } else if (e.slowTimer > 0) {
      ctx.filter = 'hue-rotate(155deg) brightness(1.15)';
    }

    ctx.imageSmoothingEnabled = false;
    const scale = e.isElite ? 1.25 : 1.0;
    ctx.scale(scale, scale);

    if (e.type === 'mon3' || e.type === 'slime') {
      this.drawMon3OrSlime(ctx, e);
    } else if (e.type === 'sage') {
      this.drawSage(ctx, e);
    } else if (e.type === 'eagle') {
      this.drawEagle(ctx, e);
    } else if (e.type === 'witch') {
      this.drawWitch(ctx, e);
    } else {
      this.drawWizard(ctx, e);
    }
    ctx.restore();

    // 冰凍冰塊外罩
    if (e.freezeTimer > 0 && e.isAlive()) {
      ctx.fillStyle = 'rgba(147, 197, 253, 0.35)';
      ctx.strokeStyle = '#bfdbfe';
      ctx.lineWidth = 2;
      ctx.fillRect(e.x - 24, drawY - 64, 48, 66);
      ctx.strokeRect(e.x - 24, drawY - 64, 48, 66);
    }

    // 2. 敵人頭頂血條 (含黃色延遲扣血條)
    if (e.isAlive()) {
      const barW = 54;
      const barH = 7;
      const bx = e.x - barW / 2;
      const by = drawY - e.hitHeight - 16;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);

      const dispRatio = Math.max(0, e.displayHp / e.maxHp);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(bx, by, barW * dispRatio, barH);

      const hpRatio = Math.max(0, e.hp / e.maxHp);
      ctx.fillStyle = e.isElite ? '#f97316' : '#ef4444';
      ctx.fillRect(bx, by, barW * hpRatio, barH);
    }

    ctx.restore();
  }

  drawMon3OrSlime(ctx, e) {
    // mon3 / slime 原始圖片面朝右，水平翻轉使其面向左方主角
    ctx.scale(-1, 1);
    const size = 82;
    const isSlime = e.type === 'slime';
    const idleImg = isSlime ? this.assets.slimeIdle : this.assets.mon3Idle;
    const atkImg = isSlime ? this.assets.slimeAttack : this.assets.mon3Attack;
    const dieImg = isSlime ? this.assets.slimeDie : this.assets.mon3Die;

    if (e.state === 'dying') {
      if (dieImg.ready) {
        const progress = 1 - Math.max(0, e.stateTimer / e.dieDuration);
        const frame = Math.min(10, Math.floor(progress * 11));
        ctx.drawImage(dieImg, frame * 64, 0, 64, 64, -size / 2, -size + 10, size, size);
      }
    } else if (e.state === 'hurt') {
      if (dieImg.ready) {
        const frame = 1 + (Math.floor(e.animTimer * 14) % 2);
        ctx.drawImage(dieImg, frame * 64, 0, 64, 64, -size / 2, -size + 10, size, size);
      }
    } else if (e.state === 'attack' || e.state === 'windup') {
      if (atkImg.ready) {
        const frame = Math.floor(e.animTimer * 12) % 5;
        ctx.drawImage(atkImg, frame * 64, 0, 64, 64, -size / 2, -size + 10, size, size);
      }
    } else {
      if (idleImg.ready) {
        const frame = Math.floor(e.animTimer * 9) % 5;
        ctx.drawImage(idleImg, frame * 64, 0, 64, 64, -size / 2, -size + 10, size, size);
      }
    }
  }

  drawSage(ctx, e) {
    const img = this.assets.sage;
    const bob = Math.sin(e.animTimer * 3.5) * 4;
    if (img.ready) {
      const h = 156;
      const w = (img.width / img.height) * h;
      ctx.drawImage(img, -w / 2, -h + 8 + bob, w, h);
    }
    if (e.state === 'windup' || e.state === 'attack') {
      ctx.fillStyle = 'rgba(249, 115, 22, 0.65)';
      ctx.beginPath();
      ctx.arc(-26, -78 + bob, 16 + Math.sin(e.animTimer * 24) * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawEagle(ctx, e) {
    // eagle_flying.png: 560x90 (4 frames of 140x90), 已面朝左方
    const img = this.assets.eagle;
    const frame = Math.floor(e.animTimer * 10) % 4;
    if (e.state === 'windup' || e.state === 'attack') {
      ctx.rotate(-0.18);
    }
    if (img.ready) {
      ctx.drawImage(img, frame * 140, 0, 140, 90, -68, -76, 136, 88);
    }
  }

  drawWitch(ctx, e) {
    // 美魔女 mage-dark / mage-light: 144x256 (3 cols x 4 rows of 48x64), Row 3 面朝左
    const img = e.variant === 'light' ? this.assets.witchLight : this.assets.witchDark;
    const col = Math.floor(e.animTimer * 7) % 3;
    const row = 3; // Facing LEFT
    const w = 66;
    const h = 88;
    if (img.ready) {
      ctx.drawImage(img, col * 48, row * 64, 48, 64, -w / 2, -h + 6, w, h);
    }
    if (e.state === 'windup' || e.state === 'attack') {
      ctx.fillStyle = e.variant === 'light' ? 'rgba(96, 165, 250, 0.55)' : 'rgba(192, 132, 252, 0.55)';
      ctx.beginPath();
      ctx.arc(-20, -40, 12 + Math.sin(e.animTimer * 25) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawWizard(ctx, e) {
    // 巫師: walk left.png (320x64 = 5f), attack left.png (448x64 = 7f), mage_idle.png (448x64 = 7f)
    const size = 92;
    if (e.state === 'attack' || e.state === 'windup') {
      const img = this.assets.wizardAttack;
      if (img.ready) {
        const frame = Math.floor(e.animTimer * 13) % 7;
        ctx.drawImage(img, frame * 64, 0, 64, 64, -size / 2, -size + 6, size, size);
      }
    } else if (e.state === 'enter' || e.state === 'chase') {
      const img = this.assets.wizardWalk;
      if (img.ready) {
        const frame = Math.floor(e.animTimer * 9) % 5;
        ctx.drawImage(img, frame * 64, 0, 64, 64, -size / 2, -size + 6, size, size);
      }
    } else {
      const img = this.assets.wizardIdle;
      if (img.ready) {
        const frame = Math.floor(e.animTimer * 7) % 7;
        ctx.drawImage(img, frame * 64, 0, 64, 64, -size / 2, -size + 6, size, size);
      }
    }
  }
}
