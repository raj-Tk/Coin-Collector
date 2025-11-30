var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
var _a, _b, _c;
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
var SERVER_URL = (_c = (_b = (_a = import.meta) === null || _a === void 0 ? void 0 : _a.env) === null || _b === void 0 ? void 0 : _b.VITE_SERVER_URL) !== null && _c !== void 0 ? _c : 'ws://localhost:8080';
var INPUT_RATE = 30;
var INTERPOLATION_DELAY_MS = 220;
var MAX_BUFFER_SIZE = 60;
var DEFAULT_SERVER_LATENCY_MS = 200;
var PING_INTERVAL_MS = 1000;
var LATENCY_SMOOTHING = 0.4;
export function useGameClient(playerName) {
    var _a = useState('connecting'), status = _a[0], setStatus = _a[1];
    var _b = useState('waiting'), phase = _b[0], setPhase = _b[1];
    var _c = useState({ width: 960, height: 540, playerRadius: 16, coinRadius: 18, walls: [] }), world = _c[0], setWorld = _c[1];
    var _d = useState(DEFAULT_SERVER_LATENCY_MS), serverLatencyMs = _d[0], setServerLatencyMs = _d[1];
    var _e = useState(null), liveLatencyMs = _e[0], setLiveLatencyMs = _e[1];
    var _f = useState(null), liveLatencyUpdatedAt = _f[0], setLiveLatencyUpdatedAt = _f[1];
    var _g = useState([]), coins = _g[0], setCoins = _g[1];
    var _h = useState([]), players = _h[0], setPlayers = _h[1];
    var _j = useState({ connectedPlayers: 0, requiredPlayers: 2 }), lobby = _j[0], setLobby = _j[1];
    var _k = useState(null), countdownMs = _k[0], setCountdownMs = _k[1];
    var _l = useState(null), matchRemainingMs = _l[0], setMatchRemainingMs = _l[1];
    var _m = useState(null), result = _m[0], setResult = _m[1];
    var _o = useState(null), playerId = _o[0], setPlayerId = _o[1];
    var socketRef = useRef(null);
    var _p = useState(0), connectionKey = _p[0], setConnectionKey = _p[1];
    var playerIdRef = useRef(null);
    var lastInputRef = useRef({ up: false, down: false, left: false, right: false });
    var inputSeqRef = useRef(0);
    var bufferRef = useRef({});
    var metaRef = useRef(new Map());
    var timeOffsetRef = useRef(null);
    var pendingPingsRef = useRef(new Map());
    var applyPhaseMeta = function (meta) {
        var _a, _b, _c;
        setCountdownMs((_a = meta === null || meta === void 0 ? void 0 : meta.countdownMs) !== null && _a !== void 0 ? _a : null);
        setMatchRemainingMs((_b = meta === null || meta === void 0 ? void 0 : meta.matchRemainingMs) !== null && _b !== void 0 ? _b : null);
        setResult((_c = meta === null || meta === void 0 ? void 0 : meta.result) !== null && _c !== void 0 ? _c : null);
    };
    var reconnect = useCallback(function () {
        setConnectionKey(function (value) { return value + 1; });
        var socket = socketRef.current;
        if (socket && socket.readyState === WebSocket.OPEN) {
            socket.close();
        }
    }, []);
    useEffect(function () {
        var socket = new WebSocket(SERVER_URL);
        socketRef.current = socket;
        setStatus('connecting');
        socket.addEventListener('open', function () {
            setStatus('waiting');
            var joinPayload = JSON.stringify({ type: 'join', name: playerName });
            socket.send(joinPayload);
        });
        socket.addEventListener('message', function (event) {
            try {
                var payload = JSON.parse(event.data);
                handleServerMessage(payload);
            }
            catch (error) {
                console.error('Failed to parse server message', error);
            }
        });
        socket.addEventListener('close', function () {
            setStatus('disconnected');
        });
        socket.addEventListener('error', function (error) {
            console.error('Socket error', error);
            setStatus('disconnected');
        });
        return function () {
            socket.close();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [playerName, connectionKey]);
    useEffect(function () {
        var handleKeyDown = function (event) {
            if (!isMovementKey(event.key)) {
                return;
            }
            event.preventDefault();
            updateInputState(event.key, true);
        };
        var handleKeyUp = function (event) {
            if (!isMovementKey(event.key)) {
                return;
            }
            event.preventDefault();
            updateInputState(event.key, false);
        };
        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);
        return function () {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
            lastInputRef.current = { up: false, down: false, left: false, right: false };
        };
    }, []);
    useEffect(function () {
        if (!socketRef.current) {
            return;
        }
        var interval = window.setInterval(function () {
            sendInput();
        }, 1000 / INPUT_RATE);
        return function () { return window.clearInterval(interval); };
    }, []);
    var buildRenderablePlayers = useCallback(function (targetServerTime) {
        var snapshots = [];
        metaRef.current.forEach(function (meta) {
            var _a, _b;
            var buffer = (_a = bufferRef.current[meta.id]) !== null && _a !== void 0 ? _a : [];
            var position = (_b = interpolate(buffer, targetServerTime)) !== null && _b !== void 0 ? _b : meta.lastPosition;
            snapshots.push({
                id: meta.id,
                name: meta.name,
                color: meta.color,
                score: meta.score,
                position: position,
                isSelf: meta.id === playerIdRef.current,
            });
        });
        return snapshots.sort(function (a, b) { return b.score - a.score; });
    }, []);
    useEffect(function () {
        var animationFrame;
        var render = function () {
            var targetServerTime = getTargetServerTime(timeOffsetRef.current);
            var renderablePlayers = buildRenderablePlayers(targetServerTime);
            setPlayers(renderablePlayers);
            animationFrame = requestAnimationFrame(render);
        };
        animationFrame = requestAnimationFrame(render);
        return function () { return cancelAnimationFrame(animationFrame); };
    }, [buildRenderablePlayers]);
    var handleServerMessage = function (payload) {
        switch (payload.type) {
            case 'welcome':
                playerIdRef.current = payload.playerId;
                setPlayerId(payload.playerId);
                setWorld(payload.world);
                setPhase(payload.phase);
                setStatus(payload.phase === 'running' ? 'running' : 'waiting');
                applyPhaseMeta();
                setServerLatencyMs(payload.latencyMs);
                break;
            case 'lobby':
                setPhase(payload.phase);
                setLobby({ connectedPlayers: payload.connectedPlayers, requiredPlayers: payload.requiredPlayers });
                setStatus(payload.phase === 'running' ? 'running' : 'waiting');
                applyPhaseMeta(payload);
                break;
            case 'state':
                ingestState(payload);
                applyPhaseMeta(payload);
                break;
            case 'pong':
                handlePong(payload);
                break;
            default:
                break;
        }
    };
    var ingestState = function (state) {
        setPhase(state.phase);
        setStatus(state.phase === 'running' ? 'running' : 'waiting');
        setCoins(state.coins);
        if (timeOffsetRef.current === null) {
            timeOffsetRef.current = Date.now() - state.serverTime;
        }
        else {
            var instantOffset = Date.now() - state.serverTime;
            timeOffsetRef.current = lerp(timeOffsetRef.current, instantOffset, 0.1);
        }
        var nextMeta = new Map();
        var seenIds = new Set();
        state.players.forEach(function (player) {
            var _a;
            var frames = (_a = bufferRef.current[player.id]) !== null && _a !== void 0 ? _a : [];
            frames.push({ timestamp: state.serverTime, position: player.position });
            if (frames.length > MAX_BUFFER_SIZE) {
                frames.shift();
            }
            bufferRef.current[player.id] = frames;
            nextMeta.set(player.id, {
                id: player.id,
                name: player.name,
                color: player.color,
                score: player.score,
                lastPosition: player.position,
            });
            seenIds.add(player.id);
        });
        // Clean up buffers for disconnected players
        Object.keys(bufferRef.current).forEach(function (id) {
            if (!seenIds.has(id)) {
                delete bufferRef.current[id];
            }
        });
        metaRef.current = nextMeta;
    };
    var sendInput = function () {
        var socket = socketRef.current;
        if (!socket || socket.readyState !== WebSocket.OPEN || !playerIdRef.current) {
            return;
        }
        var payload = {
            type: 'input',
            sequence: ++inputSeqRef.current,
            input: movementVector(lastInputRef.current),
        };
        socket.send(JSON.stringify(payload));
    };
    useEffect(function () {
        var interval = window.setInterval(function () {
            var socket = socketRef.current;
            if (!socket || socket.readyState !== WebSocket.OPEN) {
                return;
            }
            var stamp = performance.now();
            pendingPingsRef.current.set(stamp, stamp);
            socket.send(JSON.stringify({ type: 'ping', clientSentTime: stamp }));
            if (pendingPingsRef.current.size > 5) {
                var first = pendingPingsRef.current.keys().next().value;
                if (typeof first === 'number') {
                    pendingPingsRef.current.delete(first);
                }
            }
        }, PING_INTERVAL_MS);
        return function () { return window.clearInterval(interval); };
    }, []);
    var handlePong = function (payload) {
        var started = pendingPingsRef.current.get(payload.clientSentTime);
        if (started === undefined) {
            return;
        }
        pendingPingsRef.current.delete(payload.clientSentTime);
        var rtt = performance.now() - started;
        var oneWay = Math.max(Math.round(rtt / 2), 0);
        setLiveLatencyMs(function (prev) {
            if (prev === null) {
                return oneWay;
            }
            return Math.round(lerp(prev, oneWay, LATENCY_SMOOTHING));
        });
        setLiveLatencyUpdatedAt(Date.now());
    };
    var updateInputState = function (key, pressed) {
        var _a;
        var mapped = mapKeyToDirection(key);
        if (!mapped) {
            return;
        }
        if (lastInputRef.current[mapped] === pressed) {
            return;
        }
        lastInputRef.current = __assign(__assign({}, lastInputRef.current), (_a = {}, _a[mapped] = pressed, _a));
    };
    var hasLiveLatency = liveLatencyMs !== null;
    return useMemo(function () { return ({
        players: players,
        coins: coins,
        world: world,
        phase: phase,
        lobby: lobby,
        countdownMs: countdownMs,
        matchRemainingMs: matchRemainingMs,
        result: result,
        latencyMs: liveLatencyMs,
        serverLatencyMs: serverLatencyMs,
        hasLiveLatency: hasLiveLatency,
        liveLatencyUpdatedAt: liveLatencyUpdatedAt,
        status: status,
        playerId: playerId,
        reconnect: reconnect,
    }); }, [
        players,
        coins,
        world,
        phase,
        lobby,
        countdownMs,
        matchRemainingMs,
        result,
        serverLatencyMs,
        liveLatencyMs,
        hasLiveLatency,
        liveLatencyUpdatedAt,
        status,
        playerId,
        reconnect,
    ]);
}
function isMovementKey(key) {
    return ['w', 'a', 's', 'd', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key);
}
function mapKeyToDirection(key) {
    switch (key) {
        case 'w':
        case 'ArrowUp':
            return 'up';
        case 's':
        case 'ArrowDown':
            return 'down';
        case 'a':
        case 'ArrowLeft':
            return 'left';
        case 'd':
        case 'ArrowRight':
            return 'right';
        default:
            return null;
    }
}
var lastInputTemplate = { up: false, down: false, left: false, right: false };
function movementVector(input) {
    var horizontal = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    var vertical = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    var magnitude = Math.hypot(horizontal, vertical);
    if (magnitude > 1e-5 && magnitude > 1) {
        return { x: horizontal / magnitude, y: vertical / magnitude };
    }
    return { x: horizontal, y: vertical };
}
function getTargetServerTime(offset) {
    var clientNow = Date.now();
    if (offset === null) {
        return clientNow - INTERPOLATION_DELAY_MS;
    }
    return clientNow - offset - INTERPOLATION_DELAY_MS;
}
function interpolate(buffer, targetTime) {
    if (buffer.length === 0) {
        return null;
    }
    if (buffer.length === 1 || targetTime <= buffer[0].timestamp) {
        return buffer[0].position;
    }
    for (var i = 0; i < buffer.length - 1; i += 1) {
        var current = buffer[i];
        var next = buffer[i + 1];
        if (targetTime >= current.timestamp && targetTime <= next.timestamp) {
            var t = (targetTime - current.timestamp) / (next.timestamp - current.timestamp || 1);
            return {
                x: lerp(current.position.x, next.position.x, t),
                y: lerp(current.position.y, next.position.y, t),
            };
        }
    }
    return buffer[buffer.length - 1].position;
}
function lerp(a, b, t) {
    return a + (b - a) * Math.min(Math.max(t, 0), 1);
}
