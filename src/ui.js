import { CANVAS_WIDTH, CANVAS_HEIGHT, FOX_FORMS, NPC_ASSETS } from './config.js';

/**
 * 商業級遊戲 UI 繪製模組 (包含 Mountain Patrol HUD、對話框.jpg 樣式對話、遊戲成就.jpg 樣式成就彈窗、道具顯示與未完待續畫面)
 */
export class UIRenderer {
  constructor() {
    this.skillButtons = [];
    this.actionRects = {};
    this.dialogueOptionRects = [];

    this.npcImages = {
      sage: this.loadImage(NPC_ASSETS.sage),
      moonGoddess: this.loadImage(NPC_ASSETS.moonGoddess),
      witchNpc: this.loadImage(NPC_ASSETS.witchNpc),
      demonLord: this.loadImage(NPC_ASSETS.demonLord),
      herb: this.loadImage(NPC_ASSETS.herb)
    };
  }

  loadImage(src) {
    const img = new Image();
    img.src = src;
    img.ready = false;
    img.onload = () => { img.ready = true; };
    return img;
  }

  hitTestButtons(mx, my) {
    for (const btn of this.skillButtons) {
      if (Math.hypot(mx - btn.cx, my - btn.cy) <= btn.r) {
        return btn.action;
      }
    }
    for (const [key, rect] of Object.entries(this.actionRects)) {
      if (mx >= rect.x && mx <= rect.x + rect.w && my >= rect.y && my <= rect.y + rect.h) {
        return key;
      }
    }
    return null;
  }

  hitTestDialogue(mx, my) {
    for (const opt of this.dialogueOptionRects) {
      if (mx >= opt.x && mx <= opt.x + opt.w && my >= opt.y && my <= opt.y + opt.h) {
        return opt.action;
      }
    }
    return null;
  }

  formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}:${rem < 10 ? '0' : ''}${rem}`;
  }

  /**
   * 繪製站在場景右側的奇遇 NPC (賢者 / 月亮女神 / 魔女 / 魔王)
   */
  drawActiveNpc(ctx, waveManager) {
    const npc = waveManager.activeNpc;
    if (!npc) return;
    const img = this.npcImages[npc.key];
    if (!img || !img.ready) return;

    ctx.save();
    // 地面陰影
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.beginPath();
    ctx.ellipse(npc.x, npc.y + 6, 46, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    // 魔王氣場或月亮女神星輝
    if (npc.key === 'demonLord') {
      const grad = ctx.createRadialGradient(npc.x, npc.y - 110, 12, npc.x, npc.y - 110, 130);
      grad.addColorStop(0, 'rgba(220, 38, 38, 0.35)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(npc.x, npc.y - 110, 130, 0, Math.PI * 2);
      ctx.fill();
    }

    const targetH = npc.key === 'demonLord' ? 235 : 185;
    const targetW = (img.width / img.height) * targetH;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, npc.x - targetW / 2, npc.y - targetH + 8, targetW, targetH);

    // 頭頂名稱標籤
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.roundRect(npc.x - 48, npc.y - targetH - 26, 96, 22, 6);
    ctx.fill();
    ctx.fillStyle = npc.key === 'demonLord' ? '#f87171' : '#fde047';
    ctx.font = 'bold 13px "Noto Sans TC", sans-serif';
    ctx.fillText(npc.name, npc.x, npc.y - targetH - 10);
    ctx.restore();
  }

  drawHUD(ctx, waveManager, player, enemyManager, joystick = null) {
    const st = waveManager.getCurrentStage();
    const form = player.getForm();
    const aliveCount = enemyManager.getActiveCombatCount();

    ctx.save();

    // ====================================================
    // 1. 左上角：主角狀態卡
    // ====================================================
    const cardX = 22;
    const cardY = 18;
    const cardW = 295;
    const cardH = 84;

    ctx.fillStyle = 'rgba(13, 19, 26, 0.86)';
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.72)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 10);
    ctx.fill();
    ctx.stroke();

    const displayName = player.foxDemonMode ? '狐妖' : form.name;
    const displayTitle = player.foxDemonMode ? '妖化覺醒' : form.title;

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 17px "Noto Sans TC", sans-serif';
    ctx.fillText(displayName, cardX + 16, cardY + 26);

    ctx.fillStyle = form.skillColor;
    ctx.font = 'bold 12px "Noto Sans TC", sans-serif';
    ctx.fillText(`【${displayTitle}】`, cardX + 62, cardY + 25);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 15px monospace';
    ctx.fillText(`${Math.ceil(player.hp)} / ${player.maxHp}`, cardX + cardW - 16, cardY + 26);
    ctx.textAlign = 'left';

    const barX = cardX + 16;
    const barY = cardY + 36;
    const barW = cardW - 32;
    const barH = 14;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
    ctx.fillRect(barX, barY, barW, barH);

    const dispRatio = Math.max(0, player.displayHp / player.maxHp);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(barX, barY, barW * dispRatio, barH);

    const hpRatio = Math.max(0, player.hp / player.maxHp);
    ctx.fillStyle = hpRatio > 0.35 ? '#dc2626' : '#ef4444';
    ctx.fillRect(barX, barY, barW * hpRatio, barH);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1;
    ctx.strokeRect(barX, barY, barW, barH);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px "Noto Sans TC", sans-serif';
    const atkNote = player.attackMultiplier > 1.01 ? ' ・ 攻擊力 +10%' : '';
    ctx.fillText(`四季狐仙進化冒險 · 跳躍 ${form.maxJumps} 段${atkNote}`, cardX + 16, cardY + 70);

    // 月亮女神祝福常駐徽章 (左上角血條下方)
    if (waveManager.hasMoonBlessing) {
      ctx.fillStyle = 'rgba(13, 19, 26, 0.85)';
      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(cardX, cardY + cardH + 8, 175, 30, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#93c5fd';
      ctx.font = 'bold 12px "Noto Sans TC", sans-serif';
      ctx.fillText('🌙 月神祝福：攻擊 +10%', cardX + 12, cardY + cardH + 27);
    }

    // ====================================================
    // 2. 中上方：當前季節・型態・波數主橫幅
    // ====================================================
    let bannerText = `${st.name}｜${displayName}  WAVE ${waveManager.waveIdx + 1} / ${st.totalWaves}`;
    let subText = st.subtitle;
    let subColor = '#38bdf8';

    if (waveManager.state === 'EVENT_COMBAT') {
      if (waveManager.activeEvent === 'sage_battle') {
        bannerText = `${st.name}｜奇遇對戰：賢者試煉`;
        subText = `擊敗賢者即可獲得【草藥】！注意躲避賢者的火焰攻擊`;
        subColor = '#fb923c';
      } else {
        bannerText = `${st.name}｜奇遇對戰：尋找草藥`;
        subText = `消滅吐黏液的小怪，替月亮女神尋回草藥！(閃避綠色黏液)`;
        subColor = '#4ade80';
      }
    } else if (waveManager.state === 'WAVE_ADVANCE') {
      subText = `本波敵人全數擊破！狐狸向右奔馳推進中... (按 F 提前迎戰)`;
      subColor = '#4ade80';
    } else if (waveManager.state === 'COMBAT') {
      subText = `${st.enemyName} 來襲  ・  存活敵人：${aliveCount}  ・  WASD 走位 / J 普攻 / K ${form.skillName}`;
      subColor = '#cbd5e1';
    } else if (waveManager.state === 'DIALOGUE') {
      subText = `劇情對話中（請使用滑鼠點擊選項）`;
      subColor = '#fda4af';
    } else if (waveManager.state === 'WINTER_ENDING') {
      bannerText = `冬之神域｜結局終章`;
      subText = `歷經四季試煉，開啟全新旅程……`;
      subColor = '#fde047';
    }

    ctx.font = 'bold 17px "Noto Sans TC", sans-serif';
    const titleW = ctx.measureText(bannerText).width;
    ctx.font = '13px "Noto Sans TC", sans-serif';
    const subW = ctx.measureText(subText).width;

    const topBoxW = Math.max(410, titleW + 64, subW + 56);
    const topBoxX = (CANVAS_WIDTH - topBoxW) / 2;
    const topBoxY = 18;

    ctx.fillStyle = 'rgba(13, 19, 26, 0.84)';
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(topBoxX, topBoxY, topBoxW, 58, 10);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = 'bold 17px "Noto Sans TC", sans-serif';
    ctx.fillStyle = '#fef08a';
    ctx.fillText(bannerText, CANVAS_WIDTH / 2, topBoxY + 25);

    ctx.font = '13px "Noto Sans TC", sans-serif';
    ctx.fillStyle = subColor;
    ctx.fillText(subText, CANVAS_WIDTH / 2, topBoxY + 47);
    ctx.textAlign = 'left';

    // ====================================================
    // 3. 右上角：四季關卡進度菱形 + 持有道具顯示（「目前持有：草藥」）
    // ====================================================
    const progW = 215;
    const progX = CANVAS_WIDTH - progW - 22;
    const progY = 18;

    ctx.fillStyle = 'rgba(13, 19, 26, 0.84)';
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(progX, progY, progW, 74, 10);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'right';
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 17px "Noto Sans TC", sans-serif';
    ctx.fillText(st.name, progX + progW - 16, progY + 26);

    for (let i = 0; i < 4; i++) {
      const dx = progX + 28 + i * 24;
      const dy = progY + 48;
      ctx.save();
      ctx.translate(dx, dy);
      ctx.rotate(Math.PI / 4);
      if (i <= waveManager.stageIdx) {
        ctx.fillStyle = i < waveManager.stageIdx ? '#4ade80' : '#fde047';
        ctx.fillRect(-6, -6, 12, 12);
      } else {
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2;
        ctx.strokeRect(-6, -6, 12, 12);
      }
      ctx.restore();
    }

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`${waveManager.stageIdx + 1} / 4`, progX + progW - 16, progY + 53);

    const wProg = (waveManager.waveIdx + (waveManager.state === 'WAVE_ADVANCE' ? 1 : 0)) / st.totalWaves;
    ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
    ctx.fillRect(progX + 16, progY + 62, progW - 32, 5);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(progX + 16, progY + 62, (progW - 32) * Math.min(1, wProg), 5);
    ctx.textAlign = 'left';

    // ★ 道具顯示：獲得草藥後在右上角固定顯示「目前持有：草藥」＋草藥圖示
    if (waveManager.hasHerb) {
      const itemW = 215;
      const itemH = 44;
      const itemX = progX;
      const itemY = progY + 84;

      ctx.fillStyle = 'rgba(13, 19, 26, 0.9)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(itemX, itemY, itemW, itemH, 8);
      ctx.fill();
      ctx.stroke();

      const herbImg = this.npcImages.herb;
      if (herbImg && herbImg.ready) {
        ctx.drawImage(herbImg, itemX + 10, itemY + 6, 32, 32);
      }

      ctx.fillStyle = '#bae6fd';
      ctx.font = 'bold 14px "Noto Sans TC", sans-serif';
      ctx.fillText('目前持有：草藥', itemX + 48, itemY + 27);
    }

    // 對話或結局時隱藏下方技能按鍵，保持畫面焦點在對話框
    if (waveManager.state === 'DIALOGUE' || waveManager.state === 'WINTER_ENDING' || waveManager.state === 'TO_BE_CONTINUED' || waveManager.state === 'ACHIEVEMENT_END') {
      ctx.restore();
      return;
    }

    // ====================================================
    // 4. 左下角：手機觸控移動搖桿 + 進化階級狀態欄
    // ====================================================
    if (joystick) {
      this.drawJoystick(ctx, joystick);
    }

    const slotBaseX = 192;
    const slotBaseY = CANVAS_HEIGHT - 88;
    ctx.fillStyle = 'rgba(13, 19, 26, 0.8)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(slotBaseX, slotBaseY, 282, 68, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '11px "Noto Sans TC", sans-serif';
    ctx.fillText(`四季進化傳承 ・ 奇遇完成：${waveManager.interactionCount} / 3`, slotBaseX + 12, slotBaseY + 18);

    FOX_FORMS.forEach((f, idx) => {
      const bx = slotBaseX + 12 + idx * 66;
      const by = slotBaseY + 26;
      const unlocked = idx <= player.formIdx;
      const current = idx === player.formIdx;

      ctx.fillStyle = unlocked ? 'rgba(30, 41, 59, 0.95)' : 'rgba(15, 23, 42, 0.7)';
      ctx.strokeStyle = current ? f.skillColor : unlocked ? '#94a3b8' : '#334155';
      ctx.lineWidth = current ? 2 : 1;
      ctx.beginPath();
      ctx.roundRect(bx, by, 60, 34, 6);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = unlocked ? '#f8fafc' : '#64748b';
      ctx.font = 'bold 12px "Noto Sans TC", sans-serif';
      ctx.fillText(f.name, bx + 30, by + 16);
      ctx.fillStyle = unlocked ? f.skillColor : '#475569';
      ctx.font = '10px "Noto Sans TC", sans-serif';
      ctx.fillText(f.skillName, bx + 30, by + 29);
    });
    ctx.textAlign = 'left';

    // ====================================================
    // 5. 右下角：圓形技能按鍵與冷卻讀秒
    // ====================================================
    this.skillButtons = [
      {
        action: 'basic',
        cx: CANVAS_WIDTH - 148,
        cy: CANVAS_HEIGHT - 92,
        r: 36,
        key: 'J',
        label: '普攻',
        color: '#15803d',
        border: '#4ade80',
        cd: player.basicCooldown,
        maxCd: 0.28,
        icon: '⚔️'
      },
      {
        action: 'skill',
        cx: CANVAS_WIDTH - 64,
        cy: CANVAS_HEIGHT - 134,
        r: 34,
        key: 'K',
        label: form.skillName,
        color: '#0369a1',
        border: form.skillColor,
        cd: player.skillCooldown,
        maxCd: form.skillCooldown,
        icon: player.formIdx === 0 ? '💧' : player.formIdx === 1 ? '❄️' : player.formIdx === 2 ? '🧊' : '✨'
      },
      {
        action: 'jump',
        cx: CANVAS_WIDTH - 224,
        cy: CANVAS_HEIGHT - 64,
        r: 28,
        key: 'Space',
        label: `跳躍(${form.maxJumps})`,
        color: '#4338ca',
        border: '#a5b4fc',
        cd: 0,
        maxCd: 1,
        icon: '▲'
      },
      {
        action: 'dash',
        cx: CANVAS_WIDTH - 70,
        cy: CANVAS_HEIGHT - 56,
        r: 28,
        key: 'L',
        label: '壓低閃避',
        color: '#1d4ed8',
        border: '#60a5fa',
        cd: player.dashCooldown,
        maxCd: 0.9,
        icon: '💨'
      }
    ];

    for (const btn of this.skillButtons) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(btn.cx, btn.cy, btn.r, 0, Math.PI * 2);
      ctx.fillStyle = btn.cd > 0 ? 'rgba(15, 23, 42, 0.9)' : btn.color;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = btn.cd > 0 ? '#475569' : btn.border;
      ctx.stroke();

      if (btn.cd > 0 && btn.maxCd > 0) {
        const frac = Math.min(1, btn.cd / btn.maxCd);
        ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
        ctx.beginPath();
        ctx.moveTo(btn.cx, btn.cy);
        ctx.arc(btn.cx, btn.cy, btn.r - 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 16px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(btn.cd.toFixed(1), btn.cx, btn.cy + 6);
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(btn.icon, btn.cx, btn.cy + 7);
      }

      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      const pillW = btn.key.length > 2 ? 46 : 24;
      ctx.beginPath();
      ctx.roundRect(btn.cx - pillW / 2, btn.cy + btn.r - 12, pillW, 16, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 10px monospace';
      ctx.fillText(btn.key, btn.cx, btn.cy + btn.r - 1);

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 11px "Noto Sans TC", sans-serif';
      ctx.fillText(btn.label, btn.cx, btn.cy + btn.r + 16);
      ctx.restore();
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(13, 19, 26, 0.76)';
    ctx.beginPath();
    ctx.roundRect(CANVAS_WIDTH / 2 - 140, CANVAS_HEIGHT - 44, 280, 28, 8);
    ctx.fill();
    ctx.fillStyle = aliveCount > 0 ? '#fca5a5' : '#86efac';
    ctx.font = 'bold 13px "Noto Sans TC", sans-serif';
    ctx.fillText(
      aliveCount > 0 ? `存活敵人：${aliveCount}  ｜  按 Esc 查看說明` : `區域淨空  ｜  按 Esc 查看說明`,
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT - 25
    );
    ctx.textAlign = 'left';

    ctx.restore();
  }

  /**
   * 繪製左下角手機觸控虛擬搖桿 (支援上下左右 360 度移動)
   */
  drawJoystick(ctx, joystick) {
    const { cx, cy, outerRadius, knobRadius, knobX, knobY, active } = joystick;

    ctx.save();

    // 外圈底盤
    const baseGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, outerRadius);
    baseGrad.addColorStop(0, active ? 'rgba(30, 41, 59, 0.85)' : 'rgba(13, 19, 26, 0.74)');
    baseGrad.addColorStop(1, active ? 'rgba(15, 23, 42, 0.92)' : 'rgba(13, 19, 26, 0.84)');
    ctx.fillStyle = baseGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, outerRadius, 0, Math.PI * 2);
    ctx.fill();

    // 外圈金青邊框
    ctx.lineWidth = active ? 2.6 : 1.8;
    ctx.strokeStyle = active ? '#38bdf8' : 'rgba(212, 175, 55, 0.65)';
    ctx.stroke();

    // 內虛線軌道圈
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(cx, cy, outerRadius * 0.62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 上下左右方向提示箭頭
    ctx.fillStyle = active ? 'rgba(125, 211, 252, 0.85)' : 'rgba(203, 213, 225, 0.45)';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('▲', cx, cy - outerRadius + 11);
    ctx.fillText('▼', cx, cy + outerRadius - 11);
    ctx.fillText('◀', cx - outerRadius + 11, cy);
    ctx.fillText('▶', cx + outerRadius - 11, cy);
    ctx.textBaseline = 'alphabetic';

    // 搖桿推動圓鈕 (Knob)
    const knobGrad = ctx.createRadialGradient(knobX - 5, knobY - 5, 3, knobX, knobY, knobRadius);
    if (active) {
      knobGrad.addColorStop(0, '#bae6fd');
      knobGrad.addColorStop(0.55, '#38bdf8');
      knobGrad.addColorStop(1, '#0284c7');
    } else {
      knobGrad.addColorStop(0, '#fef08a');
      knobGrad.addColorStop(0.55, '#eab308');
      knobGrad.addColorStop(1, '#a16207');
    }
    ctx.fillStyle = knobGrad;
    ctx.beginPath();
    ctx.arc(knobX, knobY, knobRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 2;
    ctx.strokeStyle = active ? '#e0f2fe' : '#fef9c3';
    ctx.stroke();

    // 搖桿下方說明字
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 11px "Noto Sans TC", sans-serif';
    ctx.fillText('觸控移動搖桿', cx, cy + outerRadius + 16);

    ctx.restore();
  }

  /**
   * 繪製參考 311/對話框.jpg 樣式的 RPG 對話視窗 (僅支援滑鼠點擊選項)
   */
  drawDialogueOverlay(ctx, waveManager, mousePos) {
    const dlg = waveManager.dialogue;
    if (!dlg) return;

    ctx.save();
    this.dialogueOptionRects = [];

    // 對話框本體 (仿 對話框.jpg：半透明深紅紫底色 + 玫瑰粉雙層花紋邊框)
    const bx = 36;
    const by = CANVAS_HEIGHT - 224;
    const bw = CANVAS_WIDTH - 72;
    const bh = 196;

    const bgGrad = ctx.createLinearGradient(0, by, 0, by + bh);
    bgGrad.addColorStop(0, 'rgba(34, 12, 22, 0.9)');
    bgGrad.addColorStop(1, 'rgba(16, 6, 12, 0.96)');
    ctx.fillStyle = bgGrad;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 8);
    ctx.fill();

    // 玫瑰粉外邊框與內細框
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(bx, by, bw, bh);

    ctx.strokeStyle = 'rgba(253, 164, 175, 0.55)';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx + 6, by + 6, bw - 12, bh - 12);

    // 右側角色立繪放在對話框之上 (仿 對話框.jpg 女角立繪壓在右側花紋框上的效果)
    const portrait = this.npcImages[dlg.portraitKey];
    if (portrait && portrait.ready) {
      if (dlg.portraitKey === 'herb') {
        const pH = 190;
        const pW = (portrait.width / portrait.height) * pH;
        const px = CANVAS_WIDTH - pW - 86;
        const py = CANVAS_HEIGHT - pH - 42;
        const aura = ctx.createRadialGradient(px + pW / 2, py + pH / 2, 16, px + pW / 2, py + pH / 2, 120);
        aura.addColorStop(0, 'rgba(74, 222, 128, 0.45)');
        aura.addColorStop(1, 'rgba(74, 222, 128, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(px + pW / 2, py + pH / 2, 120, 0, Math.PI * 2);
        ctx.fill();
        ctx.drawImage(portrait, px, py, pW, pH);
      } else {
        const pH = dlg.portraitKey === 'demonLord' ? 370 : 320;
        const pW = (portrait.width / portrait.height) * pH;
        ctx.drawImage(portrait, CANVAS_WIDTH - pW - 44, CANVAS_HEIGHT - pH - 22, pW, pH);
      }
    }

    // 角落薔薇裝飾點綴 (仿 對話框.jpg 左右下角玫瑰花紋)
    const drawCornerRose = (cx, cy) => {
      ctx.save();
      ctx.fillStyle = '#be123c';
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fda4af';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#ffe4e6';
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    drawCornerRose(bx + 14, by + 14);
    drawCornerRose(bx + bw - 14, by + 14);
    drawCornerRose(bx + 14, by + bh - 14);
    drawCornerRose(bx + bw - 14, by + bh - 14);

    // 說話者銘牌
    ctx.fillStyle = '#4c0519';
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(bx + 36, by - 20, 170, 34, 6);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe4e6';
    ctx.font = 'bold 17px "Noto Sans TC", sans-serif';
    ctx.fillText(dlg.speaker, bx + 121, by + 3);

    // 對話內文 (限制寬度於立繪左側，確保絕不壓到角色立繪)
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff1f2';
    ctx.font = 'bold 21px "Noto Sans TC", sans-serif';
    const maxTextW = bw - 350;
    const words = dlg.text.split('');
    let line = '';
    let lineY = by + 56;
    for (const ch of words) {
      const test = line + ch;
      if (ctx.measureText(test).width > maxTextW) {
        ctx.fillText(line, bx + 42, lineY);
        line = ch;
        lineY += 32;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, bx + 42, lineY);

    // 滑鼠點擊選項按鈕列
    const optCount = dlg.options ? dlg.options.length : 0;
    const btnW = optCount === 1 ? 240 : 190;
    const btnH = 44;
    const gap = 22;
    const startX = bx + 42;
    const btnY = by + bh - 64;

    (dlg.options || []).forEach((opt, idx) => {
      const ox = startX + idx * (btnW + gap);
      const isHover = mousePos &&
        mousePos.x >= ox && mousePos.x <= ox + btnW &&
        mousePos.y >= btnY && mousePos.y <= btnY + btnH;

      this.dialogueOptionRects.push({ x: ox, y: btnY, w: btnW, h: btnH, action: opt.action });

      ctx.fillStyle = isHover ? '#be123c' : 'rgba(69, 10, 26, 0.92)';
      ctx.strokeStyle = isHover ? '#fef08a' : '#fda4af';
      ctx.lineWidth = isHover ? 2.4 : 1.6;
      ctx.beginPath();
      ctx.roundRect(ox, btnY, btnW, btnH, 8);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = isHover ? '#fef08a' : '#fff1f2';
      ctx.font = 'bold 17px "Noto Sans TC", sans-serif';
      ctx.fillText(opt.label, ox + btnW / 2, btnY + 28);
    });

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(253, 164, 175, 0.85)';
    ctx.font = '12px "Noto Sans TC", sans-serif';
    ctx.fillText('🖱️ 請使用滑鼠點擊選項', startX, by + bh - 6);

    ctx.restore();
  }

  /**
   * 繪製參考 311/遊戲成就.jpg 樣式的成就橫幅
   */
  drawAchievement(ctx, ach) {
    if (!ach) return;

    ctx.save();
    if (ach.kind === 'ending') {
      ctx.fillStyle = 'rgba(4, 8, 15, 0.72)';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }

    const aw = 580;
    const ah = 148;
    const ax = (CANVAS_WIDTH - aw) / 2;
    const ay = ach.kind === 'ending' ? (CANVAS_HEIGHT - ah) / 2 : 120;

    // 淡入淡出動畫
    const elapsed = ach.duration - ach.timer;
    const alpha = Math.min(1, elapsed * 3.5, ach.timer * 2.5);
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

    // 底圖：仿 遊戲成就.jpg 深青藍漸層底板
    const bgGrad = ctx.createLinearGradient(ax, ay, ax + aw, ay);
    bgGrad.addColorStop(0, '#163d4d');
    bgGrad.addColorStop(0.45, '#1b2b38');
    bgGrad.addColorStop(1, '#20262e');
    ctx.fillStyle = bgGrad;
    ctx.beginPath();
    ctx.roundRect(ax, ay, aw, ah, 8);
    ctx.fill();

    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 左側金色放射光芒
    const iconCenterX = ax + 78;
    const iconCenterY = ay + ah / 2;
    const glowGrad = ctx.createRadialGradient(iconCenterX, iconCenterY, 12, iconCenterX, iconCenterY, 110);
    glowGrad.addColorStop(0, 'rgba(250, 204, 21, 0.75)');
    glowGrad.addColorStop(0.55, 'rgba(234, 179, 8, 0.28)');
    glowGrad.addColorStop(1, 'rgba(234, 179, 8, 0)');
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.arc(iconCenterX, iconCenterY, 110, 0, Math.PI * 2);
    ctx.fill();

    // 金色方框圖示格
    const boxSize = 96;
    const boxX = iconCenterX - boxSize / 2;
    const boxY = iconCenterY - boxSize / 2;
    ctx.fillStyle = '#0c2330';
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 3;
    ctx.fillRect(boxX, boxY, boxSize, boxSize);
    ctx.strokeRect(boxX, boxY, boxSize, boxSize);

    ctx.textAlign = 'center';
    ctx.font = '46px sans-serif';
    ctx.fillStyle = '#fef08a';
    ctx.fillText(ach.icon || '🏆', iconCenterX, iconCenterY + 16);

    // 成就標題與副標題 (仿 遊戲成就.jpg 左對齊排版)
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 13px "Noto Sans TC", sans-serif';
    ctx.fillText('🏆 達成成就', ax + 150, ay + 36);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px "Noto Sans TC", sans-serif';
    ctx.fillText(ach.title, ax + 150, ay + 78);

    ctx.fillStyle = '#9ca3af';
    ctx.font = '16px "Noto Sans TC", sans-serif';
    ctx.fillText(ach.subtitle, ax + 150, ay + 114);

    ctx.restore();
  }

  /**
   * 場景轉場 & 角色進化演出橫幅
   */
  drawStageTransition(ctx, waveManager) {
    ctx.save();

    if (waveManager.transitionPhase === 0 && waveManager.stageCompletedBanner) {
      const b = waveManager.stageCompletedBanner;
      ctx.fillStyle = 'rgba(10, 15, 25, 0.72)';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(CANVAS_WIDTH / 2 - 270, 150, 540, 110, 14);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 28px "Noto Sans TC", sans-serif';
      ctx.fillText(`✨ ${b.stageName} 淨空完成！`, CANVAS_WIDTH / 2, 196);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '16px "Noto Sans TC", sans-serif';
      ctx.fillText(`完成全部 ${b.waves} 波試煉・準備邁向下一季並進行靈脈進化...`, CANVAS_WIDTH / 2, 234);
    } else if (waveManager.evolveBanner) {
      const eb = waveManager.evolveBanner;
      ctx.fillStyle = 'rgba(12, 10, 28, 0.76)';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(CANVAS_WIDTH / 2 - 310, 130, 620, 150, 16);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 16px "Noto Sans TC", sans-serif';
      ctx.fillText(`🌟 靈脈突破・進階進化 🌟`, CANVAS_WIDTH / 2, 164);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 34px "Noto Sans TC", sans-serif';
      ctx.fillText(`進化為【${eb.formName}・${eb.formTitle}】`, CANVAS_WIDTH / 2, 208);

      ctx.fillStyle = '#67e8f9';
      ctx.font = 'bold 16px "Noto Sans TC", sans-serif';
      ctx.fillText(`解鎖新場景：${eb.stageName}  ｜  新技能：【${eb.skillName}】(${eb.unlockNote})`, CANVAS_WIDTH / 2, 248);
    }

    ctx.restore();
  }

  /**
   * 冬季變身「狐妖」提示橫幅
   */
  drawWinterTransformBanner(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(18, 10, 28, 0.8)';
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(CANVAS_WIDTH / 2 - 260, 130, 520, 96, 14);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fda4af';
    ctx.font = 'bold 15px "Noto Sans TC", sans-serif';
    ctx.fillText('✨ 冬之試煉終局・神力蛻變 ✨', CANVAS_WIDTH / 2, 162);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px "Noto Sans TC", sans-serif';
    ctx.fillText('角色變身：【狐妖】現世！', CANVAS_WIDTH / 2, 202);
    ctx.restore();
  }

  /**
   * 遊戲開局介紹封面
   */
  drawIntroOverlay(ctx) {
    ctx.save();
    this.actionRects = {};

    ctx.fillStyle = 'rgba(6, 10, 18, 0.78)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    const bx = 130;
    const by = 64;
    const bw = CANVAS_WIDTH - 260;
    const bh = CANVAS_HEIGHT - 128;

    ctx.fillStyle = 'rgba(15, 22, 34, 0.96)';
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 18);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 34px "Noto Sans TC", sans-serif';
    ctx.fillText('🦊 四季狐仙進化冒險', CANVAS_WIDTH / 2, by + 56);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '15px "Noto Sans TC", sans-serif';
    ctx.fillText('逐波迎戰四季強敵並邂逅季節奇遇，從幼狐一路突破進化至天尊與狐妖！', CANVAS_WIDTH / 2, by + 88);

    const leftX = bx + 44;
    const rightX = CANVAS_WIDTH / 2 + 18;
    const secY = by + 122;

    ctx.textAlign = 'left';
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 18px "Noto Sans TC", sans-serif';
    ctx.fillText('🎮 操作與互動方式', leftX, secY);

    const controls = [
      '• 左下角觸控搖桿 / WASD：上下左右自由移動（支援手機觸控）',
      '• J 鍵（或右側普攻鈕）：靈狐普攻（朝右發動連擊與靈彈）',
      '• K 鍵（或右側技能鈕）：季節專屬技能（水 / 雪 / 冰錐 / 光）',
      '• Space（或跳躍鈕）：跳躍（閃過黏液，進化解鎖多段跳）',
      '• L / Shift（或閃避鈕）：壓低身軀疾閃（閃避攻擊）',
      '• 滑鼠 / 觸控點擊：觸發季節 NPC 對話選項與抉擇'
    ];
    ctx.font = '13.5px "Noto Sans TC", sans-serif';
    controls.forEach((line, i) => {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(line, leftX, secY + 32 + i * 30);
    });

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 18px "Noto Sans TC", sans-serif';
    ctx.fillText('🌸 四季試煉與奇遇路線 (共 25 波)', rightX, secY);

    const stagesInfo = [
      { text: '1. 春之森林｜幼狐 ➔ 水攻擊 (3 波) ・ 奇遇：賢者', col: '#f9a8d4' },
      { text: '2. 夏之天空｜妖狐 ➔ 雪攻擊 (5 波) ・ 奇遇：月亮女神', col: '#67e8f9' },
      { text: '3. 秋之秘境｜神狐 ➔ 冰錐攻擊 (7 波) ・ 奇遇：魔女', col: '#fdba74' },
      { text: '4. 冬之神域｜天尊 ➔ 光攻擊 (10 波) ・ 終局：狐妖＆魔王', col: '#fde047' }
    ];
    ctx.font = '14px "Noto Sans TC", sans-serif';
    stagesInfo.forEach((st, i) => {
      ctx.fillStyle = st.col;
      ctx.fillText(st.text, rightX, secY + 34 + i * 38);
    });

    const btnW = 310;
    const btnH = 54;
    const btnX = (CANVAS_WIDTH - btnW) / 2;
    const btnY = by + bh - 82;
    this.actionRects.start = { x: btnX, y: btnY, w: btnW, h: btnH };

    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.roundRect(btnX, btnY, btnW, btnH, 10);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 20px "Noto Sans TC", sans-serif';
    ctx.fillText('▶ 開始巡山試煉 (點擊 / Enter)', CANVAS_WIDTH / 2, btnY + 35);

    ctx.restore();
  }

  /**
   * Esc 暫停視窗
   */
  drawPauseOverlay(ctx, waveManager, player) {
    ctx.save();
    this.actionRects = {};

    ctx.fillStyle = 'rgba(4, 8, 15, 0.8)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    const bx = 210;
    const by = 110;
    const bw = CANVAS_WIDTH - 420;
    const bh = CANVAS_HEIGHT - 220;

    ctx.fillStyle = '#111827';
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 14);
    ctx.fill();
    ctx.stroke();

    const st = waveManager.getCurrentStage();
    const form = player.getForm();

    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 28px "Noto Sans TC", sans-serif';
    ctx.fillText('四季狐仙傳 · 暫停選單', bx + 36, by + 52);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '14px "Noto Sans TC", sans-serif';
    ctx.fillText(`${st.name} ｜ ${form.name}（WAVE ${waveManager.waveIdx + 1}/${st.totalWaves}）｜ 奇遇完成：${waveManager.interactionCount}/3`, bx + 36, by + 80);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 16px "Noto Sans TC", sans-serif';
    ctx.fillText('操作指南', bx + 36, by + 124);
    ctx.font = '14px "Noto Sans TC", sans-serif';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('WASD / 方向鍵：2.5D 自由移動', bx + 36, by + 154);
    ctx.fillText('J：普攻連擊   ｜   K：專屬技能（' + form.skillName + '）', bx + 36, by + 182);
    ctx.fillText('Space：跳躍（最多 ' + form.maxJumps + ' 段跳）   ｜   L：壓低閃避', bx + 36, by + 210);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 16px "Noto Sans TC", sans-serif';
    ctx.fillText('當前技能說明', bx + 440, by + 124);
    ctx.font = '14px "Noto Sans TC", sans-serif';
    ctx.fillStyle = form.skillColor;
    ctx.fillText(`【${form.skillName}】${form.skillSubtitle}`, bx + 440, by + 154);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(form.skillDesc.slice(0, 22), bx + 440, by + 182);
    ctx.fillText(form.skillDesc.slice(22), bx + 440, by + 206);

    const resumeBtn = { x: bx + 36, y: by + bh - 86, w: 230, h: 48 };
    const restartBtn = { x: bx + 290, y: by + bh - 86, w: 230, h: 48 };
    this.actionRects.resume = resumeBtn;
    this.actionRects.restart = restartBtn;

    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(resumeBtn.x, resumeBtn.y, resumeBtn.w, resumeBtn.h, 8);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 16px "Noto Sans TC", sans-serif';
    ctx.fillText('繼續探索 · Esc', resumeBtn.x + resumeBtn.w / 2, resumeBtn.y + 30);

    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#64748b';
    ctx.beginPath();
    ctx.roundRect(restartBtn.x, restartBtn.y, restartBtn.w, restartBtn.h, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('重新挑戰 · R', restartBtn.x + restartBtn.w / 2, restartBtn.y + 30);

    ctx.restore();
  }

  /**
   * 冬季魔王退場後的「未完待續」畫面，或一般戰鬥失敗畫面
   */
  drawEndOverlay(ctx, waveManager, player) {
    ctx.save();
    this.actionRects = {};

    const isTBC = waveManager.state === 'TO_BE_CONTINUED';
    ctx.fillStyle = isTBC ? 'rgba(5, 6, 12, 0.94)' : 'rgba(6, 10, 18, 0.86)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.textAlign = 'center';
    if (isTBC) {
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 62px "Noto Sans TC", sans-serif';
      ctx.fillText('未完待續', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 80);

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'italic 20px serif';
      ctx.fillText('To Be Continued...', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 36);

      const endingTitle =
        waveManager.interactionCount === 0
          ? '單刀赴會'
          : waveManager.interactionCount <= 2
            ? '借力使力'
            : '狐狸奇遇記';

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '19px "Noto Sans TC", sans-serif';
      ctx.fillText(
        `用時 ${this.formatTime(waveManager.totalRunTime)}  ・  擊退 ${waveManager.totalKills} 名敵人  ・  奇遇完成 ${waveManager.interactionCount} / 3 次`,
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT / 2 + 16
      );

      ctx.fillStyle = '#67e8f9';
      ctx.font = 'bold 18px "Noto Sans TC", sans-serif';
      ctx.fillText(`結算成就：【${endingTitle}】`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 52);
    } else {
      ctx.fillStyle = '#f87171';
      ctx.font = 'bold 44px "Noto Sans TC", sans-serif';
      ctx.fillText('靈力耗盡・試煉中斷', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 70);

      const form = player.getForm();
      const st = waveManager.getCurrentStage();
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '18px "Noto Sans TC", sans-serif';
      ctx.fillText(
        `到達關卡：${st.name} (第 ${waveManager.waveIdx + 1}/${st.totalWaves} 波)  ・  型態：${form.name}  ・  擊退 ${waveManager.totalKills} 名敵人`,
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT / 2
      );
    }

    const btnW = 300;
    const btnH = 54;
    const btnX = (CANVAS_WIDTH - btnW) / 2;
    const btnY = CANVAS_HEIGHT / 2 + 96;
    this.actionRects.home = { x: btnX, y: btnY, w: btnW, h: btnH };

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(btnX, btnY, btnW, btnH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 18px "Noto Sans TC", sans-serif';
    ctx.fillText(isTBC ? '回到首頁 · Enter / R' : '重新出發 · Enter / R', CANVAS_WIDTH / 2, btnY + 34);

    ctx.restore();
  }
}
