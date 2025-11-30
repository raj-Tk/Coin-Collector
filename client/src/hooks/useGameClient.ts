import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CoinSnapshot, MatchResult, Phase, PlayerSnapshot, Vector2, WorldStateMeta } from '../types';

const SERVER_URL =
  ((import.meta as { env?: Record<string, string | undefined> })?.env?.VITE_SERVER_URL as
    | string
    | undefined) ?? 'ws://localhost:8080';
const INPUT_RATE = 30;
const INTERPOLATION_DELAY_MS = 220;
const MAX_BUFFER_SIZE = 60;
const DEFAULT_SERVER_LATENCY_MS = 200;
const PING_INTERVAL_MS = 1000;
const LATENCY_SMOOTHING = 0.4;

interface LobbySnapshot {
  connectedPlayers: number;
  requiredPlayers: number;
}

export type ConnectionStatus = 'connecting' | 'waiting' | 'running' | 'disconnected';

interface StateFrame {
  timestamp: number;
  position: Vector2;
}

interface PlayerMeta {
  id: string;
  name: string;
  color: string;
  score: number;
  lastPosition: Vector2;
}

interface WelcomeMessage {
  type: 'welcome';
  playerId: string;
  world: WorldStateMeta;
  phase: Phase;
  latencyMs: number;
}

interface LobbyMessage {
  type: 'lobby';
  connectedPlayers: number;
  requiredPlayers: number;
  phase: Phase;
  countdownMs?: number | null;
  matchRemainingMs?: number | null;
  result?: MatchResult | null;
}

interface StateMessage {
  type: 'state';
  serverTime: number;
  phase: Phase;
  countdownMs?: number | null;
  matchRemainingMs?: number | null;
  result?: MatchResult | null;
  players: Array<{ id: string; name: string; color: string; position: Vector2; score: number }>;
  coins: Array<{ id: string; position: Vector2 }>;
}

interface PongMessage {
  type: 'pong';
  clientSentTime: number;
  serverTime: number;
}

type ServerMessage = WelcomeMessage | LobbyMessage | StateMessage | PongMessage;

export interface GameClientSnapshot {
  players: PlayerSnapshot[];
  coins: CoinSnapshot[];
  world: WorldStateMeta;
  phase: Phase;
  lobby: LobbySnapshot;
  countdownMs: number | null;
  matchRemainingMs: number | null;
  result: MatchResult | null;
  latencyMs: number | null;
  serverLatencyMs: number;
  hasLiveLatency: boolean;
  liveLatencyUpdatedAt: number | null;
  status: ConnectionStatus;
  playerId: string | null;
  reconnect: () => void;
}

