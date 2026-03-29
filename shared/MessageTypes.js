// Типы сетевых сообщений между клиентом и сервером

// Клиент → Сервер
export const CLIENT_JOIN = 'client:join';
export const CLIENT_INPUT = 'client:input';
export const CLIENT_SHOOT = 'client:shoot';
export const CLIENT_RESCUE = 'client:rescue';
export const CLIENT_READY = 'client:ready';

// Сервер → Клиент
export const SERVER_GAME_STATE = 'server:gameState';
export const SERVER_PLAYER_JOINED = 'server:playerJoined';
export const SERVER_PLAYER_LEFT = 'server:playerLeft';
export const SERVER_PLAYER_GRABBED = 'server:playerGrabbed';
export const SERVER_PLAYER_RESCUED = 'server:playerRescued';
export const SERVER_PLAYER_DIED = 'server:playerDied';
export const SERVER_ZOMBIE_KILLED = 'server:zombieKilled';
export const SERVER_EVAC_STARTED = 'server:evacStarted';
export const SERVER_GAME_WON = 'server:gameWon';
export const SERVER_GAME_LOST = 'server:gameLost';
