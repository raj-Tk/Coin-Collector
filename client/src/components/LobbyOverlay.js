import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
export function LobbyOverlay(_a) {
    var phase = _a.phase, status = _a.status, lobby = _a.lobby;
    if (status === 'running' && phase === 'running') {
        return null;
    }
    var missingPlayers = Math.max(lobby.requiredPlayers - lobby.connectedPlayers, 0);
    var headline = status === 'disconnected' ? 'Connection lost' : missingPlayers <= 0 ? 'Match ready' : 'Waiting for players';
    var body = status === 'disconnected'
        ? 'Check that the server is still running, then reconnect.'
        : missingPlayers <= 0
            ? 'All players connected. Starting shortly…'
            : "Need ".concat(missingPlayers, " more player").concat(missingPlayers === 1 ? '' : 's', " to begin.");
    return (_jsxs("div", { className: "lobby-overlay", role: "status", "aria-live": "assertive", children: [_jsx("h2", { children: headline }), _jsx("p", { children: body })] }));
}
