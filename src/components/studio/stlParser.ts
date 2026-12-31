import * as THREE from 'three';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';
import type { WorkshopSettings } from '../../types/jeemko';
import { computeQuoteEstimate } from '../../utils/format';

export interface StlAnalysisResult {
  dimensionsMm: { x: number; y: number; z: number };
  dimensionsLabel: string;
  volumeCm3: number;
  triangles: number;
  fitsBuildPlate: boolean;
  estimatedGrams: number;
  estimatedHours: number;
  estimatedPrice: number;
  fileSizeBytes: number;
}

const MAX_X_MM = 230;
const MAX_Y_MM = 230;
const MAX_Z_MM = 260;

function signedVolumeOfMesh(geometry: THREE.BufferGeometry): number {
  const pos = geometry.getAttribute('position');
  if (!pos) return 0;

  const v0 = new THREE.Vector3();
  const v1 = new THREE.Vector3();
  const v2 = new THREE.Vector3();
  const cross = new THREE.Vector3();

  let volumeMm3 = 0;
  const index = geometry.getIndex();
  const triCount = index ? index.count / 3 : pos.count / 3;

  for (let i = 0; i < triCount; i += 1) {
    const a = index ? index.getX(i * 3) : i * 3;
    const b = index ? index.getX(i * 3 + 1) : i * 3 + 1;
    const c = index ? index.getX(i * 3 + 2) : i * 3 + 2;

    v0.fromBufferAttribute(pos, a);
    v1.fromBufferAttribute(pos, b);
    v2.fromBufferAttribute(pos, c);

    cross.crossVectors(v1, v2);
    volumeMm3 += v0.dot(cross) / 6.0;
  }

  return Math.abs(volumeMm3) / 1000.0; // mm^3 -> cm^3
}

export function analyzeStlBuffer(
  buffer: ArrayBuffer,
  pricing: WorkshopSettings['pricing'],
): StlAnalysisResult {
  const loader = new STLLoader();
  const geometry = loader.parse(buffer);
  geometry.computeBoundingBox();

  const box = geometry.boundingBox || new THREE.Box3();
  const size = new THREE.Vector3();
  box.getSize(size);

  const x = Math.max(1, Math.round(size.x * 10) / 10);
  const y = Math.max(1, Math.round(size.y * 10) / 10);
  const z = Math.max(1, Math.round(size.z * 10) / 10);

  const rawVolume = signedVolumeOfMesh(geometry);
  const boxVolumeCm3 = (x * y * z) / 1000;
  const volumeCm3 = Math.max(0.5, rawVolume > 0.1 ? rawVolume : boxVolumeCm3 * 0.35);

  const pos = geometry.getAttribute('position');
  const index = geometry.getIndex();
  const triangles = Math.round(index ? index.count / 3 : (pos ? pos.count / 3 : 0));

  // Estimate PLA+ weight with ~30% infill + outer walls (density 1.24 g/cm3)
  const effectiveSolidFactor = 0.45;
  const estimatedGrams = Math.max(5, Math.round(volumeCm3 * effectiveSolidFactor * 1.24));
  // Approximate print speed (~12g/h + base warm-up/layers)
  const estimatedHours = Math.max(0.5, Math.round((estimatedGrams / 14 + 0.35) * 10) / 10);

  const estimatedPrice = computeQuoteEstimate(estimatedGrams, estimatedHours, pricing);
  const fitsBuildPlate = x <= MAX_X_MM && y <= MAX_Y_MM && z <= MAX_Z_MM;

  geometry.dispose();

  return {
    dimensionsMm: { x, y, z },
    dimensionsLabel: `${Math.round(x)} × ${Math.round(y)} × ${Math.round(z)} mm`,
    volumeCm3: Math.round(volumeCm3 * 10) / 10,
    triangles,
    fitsBuildPlate,
    estimatedGrams,
    estimatedHours,
    estimatedPrice,
    fileSizeBytes: buffer.byteLength,
  };
}
