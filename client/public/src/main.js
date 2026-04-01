import * as THREE from 'three';
import { createScene, createRenderer, DayNightCycle } from './rendering/SceneSetup.js';
import { ThirdPersonCamera } from './rendering/Camera.js';
import { MapRenderer } from './rendering/MapRenderer.js';
import { PlayerModel } from './rendering/PlayerModel.js';
import { ZombieModel } from './rendering/ZombieModel.js';
import { WeaponEffects } from './rendering/WeaponEffects.js';
import { KeyboardInput } from './input/KeyboardInput.js';
import { MouseInput } from './input/MouseInput.js';
import { SoundManager } from './audio/SoundManager.js';
import {
  PLAYER_SPEED, ZOMBIE_SPEED, RED_ZOMBIE_SPEED,
  GRAB_RANGE, RESCUE_RANGE, RESCUE_TIME, SELF_ESCAPE_TIME,
  START_AMMO, MAX_AMMO, AMMO_PICKUP, SHOOT_RANGE, SHOOT_DAMAGE,
  ZOMBIE_HP, RED_ZOMBIE_HP, RED_ZOMBIE_RESCUERS_NEEDED,
  ZOMBIE_SPAWN_INTERVAL, MAX_ZOMBIES, EVAC_TIME,
  FAT_ZOMBIE_HP, FAT_ZOMBIE_SPEED,
  CRAWLER_ZOMBIE_HP, CRAWLER_ZOMBIE_SPEED,
  RUNNER_ZOMBIE_HP, RUNNER_ZOMBIE_SPEED,
  BOSS_ZOMBIE_HP, BOSS_ZOMBIE_SPEED,
  SPITTER_ZOMBIE_HP, SPITTER_ZOMBIE_SPEED, SPITTER_RANGE, SPITTER_DAMAGE, SPITTER_COOLDOWN,
  EXPLODER_ZOMBIE_HP, EXPLODER_ZOMBIE_SPEED, EXPLODER_RANGE, EXPLODER_DAMAGE,
  INVISIBLE_ZOMBIE_HP, INVISIBLE_ZOMBIE_SPEED,
  SCREAMER_ZOMBIE_HP, SCREAMER_ZOMBIE_SPEED, SCREAMER_SUMMON_COUNT, SCREAMER_COOLDOWN,
  DOG_ZOMBIE_HP, DOG_ZOMBIE_SPEED, DOG_ZOMBIE_DAMAGE,
  TANK_ZOMBIE_HP, TANK_ZOMBIE_SPEED, TANK_ZOMBIE_DAMAGE,
  WEAPONS, WEAPON_MODS, ARMOR_TYPES,
  GRENADE_DAMAGE, GRENADE_RADIUS, GRENADE_THROW_SPEED, GRENADE_FUSE_TIME,
  MAX_HUNGER, MAX_THIRST, HUNGER_DRAIN_RATE, THIRST_DRAIN_RATE,
  HUNGER_DAMAGE_RATE, THIRST_DAMAGE_RATE,
  NOISE_DECAY_RATE, NOISE_THRESHOLD,
  NOISE_PISTOL, NOISE_RIFLE, NOISE_SHOTGUN, NOISE_SNIPER,
  NOISE_CROSSBOW, NOISE_CHAINSAW, NOISE_SPRINT, NOISE_WALK, NOISE_CROUCH,
  BARRICADE_HP, BARRICADE_COST,
} from '@shared/constants.js';

// ============================================
// ИНИЦИАЛИЗАЦИЯ
// ============================================
const canvas = document.getElementById('game-canvas');
const renderer = createRenderer(canvas);
const scene = createScene();
const thirdPersonCamera = new ThirdPersonCamera();
const weaponEffects = new WeaponEffects(scene);
const dayNight = new DayNightCycle(scene);
const sound = new SoundManager();

// Карта
const mapRenderer = new MapRenderer(scene);
mapRenderer.buildCity();
const colliders = mapRenderer.getBuildingColliders();

// Shared materials (reuse instead of creating per-instance)
const sharedMats = {
  ammoPickup: new THREE.MeshStandardMaterial({ color: 0xffaa00, emissive: 0xffaa00, emissiveIntensity: 0.5 }),
  healthPickup: new THREE.MeshStandardMaterial({ color: 0x44ff44, emissive: 0x44ff44, emissiveIntensity: 0.5 }),
  mine: new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.8 }),
  barbedWire: new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 1.0, metalness: 0.6, wireframe: true }),
  barricade: new THREE.MeshStandardMaterial({ color: 0x886644, roughness: 0.9 }),
  grenade: new THREE.MeshStandardMaterial({ color: 0x444444, roughness: 0.7 }),
};
const sharedGeos = {
  ammoBox: new THREE.BoxGeometry(0.5, 0.5, 0.5),
  healthBox: new THREE.BoxGeometry(0.6, 0.6, 0.6),
  mineBox: new THREE.BoxGeometry(0.3, 0.1, 0.3),
  barbedBox: new THREE.BoxGeometry(2, 0.1, 2),
  grenadeSphere: new THREE.SphereGeometry(0.15, 8, 8),
};

// Игрок
const player = new PlayerModel(scene, true);
player.setPosition(0, 0, 0);

// Состояние игрока
const playerState = {
  health: 100,
  isGrabbed: false,
  grabbedBy: [],
  escapeProgress: 0,
  isDead: false,
  shootCooldown: 0,
  footstepTimer: 0,
  spectating: false,
  screamTimer: 0,
  grabTimer: 0,
  // Weapon system
  currentWeapon: 'pistol',
  hasWeapon: { pistol: true, rifle: false, shotgun: false, bat: true, sniper: false, crossbow: false, chainsaw: false },
  weaponAmmo: { rifle: 30, shotgun: 8, sniper: 5, crossbow: 10 },
  weaponMods: {},  // { rifle: ['silencer'], sniper: ['scope'] }
  // Sprint/Stamina system
  stamina: 100,
  maxStamina: 100,
  isSprinting: false,
  staminaExhausted: false,
  isCrouching: false,
  // Money & Traps
  mines: 0,
  barbed: 0,
  money: 0,
  grenades: 0,
  barricades: 0,
  // XP & Leveling
  xp: 0,
  level: 1,
  xpToNext: 100,
  bonuses: { maxHp: 100, speedMul: 1.0, damageMul: 1.0, damageBonus: 0, staminaMax: 100, fireRateMul: 1.0 },
  // Hunger & Thirst
  hunger: MAX_HUNGER,
  thirst: MAX_THIRST,
  // Armor
  armor: { head: null, body: null, legs: null },
  armorHP: 0,
  maxArmor: 0,
  // Stealth / Noise
  noiseLevel: 0,
  // Flashlight
  flashlightOn: false,
  // Inventory
  inventory: [],
  // Flask (mission item)
  hasFlask: false,
  // Character customization
  clothColor: 0x3366aa,
  hatType: 'none',
  // Stats & Achievements
  stats: {
    totalKills: 0,
    bossKills: 0,
    wavesCompleted: 0,
    moneyEarned: 0,
    healthPickups: 0,
    minesPlaced: 0,
    damageDealt: 0,
    timePlayed: 0,
    foodEaten: 0,
    barricadesBuilt: 0,
  },
  achievements: [],
};

// ============================================
// ACHIEVEMENTS
// ============================================
const ACHIEVEMENTS = [
  { id: 'first_blood', name: 'First Blood', desc: 'Убей первого зомби', check: s => s.totalKills >= 1 },
  { id: 'killer_10', name: 'Zombie Slayer', desc: 'Убей 10 зомби', check: s => s.totalKills >= 10 },
  { id: 'killer_50', name: 'Zombie Hunter', desc: 'Убей 50 зомби', check: s => s.totalKills >= 50 },
  { id: 'killer_100', name: 'Zombie Destroyer', desc: 'Убей 100 зомби', check: s => s.totalKills >= 100 },
  { id: 'killer_500', name: 'Apocalypse', desc: 'Убей 500 зомби', check: s => s.totalKills >= 500 },
  { id: 'boss_kill', name: 'Boss Slayer', desc: 'Убей босса', check: s => s.bossKills >= 1 },
  { id: 'wave_5', name: 'Survivor', desc: 'Переживи 5 волн', check: s => s.wavesCompleted >= 5 },
  { id: 'wave_10', name: 'Veteran', desc: 'Переживи 10 волн', check: s => s.wavesCompleted >= 10 },
  { id: 'wave_20', name: 'Legendary', desc: 'Переживи 20 волн', check: s => s.wavesCompleted >= 20 },
  { id: 'rich', name: 'Rich', desc: 'Заработай $500', check: s => s.moneyEarned >= 500 },
  { id: 'millionaire', name: 'Millionaire', desc: 'Заработай $2000', check: s => s.moneyEarned >= 2000 },
  { id: 'level_5', name: 'Experienced', desc: 'Достигни уровня 5', check: () => playerState.level >= 5 },
  { id: 'level_10', name: 'Expert', desc: 'Достигни уровня 10', check: () => playerState.level >= 10 },
  { id: 'level_20', name: 'Master', desc: 'Достигни уровня 20', check: () => playerState.level >= 20 },
  { id: 'miner', name: 'Miner', desc: 'Установи 10 мин', check: s => s.minesPlaced >= 10 },
  { id: 'chef', name: 'Chef', desc: 'Съешь 10 еды', check: s => s.foodEaten >= 10 },
  { id: 'builder', name: 'Builder', desc: 'Построй 5 баррикад', check: s => s.barricadesBuilt >= 5 },
  { id: 'damage_1000', name: 'Damage Dealer', desc: 'Нанеси 1000 урона', check: s => s.damageDealt >= 1000 },
  { id: 'survivor_5min', name: 'Endurance', desc: 'Играй 5 минут', check: s => s.timePlayed >= 300 },
];

function checkAchievements() {
  for (const ach of ACHIEVEMENTS) {
    if (playerState.achievements.includes(ach.id)) continue;
    if (ach.check(playerState.stats)) {
      playerState.achievements.push(ach.id);
      showAchievementNotification(ach.name);
      sound.ammoPickup();
    }
  }
}

function showAchievementNotification(name) {
  const el = document.getElementById('notification');
  el.textContent = `🏆 ${name}`;
  el.style.color = '#ffd700';
  el.style.display = 'block';
  notificationTimer = 4;
  // Reset color after display
  setTimeout(() => { el.style.color = '#fff'; }, 4000);
}

// ============================================
// XP & LEVELING
// ============================================
function getKillXP(zombieType) {
  switch (zombieType) {
    case 'boss':      return 100;
    case 'tank':      return 80;
    case 'red':       return 30;
    case 'fat':       return 20;
    case 'screamer':  return 25;
    case 'spitter':   return 20;
    case 'exploder':  return 15;
    case 'invisible': return 25;
    case 'dog':       return 15;
    case 'crawler':   return 15;
    case 'runner':    return 15;
    default:          return 10;
  }
}

function awardXP(amount) {
  playerState.xp += amount;
  while (playerState.xp >= playerState.xpToNext) {
    playerState.xp -= playerState.xpToNext;
    playerState.xpToNext = Math.floor(playerState.xpToNext * 1.3);
    playerState.level++;
    applyLevelUpBonus();
    showNotification(`LEVEL UP! LVL ${playerState.level}`);
    checkAchievements();
  }
}

function applyLevelUpBonus() {
  const bonuses = [
    { name: '+10 Max HP', apply: () => { playerState.bonuses.maxHp += 10; playerState.health = Math.min(playerState.health + 10, playerState.bonuses.maxHp); } },
    { name: '+5% Speed', apply: () => { playerState.bonuses.speedMul += 0.05; } },
    { name: '+1 Урон', apply: () => { playerState.bonuses.damageBonus += 1; } },
    { name: '+5 Stamina', apply: () => { playerState.bonuses.staminaMax += 5; playerState.maxStamina = playerState.bonuses.staminaMax; } },
    { name: 'Faster Reload', apply: () => { playerState.bonuses.fireRateMul *= 0.95; } },
  ];
  const pick = bonuses[Math.floor(Math.random() * bonuses.length)];
  pick.apply();
  setTimeout(() => {
    showNotification(`Бонус: ${pick.name}`);
  }, 1500);
}

// ============================================
// DAMAGE HELPER
// ============================================
function applyDamageToPlayer(rawDamage, message) {
  if (playerState.isDead) return; // Prevent multiple death triggers
  // Armor absorbs damage
  let damage = rawDamage;
  if (playerState.armorHP > 0) {
    const absorbed = Math.min(damage * 0.5, playerState.armorHP);
    playerState.armorHP -= absorbed;
    damage -= absorbed;
  }
  playerState.health -= damage;
  if (playerState.health < 0) playerState.health = 0;
  sound.playerHurt();
  flashDamageVignette();
  if (message) showNotification(message);
  updateHUD();

  if (playerState.health <= 0) {
    playerState.isDead = true;
    playerState.spectating = true;
    sound.playerScream();
    showDeathOverlay();
  }
}

// ============================================
// ЗОМБИ
// ============================================
const zombies = [];
let zombieSpawnTimer = 2; // первый спавн через 2 секунды
let zombieIdCounter = 0;
let totalKills = 0;
let waveNumber = 1;
let waveZombiesLeft = 5; // в первой волне 5 зомби
let waveTimer = 0;

function getZombieStats(zombieType) {
  switch (zombieType) {
    case 'boss':      return { hp: BOSS_ZOMBIE_HP,      speed: BOSS_ZOMBIE_SPEED };
    case 'red':       return { hp: RED_ZOMBIE_HP,       speed: RED_ZOMBIE_SPEED };
    case 'fat':       return { hp: FAT_ZOMBIE_HP,       speed: FAT_ZOMBIE_SPEED };
    case 'crawler':   return { hp: CRAWLER_ZOMBIE_HP,   speed: CRAWLER_ZOMBIE_SPEED };
    case 'runner':    return { hp: RUNNER_ZOMBIE_HP,     speed: RUNNER_ZOMBIE_SPEED };
    case 'spitter':   return { hp: SPITTER_ZOMBIE_HP,   speed: SPITTER_ZOMBIE_SPEED };
    case 'exploder':  return { hp: EXPLODER_ZOMBIE_HP,  speed: EXPLODER_ZOMBIE_SPEED };
    case 'invisible': return { hp: INVISIBLE_ZOMBIE_HP, speed: INVISIBLE_ZOMBIE_SPEED };
    case 'screamer':  return { hp: SCREAMER_ZOMBIE_HP,  speed: SCREAMER_ZOMBIE_SPEED };
    case 'dog':       return { hp: DOG_ZOMBIE_HP,       speed: DOG_ZOMBIE_SPEED };
    case 'tank':      return { hp: TANK_ZOMBIE_HP,      speed: TANK_ZOMBIE_SPEED };
    default:          return { hp: ZOMBIE_HP,            speed: ZOMBIE_SPEED };
  }
}

function spawnZombieAt(x, z, zombieType = 'regular') {
  if (zombies.length >= MAX_ZOMBIES) return;

  const model = new ZombieModel(scene, zombieType);
  model.setPosition(x, 0, z);

  const stats = getZombieStats(zombieType);

  // Boss health bar (a colored plane above the boss)
  let healthBarMesh = null;
  let healthBarBg = null;
  if (zombieType === 'boss') {
    const barBgGeo = new THREE.PlaneGeometry(2.5, 0.25);
    const barBgMat = new THREE.MeshBasicMaterial({ color: 0x333333, side: THREE.DoubleSide });
    healthBarBg = new THREE.Mesh(barBgGeo, barBgMat);
    healthBarBg.position.set(0, 5.5, 0);
    healthBarBg.rotation.x = 0; // will face camera via lookAt
    model.group.add(healthBarBg);

    const barGeo = new THREE.PlaneGeometry(2.4, 0.2);
    const barMat = new THREE.MeshBasicMaterial({ color: 0xff0000, side: THREE.DoubleSide });
    healthBarMesh = new THREE.Mesh(barGeo, barMat);
    healthBarMesh.position.set(0, 0, 0.01);
    healthBarBg.add(healthBarMesh);
  }

  zombies.push({
    id: zombieIdCounter++,
    model,
    zombieType,
    isRedEyed: zombieType === 'red',
    hp: stats.hp,
    maxHp: stats.hp,
    speed: stats.speed,
    x, z,
    isGrabbing: false,
    targetPlayer: null,
    isDead: false,
    deathTimer: 0,
    attackCooldown: 0,
    attackAnimTimer: 0,
    healthBarMesh,
    healthBarBg,
    // Spitter
    spitCooldown: zombieType === 'spitter' ? SPITTER_COOLDOWN : 0,
    // Screamer
    screamCooldown: zombieType === 'screamer' ? SCREAMER_COOLDOWN : 0,
    hasScreamed: false,
    // Invisible
    revealTimer: 0,
    // Speed multiplier (used by barbed wire, noise, etc.)
    speedMul: 1.0,
  });
}

function pickZombieType() {
  const roll = Math.random();
  let cumulative = 0;

  // Red-eyed: 12% base + 1% per wave
  const redChance = 0.12 + waveNumber * 0.01;
  cumulative += redChance;
  if (roll < cumulative) return 'red';

  // Fat: 8%, from wave 2
  if (waveNumber >= 2) {
    cumulative += 0.08;
    if (roll < cumulative) return 'fat';
  }

  // Runner: 8%, from wave 2
  if (waveNumber >= 2) {
    cumulative += 0.08;
    if (roll < cumulative) return 'runner';
  }

  // Crawler: 10%, from wave 3
  if (waveNumber >= 3) {
    cumulative += 0.10;
    if (roll < cumulative) return 'crawler';
  }

  // Dog: 8%, from wave 3
  if (waveNumber >= 3) {
    cumulative += 0.08;
    if (roll < cumulative) return 'dog';
  }

  // Spitter: 7%, from wave 4
  if (waveNumber >= 4) {
    cumulative += 0.07;
    if (roll < cumulative) return 'spitter';
  }

  // Exploder: 6%, from wave 5
  if (waveNumber >= 5) {
    cumulative += 0.06;
    if (roll < cumulative) return 'exploder';
  }

  // Invisible: 5%, from wave 6
  if (waveNumber >= 6) {
    cumulative += 0.05;
    if (roll < cumulative) return 'invisible';
  }

  // Screamer: 4%, from wave 7
  if (waveNumber >= 7) {
    cumulative += 0.04;
    if (roll < cumulative) return 'screamer';
  }

  // Tank: 3%, from wave 8
  if (waveNumber >= 8) {
    cumulative += 0.03;
    if (roll < cumulative) return 'tank';
  }

  return 'regular';
}

function spawnZombie() {
  if (zombies.length >= MAX_ZOMBIES) return;

  // Спавним на краю карты в случайном месте
  const angle = Math.random() * Math.PI * 2;
  const dist = 60 + Math.random() * 40;
  const x = player.getPosition().x + Math.cos(angle) * dist;
  const z = player.getPosition().z + Math.sin(angle) * dist;

  const zombieType = pickZombieType();
  spawnZombieAt(x, z, zombieType);
}

// Начальные позиции зомби — уже стоят на карте при старте
const initialZombiePositions = [
  { x: 15, z: 10 }, { x: -12, z: 18 }, { x: 20, z: -15 },
  { x: -18, z: -12 }, { x: 8, z: 25 }, { x: -25, z: 5 },
  { x: 30, z: -8 }, { x: -8, z: -20 },
];

function spawnInitialZombies() {
  initialZombiePositions.forEach((pos, i) => {
    const type = (i === initialZombiePositions.length - 1) ? 'red' : 'regular';
    spawnZombieAt(pos.x, pos.z, type);
  });
}

