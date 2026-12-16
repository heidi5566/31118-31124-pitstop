import { CANVAS_WIDTH, CANVAS_HEIGHT, LANE_MIN_Y, LANE_MAX_Y, STAGE_DATA } from './config.js';

/**
 * 四季 2.5D 場景與鏡頭捲動管理模組 (參考 Mountain Patrol 視角與層次風格)
 */
export class SceneManager {
  constructor() {
    this.stageIdx = 0;
    this.cameraX = 0;
    this.time = 0;

    // 預載四季背景圖 (春.png, 夏.png, 秋.png, 冬.png)
    this.bgImages = STAGE_DATA.map((st) => {
      const img = new Image();
      img.src = st.bgPath;
      img.ready = false;
      img.onload = () => { img.ready = true; };
      return img;
    });

    // 環境粒子 (花瓣 / 微風光點 / 楓葉 / 暴風雪) - 嚴格控制數量確保流暢 60fps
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

    // 粒子依季節特性移動 (冬天暴風雪較快、秋天秋風斜吹)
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

  /**
   * 繪製背景層與 2.5D 步道舞台 (人物與敵人會在步道之上繪製)
   */
  drawBackground(ctx) {
    const st = STAGE_DATA[this.stageIdx];
    const bg = this.bgImages[this.stageIdx];

    // 1. 最遠景：漸層天空 + 季節背景圖 (水平視差捲動)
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

    // 季節氛圍光暈 (夏：陽光斜射；冬：冰霧)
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

    // 2. 下方水面 / 深淵背景 (如 Mountain Patrol 橋下藍水)
    const waterGrad = ctx.createLinearGradient(0, LANE_MAX_Y + 18, 0, CANVAS_HEIGHT);
    waterGrad.addColorStop(0, st.waterColor);
    waterGrad.addColorStop(1, '#082f49');
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, LANE_MAX_Y, CANVAS_WIDTH, CANVAS_HEIGHT - LANE_MAX_Y);

    // 水面波紋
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

    // 3. 2.5D 立體戰鬥步道 (參考 Mountain Patrol 平台)
    const platTop = LANE_MIN_Y - 22;
    const platBottom = LANE_MAX_Y + 14;
    const platH = platBottom - platTop;

    // 平台草地/雪地外緣底色
    ctx.fillStyle = st.groundTop;
    ctx.fillRect(0, platTop, CANVAS_WIDTH, platH);

    // 中央石板/山徑大道 (2.5D 透視帶)
    ctx.fillStyle = st.groundPath;
    ctx.fillRect(0, platTop + 26, CANVAS_WIDTH, platH - 52);

    // 平台立體前立面 (Bevel 厚度)
    ctx.fillStyle = st.groundSide;
    ctx.fillRect(0, platBottom, CANVAS_WIDTH, 34);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(0, platBottom + 24, CANVAS_WIDTH, 10);

    // 滾動路面地磚紋理 & 季節裝飾 (落花、落葉、冰晶、樹燈)
    const tileStep = 160;
    const offset = ((this.cameraX % tileStep) + tileStep) % tileStep;

    for (let tx = -offset; tx < CANVAS_WIDTH + tileStep; tx += tileStep) {
      // 道路分界線/石板縫
      ctx.fillStyle = 'rgba(0, 0, 0, 0.06)';
      ctx.fillRect(tx, platTop + 26, 3, platH - 52);

      // 路邊矮灌木 / 季節邊飾
      ctx.fillStyle = st.trimColor;
      ctx.beginPath();
      ctx.ellipse(tx + 40, platBottom - 4, 18, 8, 0, Math.PI, Math.PI * 2);
      ctx.fill();

      // 季節地面特色物 (春花、夏草、秋落葉堆、冬冰晶)
      if (this.stageIdx === 0) {
        ctx.fillStyle = '#f472b6';
        ctx.fillRect(tx + 75, platTop + 10, 5, 5);
        ctx.fillRect(tx + 85, platTop + 15, 4, 4);
      } else if (this.stageIdx === 2) {
        // 秋天地面落葉
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(tx + 55, platTop + 48, 8, 4);
        ctx.fillStyle = '#eab308';
        ctx.fillRect(tx + 105, platBottom - 20, 9, 4);
      } else if (this.stageIdx === 3) {
        // 冬天冰晶柱
        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath();
        ctx.moveTo(tx + 30, platTop + 16);
        ctx.lineTo(tx + 37, platTop - 8);
        ctx.lineTo(tx + 44, platTop + 16);
        ctx.fill();
      }
    }

    // 4. 遠側石燈籠 / 樹木 (與 Mountain Patrol 一樣沿步道後方排列並隨鏡頭移動)
    const propStep = 320;
    const propOffset = ((this.cameraX % propStep) + propStep) % propStep;

    for (let px = -propOffset; px < CANVAS_WIDTH + propStep; px += propStep) {
      // 季節樹木
      const treeX = px + 90;
      const treeY = platTop + 8;

      // 樹影 (斜向投射於步道上，呼應 Mountain Patrol 強光陰影)
      ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
      ctx.beginPath();
      ctx.ellipse(treeX - 24, treeY + 26, 46, 12, -0.2, 0, Math.PI * 2);
      ctx.fill();

      // 樹幹
      ctx.fillStyle = st.treeTrunk;
      ctx.fillRect(treeX - 8, treeY - 82, 16, 86);

      // 樹冠 (低多邊形圓潤風格，逐圓繪製避免路徑接縫)
      ctx.fillStyle = st.treeCrown;
      ctx.beginPath();
      ctx.arc(treeX, treeY - 102, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(treeX - 28, treeY - 84, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(treeX + 28, treeY - 84, 28, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = st.treeCrownAlt;
      ctx.beginPath();
      ctx.arc(treeX + 12, treeY - 94, 22, 0, Math.PI * 2);
      ctx.fill();

      // 步道石燈柱 (發光暖燈)
      const lampX = px + 235;
      const lampY = platTop + 12;
      ctx.fillStyle = '#475569';
      ctx.fillRect(lampX - 6, lampY - 34, 12, 34);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(lampX - 4, lampY - 40, 8, 8);
      ctx.fillStyle = '#334155';
      ctx.fillRect(lampX - 9, lampY - 44, 18, 5);
    }
  }

  /**
   * 繪製飄落在前景的季節氛圍粒子 (花瓣 / 微風 / 落葉 / 暴風雪)
   */
  drawForegroundParticles(ctx) {
    const st = STAGE_DATA[this.stageIdx];
    ctx.save();
    for (const p of this.particles) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = p.alpha;

      if (this.stageIdx === 3) {
        // 冬季雪花與暴風雪條紋
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.stageIdx === 1) {
        // 夏季陽光微風粒子
        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(-p.size, -1, p.size * 2.4, 2);
      } else {
        // 春季花瓣 / 秋季落葉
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
