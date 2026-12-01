// gardener.js — Pip the gardener: sprite drawing, can-raise animation,
// the watering-can cursor and the bug net cursor, plus the well.
// Pip always holds the can; with the Water tool active the can is raised
// and the mouse cursor itself becomes a watering can.

export function drawPip(ctx, x, y, opts = {}) {
  const raised = !!opts.canRaised;
  const bob = opts.bob || 0;
  const s = opts.scale || 1;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(s, s);

  // Shadow.
  ctx.fillStyle = 'rgba(60, 40, 20, 0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 26, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs / boots.
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(-11, 8, 9, 16);
  ctx.fillRect(2, 8, 9, 16);
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(-12, 22, 11, 5);
  ctx.fillRect(1, 22, 11, 5);

  // Apron body (green overalls).
  ctx.fillStyle = '#4d9e3f';
  ctx.beginPath();
  ctx.moveTo(-13, -8);
  ctx.lineTo(13, -8);
  ctx.lineTo(11, 12);
  ctx.lineTo(-11, 12);
  ctx.closePath();
  ctx.fill();
  // Shirt sleeves.
  ctx.fillStyle = '#fdf3d0';
  ctx.beginPath();
  ctx.arc(-14, -2, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(14, -2, 6, 0, Math.PI * 2);
  ctx.fill();

  // Head.
  ctx.fillStyle = '#f6c89f';
  ctx.beginPath();
  ctx.arc(0, -18, 11, 0, Math.PI * 2);
  ctx.fill();
  // Eyes + smile.
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath();
  ctx.arc(-4, -19, 1.4, 0, Math.PI * 2);
  ctx.arc(4, -19, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, -15, 4, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  // Straw hat.
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath();
  ctx.ellipse(0, -24, 17, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -26, 9, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = '#b8933a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, -26, 9, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();

  // Watering can in hand (right side). Raised + tilted when watering.
  const canX = 16;
  const canY = raised ? -14 : 2;
  const tilt = raised ? -0.7 : -0.15;
  ctx.save();
  ctx.translate(canX, canY);
  ctx.rotate(tilt);
  ctx.fillStyle = '#7fa8c9';
  ctx.fillRect(-8, -6, 16, 14);
  ctx.fillStyle = '#6b97b8';
  ctx.fillRect(-8, -6, 16, 4);
  // Spout.
  ctx.strokeStyle = '#7fa8c9';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(8, -2);
  ctx.lineTo(16, -8);
  ctx.stroke();
  // Rose head.
  ctx.fillStyle = '#5d8a94';
  ctx.beginPath();
  ctx.arc(17, -9, 3.5, 0, Math.PI * 2);
  ctx.fill();
  // Handle.
  ctx.strokeStyle = '#5d7f92';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(-8, 1, 6, Math.PI * 0.6, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

// The mouse cursor itself as a watering can (drawn at the pointer when
// the Water tool is active and the canvas cursor is hidden).
export function drawCanCursor(ctx, x, y, tilt = -0.5) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 20, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7fa8c9';
  ctx.fillRect(-14, -10, 28, 22);
  ctx.fillStyle = '#6b97b8';
  ctx.fillRect(-14, -10, 28, 6);
  ctx.strokeStyle = '#7fa8c9';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(14, -4);
  ctx.lineTo(28, -14);
  ctx.stroke();
  ctx.fillStyle = '#5d8a94';
  ctx.beginPath();
  ctx.arc(30, -15, 5, 0, Math.PI * 2);
  ctx.fill();
  // Droplets falling from the rose.
  ctx.fillStyle = '#7fc4e8';
  for (const [dx, dy, r] of [[26, -4, 2.5], [31, 2, 2], [24, 8, 2.5], [33, 10, 2]]) {
    ctx.beginPath();
    ctx.arc(dx, dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Bug-net cursor for the autumn shot and the Net tool.
export function drawNetCursor(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#8a6a3b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-14, 14);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.strokeStyle = '#c9a35a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(6, -6, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(120, 90, 40, 0.5)';
  ctx.lineWidth = 1;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(6 - 12, -6 + i * 5);
    ctx.lineTo(6 + 12, -6 + i * 5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(6 + i * 5, -6 - 12);
    ctx.lineTo(6 + i * 5, -6 + 12);
    ctx.stroke();
  }
  ctx.restore();
}

// The well at the garden edge: the can refills here, water is unlimited.
export function drawWell(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  // Stone base.
  ctx.fillStyle = '#9a9a92';
  ctx.beginPath();
  ctx.ellipse(0, 10, 26, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b5b5ac';
  ctx.fillRect(-26, -12, 52, 22);
  ctx.fillStyle = '#8a8a82';
  ctx.fillRect(-26, 4, 52, 6);
  // Dark water inside.
  ctx.fillStyle = '#2e5a6e';
  ctx.beginPath();
  ctx.ellipse(0, -10, 20, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7fc4e8';
  ctx.beginPath();
  ctx.ellipse(-4, -11, 8, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Roof posts + little roof.
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(-24, -34, 4, 24);
  ctx.fillRect(20, -34, 4, 24);
  ctx.fillStyle = '#b06a28';
  ctx.beginPath();
  ctx.moveTo(-30, -32);
  ctx.lineTo(0, -48);
  ctx.lineTo(30, -32);
  ctx.closePath();
  ctx.fill();
  // Bucket rope.
  ctx.strokeStyle = '#5d4632';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -36);
  ctx.lineTo(0, -12);
  ctx.stroke();
  ctx.fillStyle = '#8a6a3b';
  ctx.fillRect(-6, -14, 12, 7);
  ctx.restore();
}
