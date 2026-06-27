// ===================== STATE =====================
let player = null;
let currentBattle = null;
let gameState = {
  currentSector: null,
  completedSectors: [],
  activeQuests: [],
  completedQuests: []
};

// ===================== CLASS DEFINITIONS =====================
const CLASSES = {
  hacker: {
    name: 'HACKER', icon: '👨‍💻', weapon: 'Decodificador Quântico',
    hp: 90, energy: 110,
    stats: { forcaDigital: 14, defesaDigital: 8, velocidade: 12, inteligencia: 16, energiaNexu: 10 },
    skillName: 'QUEBRAR FIREWALL',
    skillDesc: 'Reduz a defesa do inimigo em 40% por 2 turnos.',
    skillFn: (p, e) => {
      e.defDebuff = (e.defDebuff || 0) + 40;
      e.defDebuffTurns = 2;
      addBattleLog('⚡ Hacker quebrou o firewall! Defesa inimiga reduzida!', 'text-cyan');
      return { damage: 0, cost: 20 };
    },
    color: '#00e5ff'
  },
  analista: {
    name: 'ANALISTA', icon: '🧠', weapon: 'Scanner Neural',
    hp: 85, energy: 100,
    stats: { forcaDigital: 10, defesaDigital: 10, velocidade: 14, inteligencia: 20, energiaNexu: 12 },
    skillName: 'ANÁLISE DE PONTO FRACO',
    skillDesc: 'Causa dano crítico baseado na inteligência e revela padrão de ataque.',
    skillFn: (p, e) => {
      const dmg = Math.floor(p.stats.inteligencia * 2.2);
      addBattleLog('🔍 Analista encontrou ponto fraco! Dano crítico!', 'text-cyan');
      return { damage: dmg, cost: 25 };
    },
    color: '#aa00ff'
  },
  engenheiro: {
    name: 'ENGENHEIRO', icon: '🔧', weapon: 'Kit de Engenharia Nexus',
    hp: 100, energy: 95,
    stats: { forcaDigital: 12, defesaDigital: 14, velocidade: 8, inteligencia: 12, energiaNexu: 14 },
    skillName: 'DRONE DE COMBATE',
    skillDesc: 'Invoca drone que ataca por 3 turnos (+8 dano/turno).',
    skillFn: (p, e) => {
      p.droneActive = true;
      p.droneTurns = 3;
      addBattleLog('🛠 Engenheiro invocou drone de combate!', 'text-cyan');
      return { damage: 8, cost: 30 };
    },
    color: '#ff6b00'
  },
  defensor: {
    name: 'DEFENSOR', icon: '🛡️', weapon: 'Escudo Digital Aegis',
    hp: 130, energy: 85,
    stats: { forcaDigital: 14, defesaDigital: 20, velocidade: 8, inteligencia: 8, energiaNexu: 10 },
    skillName: 'ESCUDO TOTAL',
    skillDesc: 'Absorve 50% do próximo dano e contra-ataca.',
    skillFn: (p, e) => {
      p.shieldActive = true;
      addBattleLog('🛡 Defensor ativou Escudo Total!', 'text-cyan');
      return { damage: 0, cost: 20 };
    },
    color: '#00aaff'
  }
};

// ===================== SECTORS / MAP =====================
const SECTORS = [
  { id: 'cidade-neon', name: 'CIDADE NEON', icon: '🌆', type: 'Exploração', levelReq: 1, boss: false,
    enemies: ['Bot Patrulha', 'Vírus Básico'], rewardXp: 80, rewardCredits: 40, rewardEcos: 1,
    enemyPool: [
      { name: 'BOT PATRULHA', sprite: '🤖', hp: 40, atk: 8, def: 4, xp: 20, credits: 10 },
      { name: 'VÍRUS BÁSICO', sprite: '🦠', hp: 30, atk: 12, def: 2, xp: 25, credits: 12 }
    ]
  },
  { id: 'servidor-alfa', name: 'SERVIDOR ALFA', icon: '🖥', type: 'Invasão', levelReq: 2, boss: false,
    enemies: ['Firewall Sentinela', 'Script Corrompido'], rewardXp: 120, rewardCredits: 60, rewardEcos: 2,
    enemyPool: [
      { name: 'FIREWALL SENTINELA', sprite: '🔥', hp: 60, atk: 14, def: 8, xp: 35, credits: 18 },
      { name: 'SCRIPT CORROMPIDO', sprite: '📜', hp: 45, atk: 18, def: 4, xp: 30, credits: 15 }
    ]
  },
  { id: 'boss-1', name: 'GUARDIÃO FIREWALL', icon: '👾', type: '⚠️ BOSS', levelReq: 3, boss: true,
    enemies: ['Guardião Firewall'], rewardXp: 300, rewardCredits: 150, rewardEcos: 5,
    enemyPool: [
      { name: 'GUARDIÃO FIREWALL', sprite: '👾', hp: 200, atk: 20, def: 12, xp: 300, credits: 150,
        isBoss: true, phases: ['LASER DE SEGURANÇA', 'SOBRECARGA DE REDE', 'MURALHA DIGITAL'],
        phaseHpThresholds: [0.66, 0.33],
        currentPhase: 0,
        buffs: [],
        adaptations: [] }
    ]
  },
  { id: 'rede-subterranea', name: 'REDE SUBTERRÂNEA', icon: '🕸', type: 'Infiltração', levelReq: 4, boss: false,
    enemies: ['Zumbi Digital', 'Mina de Dados'], rewardXp: 180, rewardCredits: 90, rewardEcos: 3,
    enemyPool: [
      { name: 'ZUMBI DIGITAL', sprite: '🧟', hp: 80, atk: 16, def: 6, xp: 45, credits: 22 },
      { name: 'MINA DE DADOS', sprite: '💣', hp: 40, atk: 35, def: 2, xp: 40, credits: 20 }
    ]
  },
  { id: 'hub-central', name: 'HUB CENTRAL', icon: '🔵', type: 'Campo de Batalha', levelReq: 5, boss: false,
    enemies: ['Corruptor Alpha', 'Rede Inimiga'], rewardXp: 220, rewardCredits: 110, rewardEcos: 4,
    enemyPool: [
      { name: 'CORRUPTOR ALPHA', sprite: '👹', hp: 100, atk: 22, def: 10, xp: 60, credits: 28 },
      { name: 'REDE INIMIGA', sprite: '🕸', hp: 70, atk: 18, def: 14, xp: 50, credits: 24 }
    ]
  },
  { id: 'boss-2', name: 'DAEMON NEXUS', icon: '🐉', type: '⚠️ BOSS', levelReq: 7, boss: true,
    enemies: ['Daemon Nexus'], rewardXp: 500, rewardCredits: 250, rewardEcos: 8,
    enemyPool: [
      { name: 'DAEMON NEXUS', sprite: '🐉', hp: 320, atk: 30, def: 18, xp: 500, credits: 250,
        isBoss: true, phases: ['FORMA PRIMÁRIA', 'MUTAÇÃO DIGITAL', 'SINGULARIDADE'],
        phaseHpThresholds: [0.66, 0.33],
        currentPhase: 0, buffs: [], adaptations: [] }
    ]
  },
  { id: 'nucleo-nexus', name: 'NÚCLEO NEXUS', icon: '⚛️', type: '☠️ BOSS FINAL', levelReq: 10, boss: true,
    enemies: ['OBLIVION'], rewardXp: 1500, rewardCredits: 800, rewardEcos: 20,
    enemyPool: [
      { name: 'OBLIVION', sprite: '🌑', hp: 700, atk: 45, def: 25, xp: 1500, credits: 800,
        isBoss: true, phases: ['FIREWALL SUPREMO', 'FORMA CORROMPIDA', 'NÚCLEO DA IA'],
        phaseHpThresholds: [0.66, 0.33],
        currentPhase: 0, buffs: [], adaptations: [] }
    ]
  }
];

