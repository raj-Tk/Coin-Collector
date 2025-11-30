import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
var statusLabel = {
    connecting: 'Connecting…',
    waiting: 'Lobby',
    running: 'In Match',
    disconnected: 'Disconnected',
};
export function Scoreboard(_a) {
    var players = _a.players, lobby = _a.lobby, clientLatencyMs = _a.clientLatencyMs, serverLatencyMs = _a.serverLatencyMs, status = _a.status;
    return (_jsxs("aside", { className: "scoreboard", "aria-label": "Scoreboard and status panel", children: [_jsxs("div", { className: "scoreboard__status", children: [_jsxs("div", { children: [_jsx("p", { className: "scoreboard__eyebrow", children: "Session" }), _jsx("p", { className: "scoreboard__status-text status-".concat(status), children: statusLabel[status] })] }), _jsxs("div", { children: [_jsx("p", { className: "scoreboard__eyebrow", children: "Client latency" }), _jsxs("p", { className: "scoreboard__status-text", children: [clientLatencyMs, " ms"] }), _jsxs("p", { className: "scoreboard__subtext", children: ["Server sim delay ", serverLatencyMs, " ms"] })] })] }), _jsxs("div", { className: "scoreboard__lobby", "aria-live": "polite", children: [_jsx("p", { className: "scoreboard__eyebrow", children: "Lobby" }), _jsxs("p", { children: [lobby.connectedPlayers, "/", lobby.requiredPlayers, " players ready"] })] }), _jsxs("ul", { className: "scoreboard__list", children: [players.map(function (player) { return (_jsx("li", { className: player.isSelf ? 'is-self' : '', children: _jsxs("div", { className: "player-pill", style: { borderColor: player.color }, children: [_jsx("span", { className: "player-pill__name", children: player.name }), _jsx("span", { className: "player-pill__score", "aria-label": "".concat(player.name, " score"), children: player.score })] }) }, player.id)); }), players.length === 0 && _jsx("li", { className: "scoreboard__placeholder", children: "Waiting for server data\u2026" })] }), _jsxs("div", { className: "scoreboard__controls", children: [_jsx("p", { className: "scoreboard__eyebrow", children: "Controls" }), _jsx("p", { children: "WASD / Arrow Keys \u00B7 Collect every coin you can reach." })] })] }));
}