export function useGameClient(playerName: string): GameClientSnapshot {
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [phase, setPhase] = useState<Phase>('waiting');
  const [world, setWorld] = useState<WorldStateMeta>({ width: 960, height: 540, playerRadius: 16, coinRadius: 18, walls: [] });
  const [serverLatencyMs, setServerLatencyMs] = useState(DEFAULT_SERVER_LATENCY_MS);
  const [liveLatencyMs, setLiveLatencyMs] = useState<number | null>(null);
  const [liveLatencyUpdatedAt, setLiveLatencyUpdatedAt] = useState<number | null>(null);
  const [coins, setCoins] = useState<CoinSnapshot[]>([]);
  const [players, setPlayers] = useState<PlayerSnapshot[]>([]);
  const [lobby, setLobby] = useState<LobbySnapshot>({ connectedPlayers: 0, requiredPlayers: 2 });
  const [countdownMs, setCountdownMs] = useState<number | null>(null);
  const [matchRemainingMs, setMatchRemainingMs] = useState<number | null>(null);
  const [result, setResult] = useState<MatchResult | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);

  const socketRef = useRef<WebSocket | null>(null);
  const [connectionKey, setConnectionKey] = useState<number>(0);
  const playerIdRef = useRef<string | null>(null);
  const lastInputRef = useRef({ up: false, down: false, left: false, right: false });
  const inputSeqRef = useRef(0);
  const bufferRef = useRef<Record<string, StateFrame[]>>({});
  const metaRef = useRef<Map<string, PlayerMeta>>(new Map());
  const timeOffsetRef = useRef<number | null>(null);
  const pendingPingsRef = useRef<Map<number, number>>(new Map());

  const applyPhaseMeta = (meta?: { countdownMs?: number | null; matchRemainingMs?: number | null; result?: MatchResult | null }) => {
    setCountdownMs(meta?.countdownMs ?? null);
    setMatchRemainingMs(meta?.matchRemainingMs ?? null);
    setResult(meta?.result ?? null);
  };

  const reconnect = useCallback(() => {
    setConnectionKey((value: number) => value + 1);
    const socket = socketRef.current;
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.close();
    }
  }, []);

  useEffect(() => {
    const socket = new WebSocket(SERVER_URL);
    socketRef.current = socket;
    setStatus('connecting');

    socket.addEventListener('open', () => {
      setStatus('waiting');
      const joinPayload = JSON.stringify({ type: 'join', name: playerName });
      socket.send(joinPayload);
    });

    socket.addEventListener('message', (event) => {
      try {
        const payload: ServerMessage = JSON.parse(event.data);
        handleServerMessage(payload);
      } catch (error) {
        console.error('Failed to parse server message', error);
      }
    });

    socket.addEventListener('close', () => {
      setStatus('disconnected');
    });

    socket.addEventListener('error', (error) => {
      console.error('Socket error', error);
      setStatus('disconnected');
    });

    return () => {
      socket.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playerName, connectionKey]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isMovementKey(event.key)) {
        return;
      }
      event.preventDefault();
      updateInputState(event.key, true);
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (!isMovementKey(event.key)) {
        return;
      }
      event.preventDefault();
      updateInputState(event.key, false);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      lastInputRef.current = { up: false, down: false, left: false, right: false };
    };
  }, []);

  useEffect(() => {
    if (!socketRef.current) {
      return;
    }
    const interval = window.setInterval(() => {
      sendInput();
    }, 1000 / INPUT_RATE);
    return () => window.clearInterval(interval);
  }, []);

  const buildRenderablePlayers = useCallback((targetServerTime: number) => {
    const snapshots: PlayerSnapshot[] = [];
    metaRef.current.forEach((meta: PlayerMeta) => {
      const buffer = bufferRef.current[meta.id] ?? [];
      const position = interpolate(buffer, targetServerTime) ?? meta.lastPosition;
      snapshots.push({
        id: meta.id,
        name: meta.name,
        color: meta.color,
        score: meta.score,
        position,
        isSelf: meta.id === playerIdRef.current,
      });
    });
    return snapshots.sort((a, b) => b.score - a.score);
  }, []);

  useEffect(() => {
    let animationFrame: number;
    const render = () => {
      const targetServerTime = getTargetServerTime(timeOffsetRef.current);
      const renderablePlayers = buildRenderablePlayers(targetServerTime);
      setPlayers(renderablePlayers);
      animationFrame = requestAnimationFrame(render);
    };
    animationFrame = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animationFrame);
  }, [buildRenderablePlayers]);

  const handleServerMessage = (payload: ServerMessage) => {
    switch (payload.type) {
      case 'welcome':
        playerIdRef.current = payload.playerId;
        setPlayerId(payload.playerId);
        setWorld(payload.world);
        setPhase(payload.phase);
        setStatus(payload.phase === 'running' ? 'running' : 'waiting');
        applyPhaseMeta();
        setServerLatencyMs(payload.latencyMs);
        break;
      case 'lobby':
        setPhase(payload.phase);
        setLobby({ connectedPlayers: payload.connectedPlayers, requiredPlayers: payload.requiredPlayers });
        setStatus(payload.phase === 'running' ? 'running' : 'waiting');
        applyPhaseMeta(payload);
        break;
      case 'state':
        ingestState(payload);
        applyPhaseMeta(payload);
        break;
      case 'pong':
        handlePong(payload);
        break;
      default:
        break;
    }
  };

  const ingestState = (state: StateMessage) => {
    setPhase(state.phase);
    setStatus(state.phase === 'running' ? 'running' : 'waiting');
    setCoins(state.coins);

    if (timeOffsetRef.current === null) {
      timeOffsetRef.current = Date.now() - state.serverTime;
    } else {
      const instantOffset = Date.now() - state.serverTime;
      timeOffsetRef.current = lerp(timeOffsetRef.current, instantOffset, 0.1);
    }

    const nextMeta = new Map<string, PlayerMeta>();
    const seenIds = new Set<string>();

    state.players.forEach((player) => {
      const frames = bufferRef.current[player.id] ?? [];
      frames.push({ timestamp: state.serverTime, position: player.position });
      if (frames.length > MAX_BUFFER_SIZE) {
        frames.shift();
      }
      bufferRef.current[player.id] = frames;
      nextMeta.set(player.id, {
        id: player.id,
        name: player.name,
        color: player.color,
        score: player.score,
        lastPosition: player.position,
      });
      seenIds.add(player.id);
    });

    // Clean up buffers for disconnected players
    Object.keys(bufferRef.current).forEach((id) => {
      if (!seenIds.has(id)) {
        delete bufferRef.current[id];
      }
    });

    metaRef.current = nextMeta;
  };

  const sendInput = () => {
    const socket = socketRef.current;
    if (!socket || socket.readyState !== WebSocket.OPEN || !playerIdRef.current) {
      return;
    }
    const payload = {
      type: 'input',
      sequence: ++inputSeqRef.current,
      input: movementVector(lastInputRef.current),
    };
    socket.send(JSON.stringify(payload));
  };

  useEffect(() => {
    const interval = window.setInterval(() => {
      const socket = socketRef.current;
      if (!socket || socket.readyState !== WebSocket.OPEN) {
        return;
      }
      const stamp = performance.now();
      pendingPingsRef.current.set(stamp, stamp);
      socket.send(JSON.stringify({ type: 'ping', clientSentTime: stamp }));
      if (pendingPingsRef.current.size > 5) {
        const first = pendingPingsRef.current.keys().next().value;
        if (typeof first === 'number') {
          pendingPingsRef.current.delete(first);
        }
      }
    }, PING_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, []);

  const handlePong = (payload: PongMessage) => {
    const started = pendingPingsRef.current.get(payload.clientSentTime);
    if (started === undefined) {
      return;
    }
    pendingPingsRef.current.delete(payload.clientSentTime);
    const rtt = performance.now() - started;
    const oneWay = Math.max(Math.round(rtt / 2), 0);
    setLiveLatencyMs((prev) => {
      if (prev === null) {
        return oneWay;
      }
      return Math.round(lerp(prev, oneWay, LATENCY_SMOOTHING));
    });
    setLiveLatencyUpdatedAt(Date.now());
  };

  const updateInputState = (key: string, pressed: boolean) => {
    const mapped = mapKeyToDirection(key);
    if (!mapped) {
      return;
    }
    if (lastInputRef.current[mapped] === pressed) {
      return;
    }
    lastInputRef.current = { ...lastInputRef.current, [mapped]: pressed };
  };

  const hasLiveLatency = liveLatencyMs !== null;

  return useMemo(
    () => ({
      players,
      coins,
      world,
      phase,
      lobby,
      countdownMs,
      matchRemainingMs,
      result,
      latencyMs: liveLatencyMs,
      serverLatencyMs,
      hasLiveLatency,
      liveLatencyUpdatedAt,
      status,
      playerId,
      reconnect,
    }),
    [
      players,
      coins,
      world,
      phase,
      lobby,
      countdownMs,
      matchRemainingMs,
      result,
      serverLatencyMs,
      liveLatencyMs,
      hasLiveLatency,
      liveLatencyUpdatedAt,
      status,
      playerId,
      reconnect,
    ],
  );
}

function isMovementKey(key: string) {
  return ['w', 'a', 's', 'd', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key);
}

function mapKeyToDirection(key: string): keyof typeof lastInputTemplate | null {
  switch (key) {
    case 'w':
    case 'ArrowUp':
      return 'up';
    case 's':
    case 'ArrowDown':
      return 'down';
    case 'a':
    case 'ArrowLeft':
      return 'left';
    case 'd':
    case 'ArrowRight':
      return 'right';
    default:
      return null;
  }
}

const lastInputTemplate = { up: false, down: false, left: false, right: false };

function movementVector(input: typeof lastInputTemplate): Vector2 {
  const horizontal = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const vertical = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const magnitude = Math.hypot(horizontal, vertical);
  if (magnitude > 1e-5 && magnitude > 1) {
    return { x: horizontal / magnitude, y: vertical / magnitude };
  }
  return { x: horizontal, y: vertical };
}

function getTargetServerTime(offset: number | null) {
  const clientNow = Date.now();
  if (offset === null) {
    return clientNow - INTERPOLATION_DELAY_MS;
  }
  return clientNow - offset - INTERPOLATION_DELAY_MS;
}

function interpolate(buffer: StateFrame[], targetTime: number): Vector2 | null {
  if (buffer.length === 0) {
    return null;
  }
  if (buffer.length === 1 || targetTime <= buffer[0].timestamp) {
    return buffer[0].position;
  }

  for (let i = 0; i < buffer.length - 1; i += 1) {
    const current = buffer[i];
    const next = buffer[i + 1];
    if (targetTime >= current.timestamp && targetTime <= next.timestamp) {
      const t = (targetTime - current.timestamp) / (next.timestamp - current.timestamp || 1);
      return {
        x: lerp(current.position.x, next.position.x, t),
        y: lerp(current.position.y, next.position.y, t),
      };
    }
  }

  return buffer[buffer.length - 1].position;
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * Math.min(Math.max(t, 0), 1);
}
