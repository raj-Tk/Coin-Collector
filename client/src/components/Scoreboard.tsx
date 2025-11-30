import type { LobbyInfo, MatchResult, Phase, PlayerSnapshot } from '../types';
import type { ConnectionStatus } from '../hooks/useGameClient';

interface ScoreboardProps {
  players: PlayerSnapshot[];
  lobby: LobbyInfo;
  phase: Phase;
  countdownMs: number | null;
  matchRemainingMs: number | null;
  result: MatchResult | null;
  latencyMs: number | null;
  serverLatencyMs: number;
  hasLiveLatency: boolean;
  liveLatencyUpdatedAt: number | null;
  status: ConnectionStatus;
}

const statusLabel: Record<ConnectionStatus, string> = {
  connecting: 'Connecting...',
  waiting: 'Connected',
  running: 'In Match',
  disconnected: 'Disconnected',
};

export function Scoreboard({
  players,
  lobby,
  phase,
  countdownMs,
  matchRemainingMs,
  result,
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
  const phaseLabel = getPhaseLabel(phase);
  const phaseSubtext = getPhaseSubtext(phase, lobby, result, countdownMs, matchRemainingMs);
  const winnerNames = result?.winners.map((winner) => winner.name).join(' & ') ?? '';

  return (
    <aside className="scoreboard" aria-label="Scoreboard and status panel">
      <div className="scoreboard__status">
        <div>
          <p className="scoreboard__eyebrow">Session</p>
          <p className={`scoreboard__status-text status-${status}`}>{statusLabel[status]}</p>
        </div>
        <div>
          <p className="scoreboard__eyebrow">Phase</p>
          <p className="scoreboard__status-text">{phaseLabel}</p>
          <p className="scoreboard__subtext">{phaseSubtext}</p>
        </div>
        <div>
          <p className="scoreboard__eyebrow">Server to client latency</p>
          <p className="scoreboard__status-text">{latencyDisplay}</p>
          <p className="scoreboard__subtext">{latencyHint}</p>
        </div>
      </div>

      {phase === 'gameover' && result && (
        <div className="scoreboard__result" role="status">
          <p className="scoreboard__eyebrow">{result.isTie ? 'Top Pilots' : 'Champion'}</p>
          <p className="scoreboard__status-text">{winnerNames}</p>
          <p className="scoreboard__subtext">Score {result.topScore}</p>
        </div>
      )}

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
        <p>WASD / Arrow Keys · Collect coins and weave through the neon maze walls.</p>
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

function getPhaseSubtext(
  phase: Phase,
  lobby: LobbyInfo,
  result: MatchResult | null,
  countdownMs: number | null,
  matchRemainingMs: number | null,
) {
  switch (phase) {
    case 'waiting': {
      const missing = Math.max(lobby.requiredPlayers - lobby.connectedPlayers, 0);
      return missing === 0 ? 'Ready to start' : `${missing} more to launch`;
    }
    case 'countdown':
      return countdownMs ? `Starting in ${Math.ceil(countdownMs / 1000)}...` : 'Preparing arena';
    case 'running':
      return matchRemainingMs !== null
        ? `${Math.ceil(matchRemainingMs / 1000)}s left to collect`
        : 'Collect coins to win';
    case 'gameover':
      return result && result.winners.length > 0 ? `${result.isTie ? 'Tie at' : 'Top score'} ${result.topScore}` : 'Round complete';
    default:
      return '';
  }
}

function getPhaseLabel(phase: Phase) {
  switch (phase) {
    case 'waiting':
      return 'Waiting';
    case 'countdown':
      return 'Countdown';
    case 'running':
      return 'Running';
    case 'gameover':
      return 'Game Over';
    default:
      return 'Unknown';
  }
}
