import { CANVAS_WIDTH, CANVAS_HEIGHT, FOX_FORMS, STAGE_DATA } from './config.js';

/**
 * 商業級遊戲 UI 繪製模組 (參考 Mountain Patrol 介面層次與排版)
 * 所有 HUD 皆固定於畫面邊緣，絕不遮擋中央主角與敵人戰鬥舞台
 */
export class UIRenderer {
  constructor() {
    this.skillButtons = [];
    this.actionRects = {};
  }

  /**
   * 檢測滑鼠點擊位置是否在特定 UI 按鈕上
   */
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

  formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}:${rem < 10 ? '0' : ''}${rem}`;
  }

  drawHUD(ctx, waveManager, player, enemyManager) {
    const st = waveManager.getCurrentStage();
    const form = player.getForm();
    const aliveCount = enemyManager.getActiveCombatCount();

    ctx.save();

    // ====================================================
    // 1. 左上角：主角狀態卡 (型態、稱號、血條與延遲黃條)
    // ====================================================
    const cardX = 22;
    const cardY = 18;
    const cardW = 290;
    const cardH = 82;

    ctx.fillStyle = 'rgba(13, 19, 26, 0.86)';
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.72)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 10);
    ctx.fill();
    ctx.stroke();

    // 型態名稱與數值
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 17px "Noto Sans TC", sans-serif';
    ctx.fillText(`${form.name}`, cardX + 16, cardY + 26);

    ctx.fillStyle = form.skillColor;
    ctx.font = 'bold 12px "Noto Sans TC", sans-serif';
    ctx.fillText(`【${form.title}】`, cardX + 62, cardY + 25);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 15px monospace';
    ctx.fillText(`${Math.ceil(player.hp)} / ${player.maxHp}`, cardX + cardW - 16, cardY + 26);
    ctx.textAlign = 'left';

    // 血條槽 (紅血 + 黃色延遲扣血條)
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

    // 副標：四季狐仙冒險
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px "Noto Sans TC", sans-serif';
    ctx.fillText(`四季狐仙進化冒險 · 跳躍 ${form.maxJumps} 段`, cardX + 16, cardY + 69);

    // ====================================================
    // 2. 中上方：當前季節・型態・波數主橫幅 (完全不遮擋戰鬥區)
    // ====================================================
    const bannerText = `${st.name}｜${form.name}  WAVE ${waveManager.waveIdx + 1} / ${st.totalWaves}`;
    let subText = st.subtitle;
    let subColor = '#38bdf8';
    if (waveManager.state === 'WAVE_ADVANCE') {
      subText = `本波敵人全數擊破！狐狸向右奔馳推進中... (按 F 提前迎戰)`;
      subColor = '#4ade80';
    } else if (waveManager.state === 'COMBAT') {
      subText = `${st.enemyName} 來襲  ・  存活敵人：${aliveCount}  ・  WASD 走位 / J 普攻 / K ${form.skillName}`;
      subColor = '#cbd5e1';
    }

    ctx.font = 'bold 17px "Noto Sans TC", sans-serif';
    const titleW = ctx.measureText(bannerText).width;
    ctx.font = '13px "Noto Sans TC", sans-serif';
    const subW = ctx.measureText(subText).width;

    const topBoxW = Math.max(400, titleW + 64, subW + 56);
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
    // 3. 右上角：四季關卡進度菱形 (◆◇◇◇ 1 / 4) 與波數條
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

    // 4 顆四季進度菱形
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

    // 關卡波數進度條
    const wProg = (waveManager.waveIdx + (waveManager.state === 'WAVE_ADVANCE' ? 1 : 0)) / st.totalWaves;
    ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
    ctx.fillRect(progX + 16, progY + 62, progW - 32, 5);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(progX + 16, progY + 62, (progW - 32) * Math.min(1, wProg), 5);
    ctx.textAlign = 'left';

    // ====================================================
    // 4. 左下角：進化階級與技能圖鑑狀態欄
    // ====================================================
    const slotBaseX = 24;
    const slotBaseY = CANVAS_HEIGHT - 88;
    ctx.fillStyle = 'rgba(13, 19, 26, 0.8)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(slotBaseX, slotBaseY, 310, 68, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '11px "Noto Sans TC", sans-serif';
    ctx.fillText('四季進化傳承（隨關卡自動覺醒）', slotBaseX + 12, slotBaseY + 18);

    FOX_FORMS.forEach((f, idx) => {
      const bx = slotBaseX + 12 + idx * 72;
      const by = slotBaseY + 26;
      const unlocked = idx <= player.formIdx;
      const current = idx === player.formIdx;

      ctx.fillStyle = unlocked ? 'rgba(30, 41, 59, 0.95)' : 'rgba(15, 23, 42, 0.7)';
      ctx.strokeStyle = current ? f.skillColor : unlocked ? '#94a3b8' : '#334155';
      ctx.lineWidth = current ? 2 : 1;
      ctx.beginPath();
      ctx.roundRect(bx, by, 64, 34, 6);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = unlocked ? '#f8fafc' : '#64748b';
      ctx.font = 'bold 12px "Noto Sans TC", sans-serif';
      ctx.fillText(f.name, bx + 32, by + 16);
      ctx.fillStyle = unlocked ? f.skillColor : '#475569';
      ctx.font = '10px "Noto Sans TC", sans-serif';
      ctx.fillText(f.skillName, bx + 32, by + 29);
    });
    ctx.textAlign = 'left';

    // ====================================================
    // 5. 右下角：Mountain Patrol 風格圓形技能按鍵與冷卻讀秒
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

      // 冷卻扇形陰影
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

      // 鍵位標籤膠囊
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

      // 技能名稱
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 11px "Noto Sans TC", sans-serif';
      ctx.fillText(btn.label, btn.cx, btn.cy + btn.r + 16);
      ctx.restore();
    }

    // 底部中央：存活敵人提示 + Esc 暫停按鈕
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
   * 遊戲開局介紹封面 (單頁精簡清晰，介紹操作、四季節進化與技能)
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
    ctx.fillText('逐波迎戰四季強敵，從幼狐一路突破進化至九天狐仙天尊！', CANVAS_WIDTH / 2, by + 88);

    // 雙欄資訊：操作控制 + 四關卡進化路線
    const leftX = bx + 44;
    const rightX = CANVAS_WIDTH / 2 + 18;
    const secY = by + 122;

    ctx.textAlign = 'left';
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 18px "Noto Sans TC", sans-serif';
    ctx.fillText('🎮 操作與戰鬥指令', leftX, secY);

    const controls = [
      '• W / A / S / D（或方向鍵）：2.5D 步道自由走位',
      '• J 鍵：靈狐普攻（朝右發動連擊與靈彈）',
      '• K 鍵：季節專屬必殺技能（需冷卻，範圍高傷）',
      '• Space：跳躍（進化後解鎖二段跳 / 三段御雲飛天）',
      '• L / Shift：壓低身軀疾閃（閃避敵人法球與撲擊）'
    ];
    ctx.font = '14px "Noto Sans TC", sans-serif';
    controls.forEach((line, i) => {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(line, leftX, secY + 34 + i * 32);
    });

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 18px "Noto Sans TC", sans-serif';
    ctx.fillText('🌸 四季試煉與進化路線 (共 25 波)', rightX, secY);

    const stagesInfo = [
      { text: '1. 春之森林｜幼狐 ➔ 水攻擊（mon3_ani・3 波）', col: '#f9a8d4' },
      { text: '2. 夏之天空｜妖狐 ➔ 雪攻擊（老鷹・5 波）', col: '#67e8f9' },
      { text: '3. 秋之秘境｜神狐 ➔ 冰錐攻擊（美魔女・7 波）', col: '#fdba74' },
      { text: '4. 冬之神域｜天尊 ➔ 光攻擊（巫師・10 波）', col: '#fde047' }
    ];
    ctx.font = '14px "Noto Sans TC", sans-serif';
    stagesInfo.forEach((st, i) => {
      ctx.fillStyle = st.col;
      ctx.fillText(st.text, rightX, secY + 36 + i * 36);
    });

    // 開始冒險按鈕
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
    ctx.fillText('▶ 開始巡山試煉 (Enter / 空白鍵)', CANVAS_WIDTH / 2, btnY + 35);

    ctx.restore();
  }

  /**
   * Esc 暫停與詳細操作視窗 (參考 Mountain Patrol Esc 視窗)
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
    ctx.fillText(`${st.name} ｜ ${form.name}（WAVE ${waveManager.waveIdx + 1}/${st.totalWaves}）`, bx + 36, by + 80);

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

    // 按鈕：繼續探索 / 重新挑戰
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
   * 通關勝利結算畫面 (參考 Mountain Patrol 試煉完成結算) 或 陣亡畫面
   */
  drawEndOverlay(ctx, waveManager, player) {
    ctx.save();
    this.actionRects = {};

    ctx.fillStyle = 'rgba(6, 10, 18, 0.84)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    const isVictory = waveManager.state === 'VICTORY';
    const title = isVictory ? '四季試煉完成・狐神覺醒' : '靈力耗盡・試煉中斷';
    const titleCol = isVictory ? '#fde047' : '#f87171';

    ctx.textAlign = 'center';
    ctx.fillStyle = titleCol;
    ctx.font = 'bold 44px "Noto Sans TC", sans-serif';
    ctx.fillText(title, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 90);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '20px "Noto Sans TC", sans-serif';
    ctx.fillText(
      `用時 ${this.formatTime(waveManager.totalRunTime)}  ・  擊退 ${waveManager.totalKills} 名敵人`,
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT / 2 - 28
    );

    const form = player.getForm();
    const st = waveManager.getCurrentStage();
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '18px "Noto Sans TC", sans-serif';
    ctx.fillText(
      `最終型態：${form.name}【${form.title}】  ・  到達關卡：${st.name} (第 ${waveManager.waveIdx + 1}/${st.totalWaves} 波)  ・  承受傷害 ${waveManager.totalDamageTaken}`,
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT / 2 + 12
    );

    if (isVictory) {
      ctx.fillStyle = '#67e8f9';
      ctx.font = '16px "Noto Sans TC", sans-serif';
      ctx.fillText('經歷春夏秋冬 25 波試煉，幼狐終成九天狐仙天尊！', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 50);
    }

    const btnW = 300;
    const btnH = 54;
    const btnX = (CANVAS_WIDTH - btnW) / 2;
    const btnY = CANVAS_HEIGHT / 2 + 88;
    this.actionRects.restart = { x: btnX, y: btnY, w: btnW, h: btnH };

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(btnX, btnY, btnW, btnH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 18px "Noto Sans TC", sans-serif';
    ctx.fillText('再次出發 · Enter / R', CANVAS_WIDTH / 2, btnY + 34);

    ctx.restore();
  }
}
