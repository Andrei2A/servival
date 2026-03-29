import * as THREE from 'three';
import { createScene, createRenderer } from './rendering/SceneSetup.js';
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
  WEAPONS,
} from '@shared/constants.js';

// ============================================
// ИНИЦИАЛИЗАЦИЯ
// ============================================
const canvas = document.getElementById('game-canvas');
const renderer = createRenderer(canvas);
const scene = createScene();
const thirdPersonCamera = new ThirdPersonCamera();
const weaponEffects = new WeaponEffects(scene);
const sound = new SoundManager();

// Карта
const mapRenderer = new MapRenderer(scene);
mapRenderer.buildCity();
const colliders = mapRenderer.getBuildingColliders();

// Игрок
const player = new PlayerModel(scene, true);
player.setPosition(0, 0, 0);

// Состояние игрока
const playerState = {
  health: 100,
  isGrabbed: false,
  grabbedBy: [],        // зомби которые держат
  escapeProgress: 0,    // прогресс вырывания (0-1)
  isDead: false,
  shootCooldown: 0,
  footstepTimer: 0,
  spectating: false,
  screamTimer: 0,
  grabTimer: 0,
  // Weapon system
  currentWeapon: 'pistol',
  hasWeapon: { pistol: true, rifle: false, shotgun: false, bat: true },
  weaponAmmo: { rifle: 30, shotgun: 8 },
};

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
    case 'red':    return { hp: RED_ZOMBIE_HP,     speed: RED_ZOMBIE_SPEED };
    case 'fat':    return { hp: FAT_ZOMBIE_HP,     speed: FAT_ZOMBIE_SPEED };
    case 'crawler': return { hp: CRAWLER_ZOMBIE_HP, speed: CRAWLER_ZOMBIE_SPEED };
    case 'runner': return { hp: RUNNER_ZOMBIE_HP,   speed: RUNNER_ZOMBIE_SPEED };
    default:       return { hp: ZOMBIE_HP,          speed: ZOMBIE_SPEED };
  }
}

function spawnZombieAt(x, z, zombieTypeOrRedEyed) {
  if (zombies.length >= MAX_ZOMBIES) return;

  // Support old boolean API for backwards compatibility
  let zombieType;
  if (typeof zombieTypeOrRedEyed === 'boolean') {
    zombieType = zombieTypeOrRedEyed ? 'red' : 'regular';
  } else {
    zombieType = zombieTypeOrRedEyed || 'regular';
  }

  const model = new ZombieModel(scene, zombieType);
  model.setPosition(x, 0, z);

  const stats = getZombieStats(zombieType);

  zombies.push({
    id: zombieIdCounter++,
    model,
    zombieType,
    isRedEyed: zombieType === 'red',
    hp: stats.hp,
    speed: stats.speed,
    x, z,
    isGrabbing: false,
    targetPlayer: null,
    isDead: false,
    deathTimer: 0,
  });
}

function pickZombieType() {
  const roll = Math.random();
  let cumulative = 0;

  // Red-eyed: 15% base + 2% per wave, available from wave 1
  const redChance = 0.15 + waveNumber * 0.02;
  cumulative += redChance;
  if (roll < cumulative) return 'red';

  // Fat: 10%, starting from wave 2
  if (waveNumber >= 2) {
    cumulative += 0.10;
    if (roll < cumulative) return 'fat';
  }

  // Runner: 10%, starting from wave 2
  if (waveNumber >= 2) {
    cumulative += 0.10;
    if (roll < cumulative) return 'runner';
  }

  // Crawler: 15%, starting from wave 3
  if (waveNumber >= 3) {
    cumulative += 0.15;
    if (roll < cumulative) return 'crawler';
  }

  return 'regular';
}

function spawnZombie() {
  if (zombies.length >= MAX_ZOMBIES) return;

  // Спавним на краю карты в случайном месте
  const angle = Math.random() * Math.PI * 2;
  const dist = 40 + Math.random() * 20;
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
    // Последний зомби — красноглазый
    const isRedEyed = i === initialZombiePositions.length - 1;
    spawnZombieAt(pos.x, pos.z, isRedEyed);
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
      const effectiveSpeed = (z.isRedEyed && dist < 10) ? z.speed * 1.5 : z.speed;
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
      const Z_BOUNDARY = 90;
      z.x = Math.max(-Z_BOUNDARY, Math.min(Z_BOUNDARY, z.x));
      z.z = Math.max(-Z_BOUNDARY, Math.min(Z_BOUNDARY, z.z));

      z.model.setPosition(z.x, 0, z.z);
      z.model.lookAt(px, pz);
    }

    // Проверяем захват
    if (dist < GRAB_RANGE && !playerState.isDead) {
      tryGrabPlayer(z);
    }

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
        setTimeout(() => {
          player.dispose();
          turnPlayerIntoZombie();
        }, 2000);

        showDeathOverlay();
      }
    } else {
      // Normal zombies (2+ grabbing) still drain health
      const healthDrainRate = 10;
      playerState.health -= healthDrainRate * deltaTime;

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
    if (dot < 0.95) continue;

    const cross = Math.abs(dir.x * (z.z - from.z) - dir.z * (z.x - from.x));
    if (cross < 1.0 && dist < hitDist) {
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
    hitZombie.hp -= damage;
    weaponEffects.createImpact(
      new THREE.Vector3(hitZombie.x, 1, hitZombie.z),
      true
    );

    if (hitZombie.hp <= 0) {
      hitZombie.isDead = true;
      hitZombie.isGrabbing = false;
      if (hitZombie.model.isTackling) {
        hitZombie.model.isTackling = false;
      } else {
        hitZombie.model.stopAttack();
      }
      hitZombie.model.die();
      totalKills++;
      sound.zombieDeath();
      showNotification(hitZombie.isRedEyed ? 'Убит!' : 'Убит');
    }
  }
}