function updateZombies(deltaTime) {
  const px = player.getPosition().x;
  const pz = player.getPosition().z;

  for (let i = zombies.length - 1; i >= 0; i--) {
    const z = zombies[i];

    // Мёртвий зомби — відлік на зникнення
    if (z.isDead) {
      z.deathTimer += deltaTime;
      z.model.update(deltaTime);
      if (z.deathTimer > 3) {
        // Remove shared HP bar meshes before dispose (protect shared materials)
        if (z._hpBarBg) {
          z.model.group.remove(z._hpBarBg);
          z._hpBarBg = null;
          z._hpBarFill = null;
        }
        z.model.dispose();
        zombies.splice(i, 1);
      }
      continue;
    }

    // Если зомби держит игрока — не двигается
    if (z.isGrabbing) {
      if (z.isRedEyed) {
        // Лежит прямо на игроке
        z.x = px;
        z.z = pz;
        z.model.setPosition(z.x, 0, z.z);
      }
      z.model.update(deltaTime);
      continue;
    }

    // Идём к игроку
    const dx = px - z.x;
    const dz = pz - z.z;
    const dist = Math.sqrt(dx * dx + dz * dz);

    if (dist > 0.1) {
      const nx = dx / dist;
      const nz = dz / dist;
      // Red-eyed zombie charges 1.5x faster when within 10 units of the player
      const baseSpeed = z.speed * (z.speedMul || 1.0);
      const effectiveSpeed = (z.isRedEyed && dist < 10) ? baseSpeed * 1.5 : baseSpeed;
      let newX = z.x + nx * effectiveSpeed * deltaTime;
      let newZ = z.z + nz * effectiveSpeed * deltaTime;

      // Проверка коллизий зомби со зданиями
      if (!checkBuildingCollision(newX, newZ, 0.4)) {
        z.x = newX;
        z.z = newZ;
      } else if (!checkBuildingCollision(newX, z.z, 0.4)) {
        z.x = newX;
      } else if (!checkBuildingCollision(z.x, newZ, 0.4)) {
        z.z = newZ;
      }

      // Невидимые стены - границы карты для зомби
      const Z_BOUNDARY = 180;
      z.x = Math.max(-Z_BOUNDARY, Math.min(Z_BOUNDARY, z.x));
      z.z = Math.max(-Z_BOUNDARY, Math.min(Z_BOUNDARY, z.z));

      z.model.setPosition(z.x, 0, z.z);
      z.model.lookAt(px, pz);
    }

    // --- SPITTER: ranged acid attack ---
    if (z.zombieType === 'spitter' && !z.isGrabbing && !playerState.isDead) {
      z.spitCooldown -= deltaTime;
      if (z.spitCooldown <= 0 && dist < SPITTER_RANGE && dist > 3) {
        z.spitCooldown = SPITTER_COOLDOWN;
        sound.acidSpit();
        // Create acid projectile toward player
        const acidPos = new THREE.Vector3(z.x, 1, z.z);
        weaponEffects.createAcidPool(new THREE.Vector3(px, 0, pz));
        applyDamageToPlayer(SPITTER_DAMAGE, 'Кислотный плевок!');
        z.model.startAttack();
        z.attackAnimTimer = 0.5;
      }
    }

    // --- EXPLODER: blows up near player ---
    if (z.zombieType === 'exploder' && !z.isDead && dist < EXPLODER_RANGE && !playerState.isDead) {
      // BOOM! Use killZombie for proper rewards
      sound.explosion();
      createExplosionParticles(z.x, z.z);
      weaponEffects.shakeCamera(3);
      applyDamageToPlayer(EXPLODER_DAMAGE, 'Зомби-взрывник!');
      // Damage nearby zombies too
      for (const other of zombies) {
        if (other === z || other.isDead) continue;
        const odx = other.x - z.x;
        const odz = other.z - z.z;
        if (odx * odx + odz * odz < EXPLODER_RANGE * EXPLODER_RANGE) {
          other.hp -= 10;
          if (other.hp <= 0) killZombie(other);
        }
      }
      killZombie(z); // Proper kill — awards money, XP, achievements
      continue;
    }

    // --- INVISIBLE: reveal when close to player ---
    if (z.zombieType === 'invisible') {
      if (dist < 8) {
        z.revealTimer = Math.min(1, z.revealTimer + deltaTime * 2);
      } else {
        z.revealTimer = Math.max(0, z.revealTimer - deltaTime);
      }
      const opacity = 0.1 + z.revealTimer * 0.8;
      z.model.setVisibility(opacity);
    }

    // --- SCREAMER: summons horde ---
    if (z.zombieType === 'screamer' && !z.isGrabbing && !playerState.isDead) {
      z.screamCooldown -= deltaTime;
      if (z.screamCooldown <= 0 && dist < 20) {
        z.screamCooldown = SCREAMER_COOLDOWN;
        sound.screamerHowl();
        weaponEffects.shakeCamera(1);
        showNotification('КРИКУН ЗОВЁТ ОРДУ!');
        for (let s = 0; s < SCREAMER_SUMMON_COUNT; s++) {
          const angle = Math.random() * Math.PI * 2;
          const sd = 5 + Math.random() * 8;
          spawnZombieAt(z.x + Math.cos(angle) * sd, z.z + Math.sin(angle) * sd, 'runner');
        }
      }
    }

    // --- DOG: fast lunge attack ---
    if (z.zombieType === 'dog' && !z.isGrabbing && !playerState.isDead && dist < 2 && z.attackCooldown <= 0) {
      applyDamageToPlayer(DOG_ZOMBIE_DAMAGE, '');
      z.attackCooldown = 1.0;
      sound.dogBark();
      z.model.startAttack();
      z.attackAnimTimer = 0.3;
    }

    // --- TANK: heavy melee ---
    if (z.zombieType === 'tank' && !z.isGrabbing && !playerState.isDead && dist < 2 && z.attackCooldown <= 0) {
      applyDamageToPlayer(TANK_ZOMBIE_DAMAGE, 'Танк ударил!');
      z.attackCooldown = 2.0;
      weaponEffects.shakeCamera(2);
      z.model.startAttack();
      z.attackAnimTimer = 0.5;
    }

    // Zombie melee attack (hit without grabbing) — standard types
    if (z.attackCooldown > 0) {
      z.attackCooldown -= deltaTime;
    }
    if (z.attackAnimTimer > 0) {
      z.attackAnimTimer -= deltaTime;
      if (z.attackAnimTimer <= 0) {
        z.model.stopAttack();
      }
    }
    if (!z.isGrabbing && !playerState.isDead && dist < GRAB_RANGE * 1.5 && dist >= GRAB_RANGE && z.attackCooldown <= 0
        && z.zombieType !== 'spitter' && z.zombieType !== 'exploder' && z.zombieType !== 'screamer'
        && z.zombieType !== 'dog' && z.zombieType !== 'tank') {
      const meleeDamage = z.zombieType === 'boss' ? 15 : z.zombieType === 'fat' ? 8 : z.zombieType === 'crawler' ? 3 : z.zombieType === 'runner' ? 5 : 5;
      applyDamageToPlayer(meleeDamage, '');
      z.attackCooldown = 1.5;
      z.model.startAttack();
      z.attackAnimTimer = 0.3;
    }

    // Проверяем захват (not for dogs, exploders, or spitters)
    if (dist < GRAB_RANGE && !playerState.isDead && z.zombieType !== 'dog' && z.zombieType !== 'exploder' && z.zombieType !== 'spitter') {
      tryGrabPlayer(z);
    }

    // Update boss health bar
    if (z.healthBarMesh && z.maxHp) {
      const hpRatio = Math.max(0, z.hp / z.maxHp);
      z.healthBarMesh.scale.x = hpRatio;
      z.healthBarMesh.position.x = -(1.2 * (1 - hpRatio)); // keep bar left-aligned
      // Make health bar face camera
      if (z.healthBarBg) {
        z.healthBarBg.lookAt(thirdPersonCamera.camera.position);
      }
    }

    // Pass HP ratio to model for limping
    z.model.hpRatio = z.hp / z.maxHp;

    z.model.update(deltaTime);
  }
}

// ============================================
// МЕХАНИКА ЗАХВАТА
// ============================================
function tryGrabPlayer(zombie) {
  if (zombie.isGrabbing) return;
  if (playerState.grabbedBy.length >= 3) return;

  zombie.isGrabbing = true;
  if (zombie.isRedEyed) {
    zombie.model.tackle();
    // Зомби прыгает на игрока
    zombie.x = player.getPosition().x;
    zombie.z = player.getPosition().z;
    zombie.model.setPosition(zombie.x, 0, zombie.z);
  } else {
    zombie.model.startAttack();
  }
  playerState.grabbedBy.push(zombie);

  if (playerState.grabbedBy.length >= 1) {
    playerState.isGrabbed = true;
    playerState.escapeProgress = 0;
  }

  // Звуки
  if (zombie.isRedEyed) {
    sound.zombieScream();
    sound.playerScream();
  } else {
    sound.zombieGrunt();
    sound.playerHurt();
  }

  // Красноглазый зомби валит игрока на землю и останавливает движение
  const hasRedEyed = playerState.grabbedBy.some(z => z.isRedEyed);
  if (hasRedEyed) {
    player.setFallen(true);
    // Stop all player movement immediately
    playerState.escapeProgress = 0;
  }

  showNotification(getGrabMessage());
}

function getGrabMessage() {
  const hasRed = playerState.grabbedBy.some(z => z.isRedEyed);

  if (hasRed) {
    return 'КРАСНОГЛАЗЫЙ СХВАТИЛ! ОН ТАЩИТ ТЕБЯ НА ЗЕМЛЮ!';
  }
  return 'Зомби!';
}

function turnPlayerIntoZombie() {
  const px = player.getPosition().x;
  const pz = player.getPosition().z;

  // Create zombie with player's clothes (use red type for fast zombie)
  const zombieModel = new ZombieModel(scene, 'red');
  zombieModel.setPosition(px, 0, pz);

  zombies.push({
    id: zombieIdCounter++,
    model: zombieModel,
    zombieType: 'red',
    isRedEyed: true,
    hp: RED_ZOMBIE_HP,
    speed: RED_ZOMBIE_SPEED,
    x: px, z: pz,
    isGrabbing: false,
    targetPlayer: null,
    isDead: false,
    deathTimer: 0,
    attackCooldown: 0,
    attackAnimTimer: 0,
  });
}

function updateGrabState(deltaTime) {
  if (!playerState.isGrabbed || playerState.isDead) return;

  const hasRedEyed = playerState.grabbedBy.some(z => z.isRedEyed);
  const grabCount = playerState.grabbedBy.length;

  // Удаляем мёртвых зомби из захвата
  playerState.grabbedBy = playerState.grabbedBy.filter(z => !z.isDead);
  if (playerState.grabbedBy.length === 0) {
    playerState.isGrabbed = false;
    playerState.escapeProgress = 0;
    playerState.grabTimer = 0;
    player.setFallen(false);
    showNotification('Ты свободен!');
    return;
  }

  // Можно ли вырваться самостоятельно?
  // Red-eyed zombie: NO self-escape possible, only killing the zombie frees you
  const canSelfEscape = !hasRedEyed && grabCount <= 1;

  if (canSelfEscape && keyboard.isPressed('Space')) {
    playerState.escapeProgress += deltaTime / (SELF_ESCAPE_TIME / 1000);

    if (playerState.escapeProgress >= 1) {
      // Вырвался! Отталкиваем зомби
      playerState.grabbedBy.forEach(z => {
        z.isGrabbing = false;
        if (z.model.isTackling) {
          z.model.standUp();
        } else {
          z.model.stopAttack();
        }
        const dx = z.x - player.getPosition().x;
        const dz = z.z - player.getPosition().z;
        const dist = Math.sqrt(dx * dx + dz * dz) || 1;
        z.x += (dx / dist) * 3;
        z.z += (dz / dist) * 3;
        z.model.setPosition(z.x, 0, z.z);
      });
      playerState.grabbedBy = [];
      playerState.isGrabbed = false;
      playerState.escapeProgress = 0;
      playerState.grabTimer = 0;
      player.setFallen(false);
      showNotification('Ты вырвался!');
    }
  } else if (!canSelfEscape) {
    if (hasRedEyed) {
      // Red-eyed zombie: 10-second bite timer instead of health drain
      playerState.grabTimer += deltaTime;

      // Periodic screaming when grabbed by red-eyed zombie
      playerState.screamTimer -= deltaTime;
      if (playerState.screamTimer <= 0) {
        sound.playerScream();
        playerState.screamTimer = 2 + Math.random() * 2; // every 2-4 seconds
      }

      if (playerState.grabTimer >= 10) {
        // Player got bitten — dies
        playerState.isDead = true;
        playerState.spectating = true;
        showNotification('...');
        sound.playerScream();

        // After 2 seconds, turn player into a zombie
        // Store timer ID so we can cancel on restart
        playerState._zombifyTimer = setTimeout(() => {
          if (!playerState.isDead) return; // cancelled by restart
          player.group.visible = false; // hide, don't dispose
          turnPlayerIntoZombie();
        }, 2000);

        showDeathOverlay();
      }
    } else {
      // Normal zombies (2+ grabbing) still drain health
      const healthDrainRate = 10;
      const drainDmg = healthDrainRate * deltaTime;
      // Armor absorbs some
      if (playerState.armorHP > 0) {
        const absorbed = Math.min(drainDmg * 0.3, playerState.armorHP);
        playerState.armorHP -= absorbed;
        playerState.health -= drainDmg - absorbed;
      } else {
        playerState.health -= drainDmg;
      }

      if (playerState.health <= 0) {
        playerState.health = 0;
        playerState.isDead = true;
        playerState.spectating = true;
        sound.playerScream();
        showDeathOverlay();
      }
    }
  }
}

// ============================================
// ДЕНЬГИ ЗА УБИЙСТВА
// ============================================
function getKillReward(zombieType) {
  switch (zombieType) {
    case 'boss':      return 200;
    case 'tank':      return 150;
    case 'fat':       return 25;
    case 'crawler':   return 15;
    case 'runner':    return 15;
    case 'red':       return 50;
    case 'spitter':   return 30;
    case 'exploder':  return 20;
    case 'invisible': return 40;
    case 'screamer':  return 35;
    case 'dog':       return 20;
    default:          return 10;
  }
}

function awardKillMoney(zombie) {
  const reward = getKillReward(zombie.zombieType);
  playerState.money += reward;
  return reward;
}

// ============================================
// СТРЕЛЬБА
// ============================================
function fireRaycast(dir, range, damage, from) {
  let hitZombie = null;
  let hitDist = range;

  for (const z of zombies) {
    if (z.isDead) continue;

    const toZ = new THREE.Vector3(z.x - from.x, 0, z.z - from.z);
    const dist = toZ.length();
    if (dist > range) continue;

    toZ.normalize();
    const dot = dir.x * toZ.x + dir.z * toZ.z;
    if (dot < 0.85) continue; // wider cone (was 0.95)

    const cross = Math.abs(dir.x * (z.z - from.z) - dir.z * (z.x - from.x));
    if (cross < 2.0 && dist < hitDist) { // wider hitbox (was 1.0)
      hitDist = dist;
      hitZombie = z;
    }
  }

  // Bullet trail
  const to = new THREE.Vector3(
    from.x + dir.x * (hitZombie ? hitDist : range),
    1.3,
    from.z + dir.z * (hitZombie ? hitDist : range)
  );
  weaponEffects.createBulletTrail(from, to);

  if (hitZombie) {
    const finalDamage = Math.max(1, damage + playerState.bonuses.damageBonus);
    hitZombie.hp -= finalDamage;
    playerState.stats.damageDealt += finalDamage;
    weaponEffects.createImpact(
      new THREE.Vector3(hitZombie.x, 1, hitZombie.z),
      true
    );
    showDamageNumber(hitZombie.x, 1, hitZombie.z, finalDamage, finalDamage >= 5);

    if (hitZombie.hp <= 0) {
      killZombie(hitZombie);
    }
  }
}

function killZombie(z) {
  z.isDead = true;
  z.isGrabbing = false;
  if (z.model.isTackling) {
    z.model.isTackling = false;
  } else {
    z.model.stopAttack();
  }
  z.model.die();
  totalKills++;
  sound.zombieDeath();
  const reward = awardKillMoney(z);

  // Track stats
  playerState.stats.totalKills++;
  playerState.stats.moneyEarned += reward;
  if (z.zombieType === 'boss') playerState.stats.bossKills++;

  // Award XP
  const xpGain = getKillXP(z.zombieType);
  awardXP(xpGain);

  // Kill feed entry
  const typeNames = { boss: 'Босс', red: 'Красноглазый', fat: 'Толстяк', crawler: 'Ползун', runner: 'Бегун', spitter: 'Плевун', exploder: 'Взрывник', invisible: 'Невидимка', screamer: 'Крикун', dog: 'Собака', tank: 'Танк', regular: 'Зомби' };
  addKillFeedEntry(`${typeNames[z.zombieType] || 'Зомби'} +$${reward}`);

  if (z.zombieType === 'boss') {
    showNotification(`БОСС УБИТ! +$${reward} +${xpGain}XP`);
    for (let i = 0; i < 3; i++) {
      spawnHealthPickupAt(z.x + (Math.random() - 0.5) * 6, z.z + (Math.random() - 0.5) * 6);
    }
  } else {
    showNotification(`${z.isRedEyed ? 'Убит!' : 'Убит'} +$${reward} +${xpGain}XP`);
  }

  checkAchievements();
}

function meleeAttack(range, damage, from) {
  for (const z of zombies) {
    if (z.isDead) continue;
    const dx = z.x - from.x;
    const dz = z.z - from.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    if (dist <= range) {
      const finalDamage = Math.max(1, damage + playerState.bonuses.damageBonus);
      z.hp -= finalDamage;
      playerState.stats.damageDealt += finalDamage;
      weaponEffects.createImpact(
        new THREE.Vector3(z.x, 1, z.z),
        true
      );

      if (z.hp <= 0) {
        killZombie(z);
      }
      break; // bat hits one zombie per swing
    }
  }
}

function shoot() {
  if (playerState.isGrabbed || playerState.isDead) return;
  if (playerState.shootCooldown > 0) return;

  const wType = playerState.currentWeapon;
  const wDef = WEAPONS[wType];

  // Check ammo for weapons that use it
  // Apply extMag mod: increases max ammo by 50%
  let maxAmmo = wDef.ammo;
  if (maxAmmo !== Infinity && playerState.weaponMods[wType] && playerState.weaponMods[wType].includes('extMag')) {
    maxAmmo = Math.floor(maxAmmo * 1.5);
  }
  if (wDef.ammo !== Infinity) {
    if (playerState.weaponAmmo[wType] <= 0) return;
    playerState.weaponAmmo[wType]--;
  }

  playerState.shootCooldown = wDef.fireRate * playerState.bonuses.fireRateMul;

  const dir = thirdPersonCamera.getForwardDirection();
  const from = player.getPosition().clone();
  from.y = 0; // ensure shooting from ground level regardless of crouch

  // Noise system — weapons make noise
  const noiseMap = { pistol: NOISE_PISTOL, rifle: NOISE_RIFLE, shotgun: NOISE_SHOTGUN, sniper: NOISE_SNIPER, crossbow: NOISE_CROSSBOW, chainsaw: NOISE_CHAINSAW, bat: 20 };
  let weaponNoise = noiseMap[wType] || 50;
  // Silencer mod reduces noise
  if (playerState.weaponMods[wType] && playerState.weaponMods[wType].includes('silencer')) {
    weaponNoise *= 0.2;
  }
  playerState.noiseLevel = Math.min(100, playerState.noiseLevel + weaponNoise);

  if (wDef.melee && wType === 'chainsaw') {
    // Chainsaw — continuous melee
    sound.chainsawHit();
    meleeAttack(wDef.range, wDef.damage, from);
    weaponEffects.shakeCamera(0.3);
  } else if (wDef.melee) {
    // Bat — melee attack, no gunshot
    sound.batHit();
    meleeAttack(wDef.range, wDef.damage, from);
  } else if (wDef.pellets) {
    // Shotgun — multiple pellets with spread
    sound.shotgunBlast();
    weaponEffects.createMuzzleFlash(from, dir);
    weaponEffects.shakeCamera(1.5);
    for (let i = 0; i < wDef.pellets; i++) {
      const spreadAngle = (Math.random() - 0.5) * wDef.spread * 2;
      const cos = Math.cos(spreadAngle);
      const sin = Math.sin(spreadAngle);
      const spreadDir = new THREE.Vector3(
        dir.x * cos - dir.z * sin,
        0,
        dir.x * sin + dir.z * cos
      ).normalize();
      fireRaycast(spreadDir, wDef.range, wDef.damage, from);
    }
  } else if (wType === 'sniper') {
    sound.sniperShot();
    weaponEffects.createMuzzleFlash(from, dir);
    weaponEffects.shakeCamera(2);
    fireRaycast(dir, wDef.range, wDef.damage, from);
  } else if (wType === 'crossbow') {
    sound.crossbowShot();
    // No muzzle flash for crossbow (silent weapon)
    fireRaycast(dir, wDef.range, wDef.damage, from);
  } else if (wType === 'pistol') {
    sound.pistolShot();
    weaponEffects.createMuzzleFlash(from, dir);
    weaponEffects.shakeCamera(0.5);
    fireRaycast(dir, wDef.range, wDef.damage, from);
  } else {
    // Rifle
    sound.gunshot();
    weaponEffects.createMuzzleFlash(from, dir);
    weaponEffects.shakeCamera(0.8);
    fireRaycast(dir, wDef.range, wDef.damage, from);
  }

  // Shell casings for non-melee non-crossbow
  if (!wDef.melee && wType !== 'crossbow') {
    spawnShell(from.x + (Math.random() - 0.5) * 0.5, 1.3, from.z + (Math.random() - 0.5) * 0.5);
  }

  // Camera recoil
  const recoilMap = { pistol: 0.15, rifle: 0.1, shotgun: 0.4, sniper: 0.6, crossbow: 0.05, chainsaw: 0.02 };
  if (recoilMap[wType]) applyCameraRecoil(recoilMap[wType]);

  updateHUD();
}

