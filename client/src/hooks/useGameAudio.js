import { useEffect, useRef } from 'react';
export function useGameAudio(_a) {
    var phase = _a.phase, countdownMs = _a.countdownMs, players = _a.players, selfId = _a.selfId, result = _a.result;
    var audioCtxRef = useRef(null);
    var countdownBucketRef = useRef(null);
    var phaseRef = useRef('waiting');
    var scoreRef = useRef(0);
    useEffect(function () {
        if (phase === 'countdown' && countdownMs !== null) {
            var bucket = Math.max(0, Math.ceil(countdownMs / 1000));
            if (bucket !== countdownBucketRef.current) {
                playTone(audioCtxRef, 480 + bucket * 60, 0.12, 'square', 0.18);
                countdownBucketRef.current = bucket;
            }
        }
        else {
            countdownBucketRef.current = null;
        }
    }, [phase, countdownMs]);
    useEffect(function () {
        var _a;
        var me = players.find(function (player) { return player.id === selfId; });
        var currentScore = (_a = me === null || me === void 0 ? void 0 : me.score) !== null && _a !== void 0 ? _a : 0;
        if (currentScore > scoreRef.current) {
            playTone(audioCtxRef, 760, 0.2, 'triangle', 0.2);
        }
        scoreRef.current = currentScore;
    }, [players, selfId]);
    useEffect(function () {
        var _a;
        if (phaseRef.current === 'countdown' && phase === 'running') {
            playTone(audioCtxRef, 840, 0.3, 'sawtooth', 0.25);
        }
        if (phaseRef.current === 'running' && phase === 'gameover') {
            var didWin = (_a = result === null || result === void 0 ? void 0 : result.winners.some(function (winner) { return winner.id === selfId; })) !== null && _a !== void 0 ? _a : false;
            if (didWin) {
                playTone(audioCtxRef, 920, 0.45, 'triangle', 0.28);
                playTone(audioCtxRef, 1220, 0.35, 'triangle', 0.2);
            }
            else {
                playTone(audioCtxRef, 320, 0.4, 'sine', 0.2);
            }
        }
        phaseRef.current = phase;
    }, [phase, result, selfId]);
}
function playTone(audioCtxRef, frequency, duration, type, volume) {
    if (volume === void 0) { volume = 0.15; }
    if (typeof window === 'undefined') {
        return;
    }
    var ctx = getAudioContext(audioCtxRef);
    if (!ctx) {
        return;
    }
    var oscillator = ctx.createOscillator();
    var gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    gain.gain.value = volume;
    var now = ctx.currentTime;
    oscillator.start(now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.stop(now + duration);
}
function getAudioContext(ref) {
    if (ref.current) {
        if (ref.current.state === 'suspended') {
            ref.current.resume();
        }
        return ref.current;
    }
    var AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) {
        return null;
    }
    ref.current = new AudioCtor();
    return ref.current;
}
