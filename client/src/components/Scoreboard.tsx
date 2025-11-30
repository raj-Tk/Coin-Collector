import type { LobbyInfo, PlayerSnapshot } from '../types';
import type { ConnectionStatus } from '../hooks/useGameClient';

interface ScoreboardProps {
  players: PlayerSnapshot[];
  lobby: LobbyInfo;
  latencyMs: number | null;
  serverLatencyMs: number;
  hasLiveLatency: boolean;
  liveLatencyUpdatedAt: number | null;
  status: ConnectionStatus;
}

const statusLabel: Record<ConnectionStatus, string> = {
  connecting: 'Connecting...',
  waiting: 'Lobby',
  running: 'In Match',
  disconnected: 'Disconnected',
};

export function Scoreboard({
  players,
  lobby,
  latencyMs,
  serverLatencyMs,
  hasLiveLatency,
  liveLatencyUpdatedAt,
  status,
}: ScoreboardProps) {
  const latencyDisplay = hasLiveLatency && latencyMs !== null ? `${latencyMs} ms` : 'Measuring…';
  const latencyHint = hasLiveLatency
    ? `Sampled at ${formatTimestamp(liveLatencyUpdatedAt)}`
    : `Server sim delay ${serverLatencyMs} ms`;

  return (
    <aside className="scoreboard" aria-label="Scoreboard and status panel">
      <div className="scoreboard__status">
        <div>
          <p className="scoreboard__eyebrow">Session</p>
          <p className={`scoreboard__status-text status-${status}`}>{statusLabel[status]}</p>
        </div>
        <div>
          <p className="scoreboard__eyebrow">Server to client latency</p>
          <p className="scoreboard__status-text">{latencyDisplay}</p>
          <p className="scoreboard__subtext">{latencyHint}</p>
        </div>
      </div>

      <div className="scoreboard__lobby" aria-live="polite">
        <p className="scoreboard__eyebrow">Lobby</p>
        <p>
          {lobby.connectedPlayers}/{lobby.requiredPlayers} players ready
        </p>
      </div>

      <ul className="scoreboard__list">
        {players.map((player) => (
          <li key={player.id} className={player.isSelf ? 'is-self' : ''}>
            <div className="player-pill" style={{ borderColor: player.color }}>
              <span className="player-pill__name">{player.name}</span>
              <span className="player-pill__score" aria-label={`${player.name} score`}>
                {player.score}
              </span>
            </div>
          </li>
        ))}
        {players.length === 0 && <li className="scoreboard__placeholder">Waiting for server data...</li>}
      </ul>

      <div className="scoreboard__controls">
        <p className="scoreboard__eyebrow">Controls</p>
        <p>WASD / Arrow Keys · Collect every coin you can reach.</p>
      </div>
    </aside>
  );
}

function formatTimestamp(timestamp: number | null) {
  if (!timestamp) {
    return 'N/A';
  }
  return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}