// ============================================
// WEAPON SWITCHING
// ============================================
function switchWeapon(type) {
  const keyToWeapon = { '1': 'pistol', '2': 'rifle', '3': 'shotgun', '4': 'bat', '5': 'sniper', '6': 'crossbow', '7': 'chainsaw' };
  const wType = keyToWeapon[type];
  if (!wType) return;
  if (!playerState.hasWeapon[wType]) {
    showNotification('Нет этого оружия!');
    return;
  }
  if (playerState.currentWeapon === wType) return;

  playerState.currentWeapon = wType;
  playerState.shootCooldown = 0.3; // small delay on switch
  player.setWeapon(wType);
  showNotification(WEAPONS[wType].name);
  updateHUD();
}

// ============================================
// ПИКАПЫ ПАТРОНОВ
// ============================================
const ammoPickups = [];

function spawnAmmoPickup() {
  const angle = Math.random() * Math.PI * 2;
  const dist = 10 + Math.random() * 30;
  const x = Math.cos(angle) * dist;
  const z = Math.sin(angle) * dist;

  if (checkBuildingCollision(x, z, 1)) return;

  const mesh = new THREE.Mesh(sharedGeos.ammoBox, sharedMats.ammoPickup);
  mesh.position.set(x, 0.4, z);
  scene.add(mesh);

  ammoPickups.push({ mesh, x, z });
}

function updatePickups() {
  const px = player.getPosition().x;
  const pz = player.getPosition().z;

  for (let i = ammoPickups.length - 1; i >= 0; i--) {
    const p = ammoPickups[i];

    // Вращение
    p.mesh.rotation.y += 0.02;
    p.mesh.position.y = 0.4 + Math.sin(Date.now() / 500) * 0.15;

    // Подбор
    const dx = px - p.x;
    const dz = pz - p.z;
    if (dx * dx + dz * dz < 2 * 2) {
      // Refill current weapon ammo, or best available
      const wType = playerState.currentWeapon;
      const ammoWeapons = ['rifle', 'shotgun', 'sniper', 'crossbow'];
      let refillTarget = (WEAPONS[wType] && WEAPONS[wType].ammo !== Infinity) ? wType : null;
      if (refillTarget && playerState.hasWeapon[refillTarget]) {
        const maxAmmo = WEAPONS[refillTarget].ammo;
        if (playerState.weaponAmmo[refillTarget] < maxAmmo) {
          playerState.weaponAmmo[refillTarget] = Math.min(maxAmmo, playerState.weaponAmmo[refillTarget] + AMMO_PICKUP);
          sound.ammoPickup();
          showNotification(`+${AMMO_PICKUP} ${WEAPONS[refillTarget].name}`);
          updateHUD();
        }
      } else {
        // Fallback: try to refill any weapon that has limited ammo
        for (const key of ammoWeapons) {
          if (playerState.hasWeapon[key] && playerState.weaponAmmo[key] < WEAPONS[key].ammo) {
            playerState.weaponAmmo[key] = Math.min(WEAPONS[key].ammo, playerState.weaponAmmo[key] + AMMO_PICKUP);
            sound.ammoPickup();
            showNotification(`+${AMMO_PICKUP} ${WEAPONS[key].name}`);
            updateHUD();
            break;
          }
        }
      }
      scene.remove(p.mesh);
      // Don't dispose shared geometry/material
      ammoPickups.splice(i, 1);
    }
  }

  // Update health pickups
  for (let i = healthPickups.length - 1; i >= 0; i--) {
    const hp = healthPickups[i];

    // Вращение
    hp.mesh.rotation.y += 0.02;
    hp.mesh.position.y = 0.5 + Math.sin(Date.now() / 500) * 0.15;

    // Подбор
    const hdx = px - hp.x;
    const hdz = pz - hp.z;
    if (hdx * hdx + hdz * hdz < 2 * 2) {
      if (playerState.health < playerState.bonuses.maxHp) {
        playerState.health = Math.min(playerState.bonuses.maxHp, playerState.health + 30);
        playerState.stats.healthPickups++;
        sound.ammoPickup();
        showNotification('+30 HP');
        updateHUD();
      }
      scene.remove(hp.mesh);
      healthPickups.splice(i, 1);
    }
  }

  // Update weapon pickups
  for (let i = weaponPickups.length - 1; i >= 0; i--) {
    const wp = weaponPickups[i];
    wp.mesh.rotation.y += 0.03;
    wp.mesh.position.y = 0.6 + Math.sin(Date.now() / 400) * 0.2;

    // Glow pulsing
    const pulse = 0.3 + Math.sin(Date.now() / 300) * 0.2;
    wp.mesh.material.emissiveIntensity = pulse;

    const dx = px - wp.x;
    const dz = pz - wp.z;
    if (dx * dx + dz * dz < 2.5 * 2.5) {
      if (!playerState.hasWeapon[wp.weaponType]) {
        playerState.hasWeapon[wp.weaponType] = true;
        playerState.currentWeapon = wp.weaponType;
        player.setWeapon(wp.weaponType);
        sound.ammoPickup();
        showNotification(`${WEAPONS[wp.weaponType].name} подобран!`);
        updateHUD();
      } else {
        // Already have it — refill ammo
        if (WEAPONS[wp.weaponType].ammo !== Infinity) {
          playerState.weaponAmmo[wp.weaponType] = WEAPONS[wp.weaponType].ammo;
          sound.ammoPickup();
          showNotification(`${WEAPONS[wp.weaponType].name} перезаряжен!`);
          updateHUD();
        }
      }
      scene.remove(wp.mesh);
      scene.remove(wp.light);
      wp.mesh.geometry.dispose();
      wp.mesh.material.dispose();
      weaponPickups.splice(i, 1);
    }
  }
}

// ============================================
// ПИКАПЫ ЗДОРОВЬЯ (Health Pickups)
// ============================================
const healthPickups = [];

function spawnHealthPickup() {
  const angle = Math.random() * Math.PI * 2;
  const dist = 10 + Math.random() * 30;
  const x = Math.cos(angle) * dist;
  const z = Math.sin(angle) * dist;

  if (checkBuildingCollision(x, z, 1)) return;

  const mesh = new THREE.Mesh(sharedGeos.healthBox, sharedMats.healthPickup);
  mesh.position.set(x, 0.5, z);
  scene.add(mesh);

  healthPickups.push({ mesh, x, z });
}

function spawnHealthPickupAt(x, z) {
  const mesh = new THREE.Mesh(sharedGeos.healthBox, sharedMats.healthPickup);
  mesh.position.set(x, 0.5, z);
  scene.add(mesh);
  healthPickups.push({ mesh, x, z });
}

// ============================================
// ПИКАПЫ ОРУЖИЯ (Weapon Pickups)
// ============================================
const weaponPickups = [];

