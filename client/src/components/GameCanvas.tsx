import { useEffect, useRef } from 'react';
import type { CoinSnapshot, MatchResult, Phase, PlayerSnapshot, WorldStateMeta } from '../types';

interface GameCanvasProps {
  players: PlayerSnapshot[];
  coins: CoinSnapshot[];
  world: WorldStateMeta;
  phase: Phase;
  countdownMs: number | null;
  matchRemainingMs: number | null;
  result: MatchResult | null;
}

const coinImage = createSprite('/coin.svg');
const playerOneImage = createSprite('/Player1.svg');
const playerTwoImage = createSprite('/player2.svg');

export function GameCanvas({ players, coins, world, phase, countdownMs, matchRemainingMs, result }: GameCanvasProps) {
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
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const seconds = now / 1000;
    drawBackground(ctx, world, seconds);
    drawWalls(ctx, world, seconds);
    drawCoins(ctx, coins, world.coinRadius, seconds);
    drawPlayers(ctx, players, world.playerRadius, seconds);

    if (phase === 'waiting') {
      drawOverlay(ctx, world, 'Waiting for players...', 'Two pilots required to launch');
    } else if (phase === 'countdown') {
      drawCountdownOverlay(ctx, world, countdownMs);
    } else if (phase === 'gameover') {
      drawGameOverOverlay(ctx, world, result);
    }
  }, [players, coins, world, phase, countdownMs, matchRemainingMs, result]);

  return (
    <div className="canvas-shell" role="presentation">
      <canvas ref={canvasRef} aria-label="Coin Collector Arena" />
    </div>
  );
}
function drawBackground(ctx: CanvasRenderingContext2D, world: WorldStateMeta, time: number) {
  const gradient = ctx.createLinearGradient(0, 0, world.width, world.height);
  gradient.addColorStop(0, '#0f172a');
  gradient.addColorStop(1, '#111827');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, world.width, world.height);

  const pulse = (Math.sin(time * 0.4) + 1) / 2;
  ctx.strokeStyle = `rgba(255,255,255,${0.04 + pulse * 0.04})`;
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

function drawWalls(ctx: CanvasRenderingContext2D, world: WorldStateMeta, time: number) {
  world.walls.forEach((wall, index) => {
    const pulse = (Math.sin(time * 1.4 + index) + 1) / 2;
    const gradient = ctx.createLinearGradient(wall.x, wall.y, wall.x + wall.width, wall.y + wall.height);
    gradient.addColorStop(0, 'rgba(10, 15, 30, 0.95)');
    gradient.addColorStop(1, 'rgba(2, 6, 23, 0.95)');
    ctx.fillStyle = gradient;
    ctx.fillRect(wall.x, wall.y, wall.width, wall.height);

    drawWallPattern(ctx, wall, pulse);

    ctx.lineWidth = 2;
    ctx.strokeStyle = `rgba(58, 171, 233, ${0.15 + pulse * 0.25})`;
    ctx.strokeRect(wall.x - 1, wall.y - 1, wall.width + 2, wall.height + 2);

    ctx.save();
    ctx.globalAlpha = 0.2 + pulse * 0.1;
    ctx.strokeStyle = `rgba(14, 165, 233, ${0.2 + pulse * 0.2})`;
    ctx.setLineDash([14, 10]);
    ctx.strokeRect(wall.x + 4, wall.y + 4, wall.width - 8, wall.height - 8);
    ctx.restore();
  });
}

