import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import { RotateCcw, Eye, RefreshCw } from 'lucide-react';
import type {
  LogoPreset,
  Model3DKind,
  PrintFinish,
  ProductSize,
  TextFontStyle,
  TextReliefStyle,
} from '../../types/jeemko';

interface Viewer3DProps {
  modelKind: Model3DKind;
  colorHex: string;
  text?: string;
  textColorHex?: string;
  fontStyle?: TextFontStyle;
  reliefStyle?: TextReliefStyle;
  finish?: PrintFinish;
  size?: ProductSize;
  logoPreset?: LogoPreset;
  customLogoDataUrl?: string;
  /** Couleur de l’étiquette. Si elle est donnée, le texte et le logo vont sur l’étiquette. */
  tagHex?: string;
  stlBuffer?: ArrayBuffer | null;
  heightClass?: string;
  showControls?: boolean;
  darkBg?: boolean;
  labels?: { front: string; spin: string; reset: string };
  /** Vue demandée par la page : la valeur `n` change à chaque appui */
  view?: { kind: 'spin' | 'front' | 'back' | 'side'; n: number };
}

function getFinishProps(finish: PrintFinish = 'satin') {
  if (finish === 'matte') return { roughness: 0.72, metalness: 0.04, clearcoat: 0.001 };
  if (finish === 'glossy') return { roughness: 0.18, metalness: 0.1, clearcoat: 0.72 };
  return { roughness: 0.36, metalness: 0.06, clearcoat: 0.25 };
}