// ===================== SHOP ITEMS =====================
const SHOP_ITEMS = [
  { id: 'kit-reparo', name: 'Kit de Reparo', icon: '💊', desc: 'Restaura 30 HP durante o combate.', price: 30, type: 'consumable', hpRestore: 30 },
  { id: 'sobrecarga', name: 'Chip de Sobrecarga', icon: '⚡', desc: 'Restaura 25 energia.', price: 25, type: 'consumable', enRestore: 25 },
  { id: 'boost-atk', name: 'Módulo de Ataque', icon: '🗡', desc: 'Aumenta ataque em +5.', price: 80, type: 'upgrade', stat: 'forcaDigital', val: 5 },
  { id: 'boost-def', name: 'Blindagem Digital', icon: '🛡', desc: 'Aumenta defesa em +5.', price: 80, type: 'upgrade', stat: 'defesaDigital', val: 5 },
  { id: 'eco-scanner', name: 'Eco Scanner', icon: '📡', desc: 'Aumenta encontro de Ecos em +20%.', price: 120, type: 'passive', passive: 'ecoBoost', val: 0.2 },
  { id: 'nanobots', name: 'Nanobots Médicos', icon: '🔬', desc: 'Regenera 5 HP por turno de combate.', price: 150, type: 'passive', passive: 'hpRegen', val: 5 }
];

// ===================== MISSIONS =====================
const MISSIONS = [
  { id: 'm1', name: 'Primeiro Contato', icon: '📡', desc: 'Derrote 1 inimigo na Cidade Neon.', xp: 100, credits: 50, ecos: 3, type: 'kill', target: 'cidade-neon', count: 1, done: false },
  { id: 'm2', name: 'Coleta de Ecos', icon: '◈', desc: 'Colete 5 Ecos ao completar setores.', xp: 200, credits: 100, ecos: 5, type: 'ecos', count: 5, done: false },
  { id: 'm3', name: 'Guerreiro Digital', icon: '⚔️', desc: 'Derrote 5 inimigos em qualquer setor.', xp: 300, credits: 150, ecos: 8, type: 'kills_total', count: 5, done: false },
  { id: 'm4', name: 'Investigador da Rede', icon: '🔍', desc: 'Complete 3 setores diferentes.', xp: 500, credits: 250, ecos: 10, type: 'sectors', count: 3, done: false },
  { id: 'm5', name: 'Caçador de Boss', icon: '🏆', desc: 'Derrote o Guardião Firewall.', xp: 800, credits: 400, ecos: 15, type: 'boss', target: 'boss-1', done: false }
];

