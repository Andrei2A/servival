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
  pistol:  { name: 'Pistol',  damage: 1, fireRate: 0.4,  range: 25,  ammo: Infinity, key: '1' },
  rifle:   { name: 'Rifle',   damage: 1, fireRate: 0.15, range: 30,  ammo: 30,       key: '2' },
  shotgun: { name: 'Shotgun', damage: 3, fireRate: 0.8,  range: 15,  ammo: 8, pellets: 5, spread: 0.15, key: '3' },
  bat:     { name: 'Bat',     damage: 2, fireRate: 0.5,  range: 2.5, ammo: Infinity, melee: true, key: '4' },
};

// Эвакуация
export const EVAC_TIME = 10000;

// Комната
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 10;

// Карта
export const MAP_WIDTH = 200;
export const MAP_HEIGHT = 200;

// Спавн зомби
export const ZOMBIE_SPAWN_INTERVAL = 3000;
export const MAX_ZOMBIES = 50;
