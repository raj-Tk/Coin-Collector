export type Phase = 'waiting' | 'countdown' | 'running' | 'gameover';

export interface Vector2 {
  x: number;
  y: number;
}

export interface PlayerSnapshot {
  id: string;
  name: string;
  color: string;
  position: Vector2;
  score: number;
  isSelf: boolean;
}

export interface CoinSnapshot {
  id: string;
  position: Vector2;
}

export interface WallMeta {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface WorldStateMeta {
  width: number;
  height: number;
  playerRadius: number;
  coinRadius: number;
  walls: WallMeta[];
}

export interface LobbyInfo {
  connectedPlayers: number;
  requiredPlayers: number;
}

export interface MatchResult {
  winners: Array<{ id: string; name: string; score: number }>;
  topScore: number;
  isTie: boolean;
}
