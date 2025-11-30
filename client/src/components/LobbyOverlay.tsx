import type { LobbyInfo, MatchResult, Phase } from '../types';
import type { ConnectionStatus } from '../hooks/useGameClient';

interface LobbyOverlayProps {
  phase: Phase;
  status: ConnectionStatus;
  lobby: LobbyInfo;
  countdownMs: number | null;
  result: MatchResult | null;
}

export function LobbyOverlay({ phase, status, lobby, countdownMs, result }: LobbyOverlayProps) {
  if (status === 'running' && phase === 'running') {
    return null;
  }

  const missingPlayers = Math.max(lobby.requiredPlayers - lobby.connectedPlayers, 0);
  const overlay = getOverlayCopy(status, phase, missingPlayers, countdownMs, result);

  return (
    <div className={`lobby-overlay phase-${phase}`} role="status" aria-live="assertive">
      <h2>{overlay.headline}</h2>
      <p>{overlay.body}</p>
    </div>
  );
}

function getOverlayCopy(
  status: ConnectionStatus,
  phase: Phase,
  missingPlayers: number,
  countdownMs: number | null,
  result: MatchResult | null,
) {
  if (status === 'disconnected') {
    return {
      headline: 'Connection lost',
      body: 'Check the server status, then reconnect.',
    };
  }

  if (phase === 'countdown') {
    const seconds = countdownMs ? Math.max(0, Math.ceil(countdownMs / 1000)) : 0;
    return {
      headline: 'Launch countdown',
      body: seconds > 0 ? `${seconds}...` : 'Go!',
    };
  }

  if (phase === 'gameover') {
    if (result && result.winners.length > 0) {
      const winners = result.winners.map((winner) => winner.name).join(' & ');
      return {
        headline: result.isTie ? 'Tie game!' : `${winners} win`,
        body: `Score ${result.topScore}. New round soon.`,
      };
    }
    return {
      headline: 'Game over',
      body: 'New lobby forming shortly.',
    };
  }

  if (missingPlayers <= 0) {
    return {
      headline: 'Match ready',
      body: 'All pilots connected. Waiting for countdown...',
    };
  }

  return {
    headline: 'Waiting for players',
    body: `Need ${missingPlayers} more pilot${missingPlayers === 1 ? '' : 's'} to begin.`,
  };
}