function createTextTexture(
  text: string,
  colorHex: string,
  fontStyle: TextFontStyle,
  reliefStyle: TextReliefStyle,
  maxAnisotropy: number,
  logoPreset: LogoPreset,
  customImg: HTMLImageElement | null,
  onTag = false,
): THREE.CanvasTexture | null {
  const cleanText = fontStyle === 'Manrope' ? text.trim() : text.trim().toUpperCase();
  const hasLogo = logoPreset !== 'none' || !!customImg;
  if (!cleanText && !hasLogo) return null;

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const fontFamily =
    fontStyle === 'Bricolage'
      ? '"Bricolage Grotesque Variable", system-ui, sans-serif'
      : '"Pacifico", cursive';

  // Subtle shadow/depth simulating relief or engraving
  if (onTag) {
    ctx.shadowColor = 'transparent';
  } else if (reliefStyle === 'relief') {
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 5;
  } else {
    ctx.shadowColor = 'rgba(255,255,255,0.28)';
    ctx.shadowBlur = 2;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 3;
  }

  let textStartX = canvas.width / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Draw logo emblem left of text if present
  if (hasLogo) {
    const logoSize = 112;
    const lx = cleanText ? 150 : canvas.width / 2;
    const ly = canvas.height / 2;

    if (logoPreset === 'custom' && customImg) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(lx, ly, logoSize * 0.5, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(customImg, lx - logoSize * 0.5, ly - logoSize * 0.5, logoSize, logoSize);
      ctx.restore();
    } else if (logoPreset === 'heart') {
      ctx.fillStyle = colorHex;
      ctx.beginPath();
      ctx.moveTo(lx, ly + 42);
      ctx.bezierCurveTo(lx - 52, ly + 10, lx - 54, ly - 44, lx, ly - 16);
      ctx.bezierCurveTo(lx + 54, ly - 44, lx + 52, ly + 10, lx, ly + 42);
      ctx.fill();
    } else if (logoPreset === 'star') {
      ctx.fillStyle = colorHex;
      ctx.beginPath();
      for (let i = 0; i < 10; i += 1) {
        const angle = (Math.PI / 5) * i - Math.PI / 2;
        const r = i % 2 === 0 ? 48 : 20;
        const sx = lx + Math.cos(angle) * r;
        const sy = ly + Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
    } else if (logoPreset === 'moon') {
      ctx.save();
      ctx.fillStyle = colorHex;
      ctx.beginPath();
      ctx.arc(lx, ly, 44, 0, Math.PI * 2);
      ctx.fill();
      // Cut out offset circle to carve crisp crescent
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(lx + 20, ly - 10, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (logoPreset === 'crown') {
      ctx.fillStyle = colorHex;
      ctx.beginPath();
      ctx.moveTo(lx - 44, ly + 28);
      ctx.lineTo(lx - 48, ly - 18);
      ctx.lineTo(lx - 20, ly + 2);
      ctx.lineTo(lx, ly - 32);
      ctx.lineTo(lx + 20, ly + 2);
      ctx.lineTo(lx + 48, ly - 18);
      ctx.lineTo(lx + 44, ly + 28);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(lx - 44, ly + 32, 88, 10);
    } else if (logoPreset === 'jeemko') {
      ctx.save();
      ctx.translate(lx, ly + 8);
      ctx.rotate(-0.18);
      ctx.fillStyle = colorHex;
      ctx.beginPath();
      ctx.moveTo(-30, -28);
      ctx.lineTo(0, -50);
      ctx.lineTo(30, -28);
      ctx.quadraticCurveTo(38, -22, 38, -10);
      ctx.lineTo(38, 38);
      ctx.quadraticCurveTo(38, 48, 28, 48);
      ctx.lineTo(-28, 48);
      ctx.quadraticCurveTo(-38, 48, -38, 38);
      ctx.lineTo(-38, -10);
      ctx.quadraticCurveTo(-38, -22, -30, -28);
      ctx.closePath();
      ctx.fill();

      ctx.shadowColor = 'transparent';
      const innerColor = colorHex.toLowerCase() === '#14181f' ? '#F8BE3D' : '#0E1621';
      // Eyelet hole
      ctx.fillStyle = innerColor;
      ctx.beginPath();
      ctx.arc(0, -24, 6, 0, Math.PI * 2);
      ctx.fill();

      // Bold rounded J
      ctx.strokeStyle = innerColor;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(10, -8);
      ctx.lineTo(10, 18);
      ctx.quadraticCurveTo(10, 34, -8, 34);
      ctx.quadraticCurveTo(-18, 34, -22, 26);
      ctx.stroke();

      // Curved hanging string
      ctx.strokeStyle = colorHex;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-6, -32);
      ctx.quadraticCurveTo(-10, -60, 12, -58);
      ctx.stroke();
      ctx.restore();
    }

    if (cleanText) {
      textStartX = canvas.width / 2 + 54;
    }
  }

  if (cleanText) {
    const maxWidth = hasLogo ? canvas.width - 260 : canvas.width - 100;
    let fontSize =
      cleanText.length <= 6
        ? 132
        : cleanText.length <= 12
          ? 100
          : cleanText.length <= 24
            ? 74
            : cleanText.length <= 45
              ? 54
              : 40;
    const weight = fontStyle === 'Manrope' ? 400 : 800;
    if (onTag) {
      // Sur une étiquette, le texte prend toute la place, sur une ou deux lignes.
      const parts = cleanText.split(/\s+/);
      const splits = [[cleanText], ...parts.slice(1).map((_, i) => [parts.slice(0, i + 1).join(' '), parts.slice(i + 1).join(' ')])];
      const room = hasLogo ? canvas.width - 260 : canvas.width - 100;
      ctx.font = `${weight} 100px ${fontFamily}`;
      const best = splits
        .map((l) => ({ l, s: Math.min(l.length === 1 ? 210 : 140, (room / Math.max(...l.map((t) => ctx.measureText(t).width))) * 100) }))
        .reduce((a, b) => (b.s > a.s ? b : a));
      ctx.font = `${weight} ${best.s}px ${fontFamily}`;
      ctx.fillStyle = colorHex;
      best.l.forEach((t, i) => ctx.fillText(t, textStartX, canvas.height / 2 + (i - (best.l.length - 1) / 2) * best.s * 1.08));
      const tagTex = new THREE.CanvasTexture(canvas);
      tagTex.colorSpace = THREE.SRGBColorSpace;
      tagTex.anisotropy = Math.min(8, maxAnisotropy);
      return tagTex;
    }
    ctx.font = `${weight} ${fontSize}px ${fontFamily}`;
    ctx.fillStyle = colorHex;

    // Word-wrap into up to 3 crisp lines for gift dedications
    const words = cleanText.split(/\s+/);
    const lines: string[] = [];
    let currentLine = '';
    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(testLine).width <= maxWidth || !currentLine) {
        currentLine = testLine;
      } else {
        lines.push(currentLine);
        currentLine = word;
      }
    }
    if (currentLine) lines.push(currentLine);

    const visibleLines = lines.slice(0, 3);
    if (lines.length > 3) {
      const last = visibleLines[2];
      visibleLines[2] = last.length > 3 ? `${last.slice(0, -1)}…` : `${last}…`;
    }
    if (visibleLines.length >= 2 && fontSize > 64) {
      fontSize = Math.round(fontSize * 0.78);
      ctx.font = `${fontStyle === 'Manrope' ? 400 : 800} ${fontSize}px ${fontFamily}`;
    }

    const lineHeight = Math.round(fontSize * 1.12);
    const startY = canvas.height / 2 - ((visibleLines.length - 1) * lineHeight) / 2 + 2;
    visibleLines.forEach((line, idx) => {
      ctx.fillText(line, textStartX, startY + idx * lineHeight, maxWidth);
    });
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, maxAnisotropy);
  texture.needsUpdate = true;
  return texture;
}

/** Pièces sombres : un peu plus claires quand l'objet lui-même est noir. */
const accentHex = (hex: string) => (['#14181f', '#0d1520'].includes(hex.toLowerCase()) ? '#2A3342' : '#14181F');

