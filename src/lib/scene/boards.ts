import * as THREE from "three";
import { copy } from "@/config/site";
import {
  makeCrownTexture,
  makeFringeTexture,
  makePostTexture,
  paintBorder,
  paintDivider,
} from "./truckArt";

/** Everything written on one street board, top to bottom. */
interface BoardText {
  /** Scroll beat (see BEATS) at which the camera stops in front of the board. */
  beat: string;
  side: -1 | 1;
  z: number;
  /** Section name in Urdu, on the crown. */
  urdu: string;
  label?: string;
  title: string;
  meta?: string;
  paragraphs?: string[];
}

export interface BoardFrame {
  beat: string;
  center: THREE.Vector3;
  normal: THREE.Vector3;
  width: number;
  height: number;
}

export interface BoardsHandle {
  frames: () => BoardFrame[];
  setPortrait: (portrait: boolean) => void;
  dispose: () => void;
}

const { about, experience, educationSection } = copy;
const education = educationSection.items;

const BOARDS: BoardText[] = [
  {
    beat: "about",
    side: 1,
    z: -57,
    urdu: "تعارف",
    title: `${about.headingFirst} ${about.headingMuted}`,
    paragraphs: [
      `${about.introBeforeName}${about.introName}${about.introAfterName}`,
      about.goal,
      about.closing,
    ],
  },
  {
    beat: "exp-1",
    side: -1,
    z: -66,
    urdu: "تجربہ",
    label: experience.currentLabel,
    title: experience.currentTitle,
    meta: experience.currentCompany,
    paragraphs: [experience.currentText],
  },
  {
    beat: "exp-2",
    side: 1,
    z: -76,
    urdu: "تجربہ",
    label: experience.expLabel,
    title: experience.expCompany,
    paragraphs: [`${experience.expTextBefore}${experience.expCompany}${experience.expTextAfter}`],
  },
  {
    beat: "exp-3",
    side: -1,
    z: -86,
    urdu: "تجربہ",
    label: experience.learnLabel,
    title: "GIAIC",
    paragraphs: [experience.learnText],
  },
  {
    beat: "edu-1",
    side: -1,
    z: -368,
    urdu: "تعلیم",
    label: education[0].tag,
    title: education[0].title,
    meta: education[0].dates,
    paragraphs: [education[0].body],
  },
  {
    beat: "edu-2",
    side: 1,
    z: -384,
    urdu: "تعلیم",
    label: education[1].tag,
    title: education[1].title,
    meta: education[1].dates,
    paragraphs: [education[1].body],
  },
];

const LAYOUT = {
  portrait: { width: 3.4, height: 4.4, x: 2.6, y: 2.75, pixels: 1024, body: 48, band: 44, crown: 0.95 },
  landscape: { width: 5.2, height: 3.2, x: 3.4, y: 2.5, pixels: 1536, body: 46, band: 54, crown: 0.95 },
} as const;

const FRINGE = 0.26;
const YAW = 0.28;
const FONT = "system-ui, -apple-system, 'Segoe UI', sans-serif";
const COLORS = {
  board: "#0D0F12",
  title: "#FFF3E8",
  accent: "#FFC857",
  body: "#E6E1D8",
  muted: "#A9BCC0",
};

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Lays the text out at a given scale; returns the height used. */
function layoutBoard(
  ctx: CanvasRenderingContext2D,
  text: BoardText,
  left: number,
  top: number,
  maxWidth: number,
  body: number,
  draw: boolean,
): number {
  let y = top;

  const write = (value: string, size: number, weight: number, color: string, leading: number) => {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.fillStyle = color;
    for (const line of wrapText(ctx, value, maxWidth)) {
      if (draw) ctx.fillText(line, left, y);
      y += size * leading;
    }
  };

  if (text.label) {
    write(text.label, body * 0.72, 600, COLORS.accent, 1.3);
    y += body * 0.35;
  }
  write(text.title, body * 1.5, 700, COLORS.title, 1.14);
  if (text.meta) {
    y += body * 0.15;
    write(text.meta, body * 0.88, 600, COLORS.muted, 1.3);
  }
  y += body * 0.45;
  if (draw) paintDivider(ctx, left, y, body * 0.36);
  y += body * 0.55;
  text.paragraphs?.forEach((paragraph, index) => {
    if (index > 0) y += body * 0.5;
    write(paragraph, body, 400, COLORS.body, 1.38);
  });
  return y - top;
}

