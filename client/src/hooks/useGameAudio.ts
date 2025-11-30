import { useEffect, useRef, type MutableRefObject } from 'react';
import type { MatchResult, Phase, PlayerSnapshot } from '../types';

interface UseGameAudioArgs {
  phase: Phase;
  countdownMs: number | null;
  players: PlayerSnapshot[];
  selfId: string | null;
  result: MatchResult | null;
}

export function useGameAudio({ phase, countdownMs, players, selfId, result }: UseGameAudioArgs) {
  const audioCtxRef = useRef<AudioContext | null>(null);
  const countdownBucketRef = useRef<number | null>(null);
  const phaseRef = useRef<Phase>('waiting');
  const scoreRef = useRef<number>(0);

  useEffect(() => {
    if (phase === 'countdown' && countdownMs !== null) {
      const bucket = Math.max(0, Math.ceil(countdownMs / 1000));
      if (bucket !== countdownBucketRef.current) {
        playTone(audioCtxRef, 480 + bucket * 60, 0.12, 'square', 0.18);
        countdownBucketRef.current = bucket;
      }
    } else {
      countdownBucketRef.current = null;
    }
  }, [phase, countdownMs]);

  useEffect(() => {
    const me = players.find((player) => player.id === selfId);
    const currentScore = me?.score ?? 0;
    if (currentScore > scoreRef.current) {
      playTone(audioCtxRef, 760, 0.2, 'triangle', 0.2);
    }
    scoreRef.current = currentScore;
  }, [players, selfId]);

  useEffect(() => {
    if (phaseRef.current === 'countdown' && phase === 'running') {
      playTone(audioCtxRef, 840, 0.3, 'sawtooth', 0.25);
    }
    if (phaseRef.current === 'running' && phase === 'gameover') {
      const didWin = result?.winners.some((winner) => winner.id === selfId) ?? false;
      if (didWin) {
        playTone(audioCtxRef, 920, 0.45, 'triangle', 0.28);
        playTone(audioCtxRef, 1220, 0.35, 'triangle', 0.2);
      } else {
        playTone(audioCtxRef, 320, 0.4, 'sine', 0.2);
      }
    }
    phaseRef.current = phase;
  }, [phase, result, selfId]);
}

function playTone(
  audioCtxRef: MutableRefObject<AudioContext | null>,
  frequency: number,
  duration: number,
  type: OscillatorType,
  volume = 0.15,
) {
  if (typeof window === 'undefined') {
    return;
  }
  const ctx = getAudioContext(audioCtxRef);
  if (!ctx) {
    return;
  }
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  gain.gain.value = volume;
  const now = ctx.currentTime;
  oscillator.start(now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  oscillator.stop(now + duration);
}

function getAudioContext(ref: MutableRefObject<AudioContext | null>) {
  if (ref.current) {
    if (ref.current.state === 'suspended') {
      ref.current.resume();
    }
    return ref.current;
  }
  const AudioCtor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) {
    return null;
  }
  ref.current = new AudioCtor();
  return ref.current;
}