function spawnWeaponPickup(weaponType) {
  const angle = Math.random() * Math.PI * 2;
  const dist = 15 + Math.random() * 35;
  const x = Math.cos(angle) * dist;
  const z = Math.sin(angle) * dist;

  if (checkBuildingCollision(x, z, 1)) return;

  const colors = { rifle: 0x4488ff, shotgun: 0xff4444 };
  const color = colors[weaponType] || 0xffffff;

  const geo = new THREE.BoxGeometry(0.6, 0.4, 0.6);
  const mat = new THREE.MeshStandardMaterial({
    color: color,
    emissive: color,
    emissiveIntensity: 0.4,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, 0.6, z);
  scene.add(mesh);

  // Glowing point light
  const light = new THREE.PointLight(color, 2, 5);
  light.position.set(x, 1.0, z);
  scene.add(light);

  weaponPickups.push({ mesh, light, x, z, weaponType });
}

// Спавн начальных пикапов
for (let i = 0; i < 5; i++) {
  spawnAmmoPickup();
}
for (let i = 0; i < 3; i++) {
  spawnHealthPickup();
}

// Weapon pickups removed — player buys weapons from the shop (B key)

// Спавн начальных зомби — уже стоят на карте
spawnInitialZombies();

// ============================================
// ЭВАКУАЦИЯ
// ============================================
const EVAC_POINT = { x: 155, z: 155 }; // Moved to infected biome
let evacProgress = 0;
let isInEvacZone = false;
let gameWon = false;

function updateEvacuation(deltaTime) {
  if (gameWon || playerState.isDead) return;

  const px = player.getPosition().x;
  const pz = player.getPosition().z;
  const dx = px - EVAC_POINT.x;
  const dz = pz - EVAC_POINT.z;
  const dist = Math.sqrt(dx * dx + dz * dz);

  const wasInZone = isInEvacZone;
  isInEvacZone = dist < 5;

  if (isInEvacZone && !wasInZone) {
    if (!playerState.hasFlask) {
      showNotification('ЭВАКУАЦИЯ НЕВОЗМОЖНА! Нужна колба из заброшенного дома!');
    } else {
      showNotification('Зона эвакуации — колба при себе!');
    }
  }

  if (isInEvacZone && !playerState.isGrabbed) {
    if (!playerState.hasFlask) {
      // Can't evacuate without the flask
      document.getElementById('notification').textContent = 'НУЖНА КОЛБА! Найди заброшенный дом в заражённой зоне';
      document.getElementById('notification').style.display = 'block';
      evacProgress = 0;
    } else {
      evacProgress += deltaTime;
      const remaining = Math.ceil((EVAC_TIME / 1000) - evacProgress);
      if (remaining > 0 && remaining <= 10) {
        document.getElementById('notification').textContent = `Эвакуация через ${remaining} сек...`;
        document.getElementById('notification').style.display = 'block';
      }

      if (evacProgress >= EVAC_TIME / 1000) {
        gameWon = true;
        showGameEndScreen(true);
      }
    }
  } else {
    if (evacProgress > 0 && !isInEvacZone) {
      evacProgress = Math.max(0, evacProgress - deltaTime * 2);
    }
  }
}

// ============================================
// ВОЛНЫ ЗОМБИ
// ============================================
function updateWaves(deltaTime) {
  if (gameWon || playerState.isDead) return;

  zombieSpawnTimer -= deltaTime;

  if (zombieSpawnTimer <= 0 && waveZombiesLeft > 0) {
    spawnZombie();
    waveZombiesLeft--;

    // Чем дальше, тем быстрее спавн (faster for bigger map)
    const spawnDelay = Math.max(0.3, (ZOMBIE_SPAWN_INTERVAL / 1000) * 0.8 - waveNumber * 0.2);
    // At night zombies spawn 2x faster
    zombieSpawnTimer = dayNight.isNight() ? spawnDelay * 0.5 : spawnDelay;
  }

  // Проверяем конец волны
  if (waveZombiesLeft <= 0) {
    const aliveZombies = zombies.filter(z => !z.isDead).length;
    if (aliveZombies <= 2) {
      waveTimer += deltaTime;
      if (waveTimer >= 5) { // 5 секунд перерыва
        // Award wave completion XP and stats
        playerState.stats.wavesCompleted++;
        awardXP(25);
        checkAchievements();

        waveNumber++;
        waveZombiesLeft = 5 + waveNumber * 3;
        waveTimer = 0;
        showWaveBanner(`ВОЛНА ${waveNumber}`);

        // Spawn boss every 5 waves
        if (waveNumber % 5 === 0) {
          const px = player.getPosition().x;
          const pz = player.getPosition().z;
          spawnZombieAt(px + 50, pz + 50, 'boss');
          showWaveBanner(`ВОЛНА ${waveNumber} — БОСС!`);
        }

        // Спавним пикапы к новой волне
        spawnAmmoPickup();
        spawnHealthPickup();
      }
    }
  }
}

// ============================================
// РЕСТАРТ
// ============================================
function restartGame() {
  // Убираем всех зомби
  zombies.forEach(z => z.model.dispose());
  zombies.length = 0;

  // Убираем пикапы (shared materials — don't dispose)
  ammoPickups.forEach(p => scene.remove(p.mesh));
  ammoPickups.length = 0;

  // Убираем пикапы здоровья
  healthPickups.forEach(hp => scene.remove(hp.mesh));
  healthPickups.length = 0;

  // Убираем пикапы оружия
  weaponPickups.forEach(wp => {
    scene.remove(wp.mesh);
    scene.remove(wp.light);
    wp.mesh.geometry.dispose();
    wp.mesh.material.dispose();
  });
  weaponPickups.length = 0;

  // Cancel pending zombify timer
  if (playerState._zombifyTimer) {
    clearTimeout(playerState._zombifyTimer);
    playerState._zombifyTimer = null;
  }

  // Restore player model (may have been hidden by red-eyed bite)
  player.group.visible = true;
  if (!player.group.parent) {
    scene.add(player.group); // re-add if it was removed
  }

  // Сбрасываем игрока
  player.setPosition(0, 0, 0);
  player.setFallen(false);
  player.group.rotation.x = 0;
  player.group.rotation.z = 0;
  playerState.health = 100;
  playerState.isGrabbed = false;
  playerState.grabbedBy = [];
  playerState.escapeProgress = 0;
  playerState.isDead = false;
  playerState.spectating = false;
  playerState.shootCooldown = 0;
  playerState.screamTimer = 0;
  playerState.grabTimer = 0;

  // Reset weapon state
  playerState.currentWeapon = 'pistol';
  playerState.hasWeapon = { pistol: true, rifle: false, shotgun: false, bat: true, sniper: false, crossbow: false, chainsaw: false };
  playerState.weaponAmmo = { rifle: 30, shotgun: 8, sniper: 5, crossbow: 10 };
  playerState.weaponMods = {};
  player.setWeapon('pistol');

  // Reset stamina
  playerState.stamina = 100;
  playerState.isSprinting = false;
  playerState.staminaExhausted = false;
  playerState.isCrouching = false;

  // Reset money
  playerState.money = 0;

  // Reset traps
  playerState.mines = 0;
  playerState.barbed = 0;
  playerState.grenades = 0;
  playerState.barricades = 0;
  cleanupTraps();

  // Cleanup grenades
  grenadeObjects.forEach(g => { scene.remove(g.mesh); g.mesh.geometry.dispose(); g.mesh.material.dispose(); });
  grenadeObjects.length = 0;

  // Cleanup barricades
  barricadeObjects.forEach(b => { scene.remove(b.mesh); b.mesh.geometry.dispose(); b.mesh.material.dispose(); });
  barricadeObjects.length = 0;
  // Remove barricade colliders
  for (let i = colliders.length - 1; i >= 0; i--) {
    if (colliders[i].isBarricade) colliders.splice(i, 1);
  }

  // Reset weather
  stopRain();
  weatherSystem.waveChecked = 0;

  // Reset XP & Leveling
  playerState.xp = 0;
  playerState.level = 1;
  playerState.xpToNext = 100;
  playerState.bonuses = { maxHp: 100, speedMul: 1.0, damageMul: 1.0, damageBonus: 0, staminaMax: 100, fireRateMul: 1.0 };
  playerState.maxStamina = 100;

  // Reset hunger/thirst
  playerState.hunger = MAX_HUNGER;
  playerState.thirst = MAX_THIRST;

  // Reset armor
  playerState.armor = { head: null, body: null, legs: null };
  playerState.armorHP = 0;
  playerState.maxArmor = 0;

  // Reset stealth
  playerState.noiseLevel = 0;

  // Reset flashlight
  playerState.flashlightOn = false;
  if (flashlight) flashlight.visible = false;

  // Cleanup explosion particles
  explosionParticles.forEach(p => scene.remove(p.mesh));
  explosionParticles.length = 0;

  // Cleanup acid pools
  for (const pool of weaponEffects.acidPools) {
    scene.remove(pool.mesh);
    scene.remove(pool.light);
    pool.mesh.geometry.dispose();
    pool.mesh.material.dispose();
  }
  weaponEffects.acidPools.length = 0;

  // Cleanup blood splats
  weaponEffects.bloodSplats.forEach(s => { scene.remove(s.mesh); s.mesh.geometry.dispose(); s.mesh.material.dispose(); });
  weaponEffects.bloodSplats.length = 0;

  // Reset flask
  playerState.hasFlask = false;
  mapRenderer.restoreFlask();
  biomeSpawnTimer = 0;

  // Reset quests
  completedQuests.clear();

  // Reset secret rooms
  const secretRooms = mapRenderer.getSecretRooms();
  for (const r of secretRooms) r.looted = false;

  // Reset stats & achievements
  playerState.stats = {
    totalKills: 0,
    bossKills: 0,
    wavesCompleted: 0,
    moneyEarned: 0,
    healthPickups: 0,
    minesPlaced: 0,
    damageDealt: 0,
    timePlayed: 0,
    foodEaten: 0,
    barricadesBuilt: 0,
  };
  playerState.achievements = [];

  // Сбрасываем волны
  waveNumber = 1;
  waveZombiesLeft = 5;
  waveTimer = 0;
  zombieSpawnTimer = 3;
  totalKills = 0;
  evacProgress = 0;
  isInEvacZone = false;
  gameWon = false;

  // Новые пикапы
  for (let i = 0; i < 5; i++) spawnAmmoPickup();
  for (let i = 0; i < 3; i++) spawnHealthPickup();

  // Weapon pickups removed — player buys weapons from the shop (B key)

  // Спавн начальных зомби — уже стоят на карте
  spawnInitialZombies();

  // Убираем экраны
  removeDeathOverlay();
  const endScreen = document.getElementById('end-screen');
  if (endScreen) endScreen.remove();

  // Close all panels
  closeAllPanels();

  updateHUD();
  showNotification('...');
}

// ============================================
// UI — cached DOM references
// ============================================
const hudElements = {
  ammo: document.getElementById('ammo-display'),
  healthBar: document.getElementById('health-bar'),
  moneyEl: document.getElementById('money-display'),
  staminaBar: document.getElementById('stamina-bar'),
  xpBar: document.getElementById('xp-bar'),
  xpLevelText: document.getElementById('xp-level-text'),
  hungerBar: document.getElementById('hunger-bar'),
  hungerContainer: document.getElementById('hunger-bar-container'),
  thirstBar: document.getElementById('thirst-bar'),
  thirstContainer: document.getElementById('thirst-bar-container'),
  armorBar: document.getElementById('armor-bar'),
  armorContainer: document.getElementById('armor-bar-container'),
  grenadeEl: document.getElementById('grenade-display'),
  barricadeEl: document.getElementById('barricade-display'),
};

// Dirty flags — only update DOM when values change
let _lastHudState = {};

function updateHUD() {
  const ammoEl = hudElements.ammo;
  const healthBar = hudElements.healthBar;

  if (ammoEl) {
    const wType = playerState.currentWeapon;
    const wDef = WEAPONS[wType];
    let ammoText;
    if (wDef.ammo === Infinity) {
      ammoText = `${wDef.name} [\u221E]`;
    } else {
      const currentAmmo = playerState.weaponAmmo[wType] || 0;
      ammoText = `${wDef.name} [${currentAmmo}/${wDef.ammo}]`;
    }
    ammoEl.textContent = ammoText;
    const isLow = wDef.ammo !== Infinity && (playerState.weaponAmmo[wType] || 0) <= 5;
    ammoEl.style.color = isLow ? '#ff4444' : '#fff';
  }

  if (hudElements.moneyEl) {
    hudElements.moneyEl.textContent = `$${playerState.money}`;
  }
  if (healthBar) {
    const hpPercent = (playerState.health / playerState.bonuses.maxHp) * 100;
    healthBar.style.width = `${hpPercent}%`;
    if (hpPercent > 60) healthBar.style.background = '#4caf50';
    else if (hpPercent > 30) healthBar.style.background = '#ff9800';
    else healthBar.style.background = '#f44336';
  }

  const staminaBar = hudElements.staminaBar;
  if (staminaBar) {
    const staminaPercent = (playerState.stamina / playerState.bonuses.staminaMax) * 100;
    staminaBar.style.width = `${staminaPercent}%`;
    if (playerState.staminaExhausted) {
      staminaBar.style.background = '#f44336';
    } else if (staminaPercent < 30) {
      staminaBar.style.background = '#ff9800';
    } else {
      staminaBar.style.background = '#e8b830';
    }
  }

  // XP bar
  const xpBar = hudElements.xpBar;
  const xpLevelText = hudElements.xpLevelText;
  if (xpBar) {
    const xpPercent = (playerState.xp / playerState.xpToNext) * 100;
    xpBar.style.width = `${xpPercent}%`;
  }
  if (xpLevelText) {
    xpLevelText.textContent = `LVL ${playerState.level}`;
  }

  // Hunger bar — hide when >80%, show when dropping
  const hungerBar = hudElements.hungerBar;
  const hungerContainer = hudElements.hungerContainer;
  if (hungerBar && hungerContainer) {
    const hp = (playerState.hunger / MAX_HUNGER) * 100;
    hungerBar.style.width = `${hp}%`;
    hungerBar.style.background = hp > 40 ? '#cc8844' : (hp > 15 ? '#ff6600' : '#ff2222');
    hungerContainer.parentElement.style.display = hp < 80 ? 'flex' : 'none';
  }

  // Thirst bar — hide when >80%
  const thirstBar = hudElements.thirstBar;
  const thirstContainer = hudElements.thirstContainer;
  if (thirstBar && thirstContainer) {
    const tp = (playerState.thirst / MAX_THIRST) * 100;
    thirstBar.style.width = `${tp}%`;
    thirstBar.style.background = tp > 40 ? '#4488cc' : (tp > 15 ? '#ff6600' : '#ff2222');
    thirstContainer.parentElement.style.display = tp < 80 ? 'flex' : 'none';
  }

  // Armor bar — hide when no armor
  const armorBar = hudElements.armorBar;
  const armorContainer = hudElements.armorContainer;
  if (armorBar && armorContainer) {
    const ap = playerState.maxArmor > 0 ? (playerState.armorHP / playerState.maxArmor) * 100 : 0;
    armorBar.style.width = `${ap}%`;
    armorContainer.parentElement.style.display = playerState.maxArmor > 0 ? 'flex' : 'none';
  }

  // Grenade display
  if (hudElements.grenadeEl) {
    hudElements.grenadeEl.textContent = playerState.grenades > 0 ? `Гранаты: ${playerState.grenades} [G]` : '';
  }

  // Barricade display
  if (hudElements.barricadeEl) {
    hudElements.barricadeEl.textContent = playerState.barricades > 0 ? `Баррикады: ${playerState.barricades} [V]` : '';
  }

  // Flask display
  const flaskEl = document.getElementById('flask-display');
  if (flaskEl) {
    if (playerState.hasFlask) {
      flaskEl.textContent = '🧪 КОЛБА ПРИ СЕБЕ';
      flaskEl.style.color = '#44ff44';
    } else {
      flaskEl.textContent = '🧪 Найди колбу в заражённой зоне';
      flaskEl.style.color = '#ff6644';
    }
  }
}

// Notification queue — stacks up to 3 messages
const notificationQueue = [];
const MAX_NOTIFICATIONS = 3;

function showNotification(text) {
  const el = document.getElementById('notification');

  // If already showing, push to queue
  if (notificationQueue.length >= MAX_NOTIFICATIONS) {
    notificationQueue.shift(); // drop oldest
  }
  notificationQueue.push({ text, timer: 3 });

  // Show the latest
  el.textContent = notificationQueue[notificationQueue.length - 1].text;
  el.style.display = 'block';
}

function updateNotification(deltaTime) {
  if (notificationQueue.length === 0) return;

  // Update timers
  for (let i = notificationQueue.length - 1; i >= 0; i--) {
    notificationQueue[i].timer -= deltaTime;
    if (notificationQueue[i].timer <= 0) {
      notificationQueue.splice(i, 1);
    }
  }

  const el = document.getElementById('notification');
  if (notificationQueue.length > 0) {
    // Show all stacked
    el.innerHTML = notificationQueue.map(n => n.text).join('<br>');
    el.style.display = 'block';
  } else {
    el.style.display = 'none';
  }
}

function showDeathOverlay() {
  if (document.getElementById('death-overlay')) return;
  saveScore();

  const div = document.createElement('div');
  div.id = 'death-overlay';
  div.style.cssText = `
    position: fixed; top: 0; left: 0; width: 100%; height: 100%;
    background: rgba(100,0,0,0.3); z-index: 500; pointer-events: none;
    font-family: 'Segoe UI', Arial, sans-serif; color: white;
  `;

  div.innerHTML = `
    <div style="position:absolute; top:50%; left:50%; transform:translate(-50%,-50%); text-align:center;">
      <h1 style="font-size:48px; color:#ff3333; text-shadow:0 0 20px rgba(255,0,0,0.5);">НАБЛЮДЕНИЕ</h1>
      <p style="font-size:18px; opacity:0.8; margin-top:10px;">WASD — летать | Мышь — осмотр</p>
      <p style="font-size:16px; opacity:0.6; margin-top:5px;">R — начать заново</p>
    </div>
    <div style="position:absolute; bottom:30px; left:50%; transform:translateX(-50%); text-align:center;">
      <p style="font-size:20px;">Убито: <span style="color:#ff6644;">${totalKills}</span> | Волна: <span style="color:#ffcc00;">${waveNumber}</span> | Уровень: <span style="color:#bb88ff;">${playerState.level}</span></p>
    </div>
  `;

  document.body.appendChild(div);

  // Через 3 секунды делаем надписи полупрозрачными, но оставляем restart видимым
  setTimeout(() => {
    const h1 = div.querySelector('h1');
    if (h1) h1.style.opacity = '0.4';
    const ps = div.querySelectorAll('p');
    ps.forEach((p, i) => {
      // Keep restart instruction visible
      if (p.textContent.includes('R')) {
        p.style.opacity = '0.6';
      } else {
        p.style.opacity = '0.3';
      }
    });
  }, 3000);
}

function removeDeathOverlay() {
  const el = document.getElementById('death-overlay');
  if (el) el.remove();
}

function showGameEndScreen(won) {
  removeDeathOverlay();
  saveScore();

  const div = document.createElement('div');
  div.id = 'end-screen';
  div.style.cssText = `
    position: fixed; top: 0; left: 0; width: 100%; height: 100%;
    background: rgba(0,0,0,0.85); display: flex; flex-direction: column;
    align-items: center; justify-content: center; z-index: 1000;
    font-family: 'Segoe UI', Arial, sans-serif; color: white;
  `;

  const title = won ? 'ЭВАКУАЦИЯ УСПЕШНА!' : 'GAME OVER';
  const titleColor = won ? '#4caf50' : '#f44336';
  const timeStr = `${Math.floor(playerState.stats.timePlayed / 60)}м ${Math.floor(playerState.stats.timePlayed % 60)}с`;

  div.innerHTML = `
    <h1 style="font-size:64px; color:${titleColor}; margin-bottom:20px;">${title}</h1>
    <p style="font-size:24px; margin:5px;">Зомби убито: ${totalKills}</p>
    <p style="font-size:24px; margin:5px;">Волна: ${waveNumber}</p>
    <p style="font-size:24px; margin:5px;">Уровень: ${playerState.level} | Достижения: ${playerState.achievements.length}/${ACHIEVEMENTS.length}</p>
    <p style="font-size:18px; margin:3px; color:#aaa;">Урон: ${Math.floor(playerState.stats.damageDealt)} | Заработано: $${playerState.stats.moneyEarned}</p>
    <p style="font-size:18px; margin:3px; color:#aaa;">Время: ${timeStr} | Боссов: ${playerState.stats.bossKills}</p>
    <p style="font-size:20px; margin-top:30px; opacity:0.7;">Нажми R чтобы начать заново</p>
  `;

  document.body.appendChild(div);
}

// Прогресс-бар вырывания
const escapeBarContainer = document.createElement('div');
escapeBarContainer.style.cssText = `
  position: fixed; bottom: 80px; left: 50%; transform: translateX(-50%);
  width: 200px; height: 12px; background: rgba(0,0,0,0.6);
  border-radius: 6px; overflow: hidden; display: none;
`;
const escapeBarFill = document.createElement('div');
escapeBarFill.style.cssText = `
  width: 0%; height: 100%; background: #4caf50; transition: width 0.1s;
`;
escapeBarContainer.appendChild(escapeBarFill);
document.body.appendChild(escapeBarContainer);

// Компас к эвакуации
const compass = document.createElement('div');
compass.style.cssText = `
  position: fixed; top: 20px; right: 20px; font-size: 16px;
  color: #ffcc00; text-shadow: 2px 2px 4px rgba(0,0,0,0.8);
  display: none; text-align: right;
`;
document.body.appendChild(compass);

function updateCompass() {
  if (!mouse.isLocked) {
    compass.style.display = 'none';
    return;
  }

  compass.style.display = 'block';
  const px = player.getPosition().x;
  const pz = player.getPosition().z;
  const dx = EVAC_POINT.x - px;
  const dz = EVAC_POINT.z - pz;
  const dist = Math.sqrt(dx * dx + dz * dz);

  compass.innerHTML = `Вертолёт: ${Math.round(dist)}м`;

  if (dist < 15) {
    compass.style.color = '#4caf50';
  } else {
    compass.style.color = '#ffcc00';
  }
}

// Счётчик волн и убийств
const waveDisplay = document.createElement('div');
waveDisplay.style.cssText = `
  position: fixed; top: 20px; left: 20px; font-size: 16px;
  color: #fff; text-shadow: 2px 2px 4px rgba(0,0,0,0.8);
  display: none;
`;
document.body.appendChild(waveDisplay);

function updateWaveDisplay() {
  if (!mouse.isLocked) {
    waveDisplay.style.display = 'none';
    return;
  }
  waveDisplay.style.display = 'block';
  const aliveZombies = zombies.filter(z => !z.isDead).length;
  const timeStr = dayNight.getTimeString();
  const nightLabel = dayNight.isNight() ? ' [НОЧЬ]' : '';
  const rainLabel = weatherSystem.isRaining ? ' [ДОЖДЬ]' : '';
  waveDisplay.innerHTML = `Волна ${waveNumber} | Убито: ${totalKills} | Зомби: ${aliveZombies} | ${timeStr}${nightLabel}${rainLabel}`;
}

// ============================================
// МАГАЗИН (SHOP)
// ============================================
let shopOpen = false;
let shopToggleCooldown = 0;

const shopOverlay = document.createElement('div');
shopOverlay.id = 'shop-overlay';
shopOverlay.style.cssText = `
  position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);
  background: rgba(0,0,0,0.88); border: 2px solid rgba(255,255,255,0.2);
  border-radius: 12px; padding: 30px 40px; z-index: 800;
  font-family: 'Segoe UI', Arial, sans-serif; color: #fff;
  display: none; min-width: 320px;
`;

shopOverlay.innerHTML = `
  <h2 style="text-align:center; margin-bottom:12px; color:#ffdd44; font-size:24px;">МАГАЗИН</h2>
  <div class="shop-tabs">
    <button class="shop-tab active" data-tab="weapons">Оружие</button>
    <button class="shop-tab" data-tab="supplies">Припасы</button>
    <button class="shop-tab" data-tab="equipment">Броня</button>
    <button class="shop-tab" data-tab="mods">Моды</button>
  </div>
  <div id="shop-items" style="display:flex; flex-direction:column; gap:8px; max-height:50vh; overflow-y:auto;"></div>
  <p id="shop-msg" style="text-align:center; margin-top:10px; font-size:14px; color:#ff6644; min-height:20px;"></p>
  <p style="text-align:center; margin-top:6px; font-size:12px; color:#666;">B — закрыть</p>
`;

// Shop tab click handlers
shopOverlay.querySelectorAll('.shop-tab').forEach(tab => {
  tab.addEventListener('click', (e) => {
    e.stopPropagation();
    currentShopTab = tab.dataset.tab;
    shopOverlay.querySelectorAll('.shop-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    refreshShopItems();
  });
});
document.body.appendChild(shopOverlay);

function makeShopButton(label, price, onClick) {
  const btn = document.createElement('button');
  const canAfford = playerState.money >= price;
  btn.style.cssText = `
    background: rgba(255,255,255,${canAfford ? '0.08' : '0.03'});
    border: 1px solid rgba(255,255,255,${canAfford ? '0.2' : '0.08'});
    color: ${canAfford ? '#fff' : '#666'}; padding: 8px 14px; border-radius: 6px;
    cursor: ${canAfford ? 'pointer' : 'not-allowed'};
    font-size: 14px; font-family: inherit; text-align: left;
    transition: background 0.15s; opacity: ${canAfford ? '1' : '0.5'};
  `;
  btn.textContent = `${label} — $${price}`;
  if (canAfford) {
    btn.addEventListener('mouseenter', () => { btn.style.background = 'rgba(255,255,255,0.18)'; });
    btn.addEventListener('mouseleave', () => { btn.style.background = 'rgba(255,255,255,0.08)'; });
  }
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    onClick();
  });
  return btn;
}

function refreshShopItems() {
  const container = document.getElementById('shop-items');
  const msg = document.getElementById('shop-msg');
  container.innerHTML = '';
  msg.textContent = '';
  buildWeaponBar(); // Rebuild weapon bar to reflect purchases

  // Rifle
  if (!playerState.hasWeapon.rifle) {
    container.appendChild(makeShopButton('Rifle', 100, () => {
      if (playerState.money >= 100) {
        playerState.money -= 100;
        playerState.hasWeapon.rifle = true;
        playerState.currentWeapon = 'rifle';
        player.setWeapon('rifle');
        sound.ammoPickup();
        showNotification('Rifle куплен!');
        updateHUD();
        refreshShopItems();
      } else {
        msg.textContent = 'Недостаточно денег!';
      }
    }));
  }

  // Shotgun
  if (!playerState.hasWeapon.shotgun) {
    container.appendChild(makeShopButton('Shotgun', 200, () => {
      if (playerState.money >= 200) {
        playerState.money -= 200;
        playerState.hasWeapon.shotgun = true;
        playerState.currentWeapon = 'shotgun';
        player.setWeapon('shotgun');
        sound.ammoPickup();
        showNotification('Shotgun куплен!');
        updateHUD();
        refreshShopItems();
      } else {
        msg.textContent = 'Недостаточно денег!';
      }
    }));
  }

  // Ammo refill
  container.appendChild(makeShopButton('Патроны (тек. оружие)', 25, () => {
    const wType = playerState.currentWeapon;
    const wDef = WEAPONS[wType];
    if (wDef.ammo === Infinity) {
      msg.textContent = 'Это оружие не нуждается в патронах!';
      return;
    }
    // Apply extMag mod
    let max = wDef.ammo;
    if (playerState.weaponMods[wType] && playerState.weaponMods[wType].includes('extMag')) {
      max = Math.floor(max * 1.5);
    }
    if (playerState.weaponAmmo[wType] >= max) {
      msg.textContent = 'Патроны уже полные!';
      return;
    }
    if (playerState.money >= 25) {
      playerState.money -= 25;
      playerState.weaponAmmo[wType] = max;
      sound.ammoPickup();
      showNotification(`${wDef.name} перезаряжен!`);
      updateHUD();
      refreshShopItems();
    } else {
      msg.textContent = 'Недостаточно денег!';
    }
  }));

  // Mine
  container.appendChild(makeShopButton('Мина (x1)', 40, () => {
    if (playerState.money >= 40) {
      playerState.money -= 40;
      playerState.mines++;
      sound.ammoPickup();
      showNotification('Мина куплена! T — поставить');
      updateHUD();
      refreshShopItems();
    } else {
      msg.textContent = 'Недостаточно денег!';
    }
  }));

  // Barbed Wire
  container.appendChild(makeShopButton('Колючая проволока (x1)', 30, () => {
    if (playerState.money >= 30) {
      playerState.money -= 30;
      playerState.barbed++;
      sound.ammoPickup();
      showNotification('Колючка куплена! Y — поставить');
      updateHUD();
      refreshShopItems();
    } else {
      msg.textContent = 'Недостаточно денег!';
    }
  }));

  // Sniper
  if (!playerState.hasWeapon.sniper) {
    container.appendChild(makeShopButton('Sniper', 350, () => {
      if (playerState.money >= 350) {
        playerState.money -= 350;
        playerState.hasWeapon.sniper = true;
        playerState.weaponAmmo.sniper = 5;
        playerState.currentWeapon = 'sniper';
        player.setWeapon('sniper');
        sound.ammoPickup();
        showNotification('Sniper куплена!');
        updateHUD(); refreshShopItems();
      } else { msg.textContent = 'Недостаточно денег!'; }
    }));
  }

  // Crossbow
  if (!playerState.hasWeapon.crossbow) {
    container.appendChild(makeShopButton('Crossbow', 250, () => {
      if (playerState.money >= 250) {
        playerState.money -= 250;
        playerState.hasWeapon.crossbow = true;
        playerState.weaponAmmo.crossbow = 10;
        playerState.currentWeapon = 'crossbow';
        player.setWeapon('crossbow');
        sound.ammoPickup();
        showNotification('Crossbow куплен!');
        updateHUD(); refreshShopItems();
      } else { msg.textContent = 'Недостаточно денег!'; }
    }));
  }

  // Chainsaw
  if (!playerState.hasWeapon.chainsaw) {
    container.appendChild(makeShopButton('Chainsaw', 300, () => {
      if (playerState.money >= 300) {
        playerState.money -= 300;
        playerState.hasWeapon.chainsaw = true;
        playerState.currentWeapon = 'chainsaw';
        player.setWeapon('chainsaw');
        sound.ammoPickup();
        showNotification('Бензопила куплена!');
        updateHUD(); refreshShopItems();
      } else { msg.textContent = 'Недостаточно денег!'; }
    }));
  }

  // Grenade
  container.appendChild(makeShopButton('Граната (x1)', 50, () => {
    if (playerState.money >= 50) {
      playerState.money -= 50;
      playerState.grenades++;
      sound.ammoPickup();
      showNotification('Граната куплена! G — бросить');
      updateHUD(); refreshShopItems();
    } else { msg.textContent = 'Недостаточно денег!'; }
  }));

  // Barricade
  container.appendChild(makeShopButton('Баррикада (x1)', BARRICADE_COST, () => {
    if (playerState.money >= BARRICADE_COST) {
      playerState.money -= BARRICADE_COST;
      playerState.barricades++;
      sound.ammoPickup();
      showNotification('Баррикада куплена! V — поставить');
      updateHUD(); refreshShopItems();
    } else { msg.textContent = 'Недостаточно денег!'; }
  }));

  // Health pack
  container.appendChild(makeShopButton('Аптечка (+50 HP)', 50, () => {
    if (playerState.health >= playerState.bonuses.maxHp) {
      msg.textContent = 'Здоровье уже полное!';
      return;
    }
    if (playerState.money >= 50) {
      playerState.money -= 50;
      playerState.health = Math.min(playerState.bonuses.maxHp, playerState.health + 50);
      sound.ammoPickup();
      showNotification('+50 HP');
      updateHUD(); refreshShopItems();
    } else { msg.textContent = 'Недостаточно денег!'; }
  }));

  // Food
  container.appendChild(makeShopButton('Еда (+40 голода)', 30, () => {
    if (playerState.hunger >= MAX_HUNGER) {
      msg.textContent = 'Не голоден!';
      return;
    }
    if (playerState.money >= 30) {
      playerState.money -= 30;
      playerState.hunger = Math.min(MAX_HUNGER, playerState.hunger + 40);
      playerState.stats.foodEaten++;
      sound.eat();
      showNotification('+40 Голод');
      updateHUD(); refreshShopItems(); checkAchievements();
    } else { msg.textContent = 'Недостаточно денег!'; }
  }));

  // Water
  container.appendChild(makeShopButton('Вода (+40 жажды)', 25, () => {
    if (playerState.thirst >= MAX_THIRST) {
      msg.textContent = 'Не хочет пить!';
      return;
    }
    if (playerState.money >= 25) {
      playerState.money -= 25;
      playerState.thirst = Math.min(MAX_THIRST, playerState.thirst + 40);
      sound.eat();
      showNotification('+40 Жажда');
      updateHUD(); refreshShopItems();
    } else { msg.textContent = 'Недостаточно денег!'; }
  }));

  // Armor
  for (const [key, armor] of Object.entries(ARMOR_TYPES)) {
    if (!playerState.armor[armor.slot]) {
      container.appendChild(makeShopButton(`${armor.name} (+${armor.defense} защиты)`, armor.price, () => {
        if (playerState.money >= armor.price) {
          playerState.money -= armor.price;
          playerState.armor[armor.slot] = armor;
          playerState.armorHP += armor.defense;
          playerState.maxArmor += armor.defense;
          sound.ammoPickup();
          showNotification(`${armor.name} экипирован!`);
          updateHUD(); refreshShopItems();
        } else { msg.textContent = 'Недостаточно денег!'; }
      }));
    }
  }

  // Weapon mods
  for (const [modKey, mod] of Object.entries(WEAPON_MODS)) {
    for (const wep of mod.applies) {
      if (!playerState.hasWeapon[wep]) continue;
      if (playerState.weaponMods[wep] && playerState.weaponMods[wep].includes(modKey)) continue;
      container.appendChild(makeShopButton(`${mod.name} (${WEAPONS[wep].name})`, mod.price, () => {
        if (playerState.money >= mod.price) {
          playerState.money -= mod.price;
          if (!playerState.weaponMods[wep]) playerState.weaponMods[wep] = [];
          playerState.weaponMods[wep].push(modKey);
          sound.ammoPickup();
          showNotification(`${mod.name} установлен на ${WEAPONS[wep].name}!`);
          updateHUD(); refreshShopItems();
        } else { msg.textContent = 'Недостаточно денег!'; }
      }));
    }
  }

  // Apply tab filter: tag each button by category based on position
  const buttons = Array.from(container.children);
  const weaponNames = ['Rifle', 'Shotgun', 'Sniper', 'Crossbow', 'Chainsaw', 'Патроны'];
  const supplyNames = ['Мина', 'Колючая', 'Граната', 'Баррикада', 'Аптечка', 'Еда', 'Вода'];
  const armorNames = ['Шлем', 'Бронежилет', 'Наколенники'];

  for (const btn of buttons) {
    const text = btn.textContent;
    let cat = 'mods';
    if (weaponNames.some(n => text.includes(n))) cat = 'weapons';
    else if (supplyNames.some(n => text.includes(n))) cat = 'supplies';
    else if (armorNames.some(n => text.includes(n))) cat = 'equipment';
    btn.style.display = (cat === currentShopTab) ? 'block' : 'none';
  }
}