// ===================== PLAYER CREATION =====================
function createCharacter() {
  const name = document.getElementById('charName').value.trim() || 'Guardião Anônimo';
  const classEl = document.querySelector('.class-card.selected');
  if (!classEl) { alert('Selecione uma classe!'); return; }
  const className = classEl.dataset.class;
  const cls = CLASSES[className];
  const colorEl = document.querySelector('.color-swatch.selected');
  const emblemEl = document.querySelector('.emblem-card.selected');

  player = {
    name, className,
    color: colorEl ? colorEl.dataset.color : '#00ffaa',
    emblem: emblemEl ? emblemEl.textContent : '⚡',
    level: 1,
    xp: 0,
    xpToNext: 100,
    hp: cls.hp,
    maxHp: cls.hp,
    energy: cls.energy,
    maxEnergy: cls.energy,
    credits: 100,
    ecos: 0,
    stats: { ...cls.stats },
    inventory: [
      { id: 'kit-reparo', name: 'Kit de Reparo', icon: '💊', hpRestore: 30, quantity: 3 }
    ],
    passives: {},
    kills: 0,
    droneActive: false,
    droneTurns: 0,
    shieldActive: false,
    defBuff: false,
    defBuffTurns: 0
  };

  gameState.activeQuests = MISSIONS.map(m => ({ ...m }));
  saveGame();
  updateHUD();
  addLog('> Guardião ' + name + ' (' + cls.name + ') criado com sucesso!', 'text-green');
  addLog('> Bem-vindo à Base Nexus. Visite a Central de Missões.', 'text-cyan');
  showScreen('screen-base');
}

// ===================== SCREEN MANAGEMENT =====================
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const target = document.getElementById(id);
  if (target) {
    target.classList.add('active');
    target.scrollTop = 0;
  }
  if (id === 'screen-map') buildMap();
  if (id === 'screen-base') updateHUD();
}

// ===================== HUD UPDATE =====================
function updateHUD() {
  if (!player) return;
  const pct = v => Math.max(0, Math.min(100, v)) + '%';
  const hpPct = (player.hp / player.maxHp * 100);
  const enPct = (player.energy / player.maxEnergy * 100);

  ['hudName','mapHudName'].forEach(id => { const el = document.getElementById(id); if(el) el.textContent = player.name; });
  ['hudClass'].forEach(id => { const el = document.getElementById(id); if(el) el.textContent = CLASSES[player.className].name; });
  ['hudEmblem','mapHudEmblem'].forEach(id => { const el = document.getElementById(id); if(el) el.textContent = player.emblem; });
  ['hudLevel','mapHudLevel'].forEach(id => { const el = document.getElementById(id); if(el) el.textContent = 'NV ' + player.level; });
  ['hudEcos','mapHudEcos'].forEach(id => { const el = document.getElementById(id); if(el) el.textContent = '◈ ' + player.ecos; });

  const hudHp = document.getElementById('hudHp');
  if (hudHp) hudHp.style.width = pct(hpPct);
  const hudHpVal = document.getElementById('hudHpVal');
  if (hudHpVal) hudHpVal.textContent = player.hp + '/' + player.maxHp;

  const hudEn = document.getElementById('hudEn');
  if (hudEn) hudEn.style.width = pct(enPct);
  const hudEnVal = document.getElementById('hudEnVal');
  if (hudEnVal) hudEnVal.textContent = player.energy + '/' + player.maxEnergy;

  const hudXp = document.getElementById('hudXp');
  if (hudXp) hudXp.textContent = player.xp + '/' + player.xpToNext + ' XP';
  const hudCredits = document.getElementById('hudCredits');
  if (hudCredits) hudCredits.textContent = '💳 ' + player.credits;
}

// ===================== MAP =====================
function buildMap() {
  if (!player) return;
  const grid = document.getElementById('mapGrid');
  if (!grid) return;
  grid.innerHTML = '';

  SECTORS.forEach(sector => {
    const locked = player.level < sector.levelReq;
    const completed = gameState.completedSectors.includes(sector.id);
    const card = document.createElement('div');
    card.className = 'sector-card' + (locked ? ' locked' : '') + (sector.boss ? ' boss-sector' : '') + (completed ? ' completed' : '');

    card.innerHTML = `
      <div class="sector-level">NV ${sector.levelReq}+</div>
      <div class="sector-icon">${sector.icon}</div>
      <div class="sector-name">${sector.name}</div>
      <div class="sector-type">${sector.type}</div>
      <div class="sector-enemies">👾 ${sector.enemies ? sector.enemies.join(', ') : ''}</div>
      <div class="sector-reward">◈ +${sector.rewardEcos} Ecos | 💳 +${sector.rewardCredits}</div>
    `;

    if (!locked) {
      card.onclick = () => enterSector(sector);
    }
    grid.appendChild(card);
  });
}

// ===================== SECTOR / BATTLE =====================
function enterSector(sector) {
  const enemyDef = sector.enemyPool[Math.floor(Math.random() * sector.enemyPool.length)];
  // Deep clone
  const enemy = JSON.parse(JSON.stringify(enemyDef));
  enemy.maxHp = enemy.hp;
  enemy.currentPhase = 0;
  enemy.defDebuff = 0;
  enemy.defDebuffTurns = 0;

  currentBattle = {
    sector,
    enemy,
    turn: 0,
    playerDefending: false,
    rewards: { xp: sector.rewardXp, credits: sector.rewardCredits, ecos: sector.rewardEcos }
  };

  showScreen('screen-battle');
  setupBattleUI();
}

function setupBattleUI() {
  if (!currentBattle || !player) return;
  const { enemy } = currentBattle;
  const cls = CLASSES[player.className];

  document.getElementById('enemyName').textContent = enemy.name;
  document.getElementById('enemyType').textContent = enemy.isBoss ? '◉ BOSS' : 'INIMIGO';
  document.getElementById('enemySprite').textContent = enemy.sprite;
  document.getElementById('skillBtnLabel').textContent = cls.skillName;
  document.getElementById('battlePlayerName').textContent = player.name;
  document.getElementById('battlePlayerClass').textContent = cls.name;
  document.getElementById('battleLog').innerHTML = '';
  document.getElementById('enemyBuffs').innerHTML = '';
  document.getElementById('battleStatusIcons').innerHTML = '';

  if (enemy.isBoss) {
    addBattleLog('⚠️ BOSS ENCONTRADO: ' + enemy.name, 'text-danger');
    addBattleLog('⚡ ' + enemy.phases[0], 'text-warning');
  } else {
    addBattleLog('> Combate iniciado com ' + enemy.name + '!', 'text-cyan');
  }

  updateBattleUI();
}

