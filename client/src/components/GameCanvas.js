import { jsx as _jsx } from "react/jsx-runtime";
import { useEffect, useRef } from 'react';
var coinImage = createSprite('/coin.svg');
var playerOneImage = createSprite('/Player1.svg');
var playerTwoImage = createSprite('/player2.svg');
export function GameCanvas(_a) {
    var players = _a.players, coins = _a.coins, world = _a.world, phase = _a.phase, countdownMs = _a.countdownMs, matchRemainingMs = _a.matchRemainingMs, result = _a.result;
    var canvasRef = useRef(null);
    useEffect(function () {
        var canvas = canvasRef.current;
        if (!canvas) {
            return;
        }
        canvas.width = world.width;
        canvas.height = world.height;
    }, [world.width, world.height]);
    useEffect(function () {
        var canvas = canvasRef.current;
        if (!canvas) {
            return;
        }
        var ctx = canvas.getContext('2d');
        if (!ctx) {
            return;
        }
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        var now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        var seconds = now / 1000;
        drawBackground(ctx, world, seconds);
        drawWalls(ctx, world, seconds);
        drawCoins(ctx, coins, world.coinRadius, seconds);
        drawPlayers(ctx, players, world.playerRadius, seconds);
        if (phase === 'waiting') {
            drawOverlay(ctx, world, 'Waiting for players...', 'Two pilots required to launch');
        }
        else if (phase === 'countdown') {
            drawCountdownOverlay(ctx, world, countdownMs);
        }
        else if (phase === 'gameover') {
            drawGameOverOverlay(ctx, world, result);
        }
    }, [players, coins, world, phase, countdownMs, matchRemainingMs, result]);
    return (_jsx("div", { className: "canvas-shell", role: "presentation", children: _jsx("canvas", { ref: canvasRef, "aria-label": "Coin Collector Arena" }) }));
}
function drawBackground(ctx, world, time) {
    var gradient = ctx.createLinearGradient(0, 0, world.width, world.height);
    gradient.addColorStop(0, '#0f172a');
    gradient.addColorStop(1, '#111827');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, world.width, world.height);
    var pulse = (Math.sin(time * 0.4) + 1) / 2;
    ctx.strokeStyle = "rgba(255,255,255,".concat(0.04 + pulse * 0.04, ")");
    ctx.lineWidth = 1;
    var spacing = 60;
    for (var x = 0; x <= world.width; x += spacing) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, world.height);
        ctx.stroke();
    }
    for (var y = 0; y <= world.height; y += spacing) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(world.width, y);
        ctx.stroke();
    }
}
function drawWalls(ctx, world, time) {
    world.walls.forEach(function (wall, index) {
        var pulse = (Math.sin(time * 1.4 + index) + 1) / 2;
        var gradient = ctx.createLinearGradient(wall.x, wall.y, wall.x + wall.width, wall.y + wall.height);
        gradient.addColorStop(0, 'rgba(10, 15, 30, 0.95)');
        gradient.addColorStop(1, 'rgba(2, 6, 23, 0.95)');
        ctx.fillStyle = gradient;
        ctx.fillRect(wall.x, wall.y, wall.width, wall.height);
        drawWallPattern(ctx, wall, pulse);
        ctx.lineWidth = 2;
        ctx.strokeStyle = "rgba(58, 171, 233, ".concat(0.15 + pulse * 0.25, ")");
        ctx.strokeRect(wall.x - 1, wall.y - 1, wall.width + 2, wall.height + 2);
        ctx.save();
        ctx.globalAlpha = 0.2 + pulse * 0.1;
        ctx.strokeStyle = "rgba(14, 165, 233, ".concat(0.2 + pulse * 0.2, ")");
        ctx.setLineDash([14, 10]);
        ctx.strokeRect(wall.x + 4, wall.y + 4, wall.width - 8, wall.height - 8);
        ctx.restore();
    });
}
function drawWallPattern(ctx, wall, pulse) {
    var spacing = 12;
    ctx.save();
    ctx.beginPath();
    ctx.rect(wall.x, wall.y, wall.width, wall.height);
    ctx.clip();
    ctx.strokeStyle = "rgba(148, 163, 184, ".concat(0.05 + pulse * 0.05, ")");
    ctx.lineWidth = 1;
    for (var x = wall.x - wall.height; x < wall.x + wall.width + wall.height; x += spacing) {
        ctx.beginPath();
        ctx.moveTo(x, wall.y);
        ctx.lineTo(x + wall.height, wall.y + wall.height);
        ctx.stroke();
    }
    ctx.strokeStyle = "rgba(56, 189, 248, ".concat(0.05 + pulse * 0.08, ")");
    for (var x = wall.x; x < wall.x + wall.width + wall.height; x += spacing) {
        ctx.beginPath();
        ctx.moveTo(x, wall.y + wall.height);
        ctx.lineTo(x - wall.height, wall.y);
        ctx.stroke();
    }
    ctx.restore();
}
function drawCoins(ctx, coins, radius, time) {
    coins.forEach(function (coin, index) {
        var center = coin.position;
        var rotation = (time * 2 + index * 0.35) % (Math.PI * 2);
        var scale = 1 + Math.sin(time * 2 + index) * 0.06;
        if (coinImage.complete) {
            drawSprite(ctx, coinImage, center.x, center.y, radius * 2 * scale, rotation);
        }
        else {
            var gradient = ctx.createRadialGradient(center.x, center.y, radius * 0.2, center.x, center.y, radius);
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
function drawPlayers(ctx, players, radius, time) {
    players.forEach(function (player, index) {
        var bob = Math.sin(time * 3 + index) * 4;
        var sprite = player.isSelf ? playerOneImage : playerTwoImage;
        var spriteY = player.position.y + bob;
        if (sprite.complete) {
            drawSprite(ctx, sprite, player.position.x, spriteY, radius * 3, 0, player.isSelf);
        }
        else {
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
function drawCountdownOverlay(ctx, world, countdownMs) {
    var seconds = countdownMs ? Math.max(0, Math.ceil(countdownMs / 1000)) : 0;
    var label = seconds > 0 ? "".concat(seconds) : 'GO!';
    drawOverlay(ctx, world, label, 'Engines warming up');
}
function drawGameOverOverlay(ctx, world, result) {
    if (!result || result.winners.length === 0) {
        drawOverlay(ctx, world, 'Game Over', 'No winners this round');
        return;
    }
    var title = result.isTie ? 'Tie Game!' : 'Winner';
    var subtitle = result.isTie
        ? "".concat(result.winners.map(function (winner) { return winner.name; }).join(' & '), " (").concat(result.topScore, ")")
        : "".concat(result.winners[0].name, " scored ").concat(result.topScore);
    drawOverlay(ctx, world, title, subtitle);
}
function drawOverlay(ctx, world, text, subtext) {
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
function drawSprite(ctx, image, x, y, size, rotation, emphasize) {
    if (rotation === void 0) { rotation = 0; }
    if (emphasize === void 0) { emphasize = false; }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    if (emphasize) {
        ctx.shadowColor = 'rgba(248, 250, 252, 0.6)';
        ctx.shadowBlur = 25;
    }
    var width = size;
    var height = size;
    ctx.drawImage(image, -width / 2, -height / 2, width, height);
    ctx.restore();
}
function createSprite(src) {
    var image = new Image();
    image.src = src;
    return image;
}
function drawRoundedRectPath(ctx, x, y, width, height, radius) {
    var r = Math.min(radius, width / 2, height / 2);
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