function toggleShop() {
  if (playerState.isGrabbed || playerState.isDead) return;
  shopOpen = !shopOpen;
  if (shopOpen) {
    refreshShopItems();
    shopOverlay.style.display = 'block';
  } else {
    shopOverlay.style.display = 'none';
  }
}

// ============================================
// MINIMAP
// ============================================
const minimapCanvas = document.getElementById('minimap');
const minimapCtx = minimapCanvas.getContext('2d');
const MINIMAP_SIZE = 160;
const MINIMAP_SCALE = 0.8; // 1 game unit = 0.8 pixels

function updateMinimap() {
  if (!mouse.isLocked) {
    minimapCanvas.classList.remove('active');
    return;
  }
  minimapCanvas.classList.add('active');

  const ctx = minimapCtx;
  const cx = MINIMAP_SIZE / 2;
  const cy = MINIMAP_SIZE / 2;
  const px = player.getPosition().x;
  const pz = player.getPosition().z;

  // Circular clipping + rotation
  ctx.clearRect(0, 0, MINIMAP_SIZE, MINIMAP_SIZE);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, MINIMAP_SIZE / 2 - 2, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = '#1a3a1a';
  ctx.fillRect(0, 0, MINIMAP_SIZE, MINIMAP_SIZE);

  // Rotate around center based on player yaw
  ctx.translate(cx, cy);
  ctx.rotate(thirdPersonCamera.yaw);
  ctx.translate(-cx, -cy);

  // Buildings
  ctx.fillStyle = '#666666';
  for (const b of colliders) {
    const bx = (b.x - px) * MINIMAP_SCALE + cx;
    const bz = (b.z - pz) * MINIMAP_SCALE + cy;
    const bw = b.halfW * 2 * MINIMAP_SCALE;
    const bd = b.halfD * 2 * MINIMAP_SCALE;
    ctx.fillRect(bx - bw / 2, bz - bd / 2, bw, bd);
  }

  // Safe zones — green circles
  const safeZones = mapRenderer.getSafeZones();
  ctx.strokeStyle = '#44ff44';
  ctx.lineWidth = 1.5;
  for (const sz of safeZones) {
    const sx = (sz.x - px) * MINIMAP_SCALE + cx;
    const sy = (sz.z - pz) * MINIMAP_SCALE + cy;
    ctx.beginPath();
    ctx.arc(sx, sy, sz.radius * MINIMAP_SCALE, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Ammo pickups
  ctx.fillStyle = '#ff8800';
  for (const a of ammoPickups) {
    const ax = (a.x - px) * MINIMAP_SCALE + cx;
    const az = (a.z - pz) * MINIMAP_SCALE + cy;
    ctx.beginPath();
    ctx.arc(ax, az, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Evac point — helicopter icon
  const ex = (EVAC_POINT.x - px) * MINIMAP_SCALE + cx;
  const ez = (EVAC_POINT.z - pz) * MINIMAP_SCALE + cy;
  ctx.fillStyle = '#ffff00';
  ctx.beginPath();
  ctx.arc(ex, ez, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#000';
  ctx.font = '8px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('H', ex, ez + 3);

  // Zombies
  ctx.fillStyle = '#ff3333';
  for (const z of zombies) {
    if (z.isDead) continue;
    const zx = (z.x - px) * MINIMAP_SCALE + cx;
    const zz = (z.z - pz) * MINIMAP_SCALE + cy;
    ctx.beginPath();
    ctx.arc(zx, zz, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Player arrow in center (always points up = forward)
  ctx.fillStyle = '#4488ff';
  ctx.beginPath();
  ctx.moveTo(cx, cy - 5);
  ctx.lineTo(cx - 4, cy + 4);
  ctx.lineTo(cx + 4, cy + 4);
  ctx.closePath();
  ctx.fill();

  // N indicator
  ctx.fillStyle = '#ffcc00';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  const nAngle = thirdPersonCamera.yaw;
  const nr = MINIMAP_SIZE / 2 - 10;
  ctx.fillText('N', cx + Math.sin(nAngle) * nr, cy + Math.cos(nAngle) * nr + 4);
}

// ============================================
// TRAPS & MINES SYSTEM
// ============================================
const mines = [];
const barbedWires = [];
let trapPlaceCooldown = 0;
let barbedPlaceCooldown = 0;

function placeMine() {
  if (playerState.mines <= 0) {
    showNotification('Нет мин! Купи в магазине (B)');
    return;
  }
  if (trapPlaceCooldown > 0) return;
  playerState.mines--;
  trapPlaceCooldown = 0.5;

  const px = player.getPosition().x;
  const pz = player.getPosition().z;

  // Mine visual: small dark box with red blinking light
  const mineMesh = new THREE.Mesh(sharedGeos.mineBox, sharedMats.mine);
  mineMesh.position.set(px, 0.05, pz);
  scene.add(mineMesh);

  // Red blinking light
  const mineLight = new THREE.PointLight(0xff0000, 1, 3);
  mineLight.position.set(px, 0.15, pz);
  scene.add(mineLight);

  mines.push({
    mesh: mineMesh,
    light: mineLight,
    x: px,
    z: pz,
    blinkTimer: 0,
    lightOn: true,
  });

  playerState.stats.minesPlaced++;
  sound.ammoPickup();
  showNotification('Мина установлена!');
  checkAchievements();
}

function placeBarbedWire() {
  if (playerState.barbed <= 0) {
    showNotification('Нет колючки! Купи в магазине (B)');
    return;
  }
  if (barbedPlaceCooldown > 0) return;
  playerState.barbed--;
  barbedPlaceCooldown = 0.5;

  const px = player.getPosition().x;
  const pz = player.getPosition().z;

  // Barbed wire visual: flat gray spiky mesh
  const bwMesh = new THREE.Mesh(sharedGeos.barbedBox, sharedMats.barbedWire);
  bwMesh.position.set(px, 0.05, pz);
  scene.add(bwMesh);

  barbedWires.push({
    mesh: bwMesh,
    x: px,
    z: pz,
    lifeTime: 30, // 30 seconds
    damageTimer: 0,
  });

  sound.ammoPickup();
  showNotification('Колючка установлена!');
}

// Shared geometry/materials for explosion particles
const _explosionGeo = new THREE.SphereGeometry(0.08, 4, 4);
const _explosionMats = [
  new THREE.MeshBasicMaterial({ color: 0xff6600 }),
  new THREE.MeshBasicMaterial({ color: 0xff2200 }),
];
const explosionParticles = [];

function createExplosionParticles(x, z) {
  for (let i = 0; i < 20; i++) {
    const particle = new THREE.Mesh(_explosionGeo, _explosionMats[i % 2]);
    particle.position.set(x, 0.5, z);
    scene.add(particle);

    const angle = Math.random() * Math.PI * 2;
    const speed = 3 + Math.random() * 5;
    explosionParticles.push({
      mesh: particle,
      vx: Math.cos(angle) * speed,
      vy: 3 + Math.random() * 4,
      vz: Math.sin(angle) * speed,
      elapsed: 0,
      maxLife: 0.8,
    });
  }

  // Flash of light (brief)
  const flashLight = new THREE.PointLight(0xff8800, 10, 15);
  flashLight.position.set(x, 1, z);
  scene.add(flashLight);
  setTimeout(() => { scene.remove(flashLight); }, 150);
}

function updateExplosionParticles(deltaTime) {
  for (let i = explosionParticles.length - 1; i >= 0; i--) {
    const p = explosionParticles[i];
    p.elapsed += deltaTime;
    p.mesh.position.x += p.vx * deltaTime;
    p.mesh.position.z += p.vz * deltaTime;
    p.mesh.position.y += (p.vy - 9.8 * p.elapsed) * deltaTime;
    p.mesh.scale.setScalar(Math.max(0, 1 - p.elapsed / p.maxLife));

    if (p.elapsed >= p.maxLife) {
      scene.remove(p.mesh);
      // Don't dispose shared geo/mat
      explosionParticles.splice(i, 1);
    }
  }
}

function updateTraps(deltaTime) {
  // Update cooldowns
  if (trapPlaceCooldown > 0) trapPlaceCooldown -= deltaTime;
  if (barbedPlaceCooldown > 0) barbedPlaceCooldown -= deltaTime;

  // Update mines
  for (let i = mines.length - 1; i >= 0; i--) {
    const mine = mines[i];

    // Blink the red light
    mine.blinkTimer += deltaTime;
    if (mine.blinkTimer >= 0.5) {
      mine.blinkTimer = 0;
      mine.lightOn = !mine.lightOn;
      mine.light.intensity = mine.lightOn ? 1 : 0;
    }

    // Check if any zombie walks within 0.5 units
    let triggered = false;
    for (const z of zombies) {
      if (z.isDead) continue;
      const dx = z.x - mine.x;
      const dz = z.z - mine.z;
      if (dx * dx + dz * dz < 0.5 * 0.5) {
        triggered = true;
        break;
      }
    }

    if (triggered) {
      // BOOM! Damage all zombies within radius 3
      sound.explosion();
      createExplosionParticles(mine.x, mine.z);

      for (const z of zombies) {
        if (z.isDead) continue;
        const dx = z.x - mine.x;
        const dz = z.z - mine.z;
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist < 3) {
          z.hp -= 10;
          if (z.hp <= 0) {
            killZombie(z);
          }
        }
      }

      // Remove mine
      scene.remove(mine.mesh);
      scene.remove(mine.light);
      mine.mesh.geometry.dispose();
      mine.mesh.material.dispose();
      mines.splice(i, 1);
    }
  }

  // Update barbed wires
  for (let i = barbedWires.length - 1; i >= 0; i--) {
    const bw = barbedWires[i];

    bw.lifeTime -= deltaTime;
    if (bw.lifeTime <= 0) {
      // Barbed wire expired
      scene.remove(bw.mesh);
      bw.mesh.geometry.dispose();
      bw.mesh.material.dispose();
      barbedWires.splice(i, 1);
      continue;
    }

    // Fade out in last 5 seconds
    if (bw.lifeTime < 5) {
      bw.mesh.material.opacity = bw.lifeTime / 5;
      bw.mesh.material.transparent = true;
    }

    bw.damageTimer += deltaTime;

    // Check zombies walking through it
    for (const z of zombies) {
      if (z.isDead) continue;
      const dx = z.x - bw.x;
      const dz = z.z - bw.z;
      // Barbed wire covers 2x2 area
      if (Math.abs(dx) < 1 && Math.abs(dz) < 1) {
        // Slow zombie by 50% (use multiplier, don't mutate base speed)
        z.speedMul = 0.5;

        // Deal 1 damage per second
        if (bw.damageTimer >= 1) {
          z.hp -= 1;
          if (z.hp <= 0) {
            killZombie(z);
          }
        }
      } else if (z.speedMul < 1) {
        // Restore speed when outside
        z.speedMul = 1.0;
      }
    }

    if (bw.damageTimer >= 1) {
      bw.damageTimer = 0;
    }
  }
}

function cleanupTraps() {
  mines.forEach(m => {
    scene.remove(m.mesh);
    scene.remove(m.light);
    m.mesh.geometry.dispose();
    m.mesh.material.dispose();
  });
  mines.length = 0;

  barbedWires.forEach(bw => {
    scene.remove(bw.mesh);
    bw.mesh.geometry.dispose();
    bw.mesh.material.dispose();
  });
  barbedWires.length = 0;
}

// ============================================
// WEATHER SYSTEM (Rain & Thunder)
// ============================================
const weatherSystem = {
  isRaining: false,
  rainTimer: 0,
  rainDuration: 0,
  thunderTimer: 0,
  rainParticles: null,
  rainPositions: null,
  originalFogDensity: 0,
  originalAmbientColor: null,
  originalAmbientIntensity: 0,
  thunderFlashTimer: 0,
  waveChecked: 0,
};

function initRainParticles() {
  if (weatherSystem.rainParticles) return;

  const count = 500;
  const positions = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 60;
    positions[i * 3 + 1] = Math.random() * 30;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 60;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const material = new THREE.PointsMaterial({
    color: 0xaaccff,
    size: 0.15,
    transparent: true,
    opacity: 0.6,
  });

  weatherSystem.rainParticles = new THREE.Points(geometry, material);
  weatherSystem.rainParticles.visible = false;
  weatherSystem.rainPositions = positions;
  scene.add(weatherSystem.rainParticles);
}

function startRain() {
  if (weatherSystem.isRaining) return;
  weatherSystem.isRaining = true;
  weatherSystem.rainDuration = 30 + Math.random() * 30; // 30-60 seconds
  weatherSystem.rainTimer = 0;
  weatherSystem.thunderTimer = 5 + Math.random() * 10;

  initRainParticles();
  weatherSystem.rainParticles.visible = true;

  // Store original fog/light values
  if (scene.fog) {
    weatherSystem.originalFogDensity = scene.fog.density || 0.008;
    scene.fog.density = weatherSystem.originalFogDensity * 1.5;
  }

  // Find ambient light and tint it blue (use stored reference)
  const ambLight = dayNight.ambientLight;
  if (ambLight && !weatherSystem.originalAmbientColor) {
    weatherSystem.originalAmbientColor = ambLight.color.clone();
    weatherSystem.originalAmbientIntensity = ambLight.intensity;
    ambLight.color.setRGB(
      ambLight.color.r * 0.7,
      ambLight.color.g * 0.8,
      ambLight.color.b * 1.2
    );
  }

  showNotification('Начинается дождь...');
}

function stopRain() {
  if (!weatherSystem.isRaining) return;
  weatherSystem.isRaining = false;

  if (weatherSystem.rainParticles) {
    weatherSystem.rainParticles.visible = false;
  }

  // Restore fog
  if (scene.fog && weatherSystem.originalFogDensity) {
    scene.fog.density = weatherSystem.originalFogDensity;
  }

  // Restore ambient light (use stored reference)
  if (weatherSystem.originalAmbientColor) {
    const ambLight = dayNight.ambientLight;
    if (ambLight) {
      ambLight.color.copy(weatherSystem.originalAmbientColor);
      ambLight.intensity = weatherSystem.originalAmbientIntensity;
    }
    weatherSystem.originalAmbientColor = null;
  }

  showNotification('Дождь прекратился');
}

function triggerThunder() {
  sound.thunder();

  // Flash: set ambient light intensity high briefly (use stored reference)
  const ambLight = dayNight.ambientLight;
  if (ambLight) {
    weatherSystem._flashOrigIntensity = ambLight.intensity;
    ambLight.intensity = 3;
    weatherSystem.thunderFlashTimer = 0.1;
  }
}

function updateWeather(deltaTime) {
  // Check for rain start at wave transitions (20% chance)
  if (waveNumber > weatherSystem.waveChecked) {
    weatherSystem.waveChecked = waveNumber;
    if (!weatherSystem.isRaining && Math.random() < 0.2) {
      startRain();
    }
  }

  if (!weatherSystem.isRaining) return;

  weatherSystem.rainTimer += deltaTime;

  // Update rain particle positions
  if (weatherSystem.rainParticles && weatherSystem.rainPositions) {
    const positions = weatherSystem.rainPositions;
    const px = player.getPosition().x;
    const pz = player.getPosition().z;

    for (let i = 0; i < 500; i++) {
      positions[i * 3 + 1] -= 25 * deltaTime; // fall speed

      // Reset particle to top when it reaches ground
      if (positions[i * 3 + 1] < 0) {
        positions[i * 3] = px + (Math.random() - 0.5) * 60;
        positions[i * 3 + 1] = 25 + Math.random() * 5;
        positions[i * 3 + 2] = pz + (Math.random() - 0.5) * 60;
      }
    }
    weatherSystem.rainParticles.geometry.attributes.position.needsUpdate = true;
  }

  // Thunder
  weatherSystem.thunderTimer -= deltaTime;
  if (weatherSystem.thunderTimer <= 0) {
    triggerThunder();
    weatherSystem.thunderTimer = 5 + Math.random() * 10; // every 5-15 seconds
  }

  // Thunder flash fade
  if (weatherSystem.thunderFlashTimer > 0) {
    weatherSystem.thunderFlashTimer -= deltaTime;
    if (weatherSystem.thunderFlashTimer <= 0) {
      // Restore ambient intensity (use stored reference)
      const ambLight = dayNight.ambientLight;
      if (ambLight && weatherSystem._flashOrigIntensity !== undefined) {
        ambLight.intensity = weatherSystem._flashOrigIntensity;
      }
    }
  }

  // Check if rain should stop
  if (weatherSystem.rainTimer >= weatherSystem.rainDuration) {
    stopRain();
  }
}

// ============================================
// ГОЛОД И ЖАЖДА
// ============================================
function updateHungerThirst(deltaTime) {
  if (playerState.isDead) return;

  playerState.hunger -= HUNGER_DRAIN_RATE * deltaTime;
  playerState.thirst -= THIRST_DRAIN_RATE * deltaTime;

  // Sprinting drains faster
  if (playerState.isSprinting) {
    playerState.hunger -= HUNGER_DRAIN_RATE * 0.5 * deltaTime;
    playerState.thirst -= THIRST_DRAIN_RATE * 0.5 * deltaTime;
  }

  playerState.hunger = Math.max(0, playerState.hunger);
  playerState.thirst = Math.max(0, playerState.thirst);

  // Starving/dehydrated = damage
  if (playerState.hunger <= 0) {
    playerState.health -= HUNGER_DAMAGE_RATE * deltaTime;
    if (playerState.health <= 0 && !playerState.isDead) {
      playerState.health = 0;
      playerState.isDead = true;
      playerState.spectating = true;
      sound.playerScream();
      showNotification('Умер от голода...');
      showDeathOverlay();
    }
  }
  if (playerState.thirst <= 0) {
    playerState.health -= THIRST_DAMAGE_RATE * deltaTime;
    if (playerState.health <= 0 && !playerState.isDead) {
      playerState.health = 0;
      playerState.isDead = true;
      playerState.spectating = true;
      sound.playerScream();
      showNotification('Умер от жажды...');
      showDeathOverlay();
    }
  }
}

// ============================================
// СТЕЛС / ШУМ
// ============================================
function updateNoise(deltaTime) {
  // Decay noise
  playerState.noiseLevel = Math.max(0, playerState.noiseLevel - NOISE_DECAY_RATE * deltaTime);

  // Movement noise
  if (playerState.isCrouching) {
    playerState.noiseLevel = Math.max(playerState.noiseLevel, NOISE_CROUCH);
  } else if (playerState.isSprinting) {
    playerState.noiseLevel = Math.min(100, playerState.noiseLevel + NOISE_SPRINT * deltaTime);
  }

  // Update noise indicator
  const noiseFill = document.getElementById('noise-fill');
  const noiseIndicator = document.getElementById('noise-indicator');
  if (noiseFill && noiseIndicator) {
    if (mouse.isLocked) {
      noiseIndicator.classList.add('active');
      noiseFill.style.height = `${playerState.noiseLevel}%`;
      noiseFill.style.background = playerState.noiseLevel > NOISE_THRESHOLD ? '#ff4444' : (playerState.noiseLevel > 30 ? '#ffaa00' : '#44ff44');
    } else {
      noiseIndicator.classList.remove('active');
    }
  }

  // High noise attracts zombies from further away (handled in zombie AI by speeding approach)
  if (playerState.noiseLevel > NOISE_THRESHOLD) {
    for (const z of zombies) {
      if (z.isDead || z.isGrabbing) continue;
      const dx = z.x - player.getPosition().x;
      const dz = z.z - player.getPosition().z;
      const dist = Math.sqrt(dx * dx + dz * dz);
      if (dist < 40 + playerState.noiseLevel * 0.5) {
        // Zombie moves faster toward noise source (use multiplier)
        z.speedMul = Math.max(z.speedMul || 1.0, 1.3);
      }
    }
  }
}

// ============================================
// ФОНАРИК
// ============================================
let flashlight = null;
let flashlightTarget = null;
let flashlightCooldown = 0;

function toggleFlashlight() {
  if (flashlightCooldown > 0) return;
  flashlightCooldown = 0.3;
  playerState.flashlightOn = !playerState.flashlightOn;

  if (playerState.flashlightOn && !flashlight) {
    flashlight = new THREE.SpotLight(0xffffee, 5, 30, Math.PI / 6, 0.4);
    flashlightTarget = new THREE.Object3D();
    scene.add(flashlightTarget);
    flashlight.target = flashlightTarget;
    scene.add(flashlight);
  }

  if (flashlight) {
    flashlight.visible = playerState.flashlightOn;
  }
  showNotification(playerState.flashlightOn ? 'Фонарик ВКЛ' : 'Фонарик ВЫКЛ');
}

function updateFlashlight() {
  if (!flashlight || !playerState.flashlightOn) return;
  const pos = player.getPosition();
  const dir = thirdPersonCamera.getForwardDirection();
  flashlight.position.set(pos.x, pos.y + 1.5, pos.z);
  flashlightTarget.position.set(pos.x + dir.x * 10, 1, pos.z + dir.z * 10);
}

// ============================================
// ГРАНАТЫ
// ============================================
const grenadeObjects = [];
let grenadeCooldown = 0;

function throwGrenade() {
  if (playerState.grenades <= 0) {
    showNotification('Нет гранат! Купи в магазине (B)');
    return;
  }
  if (grenadeCooldown > 0) return;
  grenadeCooldown = 1.0;
  playerState.grenades--;

  const pos = player.getPosition().clone();
  const dir = thirdPersonCamera.getForwardDirection();

  const mesh = new THREE.Mesh(sharedGeos.grenadeSphere, sharedMats.grenade);
  mesh.position.set(pos.x, 1.5, pos.z);
  scene.add(mesh);

  sound.grenadeBounce();

  grenadeObjects.push({
    mesh,
    vx: dir.x * GRENADE_THROW_SPEED,
    vy: 5,
    vz: dir.z * GRENADE_THROW_SPEED,
    fuse: GRENADE_FUSE_TIME,
  });
  showNotification('Граната брошена!');
}

function updateGrenades(deltaTime) {
  if (grenadeCooldown > 0) grenadeCooldown -= deltaTime;

  for (let i = grenadeObjects.length - 1; i >= 0; i--) {
    const g = grenadeObjects[i];
    g.fuse -= deltaTime;
    g.vy -= 15 * deltaTime; // gravity
    g.mesh.position.x += g.vx * deltaTime;
    g.mesh.position.y += g.vy * deltaTime;
    g.mesh.position.z += g.vz * deltaTime;

    // Bounce off ground
    if (g.mesh.position.y < 0.15) {
      g.mesh.position.y = 0.15;
      g.vy = Math.abs(g.vy) * 0.3;
      g.vx *= 0.5;
      g.vz *= 0.5;
    }

    g.mesh.rotation.x += deltaTime * 5;
    g.mesh.rotation.z += deltaTime * 3;

    if (g.fuse <= 0) {
      // EXPLODE!
      const gx = g.mesh.position.x;
      const gz = g.mesh.position.z;
      sound.explosion();
      createExplosionParticles(gx, gz);
      weaponEffects.shakeCamera(3);

      // Damage zombies in radius
      for (const z of zombies) {
        if (z.isDead) continue;
        const dx = z.x - gx;
        const dz = z.z - gz;
        const dist = Math.sqrt(dx * dx + dz * dz);
        if (dist < GRENADE_RADIUS) {
          const dmg = GRENADE_DAMAGE * (1 - dist / GRENADE_RADIUS);
          z.hp -= dmg;
          playerState.stats.damageDealt += dmg;
          if (z.hp <= 0) killZombie(z);
        }
      }

      // Self damage if too close
      const px = player.getPosition().x;
      const pz = player.getPosition().z;
      const pdist = Math.sqrt((px - gx) ** 2 + (pz - gz) ** 2);
      if (pdist < GRENADE_RADIUS) {
        const selfDmg = Math.floor(GRENADE_DAMAGE * 0.5 * (1 - pdist / GRENADE_RADIUS));
        applyDamageToPlayer(selfDmg, 'Осколками задело!');
      }

      scene.remove(g.mesh);
      g.mesh.geometry.dispose();
      g.mesh.material.dispose();
      grenadeObjects.splice(i, 1);
    }
  }
}

// ============================================
// БАРРИКАДЫ
// ============================================
const barricadeObjects = [];
let barricadeCooldown = 0;

function placeBarricade() {
  if (playerState.barricades <= 0) {
    showNotification('Нет баррикад! Купи в магазине (B)');
    return;
  }
  if (barricadeCooldown > 0) return;
  barricadeCooldown = 1.0;
  playerState.barricades--;
  playerState.stats.barricadesBuilt++;

  const pos = player.getPosition();
  const dir = thirdPersonCamera.getForwardDirection();
  const bx = pos.x + dir.x * 2;
  const bz = pos.z + dir.z * 2;

  // Check if placement position is inside a building
  if (checkBuildingCollision(bx, bz, 1.0)) {
    showNotification('Нельзя поставить здесь!');
    playerState.barricades++; // refund
    return;
  }

  const geo = new THREE.BoxGeometry(2, 1.5, 0.4);
  const mat = new THREE.MeshStandardMaterial({ color: 0x886644, roughness: 0.9 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(bx, 0.75, bz);
  mesh.rotation.y = Math.atan2(dir.x, dir.z);
  mesh.castShadow = true;
  scene.add(mesh);

  sound.build();
  showNotification('Баррикада установлена!');

  const barricade = { mesh, x: bx, z: bz, hp: BARRICADE_HP, halfW: 1.0, halfD: 0.5 };
  barricadeObjects.push(barricade);
  // Add to colliders so zombies bump into it
  colliders.push({ x: bx, z: bz, halfW: 1.0, halfD: 0.5, isBarricade: true, ref: barricade });
}

function updateBarricades(deltaTime) {
  if (barricadeCooldown > 0) barricadeCooldown -= deltaTime;

  for (let i = barricadeObjects.length - 1; i >= 0; i--) {
    const b = barricadeObjects[i];

    // Check zombie attacks on barricade
    for (const z of zombies) {
      if (z.isDead) continue;
      const dx = z.x - b.x;
      const dz = z.z - b.z;
      if (Math.abs(dx) < 1.5 && Math.abs(dz) < 1.0) {
        b.hp -= 5 * deltaTime;
      }
    }

    if (b.hp <= 0) {
      scene.remove(b.mesh);
      b.mesh.geometry.dispose();
      b.mesh.material.dispose();
      barricadeObjects.splice(i, 1);
      // Remove from colliders
      const ci = colliders.findIndex(c => c.isBarricade && c.ref === b);
      if (ci !== -1) colliders.splice(ci, 1);
    } else {
      // Visual damage
      const hpRatio = b.hp / BARRICADE_HP;
      b.mesh.material.color.setRGB(0.53 * hpRatio + 0.3, 0.4 * hpRatio + 0.15, 0.27 * hpRatio + 0.05);
    }
  }
}

// ============================================
// ЗАДАНИЯ / КВЕСТЫ
// ============================================
const quests = [
  { id: 'q_kill_10', text: 'Убей 10 зомби', check: () => playerState.stats.totalKills >= 10, reward: 50 },
  { id: 'q_wave_3', text: 'Доживи до волны 3', check: () => waveNumber >= 3, reward: 75 },
  { id: 'q_buy_weapon', text: 'Купи оружие в магазине', check: () => playerState.hasWeapon.rifle || playerState.hasWeapon.shotgun, reward: 30 },
  { id: 'q_kill_boss', text: 'Убей босса', check: () => playerState.stats.bossKills >= 1, reward: 200 },
  { id: 'q_level_5', text: 'Достигни уровня 5', check: () => playerState.level >= 5, reward: 100 },
  { id: 'q_place_mine', text: 'Установи мину', check: () => playerState.stats.minesPlaced >= 1, reward: 40 },
  { id: 'q_kill_50', text: 'Убей 50 зомби', check: () => playerState.stats.totalKills >= 50, reward: 150 },
  { id: 'q_evac', text: 'Доберись до вертолёта', check: () => isInEvacZone, reward: 100 },
  { id: 'q_build', text: 'Построй баррикаду', check: () => playerState.stats.barricadesBuilt >= 1, reward: 50 },
  { id: 'q_wave_10', text: 'Доживи до волны 10', check: () => waveNumber >= 10, reward: 300 },
];
const completedQuests = new Set();

function updateQuests() {
  for (const q of quests) {
    if (completedQuests.has(q.id)) continue;
    if (q.check()) {
      completedQuests.add(q.id);
      playerState.money += q.reward;
      playerState.stats.moneyEarned += q.reward;
      showNotification(`Задание выполнено! +$${q.reward}`);
      sound.ammoPickup();
      updateHUD();
    }
  }
}

function renderQuestPanel() {
  const list = document.getElementById('quest-list');
  if (!list) return;
  list.innerHTML = '';
  for (const q of quests) {
    const div = document.createElement('div');
    div.className = 'quest-item' + (completedQuests.has(q.id) ? ' completed' : '');
    div.textContent = `${q.text} — $${q.reward}`;
    list.appendChild(div);
  }
}

// ============================================
// ИНВЕНТАРЬ
// ============================================
function renderInventory() {
  const grid = document.getElementById('inv-grid');
  if (!grid) return;
  grid.innerHTML = '';

  // Show weapons
  const items = [];
  for (const [key, has] of Object.entries(playerState.hasWeapon)) {
    if (has) items.push({ name: WEAPONS[key].name, type: 'weapon' });
  }
  // Show armor
  for (const [slot, armor] of Object.entries(playerState.armor)) {
    if (armor) items.push({ name: armor.name, type: 'armor' });
  }
  // Show consumables
  if (playerState.grenades > 0) items.push({ name: `Гранаты x${playerState.grenades}`, type: 'item' });
  if (playerState.mines > 0) items.push({ name: `Мины x${playerState.mines}`, type: 'item' });
  if (playerState.barbed > 0) items.push({ name: `Колючка x${playerState.barbed}`, type: 'item' });
  if (playerState.barricades > 0) items.push({ name: `Баррикады x${playerState.barricades}`, type: 'item' });
  // Weapon mods
  for (const [wep, mods] of Object.entries(playerState.weaponMods)) {
    for (const mod of mods) {
      items.push({ name: `${WEAPONS[wep].name}: ${mod}`, type: 'mod' });
    }
  }

  // Fill 16 slots
  for (let i = 0; i < 16; i++) {
    const slot = document.createElement('div');
    slot.className = 'inv-slot' + (i < items.length ? ' filled' : '');
    slot.textContent = i < items.length ? items[i].name : '';
    grid.appendChild(slot);
  }
}

// ============================================
// ТАБЛИЦА РЕКОРДОВ
// ============================================
function saveScore() {
  const scores = JSON.parse(localStorage.getItem('servival_scores') || '[]');
  scores.push({
    kills: playerState.stats.totalKills,
    wave: waveNumber,
    level: playerState.level,
    time: Math.floor(playerState.stats.timePlayed),
    date: new Date().toLocaleDateString(),
  });
  scores.sort((a, b) => b.wave - a.wave || b.kills - a.kills);
  localStorage.setItem('servival_scores', JSON.stringify(scores.slice(0, 10)));
}

function renderLeaderboard() {
  const list = document.getElementById('leaderboard-list');
  if (!list) return;
  const scores = JSON.parse(localStorage.getItem('servival_scores') || '[]');
  list.innerHTML = '';
  if (scores.length === 0) {
    list.innerHTML = '<p style="text-align:center;color:#888;">Пока нет рекордов</p>';
    return;
  }
  scores.forEach((s, i) => {
    const row = document.createElement('div');
    row.className = 'lb-row';
    const left = document.createElement('span');
    left.textContent = `#${i + 1} Волна ${s.wave} | ${s.kills} убито | LVL ${s.level}`;
    const right = document.createElement('span');
    right.textContent = s.date;
    row.appendChild(left);
    row.appendChild(right);
    list.appendChild(row);
  });
}

// ============================================
// НАСТРОЙКИ ГРАФИКИ
// ============================================
function applySettings() {
  const volume = document.getElementById('setting-volume');
  const sensitivity = document.getElementById('setting-sensitivity');
  const shadows = document.getElementById('setting-shadows');
  const drawDist = document.getElementById('setting-drawdist');

  if (volume) {
    sound.masterVolume = parseInt(volume.value) / 100;
  }
  if (sensitivity) {
    thirdPersonCamera.sensitivity = parseInt(sensitivity.value) / 100;
  }
  if (shadows) {
    const val = shadows.value;
    if (val === 'off') {
      renderer.shadowMap.enabled = false;
    } else {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = val === 'high' ? THREE.PCFSoftShadowMap : THREE.BasicShadowMap;
    }
  }
  if (drawDist) {
    const dist = parseInt(drawDist.value);
    if (scene.fog) {
      scene.fog.density = 0.005 + (100 - dist) * 0.0003;
    }
  }

  // Persist to localStorage
  const settings = {
    volume: volume?.value,
    sensitivity: sensitivity?.value,
    shadows: shadows?.value,
    drawDist: drawDist?.value,
  };
  localStorage.setItem('servival_settings', JSON.stringify(settings));
}

function loadSettings() {
  const saved = localStorage.getItem('servival_settings');
  if (!saved) return;
  try {
    const s = JSON.parse(saved);
    const ids = { volume: 'setting-volume', sensitivity: 'setting-sensitivity', shadows: 'setting-shadows', drawDist: 'setting-drawdist' };
    for (const [key, id] of Object.entries(ids)) {
      const el = document.getElementById(id);
      if (el && s[key] !== undefined) el.value = s[key];
    }
    applySettings();
  } catch (e) { /* ignore corrupt data */ }
}

// ============================================
// СЕКРЕТНЫЕ КОМНАТЫ (подбор лута)
// ============================================
function updateSecretRooms() {
  const rooms = mapRenderer.getSecretRooms();
  const px = player.getPosition().x;
  const pz = player.getPosition().z;

  for (const room of rooms) {
    if (room.looted) continue;
    if (Math.abs(px - room.x) < room.halfW && Math.abs(pz - room.z) < room.halfD) {
      room.looted = true;
      sound.ammoPickup();
      switch (room.loot) {
        case 'sniper':
          playerState.hasWeapon.sniper = true;
          playerState.weaponAmmo.sniper = 5;
          showNotification('Найдена Sniper!');
          break;
        case 'crossbow':
          playerState.hasWeapon.crossbow = true;
          playerState.weaponAmmo.crossbow = 10;
          showNotification('Найден Crossbow!');
          break;
        case 'health_cache':
          playerState.health = Math.min(playerState.bonuses.maxHp, playerState.health + 50);
          showNotification('Тайник с аптечками! +50 HP');
          break;
        case 'ammo_cache':
          for (const key of ['rifle', 'shotgun', 'sniper', 'crossbow']) {
            if (playerState.hasWeapon[key]) playerState.weaponAmmo[key] = WEAPONS[key].ammo;
          }
          showNotification('Тайник с патронами!');
          break;
        case 'grenade_cache':
          playerState.grenades += 5;
          showNotification('Тайник с гранатами! +5');
          break;
      }
      updateHUD();
    }
  }
}

// ============================================
// БЕЗОПАСНЫЕ ЗОНЫ
// ============================================
function updateSafeZones(deltaTime) {
  const zones = mapRenderer.getSafeZones();
  const px = player.getPosition().x;
  const pz = player.getPosition().z;
  let inSafeZone = false;

  for (const zone of zones) {
    // Always push zombies out of safe zones, regardless of player position
    for (const z of zombies) {
      if (z.isDead) continue;
      const zdx = z.x - zone.x;
      const zdz = z.z - zone.z;
      const zdist = Math.sqrt(zdx * zdx + zdz * zdz);
      if (zdist < zone.radius) {
        const pushDir = zdist > 0.1 ? { x: zdx / zdist, z: zdz / zdist } : { x: 1, z: 0 };
        z.x = zone.x + pushDir.x * (zone.radius + 0.5);
        z.z = zone.z + pushDir.z * (zone.radius + 0.5);
        z.model.setPosition(z.x, 0, z.z);
      }
    }

    // Check if player is in this safe zone for healing
    const dx = px - zone.x;
    const dz = pz - zone.z;
    if (dx * dx + dz * dz < zone.radius * zone.radius) {
      inSafeZone = true;
      // Regen health slowly
      if (playerState.health < playerState.bonuses.maxHp) {
        playerState.health = Math.min(playerState.bonuses.maxHp, playerState.health + 3 * deltaTime);
      }
    }
  }
  return inSafeZone;
}

// ============================================
// КОЛБА (FLASK) — подбор из заброшенного дома
// ============================================
function updateFlaskPickup() {
  if (playerState.hasFlask || playerState.isDead) return;
  const biome = mapRenderer.getInfectedBiome();
  if (!biome) return;

  const px = player.getPosition().x;
  const pz = player.getPosition().z;
  const dx = px - biome.flaskX;
  const dz = pz - biome.flaskZ;
  if (dx * dx + dz * dz < 2 * 2) {
    playerState.hasFlask = true;
    mapRenderer.hideFlask();
    sound.ammoPickup();
    showWaveBanner('КОЛБА ПОЛУЧЕНА!');
    showNotification('Теперь иди к эвакуации!');
    addKillFeedEntry('Колба подобрана — беги к вертолёту!');
    updateHUD();
  }
}

// ============================================
// ЗАРАЖЁННЫЙ БИОМ — доп. спавн зомби
// ============================================
let biomeSpawnTimer = 0;

function updateBiomeSpawning(deltaTime) {
  const biome = mapRenderer.getInfectedBiome();
  if (!biome) return;

  const px = player.getPosition().x;
  const pz = player.getPosition().z;
  const dx = px - biome.x;
  const dz = pz - biome.z;
  const distToBiome = Math.sqrt(dx * dx + dz * dz);

  // Only spawn when player is near/in the biome
  if (distToBiome > biome.radius + 20) return;

  biomeSpawnTimer -= deltaTime;
  if (biomeSpawnTimer <= 0) {
    biomeSpawnTimer = 1.5; // fast spawn rate in biome

    // Spawn mostly runners and regular zombies
    const angle = Math.random() * Math.PI * 2;
    const dist = 15 + Math.random() * 25;
    const sx = biome.x + Math.cos(angle) * dist;
    const sz = biome.z + Math.sin(angle) * dist;

    // 40% runners, 20% dogs, 15% crawlers, 25% regular
    const roll = Math.random();
    let type;
    if (roll < 0.4) type = 'runner';
    else if (roll < 0.6) type = 'dog';
    else if (roll < 0.75) type = 'crawler';
    else type = 'regular';

    if (zombies.length < MAX_ZOMBIES) {
      spawnZombieAt(sx, sz, type);
    }
  }
}

// ============================================
// КИСЛОТНЫЕ ЛУЖИ (урон игроку)
// ============================================
function updateAcidPools(deltaTime) {
  const px = player.getPosition().x;
  const pz = player.getPosition().z;

  for (const pool of weaponEffects.acidPools) {
    const dx = px - pool.x;
    const dz = pz - pool.z;
    if (dx * dx + dz * dz < pool.radius * pool.radius) {
      applyDamageToPlayer(pool.damage * deltaTime, '');
    }
  }
}

// ============================================
// ПРОВЕРКА СТОЛКНОВЕНИЙ
// ============================================
function checkBuildingCollision(x, z, radius) {
  for (const b of colliders) {
    const closestX = Math.max(b.x - b.halfW, Math.min(x, b.x + b.halfW));
    const closestZ = Math.max(b.z - b.halfD, Math.min(z, b.z + b.halfD));
    const dx = x - closestX;
    const dz = z - closestZ;
    if (dx * dx + dz * dz < radius * radius) {
      return true;
    }
  }
  return false;
}

// ============================================
// WEAPON BAR (bottom center, CS2-style)
// ============================================
const weaponBarEl = document.getElementById('weapon-bar');
const WEAPON_SLOTS = [
  { key: '1', type: 'pistol', icon: '🔫' },
  { key: '2', type: 'rifle', icon: '🔫' },
  { key: '3', type: 'shotgun', icon: '💥' },
  { key: '4', type: 'bat', icon: '🏏' },
  { key: '5', type: 'sniper', icon: '🎯' },
  { key: '6', type: 'crossbow', icon: '🏹' },
  { key: '7', type: 'chainsaw', icon: '⛓' },
];

function buildWeaponBar() {
  if (!weaponBarEl) return;
  weaponBarEl.innerHTML = '';
  for (const slot of WEAPON_SLOTS) {
    const div = document.createElement('div');
    div.className = 'weapon-slot' + (playerState.currentWeapon === slot.type ? ' active' : '') + (!playerState.hasWeapon[slot.type] ? ' locked' : '');
    div.innerHTML = `<span class="wslot-key">${slot.key}</span><span class="wslot-name">${WEAPONS[slot.type].name}</span>`;
    if (playerState.hasWeapon[slot.type] && WEAPONS[slot.type].ammo !== Infinity) {
      const ammo = playerState.weaponAmmo[slot.type] || 0;
      const span = document.createElement('span');
      span.className = 'wslot-ammo';
      span.textContent = ammo;
      div.appendChild(span);
    }
    weaponBarEl.appendChild(div);
  }
}

function updateWeaponBar() {
  if (!weaponBarEl || !mouse.isLocked) {
    if (weaponBarEl) weaponBarEl.classList.remove('active');
    return;
  }
  weaponBarEl.classList.add('active');
  const slots = weaponBarEl.children;
  for (let i = 0; i < slots.length && i < WEAPON_SLOTS.length; i++) {
    const s = WEAPON_SLOTS[i];
    const el = slots[i];
    el.className = 'weapon-slot' + (playerState.currentWeapon === s.type ? ' active' : '') + (!playerState.hasWeapon[s.type] ? ' locked' : '');
    // Update ammo text
    const ammoSpan = el.querySelector('.wslot-ammo');
    if (ammoSpan && WEAPONS[s.type].ammo !== Infinity) {
      ammoSpan.textContent = playerState.weaponAmmo[s.type] || 0;
    }
  }
}

buildWeaponBar();

// ============================================
// DAMAGE VIGNETTE
// ============================================
const damageVignette = document.getElementById('damage-vignette');
let vignetteTimer = 0;

function flashDamageVignette() {
  if (damageVignette) {
    damageVignette.style.opacity = '0.8';
    vignetteTimer = 0.3;
  }
}

function updateDamageVignette(dt) {
  if (vignetteTimer > 0) {
    vignetteTimer -= dt;
    if (vignetteTimer <= 0 && damageVignette) {
      damageVignette.style.opacity = '0';
    }
  }
}

// ============================================
// SPRINT EFFECT (speed lines)
// ============================================
const sprintEffect = document.getElementById('sprint-effect');

function updateSprintEffect() {
  if (!sprintEffect) return;
  sprintEffect.style.opacity = playerState.isSprinting ? '1' : '0';
}

// ============================================
// HUNGER VIGNETTE
// ============================================
const hungerVignette = document.getElementById('hunger-vignette');

function updateHungerVignette() {
  if (!hungerVignette) return;
  const lowHunger = playerState.hunger < 20;
  const lowThirst = playerState.thirst < 20;
  hungerVignette.style.opacity = (lowHunger || lowThirst) ? '0.7' : '0';
}

// ============================================
// HP BAR PULSING
// ============================================
function updateHpPulse() {
  const hb = hudElements.healthBar;
  if (!hb) return;
  const hpPercent = (playerState.health / playerState.bonuses.maxHp) * 100;
  if (hpPercent < 25) {
    hb.classList.add('critical');
  } else {
    hb.classList.remove('critical');
  }
}

// ============================================
// KILL FEED
// ============================================
const killFeedEl = document.getElementById('kill-feed');
const killFeedEntries = [];

function addKillFeedEntry(text) {
  if (!killFeedEl) return;
  killFeedEl.classList.add('active');
  const entry = document.createElement('div');
  entry.className = 'kill-entry';
  entry.textContent = text;
  killFeedEl.appendChild(entry);
  killFeedEntries.push({ el: entry, timer: 4 });
  // Max 5 entries
  while (killFeedEntries.length > 5) {
    const old = killFeedEntries.shift();
    old.el.remove();
  }
}

function updateKillFeed(dt) {
  for (let i = killFeedEntries.length - 1; i >= 0; i--) {
    killFeedEntries[i].timer -= dt;
    if (killFeedEntries[i].timer <= 0) {
      killFeedEntries[i].el.remove();
      killFeedEntries.splice(i, 1);
    }
  }
  if (killFeedEntries.length === 0 && killFeedEl) killFeedEl.classList.remove('active');
}

// ============================================
// COMPASS BAR
// ============================================
const compassBarEl = document.getElementById('compass-bar');
const compassInner = document.getElementById('compass-inner');
const COMPASS_CARDINALS = [
  { angle: 0, label: 'С' }, { angle: Math.PI / 2, label: 'В' },
  { angle: Math.PI, label: 'Ю' }, { angle: Math.PI * 1.5, label: 'З' },
];

// Pre-create cardinal + evac elements (never rebuild DOM per frame)
const _compassMarks = COMPASS_CARDINALS.map(c => {
  const el = document.createElement('span');
  el.className = 'compass-mark cardinal';
  el.textContent = c.label;
  if (compassInner) compassInner.appendChild(el);
  return { el, angle: c.angle };
});
const _evacMark = document.createElement('span');
_evacMark.className = 'compass-mark';
_evacMark.style.color = '#4caf50';
_evacMark.textContent = '🚁';
if (compassInner) compassInner.appendChild(_evacMark);

function updateCompassBar() {
  if (!compassBarEl || !mouse.isLocked) {
    if (compassBarEl) compassBarEl.classList.remove('active');
    return;
  }
  compassBarEl.classList.add('active');
  const yaw = thirdPersonCamera.yaw;
  const barWidth = 400;

  for (const m of _compassMarks) {
    let diff = m.angle - (-yaw % (Math.PI * 2));
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const screenX = barWidth / 2 + (diff / Math.PI) * barWidth * 0.5;
    if (screenX > -20 && screenX < barWidth + 20) {
      m.el.style.left = `${screenX}px`;
      m.el.style.display = '';
    } else {
      m.el.style.display = 'none';
    }
  }

  // Evac marker
  const px = player.getPosition().x;
  const pz = player.getPosition().z;
  const evacAngle = Math.atan2(EVAC_POINT.x - px, EVAC_POINT.z - pz);
  let evacDiff = evacAngle - (-yaw % (Math.PI * 2));
  while (evacDiff > Math.PI) evacDiff -= Math.PI * 2;
  while (evacDiff < -Math.PI) evacDiff += Math.PI * 2;
  const evacX = barWidth / 2 + (evacDiff / Math.PI) * barWidth * 0.5;
  if (evacX > -20 && evacX < barWidth + 20) {
    _evacMark.style.left = `${evacX}px`;
    _evacMark.style.display = '';
  } else {
    _evacMark.style.display = 'none';
  }
}

// ============================================
// FLOATING DAMAGE NUMBERS
// ============================================
const _liveDmgNumbers = [];
const MAX_DMG_NUMBERS = 10;

function showDamageNumber(x, y, z, damage, isCrit) {
  const pos = new THREE.Vector3(x, y + 2, z);
  pos.project(thirdPersonCamera.camera);
  const screenX = (pos.x * 0.5 + 0.5) * window.innerWidth;
  const screenY = (-pos.y * 0.5 + 0.5) * window.innerHeight;

  if (pos.z > 1) return; // behind camera

  // Cap concurrent damage numbers
  if (_liveDmgNumbers.length >= MAX_DMG_NUMBERS) {
    const oldest = _liveDmgNumbers.shift();
    oldest.remove();
  }

  const el = document.createElement('div');
  el.className = 'damage-number' + (isCrit ? ' crit' : '');
  el.textContent = `-${Math.round(damage)}`;
  el.style.left = `${screenX}px`;
  el.style.top = `${screenY}px`;
  document.body.appendChild(el);
  _liveDmgNumbers.push(el);
  setTimeout(() => {
    el.remove();
    const idx = _liveDmgNumbers.indexOf(el);
    if (idx !== -1) _liveDmgNumbers.splice(idx, 1);
  }, 800);
}

// ============================================
// WAVE BANNER
// ============================================
const waveBannerEl = document.getElementById('wave-banner');
let waveBannerTimer = 0;

function showWaveBanner(text) {
  if (!waveBannerEl) return;
  waveBannerEl.textContent = text;
  waveBannerEl.style.display = 'block';
  waveBannerEl.style.animation = 'none';
  // Force reflow for animation restart
  void waveBannerEl.offsetHeight;
  waveBannerEl.style.animation = 'waveBannerIn 0.5s ease-out';
  waveBannerTimer = 3;
}

function updateWaveBanner(dt) {
  if (waveBannerTimer > 0) {
    waveBannerTimer -= dt;
    if (waveBannerTimer <= 0 && waveBannerEl) {
      waveBannerEl.style.display = 'none';
    }
  }
}

// ============================================
// MINI HP BARS OVER ZOMBIES
// ============================================
const zombieHpBars = [];
const _hpBarGeo = new THREE.PlaneGeometry(1, 0.08);
const _hpBarBgMat = new THREE.MeshBasicMaterial({ color: 0x333333, side: THREE.DoubleSide, depthTest: false });
const _hpBarFillMat = new THREE.MeshBasicMaterial({ color: 0xff3333, side: THREE.DoubleSide, depthTest: false });

function createZombieHpBar(zombie) {
  if (zombie.zombieType === 'boss') return; // bosses already have bars
  const bg = new THREE.Mesh(_hpBarGeo, _hpBarBgMat);
  const fill = new THREE.Mesh(_hpBarGeo, _hpBarFillMat);
  fill.position.z = 0.001;
  bg.add(fill);
  bg.renderOrder = 999;
  fill.renderOrder = 999;
  const yOff = zombie.zombieType === 'dog' ? 1.0 : (zombie.zombieType === 'tank' ? 4.5 : 2.3);
  bg.position.set(0, yOff, 0);
  zombie.model.group.add(bg);
  zombie._hpBarBg = bg;
  zombie._hpBarFill = fill;
}

function updateZombieHpBars() {
  for (const z of zombies) {
    if (z.isDead) continue;
    // Only show HP bar when damaged
    if (z.hp < z.maxHp && !z._hpBarBg) {
      createZombieHpBar(z);
    }
    if (z._hpBarBg) {
      const ratio = Math.max(0, z.hp / z.maxHp);
      z._hpBarFill.scale.x = ratio;
      z._hpBarFill.position.x = -(0.5 * (1 - ratio));
      // Face camera
      z._hpBarBg.lookAt(thirdPersonCamera.camera.position);
    }
  }
}

// ============================================
// MENU AMBIENT SOUND
// ============================================
let menuAmbiencePlaying = false;

function startMenuAmbience() {
  if (menuAmbiencePlaying || !sound.ctx) return;
  menuAmbiencePlaying = true;
  // Low drone for menu
  const osc = sound.ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = 55;
  const gain = sound.ctx.createGain();
  gain.gain.value = 0.06;
  const filt = sound.ctx.createBiquadFilter();
  filt.type = 'lowpass';
  filt.frequency.value = 200;
  osc.connect(filt);
  filt.connect(gain);
  gain.connect(sound.masterGain || sound.ctx.destination);
  osc.start();
  sound._menuOsc = osc;
  sound._menuGain = gain;
}

function stopMenuAmbience() {
  if (!menuAmbiencePlaying) return;
  menuAmbiencePlaying = false;
  if (sound._menuOsc) {
    try { sound._menuOsc.stop(); } catch(e) {}
    sound._menuOsc = null;
  }
  if (sound._menuGain) {
    try { sound._menuGain.disconnect(); } catch(e) {}
    sound._menuGain = null;
  }
}

// ============================================
// DUST PARTICLES (footstep dust)
// ============================================
const dustParticles = [];
const _dustGeo = new THREE.SphereGeometry(0.05, 4, 4);
const _dustMat = new THREE.MeshBasicMaterial({ color: 0x998866, transparent: true, opacity: 0.4 });
let dustSpawnTimer = 0;

function spawnDust(x, z) {
  if (dustParticles.length > 20) return;
  const p = new THREE.Mesh(_dustGeo, _dustMat);
  p.position.set(x + (Math.random() - 0.5) * 0.3, 0.1, z + (Math.random() - 0.5) * 0.3);
  scene.add(p);
  dustParticles.push({ mesh: p, life: 0.5, vy: 0.5 + Math.random() * 0.3 });
}

function updateDust(dt) {
  for (let i = dustParticles.length - 1; i >= 0; i--) {
    const d = dustParticles[i];
    d.life -= dt;
    d.mesh.position.y += d.vy * dt;
    d.mesh.material.opacity = Math.max(0, d.life * 0.8);
    d.mesh.scale.setScalar(1 + (0.5 - d.life) * 2);
    if (d.life <= 0) {
      scene.remove(d.mesh);
      dustParticles.splice(i, 1);
    }
  }
}

// ============================================
// SHELL CASINGS (bullet shells)
// ============================================
const shellCasings = [];
const _shellGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.06, 4);
const _shellMat = new THREE.MeshStandardMaterial({ color: 0xddaa44, metalness: 0.8 });

function spawnShell(x, y, z) {
  if (shellCasings.length > 15) {
    const old = shellCasings.shift();
    scene.remove(old.mesh);
  }
  const shell = new THREE.Mesh(_shellGeo, _shellMat);
  shell.position.set(x, y, z);
  scene.add(shell);
  shellCasings.push({
    mesh: shell,
    vx: (Math.random() - 0.5) * 2,
    vy: 2 + Math.random() * 2,
    vz: (Math.random() - 0.5) * 2,
    life: 2,
  });
}

function updateShells(dt) {
  for (let i = shellCasings.length - 1; i >= 0; i--) {
    const s = shellCasings[i];
    s.life -= dt;
    s.vy -= 15 * dt;
    s.mesh.position.x += s.vx * dt;
    s.mesh.position.y += s.vy * dt;
    s.mesh.position.z += s.vz * dt;
    s.mesh.rotation.x += dt * 10;
    if (s.mesh.position.y < 0.03) {
      s.mesh.position.y = 0.03;
      s.vy = 0; s.vx *= 0.3; s.vz *= 0.3;
    }
    if (s.life <= 0) {
      scene.remove(s.mesh);
      shellCasings.splice(i, 1);
    }
  }
}

// ============================================
// FIRE BARRELS
// ============================================
function createFireBarrels() {
  const barrelMat = new THREE.MeshStandardMaterial({ color: 0x555555, roughness: 0.8 });
  const barrelPositions = [
    [10, 15], [-15, -20], [35, -10], [-30, 25], [50, 40], [-45, -35],
  ];
  barrelPositions.forEach(([bx, bz]) => {
    // Barrel
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1, 8), barrelMat);
    barrel.position.set(bx, 0.5, bz);
    barrel.castShadow = true;
    scene.add(barrel);
    // Fire on top
    const fireMat = new THREE.MeshBasicMaterial({ color: 0xff6600, transparent: true, opacity: 0.8 });
    const fire = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.6, 6), fireMat);
    fire.position.set(bx, 1.3, bz);
    scene.add(fire);
    // Fire light
    const fireLight = new THREE.PointLight(0xff6600, 2, 8);
    fireLight.position.set(bx, 1.5, bz);
    scene.add(fireLight);
  });
}
createFireBarrels();

// ============================================
// CROWS (circling birds)
// ============================================
const crows = [];
const _crowGeo = new THREE.BoxGeometry(0.3, 0.05, 0.15);
const _crowMat = new THREE.MeshBasicMaterial({ color: 0x111111 });

function createCrows() {
  for (let i = 0; i < 8; i++) {
    const crow = new THREE.Mesh(_crowGeo, _crowMat);
    const cx = (Math.random() - 0.5) * 200;
    const cz = (Math.random() - 0.5) * 200;
    crow.position.set(cx, 20 + Math.random() * 15, cz);
    scene.add(crow);
    crows.push({
      mesh: crow,
      angle: Math.random() * Math.PI * 2,
      radius: 15 + Math.random() * 30,
      speed: 0.3 + Math.random() * 0.4,
      centerX: cx,
      centerZ: cz,
      wingTime: Math.random() * 10,
    });
  }
}
createCrows();

function updateCrows(dt) {
  for (const c of crows) {
    c.angle += c.speed * dt;
    c.wingTime += dt * 8;
    c.mesh.position.x = c.centerX + Math.cos(c.angle) * c.radius;
    c.mesh.position.z = c.centerZ + Math.sin(c.angle) * c.radius;
    // Wing flap
    c.mesh.rotation.z = Math.sin(c.wingTime) * 0.3;
    // Face direction of movement
    c.mesh.rotation.y = -c.angle + Math.PI / 2;
  }
}

// ============================================
// PERMANENT VIGNETTE + FILM GRAIN
// ============================================
const vignetteOverlay = document.createElement('div');
vignetteOverlay.style.cssText = `
  position:fixed; top:0; left:0; width:100%; height:100%;
  pointer-events:none; z-index:87;
  background: radial-gradient(ellipse at center, transparent 60%, rgba(0,0,0,0.4) 100%);
`;
document.body.appendChild(vignetteOverlay);

const grainCanvas = document.createElement('canvas');
grainCanvas.style.cssText = `
  position:fixed; top:0; left:0; width:100%; height:100%;
  pointer-events:none; z-index:86; opacity:0.06; mix-blend-mode:overlay;
`;
grainCanvas.width = 256;
grainCanvas.height = 256;
document.body.appendChild(grainCanvas);
const grainCtx = grainCanvas.getContext('2d');
let grainTimer = 0;

function updateFilmGrain(dt) {
  grainTimer += dt;
  if (grainTimer < 0.1) return; // Update 10x per second
  grainTimer = 0;
  const imgData = grainCtx.createImageData(256, 256);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    const v = Math.random() * 255;
    data[i] = v; data[i + 1] = v; data[i + 2] = v; data[i + 3] = 255;
  }
  grainCtx.putImageData(imgData, 0, 0);
}

// ============================================
// ADS (Aim Down Sights) — right mouse button
// ============================================
let isADS = false;
let adsFOV = 60;
const normalFOV = 60;

document.addEventListener('mousedown', (e) => {
  if (e.button === 2 && mouse.isLocked && !playerState.isDead) {
    isADS = true;
    const wType = playerState.currentWeapon;
    const wDef = WEAPONS[wType];
    adsFOV = wDef.zoom ? normalFOV / wDef.zoom : normalFOV * 0.75;
    // Apply scope mod
    if (playerState.weaponMods[wType] && playerState.weaponMods[wType].includes('scope')) {
      adsFOV *= 0.5;
    }
  }
});
document.addEventListener('mouseup', (e) => {
  if (e.button === 2) isADS = false;
});
document.addEventListener('contextmenu', (e) => e.preventDefault());

function updateADS(dt) {
  const targetFOV = isADS ? adsFOV : normalFOV;
  const cam = thirdPersonCamera.camera;
  cam.fov += (targetFOV - cam.fov) * dt * 10;
  cam.updateProjectionMatrix();

  // Move camera closer when ADS
  const targetDist = isADS ? 3 : 6;
  thirdPersonCamera.distance += (targetDist - thirdPersonCamera.distance) * dt * 8;
}

// ============================================
// CAMERA RECOIL (weapon kick)
// ============================================
let recoilPitch = 0;

function applyCameraRecoil(amount) {
  recoilPitch += amount;
  player.applyRecoil(amount * 0.5);
}

function updateCameraRecoil(dt) {
  if (recoilPitch > 0) {
    thirdPersonCamera.pitch += recoilPitch * dt * 3;
    recoilPitch -= recoilPitch * dt * 8;
    if (recoilPitch < 0.001) recoilPitch = 0;
  }
}

// ============================================
// SHOP WITH TABS
// ============================================
let currentShopTab = 'weapons';

// ============================================
// ВВОД
// ============================================
const keyboard = new KeyboardInput();
const mouse = new MouseInput(thirdPersonCamera);

mouse.onShoot(() => {
  shoot();
});

mouse.onLock(() => {
  sound.init();
  sound.ambience();
  stopMenuAmbience();
});

// Panel state
let inventoryOpen = false;
let questPanelOpen = false;
let settingsPanelOpen = false;
let leaderboardOpen = false;

function closeAllPanels() {
  shopOpen = false;
  inventoryOpen = false;
  questPanelOpen = false;
  settingsPanelOpen = false;
  leaderboardOpen = false;
  shopOverlay.style.display = 'none';
  document.getElementById('inventory-panel').style.display = 'none';
  document.getElementById('quest-panel').style.display = 'none';
  document.getElementById('settings-panel').style.display = 'none';
  document.getElementById('leaderboard-panel').style.display = 'none';
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyR' && (playerState.isDead || gameWon)) {
    restartGame();
  }
  if (e.code === 'Escape') {
    closeAllPanels();
  }
  if (!mouse.isLocked) return;
  if (playerState.isGrabbed || playerState.isDead) return;

  if (e.code === 'KeyB') {
    closeAllPanels();
    toggleShop();
  }
  if (e.code === 'KeyT' && !shopOpen) {
    placeMine();
  }
  if (e.code === 'KeyY' && !shopOpen) {
    placeBarbedWire();
  }
  if (e.code === 'KeyG' && !shopOpen) {
    throwGrenade();
  }
  if (e.code === 'KeyF') {
    toggleFlashlight();
  }
  if (e.code === 'KeyV' && !shopOpen) {
    placeBarricade();
  }
  if (e.code === 'Tab') {
    e.preventDefault();
    const wasOpen = inventoryOpen;
    closeAllPanels();
    if (!wasOpen) {
      inventoryOpen = true;
      renderInventory();
      document.getElementById('inventory-panel').style.display = 'block';
    }
  }
  if (e.code === 'KeyJ') {
    const wasOpen = questPanelOpen;
    closeAllPanels();
    if (!wasOpen) {
      questPanelOpen = true;
      renderQuestPanel();
      document.getElementById('quest-panel').style.display = 'block';
    }
  }
});