function updateBattleUI() {
  if (!currentBattle || !player) return;
  const { enemy } = currentBattle;

  const enemyHpPct = Math.max(0, enemy.hp / enemy.maxHp * 100);
  document.getElementById('enemyHpFill').style.width = enemyHpPct + '%';
  document.getElementById('enemyHpText').textContent = enemy.hp + ' / ' + enemy.maxHp;

  const hpPct = Math.max(0, player.hp / player.maxHp * 100);
  const enPct = Math.max(0, player.energy / player.maxEnergy * 100);
  document.getElementById('bpHpFill').style.width = hpPct + '%';
  document.getElementById('bpHpText').textContent = player.hp + '/' + player.maxHp;
  document.getElementById('bpEnFill').style.width = enPct + '%';
  document.getElementById('bpEnText').textContent = player.energy + '/' + player.maxEnergy;

  // Buffs
  const buffDiv = document.getElementById('enemyBuffs');
  buffDiv.innerHTML = '';
  if (enemy.defDebuff > 0) buffDiv.innerHTML += '<span class="buff-tag">DEF -' + enemy.defDebuff + '%</span>';
  if (enemy.currentPhase > 0 && enemy.phases) {
    buffDiv.innerHTML += '<span class="buff-tag">' + enemy.phases[enemy.currentPhase] + '</span>';
  }
  if (enemy.adaptations && enemy.adaptations.length) {
    enemy.adaptations.forEach(a => buffDiv.innerHTML += '<span class="buff-tag">ADAPT: ' + a + '</span>');
  }

  // Player status
  const statusDiv = document.getElementById('battleStatusIcons');
  statusDiv.innerHTML = '';
  if (player.shieldActive) statusDiv.innerHTML += '<span class="status-icon">🛡 ESCUDO</span>';
  if (player.defBuff) statusDiv.innerHTML += '<span class="status-icon">🛡 DEF+</span>';
  if (player.droneActive) statusDiv.innerHTML += '<span class="status-icon">🤖 DRONE x' + player.droneTurns + '</span>';
}

function addBattleLog(msg, cls = '') {
  const log = document.getElementById('battleLog');
  if (!log) return;
  const line = document.createElement('div');
  line.className = 'log-line ' + cls;
  line.textContent = msg;
  log.appendChild(line);
  log.scrollTop = log.scrollHeight;
}

// ===================== BATTLE ACTIONS =====================
function battleAction(action) {
  if (!currentBattle || !player) return;
  const { enemy } = currentBattle;
  const cls = CLASSES[player.className];

  currentBattle.turn++;
  currentBattle.playerDefending = false;

  let playerDamage = 0;
  let logMsg = '';
  let logCls = '';

  switch (action) {
    case 'attack': {
      const base = player.stats.forcaDigital + Math.floor(Math.random() * 8);
      const defMulti = 1 - (Math.max(0, enemy.def - (enemy.defDebuff || 0)) / 100);
      playerDamage = Math.max(1, Math.floor(base * defMulti));
      logMsg = '⚔️ ' + player.name + ' ataca por ' + playerDamage + ' dano!';
      logCls = '';
      break;
    }
    case 'skill': {
      if (player.energy < 20) { addBattleLog('❌ Sem energia suficiente!', 'text-danger'); enemyTurn(); return; }
      const result = cls.skillFn(player, enemy);
      player.energy = Math.max(0, player.energy - result.cost);
      playerDamage = result.damage;
      logMsg = '';
      break;
    }
    case 'defend': {
      currentBattle.playerDefending = true;
      const healing = player.level * 2;
      player.hp = Math.min(player.maxHp, player.hp + healing);
      if (!player.defBuff) { player.defBuff = true; player.defBuffTurns = 1; }
      addBattleLog('🛡 ' + player.name + ' se defende e recupera ' + healing + ' HP.', 'text-cyan');
      break;
    }
    case 'item': {
      const heal = document.createElement;
      const kitIdx = player.inventory.findIndex(i => i.hpRestore && i.quantity > 0);
      if (kitIdx === -1) { addBattleLog('❌ Sem itens de cura!', 'text-danger'); enemyTurn(); return; }
      const item = player.inventory[kitIdx];
      const restored = Math.min(item.hpRestore, player.maxHp - player.hp);
      player.hp += restored;
      item.quantity--;
      if (item.quantity <= 0) player.inventory.splice(kitIdx, 1);
      addBattleLog('💊 Usou ' + item.name + '! +' + restored + ' HP.', 'text-green');
      break;
    }
  }

  // Apply player damage
  if (playerDamage > 0) {
    enemy.hp -= playerDamage;
    if (logMsg) addBattleLog(logMsg, logCls);
    animateEnemyDamage();

    // Check boss phase transition
    if (enemy.isBoss) checkBossPhase();
  }

  // Drone assist
  if (player.droneActive && player.droneTurns > 0) {
    const droneDmg = 8;
    enemy.hp -= droneDmg;
    player.droneTurns--;
    if (player.droneTurns <= 0) player.droneActive = false;
    addBattleLog('🤖 Drone ataca por ' + droneDmg + ' dano!', 'text-green');
  }

  // Regen passive
  if (player.passives.hpRegen) {
    player.hp = Math.min(player.maxHp, player.hp + player.passives.hpRegen);
  }

  // Tick debuffs
  if (player.defBuffTurns > 0) { player.defBuffTurns--; if (!player.defBuffTurns) player.defBuff = false; }
  if (enemy.defDebuffTurns > 0) { enemy.defDebuffTurns--; if (!enemy.defDebuffTurns) enemy.defDebuff = 0; }

  updateBattleUI();

  if (enemy.hp <= 0) { endBattle(true); return; }
  if (player.hp <= 0) { endBattle(false); return; }

  setTimeout(enemyTurn, 600);
}

