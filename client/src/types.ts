export type Phase = 'waiting' | 'running';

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

export interface WorldStateMeta {
  width: number;
  height: number;
  playerRadius: number;
  coinRadius: number;
}

export interface LobbyInfo {
  connectedPlayers: number;
  requiredPlayers: number;
}
