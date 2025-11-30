import { useMemo, useState } from 'react';
import { GameCanvas } from './components/GameCanvas';
import { Scoreboard } from './components/Scoreboard';
import { LobbyOverlay } from './components/LobbyOverlay';
import { useGameClient } from './hooks/useGameClient';
import { useGameAudio } from './hooks/useGameAudio';

function useDefaultName() {
  return useMemo(() => `Pilot-${Math.floor(Math.random() * 900 + 100)}`, []);
}

export default function App() {
  const defaultName = useDefaultName();
  const [name, setName] = useState(defaultName);
  const [hasJoined, setHasJoined] = useState(false);

  return (
    <main className="app-shell">
      <header className="shell-header">
        <div>
          <p className="eyebrow">Associate Test · Multiplayer</p>
          <h1>Coin Collector Arena</h1>
          <p className="lede">Join the lobby on two tabs to watch the interpolation and latency handling in action.</p>
        </div>
      </header>

      {hasJoined ? (
        <GameSurface playerName={name} onLeave={() => setHasJoined(false)} />
      ) : (
        <JoinPanel
          name={name}
          onNameChange={(value) => setName(value)}
          onJoin={() => setHasJoined(true)}
        />
      )}
    </main>
  );
}

interface JoinPanelProps {
  name: string;
  onNameChange: (value: string) => void;
  onJoin: () => void;
}

function JoinPanel({ name, onNameChange, onJoin }: JoinPanelProps) {
  return (
    <section className="join-panel">
      <label htmlFor="display-name">Display name</label>
      <input
        id="display-name"
        value={name}
        onChange={(event) => onNameChange(event.target.value)}
        placeholder="Pilot name"
        maxLength={16}
      />
      <button type="button" onClick={onJoin} className="primary">
        Join Lobby
      </button>
      <p className="helper-text">Open two windows, join in both, and the round will begin automatically.</p>
    </section>
  );
}

interface GameSurfaceProps {
  playerName: string;
  onLeave: () => void;
}

function GameSurface({ playerName, onLeave }: GameSurfaceProps) {
  const game = useGameClient(playerName);
  useGameAudio({
    phase: game.phase,
    countdownMs: game.countdownMs,
    players: game.players,
    selfId: game.playerId,
    result: game.result,
  });

  return (
    <section className="game-surface">
      <div className="board">
        <GameCanvas
          players={game.players}
          coins={game.coins}
          world={game.world}
          phase={game.phase}
          countdownMs={game.countdownMs}
          matchRemainingMs={game.matchRemainingMs}
          result={game.result}
        />
        <LobbyOverlay
          phase={game.phase}
          status={game.status}
          lobby={game.lobby}
          countdownMs={game.countdownMs}
          result={game.result}
        />
      </div>
      <aside>
        <Scoreboard
          players={game.players}
          lobby={game.lobby}
          phase={game.phase}
          countdownMs={game.countdownMs}
          matchRemainingMs={game.matchRemainingMs}
          result={game.result}
          latencyMs={game.latencyMs}
          serverLatencyMs={game.serverLatencyMs}
          hasLiveLatency={game.hasLiveLatency}
          liveLatencyUpdatedAt={game.liveLatencyUpdatedAt}
          status={game.status}
        />
        <div className="actions">
          <button type="button" onClick={game.reconnect} className="ghost">
            Reconnect
          </button>
          <button type="button" onClick={onLeave} className="ghost">
            Change name
          </button>
        </div>
      </aside>
    </section>
  );
}
