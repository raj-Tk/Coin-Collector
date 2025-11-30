import { useEffect, useRef } from 'react';
import type { CoinSnapshot, Phase, PlayerSnapshot, WorldStateMeta } from '../types';

interface GameCanvasProps {
  players: PlayerSnapshot[];
  coins: CoinSnapshot[];
  world: WorldStateMeta;
  phase: Phase;
}

export function GameCanvas({ players, coins, world, phase }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    canvas.width = world.width;
    canvas.height = world.height;
  }, [world.width, world.height]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBackground(ctx, world);
    drawCoins(ctx, coins, world.coinRadius);
    drawPlayers(ctx, players, world.playerRadius);

    if (phase === 'waiting') {
      drawOverlay(ctx, world, 'Waiting for players...');
    }
  }, [players, coins, world, phase]);

  return (
    <div className="canvas-shell" role="presentation">
      <canvas ref={canvasRef} aria-label="Coin Collector Arena" />
    </div>
  );
}

function drawBackground(ctx: CanvasRenderingContext2D, world: WorldStateMeta) {
  const gradient = ctx.createLinearGradient(0, 0, world.width, world.height);
  gradient.addColorStop(0, '#0f172a');
  gradient.addColorStop(1, '#111827');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, world.width, world.height);

  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 1;
  const spacing = 60;

  for (let x = 0; x <= world.width; x += spacing) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, world.height);
    ctx.stroke();
  }
  for (let y = 0; y <= world.height; y += spacing) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(world.width, y);
    ctx.stroke();
  }
}

function drawCoins(ctx: CanvasRenderingContext2D, coins: CoinSnapshot[], radius: number) {
  coins.forEach((coin) => {
    const center = coin.position;
    const outerGradient = ctx.createRadialGradient(center.x, center.y, radius * 0.2, center.x, center.y, radius);
    outerGradient.addColorStop(0, '#facc15');
    outerGradient.addColorStop(1, '#a16207');
    ctx.fillStyle = outerGradient;
    ctx.beginPath();
    ctx.arc(center.x, center.y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2;
    ctx.stroke();
  });
}

function drawPlayers(ctx: CanvasRenderingContext2D, players: PlayerSnapshot[], radius: number) {
  players.forEach((player) => {
    ctx.fillStyle = player.color;
    ctx.beginPath();
    ctx.arc(player.position.x, player.position.y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = player.isSelf ? 4 : 2;
    ctx.strokeStyle = player.isSelf ? '#f8fafc' : 'rgba(248, 250, 252, 0.6)';
    ctx.stroke();

    ctx.font = '600 14px Inter, system-ui';
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.fillText(player.name, player.position.x, player.position.y - radius - 10);
  });
}

function drawOverlay(ctx: CanvasRenderingContext2D, world: WorldStateMeta, text: string) {
  ctx.fillStyle = 'rgba(2, 6, 23, 0.4)';
  ctx.fillRect(0, 0, world.width, world.height);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 20px Inter, system-ui';
  ctx.textAlign = 'center';
  ctx.fillText(text, world.width / 2, world.height / 2);
}