/** Étiquette imprimée, attachée devant l’objet par un cordon. */
function hangTag(group: THREE.Group, kind: Model3DKind, hex: string, tex: THREE.CanvasTexture) {
  const box = new THREE.Box3().setFromObject(group);
  const h = box.max.y - box.min.y;
  const w = 1.3;
  const th = 0.52;
  const cx = (box.min.x + box.max.x) / 2;
  const y = box.min.y + Math.max(th / 2 + 0.04, h * (kind === 'phone-triangle' ? 0.2 : 0.45));
  const z = box.max.z + 0.09;
  const shape = new THREE.Shape();
  const r = 0.09;
  shape.moveTo(-w / 2 + r, -th / 2);
  shape.lineTo(w / 2 - r, -th / 2);
  shape.quadraticCurveTo(w / 2, -th / 2, w / 2, -th / 2 + r);
  shape.lineTo(w / 2, th / 2 - r);
  shape.quadraticCurveTo(w / 2, th / 2, w / 2 - r, th / 2);
  shape.lineTo(-w / 2 + r, th / 2);
  shape.quadraticCurveTo(-w / 2, th / 2, -w / 2, th / 2 - r);
  shape.lineTo(-w / 2, -th / 2 + r);
  shape.quadraticCurveTo(-w / 2, -th / 2, -w / 2 + r, -th / 2);
  const hole = new THREE.Path();
  hole.absarc(0, th / 2 - 0.075, 0.035, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const plate = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: new THREE.Color(hex), roughness: 0.7 }));
  plate.position.set(cx, y, z);
  plate.castShadow = true;
  group.add(plate);
  // Fin contour sombre : l’étiquette reste visible sur un objet de la même couleur.
  const edge = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshStandardMaterial({ color: new THREE.Color('#14181F'), roughness: 0.9, side: THREE.DoubleSide }));
  edge.scale.set(1.025, 1.06, 1);
  edge.position.set(cx, y, z - 0.004);
  group.add(edge);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.96, (w * 0.96 * 320) / 1024), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.7 }));
  face.position.set(cx, y - 0.05, z + 0.053);
  group.add(face);
  const cordMat = new THREE.MeshStandardMaterial({ color: new THREE.Color('#B08D57'), roughness: 0.9 });
  const holeY = y + th / 2 - 0.075;
  const top = Math.min(box.max.y - 0.02, holeY + 0.55);
  [-1, 1].forEach((side) => {
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(cx, holeY, z + 0.06), new THREE.Vector3(cx + side * 0.1, (holeY + top) / 2, z + 0.05), new THREE.Vector3(cx + side * 0.34, top, z - 0.2));
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.014, 8), cordMat));
  });
}

/** Transition courte, immédiate si la personne a demandé moins de mouvement. */
function tween(ms: number, step: (k: number) => void): () => void {
  let raf = 0;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { step(1); return () => undefined; }
  const t0 = performance.now();
  const run = (t: number) => {
    const k = Math.min(1, Math.max(0, (t - t0) / ms));
    step(1 - (1 - k) ** 3);
    if (k < 1) raf = window.requestAnimationFrame(run);
  };
  step(0);
  raf = window.requestAnimationFrame(run);
  return () => window.cancelAnimationFrame(raf);
}

function makeExtrudeGeo(shape: THREE.Shape, depth: number, bevel = 0.08) {
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 4,
    curveSegments: 24,
  });
}

