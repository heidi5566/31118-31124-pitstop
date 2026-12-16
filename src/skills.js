import { CANVAS_WIDTH } from './config.js';
import { sfx } from './audio.js';

/**
 * 技能、彈道、特效與飄浮傷害數字管理模組
 * 負責：普攻、幼狐水攻擊、妖狐雪攻擊、神狐冰錐攻擊、天尊光攻擊、敵人遠程攻擊與所有命中特效
 */
export class SkillSystem {
  constructor() {
    this.playerProjectiles = [];
    this.enemyProjectiles = [];
    this.slimePuddles = [];
    this.effects = [];
    this.floatingTexts = [];

    // 載入專案中的流星火焰貼圖供巫師/賢者施法彈道使用
    this.meteorImg = new Image();
    this.meteorImg.src = './障礙物1/流星.png';
    this.meteorImg.ready = false;
    this.meteorImg.onload = () => { this.meteorImg.ready = true; };
  }

  clearAll() {
    this.playerProjectiles = [];
    this.enemyProjectiles = [];
    this.slimePuddles = [];
    this.effects = [];
  }

  /**
   * 夏季小怪地板黏液障礙物 (接觸扣血與緩速)
   */
  spawnSlimePuddle(x, y) {
    if (this.slimePuddles.length > 10) this.slimePuddles.shift();
    this.slimePuddles.push({
      x,
      y,
      radiusX: 38,
      radiusY: 16,
      life: 5.5,
      maxLife: 5.5,
      tickCooldown: 0
    });
  }

