/**
 * 遊戲全域設定與四季關卡、型態進化、技能、NPC、道具與成就資料定義
 */

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;
export const INITIAL_MAX_HP = 180;

// 2.5D 戰鬥步道的可移動 Z 軸 (螢幕 Y 軸) 範圍
export const LANE_MIN_Y = 395;
export const LANE_MAX_Y = 585;
export const DEFAULT_LANE_Y = 490;

export const BGM_ASSETS = {
  springSummer: './春夏音樂.mp3',
  autumnWinter: './秋冬音樂.mp3'
};

export const NPC_ASSETS = {
  sage: './assets/npcs/sage.png',
  moonGoddess: './assets/npcs/moon_goddess.png',
  witchNpc: './assets/npcs/witch_npc.png',
  demonLord: './assets/npcs/demon_lord.png',
  foxDemon: './狐妖.png',
  herb: './assets/items/herb.png'
};

export const ACHIEVEMENTS = {
  GAME_OVER: {
    id: 'game_over',
    title: 'game over',
    subtitle: '於奇遇試煉中敗北，靈力消散……即將返回首頁',
    icon: '💀',
    kind: 'ending',
    duration: 3.4
  },
  STEWED: {
    id: 'stewed',
    title: '被燉來吃',
    subtitle: '輕信了魔女的誘惑……狐狸被送進了大鍋！',
    icon: '🍲',
    kind: 'ending',
    duration: 3.6
  },
  SOLO_HERO: {
    id: 'solo',
    title: '單刀赴會',
    subtitle: '完成 0 次奇遇互動，憑自身之力獨闖四季試煉！',
    icon: '🗡️',
    kind: 'interlude',
    duration: 3.6
  },
  BORROW_STRENGTH: {
    id: 'borrow',
    title: '借力使力',
    subtitle: '完成 1～2 次奇遇互動，善用機緣突破重重試煉！',
    icon: '🌙',
    kind: 'interlude',
    duration: 3.6
  },
  FOX_ADVENTURE: {
    id: 'adventure',
    title: '狐狸奇遇記',
    subtitle: '達成全部 3 次季節奇遇互動，書寫完美狐仙傳奇！',
    icon: '📜',
    kind: 'interlude',
    duration: 3.6
  }
};

export const FOX_FORMS = [
  {
    id: 0,
    key: 'young_fox',
    name: '幼狐',
    title: '青丘靈苗',
    spritePath: './assets/foxes/fox_stage1.png',
    frameWidth: 116,
    frameHeight: 96,
    renderScale: 1.35,
    maxHp: 180,
    speedX: 340,
    speedY: 220,
    jumpVel: 620,
    maxJumps: 1,
    basicDamage: 24,
    skillName: '水攻擊',
    skillSubtitle: '靈泉水彈・水柱奔騰',
    skillDesc: '朝右方釋放靈泉水球，命中敵人後激起水柱與水花濺射傷害！',
    skillCooldown: 2.2,
    skillDamage: 48,
    skillColor: '#38bdf8',
    auraColor: 'rgba(56, 189, 248, 0.35)',
    unlockNote: '靈巧一跳・基礎水靈之力'
  },
  {
    id: 1,
    key: 'demon_fox',
    name: '妖狐',
    title: '六尾熾靈',
    spritePath: './assets/foxes/fox_stage2.png',
    frameWidth: 116,
    frameHeight: 96,
    renderScale: 1.48,
    maxHp: 180,
    speedX: 380,
    speedY: 245,
    jumpVel: 660,
    maxJumps: 2,
    basicDamage: 32,
    skillName: '雪攻擊',
    skillSubtitle: '六尾寒嵐・冰雪飛舞',
    skillDesc: '釋放凜冽冰雪寒氣席捲右方，對大範圍敵人造成傷害並緩速冰霜！',
    skillCooldown: 2.5,
    skillDamage: 62,
    skillColor: '#67e8f9',
    auraColor: 'rgba(0, 245, 212, 0.42)',
    unlockNote: '解鎖【二段跳躍】・六尾青火護體'
  },
  {
    id: 2,
    key: 'spirit_fox',
    name: '神狐',
    title: '九尾神獸',
    spritePath: './assets/foxes/fox_stage3.png',
    frameWidth: 176,
    frameHeight: 144,
    renderScale: 1.18,
    maxHp: 180,
    speedX: 410,
    speedY: 265,
    jumpVel: 690,
    maxJumps: 2,
    basicDamage: 42,
    skillName: '冰錐攻擊',
    skillSubtitle: '九尾玄冰・連珠冰錐',
    skillDesc: '朝右方連發五枚高速玄冰錐，貫穿敵陣並觸發冰凍碎冰爆發！',
    skillCooldown: 2.7,
    skillDamage: 52,
    skillColor: '#93c5fd',
    auraColor: 'rgba(244, 63, 94, 0.35)',
    unlockNote: '九尾神威・高傷穿透冰錐連射'
  },
  {
    id: 3,
    key: 'immortal_fox',
    name: '天尊',
    title: '九天狐仙',
    spritePath: './assets/foxes/fox_stage4.png',
    frameWidth: 180,
    frameHeight: 176,
    renderScale: 1.08,
    maxHp: 180,
    speedX: 440,
    speedY: 290,
    jumpVel: 720,
    maxJumps: 3,
    basicDamage: 55,
    skillName: '光攻擊',
    skillSubtitle: '天尊聖光・極光滅魔',
    skillDesc: '凝聚九天仙力向右方轟出神聖光柱與追蹤聖光球，席捲全場敵人！',
    skillCooldown: 3.0,
    skillDamage: 120,
    skillColor: '#fde047',
    auraColor: 'rgba(253, 224, 71, 0.5)',
    unlockNote: '解鎖【三段御雲飛天】・神聖光柱降臨'
  }
];