function checkBossPhase() {
  const { enemy } = currentBattle;
  if (!enemy.isBoss || !enemy.phases) return;
  const ratio = enemy.hp / enemy.maxHp;
  const thresholds = enemy.phaseHpThresholds || [0.66, 0.33];
  thresholds.forEach((t, i) => {
    if (ratio <= t && enemy.currentPhase <= i) {
      enemy.currentPhase = i + 1;
      enemy.atk = Math.floor(enemy.atk * 1.3);
      enemy.def = Math.floor(enemy.def * 1.2);
      const phaseName = enemy.phases[enemy.currentPhase];
      addBattleLog('⚠️ FASE NOVA: ' + phaseName + '!', 'text-danger');
      addBattleLog('💀 Boss ficou mais forte! ATK +30%, DEF +20%', 'text-warning');
      animateBossTransition();

      // Boss adapts to player class
      const adaptation = getBossAdaptation(player.className);
      if (!enemy.adaptations) enemy.adaptations = [];
      if (!enemy.adaptations.includes(adaptation)) {
        enemy.adaptations.push(adaptation);
        addBattleLog('🔄 OBLIVION se adaptou: ' + adaptation, 'text-warning');
      }
    }
  });
}

function getBossAdaptation(className) {
  const adaptations = {
    hacker: 'FIREWALL REFORÇADO',
    analista: 'CAMUFLAGEM DIGITAL',
    engenheiro: 'ANTI-DRONE SHIELD',
    defensor: 'PENETRAÇÃO DE ESCUDO'
  };
  return adaptations[className] || 'MODO AGRESSIVO';
}

function enemyTurn() {
  if (!currentBattle || !player) return;
  const { enemy } = currentBattle;

  // Choose attack
  let dmgBase = enemy.atk + Math.floor(Math.random() * 6);
  let attackName = 'ATAQUE DIGITAL';

  if (enemy.isBoss && enemy.phases) {
    const phase = enemy.currentPhase;
    if (phase >= 1) dmgBase = Math.floor(dmgBase * 1.4);
    if (phase >= 2) dmgBase = Math.floor(dmgBase * 1.6);
    attackName = enemy.phases[phase] || attackName;
  }

  // Player defense reduction
  let def = player.stats.defesaDigital;
  if (currentBattle.playerDefending) def *= 2;
  if (player.shieldActive) {
    dmgBase = Math.floor(dmgBase * 0.5);
    addBattleLog('🛡 Escudo absorveu 50% do dano!', 'text-cyan');
    player.shieldActive = false;
  }

  const finalDmg = Math.max(1, dmgBase - Math.floor(def / 3));
  player.hp = Math.max(0, player.hp - finalDmg);

  addBattleLog('💥 ' + enemy.name + ' usa ' + attackName + ' por ' + finalDmg + ' dano!', 'text-danger');
  animatePlayerDamage();
  updateBattleUI();

  if (player.hp <= 0) { endBattle(false); }
}

function animateEnemyDamage() {
  const sprite = document.getElementById('enemySprite');
  if (sprite) { sprite.classList.remove('damage-flash', 'shake'); void sprite.offsetWidth; sprite.classList.add('damage-flash', 'shake'); }
}
function animatePlayerDamage() {
  const side = document.querySelector('.battle-player-side');
  if (side) { side.classList.remove('damage-flash'); void side.offsetWidth; side.classList.add('damage-flash'); }
}
function animateBossTransition() {
  const sprite = document.getElementById('enemySprite');
  if (sprite) {
    sprite.style.filter = 'hue-rotate(120deg) brightness(2)';
    setTimeout(() => sprite.style.filter = 'drop-shadow(0 0 20px rgba(255,34,68,0.6))', 500);
  }
}

// ===================== END BATTLE =====================
function endBattle(won) {
  if (!currentBattle || !player) return;
  const { sector, enemy, rewards } = currentBattle;

  if (won) {
    player.kills = (player.kills || 0) + 1;
    const earnedXp = rewards.xp;
    const earnedCredits = rewards.credits;
    const earnedEcos = rewards.ecos;

    player.credits += earnedCredits;
    player.ecos += earnedEcos;
    addXp(earnedXp);

    // Complete sector
    if (!gameState.completedSectors.includes(sector.id)) {
      gameState.completedSectors.push(sector.id);
    }

    // Update quests
    updateQuests(sector, enemy);

    const rewardText = `+${earnedXp} XP\n+${earnedCredits} Créditos\n+${earnedEcos} Ecos`;
    document.getElementById('victorySubtitle').textContent = (enemy.isBoss ? '🏆 BOSS DERROTADO: ' : '✓ ') + enemy.name;
    document.getElementById('victoryRewards').innerHTML = rewardText.split('\n').map(l => '<div>' + l + '</div>').join('');

    const xpPct = Math.min(100, (player.xp / player.xpToNext) * 100);
    setTimeout(() => {
      document.getElementById('xpBarFill').style.width = xpPct + '%';
    }, 300);
    document.getElementById('xpBarLabel').textContent = 'XP: ' + player.xp + ' / ' + player.xpToNext;

    saveGame();
    showScreen('screen-victory');
  } else {
    const energyLoss = 10;
    player.energy = Math.max(0, player.energy - energyLoss);
    player.hp = Math.floor(player.maxHp * 0.3);
    document.getElementById('defeatPenalty').innerHTML = '<div>⚡ -' + energyLoss + ' Energia</div><div>❤️ HP recuperado: 30%</div>';
    saveGame();
    showScreen('screen-defeat');
  }
}

