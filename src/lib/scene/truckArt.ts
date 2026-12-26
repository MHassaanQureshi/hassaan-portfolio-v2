import * as THREE from "three";

/** Pakistani truck art ("phool patti"): the painted trim of the street boards. */
const PAINT = {
  red: "#D0202E",
  green: "#0E8A4A",
  blue: "#1C5FB8",
  sky: "#25B7C9",
  yellow: "#FFC72C",
  orange: "#F47A1F",
  pink: "#EC3E8C",
  white: "#FFF6E6",
  ink: "#0D0F12",
};
const PETALS = [PAINT.pink, PAINT.yellow, PAINT.sky, PAINT.orange];

function disc(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  length: number,
  width: number,
  angle: number,
  color: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(length / 2, -width, length, 0);
  ctx.quadraticCurveTo(length / 2, width, 0, 0);
  ctx.fill();
  ctx.restore();
}

function flower(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  const petals = 8;
  for (let i = 0; i < petals; i++) {
    const angle = (i / petals) * Math.PI * 2;
    disc(ctx, x + Math.cos(angle) * r * 0.62, y + Math.sin(angle) * r * 0.62, r * 0.36, PAINT.white);
    disc(ctx, x + Math.cos(angle) * r * 0.58, y + Math.sin(angle) * r * 0.58, r * 0.28, color);
  }
  disc(ctx, x, y, r * 0.36, color === PAINT.yellow ? PAINT.red : PAINT.yellow);
  disc(ctx, x, y, r * 0.15, PAINT.ink);
}

function diamond(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  const shape = (size: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.lineTo(x + size, y);
    ctx.lineTo(x, y + size);
    ctx.lineTo(x - size, y);
    ctx.fill();
  };
  shape(r, PAINT.white);
  shape(r * 0.76, color);
  disc(ctx, x, y, r * 0.22, PAINT.white);
}

/** Flower-and-diamond trim around the canvas; `band` is its thickness. */
export function paintBorder(ctx: CanvasRenderingContext2D, band: number) {
  const { width, height } = ctx.canvas;
  const strip = (length: number, ground: string) => {
    const count = Math.max(3, Math.round(length / (band * 1.15)) | 1);
    const step = length / count;
    // Scallops reach into the writing area
    for (let i = 0; i < count; i++) {
      const x = (i + 0.5) * step;
      disc(ctx, x, band, step * 0.4, PAINT.yellow);
      disc(ctx, x, band, step * 0.29, PETALS[i % PETALS.length]);
      disc(ctx, x, band + step * 0.12, step * 0.08, PAINT.white);
    }
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, length, band);
    for (let i = 0; i < count; i++) {
      const x = (i + 0.5) * step;
      if (i % 2) flower(ctx, x, band * 0.5, band * 0.38, PETALS[(i >> 1) % PETALS.length]);
      else diamond(ctx, x, band * 0.5, band * 0.34, i % 4 ? PAINT.blue : PAINT.orange);
    }
    ctx.fillStyle = PAINT.yellow;
    ctx.fillRect(0, 0, length, band * 0.08);
    ctx.fillRect(0, band * 0.92, length, band * 0.08);
  };
  const side = (x: number, y: number, angle: number, length: number, ground: string) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    strip(length, ground);
    ctx.restore();
  };
  side(0, 0, 0, width, PAINT.red);
  side(width, height, Math.PI, width, PAINT.red);
  side(width, 0, Math.PI / 2, height, PAINT.green);
  side(0, height, -Math.PI / 2, height, PAINT.green);

  const corner = band * 1.25;
  for (const [x, y] of [
    [0, 0],
    [width - corner, 0],
    [0, height - corner],
    [width - corner, height - corner],
  ]) {
    ctx.fillStyle = PAINT.yellow;
    ctx.fillRect(x, y, corner, corner);
    ctx.fillStyle = PAINT.blue;
    ctx.fillRect(x + band * 0.08, y + band * 0.08, corner - band * 0.16, corner - band * 0.16);
    flower(ctx, x + corner / 2, y + corner / 2, corner * 0.42, PAINT.pink);
  }
}

/** Small painted rule between a heading and its text. */
export function paintDivider(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  [PAINT.pink, PAINT.yellow, PAINT.sky, PAINT.orange, PAINT.green].forEach((color, i) => {
    diamond(ctx, x + size * (0.5 + i * 1.25), y, size * 0.5, color);
  });
}

