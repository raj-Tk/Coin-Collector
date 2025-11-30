import { WebSocketServer, WebSocket, RawData } from 'ws';
import { randomUUID } from 'node:crypto';

const PORT = Number(process.env.PORT) || 8080;
const NETWORK_LATENCY_MS = Number(process.env.SIMULATED_LATENCY_MS ?? 200);
const TICK_RATE = 30; // physics updates per second
const STATE_RATE = 15; // state broadcasts per second
const WORLD_WIDTH = 960;
const WORLD_HEIGHT = 540;
const PLAYER_SPEED = 260; // units per second
const PLAYER_RADIUS = 24;
const COIN_RADIUS = 18;
const MIN_PLAYERS_TO_START = 2;
const COIN_SPAWN_INTERVAL_MS = 3500;
const MAX_ACTIVE_COINS = 5;
const COUNTDOWN_DURATION_MS = 3000;
const MATCH_DURATION_MS = 60000;
const POST_GAME_DURATION_MS = 5000;

const COLOR_PALETTE = ['#4F46E5', '#0F766E', '#DC2626', '#DB2777'];

interface Vector2 {
  x: number;
  y: number;
}

interface PlayerState {
  id: string;
  name: string;
  color: string;
  position: Vector2;
  input: Vector2;
  score: number;
  lastInputSeq: number;
}

interface CoinState {
  id: string;
  position: Vector2;
}

type GamePhase = 'waiting' | 'countdown' | 'running' | 'gameover';

interface GameResult {
  winners: Array<{ id: string; name: string; score: number }>;
  topScore: number;
  isTie: boolean;
}

type ClientMessage =
  | {
      type: 'join';
      name?: string;
    }
  | {
      type: 'input';
      input: Vector2;
      sequence: number;
    }
  | {
      type: 'ping';
      clientSentTime: number;
    };

type ServerMessage =
  | {
      type: 'welcome';
      playerId: string;
      world: { width: number; height: number; playerRadius: number; coinRadius: number };
      phase: GamePhase;
      latencyMs: number;
    }
  | {
      type: 'lobby';
      connectedPlayers: number;
      requiredPlayers: number;
      phase: GamePhase;
      countdownMs?: number | null;
      matchRemainingMs?: number | null;
      result?: GameResult | null;
    }
  | {
      type: 'state';
      serverTime: number;
      phase: GamePhase;
      countdownMs?: number | null;
      matchRemainingMs?: number | null;
      result?: GameResult | null;
      players: Array<{ id: string; name: string; color: string; position: Vector2; score: number }>;
      coins: Array<{ id: string; position: Vector2 }>;
    }
  | {
      type: 'pong';
      clientSentTime: number;
      serverTime: number;
    };

const wss = new WebSocketServer({ port: PORT });

const clients = new Map<string, WebSocket>();
const players = new Map<string, PlayerState>();
const coins: CoinState[] = [];

let phase: GamePhase = 'waiting';
let lastUpdate = Date.now();
let colorIndex = 0;
let countdownEndsAt: number | null = null;
let matchEndsAt: number | null = null;
let postGameEndsAt: number | null = null;
let lastResult: GameResult | null = null;

console.log(`Game server running on ws://localhost:${PORT}`);

wss.on('connection', (socket: WebSocket) => {
  const connectionId = randomUUID();
  console.log(`Client connected ${connectionId}`);

  const welcomePayload: ServerMessage = {
    type: 'welcome',
    playerId: connectionId,
    world: { width: WORLD_WIDTH, height: WORLD_HEIGHT, playerRadius: PLAYER_RADIUS, coinRadius: COIN_RADIUS },
    phase,
    latencyMs: NETWORK_LATENCY_MS,
  };
  sendWithLatency(socket, welcomePayload);
  broadcastLobby();

  socket.on('message', (raw: RawData) => {
    const buffer = raw.toString();
    setTimeout(() => handleClientMessage(connectionId, socket, buffer), NETWORK_LATENCY_MS);
  });

  socket.on('close', () => {
    console.log(`Client disconnected ${connectionId}`);
    handleDisconnect(connectionId);
  });

  socket.on('error', (err: Error) => {
    console.error('WebSocket error', err);
  });
});