function afterBattle(won) {
  player.hp = Math.max(player.hp, Math.floor(player.maxHp * 0.3));
  player.shieldActive = false;
  player.droneActive = false;
  player.droneTurns = 0;
  player.defBuff = false;
  currentBattle = null;
  updateHUD();
  showScreen('screen-base');
  if (won) addLog('> Missão concluída! Recompensas recebidas.', 'text-green');
  else addLog('> Você foi derrotado. Recupere-se na Base Nexus.', 'text-warning');
}

// ===================== XP / LEVEL =====================
function addXp(amount) {
  player.xp += amount;
  while (player.xp >= player.xpToNext) {
    player.xp -= player.xpToNext;
    player.level++;
    player.xpToNext = Math.floor(player.xpToNext * 1.5);
    levelUp();
  }
}

function levelUp() {
  const cls = CLASSES[player.className];
  player.maxHp = Math.floor(cls.hp * (1 + player.level * 0.1));
  player.hp = player.maxHp;
  player.maxEnergy = Math.floor(cls.energy * (1 + player.level * 0.08));
  player.energy = player.maxEnergy;
  Object.keys(player.stats).forEach(k => { player.stats[k] += 2; });

  if (player.level >= 20 && player.className !== 'tecnomante') {
    addLog('> Você pode virar TECNOMANTE! Classe avançada desbloqueada.', 'text-yellow');
  }

  showLevelUpNotif(player.level);
  addLog('> NÍVEL ' + player.level + '! Status aumentado!', 'text-cyan');
}

function showLevelUpNotif(lvl) {
  const notif = document.getElementById('levelUpNotif');
  const num = document.getElementById('levelUpNum');
  if (!notif || !num) return;
  num.textContent = lvl;
  notif.classList.remove('hidden');
  setTimeout(() => notif.classList.add('hidden'), 3000);
}

// ===================== QUEST UPDATES =====================
function updateQuests(sector, enemy) {
  if (!gameState.activeQuests) return;
  gameState.activeQuests.forEach(q => {
    if (q.done) return;
    if (q.type === 'kill' && q.target === sector.id) { q.progress = (q.progress || 0) + 1; if (q.progress >= q.count) completeQuest(q); }
    if (q.type === 'kills_total') { q.progress = player.kills; if (q.progress >= q.count) completeQuest(q); }
    if (q.type === 'ecos') { q.progress = player.ecos; if (q.progress >= q.count) completeQuest(q); }
    if (q.type === 'sectors') { q.progress = gameState.completedSectors.length; if (q.progress >= q.count) completeQuest(q); }
    if (q.type === 'boss' && q.target === sector.id && enemy.isBoss) completeQuest(q);
  });
}

function completeQuest(q) {
  if (q.done) return;
  q.done = true;
  player.xp += q.xp;
  player.credits += q.credits;
  player.ecos += q.ecos;
  addLog('> ✓ MISSÃO CONCLUÍDA: ' + q.name, 'text-green');
  addLog('> Recompensa: +' + q.xp + ' XP, +' + q.credits + ' Créditos, +' + q.ecos + ' Ecos', 'text-cyan');
  saveGame();
}

// ===================== BASE LOG =====================
function addLog(msg, cls = '') {
  const log = document.getElementById('baseLog');
  if (!log) return;
  const line = document.createElement('div');
  line.className = 'log-line ' + cls;
  line.textContent = msg;
  log.appendChild(line);
  log.scrollTop = log.scrollHeight;
}

// ===================== MODALS =====================
function openModal(title, bodyHtml) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = bodyHtml;
  document.getElementById('modal-overlay').classList.add('active');
}
function closeModal() {
  document.getElementById('modal-overlay').classList.remove('active');
}

// ===================== MISSIONS MODAL =====================
function openMissions() {
  const quests = gameState.activeQuests || [];
  let html = '<div class="mission-list">';
  quests.forEach(q => {
    const prog = q.done ? q.count : (q.progress || 0);
    const progText = q.count > 1 ? ` (${prog}/${q.count})` : '';
    const statusCls = q.done ? 'text-green' : '';
    const statusLabel = q.done ? '✓ CONCLUÍDA' : 'EM PROGRESSO';
    html += `
      <div class="mission-item">
        <div class="mission-item-icon">${q.icon}</div>
        <div class="mission-item-info">
          <div class="mission-item-name ${statusCls}">${q.name}</div>
          <div class="mission-item-desc">${q.desc}${progText}</div>
          <div class="mission-item-reward">◈ +${q.ecos} Ecos | 💳 +${q.credits} | ⭐ +${q.xp} XP — <span class="${statusCls}">${statusLabel}</span></div>
        </div>
      </div>`;
  });
  html += '</div>';
  openModal('◈ MISSÕES ATIVAS', html);
}

// ===================== SHOP MODAL =====================
function openShop() {
  let html = '<div class="shop-list">';
  html += '<div style="font-size:11px;color:var(--text-muted);margin-bottom:12px;letter-spacing:1px;">💳 Seus créditos: ' + player.credits + '</div>';
  SHOP_ITEMS.forEach(item => {
    const canAfford = player.credits >= item.price;
    html += `
      <div class="shop-item">
        <div class="shop-item-icon">${item.icon}</div>
        <div class="shop-item-info">
          <div class="shop-item-name">${item.name}</div>
          <div class="shop-item-desc">${item.desc}</div>
          <div class="shop-item-price">💳 ${item.price} Créditos</div>
        </div>
        <button class="btn-small" ${!canAfford ? 'disabled' : ''} onclick="buyItem('${item.id}')">COMPRAR</button>
      </div>`;
  });
  html += '</div>';
  openModal('🏪 MERCADO DE DADOS', html);
}