// ============================================
// ИГРОВОЙ ЦИКЛ
// ============================================
const clock = new THREE.Clock();

function gameLoop() {
  requestAnimationFrame(gameLoop);

  const deltaTime = Math.min(clock.getDelta(), 0.05); // ограничиваем deltaTime

  if (mouse.isLocked && !gameWon) {

    // ===== РЕЖИМ НАБЛЮДАТЕЛЯ (после смерти) =====
    if (playerState.spectating) {
      // Свободная камера — летаем WASD
      const movement = keyboard.getMovement();
      const forward = thirdPersonCamera.getForwardDirection();
      const right = thirdPersonCamera.getRightDirection();
      const flySpeed = 15;

      const camPos = thirdPersonCamera.camera.position;
      camPos.x += (forward.x * movement.forward + right.x * movement.right) * flySpeed * deltaTime;
      camPos.z += (forward.z * movement.forward + right.z * movement.right) * flySpeed * deltaTime;

      // Вверх/вниз
      if (keyboard.isPressed('Space')) camPos.y += flySpeed * deltaTime;
      if (keyboard.isPressed('ShiftLeft')) camPos.y -= flySpeed * deltaTime;
      camPos.y = Math.max(2, Math.min(50, camPos.y));

      // Камера смотрит вперёд
      const lookTarget = camPos.clone().add(
        new THREE.Vector3(forward.x, -0.2, forward.z)
      );
      thirdPersonCamera.camera.lookAt(lookTarget);

      // Зомби продолжают жить
      updateZombies(deltaTime);
      updateWaves(deltaTime);
      updateWaveDisplay();

    // ===== НОРМАЛЬНАЯ ИГРА =====
    } else if (!playerState.isDead && !playerState.isGrabbed) {
      // Движение игрока
      const movement = keyboard.getMovement();
      const forward = thirdPersonCamera.getForwardDirection();
      const right = thirdPersonCamera.getRightDirection();

      const isMoving = movement.forward !== 0 || movement.right !== 0;

      // Crouch
      playerState.isCrouching = keyboard.isCrouching() && !keyboard.isSprinting();

      // Sprint/Stamina logic
      const wantsSprint = keyboard.isSprinting() && isMoving && !playerState.isCrouching;
      if (playerState.staminaExhausted && playerState.stamina > 20) {
        playerState.staminaExhausted = false;
      }
      const canSprint = wantsSprint && !playerState.staminaExhausted && playerState.stamina > 0;
      playerState.isSprinting = canSprint;

      if (canSprint) {
        playerState.stamina = Math.max(0, playerState.stamina - 25 * deltaTime);
        if (playerState.stamina <= 0) {
          playerState.staminaExhausted = true;
          playerState.isSprinting = false;
        }
      } else {
        playerState.stamina = Math.min(playerState.maxStamina, playerState.stamina + 15 * deltaTime);
      }

      const crouchMul = playerState.isCrouching ? 0.4 : 1.0;
      const currentSpeed = (playerState.isSprinting ? PLAYER_SPEED * 1.8 : PLAYER_SPEED) * playerState.bonuses.speedMul * crouchMul;
      const moveX = (forward.x * movement.forward + right.x * movement.right) * currentSpeed * deltaTime;
      const moveZ = (forward.z * movement.forward + right.z * movement.right) * currentSpeed * deltaTime;

      // Звуки шагов
      if (isMoving) {
        playerState.footstepTimer -= deltaTime;
        if (playerState.footstepTimer <= 0) {
          sound.footstep();
          playerState.footstepTimer = 0.35;
        }
      } else {
        playerState.footstepTimer = 0;
      }

      const newX = player.getPosition().x + moveX;
      const newZ = player.getPosition().z + moveZ;

      if (!checkBuildingCollision(newX, newZ, 0.5)) {
        player.setPosition(newX, 0, newZ);
      } else if (!checkBuildingCollision(newX, player.getPosition().z, 0.5)) {
        player.setPosition(newX, 0, player.getPosition().z);
      } else if (!checkBuildingCollision(player.getPosition().x, newZ, 0.5)) {
        player.setPosition(player.getPosition().x, 0, newZ);
      }

      // Невидимые стены - границы карты
      const pos = player.getPosition();
      const BOUNDARY = 180;
      const clampedX = Math.max(-BOUNDARY, Math.min(BOUNDARY, pos.x));
      const clampedZ = Math.max(-BOUNDARY, Math.min(BOUNDARY, pos.z));
      if (clampedX !== pos.x || clampedZ !== pos.z) {
        player.setPosition(clampedX, 0, clampedZ);
      }

      // Weapon switching (1,2,3,4 keys)
      const weaponKey = keyboard.getWeaponSwitch();
      if (weaponKey) {
        switchWeapon(weaponKey);
      }

      player.setRotation(thirdPersonCamera.yaw);
      player.setCrouch(playerState.isCrouching);
      player.update(deltaTime, isMoving);

      // Dust particles when running
      if (isMoving && playerState.isSprinting) {
        dustSpawnTimer -= deltaTime;
        if (dustSpawnTimer <= 0) {
          dustSpawnTimer = 0.15;
          const pos = player.getPosition();
          spawnDust(pos.x, pos.z);
        }
      }

      // Обновляем камеру за игроком
      thirdPersonCamera.update(player.getPosition(), deltaTime);
    } else {
      // Схвачен или умирает — камера следит сверху
      player.update(deltaTime, false);
      const camTarget = player.getPosition().clone();
      camTarget.y = Math.max(camTarget.y, 0); // камера не опускается под землю
      thirdPersonCamera.update(camTarget, deltaTime);
    }

    // Кулдаун стрельбы
    if (playerState.shootCooldown > 0) {
      playerState.shootCooldown -= deltaTime;
    }

    // Обновляем всё
    if (!playerState.spectating) {
      updateZombies(deltaTime);
      updateGrabState(deltaTime);
      updatePickups();
      updateTraps(deltaTime);
      updateWaves(deltaTime);
      updateEvacuation(deltaTime);
      updateHungerThirst(deltaTime);
      updateNoise(deltaTime);
      updateFlashlight();
      updateGrenades(deltaTime);
      updateBarricades(deltaTime);
      updateQuests();
      updateSecretRooms();
      updateSafeZones(deltaTime);
      updateAcidPools(deltaTime);
      updateFlaskPickup();
      updateBiomeSpawning(deltaTime);
    }
    updateWeather(deltaTime);
    updateExplosionParticles(deltaTime);

    // Прогресс-бар вырывания
    if (playerState.isGrabbed && !playerState.isDead) {
      escapeBarContainer.style.display = 'block';
      escapeBarFill.style.width = `${playerState.escapeProgress * 100}%`;
    } else {
      escapeBarContainer.style.display = 'none';
    }

    // Здоровье обновляем каждый кадр
    updateHUD();
    updateHpPulse();
    updateWeaponBar();
    updateCompass();
    updateCompassBar();
    updateWaveDisplay();
    updateMinimap();
    updateDamageVignette(deltaTime);
    updateSprintEffect();
    updateHungerVignette();
    updateKillFeed(deltaTime);
    updateWaveBanner(deltaTime);
    updateZombieHpBars();
  }

  // Track time played
  if (mouse.isLocked && !playerState.isDead && !gameWon) {
    playerState.stats.timePlayed += deltaTime;
  }

  updateNotification(deltaTime);
  weaponEffects.update(deltaTime, thirdPersonCamera.camera);
  dayNight.update(deltaTime);
  updateDust(deltaTime);
  updateShells(deltaTime);
  updateCrows(deltaTime);
  updateFilmGrain(deltaTime);
  updateADS(deltaTime);
  updateCameraRecoil(deltaTime);

  // Flashlight cooldown
  if (flashlightCooldown > 0) flashlightCooldown -= deltaTime;

  // Случайные рычания зомби
  if (mouse.isLocked && Math.random() < 0.003 && zombies.length > 0) {
    const alive = zombies.filter(z => !z.isDead);
    if (alive.length > 0) {
      const px = player.getPosition().x;
      const pz = player.getPosition().z;
      const nearby = alive.filter(z => {
        const dx = z.x - px;
        const dz = z.z - pz;
        return dx * dx + dz * dz < 25 * 25;
      });
      if (nearby.length > 0) {
        if (nearby.some(z => z.isRedEyed) && Math.random() < 0.3) {
          sound.zombieScream();
        } else {
          sound.zombieGrunt();
        }
      }
    }
  }

  renderer.render(scene, thirdPersonCamera.camera);
}

