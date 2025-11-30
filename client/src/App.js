import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { GameCanvas } from './components/GameCanvas';
import { Scoreboard } from './components/Scoreboard';
import { LobbyOverlay } from './components/LobbyOverlay';
import { useGameClient } from './hooks/useGameClient';
import { useGameAudio } from './hooks/useGameAudio';
function useDefaultName() {
    return useMemo(function () { return "Pilot-".concat(Math.floor(Math.random() * 900 + 100)); }, []);
}
export default function App() {
    var defaultName = useDefaultName();
    var _a = useState(defaultName), name = _a[0], setName = _a[1];
    var _b = useState(false), hasJoined = _b[0], setHasJoined = _b[1];
    return (_jsxs("main", { className: "app-shell", children: [_jsx("header", { className: "shell-header", children: _jsxs("div", { children: [_jsx("p", { className: "eyebrow", children: "Associate Test \u00B7 Multiplayer" }), _jsx("h1", { children: "Coin Collector Arena" }), _jsx("p", { className: "lede", children: "Join the lobby on two tabs to watch the interpolation and latency handling in action." })] }) }), hasJoined ? (_jsx(GameSurface, { playerName: name, onLeave: function () { return setHasJoined(false); } })) : (_jsx(JoinPanel, { name: name, onNameChange: function (value) { return setName(value); }, onJoin: function () { return setHasJoined(true); } }))] }));
}
function JoinPanel(_a) {
    var name = _a.name, onNameChange = _a.onNameChange, onJoin = _a.onJoin;
    return (_jsxs("section", { className: "join-panel", children: [_jsx("label", { htmlFor: "display-name", children: "Display name" }), _jsx("input", { id: "display-name", value: name, onChange: function (event) { return onNameChange(event.target.value); }, placeholder: "Pilot name", maxLength: 16 }), _jsx("button", { type: "button", onClick: onJoin, className: "primary", children: "Join Lobby" }), _jsx("p", { className: "helper-text", children: "Open two windows, join in both, and the round will begin automatically." })] }));
}
function GameSurface(_a) {
    var playerName = _a.playerName, onLeave = _a.onLeave;
    var game = useGameClient(playerName);
    useGameAudio({
        phase: game.phase,
        countdownMs: game.countdownMs,
        players: game.players,
        selfId: game.playerId,
        result: game.result,
    });
    return (_jsxs("section", { className: "game-surface", children: [_jsxs("div", { className: "board", children: [_jsx(GameCanvas, { players: game.players, coins: game.coins, world: game.world, phase: game.phase, countdownMs: game.countdownMs, matchRemainingMs: game.matchRemainingMs, result: game.result }), _jsx(LobbyOverlay, { phase: game.phase, status: game.status, lobby: game.lobby, countdownMs: game.countdownMs, result: game.result })] }), _jsxs("aside", { children: [_jsx(Scoreboard, { players: game.players, lobby: game.lobby, phase: game.phase, countdownMs: game.countdownMs, matchRemainingMs: game.matchRemainingMs, result: game.result, latencyMs: game.latencyMs, serverLatencyMs: game.serverLatencyMs, hasLiveLatency: game.hasLiveLatency, liveLatencyUpdatedAt: game.liveLatencyUpdatedAt, status: game.status }), _jsxs("div", { className: "actions", children: [_jsx("button", { type: "button", onClick: game.reconnect, className: "ghost", children: "Reconnect" }), _jsx("button", { type: "button", onClick: onLeave, className: "ghost", children: "Change name" })] })] })] }));
}