function buyItem(itemId) {
  const item = SHOP_ITEMS.find(i => i.id === itemId);
  if (!item || player.credits < item.price) return;
  player.credits -= item.price;

  if (item.type === 'consumable') {
    const existing = player.inventory.find(i => i.id === itemId);
    if (existing) existing.quantity = (existing.quantity || 1) + 1;
    else player.inventory.push({ ...item, quantity: 1 });
    addLog('> Comprou: ' + item.name, 'text-green');
  } else if (item.type === 'upgrade') {
    player.stats[item.stat] += item.val;
    addLog('> Upgrade: ' + item.stat + ' +' + item.val, 'text-cyan');
  } else if (item.type === 'passive') {
    player.passives[item.passive] = (player.passives[item.passive] || 0) + item.val;
    addLog('> Passivo ativado: ' + item.name, 'text-cyan');
  }

  updateHUD();
  saveGame();
  openShop(); // refresh
}

// ===================== WORKSHOP =====================
function openWorkshop() {
  let html = '<div style="line-height:2;font-size:12px;">';
  html += '<div style="color:var(--text-muted);margin-bottom:16px;letter-spacing:1px;">Utilize créditos para melhorar seus atributos base.</div>';
  const upgrades = [
    { label: 'Força Digital', key: 'forcaDigital', cost: 50 },
    { label: 'Defesa Digital', key: 'defesaDigital', cost: 50 },
    { label: 'Velocidade', key: 'velocidade', cost: 40 },
    { label: 'Inteligência', key: 'inteligencia', cost: 60 },
    { label: 'Energia Nexu', key: 'energiaNexu', cost: 45 }
  ];
  upgrades.forEach(u => {
    const val = player.stats[u.key];
    const canAfford = player.credits >= u.cost;
    html += `<div class="shop-item">
      <div class="shop-item-info">
        <div class="shop-item-name">${u.label}</div>
        <div class="shop-item-desc">Atual: <strong style="color:var(--cyan)">${val}</strong> → ${val + 3}</div>
        <div class="shop-item-price">💳 ${u.cost} Créditos</div>
      </div>
      <button class="btn-small" ${!canAfford ? 'disabled' : ''} onclick="upgradeAttr('${u.key}',${u.cost})">+3</button>
    </div>`;
  });
  html += '</div>';
  openModal('🔩 OFICINA', html);
}

function upgradeAttr(key, cost) {
  if (player.credits < cost) return;
  player.credits -= cost;
  player.stats[key] += 3;
  addLog('> Atributo melhorado: ' + key + ' +3', 'text-green');
  updateHUD();
  saveGame();
  openWorkshop();
}

// ===================== INVENTORY =====================
function openInventory() {
  let html = '<div class="inventory-list">';
  if (!player.inventory.length) html += '<div style="color:var(--text-muted);font-size:12px;">Inventário vazio.</div>';
  player.inventory.forEach((item, idx) => {
    html += `<div class="inv-item">
      <div class="inv-item-icon">${item.icon || '📦'}</div>
      <div class="inv-item-info">
        <div class="inv-item-name">${item.name}</div>
        <div class="inv-item-desc">${item.desc || ''} ${item.quantity ? '(x' + item.quantity + ')' : ''}</div>
      </div>
    </div>`;
  });
  html += '</div>';
  openModal('🎒 INVENTÁRIO', html);
}

// ===================== STATUS =====================
function openStatus() {
  if (!player) return;
  const cls = CLASSES[player.className];
  let html = `
    <div style="text-align:center;margin-bottom:20px;">
      <div style="font-size:40px;">${player.emblem}</div>
      <div style="font-size:16px;color:var(--cyan);letter-spacing:3px;margin:6px 0;">${player.name}</div>
      <div style="font-size:10px;letter-spacing:3px;color:var(--text-muted);">${cls.name} — NV ${player.level}</div>
    </div>
    <div class="stat-grid">
      <div class="stat-box"><div class="stat-box-label">❤️ HP</div><div class="stat-box-value">${player.hp}/${player.maxHp}</div></div>
      <div class="stat-box"><div class="stat-box-label">⚡ ENERGIA</div><div class="stat-box-value">${player.energy}/${player.maxEnergy}</div></div>
      <div class="stat-box"><div class="stat-box-label">⭐ XP</div><div class="stat-box-value">${player.xp}/${player.xpToNext}</div></div>
      <div class="stat-box"><div class="stat-box-label">💳 CRÉDITOS</div><div class="stat-box-value">${player.credits}</div></div>
      <div class="stat-box"><div class="stat-box-label">◈ ECOS</div><div class="stat-box-value">${player.ecos}</div></div>
      <div class="stat-box"><div class="stat-box-label">☠️ ABATES</div><div class="stat-box-value">${player.kills || 0}</div></div>
    </div>
    <div style="margin-top:20px;font-size:11px;letter-spacing:2px;color:var(--text-muted);margin-bottom:10px;">ATRIBUTOS</div>
    <div class="stat-grid">
      ${Object.entries(player.stats).map(([k,v]) => `<div class="stat-box"><div class="stat-box-label">${k.toUpperCase()}</div><div class="stat-box-value" style="font-size:16px;">${v}</div></div>`).join('')}
    </div>
    <div style="margin-top:20px;font-size:11px;letter-spacing:2px;color:var(--text-muted);margin-bottom:10px;">HABILIDADE</div>
    <div style="background:var(--bg-deep);border:1px solid var(--border);padding:14px;">
      <div style="color:var(--cyan);font-size:12px;margin-bottom:6px;">${cls.skillName}</div>
      <div style="color:var(--text-muted);font-size:11px;">${cls.skillDesc}</div>
    </div>
    <div style="margin-top:12px;font-size:10px;color:var(--text-muted);">Setores completados: ${gameState.completedSectors.length} / ${SECTORS.length}</div>
  `;
  openModal('📊 STATUS DO GUARDIÃO', html);
}