updateHUD();

// ============================================
// LOADING SCREEN + MAIN MENU
// ============================================
const loadingScreen = document.getElementById('loading-screen');
const mainMenu = document.getElementById('main-menu');
const loadingFill = document.getElementById('loading-fill');
const loadingText = document.getElementById('loading-text');
const btnPlay = document.getElementById('btn-play');
const btnControls = document.getElementById('btn-controls');
const controlsPanel = document.getElementById('controls-panel');

let gameStarted = false;
loadSettings();

// Simulate loading progress
let loadProgress = 0;
const loadingInterval = setInterval(() => {
  loadProgress += 2; // 50 steps over ~2 seconds
  if (loadProgress > 100) loadProgress = 100;
  loadingFill.style.width = `${loadProgress}%`;
  if (loadProgress >= 100) {
    clearInterval(loadingInterval);
    loadingText.textContent = 'Готово!';
    setTimeout(() => {
      loadingScreen.style.display = 'none';
      mainMenu.style.display = 'flex';
    }, 300);
  }
}, 40);

btnPlay.addEventListener('click', () => {
  closeAllPanels();
  // Also close menu-specific panels
  document.getElementById('settings-panel').style.display = 'none';
  document.getElementById('leaderboard-panel').style.display = 'none';
  if (customizePanel) customizePanel.style.display = 'none';
  if (controlsPanel) controlsPanel.style.display = 'none';

  const canvas = document.getElementById('game-canvas');
  canvas.requestPointerLock();
  mainMenu.style.display = 'none';
  gameStarted = true;
});

