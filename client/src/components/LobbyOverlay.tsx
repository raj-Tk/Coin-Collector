import type { LobbyInfo, Phase } from '../types';
import type { ConnectionStatus } from '../hooks/useGameClient';

interface LobbyOverlayProps {
  phase: Phase;
  status: ConnectionStatus;
  lobby: LobbyInfo;
}

export function LobbyOverlay({ phase, status, lobby }: LobbyOverlayProps) {
  if (status === 'running' && phase === 'running') {
    return null;
  }

  const missingPlayers = Math.max(lobby.requiredPlayers - lobby.connectedPlayers, 0);
  const headline = status === 'disconnected' ? 'Connection lost' : missingPlayers <= 0 ? 'Match ready' : 'Waiting for players';
  const body =
    status === 'disconnected'
      ? 'Check that the server is still running, then reconnect.'
      : missingPlayers <= 0
        ? 'All players connected. Starting shortly…'
        : `Need ${missingPlayers} more player${missingPlayers === 1 ? '' : 's'} to begin.`;

  return (
    <div className="lobby-overlay" role="status" aria-live="assertive">
      <h2>{headline}</h2>
      <p>{body}</p>
    </div>
  );
}
