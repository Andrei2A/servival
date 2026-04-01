// Общие настройки игры — используются и сервером, и клиентом

export const TICK_RATE = 20;

// Игрок
export const PLAYER_SPEED = 5;
export const PLAYER_RADIUS = 0.5;
export const PLAYER_HEIGHT = 1.8;

// Зомби
export const ZOMBIE_SPEED = 2.5;
export const RED_ZOMBIE_SPEED = 3.5;
export const ZOMBIE_RADIUS = 0.5;
export const ZOMBIE_HP = 3;
export const RED_ZOMBIE_HP = 5;
export const FAT_ZOMBIE_HP = 8;
export const FAT_ZOMBIE_SPEED = 1.5;
export const CRAWLER_ZOMBIE_HP = 2;
export const CRAWLER_ZOMBIE_SPEED = 4.0;
export const RUNNER_ZOMBIE_HP = 2;
export const RUNNER_ZOMBIE_SPEED = 5.0;
export const BOSS_ZOMBIE_HP = 50;
export const BOSS_ZOMBIE_SPEED = 1.8;

// Новые типы зомби
export const SPITTER_ZOMBIE_HP = 4;
export const SPITTER_ZOMBIE_SPEED = 2.0;
export const SPITTER_RANGE = 15;
export const SPITTER_DAMAGE = 8;
export const SPITTER_COOLDOWN = 3;

export const EXPLODER_ZOMBIE_HP = 3;
export const EXPLODER_ZOMBIE_SPEED = 3.0;
export const EXPLODER_RANGE = 3;
export const EXPLODER_DAMAGE = 25;

export const INVISIBLE_ZOMBIE_HP = 2;
export const INVISIBLE_ZOMBIE_SPEED = 2.8;

export const SCREAMER_ZOMBIE_HP = 3;
export const SCREAMER_ZOMBIE_SPEED = 1.5;
export const SCREAMER_SUMMON_COUNT = 4;
export const SCREAMER_COOLDOWN = 8;

export const DOG_ZOMBIE_HP = 2;
export const DOG_ZOMBIE_SPEED = 6.0;
export const DOG_ZOMBIE_DAMAGE = 8;

export const TANK_ZOMBIE_HP = 30;
export const TANK_ZOMBIE_SPEED = 1.2;
export const TANK_ZOMBIE_DAMAGE = 20;

// Захват и спасение
export const GRAB_RANGE = 0.8;
export const RESCUE_RANGE = 2.0;
export const RESCUE_TIME = 2000;
export const SELF_ESCAPE_TIME = 3000;
export const RED_ZOMBIE_RESCUERS_NEEDED = 2;

// Оружие
export const MAX_AMMO = 50;
export const START_AMMO = 30;
export const AMMO_PICKUP = 10;
export const SHOOT_RANGE = 30;
export const SHOOT_DAMAGE = 1;

export const WEAPONS = {
  pistol:   { name: 'Pistol',   damage: 1, fireRate: 0.4,  range: 25,  ammo: Infinity, key: '1' },
  rifle:    { name: 'Rifle',    damage: 1, fireRate: 0.15, range: 30,  ammo: 30,       key: '2' },
  shotgun:  { name: 'Shotgun',  damage: 3, fireRate: 0.8,  range: 15,  ammo: 8, pellets: 5, spread: 0.15, key: '3' },
  bat:      { name: 'Bat',      damage: 2, fireRate: 0.5,  range: 2.5, ammo: Infinity, melee: true, key: '4' },
  sniper:   { name: 'Sniper',   damage: 8, fireRate: 1.5,  range: 80,  ammo: 5,        key: '5', zoom: 3.0 },
  crossbow: { name: 'Crossbow', damage: 5, fireRate: 1.2,  range: 40,  ammo: 10,       key: '6', silent: true },
  chainsaw: { name: 'Chainsaw', damage: 4, fireRate: 0.15, range: 2.5, ammo: Infinity, melee: true, key: '7', continuous: true },
};

// Гранаты
export const GRENADE_DAMAGE = 30;
export const GRENADE_RADIUS = 5;
export const GRENADE_THROW_SPEED = 20;
export const GRENADE_FUSE_TIME = 2.0;

// Модификации оружия
export const WEAPON_MODS = {
  silencer:    { name: 'Глушитель',     price: 150, applies: ['pistol', 'rifle', 'sniper'], effect: 'silent' },
  extMag:      { name: 'Увел. магазин', price: 100, applies: ['rifle', 'shotgun', 'sniper', 'crossbow'], effect: 'extMag', ammoMul: 1.5 },
  scope:       { name: 'Прицел x2',    price: 120, applies: ['rifle', 'crossbow'], effect: 'scope', zoomMul: 2.0 },
};

// Броня
export const ARMOR_TYPES = {
  helmet:     { name: 'Шлем',        price: 80,  defense: 5,  slot: 'head' },
  vest:       { name: 'Бронежилет',  price: 150, defense: 15, slot: 'body' },
  kneepads:   { name: 'Наколенники', price: 60,  defense: 5,  slot: 'legs' },
};

// Голод и жажда
export const MAX_HUNGER = 100;
export const MAX_THIRST = 100;
export const HUNGER_DRAIN_RATE = 1.5;   // per second
export const THIRST_DRAIN_RATE = 2.0;   // per second
export const HUNGER_DAMAGE_RATE = 5;    // damage per second when starving
export const THIRST_DAMAGE_RATE = 8;    // damage per second when dehydrated

// Стелс
export const NOISE_DECAY_RATE = 10;     // per second
export const NOISE_THRESHOLD = 50;      // above this, zombies are attracted
export const NOISE_PISTOL = 80;
export const NOISE_RIFLE = 90;
export const NOISE_SHOTGUN = 100;
export const NOISE_SNIPER = 95;
export const NOISE_CROSSBOW = 15;
export const NOISE_CHAINSAW = 70;
export const NOISE_SPRINT = 30;
export const NOISE_WALK = 10;
export const NOISE_CROUCH = 3;

// Баррикады
export const BARRICADE_HP = 50;
export const BARRICADE_COST = 60;

// Эвакуация
export const EVAC_TIME = 10000;

// Комната
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 10;

// Карта
export const MAP_WIDTH = 400;
export const MAP_HEIGHT = 400;

// Спавн зомби
export const ZOMBIE_SPAWN_INTERVAL = 3000;
export const MAX_ZOMBIES = 80;