function buildCompositeModel(
  kind: Model3DKind,
  mainMat: THREE.MeshPhysicalMaterial,
  darkAccentMat: THREE.MeshStandardMaterial,
  metalMat: THREE.MeshStandardMaterial,
  textTex: THREE.CanvasTexture | null,
  stlBuffer: ArrayBuffer | null | undefined,
): THREE.Group {
  const group = new THREE.Group();

  const addDecalPlate = (w: number, h: number, x: number, y: number, z: number, rx = 0, ry = 0) => {
    if (!textTex) return;
    const mat = new THREE.MeshStandardMaterial({
      map: textTex,
      transparent: true,
      roughness: 0.4,
      metalness: 0.05,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    plane.position.set(x, y, z);
    plane.rotation.set(rx, ry, 0);
    group.add(plane);
  };

  if (kind === 'stl-custom' && stlBuffer) {
    try {
      const loader = new STLLoader();
      const geom = loader.parse(stlBuffer);
      geom.computeVertexNormals();
      geom.computeBoundingBox();
      const box = geom.boundingBox!;
      const sz = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(sz);
      box.getCenter(center);

      const maxDim = Math.max(sz.x, sz.y, sz.z, 1);
      const scale = 2.6 / maxDim;

      const mesh = new THREE.Mesh(geom, mainMat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.scale.setScalar(scale);
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      // Center & ground
      const wrapped = new THREE.Group();
      wrapped.add(mesh);
      const wBox = new THREE.Box3().setFromObject(wrapped);
      const wCenter = new THREE.Vector3();
      wBox.getCenter(wCenter);
      mesh.position.set(-wCenter.x, -wBox.min.y, -wCenter.z);
      group.add(wrapped);
      return group;
    } catch {
      // Fallback to placeholder solid below if invalid buffer
    }
  }

  switch (kind) {
    case 'keychain-name': {
      // Rounded plaque + raised border + eyelet + metal keyring
      const shape = new THREE.Shape();
      const w = 3.2;
      const h = 1.08;
      const r = 0.5;
      shape.moveTo(-w / 2 + r, -h / 2);
      shape.lineTo(w / 2 - r, -h / 2);
      shape.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
      shape.lineTo(w / 2, h / 2 - r);
      shape.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
      shape.lineTo(-w / 2 + r, h / 2);
      shape.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
      shape.lineTo(-w / 2, -h / 2 + r);
      shape.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);

      const hole = new THREE.Path();
      hole.absarc(-w / 2 + 0.38, 0, 0.14, 0, Math.PI * 2, true);
      shape.holes.push(hole);

      const base = new THREE.Mesh(makeExtrudeGeo(shape, 0.24, 0.05), darkAccentMat);
      base.castShadow = true;
      base.receiveShadow = true;
      base.rotation.x = -Math.PI * 0.14;
      base.position.y = 0.62;
      group.add(base);

      const facePlate = new THREE.Mesh(
        new THREE.BoxGeometry(2.35, 0.82, 0.1),
        mainMat,
      );
      facePlate.position.set(0.18, 0.72, 0.25);
      facePlate.rotation.x = -Math.PI * 0.14;
      facePlate.castShadow = true;
      group.add(facePlate);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 16, 40), metalMat);
      ring.position.set(-1.55, 0.66, 0.12);
      ring.rotation.y = Math.PI * 0.42;
      ring.castShadow = true;
      group.add(ring);

      addDecalPlate(2.15, 0.7, 0.18, 0.75, 0.32, -Math.PI * 0.14, 0);
      break;
    }

    case 'keychain-heart': {
      const s = new THREE.Shape();
      s.moveTo(0, -0.95);
      s.bezierCurveTo(-1.15, -0.2, -1.25, 0.9, -0.5, 0.92);
      s.bezierCurveTo(-0.18, 0.92, 0, 0.62, 0, 0.52);
      s.bezierCurveTo(0, 0.62, 0.18, 0.92, 0.5, 0.92);
      s.bezierCurveTo(1.25, 0.9, 1.15, -0.2, 0, -0.95);

      const body = new THREE.Mesh(makeExtrudeGeo(s, 0.28, 0.07), mainMat);
      body.position.set(0, 1.05, -0.14);
      body.castShadow = true;
      body.receiveShadow = true;
      group.add(body);

      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.05, 12, 24), mainMat);
      loop.position.set(0, 1.98, 0);
      group.add(loop);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 16, 36), metalMat);
      ring.position.set(-0.22, 2.22, 0);
      ring.rotation.y = 0.6;
      ring.castShadow = true;
      group.add(ring);

      addDecalPlate(1.65, 0.55, 0, 1.12, 0.23);
      break;
    }

    case 'phone-stand': {
      // Dossier arrondi incliné, socle et rebord avant, comme sur la photo de l'atelier
      const tilt = -0.3;
      const arch = new THREE.Shape();
      arch.moveTo(-0.8, 0);
      arch.lineTo(0.8, 0);
      arch.lineTo(0.8, 1.2);
      arch.absarc(0, 1.2, 0.8, 0, Math.PI, false);
      arch.closePath();
      const part = (geo: THREE.BufferGeometry, y: number, z: number, rx = 0) => {
        const m = new THREE.Mesh(geo, mainMat);
        m.position.set(0, y, z);
        m.rotation.x = rx;
        m.castShadow = true;
        m.receiveShadow = true;
        group.add(m);
      };
      const slab = (h: number, d: number) => {
        const r = new THREE.Shape();
        r.moveTo(-0.8, 0);
        r.lineTo(0.8, 0);
        r.lineTo(0.8, h);
        r.lineTo(-0.8, h);
        r.closePath();
        return makeExtrudeGeo(r, d, 0.05);
      };
      part(makeExtrudeGeo(arch, 0.2, 0.05), 0.08, -0.1, tilt);
      part(slab(0.2, 1.55), 0, -0.75);
      part(slab(0.46, 0.14), 0, 0.72);
      // Pied arrière
      part(makeExtrudeGeo(arch, 0.12, 0.05).scale(0.7, 0.62, 1), 0.05, -0.72, 0.18);

      addDecalPlate(1.4, 0.44, 0, 0.08 + 1.05 * Math.cos(tilt) + 0.27 * Math.sin(-tilt), -0.1 + 1.05 * Math.sin(tilt) + 0.27 * Math.cos(tilt), tilt, 0);
      break;
    }

    case 'phone-triangle': {
      const tri = new THREE.Shape();
      tri.moveTo(-1.1, 0);
      tri.lineTo(1.1, 0);
      tri.lineTo(-0.35, 1.9);
      tri.closePath();
      const hole = new THREE.Path();
      hole.moveTo(-0.68, 0.28);
      hole.lineTo(-0.3, 1.28);
      hole.lineTo(0.52, 0.28);
      hole.closePath();
      tri.holes.push(hole);
      const side = new THREE.Mesh(makeExtrudeGeo(tri, 1.3, 0.05), mainMat);
      side.position.set(0, 0, -0.65);
      side.rotation.y = Math.PI * -0.5;
      side.position.set(0.65, 0, 0);
      side.castShadow = true;
      side.receiveShadow = true;
      group.add(side);
      const lipT = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.26, 0.16), mainMat);
      lipT.position.set(0, 0.3, 1.05);
      lipT.castShadow = true;
      group.add(lipT);
      break;
    }

    case 'ball-name': {
      const disc = new THREE.Shape();
      disc.absarc(0, 0, 1.2, 0, Math.PI * 2, false);
      for (let i = 0; i < 6; i += 1) {
        const a = (Math.PI / 3) * i + Math.PI / 6;
        const h = new THREE.Path();
        h.absarc(Math.cos(a) * 0.86, Math.sin(a) * 0.86, 0.15, 0, Math.PI * 2, true);
        disc.holes.push(h);
      }
      const ball = new THREE.Mesh(makeExtrudeGeo(disc, 0.18, 0.04), mainMat);
      ball.position.set(0, 1.3, -0.09);
      ball.castShadow = true;
      ball.receiveShadow = true;
      group.add(ball);
      const capB = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.2), darkAccentMat);
      capB.position.set(0, 2.56, 0);
      group.add(capB);
      const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.03, 12, 32), metalMat);
      ringB.position.set(0, 2.78, 0);
      group.add(ringB);
      addDecalPlate(1.9, 0.6, 0, 1.3, 0.15);
      break;
    }

    case 'laptop-stand': {
      const sideShape = new THREE.Shape();
      sideShape.moveTo(-1.3, 0);
      sideShape.lineTo(1.3, 0);
      sideShape.lineTo(1.3, 0.28);
      sideShape.lineTo(0.95, 0.28);
      sideShape.lineTo(-1.05, 1.32);
      sideShape.lineTo(-1.3, 1.15);
      sideShape.lineTo(-1.3, 0);

      const leftLeg = new THREE.Mesh(makeExtrudeGeo(sideShape, 0.26, 0.04), mainMat);
      leftLeg.position.set(-1.1, 0, 0);
      leftLeg.rotation.y = Math.PI * 0.5;
      leftLeg.castShadow = true;
      group.add(leftLeg);

      const rightLeg = leftLeg.clone();
      rightLeg.position.set(0.84, 0, 0);
      group.add(rightLeg);

      const frontBar = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.2, 0.26), darkAccentMat);
      frontBar.position.set(0, 0.16, 1.02);
      frontBar.castShadow = true;
      group.add(frontBar);

      const rearBar = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.22, 0.26), darkAccentMat);
      rearBar.position.set(0, 1.15, -1.04);
      rearBar.castShadow = true;
      group.add(rearBar);

      addDecalPlate(1.75, 0.36, 0, 0.16, 1.16);
      break;
    }

    case 'spiral-vase': {
      const points: THREE.Vector2[] = [];
      for (let i = 0; i <= 24; i += 1) {
        const t = i / 24;
        const y = t * 2.9;
        const r = 0.68 + Math.sin(t * Math.PI * 1.15) * 0.28 - t * 0.12;
        points.push(new THREE.Vector2(r, y));
      }
      const lathe = new THREE.LatheGeometry(points, 48);
      // Add subtle sculptural twist displacement
      const pos = lathe.getAttribute('position');
      for (let i = 0; i < pos.count; i += 1) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const vz = pos.getZ(i);
        const angle = Math.atan2(vz, vx);
        const rib = 1 + Math.sin(angle * 14 + vy * 2.5) * 0.045;
        pos.setX(i, vx * rib);
        pos.setZ(i, vz * rib);
      }
      lathe.computeVertexNormals();
      const vase = new THREE.Mesh(lathe, mainMat);
      vase.castShadow = true;
      vase.receiveShadow = true;
      group.add(vase);

      const innerRim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.045, 12, 36), darkAccentMat);
      innerRim.rotation.x = Math.PI / 2;
      innerRim.position.y = 2.86;
      group.add(innerRim);
      break;
    }

    case 'desk-organizer': {
      const tray = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.22, 1.6), darkAccentMat);
      tray.position.y = 0.11;
      tray.castShadow = true;
      tray.receiveShadow = true;
      group.add(tray);

      const tallBin = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.35, 1.3), mainMat);
      tallBin.position.set(-0.82, 0.88, -0.05);
      tallBin.castShadow = true;
      group.add(tallBin);

      const tallCavity = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.1, 1.14), darkAccentMat);
      tallCavity.position.set(-0.82, 1.54, -0.05);
      group.add(tallCavity);

      const midBin = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.82, 1.3), mainMat);
      midBin.position.set(0.08, 0.62, -0.05);
      midBin.castShadow = true;
      group.add(midBin);

      const lowBin = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.45, 1.3), mainMat);
      lowBin.position.set(0.95, 0.44, -0.05);
      lowBin.castShadow = true;
      group.add(lowBin);

      addDecalPlate(1.9, 0.42, 0.15, 0.62, 0.61);
      break;
    }

    case 'pen-pot': {
      const geo = new THREE.CylinderGeometry(0.82, 0.72, 1.9, 48, 24);
      const pos = geo.getAttribute('position');
      for (let i = 0; i < pos.count; i += 1) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const vz = pos.getZ(i);
        if (vy > -0.88) {
          const wave = 1 + Math.sin(vy * 9.5) * 0.04;
          pos.setX(i, vx * wave);
          pos.setZ(i, vz * wave);
        }
      }
      geo.computeVertexNormals();
      const body = new THREE.Mesh(geo, mainMat);
      body.position.y = 0.95;
      body.castShadow = true;
      body.receiveShadow = true;
      group.add(body);

      const inside = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.62, 0.1, 32), darkAccentMat);
      inside.position.y = 1.88;
      group.add(inside);

      addDecalPlate(1.2, 0.4, 0, 0.95, 0.81);
      break;
    }

    case 'math-kit': {
      const board = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.24, 1.8), darkAccentMat);
      board.position.y = 0.12;
      board.castShadow = true;
      board.receiveShadow = true;
      group.add(board);

      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.56), mainMat);
      cube.position.set(-0.78, 0.52, -0.2);
      cube.rotation.y = 0.3;
      cube.castShadow = true;
      group.add(cube);

      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.8, 28), mainMat);
      cyl.position.set(0, 0.64, -0.25);
      cyl.castShadow = true;
      group.add(cyl);

      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.86, 28), mainMat);
      cone.position.set(0.78, 0.67, -0.18);
      cone.castShadow = true;
      group.add(cone);

      const tile = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 0.55), mainMat);
      tile.position.set(0, 0.32, 0.52);
      group.add(tile);

      addDecalPlate(1.8, 0.36, 0, 0.42, 0.52, -Math.PI / 2, 0);
      break;
    }

    case 'arch-decor': {
      const archShape = new THREE.Shape();
      archShape.moveTo(-1.1, 0);
      archShape.lineTo(-1.1, 1.2);
      archShape.absarc(0, 1.2, 1.1, Math.PI, 0, true);
      archShape.lineTo(1.1, 0);
      archShape.lineTo(0.62, 0);
      archShape.lineTo(0.62, 1.18);
      archShape.absarc(0, 1.18, 0.62, 0, Math.PI, false);
      archShape.lineTo(-0.62, 0);
      archShape.closePath();

      const arch = new THREE.Mesh(makeExtrudeGeo(archShape, 0.56, 0.06), mainMat);
      arch.position.set(0, 0, -0.28);
      arch.castShadow = true;
      arch.receiveShadow = true;
      group.add(arch);

      const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.14, 0.8), darkAccentMat);
      plinth.position.y = 0.07;
      plinth.castShadow = true;
      group.add(plinth);
      break;
    }

    case 'letter-decor': {
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.24, 0.8), darkAccentMat);
      plinth.position.y = 0.12;
      plinth.castShadow = true;
      group.add(plinth);

      const block = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.85, 0.52), mainMat);
      block.position.y = 1.15;
      block.castShadow = true;
      block.receiveShadow = true;
      group.add(block);

      addDecalPlate(1.65, 1.1, 0, 1.15, 0.28);
      break;
    }

    case 'magnet-name':
    case 'luggage-tag':
    case 'bookmark-name': {
      const isLong = kind === 'bookmark-name';
      const w = isLong ? 2.9 : 2.3;
      const h = isLong ? 0.65 : 1.15;
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.24), mainMat);
      body.position.y = 0.82;
      body.rotation.x = -0.18;
      body.castShadow = true;
      body.receiveShadow = true;
      group.add(body);

      const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, h + 0.14, 0.1), darkAccentMat);
      back.position.set(0, 0.8, -0.12);
      back.rotation.x = -0.18;
      group.add(back);

      if (kind === 'magnet-name') {
        const magnet = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 24), metalMat);
        magnet.position.set(0, 0.8, -0.22);
        magnet.rotation.x = Math.PI / 2 - 0.18;
        group.add(magnet);
      }

      addDecalPlate(w * 0.84, h * 0.65, 0, 0.85, 0.13, -0.18, 0);
      break;
    }

    case 'cable-holder': {
      for (let i = 0; i < 4; i += 1) {
        const clip = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.45, 0.62), i % 2 === 0 ? mainMat : darkAccentMat);
        clip.position.set(-1.05 + i * 0.7, 0.23, 0);
        clip.castShadow = true;
        clip.receiveShadow = true;
        group.add(clip);

        const groove = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.66, 16), metalMat);
        groove.rotation.x = Math.PI / 2;
        groove.position.set(-1.05 + i * 0.7, 0.36, 0);
        group.add(groove);
      }
      break;
    }

    default: {
      // Fallback STL placeholder prism
      const cube = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.1, 1.2), mainMat);
      cube.position.y = 0.55;
      cube.castShadow = true;
      cube.receiveShadow = true;
      group.add(cube);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.48, 24), darkAccentMat);
      cap.position.y = 1.32;
      cap.castShadow = true;
      group.add(cap);
    }
  }

  return group;
}