/** A peacock looking towards +x, about `s` tall, standing on (x, y). */
function peacock(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, facing: 1 | -1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  for (let i = 0; i < 7; i++) {
    const angle = Math.PI + 0.04 + i * 0.13;
    const length = s * (1.5 - i * 0.1);
    const baseX = -s * 0.12;
    const baseY = -s * 0.34;
    leaf(ctx, baseX, baseY, length, s * 0.17, angle, i % 2 ? PAINT.green : "#0A6B52");
    const tipX = baseX + Math.cos(angle) * length * 0.84;
    const tipY = baseY + Math.sin(angle) * length * 0.84;
    disc(ctx, tipX, tipY, s * 0.095, PAINT.yellow);
    disc(ctx, tipX, tipY, s * 0.06, PAINT.blue);
    disc(ctx, tipX, tipY, s * 0.025, PAINT.white);
  }
  ctx.strokeStyle = PAINT.orange;
  ctx.lineWidth = s * 0.04;
  ctx.beginPath();
  ctx.moveTo(-s * 0.02, -s * 0.2);
  ctx.lineTo(-s * 0.02, 0);
  ctx.moveTo(s * 0.1, -s * 0.2);
  ctx.lineTo(s * 0.1, 0);
  ctx.stroke();
  ctx.fillStyle = PAINT.blue;
  ctx.beginPath();
  ctx.ellipse(s * 0.02, -s * 0.34, s * 0.27, s * 0.18, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PAINT.blue;
  ctx.lineCap = "round";
  ctx.lineWidth = s * 0.14;
  ctx.beginPath();
  ctx.moveTo(s * 0.16, -s * 0.42);
  ctx.quadraticCurveTo(s * 0.34, -s * 0.6, s * 0.24, -s * 0.82);
  ctx.stroke();
  disc(ctx, s * 0.25, -s * 0.85, s * 0.1, PAINT.blue);
  leaf(ctx, s * 0.32, -s * 0.85, s * 0.15, s * 0.05, 0.15, PAINT.yellow);
  disc(ctx, s * 0.27, -s * 0.87, s * 0.034, PAINT.white);
  disc(ctx, s * 0.28, -s * 0.87, s * 0.017, PAINT.ink);
  for (const lean of [-0.35, 0, 0.35]) {
    const tipX = s * 0.23 + Math.sin(lean) * s * 0.2;
    const tipY = -s * 0.92 - Math.cos(lean) * s * 0.13;
    ctx.strokeStyle = PAINT.sky;
    ctx.lineWidth = s * 0.018;
    ctx.beginPath();
    ctx.moveTo(s * 0.23, -s * 0.92);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();
    disc(ctx, tipX, tipY, s * 0.028, PAINT.yellow);
  }
  leaf(ctx, s * 0.14, -s * 0.34, s * 0.38, s * 0.1, Math.PI + 0.1, PAINT.sky);
  ctx.restore();
}

function makeCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width);
  canvas.height = Math.round(height);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to create truck art canvas context");
  return ctx;
}