function drawWallPattern(ctx: CanvasRenderingContext2D, wall: { x: number; y: number; width: number; height: number }, pulse: number) {
  const spacing = 12;
  ctx.save();
  ctx.beginPath();
  ctx.rect(wall.x, wall.y, wall.width, wall.height);
  ctx.clip();
  ctx.strokeStyle = `rgba(148, 163, 184, ${0.05 + pulse * 0.05})`;
  ctx.lineWidth = 1;
  for (let x = wall.x - wall.height; x < wall.x + wall.width + wall.height; x += spacing) {
    ctx.beginPath();
    ctx.moveTo(x, wall.y);
    ctx.lineTo(x + wall.height, wall.y + wall.height);
    ctx.stroke();
  }
  ctx.strokeStyle = `rgba(56, 189, 248, ${0.05 + pulse * 0.08})`;
  for (let x = wall.x; x < wall.x + wall.width + wall.height; x += spacing) {
    ctx.beginPath();
    ctx.moveTo(x, wall.y + wall.height);
    ctx.lineTo(x - wall.height, wall.y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCoins(ctx: CanvasRenderingContext2D, coins: CoinSnapshot[], radius: number, time: number) {
  coins.forEach((coin, index) => {
    const center = coin.position;
    const rotation = (time * 2 + index * 0.35) % (Math.PI * 2);
    const scale = 1 + Math.sin(time * 2 + index) * 0.06;
    if (coinImage.complete) {
      drawSprite(ctx, coinImage, center.x, center.y, radius * 2 * scale, rotation);
    } else {
      const gradient = ctx.createRadialGradient(center.x, center.y, radius * 0.2, center.x, center.y, radius);
      gradient.addColorStop(0, '#facc15');
      gradient.addColorStop(1, '#a16207');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(center.x, center.y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  });
}

function drawPlayers(ctx: CanvasRenderingContext2D, players: PlayerSnapshot[], radius: number, time: number) {
  players.forEach((player, index) => {
    const bob = Math.sin(time * 3 + index) * 4;
    const sprite = player.isSelf ? playerOneImage : playerTwoImage;
    const spriteY = player.position.y + bob;
    if (sprite.complete) {
      drawSprite(ctx, sprite, player.position.x, spriteY, radius * 3, 0, player.isSelf);
    } else {
      ctx.fillStyle = player.color;
      ctx.beginPath();
      ctx.arc(player.position.x, spriteY, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = player.isSelf ? 4 : 2;
      ctx.strokeStyle = player.isSelf ? '#f8fafc' : 'rgba(248, 250, 252, 0.6)';
      ctx.stroke();
    }

    ctx.font = '600 14px Inter, system-ui';
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.fillText(player.name, player.position.x, spriteY - radius - 10);
  });
}

function drawCountdownOverlay(ctx: CanvasRenderingContext2D, world: WorldStateMeta, countdownMs: number | null) {
  const seconds = countdownMs ? Math.max(0, Math.ceil(countdownMs / 1000)) : 0;
  const label = seconds > 0 ? `${seconds}` : 'GO!';
  drawOverlay(ctx, world, label, 'Engines warming up');
}

function drawGameOverOverlay(ctx: CanvasRenderingContext2D, world: WorldStateMeta, result: MatchResult | null) {
  if (!result || result.winners.length === 0) {
    drawOverlay(ctx, world, 'Game Over', 'No winners this round');
    return;
  }
  const title = result.isTie ? 'Tie Game!' : 'Winner';
  const subtitle = result.isTie
    ? `${result.winners.map((winner) => winner.name).join(' & ')} (${result.topScore})`
    : `${result.winners[0].name} scored ${result.topScore}`;
  drawOverlay(ctx, world, title, subtitle);
}

function drawOverlay(ctx: CanvasRenderingContext2D, world: WorldStateMeta, text: string, subtext?: string) {
  ctx.fillStyle = 'rgba(2, 6, 23, 0.55)';
  ctx.fillRect(0, 0, world.width, world.height);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 64px Inter, system-ui';
  ctx.textAlign = 'center';
  ctx.fillText(text, world.width / 2, world.height / 2);
  if (subtext) {
    ctx.font = '500 20px Inter, system-ui';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(subtext, world.width / 2, world.height / 2 + 36);
  }
}

function drawSprite(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  size: number,
  rotation = 0,
  emphasize = false,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  if (emphasize) {
    ctx.shadowColor = 'rgba(248, 250, 252, 0.6)';
    ctx.shadowBlur = 25;
  }
  const width = size;
  const height = size;
  ctx.drawImage(image, -width / 2, -height / 2, width, height);
  ctx.restore();
}

function createSprite(src: string) {
  const image = new Image();
  image.src = src;
  return image;
}

function drawRoundedRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
