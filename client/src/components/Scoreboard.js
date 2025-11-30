import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
var statusLabel = {
    connecting: 'Connecting...',
    waiting: 'Connected',
    running: 'In Match',
    disconnected: 'Disconnected',
};
export function Scoreboard(_a) {
    var _b;
    var players = _a.players, lobby = _a.lobby, phase = _a.phase, countdownMs = _a.countdownMs, matchRemainingMs = _a.matchRemainingMs, result = _a.result, latencyMs = _a.latencyMs, serverLatencyMs = _a.serverLatencyMs, hasLiveLatency = _a.hasLiveLatency, liveLatencyUpdatedAt = _a.liveLatencyUpdatedAt, status = _a.status;
    var latencyDisplay = hasLiveLatency && latencyMs !== null ? "".concat(latencyMs, " ms") : 'Measuring…';
    var latencyHint = hasLiveLatency
        ? "Sampled at ".concat(formatTimestamp(liveLatencyUpdatedAt))
        : "Server sim delay ".concat(serverLatencyMs, " ms");
    var phaseLabel = getPhaseLabel(phase);
    var phaseSubtext = getPhaseSubtext(phase, lobby, result, countdownMs, matchRemainingMs);
    var winnerNames = (_b = result === null || result === void 0 ? void 0 : result.winners.map(function (winner) { return winner.name; }).join(' & ')) !== null && _b !== void 0 ? _b : '';
    return (_jsxs("aside", { className: "scoreboard", "aria-label": "Scoreboard and status panel", children: [_jsxs("div", { className: "scoreboard__status", children: [_jsxs("div", { children: [_jsx("p", { className: "scoreboard__eyebrow", children: "Session" }), _jsx("p", { className: "scoreboard__status-text status-".concat(status), children: statusLabel[status] })] }), _jsxs("div", { children: [_jsx("p", { className: "scoreboard__eyebrow", children: "Phase" }), _jsx("p", { className: "scoreboard__status-text", children: phaseLabel }), _jsx("p", { className: "scoreboard__subtext", children: phaseSubtext })] }), _jsxs("div", { children: [_jsx("p", { className: "scoreboard__eyebrow", children: "Server to client latency" }), _jsx("p", { className: "scoreboard__status-text", children: latencyDisplay }), _jsx("p", { className: "scoreboard__subtext", children: latencyHint })] })] }), phase === 'gameover' && result && (_jsxs("div", { className: "scoreboard__result", role: "status", children: [_jsx("p", { className: "scoreboard__eyebrow", children: result.isTie ? 'Top Pilots' : 'Champion' }), _jsx("p", { className: "scoreboard__status-text", children: winnerNames }), _jsxs("p", { className: "scoreboard__subtext", children: ["Score ", result.topScore] })] })), _jsxs("div", { className: "scoreboard__lobby", "aria-live": "polite", children: [_jsx("p", { className: "scoreboard__eyebrow", children: "Lobby" }), _jsxs("p", { children: [lobby.connectedPlayers, "/", lobby.requiredPlayers, " players ready"] })] }), _jsxs("ul", { className: "scoreboard__list", children: [players.map(function (player) { return (_jsx("li", { className: player.isSelf ? 'is-self' : '', children: _jsxs("div", { className: "player-pill", style: { borderColor: player.color }, children: [_jsx("span", { className: "player-pill__name", children: player.name }), _jsx("span", { className: "player-pill__score", "aria-label": "".concat(player.name, " score"), children: player.score })] }) }, player.id)); }), players.length === 0 && _jsx("li", { className: "scoreboard__placeholder", children: "Waiting for server data..." })] }), _jsxs("div", { className: "scoreboard__controls", children: [_jsx("p", { className: "scoreboard__eyebrow", children: "Controls" }), _jsx("p", { children: "WASD / Arrow Keys \u00B7 Collect coins and weave through the neon maze walls." })] })] }));
}
function formatTimestamp(timestamp) {
    if (!timestamp) {
        return 'N/A';
    }
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}
function getPhaseSubtext(phase, lobby, result, countdownMs, matchRemainingMs) {
    switch (phase) {
        case 'waiting': {
            var missing = Math.max(lobby.requiredPlayers - lobby.connectedPlayers, 0);
            return missing === 0 ? 'Ready to start' : "".concat(missing, " more to launch");
        }
        case 'countdown':
            return countdownMs ? "Starting in ".concat(Math.ceil(countdownMs / 1000), "...") : 'Preparing arena';
        case 'running':
            return matchRemainingMs !== null
                ? "".concat(Math.ceil(matchRemainingMs / 1000), "s left to collect")
                : 'Collect coins to win';
        case 'gameover':
            return result && result.winners.length > 0 ? "".concat(result.isTie ? 'Tie at' : 'Top score', " ").concat(result.topScore) : 'Round complete';
        default:
            return '';
    }
}
function getPhaseLabel(phase) {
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
