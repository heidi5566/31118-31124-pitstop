import { CANVAS_WIDTH, CANVAS_HEIGHT, LANE_MIN_Y, LANE_MAX_Y, STAGE_DATA } from './config.js';

/**
 * 四季 2.5D 場景與鏡頭捲動管理模組
 * 使用 311 資料夾的 春/夏/秋/冬 背景與 春天 樹/夏天 樹/秋天 樹/冬天 樹 素材
 */
export class SceneManager {
  constructor() {
    this.stageIdx = 0;
    this.cameraX = 0;
    this.time = 0;

    // 預載四季背景圖
    this.bgImages = STAGE_DATA.map((st) => {
      const img = new Image();
      img.src = st.bgPath;
      img.ready = false;
      img.onload = () => { img.ready = true; };
      return img;
    });

    // 預載四季樹木素材 (春天 樹 / 夏天 樹 / 秋天 樹 / 冬天 樹)
    this.treeImages = STAGE_DATA.map((st) => {
      const img = new Image();
      img.src = st.treePath;
      img.ready = false;
      img.onload = () => { img.ready = true; };
      return img;
    });

    // 環境粒子
    this.particles = [];
    for (let i = 0; i < 42; i++) {
      this.particles.push(this.createParticle(true));
    }
  }

  createParticle(randomX = false) {
    return {
      x: randomX ? Math.random() * CANVAS_WIDTH : CANVAS_WIDTH + Math.random() * 120,
      y: Math.random() * (CANVAS_HEIGHT - 120),
      size: Math.random() * 5 + 3,
      vx: -(Math.random() * 70 + 45),
      vy: Math.random() * 45 + 25,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 3,
      alpha: Math.random() * 0.5 + 0.4
    };
  }

  setStage(idx) {
    this.stageIdx = idx;
  }