function paintBoard(text: BoardText, layout: (typeof LAYOUT)[keyof typeof LAYOUT]) {
  const canvas = document.createElement("canvas");
  canvas.width = layout.pixels;
  canvas.height = Math.round((layout.pixels * layout.height) / layout.width);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to create street board canvas context");

  ctx.fillStyle = COLORS.board;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  paintBorder(ctx, layout.band);

  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  const margin = layout.band * 1.75;
  const maxWidth = canvas.width - margin * 2;
  const maxHeight = canvas.height - margin * 2;
  // Short texts grow and long ones shrink until they fill the board.
  let body = layout.body * 1.3;
  while (body > 20 && layoutBoard(ctx, text, margin, 0, maxWidth, body, false) > maxHeight) {
    body -= 1;
  }
  const used = layoutBoard(ctx, text, margin, 0, maxWidth, body, false);
  layoutBoard(ctx, text, margin, margin + (maxHeight - used) / 2, maxWidth, body, true);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createBoards(scene: THREE.Scene, castShadow: boolean): BoardsHandle {
  const group = new THREE.Group();
  scene.add(group);

  const frameMat = new THREE.MeshStandardMaterial({ color: 0x8e1420, roughness: 0.6 });
  const postTexture = makePostTexture();
  const postMat = new THREE.MeshStandardMaterial({ map: postTexture, roughness: 0.5 });
  let disposables: Array<{ dispose: () => void }> = [];
  let frames: BoardFrame[] = [];
  let isPortrait: boolean | null = null;

  const clear = () => {
    group.clear();
    disposables.forEach((item) => item.dispose());
    disposables = [];
  };

  const setPortrait = (portrait: boolean) => {
    if (portrait === isPortrait) return;
    isPortrait = portrait;
    clear();

    const layout = portrait ? LAYOUT.portrait : LAYOUT.landscape;
    const faceGeo = new THREE.PlaneGeometry(layout.width, layout.height);
    const frameGeo = new THREE.BoxGeometry(layout.width + 0.12, layout.height + 0.12, 0.1);
    const postGeo = new THREE.CylinderGeometry(0.06, 0.08, layout.y, 8);
    const trimWidth = layout.width + 0.12;
    const crownGeo = new THREE.PlaneGeometry(trimWidth, layout.crown);
    const fringeGeo = new THREE.PlaneGeometry(trimWidth, FRINGE);
    const pixelsPerUnit = layout.pixels / layout.width;
    // Cut-outs rather than blended layers, so they never sort against the scene
    const trimMaterial = (map: THREE.Texture) =>
      new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, toneMapped: false, fog: false });
    const fringeTexture = makeFringeTexture(trimWidth * pixelsPerUnit, FRINGE * pixelsPerUnit);
    const fringeMat = trimMaterial(fringeTexture);
    const crowns = new Map<string, THREE.MeshBasicMaterial>();
    for (const { urdu } of BOARDS) {
      if (crowns.has(urdu)) continue;
      const crownTexture = makeCrownTexture(
        trimWidth * pixelsPerUnit,
        layout.crown * pixelsPerUnit,
        urdu,
      );
      const crownMat = trimMaterial(crownTexture);
      crowns.set(urdu, crownMat);
      disposables.push(crownTexture, crownMat);
    }
    disposables.push(faceGeo, frameGeo, postGeo, crownGeo, fringeGeo, fringeTexture, fringeMat);

    frames = BOARDS.map((text) => {
      const board = new THREE.Group();
      board.position.set(text.side * layout.x, 0, text.z);
      board.rotation.y = -text.side * YAW;

      const texture = paintBoard(text, layout);
      // Unlit, so the writing reads the same at sunset, at night and in the morning.
      const faceMat = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false, fog: false });
      disposables.push(texture, faceMat);

      const frame = new THREE.Mesh(frameGeo, frameMat);
      frame.position.set(0, layout.y, -0.06);
      frame.castShadow = castShadow;
      const face = new THREE.Mesh(faceGeo, faceMat);
      face.position.set(0, layout.y, 0);
      const crown = new THREE.Mesh(crownGeo, crowns.get(text.urdu));
      crown.position.set(0, layout.y + (layout.height + layout.crown) / 2, 0);
      const fringe = new THREE.Mesh(fringeGeo, fringeMat);
      fringe.position.set(0, layout.y - (layout.height + FRINGE) / 2, 0);
      board.add(frame, face, crown, fringe);
      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(postGeo, postMat);
        post.position.set(side * layout.width * 0.36, layout.y / 2, -0.14);
        board.add(post);
      }
      group.add(board);

      return {
        beat: text.beat,
        center: new THREE.Vector3(
          text.side * layout.x,
          layout.y + (layout.crown - FRINGE) / 2,
          text.z,
        ),
        normal: new THREE.Vector3(Math.sin(-text.side * YAW), 0, Math.cos(YAW)),
        width: layout.width,
        height: layout.height + layout.crown + FRINGE,
      };
    });
  };

  return {
    frames: () => frames,
    setPortrait,
    dispose: () => {
      clear();
      frameMat.dispose();
      postMat.dispose();
      postTexture.dispose();
    },
  };
}