  /**
   * 飄浮傷害文字 (如 Mountain Patrol 風格)
   */
  spawnFloatingText(x, y, text, color = '#fde047', size = 20) {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      size,
      vy: -55,
      life: 0.75,
      maxLife: 0.75
    });
  }

  /**
   * 普攻 (J 鍵)：近距離靈氣弧斬 + 短中程狐火彈向右發射
   */
  castBasicAttack(player) {
    const form = player.getForm();
    const startX = player.x + 36;
    const startY = player.y;
    const colors = ['#fb923c', '#00f5d4', '#f43f5e', '#fde047'];
    const col = colors[player.formIdx] || '#fb923c';

    // 弧形近戰斬擊視覺特效
    this.effects.push({
      type: 'slash_arc',
      x: startX,
      y: startY - player.jumpZ - 32,
      color: col,
      radius: 56 + player.formIdx * 8,
      life: 0.18,
      maxLife: 0.18
    });

    // 向右射出的靈氣狐彈 (套用月亮女神祝福攻擊力加成，無條件進位取整)
    const finalBasicDmg = Math.ceil(form.basicDamage * (player.attackMultiplier || 1));
    this.playerProjectiles.push({
      kind: 'basic',
      x: startX,
      y: startY,
      z: player.jumpZ + 32,
      vx: 760,
      vy: 0,
      radius: 22,
      laneTolerance: 52,
      damage: finalBasicDmg,
      color: col,
      pierce: 1,
      hitIds: new Set(),
      life: 0.65,
      trail: []
    });
  }

  /**
   * 季節專屬技能 (K 鍵)
   */
  castSpecialSkill(player) {
    const form = player.getForm();
    const ox = player.x + 42;
    const oy = player.y;
    const oz = player.jumpZ + 34;
    const finalSkillDmg = Math.ceil(form.skillDamage * (player.attackMultiplier || 1));

    if (player.formIdx === 0) {
      // 1. 幼狐：水攻擊 (靈泉水球 -> 命中爆發水柱與飛濺水花)
      this.playerProjectiles.push({
        kind: 'water_orb',
        x: ox,
        y: oy,
        z: oz,
        vx: 640,
        vy: 0,
        radius: 30,
        laneTolerance: 62,
        damage: finalSkillDmg,
        color: '#38bdf8',
        pierce: 1,
        hitIds: new Set(),
        life: 1.5,
        trail: []
      });
    } else if (player.formIdx === 1) {
      // 2. 妖狐：雪攻擊 (大範圍寒霜暴雪波向右推進，帶雪花與寒氣緩速)
      this.playerProjectiles.push({
        kind: 'snow_wave',
        x: ox,
        y: oy,
        z: oz,
        vx: 520,
        vy: 0,
        radius: 75,
        laneTolerance: 105,
        damage: finalSkillDmg,
        color: '#67e8f9',
        pierce: 99, // 橫掃群怪
        slowDuration: 2.6,
        hitIds: new Set(),
        life: 1.35,
        trail: []
      });
      // 發動時自身周圍產生寒氣圈
      this.effects.push({
        type: 'frost_ring',
        x: ox,
        y: oy - oz,
        radius: 110,
        life: 0.45,
        maxLife: 0.45
      });
    } else if (player.formIdx === 2) {
      // 3. 神狐：冰錐攻擊 (五發高速扇形冰錐連射，軌跡明確，命中觸發碎冰與冰凍)
      const spreadAngles = [-0.22, -0.11, 0, 0.11, 0.22];
      spreadAngles.forEach((ang, idx) => {
        const speed = 880;
        this.playerProjectiles.push({
          kind: 'icicle',
          x: ox + idx * 8,
          y: oy,
          z: oz + (idx % 2 === 0 ? 6 : -6),
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed * 0.55,
          angle: ang,
          radius: 26,
          laneTolerance: 58,
          damage: finalSkillDmg,
          color: '#93c5fd',
          pierce: 2,
          freezeDuration: 1.15,
          hitIds: new Set(),
          life: 1.25,
          trail: []
        });
      });
    } else {
      // 4. 天尊：光攻擊 (全場貫通神聖極光柱 + 3 枚神聖光球轟炸，視覺最華麗！)
      // 立即沿右方整條通道生成神聖光柱
      this.effects.push({
        type: 'light_beam',
        x: ox,
        y: oy - oz,
        laneY: oy,
        width: CANVAS_WIDTH - ox + 40,
        height: 115,
        life: 0.72,
        maxLife: 0.72
      });

      // 神聖光芒爆發環
      this.effects.push({
        type: 'light_burst',
        x: ox + 20,
        y: oy - oz,
        radius: 165,
        life: 0.62,
        maxLife: 0.62
      });

      // 沿光束散發神聖金輝星屑
      for (let s = 0; s < 14; s++) {
        this.effects.push({
          type: 'droplet',
          x: ox + 40 + s * 68,
          y: oy - oz + (Math.random() - 0.5) * 70,
          vx: 140 + Math.random() * 120,
          vy: (Math.random() - 0.5) * 140,
          color: s % 2 === 0 ? '#fef08a' : '#ffffff',
          size: 5 + Math.random() * 4,
          life: 0.55,
          maxLife: 0.55
        });
      }

      // 3 枚神聖追蹤光球沿不同線道向右貫穿全場
      [-65, 0, 65].forEach((offsetY) => {
        this.playerProjectiles.push({
          kind: 'light_orb',
          x: ox,
          y: oy + offsetY * 0.45,
          z: oz,
          vx: 820,
          vy: offsetY * 0.65,
          radius: 44,
          laneTolerance: 115,
          damage: finalSkillDmg,
          color: '#fde047',
          pierce: 99,
          hitIds: new Set(),
          life: 1.2,
          trail: []
        });
      });
    }
  }

  /**
   * 敵人遠程攻擊彈道 (美魔女 / 巫師)
   */
  spawnEnemyProjectile(x, y, z, vx, vy, damage, style = 'witch') {
    this.enemyProjectiles.push({
      x,
      y,
      z,
      vx,
      vy,
      damage,
      style,
      radius: style === 'wizard' ? 20 : 15,
      life: 3.2,
      anim: 0
    });
  }

  spawnImpactVfx(kind, x, screenY) {
    if (kind === 'water_orb') {
      // 水攻擊命中：衝天水柱 + 水花飛濺
      this.effects.push({ type: 'water_pillar', x, y: screenY, life: 0.42, maxLife: 0.42 });
      for (let i = 0; i < 16; i++) {
        const ang = (Math.PI * 2 * i) / 16;
        const spd = 120 + Math.random() * 140;
        this.effects.push({
          type: 'droplet',
          x,
          y: screenY - 25,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 120,
          color: i % 2 === 0 ? '#38bdf8' : '#e0f2fe',
          size: 4 + Math.random() * 4,
          life: 0.45,
          maxLife: 0.45
        });
      }
    } else if (kind === 'snow_wave') {
      for (let i = 0; i < 10; i++) {
        this.effects.push({
          type: 'snowflake_burst',
          x: x + (Math.random() - 0.5) * 40,
          y: screenY - 20 + (Math.random() - 0.5) * 40,
          vx: (Math.random() - 0.5) * 140,
          vy: -40 - Math.random() * 90,
          size: 6 + Math.random() * 5,
          life: 0.5,
          maxLife: 0.5
        });
      }
    } else if (kind === 'icicle') {
      // 冰錐命中：碎冰與凍結特效
      this.effects.push({ type: 'ice_shatter', x, y: screenY - 20, life: 0.35, maxLife: 0.35 });
      for (let i = 0; i < 10; i++) {
        const ang = (Math.PI * 2 * i) / 10;
        const spd = 130 + Math.random() * 100;
        this.effects.push({
          type: 'droplet',
          x,
          y: screenY - 20,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 60,
          color: i % 2 === 0 ? '#93c5fd' : '#ffffff',
          size: 5,
          life: 0.38,
          maxLife: 0.38
        });
      }
    } else if (kind === 'light_orb') {
      this.effects.push({ type: 'light_burst', x, y: screenY - 20, radius: 95, life: 0.38, maxLife: 0.38 });
      for (let i = 0; i < 12; i++) {
        const ang = (Math.PI * 2 * i) / 12;
        const spd = 160 + Math.random() * 140;
        this.effects.push({
          type: 'droplet',
          x,
          y: screenY - 20,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          color: i % 2 === 0 ? '#fde047' : '#ffffff',
          size: 5,
          life: 0.4,
          maxLife: 0.4
        });
      }
    } else {
      // 普攻火花
      for (let i = 0; i < 6; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 90 + Math.random() * 90;
        this.effects.push({
          type: 'droplet',
          x,
          y: screenY - 20,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          color: '#fef08a',
          size: 4,
          life: 0.25,
          maxLife: 0.25
        });
      }
    }
  }

  update(dt, player, enemyManager) {
    const enemies = enemyManager.enemies;

    // 1. 更新玩家技能彈道並檢查敵人碰撞
    for (let i = this.playerProjectiles.length - 1; i >= 0; i--) {
      const p = this.playerProjectiles[i];
      p.life -= dt;
      p.trail.push({ x: p.x, y: p.y - p.z });
      if (p.trail.length > 8) p.trail.shift();

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // 雪攻擊會持續撒出雪花粒子
      if (p.kind === 'snow_wave' && Math.random() < 0.65) {
        this.effects.push({
          type: 'snowflake_burst',
          x: p.x + (Math.random() - 0.5) * 50,
          y: p.y - p.z + (Math.random() - 0.5) * 60,
          vx: -60,
          vy: (Math.random() - 0.5) * 60,
          size: 5 + Math.random() * 4,
          life: 0.35,
          maxLife: 0.35
        });
      }

      // 檢測命中存活敵人 (已死亡/播放死亡動畫的敵人不會被重複計算)
      let consumed = false;
      for (const e of enemies) {
        if (!e.isAlive() || p.hitIds.has(e.id)) continue;

        const dx = Math.abs(p.x - e.x);
        const dy = Math.abs(p.y - e.y);
        const enemyCenterZ = e.flyHeight + e.hitHeight * 0.5;
        const dz = Math.abs(p.z - enemyCenterZ);

        if (dx <= p.radius + e.hitRadius && dy <= p.laneTolerance && dz <= 85) {
          p.hitIds.add(e.id);
          const dmg = Math.round(p.damage * (0.94 + Math.random() * 0.14));
          e.takeDamage(dmg, p.slowDuration || 0, p.freezeDuration || 0);
          sfx.playHit();

          this.spawnFloatingText(e.x, e.y - e.flyHeight - e.hitHeight - 12, `${dmg}`, p.color, p.kind === 'basic' ? 18 : 24);
          this.spawnImpactVfx(p.kind, e.x, e.y - e.flyHeight);

          // 水攻擊在爆炸時對周圍濺射傷害
          if (p.kind === 'water_orb') {
            for (const other of enemies) {
              if (other !== e && other.isAlive() && Math.hypot(other.x - e.x, other.y - e.y) < 115) {
                const splashDmg = Math.round(dmg * 0.7);
                other.takeDamage(splashDmg, 0, 0);
                this.spawnFloatingText(other.x, other.y - other.flyHeight - other.hitHeight - 10, `${splashDmg}`, '#7dd3fc', 18);
              }
            }
          }

          p.pierce--;
          if (p.pierce <= 0) {
            consumed = true;
            break;
          }
        }
      }

      if (consumed || p.life <= 0 || p.x > CANVAS_WIDTH + 120) {
        this.playerProjectiles.splice(i, 1);
      }
    }

    // 2. 更新敵人投射物並檢測對主角傷害
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const ep = this.enemyProjectiles[i];
      ep.life -= dt;
      ep.anim += dt;
      ep.x += ep.vx * dt;
      ep.y += ep.vy * dt;

      const dx = Math.abs(ep.x - player.x);
      const dy = Math.abs(ep.y - player.y);
      const dz = Math.abs(ep.z - (player.jumpZ + 28));

      if (dx < ep.radius + 24 && dy < 36 && dz < 42) {
        if (player.takeDamage(ep.damage)) {
          this.spawnFloatingText(player.x, player.y - player.jumpZ - 85, `-${ep.damage}`, '#ef4444', 22);
        }
        this.enemyProjectiles.splice(i, 1);
        continue;
      }

      if (ep.life <= 0 || ep.x < -80) {
        this.enemyProjectiles.splice(i, 1);
      }
    }

    // 2.5 更新夏季小怪吐出的地板黏液 (接觸扣血 + 緩速，跳躍或閃避可越過)
    for (let i = this.slimePuddles.length - 1; i >= 0; i--) {
      const sp = this.slimePuddles[i];
      sp.life -= dt;
      if (sp.tickCooldown > 0) sp.tickCooldown -= dt;

      const onGround = player.jumpZ < 14 && player.dashTimer <= 0;
      const inPuddle = Math.abs(player.x - sp.x) < sp.radiusX + 12 && Math.abs(player.y - sp.y) < sp.radiusY + 8;
      if (onGround && inPuddle) {
        player.slowTimer = Math.max(player.slowTimer, 1.4);
        if (sp.tickCooldown <= 0) {
          sp.tickCooldown = 0.85;
          if (player.takeDamage(9)) {
            this.spawnFloatingText(player.x, player.y - 75, '-9 黏液', '#4ade80', 18);
          }
        }
      }

      if (sp.life <= 0) {
        this.slimePuddles.splice(i, 1);
      }
    }

    // 3. 更新粒子特效 (控制總數量防止效能下降)
    if (this.effects.length > 160) {
      this.effects.splice(0, this.effects.length - 160);
    }
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const ef = this.effects[i];
      ef.life -= dt;
      if (ef.vx) ef.x += ef.vx * dt;
      if (ef.vy) {
        ef.y += ef.vy * dt;
        if (ef.type === 'droplet') ef.vy += 380 * dt;
      }
      if (ef.life <= 0) {
        this.effects.splice(i, 1);
      }
    }

    // 4. 更新飄浮傷害文字
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y += ft.vy * dt;
      ft.vy *= 0.94;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  draw(ctx) {
    // 0. 繪製地板黏液障礙物 (夏季小怪技能)
    for (const sp of this.slimePuddles) {
      const alpha = Math.min(1, sp.life / 1.2);
      ctx.save();
      ctx.globalAlpha = alpha * 0.86;
      ctx.fillStyle = '#16a34a';
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y + 4, sp.radiusX, sp.radiusY, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.ellipse(sp.x - 6, sp.y + 1, sp.radiusX * 0.65, sp.radiusY * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#14532d';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // 1. 繪製視覺特效 (如天尊光柱、水柱、雪圈)
    for (const ef of this.effects) {
      const ratio = Math.max(0, ef.life / ef.maxLife);
      ctx.save();
      ctx.globalAlpha = ratio;

      if (ef.type === 'slash_arc') {
        ctx.strokeStyle = ef.color;
        ctx.lineWidth = 6 * ratio + 2;
        ctx.beginPath();
        ctx.arc(ef.x - 12, ef.y, ef.radius, -0.85, 0.85);
        ctx.stroke();
      } else if (ef.type === 'water_pillar') {
        const w = 52 * ratio + 20;
        const h = 165 * (1.2 - ratio * 0.4);
        const grad = ctx.createLinearGradient(ef.x, ef.y - h, ef.x, ef.y + 10);
        grad.addColorStop(0, 'rgba(224, 242, 254, 0.95)');
        grad.addColorStop(0.5, 'rgba(56, 189, 248, 0.85)');
        grad.addColorStop(1, 'rgba(2, 132, 199, 0.2)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(ef.x, ef.y - h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (ef.type === 'frost_ring') {
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 4;
        ctx.setLineDash([10, 6]);
        ctx.beginPath();
        ctx.arc(ef.x, ef.y, ef.radius * (1.15 - ratio * 0.4), 0, Math.PI * 2);
        ctx.stroke();
      } else if (ef.type === 'snowflake_burst') {
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2;
        ctx.translate(ef.x, ef.y);
        for (let k = 0; k < 3; k++) {
          ctx.rotate(Math.PI / 3);
          ctx.beginPath();
          ctx.moveTo(-ef.size, 0);
          ctx.lineTo(ef.size, 0);
          ctx.stroke();
        }
      } else if (ef.type === 'ice_shatter') {
        ctx.strokeStyle = '#bfdbfe';
        ctx.lineWidth = 3;
        for (let k = 0; k < 6; k++) {
          const ang = (Math.PI * 2 * k) / 6;
          ctx.beginPath();
          ctx.moveTo(ef.x, ef.y);
          ctx.lineTo(ef.x + Math.cos(ang) * 42 * (1 - ratio * 0.5), ef.y + Math.sin(ang) * 42 * (1 - ratio * 0.5));
          ctx.stroke();
        }
      } else if (ef.type === 'light_beam') {
        // 天尊神聖極光柱
        const beamH = ef.height * (0.4 + ratio * 0.6);
        const grad = ctx.createLinearGradient(0, ef.y - beamH / 2, 0, ef.y + beamH / 2);
        grad.addColorStop(0, 'rgba(253, 224, 71, 0)');
        grad.addColorStop(0.25, 'rgba(253, 224, 71, 0.78)');
        grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.98)');
        grad.addColorStop(0.75, 'rgba(253, 224, 71, 0.78)');
        grad.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(ef.x, ef.y - beamH / 2, ef.width, beamH);
      } else if (ef.type === 'light_burst') {
        const r = ef.radius * (1.2 - ratio * 0.5);
        const grad = ctx.createRadialGradient(ef.x, ef.y, 4, ef.x, ef.y, r);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
        grad.addColorStop(0.4, 'rgba(253, 224, 71, 0.75)');
        grad.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(ef.x, ef.y, r, 0, Math.PI * 2);
        ctx.fill();
      } else if (ef.type === 'droplet') {
        ctx.fillStyle = ef.color;
        ctx.beginPath();
        ctx.arc(ef.x, ef.y, ef.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 2. 繪製主角彈道 (水球 / 雪嵐 / 冰錐 / 光球)
    for (const p of this.playerProjectiles) {
      const screenY = p.y - p.z;
      ctx.save();

      // 明確飛行軌跡線
      if (p.trail.length > 1) {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.kind === 'icicle' ? 4 : p.kind === 'snow_wave' ? 14 : 6;
        ctx.globalAlpha = 0.4;
        ctx.beginPath();
        ctx.moveTo(p.trail[0].x, p.trail[0].y);
        for (let t = 1; t < p.trail.length; t++) {
          ctx.lineTo(p.trail[t].x, p.trail[t].y);
        }
        ctx.lineTo(p.x, screenY);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      if (p.kind === 'water_orb') {
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 16;
        ctx.fillStyle = '#0ea5e9';
        ctx.beginPath();
        ctx.arc(p.x, screenY, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(p.x + 5, screenY - 5, 8, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'snow_wave') {
        ctx.shadowColor = '#67e8f9';
        ctx.shadowBlur = 20;
        const grad = ctx.createRadialGradient(p.x, screenY, 8, p.x, screenY, 56);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
        grad.addColorStop(0.55, 'rgba(103, 232, 249, 0.72)');
        grad.addColorStop(1, 'rgba(103, 232, 249, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, screenY, 56, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'icicle') {
        ctx.translate(p.x, screenY);
        ctx.rotate(p.angle * 0.5);
        ctx.shadowColor = '#60a5fa';
        ctx.shadowBlur = 12;
        ctx.fillStyle = '#60a5fa';
        ctx.beginPath();
        ctx.moveTo(-22, -7);
        ctx.lineTo(24, 0);
        ctx.lineTo(-22, 7);
        ctx.lineTo(-15, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(-12, -3);
        ctx.lineTo(20, 0);
        ctx.lineTo(-12, 3);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === 'light_orb') {
        ctx.shadowColor = '#fde047';
        ctx.shadowBlur = 24;
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(p.x, screenY, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(p.x, screenY, 13, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // 普攻靈彈
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(p.x, screenY, 14, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(p.x + 3, screenY, 7, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3. 繪製敵人投射物 (含賢者火攻擊、巫師流星、美魔女法球)
    for (const ep of this.enemyProjectiles) {
      const sy = ep.y - ep.z;
      ctx.save();
      if ((ep.style === 'wizard' || ep.style === 'sage_fire') && this.meteorImg.ready) {
        const frame = Math.floor(ep.anim * 20) % 15;
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(
          this.meteorImg,
          frame * 128, 0, 128, 135,
          ep.x - 32, sy - 32, 64, 64
        );
      } else {
        ctx.shadowColor = ep.style === 'sage_fire' ? '#f97316' : ep.style === 'wizard' ? '#ef4444' : '#c084fc';
        ctx.shadowBlur = 12;
        ctx.fillStyle = ep.style === 'sage_fire' ? '#f97316' : ep.style === 'wizard' ? '#ef4444' : '#a855f7';
        ctx.beginPath();
        ctx.arc(ep.x, sy, ep.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(ep.x, sy, ep.radius * 0.48, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 4. 繪製飄浮傷害文字
    for (const ft of this.floatingTexts) {
      const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${ft.size}px "Noto Sans TC", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }
}
