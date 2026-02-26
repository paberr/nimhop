/** Inline SVG assets rendered to canvas */

/** Draw a hexagon (Nimiq logo shape) */
export function drawHexagon(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number,
  radius: number,
  fill: string,
  stroke?: string,
): void {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i - Math.PI / 2;
    const x = cx + radius * Math.cos(angle);
    const y = cy + radius * Math.sin(angle);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

/** Draw a coin (smaller hexagon with shimmer) */
export function drawCoin(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number,
  radius: number,
  tick: number,
): void {
  // Pulsing glow
  const pulse = 0.8 + 0.2 * Math.sin(tick * 0.15);
  ctx.save();
  ctx.globalAlpha = pulse;
  drawHexagon(ctx, cx, cy, radius * 1.3, 'rgba(233, 178, 19, 0.3)');
  ctx.restore();
  drawHexagon(ctx, cx, cy, radius, '#E9B213', '#D4A017');
  // N letter
  ctx.fillStyle = '#1F2348';
  ctx.font = `bold ${radius}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', cx, cy + 1);
}

/** Draw player (hexagon with glow effect) */
export function drawPlayer(
  ctx: CanvasRenderingContext2D,
  cx: number, cy: number,
  cellSize: number,
  alive: boolean,
): void {
  const radius = cellSize * 0.4;
  if (alive) {
    // Glow
    ctx.save();
    ctx.shadowColor = '#4A90D9';
    ctx.shadowBlur = 12;
    drawHexagon(ctx, cx, cy, radius, '#1F2348', '#4A90D9');
    ctx.restore();
    // Inner N
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `bold ${radius * 0.9}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', cx, cy + 1);
  } else {
    ctx.globalAlpha = 0.4;
    drawHexagon(ctx, cx, cy, radius, '#555');
    ctx.globalAlpha = 1;
  }
}
