import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
export function LobbyOverlay(_a) {
    var phase = _a.phase, status = _a.status, lobby = _a.lobby, countdownMs = _a.countdownMs, result = _a.result;
    if (status === 'running' && phase === 'running') {
        return null;
    }
    var missingPlayers = Math.max(lobby.requiredPlayers - lobby.connectedPlayers, 0);
    var overlay = getOverlayCopy(status, phase, missingPlayers, countdownMs, result);
    return (_jsxs("div", { className: "lobby-overlay phase-".concat(phase), role: "status", "aria-live": "assertive", children: [_jsx("h2", { children: overlay.headline }), _jsx("p", { children: overlay.body })] }));
}
function getOverlayCopy(status, phase, missingPlayers, countdownMs, result) {
    if (status === 'disconnected') {
        return {
            headline: 'Connection lost',
            body: 'Check the server status, then reconnect.',
        };
    }
    if (phase === 'countdown') {
        var seconds = countdownMs ? Math.max(0, Math.ceil(countdownMs / 1000)) : 0;
        return {
            headline: 'Launch countdown',
            body: seconds > 0 ? "".concat(seconds, "...") : 'Go!',
        };
    }
    if (phase === 'gameover') {
        if (result && result.winners.length > 0) {
            var winners = result.winners.map(function (winner) { return winner.name; }).join(' & ');
            return {
                headline: result.isTie ? 'Tie game!' : "".concat(winners, " win"),
                body: "Score ".concat(result.topScore, ". New round soon."),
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
        body: "Need ".concat(missingPlayers, " more pilot").concat(missingPlayers === 1 ? '' : 's', " to begin."),
    };
}
