import {
  CANVAS_WIDTH,
  INITIAL_MAX_HP,
  LANE_MIN_Y,
  LANE_MAX_Y,
  DEFAULT_LANE_Y,
  FOX_FORMS,
  NPC_ASSETS
} from './config.js';
import { sfx } from './audio.js';

/**
 * 主角模組：四季狐仙 (幼狐 → 妖狐 → 神狐 → 天尊，結局變身狐妖)
 * 保留原本狐狸角色外觀與動作幀，支援 2.5D 走位、多段跳、壓低閃避、普攻與季節專屬技能
 */
export class Player {
  constructor() {
    this.formIdx = 0;

    // 預載 4 個進化形態的去背精靈圖集
    this.sprites = FOX_FORMS.map((f) => {
      const img = new Image();
      img.src = f.spritePath;
      img.ready = false;
      img.onload = () => { img.ready = true; };
      return img;
    });

    // 預載結局變身「狐妖」素材 (311/狐妖.png)
    this.foxDemonImg = new Image();
    this.foxDemonImg.src = NPC_ASSETS.foxDemon;
    this.foxDemonImg.ready = false;
    this.foxDemonImg.onload = () => { this.foxDemonImg.ready = true; };

    this.reset(0);
  }

  reset(formIdx = 0) {
    this.formIdx = formIdx;
    const form = this.getForm();

    this.x = 220;
    this.y = DEFAULT_LANE_Y;
    this.jumpZ = 0;
    this.vz = 0;
    this.gravity = 1650;
    this.jumpCount = 0;
    this.facingRight = true;

    this.maxHp = INITIAL_MAX_HP;
    this.hp = INITIAL_MAX_HP;
    this.displayHp = INITIAL_MAX_HP;
    this.attackMultiplier = 1.0; // 月亮女神祝福可永久提升 +10%
    this.slowTimer = 0;          // 踩到小怪地板黏液時減速
    this.foxDemonMode = false;   // 冬季破關結局變身為狐妖

    // 戰鬥與動作狀態
    this.basicCooldown = 0;
    this.skillCooldown = 0;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.dashDirX = 1;
    this.dashDirY = 0;
    this.invulnTimer = 0;
    this.attackAnimTimer = 0;
    this.hurtFlashTimer = 0;
    this.evolveAuraTimer = 0;

    // 動畫與殘影
    this.animTimer = 0;
    this.isMoving = false;
    this.afterimages = [];
  }

  getForm() {
    return FOX_FORMS[this.formIdx];
  }

  /**
   * 進化至指定型態 (0..3)，保留當前剩餘血量（由初始 180 持續扣減）並觸發進化光芒
   */
  evolveTo(nextFormIdx) {
    const clamped = Math.max(0, Math.min(FOX_FORMS.length - 1, nextFormIdx));
    this.formIdx = clamped;
    this.skillCooldown = 0;
    this.basicCooldown = 0;
    this.jumpCount = 0;
    this.evolveAuraTimer = 2.0;
    this.facingRight = true;
  }

  /**
   * 觸發跳躍 (幼狐 1 段、妖狐/神狐 2 段、天尊 3 段)
   */
  tryJump() {
    const form = this.getForm();
    if (this.jumpZ <= 1 || this.jumpCount < form.maxJumps) {
      this.vz = form.jumpVel;
      this.jumpCount++;
      sfx.playJump(this.jumpCount);
      return true;
    }
    return false;
  }