function toTexture(ctx: CanvasRenderingContext2D) {
  const texture = new THREE.CanvasTexture(ctx.canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** The "taj" (crown) over a board: peacocks around a medallion with an Urdu word. */
export function makeCrownTexture(width: number, height: number, urdu: string) {
  const ctx = makeCanvas(width, height);
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const shoulder = h * 0.46;
  const domeHalf = Math.min(w * 0.2, h * 1.25);

  const outline = (inset: number) => {
    ctx.beginPath();
    ctx.moveTo(inset, h);
    ctx.lineTo(inset, shoulder + inset);
    const bumps = 4;
    const left = inset;
    const right = w / 2 - domeHalf;
    const step = (right - left) / bumps;
    for (let i = 0; i < bumps; i++) {
      ctx.quadraticCurveTo(left + step * (i + 0.5), h * 0.14 + inset, left + step * (i + 1), shoulder + inset);
    }
    ctx.bezierCurveTo(
      w / 2 - domeHalf * 0.8, -h * 0.1 + inset, w / 2 - domeHalf * 0.3, h * 0.12 + inset,
      w / 2, inset * 0.6,
    );
    ctx.bezierCurveTo(
      w / 2 + domeHalf * 0.3, h * 0.12 + inset, w / 2 + domeHalf * 0.8, -h * 0.1 + inset,
      w / 2 + domeHalf, shoulder + inset,
    );
    for (let i = 0; i < bumps; i++) {
      const x = w - right + step * i;
      ctx.quadraticCurveTo(x + step * 0.5, h * 0.14 + inset, x + step, shoulder + inset);
    }
    ctx.lineTo(w - inset, h);
    ctx.closePath();
  };
  outline(0);
  ctx.fillStyle = PAINT.yellow;
  ctx.fill();
  outline(h * 0.045);
  ctx.fillStyle = PAINT.green;
  ctx.fill();
  outline(h * 0.085);
  ctx.fillStyle = "#A8142A";
  ctx.fill();

  const medalX = domeHalf * 0.74;
  const medalY = h * 0.34;
  const centerY = h * 0.57;
  // Birds first, so the tails tuck behind the flowers and the medallion
  const birdX = medalX + h * 0.34;
  const bird = h * 0.66;
  peacock(ctx, w / 2 - birdX, h * 0.96, bird, 1);
  peacock(ctx, w / 2 + birdX, h * 0.96, bird, -1);
  for (const side of [-1, 1]) {
    const x = w / 2 + side * (w / 2 - h * 0.42);
    leaf(ctx, x, h * 0.72, h * 0.42, h * 0.1, 0.35, PAINT.green);
    leaf(ctx, x, h * 0.72, h * 0.42, h * 0.1, Math.PI - 0.35, PAINT.green);
    flower(ctx, x, h * 0.7, h * 0.22, side < 0 ? PAINT.orange : PAINT.pink);
  }

  const beads = 26;
  for (let i = 0; i < beads; i++) {
    const angle = (i / beads) * Math.PI * 2;
    disc(
      ctx,
      w / 2 + Math.cos(angle) * medalX,
      centerY + Math.sin(angle) * medalY,
      h * 0.045,
      i % 2 ? PAINT.white : PAINT.pink,
    );
  }
  ctx.fillStyle = PAINT.yellow;
  ctx.beginPath();
  ctx.ellipse(w / 2, centerY, medalX, medalY, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#075C35";
  ctx.beginPath();
  ctx.ellipse(w / 2, centerY, medalX - h * 0.035, medalY - h * 0.035, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PAINT.white;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.direction = "rtl";
  let size = h * 0.4;
  const setFont = () => {
    ctx.font = `700 ${size}px "Noto Nastaliq Urdu", "Urdu Typesetting", "Noto Naskh Arabic", "Geeza Pro", "Segoe UI", serif`;
  };
  setFont();
  let box = ctx.measureText(urdu);
  const inkHeight = box.actualBoundingBoxAscent + box.actualBoundingBoxDescent;
  size *= Math.min(1.3, (medalX * 1.35) / box.width, (medalY * 1.25) / inkHeight);
  setFont();
  box = ctx.measureText(urdu);
  ctx.fillText(
    urdu,
    w / 2,
    centerY + (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2,
  );
  return toTexture(ctx);
}

/** Row of painted pendants that hangs below a board. */
export function makeFringeTexture(width: number, height: number) {
  const ctx = makeCanvas(width, height);
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const count = Math.round(w / (h * 0.85)) | 1;
  const step = w / count;
  const colors = [PAINT.red, PAINT.yellow, PAINT.green, PAINT.pink, PAINT.sky, PAINT.orange];
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * step;
    leaf(ctx, x, 0, h, step * 0.8, Math.PI / 2, PAINT.yellow);
    leaf(ctx, x, 0, h * 0.86, step * 0.58, Math.PI / 2, colors[i % colors.length]);
    disc(ctx, x, h * 0.44, h * 0.1, PAINT.white);
  }
  ctx.fillStyle = PAINT.yellow;
  ctx.fillRect(0, 0, w, h * 0.14);
  return toTexture(ctx);
}

/** Bright bands for the posts. */
export function makePostTexture() {
  const ctx = makeCanvas(64, 512);
  const bands = [PAINT.red, PAINT.yellow, PAINT.green, PAINT.white, PAINT.blue, PAINT.orange];
  const step = 512 / 16;
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = bands[i % bands.length];
    ctx.fillRect(0, i * step, 64, step + 1);
  }
  return toTexture(ctx);
}