function handleClientMessage(connectionId: string, socket: WebSocket, payload: string) {
  let data: ClientMessage;
  try {
    data = JSON.parse(payload);
  } catch (error) {
    console.warn('Failed to parse client payload', error);
    return;
  }

  if (data.type === 'join') {
    if (clients.has(connectionId)) {
      return;
    }

    const name = sanitizeName(data.name);
    const color = nextColor();
    const spawn = randomSpawnPosition();

    const player: PlayerState = {
      id: connectionId,
      name,
      color,
      position: spawn,
      input: { x: 0, y: 0 },
      score: 0,
      lastInputSeq: 0,
    };

    clients.set(connectionId, socket);
    players.set(connectionId, player);

    console.log(`Player ${name} joined (${connectionId})`);

    if (phase === 'waiting' && players.size >= MIN_PLAYERS_TO_START) {
      startCountdown();
    } else {
      broadcastLobby();
    }

    return;
  }

  if (data.type === 'ping') {
    const response: ServerMessage = {
      type: 'pong',
      clientSentTime: data.clientSentTime,
      serverTime: Date.now(),
    };
    sendWithLatency(socket, response);
    return;
  }

  if (!clients.has(connectionId)) {
    return;
  }

  if (data.type === 'input') {
    const player = players.get(connectionId);
    if (!player) {
      return;
    }
    player.input = clampVector(data.input);
    player.lastInputSeq = data.sequence;
  }
}

function handleDisconnect(connectionId: string) {
  clients.delete(connectionId);
  const removed = players.get(connectionId);
  if (removed) {
    players.delete(connectionId);
  }

  if ((phase === 'running' || phase === 'countdown' || phase === 'gameover') && players.size < MIN_PLAYERS_TO_START) {
    transitionToWaiting();
  }

  broadcastLobby();
}

function startCountdown() {
  if (phase === 'countdown') {
    return;
  }
  phase = 'countdown';
  countdownEndsAt = Date.now() + COUNTDOWN_DURATION_MS;
  matchEndsAt = null;
  postGameEndsAt = null;
  lastResult = null;
  coins.length = 0;
  console.log('Countdown started');
  broadcastLobby();
}

function startMatch() {
  phase = 'running';
  countdownEndsAt = null;
  matchEndsAt = Date.now() + MATCH_DURATION_MS;
  postGameEndsAt = null;
  lastResult = null;
  coins.length = 0;
  players.forEach((player) => {
    player.score = 0;
    player.position = randomSpawnPosition();
    player.input = { x: 0, y: 0 };
  });
  ensureMinimumCoins();
  console.log('Match started');
  broadcastLobby();
}

function endMatch() {
  if (phase !== 'running') {
    return;
  }
  phase = 'gameover';
  matchEndsAt = null;
  countdownEndsAt = null;
  postGameEndsAt = Date.now() + POST_GAME_DURATION_MS;
  lastResult = calculateResult();
  coins.length = 0;
  console.log('Match finished');
  broadcastLobby();
}

function transitionToWaiting() {
  if (phase === 'waiting') {
    return;
  }
  phase = 'waiting';
  countdownEndsAt = null;
  matchEndsAt = null;
  postGameEndsAt = null;
  lastResult = null;
  coins.length = 0;
  console.log('Returning to lobby');
  broadcastLobby();
}

function broadcastLobby() {
  const message: ServerMessage = {
    type: 'lobby',
    connectedPlayers: players.size,
    requiredPlayers: MIN_PLAYERS_TO_START,
    phase,
    countdownMs: getCountdownRemainingMs(),
    matchRemainingMs: getMatchRemainingMs(),
    result: phase === 'gameover' ? lastResult : null,
  };
  broadcast(message);
}

function broadcastState() {
  const payload: ServerMessage = {
    type: 'state',
    serverTime: Date.now(),
    phase,
    countdownMs: getCountdownRemainingMs(),
    matchRemainingMs: getMatchRemainingMs(),
    result: phase === 'gameover' ? lastResult : null,
    players: Array.from(players.values()).map((player) => ({
      id: player.id,
      name: player.name,
      color: player.color,
      position: { ...player.position },
      score: player.score,
    })),
    coins: coins.map((coin) => ({ id: coin.id, position: { ...coin.position } })),
  };
  broadcast(payload);
}

function getCountdownRemainingMs() {
  if (!countdownEndsAt || phase !== 'countdown') {
    return null;
  }
  return Math.max(countdownEndsAt - Date.now(), 0);
}

function getMatchRemainingMs() {
  if (!matchEndsAt || phase !== 'running') {
    return null;
  }
  return Math.max(matchEndsAt - Date.now(), 0);
}

function broadcast(message: ServerMessage) {
  const serialized = JSON.stringify(message);
  clients.forEach((client) => sendWithLatency(client, serialized));
}