btnControls.addEventListener('click', () => {
  controlsPanel.style.display = controlsPanel.style.display === 'none' ? 'block' : 'none';
});

// Settings button
const btnSettings = document.getElementById('btn-settings');
if (btnSettings) {
  btnSettings.addEventListener('click', () => {
    const sp = document.getElementById('settings-panel');
    sp.style.display = sp.style.display === 'none' ? 'block' : 'none';
  });
}

// Apply settings on change
['setting-volume', 'setting-sensitivity', 'setting-shadows', 'setting-drawdist'].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('change', applySettings);
  if (el) el.addEventListener('input', applySettings);
});

// Leaderboard button
const btnLeaderboard = document.getElementById('btn-leaderboard');
if (btnLeaderboard) {
  btnLeaderboard.addEventListener('click', () => {
    const lp = document.getElementById('leaderboard-panel');
    if (lp.style.display === 'block') {
      lp.style.display = 'none';
    } else {
      renderLeaderboard();
      lp.style.display = 'block';
    }
  });
}

// Customize button
const btnCustomize = document.getElementById('btn-customize');
const customizePanel = document.getElementById('customize-panel');
if (btnCustomize && customizePanel) {
  btnCustomize.addEventListener('click', () => {
    customizePanel.style.display = customizePanel.style.display === 'none' ? 'block' : 'none';
  });

  // Color picker
  const colors = [
    { name: 'Синий', value: 0x3366aa },
    { name: 'Красный', value: 0xaa3333 },
    { name: 'Зелёный', value: 0x33aa33 },
    { name: 'Жёлтый', value: 0xaaaa33 },
    { name: 'Фиолет', value: 0x8833aa },
    { name: 'Чёрный', value: 0x222222 },
    { name: 'Белый', value: 0xcccccc },
    { name: 'Оранж', value: 0xee7722 },
  ];
  const colorPicker = document.getElementById('color-picker');
  colors.forEach(c => {
    const btn = document.createElement('div');
    btn.style.cssText = `width:30px;height:30px;border-radius:50%;cursor:pointer;border:2px solid #333;background:#${c.value.toString(16).padStart(6, '0')};`;
    btn.title = c.name;
    btn.addEventListener('click', () => {
      playerState.clothColor = c.value;
      if (player.setClothColor) player.setClothColor(c.value);
      showNotification(`Цвет: ${c.name}`);
    });
    colorPicker.appendChild(btn);
  });

  // Hat picker
  const hats = ['none', 'cap', 'helmet', 'cowboy'];
  const hatNames = { none: 'Нет', cap: 'Кепка', helmet: 'Каска', cowboy: 'Ковбой' };
  const hatPicker = document.getElementById('hat-picker');
  hats.forEach(h => {
    const btn = document.createElement('button');
    btn.style.cssText = 'background:rgba(255,255,255,0.1);border:1px solid #555;color:#fff;padding:5px 10px;border-radius:4px;cursor:pointer;font-size:12px;';
    btn.textContent = hatNames[h];
    btn.addEventListener('click', () => {
      playerState.hatType = h;
      if (player.setHat) player.setHat(h);
      showNotification(`Шляпа: ${hatNames[h]}`);
    });
    hatPicker.appendChild(btn);
  });
}

// Handle pointer lock changes for menu show/hide
document.addEventListener('pointerlockchange', () => {
  const canvas = document.getElementById('game-canvas');
  const isLocked = document.pointerLockElement === canvas;
  if (!isLocked && gameStarted) {
    // Close all game panels when losing pointer lock
    closeAllPanels();
    // Show main menu when pointer lock is lost during game
    mainMenu.style.display = 'flex';
  } else if (isLocked) {
    // Close all panels when entering game
    closeAllPanels();
    document.getElementById('settings-panel').style.display = 'none';
    document.getElementById('leaderboard-panel').style.display = 'none';
    mainMenu.style.display = 'none';
  }
});

gameLoop();