export const STAGE_DATA = [
  {
    id: 0,
    season: '春',
    name: '春之森林',
    subtitle: '花瓣紛飛・初試靈脈',
    bgPath: './春.png',
    treePath: './assets/trees/spring_tree.png',
    formIdx: 0,
    enemyType: 'mon3',
    enemyName: '青丘小妖 (mon3)',
    totalWaves: 3,
    skyTop: '#bae6fd',
    skyBottom: '#fce7f3',
    groundTop: '#65a30d',
    groundPath: '#e7e5d0',
    groundSide: '#3f6212',
    trimColor: '#84cc16',
    waterColor: '#38bdf8',
    ambientColor: '#fbcfe8',
    waveCounts: [3, 4, 5]
  },
  {
    id: 1,
    season: '夏',
    name: '夏之天空',
    subtitle: '碧空晴嵐・蒼鷹來襲',
    bgPath: './夏.png',
    treePath: './assets/trees/summer_tree.png',
    formIdx: 1,
    enemyType: 'eagle',
    enemyName: '疾風蒼鷹',
    totalWaves: 5,
    skyTop: '#0284c7',
    skyBottom: '#bae6fd',
    groundTop: '#22c55e',
    groundPath: '#e2dcc4',
    groundSide: '#15803d',
    trimColor: '#4ade80',
    waterColor: '#0ea5e9',
    ambientColor: '#fef08a',
    waveCounts: [3, 4, 5, 6, 7]
  },
  {
    id: 2,
    season: '秋',
    name: '秋之秘境',
    subtitle: '楓紅幽林・魔女攔道',
    bgPath: './秋.png',
    treePath: './assets/trees/autumn_tree.png',
    formIdx: 2,
    enemyType: 'witch',
    enemyName: '幻林美魔女',
    totalWaves: 7,
    skyTop: '#7c2d12',
    skyBottom: '#fdba74',
    groundTop: '#d97706',
    groundPath: '#d6c7b2',
    groundSide: '#78350f',
    trimColor: '#f59e0b',
    waterColor: '#0369a1',
    ambientColor: '#fb923c',
    waveCounts: [3, 4, 5, 5, 6, 7, 8]
  },
  {
    id: 3,
    season: '冬',
    name: '冬之神域',
    subtitle: '極寒聖境・巫師試煉',
    bgPath: './冬.png',
    treePath: './assets/trees/winter_tree.png',
    formIdx: 3,
    enemyType: 'wizard',
    enemyName: '霜火大巫師',
    totalWaves: 10,
    skyTop: '#0f172a',
    skyBottom: '#7dd3fc',
    groundTop: '#e0f2fe',
    groundPath: '#cbd5e1',
    groundSide: '#334155',
    trimColor: '#38bdf8',
    waterColor: '#0284c7',
    ambientColor: '#ffffff',
    waveCounts: [3, 4, 5, 5, 6, 6, 7, 8, 9, 10]
  }
];