// ===================== CHARACTER CREATION HELPERS =====================
function selectClass(el, cls) {
  document.querySelectorAll('.class-card').forEach(c => c.classList.remove('selected'));
  el.classList.add('selected');
  updatePreview();
}

function selectColor(el, color) {
  document.querySelectorAll('.color-swatch').forEach(c => c.classList.remove('selected'));
  el.classList.add('selected');
  updatePreview();
}

function selectEmblem(el, em) {
  document.querySelectorAll('.emblem-card').forEach(c => c.classList.remove('selected'));
  el.classList.add('selected');
  updatePreview();
}

function updatePreview() {
  const nameInput = document.getElementById('charName');
  const classEl = document.querySelector('.class-card.selected');
  const colorEl = document.querySelector('.color-swatch.selected');
  const emblemEl = document.querySelector('.emblem-card.selected');

  const name = (nameInput && nameInput.value.trim()) || 'Guardião';
  const cls = classEl ? CLASSES[classEl.dataset.class] : null;
  const color = colorEl ? colorEl.dataset.color : '#00ffaa';
  const emblem = emblemEl ? emblemEl.textContent : '?';

  const avatar = document.getElementById('previewAvatar');
  const pName = document.getElementById('previewName');
  const pClass = document.getElementById('previewClass');
  const pStats = document.getElementById('previewStats');

  if (avatar) { avatar.textContent = emblem; avatar.style.borderColor = color; }
  if (pName) { pName.textContent = name; pName.style.color = color; }
  if (pClass) pClass.textContent = cls ? cls.name + ' — ' + cls.weapon : 'Classe não selecionada';
  if (pStats && cls) {
    pStats.innerHTML = Object.entries(cls.stats).map(([k,v]) => `<span>${k}: ${v}</span>`).join(' | ');
  }
}

// Live preview on name input
document.addEventListener('DOMContentLoaded', () => {
  const nameInput = document.getElementById('charName');
  if (nameInput) nameInput.addEventListener('input', updatePreview);
  loadGame();
  initMatrixRain();
});

// ===================== SAVE / LOAD =====================
function saveGame() {
  try {
    localStorage.setItem('ecos_player', JSON.stringify(player));
    localStorage.setItem('ecos_state', JSON.stringify(gameState));
  } catch(e) {}
}

function loadGame() {
  try {
    const saved = localStorage.getItem('ecos_player');
    const savedState = localStorage.getItem('ecos_state');
    if (saved) {
      player = JSON.parse(saved);
      if (savedState) gameState = JSON.parse(savedState);
      updateHUD();
      addLog('> Dados carregados. Bem-vindo de volta, ' + player.name + '!', 'text-green');
      // Show continue button
      const introBtns = document.querySelector('.intro-content');
      if (introBtns) {
        const continueBtn = document.createElement('button');
        continueBtn.className = 'btn-secondary';
        continueBtn.innerHTML = '<span>▶ CONTINUAR PARTIDA</span>';
        continueBtn.onclick = () => { updateHUD(); showScreen('screen-base'); };
        introBtns.insertBefore(continueBtn, introBtns.children[1]);
      }
    }
  } catch(e) {}
}

// ===================== MATRIX RAIN =====================
function initMatrixRain() {
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;opacity:0.15;pointer-events:none;';
  const container = document.getElementById('matrixRain');
  if (!container) return;
  container.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  function resize() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
  resize();
  window.addEventListener('resize', resize);

  const chars = 'アイウエオカキクケコサシスセソタチツテトナニヌネノ0123456789ABCDEF◈◉▲▼■□◆'.split('');
  const fontSize = 12;
  let columns = [];

  function init() {
    const cols = Math.floor(canvas.width / fontSize);
    columns = Array(cols).fill(1);
  }
  init();

  function draw() {
    ctx.fillStyle = 'rgba(2, 8, 16, 0.05)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#00ffaa';
    ctx.font = fontSize + 'px monospace';
    columns.forEach((y, i) => {
      const char = chars[Math.floor(Math.random() * chars.length)];
      ctx.fillText(char, i * fontSize, y * fontSize);
      if (y * fontSize > canvas.height && Math.random() > 0.975) columns[i] = 0;
      else columns[i] = y + 1;
    });
  }

  setInterval(draw, 60);
}

// ===================== KEYBOARD SHORTCUTS =====================
document.addEventListener('keydown', (e) => {
  const active = document.querySelector('.screen.active');
  if (!active) return;
  const id = active.id;

  if (id === 'screen-base') {
    if (e.key === 'm' || e.key === 'M') showScreen('screen-map');
    if (e.key === 'i' || e.key === 'I') openInventory();
    if (e.key === 'Tab') { e.preventDefault(); openMissions(); }
  }
  if (id === 'screen-battle') {
    if (e.key === '1') battleAction('attack');
    if (e.key === '2') battleAction('skill');
    if (e.key === '3') battleAction('defend');
    if (e.key === '4') battleAction('item');
  }
  if (e.key === 'Escape') closeModal();
});