  /**
   * 觸發壓低身體閃避衝刺 (L / Shift / 觸控閃避鈕)
   */
  tryDash(keys, moveAxis = null) {
    if (this.dashCooldown > 0 || this.dashTimer > 0) return false;
    let dx = 0;
    let dy = 0;
    if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) dx += 1;
    if (keys['KeyW'] || keys['ArrowUp']) dy -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) dy += 1;
    if (dx === 0 && dy === 0 && moveAxis && (moveAxis.dx !== 0 || moveAxis.dy !== 0)) {
      dx = moveAxis.dx;
      dy = moveAxis.dy;
    }
    if (dx === 0 && dy === 0) dx = 1;

    const len = Math.hypot(dx, dy) || 1;
    this.dashDirX = dx / len;
    this.dashDirY = dy / len;
    this.dashTimer = 0.24;
    this.dashCooldown = 0.9;
    this.invulnTimer = Math.max(this.invulnTimer, 0.34);
    sfx.playDash();
    return true;
  }

  /**
   * 正常戰鬥狀態下的玩家控制更新 (同時支援鍵盤 WASD/方向鍵 與 手機觸控搖桿)
   */
  update(dt, keys, allowControl = true, moveAxis = null) {
    const form = this.getForm();
    this.animTimer += dt;

    // 延遲血條平滑跟隨
    if (this.displayHp > this.hp) {
      this.displayHp = Math.max(this.hp, this.displayHp - 55 * dt);
    } else {
      this.displayHp = this.hp;
    }

    // 冷卻與狀態計時
    if (this.basicCooldown > 0) this.basicCooldown = Math.max(0, this.basicCooldown - dt);
    if (this.skillCooldown > 0) this.skillCooldown = Math.max(0, this.skillCooldown - dt);
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.attackAnimTimer > 0) this.attackAnimTimer = Math.max(0, this.attackAnimTimer - dt);
    if (this.hurtFlashTimer > 0) this.hurtFlashTimer = Math.max(0, this.hurtFlashTimer - dt);
    if (this.evolveAuraTimer > 0) this.evolveAuraTimer = Math.max(0, this.evolveAuraTimer - dt);
    if (this.slowTimer > 0) this.slowTimer = Math.max(0, this.slowTimer - dt);

    // 更新閃避殘影
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }

    // 重力與跳躍物理
    if (this.jumpZ > 0 || this.vz > 0) {
      this.jumpZ += this.vz * dt;
      this.vz -= this.gravity * dt;
      if (this.jumpZ <= 0) {
        this.jumpZ = 0;
        this.vz = 0;
        this.jumpCount = 0;
      }
    }

    this.isMoving = false;
    if (!allowControl) return;

    if (this.dashTimer > 0) {
      this.dashTimer = Math.max(0, this.dashTimer - dt);
      const dashSpeed = 680;
      this.x += this.dashDirX * dashSpeed * dt;
      this.y += this.dashDirY * dashSpeed * 0.6 * dt;
      this.isMoving = true;

      if (Math.floor(this.animTimer * 45) % 2 === 0) {
        this.afterimages.push({
          x: this.x,
          y: this.y,
          jumpZ: this.jumpZ,
          frameIdx: 7, // 壓低身軀殘影
          facingRight: this.facingRight,
          life: 0.22
        });
      }
    } else {
      let mx = 0;
      let my = 0;
      if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) mx += 1;
      if (keys['KeyW'] || keys['ArrowUp']) my -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) my += 1;
      if (moveAxis && (moveAxis.dx !== 0 || moveAxis.dy !== 0)) {
        mx += moveAxis.dx;
        my += moveAxis.dy;
      }

      if (mx !== 0 || my !== 0) {
        const len = Math.hypot(mx, my);
        const speedScale = Math.min(1, len / 0.75);
        mx = (mx / len) * speedScale;
        my = (my / len) * speedScale;
        const slowFactor = this.slowTimer > 0 ? 0.55 : 1.0;
        this.x += mx * form.speedX * slowFactor * dt;
        this.y += my * form.speedY * slowFactor * dt;
        this.isMoving = true;
        if (mx > 0.1) this.facingRight = true;
        else if (mx < -0.1 && this.attackAnimTimer <= 0) this.facingRight = false;
      }
    }

    // 限制主角於畫面偏左～中右的安全戰鬥區，絕不出界
    this.x = Math.max(85, Math.min(CANVAS_WIDTH - 240, this.x));
    this.y = Math.max(LANE_MIN_Y, Math.min(LANE_MAX_Y, this.y));
  }

  /**
   * 波次結束或場景轉換時的自動向右前進動畫
   */
  updateAutoAdvance(dt, targetX = 240, targetY = DEFAULT_LANE_Y) {
    this.animTimer += dt;
    this.facingRight = true;
    this.isMoving = true;
    this.dashTimer = 0;

    if (this.jumpZ > 0 || this.vz > 0) {
      this.jumpZ += this.vz * dt;
      this.vz -= this.gravity * dt;
      if (this.jumpZ <= 0) {
        this.jumpZ = 0;
        this.vz = 0;
        this.jumpCount = 0;
      }
    }

    // 平滑歸位到畫面偏左戰鬥站位，同時場景鏡頭持續向右捲動呈現不斷前進的效果
    const dx = targetX - this.x;
    const dy = targetY - this.y;
    this.x += dx * Math.min(1, 3.2 * dt);
    this.y += dy * Math.min(1, 3.2 * dt);

    if (this.basicCooldown > 0) this.basicCooldown = Math.max(0, this.basicCooldown - dt);
    if (this.skillCooldown > 0) this.skillCooldown = Math.max(0, this.skillCooldown - dt);
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.evolveAuraTimer > 0) this.evolveAuraTimer = Math.max(0, this.evolveAuraTimer - dt);
  }

  /**
   * 普攻 (J 鍵)
   */
  canBasicAttack() {
    return this.basicCooldown <= 0;
  }

  triggerBasicAttack() {
    this.basicCooldown = 0.28;
    this.attackAnimTimer = 0.22;
    this.facingRight = true; // 面對右方攻擊
    sfx.playBasicAttack();
  }

  /**
   * 季節專屬技能 (K 鍵)
   */
  canUseSkill() {
    return this.skillCooldown <= 0;
  }

  triggerSkill() {
    const form = this.getForm();
    this.skillCooldown = form.skillCooldown;
    this.attackAnimTimer = 0.34;
    this.facingRight = true; // 技能朝向正右方敵人
    sfx.playSkill(this.formIdx);
  }

  takeDamage(amount) {
    if (this.invulnTimer > 0 || this.hp <= 0) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimer = 0.75;
    this.hurtFlashTimer = 0.25;
    sfx.playPlayerHit();
    return true;
  }

  /**
   * 決定當前應播放的精靈幀 (0-2 Idle, 3-6 Run, 7 Crouch/Dash, 8 Jump)
   */
  getCurrentFrameIndex() {
    if (this.dashTimer > 0) return 7;
    if (this.jumpZ > 8) return 8;
    if (this.isMoving) {
      return 3 + (Math.floor(this.animTimer * 10) % 4);
    }
    return Math.floor(this.animTimer * 4.5) % 3;
  }

  drawSpriteFrame(ctx, x, y, jumpZ, frameIdx, facingRight, alpha = 1) {
    if (this.foxDemonMode && this.foxDemonImg.ready) {
      const bob = this.isMoving ? Math.abs(Math.sin(this.animTimer * 9)) * 7 : Math.sin(this.animTimer * 3) * 3;
      const drawW = 128;
      const drawH = 168;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y - jumpZ - bob);
      // 狐妖.png 原圖面向左方，向右行進時需水平鏡像使其面向右方與行進方向一致
      if (facingRight) ctx.scale(-1, 1);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.foxDemonImg, -drawW / 2, -drawH + 8, drawW, drawH);
      ctx.restore();
      return;
    }

    const form = this.getForm();
    const img = this.sprites[this.formIdx];
    const drawW = form.frameWidth * form.renderScale;
    const drawH = form.frameHeight * form.renderScale;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y - jumpZ);
    if (!facingRight) ctx.scale(-1, 1);

    if (img && img.ready) {
      ctx.imageSmoothingEnabled = false;
      const sx = frameIdx * form.frameWidth;
      ctx.drawImage(
        img,
        sx, 0, form.frameWidth, form.frameHeight,
        -drawW / 2, -drawH + 8, drawW, drawH
      );
    } else {
      // 載入前極簡狐形備用色塊
      ctx.fillStyle = '#ff6b35';
      ctx.beginPath();
      ctx.ellipse(0, -28, 30, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  draw(ctx) {
    const form = this.getForm();

    // 1. 地面影子 (隨跳躍高度縮放，增強 2.5D 立體感)
    const shadowScale = Math.max(0.45, 1 - this.jumpZ / 260);
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + 4, 38 * shadowScale, 11 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. 閃避殘影
    for (const ghost of this.afterimages) {
      this.drawSpriteFrame(
        ctx,
        ghost.x,
        ghost.y,
        ghost.jumpZ,
        ghost.frameIdx,
        ghost.facingRight,
        (ghost.life / 0.22) * 0.45
      );
    }

    // 3. 天尊神聖光環 / 高階靈氣場
    if (this.formIdx >= 1 || this.evolveAuraTimer > 0) {
      ctx.save();
      const pulse = Math.sin(this.animTimer * 5) * 6;
      const radius = (this.formIdx === 3 ? 68 : 48) + pulse;
      const gx = this.x;
      const gy = this.y - this.jumpZ - 42;
      const grad = ctx.createRadialGradient(gx, gy, 10, gx, gy, radius);
      grad.addColorStop(0, form.auraColor);
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(gx, gy, radius, 0, Math.PI * 2);
      ctx.fill();

      // 天尊額外旋轉神聖法陣光環
      if (this.formIdx === 3) {
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.48)';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.ellipse(this.x, this.y + 2, 54, 16, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. 受傷無敵閃爍
    if (this.invulnTimer > 0 && this.dashTimer <= 0 && Math.floor(this.animTimer * 22) % 2 === 0) {
      return;
    }

    // 5. 主角精靈本體
    const frameIdx = this.getCurrentFrameIndex();
    this.drawSpriteFrame(ctx, this.x, this.y, this.jumpZ, frameIdx, this.facingRight, 1);

    // 6. 進化神聖光柱特效
    if (this.evolveAuraTimer > 0) {
      ctx.save();
      const alpha = Math.min(1, this.evolveAuraTimer / 1.2);
      const beam = ctx.createLinearGradient(0, 0, 0, this.y);
      beam.addColorStop(0, `rgba(254, 240, 138, 0)`);
      beam.addColorStop(0.5, `rgba(254, 240, 138, ${alpha * 0.45})`);
      beam.addColorStop(1, `rgba(253, 224, 71, ${alpha * 0.7})`);
      ctx.fillStyle = beam;
      ctx.fillRect(this.x - 55, 0, 110, this.y + 10);
      ctx.restore();
    }
  }
}