export const Viewer3D: React.FC<Viewer3DProps> = ({
  modelKind,
  colorHex,
  text = '',
  textColorHex = '#0D1520',
  fontStyle = 'Bricolage',
  reliefStyle = 'relief',
  finish = 'satin',
  size = 'S',
  logoPreset = 'none',
  customLogoDataUrl,
  tagHex,
  stlBuffer,
  heightClass = 'h-[300px] sm:h-[360px] lg:h-[460px]',
  showControls = true,
  darkBg = false,
  labels = { front: 'Face', spin: '360°', reset: 'Recentrer' },
  view,
}) => {
  // Le texte est dessiné sur une image : on attend que les polices soient chargées.
  const [fontsReady, setFontsReady] = useState(false);
  useEffect(() => {
    let on = true;
    Promise.all([
      document.fonts?.load('800 40px "Bricolage Grotesque Variable"'),
      document.fonts?.load('400 40px "Pacifico"'),
    ]).finally(() => on && setFontsReady(true));
    return () => { on = false; };
  }, []);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [autoSpin, setAutoSpin] = useState(false);
  const [customLogoImg, setCustomLogoImg] = useState<HTMLImageElement | null>(null);

  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const matsRef = useRef<{ main: THREE.MeshPhysicalMaterial; accent: THREE.MeshStandardMaterial } | null>(null);
  const modelRootRef = useRef<THREE.Group | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const requestRenderRef = useRef<() => void>(() => {});
  const autoSpinRef = useRef(false);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
    if (autoSpin) requestRenderRef.current();
  }, [autoSpin]);

  // Preload custom logo data URL
  useEffect(() => {
    if (logoPreset === 'custom' && customLogoDataUrl) {
      const img = new Image();
      img.onload = () => setCustomLogoImg(img);
      img.src = customLogoDataUrl;
    } else {
      setCustomLogoImg(null);
    }
  }, [logoPreset, customLogoDataUrl]);

  // Initialize Three.js renderer once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const width = Math.max(container.clientWidth, 240);
    const height = Math.max(container.clientHeight, 220);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });

    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg
      ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
      : String(gl.getParameter(gl.RENDERER));
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    if (!isSoftwareGl) {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(darkBg ? '#0D1520' : '#ECEFF4');
    sceneRef.current = scene;

    // Neutral studio IBL environment on every device
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.5;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(2.8, 2.5, 4.9);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.target.set(0, 1.05, 0);
    controls.minDistance = 2.0;
    controls.maxDistance = 12;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.update();
    controlsRef.current = controls;

    // Warm key + cool fill hemisphere + rim light
    const hemi = new THREE.HemisphereLight('#F1F5F9', '#475569', 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFF6E5', 1.7);
    keyLight.position.set(4.5, 7, 4.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 20;
      keyLight.shadow.camera.left = -4;
      keyLight.shadow.camera.right = 4;
      keyLight.shadow.camera.top = 4;
      keyLight.shadow.camera.bottom = -4;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#BFD7FF', 0.95);
    rimLight.position.set(-4.5, 3.2, -4.5);
    scene.add(rimLight);

    // Build plate grid (representing 220 x 220 mm Jeemko Lab printer bed)
    const bed = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 5.6),
      new THREE.MeshStandardMaterial({
        color: darkBg ? '#131F30' : '#E2E8F0',
        roughness: 0.92,
        metalness: 0.02,
      }),
    );
    bed.rotation.x = -Math.PI / 2;
    bed.receiveShadow = true;
    scene.add(bed);

    const grid = new THREE.GridHelper(
      5.2,
      12,
      darkBg ? '#334155' : '#CBD5E1',
      darkBg ? '#1E293B' : '#D4DCE6',
    );
    grid.position.y = 0.002;
    scene.add(grid);

    const modelRoot = new THREE.Group();
    scene.add(modelRoot);
    modelRootRef.current = modelRoot;

    // Coalesced on-demand render loop
    let rafId = 0;
    let renderPending = false;
    let disposed = false;

    const draw = () => {
      rafId = 0;
      renderPending = false;
      if (disposed) return;

      if (autoSpinRef.current) {
        modelRoot.rotation.y += 0.014;
      }
      controls.update();
      renderer.render(scene, camera);

      if (autoSpinRef.current) {
        scheduleRender();
      }
    };

    const scheduleRender = () => {
      if (disposed || renderPending) return;
      renderPending = true;
      rafId = window.requestAnimationFrame(draw);
    };

    requestRenderRef.current = scheduleRender;
    controls.addEventListener('change', scheduleRender);

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(100, Math.round(entry.contentRect.width));
        const h = Math.max(100, Math.round(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        scheduleRender();
      }
    });
    ro.observe(container);

    scheduleRender();

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      envTarget.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material?.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Update background when theme toggles
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    scene.background = new THREE.Color(darkBg ? '#0D1520' : '#ECEFF4');
    requestRenderRef.current();
  }, [darkBg]);

  // Rebuild model when customization props change
  useEffect(() => {
    const modelRoot = modelRootRef.current;
    const renderer = rendererRef.current;
    if (!modelRoot || !renderer) return;

    // Dispose old meshes & textures
    while (modelRoot.children.length > 0) {
      const child = modelRoot.children[0];
      child.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => {
              if ('map' in m && m.map) m.map.dispose();
              m.dispose();
            });
          } else if (obj.material) {
            if ('map' in obj.material && obj.material.map) obj.material.map.dispose();
            obj.material.dispose();
          }
        }
      });
      modelRoot.remove(child);
    }

    const fp = getFinishProps(finish);
    const mainMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(colorHex || '#F6C343'),
      roughness: fp.roughness,
      metalness: fp.metalness,
      clearcoat: fp.clearcoat,
      clearcoatRoughness: 0.18,
    });

    const darkAccentMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(accentHex(colorHex)),
      roughness: 0.65,
      metalness: 0.08,
    });

    const metalMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#D4D8DF'),
      roughness: 0.28,
      metalness: 0.9,
    });

    const textTex = createTextTexture(
      text,
      textColorHex,
      fontStyle,
      reliefStyle,
      renderer.capabilities.getMaxAnisotropy(),
      logoPreset,
      customLogoImg,
      !!tagHex,
    );

    const meshGroup = buildCompositeModel(
      modelKind,
      mainMat,
      darkAccentMat,
      metalMat,
      tagHex ? null : textTex,
      stlBuffer,
    );
    if (tagHex && textTex) hangTag(meshGroup, modelKind, tagHex, textTex);

    const scale = size === 'M' ? 1.12 : size === 'L' ? 1.24 : 1;
    // L'objet entier reste visible, quelle que soit sa hauteur
    const raw = new THREE.Box3().setFromObject(meshGroup).getSize(new THREE.Vector3());
    const fit = Math.min(1, 2 / Math.max(raw.y, 0.01), 2.7 / Math.max(raw.x, raw.z, 0.01));
    meshGroup.scale.setScalar(scale * fit);

    // Ensure bottom-center grounding on build plate y=0
    const box = new THREE.Box3().setFromObject(meshGroup);
    if (isFinite(box.min.y)) {
      meshGroup.position.y -= box.min.y;
    }

    modelRoot.add(meshGroup);
    matsRef.current = { main: mainMat, accent: darkAccentMat };
    requestRenderRef.current();
    // La couleur et la finition sont suivies plus bas, sans reconstruire l'objet.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modelKind, fontsReady, text, textColorHex, fontStyle, reliefStyle, size, logoPreset, customLogoImg, tagHex, stlBuffer]);

  // La couleur glisse vers la nouvelle teinte. L'objet reste à l'écran : jamais d'image vide.
  useEffect(() => {
    const m = matsRef.current;
    if (!m) return undefined;
    const fp = getFinishProps(finish);
    const from = { c: m.main.color.clone(), a: m.accent.color.clone(), r: m.main.roughness, t: m.main.metalness, k: m.main.clearcoat };
    const to = new THREE.Color(colorHex || '#F6C343');
    const toAccent = new THREE.Color(accentHex(colorHex));
    return tween(180, (k) => {
      m.main.color.copy(from.c).lerp(to, k);
      m.accent.color.copy(from.a).lerp(toAccent, k);
      m.main.roughness = from.r + (fp.roughness - from.r) * k;
      m.main.metalness = from.t + (fp.metalness - from.t) * k;
      m.main.clearcoat = from.k + (fp.clearcoat - from.k) * k;
      requestRenderRef.current();
    });
  }, [colorHex, finish]);

  useEffect(() => {
    if (!view) return;
    if (view.kind === 'spin') {
      setAutoSpin((v) => !v);
      return;
    }
    setAutoSpin(false);
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    const root = modelRootRef.current;
    if (!cam || !ctrl || !root) return;
    root.rotation.y = 0;
    const pos = { front: [0, 1.85, 5.1], back: [0, 1.85, -5.1], side: [5.1, 1.85, 0.01] }[view.kind];
    ctrl.target.set(0, 1.05, 0);
    // Tour court autour de l'objet, à hauteur constante
    const a0 = Math.atan2(cam.position.x, cam.position.z);
    let d = Math.atan2(pos[0], pos[2]) - a0;
    if (d > Math.PI) d -= 2 * Math.PI;
    if (d < -Math.PI) d += 2 * Math.PI;
    const r0 = Math.hypot(cam.position.x, cam.position.z);
    const y0 = cam.position.y;
    return tween(220, (k) => {
      const r = r0 + (5.1 - r0) * k;
      cam.position.set(Math.sin(a0 + d * k) * r, y0 + (pos[1] - y0) * k, Math.cos(a0 + d * k) * r);
      ctrl.update();
      requestRenderRef.current();
    });
  }, [view?.n]);

  const setFrontView = () => {
    setAutoSpin(false);
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    const root = modelRootRef.current;
    if (!cam || !ctrl || !root) return;
    root.rotation.y = 0;
    cam.position.set(0, 1.85, 5.1);
    ctrl.target.set(0, 1.05, 0);
    ctrl.update();
    requestRenderRef.current();
  };

  const resetView = () => {
    setAutoSpin(false);
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    const root = modelRootRef.current;
    if (!cam || !ctrl || !root) return;
    root.rotation.y = 0;
    cam.position.set(2.8, 2.5, 4.9);
    ctrl.target.set(0, 1.05, 0);
    ctrl.update();
    requestRenderRef.current();
  };

  return (
    <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-jeemko-navy h-full">
      <div
        ref={containerRef}
        className={`w-full ${heightClass} cursor-grab active:cursor-grabbing select-none`}
        aria-label="Aperçu 3D interactif"
      />
      {showControls && (
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
          <div className="flex items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              onClick={setFrontView}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-800 text-jeemko-navy dark:text-white border border-slate-200 dark:border-slate-600 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <Eye className="w-3.5 h-3.5" />
              {labels.front}
            </button>
            <button
              type="button"
              onClick={() => setAutoSpin((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border shadow-sm transition-colors ${
                autoSpin
                  ? 'bg-jeemko-navy text-jeemko-yellow border-jeemko-navy'
                  : 'bg-white dark:bg-slate-800 text-jeemko-navy dark:text-white border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${autoSpin ? 'animate-spin' : ''}`} />
              {labels.spin}
            </button>
            <button
              type="button"
              onClick={resetView}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-800 text-jeemko-navy dark:text-white border border-slate-200 dark:border-slate-600 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {labels.reset}
            </button>
          </div>
          <span className="hidden sm:inline-block text-[13px] font-medium px-2.5 py-1 rounded-md bg-white/95 dark:bg-slate-900/95 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 tabular-nums">
            Magician · 230 × 230 × 260 mm
          </span>
        </div>
      )}
    </div>
  );
};