function meleeAttack(range, damage, from) {
  for (const z of zombies) {
    if (z.isDead) continue;
    const dx = z.x - from.x;
    const dz = z.z - from.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    if (dist <= range) {
      z.hp -= damage;
      weaponEffects.createImpact(
        new THREE.Vector3(z.x, 1, z.z),
        true
      );

      if (z.hp <= 0) {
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
        showNotification(z.isRedEyed ? 'Убит!' : 'Убит');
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
  if (wDef.ammo !== Infinity) {
    if (playerState.weaponAmmo[wType] <= 0) return;
    playerState.weaponAmmo[wType]--;
  }

  playerState.shootCooldown = wDef.fireRate;

  const dir = thirdPersonCamera.getForwardDirection();
  const from = player.getPosition().clone();

  if (wDef.melee) {
    // Bat — melee attack, no gunshot
    sound.batHit();
    meleeAttack(wDef.range, wDef.damage, from);
  } else if (wDef.pellets) {
    // Shotgun — multiple pellets with spread
    sound.shotgunBlast();
    weaponEffects.createMuzzleFlash(from, dir);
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
  } else if (wType === 'pistol') {
    // Pistol — quieter gunshot
    sound.pistolShot();
    weaponEffects.createMuzzleFlash(from, dir);
    fireRaycast(dir, wDef.range, wDef.damage, from);
  } else {
    // Rifle — normal gunshot
    sound.gunshot();
    weaponEffects.createMuzzleFlash(from, dir);
    fireRaycast(dir, wDef.range, wDef.damage, from);
  }

  updateHUD();
}

// ============================================
// WEAPON SWITCHING
// ============================================
function switchWeapon(type) {
  const keyToWeapon = { '1': 'pistol', '2': 'rifle', '3': 'shotgun', '4': 'bat' };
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

  const geo = new THREE.BoxGeometry(0.5, 0.5, 0.5);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffaa00,
    emissive: 0xffaa00,
    emissiveIntensity: 0.5,
  });
  const mesh = new THREE.Mesh(geo, mat);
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
      // Refill current weapon ammo, or rifle if using pistol/bat
      const wType = playerState.currentWeapon;
      let refillTarget = (wType === 'rifle' || wType === 'shotgun') ? wType : 'rifle';
      if (playerState.hasWeapon[refillTarget] && WEAPONS[refillTarget].ammo !== Infinity) {
        const maxAmmo = WEAPONS[refillTarget].ammo;
        if (playerState.weaponAmmo[refillTarget] < maxAmmo) {
          playerState.weaponAmmo[refillTarget] = Math.min(maxAmmo, playerState.weaponAmmo[refillTarget] + AMMO_PICKUP);
          sound.ammoPickup();
          showNotification(`+${AMMO_PICKUP} ${WEAPONS[refillTarget].name}`);
          updateHUD();
        }
      } else {
        // Fallback: try to refill any weapon that has ammo
        for (const key of ['rifle', 'shotgun']) {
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
      p.mesh.geometry.dispose();
      p.mesh.material.dispose();
      ammoPickups.splice(i, 1);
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

// Spawn weapon pickups on the map
for (let i = 0; i < 3; i++) spawnWeaponPickup('rifle');
for (let i = 0; i < 2; i++) spawnWeaponPickup('shotgun');

// Спавн начальных зомби — уже стоят на карте
spawnInitialZombies();

// ============================================
// ЭВАКУАЦИЯ
// ============================================
const EVAC_POINT = { x: 60, z: 60 };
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
    showNotification('Зона эвакуации');
  }

  if (isInEvacZone && !playerState.isGrabbed) {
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

    // Чем дальше, тем быстрее спавн
    const spawnDelay = Math.max(0.5, (ZOMBIE_SPAWN_INTERVAL / 1000) - waveNumber * 0.2);
    zombieSpawnTimer = spawnDelay;
  }

  // Проверяем конец волны
  if (waveZombiesLeft <= 0) {
    const aliveZombies = zombies.filter(z => !z.isDead).length;
    if (aliveZombies <= 2) {
      waveTimer += deltaTime;
      if (waveTimer >= 5) { // 5 секунд перерыва
        waveNumber++;
        waveZombiesLeft = 5 + waveNumber * 3;
        waveTimer = 0;
        showNotification(`Волна ${waveNumber}`);

        // Спавним пикап к новой волне
        spawnAmmoPickup();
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

  // Убираем пикапы
  ammoPickups.forEach(p => {
    scene.remove(p.mesh);
    p.mesh.geometry.dispose();
    p.mesh.material.dispose();
  });
  ammoPickups.length = 0;

  // Убираем пикапы оружия
  weaponPickups.forEach(wp => {
    scene.remove(wp.mesh);
    scene.remove(wp.light);
    wp.mesh.geometry.dispose();
    wp.mesh.material.dispose();
  });
  weaponPickups.length = 0;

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
  playerState.hasWeapon = { pistol: true, rifle: false, shotgun: false, bat: true };
  playerState.weaponAmmo = { rifle: 30, shotgun: 8 };
  player.setWeapon('pistol');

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

  // Spawn weapon pickups
  for (let i = 0; i < 3; i++) spawnWeaponPickup('rifle');
  for (let i = 0; i < 2; i++) spawnWeaponPickup('shotgun');

  // Спавн начальных зомби — уже стоят на карте
  spawnInitialZombies();

  // Убираем экраны
  removeDeathOverlay();
  const endScreen = document.getElementById('end-screen');
  if (endScreen) endScreen.remove();

  updateHUD();
  showNotification('...');
}

// ============================================
// UI
// ============================================
function updateHUD() {
  const ammoEl = document.getElementById('ammo-display');
  const healthBar = document.getElementById('health-bar');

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
  if (healthBar) {
    healthBar.style.width = `${playerState.health}%`;
    if (playerState.health > 60) healthBar.style.background = '#4caf50';
    else if (playerState.health > 30) healthBar.style.background = '#ff9800';
    else healthBar.style.background = '#f44336';
  }
}

let notificationTimer = 0;
function showNotification(text) {
  const el = document.getElementById('notification');
  el.textContent = text;
  el.style.display = 'block';
  notificationTimer = 3;
}

function updateNotification(deltaTime) {
  if (notificationTimer > 0) {
    notificationTimer -= deltaTime;
    if (notificationTimer <= 0) {
      document.getElementById('notification').style.display = 'none';
    }
  }
}

function showDeathOverlay() {
  if (document.getElementById('death-overlay')) return;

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
      <p style="font-size:20px;">Убито: <span style="color:#ff6644;">${totalKills}</span> | Волна: <span style="color:#ffcc00;">${waveNumber}</span></p>
    </div>
  `;

  document.body.appendChild(div);

  // Через 3 секунды делаем надписи полупрозрачными
  setTimeout(() => {
    const h1 = div.querySelector('h1');
    if (h1) h1.style.opacity = '0.3';
    const ps = div.querySelectorAll('p');
    ps.forEach(p => p.style.opacity = '0.2');
  }, 3000);
}

function removeDeathOverlay() {
  const el = document.getElementById('death-overlay');
  if (el) el.remove();
}

function showGameEndScreen(won) {
  removeDeathOverlay();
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

  div.innerHTML = `
    <h1 style="font-size:64px; color:${titleColor}; margin-bottom:20px;">${title}</h1>
    <p style="font-size:24px; margin:5px;">Зомби убито: ${totalKills}</p>
    <p style="font-size:24px; margin:5px;">Волна: ${waveNumber}</p>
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
  waveDisplay.innerHTML = `Волна ${waveNumber} | Убито: ${totalKills} | Зомби рядом: ${aliveZombies}`;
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
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyR' && (playerState.isDead || gameWon)) {
    restartGame();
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

      const moveX = (forward.x * movement.forward + right.x * movement.right) * PLAYER_SPEED * deltaTime;
      const moveZ = (forward.z * movement.forward + right.z * movement.right) * PLAYER_SPEED * deltaTime;

      const isMoving = movement.forward !== 0 || movement.right !== 0;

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
      const BOUNDARY = 90;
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
      player.update(deltaTime, isMoving);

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
      updateWaves(deltaTime);
      updateEvacuation(deltaTime);
    }

    // Прогресс-бар вырывания
    if (playerState.isGrabbed && !playerState.isDead) {
      escapeBarContainer.style.display = 'block';
      escapeBarFill.style.width = `${playerState.escapeProgress * 100}%`;
    } else {
      escapeBarContainer.style.display = 'none';
    }

    // Здоровье обновляем каждый кадр
    updateHUD();
    updateCompass();
    updateWaveDisplay();
  }

  updateNotification(deltaTime);
  weaponEffects.update(deltaTime);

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
showNotification('...');
gameLoop();