  update(dt, advanceSpeed = 0) {
    this.time += dt;
    this.cameraX += advanceSpeed * dt;

    const windMul = this.stageIdx === 3 ? 2.4 : this.stageIdx === 2 ? 1.65 : this.stageIdx === 1 ? 1.3 : 1.0;

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.x += (p.vx * windMul - advanceSpeed * 0.55) * dt;
      p.y += (p.vy * (this.stageIdx === 1 ? 0.35 : 1.0)) * dt;
      p.rot += p.vRot * dt;

      if (p.x < -30 || p.y > CANVAS_HEIGHT - 70) {
        this.particles[i] = this.createParticle(false);
        if (p.y > CANVAS_HEIGHT - 70) {
          this.particles[i].x = Math.random() * (CANVAS_WIDTH + 200);
          this.particles[i].y = -15;
        }
      }
    }
  }

  drawBackground(ctx) {
    const st = STAGE_DATA[this.stageIdx];
    const bg = this.bgImages[this.stageIdx];
    const treeImg = this.treeImages[this.stageIdx];

    // 1. 遠景天空與四季背景圖
    const skyGrad = ctx.createLinearGradient(0, 0, 0, LANE_MIN_Y);
    skyGrad.addColorStop(0, st.skyTop);
    skyGrad.addColorStop(1, st.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    if (bg && bg.ready) {
      const bgH = 445;
      const scroll = (this.cameraX * 0.25) % CANVAS_WIDTH;
      ctx.save();
      ctx.globalAlpha = 0.92;
      ctx.drawImage(bg, -scroll, 0, CANVAS_WIDTH, bgH);
      ctx.drawImage(bg, CANVAS_WIDTH - scroll, 0, CANVAS_WIDTH, bgH);
      ctx.restore();
    }

    if (this.stageIdx === 1) {
      ctx.save();
      const sunGrad = ctx.createRadialGradient(180, 70, 15, 180, 70, 380);
      sunGrad.addColorStop(0, 'rgba(255, 251, 214, 0.55)');
      sunGrad.addColorStop(1, 'rgba(255, 251, 214, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, CANVAS_WIDTH, 440);
      ctx.restore();
    } else if (this.stageIdx === 3) {
      ctx.save();
      const mistGrad = ctx.createLinearGradient(0, 260, 0, 440);
      mistGrad.addColorStop(0, 'rgba(224, 242, 254, 0)');
      mistGrad.addColorStop(1, 'rgba(224, 242, 254, 0.35)');
      ctx.fillStyle = mistGrad;
      ctx.fillRect(0, 260, CANVAS_WIDTH, 180);
      ctx.restore();
    }

    // 2. 下方水面背景
    const waterGrad = ctx.createLinearGradient(0, LANE_MAX_Y + 18, 0, CANVAS_HEIGHT);
    waterGrad.addColorStop(0, st.waterColor);
    waterGrad.addColorStop(1, '#082f49');
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, LANE_MAX_Y, CANVAS_WIDTH, CANVAS_HEIGHT - LANE_MAX_Y);

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      const rx = ((i * 220 - (this.cameraX * 0.55) % 220) + CANVAS_WIDTH) % CANVAS_WIDTH;
      const ry = LANE_MAX_Y + 62 + (i % 3) * 26;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + 68, ry);
      ctx.stroke();
    }
    ctx.restore();

    // 3. 2.5D 立體戰鬥步道
    const platTop = LANE_MIN_Y - 22;
    const platBottom = LANE_MAX_Y + 14;
    const platH = platBottom - platTop;

    ctx.fillStyle = st.groundTop;
    ctx.fillRect(0, platTop, CANVAS_WIDTH, platH);

    ctx.fillStyle = st.groundPath;
    ctx.fillRect(0, platTop + 26, CANVAS_WIDTH, platH - 52);

    ctx.fillStyle = st.groundSide;
    ctx.fillRect(0, platBottom, CANVAS_WIDTH, 34);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(0, platBottom + 24, CANVAS_WIDTH, 10);

    const tileStep = 160;
    const offset = ((this.cameraX % tileStep) + tileStep) % tileStep;

    for (let tx = -offset; tx < CANVAS_WIDTH + tileStep; tx += tileStep) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.06)';
      ctx.fillRect(tx, platTop + 26, 3, platH - 52);

      ctx.fillStyle = st.trimColor;
      ctx.beginPath();
      ctx.ellipse(tx + 40, platBottom - 4, 18, 8, 0, Math.PI, Math.PI * 2);
      ctx.fill();

      if (this.stageIdx === 0) {
        ctx.fillStyle = '#f472b6';
        ctx.fillRect(tx + 75, platTop + 10, 5, 5);
        ctx.fillRect(tx + 85, platTop + 15, 4, 4);
      } else if (this.stageIdx === 2) {
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(tx + 55, platTop + 48, 8, 4);
        ctx.fillStyle = '#eab308';
        ctx.fillRect(tx + 105, platBottom - 20, 9, 4);
      } else if (this.stageIdx === 3) {
        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath();
        ctx.moveTo(tx + 30, platTop + 16);
        ctx.lineTo(tx + 37, platTop - 8);
        ctx.lineTo(tx + 44, platTop + 16);
        ctx.fill();
      }
    }

    // 4. 沿步道後方排列 311 資料夾專屬的四季樹素材 (春天 樹 / 夏天 樹 / 秋天 樹 / 冬天 樹) 與石燈籠
    const propStep = 320;
    const propOffset = ((this.cameraX % propStep) + propStep) % propStep;

    for (let px = -propOffset; px < CANVAS_WIDTH + propStep; px += propStep) {
      const treeX = px + 95;
      const treeY = platTop + 14;

      // 樹木投射陰影
      ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
      ctx.beginPath();
      ctx.ellipse(treeX - 18, treeY + 22, 52, 13, -0.15, 0, Math.PI * 2);
      ctx.fill();

      if (treeImg && treeImg.ready) {
        const targetH = this.stageIdx === 0 ? 156 : 178;
        const targetW = (treeImg.width / treeImg.height) * targetH;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(treeImg, treeX - targetW / 2, treeY - targetH + 8, targetW, targetH);
        ctx.restore();
      }

      // 步道石燈柱
      const lampX = px + 245;
      const lampY = platTop + 12;
      ctx.fillStyle = '#475569';
      ctx.fillRect(lampX - 6, lampY - 34, 12, 34);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(lampX - 4, lampY - 40, 8, 8);
      ctx.fillStyle = '#334155';
      ctx.fillRect(lampX - 9, lampY - 44, 18, 5);
    }
  }

  drawForegroundParticles(ctx) {
    const st = STAGE_DATA[this.stageIdx];
    ctx.save();
    for (const p of this.particles) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = p.alpha;

      if (this.stageIdx === 3) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.stageIdx === 1) {
        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(-p.size, -1, p.size * 2.4, 2);
      } else {
        ctx.fillStyle = this.stageIdx === 2
          ? (p.size > 5.5 ? '#dc2626' : p.size > 4.2 ? '#ea580c' : '#eab308')
          : st.ambientColor;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }
}