function sendWithLatency(client: WebSocket, payload: ServerMessage | string) {
  const data = typeof payload === 'string' ? payload : JSON.stringify(payload);
  setTimeout(() => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  }, NETWORK_LATENCY_MS);
}

// Game loop
ticker();
function ticker() {
  const now = Date.now();
  const delta = (now - lastUpdate) / 1000;
  lastUpdate = now;

  if (phase === 'running') {
    if (players.size < MIN_PLAYERS_TO_START) {
      transitionToWaiting();
    } else {
      updatePlayers(delta);
      resolveCoinCollisions();
      ensureMinimumCoins();
      if (matchEndsAt && now >= matchEndsAt) {
        endMatch();
      }
    }
  } else if (phase === 'countdown') {
    if (players.size < MIN_PLAYERS_TO_START) {
      transitionToWaiting();
    } else if (countdownEndsAt && now >= countdownEndsAt) {
      startMatch();
    }
  } else if (phase === 'gameover') {
    if (players.size < MIN_PLAYERS_TO_START) {
      transitionToWaiting();
    } else if (postGameEndsAt && now >= postGameEndsAt) {
      startCountdown();
    }
  }

  setTimeout(ticker, 1000 / TICK_RATE);
}

setInterval(() => {
  if (clients.size === 0) {
    return;
  }
  broadcastState();
}, 1000 / STATE_RATE);

setInterval(() => {
  if (phase === 'running') {
    spawnCoin();
  }
}, COIN_SPAWN_INTERVAL_MS);

function updatePlayers(delta: number) {
  players.forEach((player) => {
    const input = clampVector(player.input);
    const distance = PLAYER_SPEED * delta;
    player.position.x += input.x * distance;
    player.position.y += input.y * distance;

    player.position.x = clamp(player.position.x, PLAYER_RADIUS, WORLD_WIDTH - PLAYER_RADIUS);
    player.position.y = clamp(player.position.y, PLAYER_RADIUS, WORLD_HEIGHT - PLAYER_RADIUS);
  });
}

function resolveCoinCollisions() {
  for (let i = coins.length - 1; i >= 0; i -= 1) {
    const coin = coins[i];
    const collector = findNearbyPlayer(coin.position, PLAYER_RADIUS + COIN_RADIUS);
    if (collector) {
      collector.score += 1;
      coins.splice(i, 1);
      spawnCoin();
    }
  }
}

function ensureMinimumCoins() {
  while (coins.length < Math.min(MAX_ACTIVE_COINS, players.size || 1)) {
    spawnCoin();
  }
}

function calculateResult(): GameResult | null {
  if (players.size === 0) {
    return null;
  }
  const ordered = Array.from(players.values()).sort((a, b) => b.score - a.score);
  const topScore = ordered[0]?.score ?? 0;
  const winners = ordered
    .filter((player) => player.score === topScore)
    .map((player) => ({ id: player.id, name: player.name, score: player.score }));
  return { winners, topScore, isTie: winners.length > 1 };
}

function findNearbyPlayer(point: Vector2, threshold: number) {
  for (const player of players.values()) {
    const dx = player.position.x - point.x;
    const dy = player.position.y - point.y;
    if (Math.hypot(dx, dy) <= threshold) {
      return player;
    }
  }
  return null;
}

function spawnCoin() {
  if (coins.length >= MAX_ACTIVE_COINS || phase !== 'running') {
    return;
  }
  const coin: CoinState = {
    id: randomUUID(),
    position: randomPlayablePosition(COIN_RADIUS),
  };
  coins.push(coin);
}

function randomSpawnPosition(): Vector2 {
  return randomPlayablePosition(PLAYER_RADIUS);
}

function randomPlayablePosition(padding: number): Vector2 {
  return {
    x: padding + Math.random() * (WORLD_WIDTH - padding * 2),
    y: padding + Math.random() * (WORLD_HEIGHT - padding * 2),
  };
}

function sanitizeName(name?: string) {
  const trimmed = name?.trim().slice(0, 16);
  if (trimmed && trimmed.length > 0) {
    return trimmed;
  }
  return `Player-${Math.floor(Math.random() * 900 + 100)}`;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function clampVector({ x, y }: Vector2): Vector2 {
  const len = Math.hypot(x, y);
  if (len > 1e-5 && len > 1) {
    return { x: x / len, y: y / len };
  }
  return { x, y };
}

function nextColor() {
  const color = COLOR_PALETTE[colorIndex % COLOR_PALETTE.length];
  colorIndex += 1;
  return color;
}
