# Coin Collector Multiplayer Test

Authoritative WebSocket server (Node.js) and modern React + Vite client implementing the "Multiplayer State Synchronization" brief. Two browser clients join a lobby, wait for the server to auto-start, and compete to pick up coins while a built-in ~200 ms latency simulation enforces interpolation + resilience requirements (and the UI surfaces the measured one-way delay).

## Requirements Checklist

- ✅ Authoritative game server drives player movement, coins, collisions, and scoring.
- ✅ Clients send **intent only** (normalized movement vectors). All scoring + coin validation happens server-side.
- ✅ Two-player lobby flow: the match begins automatically once two clients have joined. Dropping below two players returns to the lobby.
- ✅ Coins spawn every few seconds at random world positions; collecting one increments the owning player score.
- ✅ Network quality simulation enforces ~200 ms latency on every inbound + outbound packet.
- ✅ Client-side entity interpolation buffers delayed snapshots to render smooth motion despite latency.
- ✅ Accessible, modern UI with keyboard controls (WASD/Arrows), responsive layout, and status readouts.

## Repository Structure

```
craft/
├─ server/        # Node.js authoritative WebSocket server (TypeScript)
├─ client/        # React + Vite client with interpolation + canvas renderer
├─ README.md      # This file
└─ Associate Game Developer Test.txt  # Original brief
```

## Getting Started

> **Prereqs:** Node.js 18+ (or any runtime that supports `fetch` + native `WebSocket`), npm.

### 1. Install dependencies

```bash
cd server && npm install
cd ../client && npm install
```

### 2. Run the server

```bash
cd server
npm run dev      # hot reload via tsx
# or build + run
npm run build && npm start
```

The server listens on `ws://localhost:8080` by default. Use `PORT=9000 npm run dev` to override. To adjust the simulated latency budget, set `SIMULATED_LATENCY_MS` (defaults to `200`).

### 3. Run the client

```bash
cd client
npm run dev
```

Vite serves the UI at `http://localhost:5173`. Open that URL **in two browser windows** (or two tabs + split view) so both players can join. Once both have joined, the round starts automatically.

> To connect the client to a remote server instance set `VITE_SERVER_URL` in `client/.env` (e.g. `VITE_SERVER_URL=ws://your-ip:8080`).

## Gameplay & Controls

- Movement: `WASD` or arrow keys.
- Collect the glowing coins; each pickup = +1 score.
- Camera: rendered via a responsive canvas with a subtle grid + glow cues; your avatar is highlighted with a thicker outline and pill accent in the scoreboard.
- Status panel shows lobby population, the current measured server-to-client latency, and the configured server delay. A reconnect button is provided for resilience testing.

## Architecture Notes

### Server (`server/src/index.ts`)

- **Stack:** Node.js + TypeScript + `ws`.
- **Tick loop:** 30 Hz physics tick integrates intent vectors, clamps to bounds, and resolves coin collisions.
- **State broadcast:** 15 Hz snapshots (with authoritative timestamps) feed the interpolation buffer.
- **Latency simulation:** every inbound/outbound message is delayed by the configurable `SIMULATED_LATENCY_MS` (default 200 ms). Override via environment variable to tighten or loosen the constraint.
- **Lobby management:** when player count ≥ 2, phase flips to `running`, scores reset, and coins spawn (max 5 simultaneously). Dropping below 2 players clears coins and returns to the lobby.
- **Security:** clients may only send normalized movement vectors. All collisions and scoring happen server-side.

### Client (`client/src`)

- **Rendering:** `<canvas>` draws the arena, remote players, and coins with gradients + accessible colors.
- **Hook:** `useGameClient` manages the WebSocket lifecycle, keyboard intents, interpolation buffers, and lobby state.
- **Interpolation:** each player stores a ring buffer of timestamped positions. The renderer samples ~220 ms in the past to guarantee two surrounding snapshots, then lerps for smooth motion.
- **Latency telemetry:** the server still enforces the config-driven 200 ms delay, but it also responds to client "ping" probes. The client hook smooths those RTT readings into a live server-to-client latency indicator in the UI so you can see the real transport cost on top of the simulated delay.
- **Accessibility:** semantic panels, aria labels, focus-visible inputs, responsive layout, and overlays communicating lobby/disconnected states.

## Testing Tips

1. Start the server locally, run the client, and open two browser windows.
2. Move each player; observe that remote motion stays smooth despite the artificial latency (verify via devtools throttling if desired).
3. Collect coins and watch the authoritative score updates in both scoreboards.
4. Close a tab to ensure the lobby overlay returns + players get reset.

## Video Submission Reminder

Per the brief, capture an **unlisted video** showing:

1. Two clients side-by-side in the running UI.
2. Smooth motion (interpolation) despite the latency label showing ~200 ms.
3. Authoritative scoring: one player collects a coin, both UIs reflect the new score immediately.

## Reasonable Assumptions Called Out

- World bounds fixed at 960 × 540; avatars/clamped to keep gameplay readable.
- Auto-start once *at least* two players connect; additional spectators can join mid-round and instantly participate.
- Scores reset at the start of every match to keep rounds fair after the lobby fills.

Feel free to extend the rule-set (e.g., add sound, tweak tick rates, or deploy the server) as long as the authoritative + latency constraints remain intact.
