// Rumah Sela — procedural house scene. Textures, plants and skies: Poly Haven (CC0).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { ColladaLoader } from 'three/addons/loaders/ColladaLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const BASE = new URL('./', import.meta.url).href;
const FL = 0.6;          // floor level: raised plinth for the monsoon
const STOREY = 3.3;
const PITCH = THREE.MathUtils.degToRad(27);
const EAVE = 0.95;

/* ---------- house specs ---------- */
export const MODELS = {
  lme1: { name: 'LME-1', dae: 'models/lme1/LME-1_reduced.dae' },
  rona: {
    name: 'Sela Rona', storeys: 1,
    // roof blocks: x, z centre, w (x), d (z). Front faces +z.
    roofs: [{ x: 0, z: 0, w: 12.6, d: 10.4, at: STOREY }],
    // enclosed rooms (walls); the gap between roof and walls is the serambi
    walls: [{ x: 0, z: -1.2, w: 12.6, d: 8.0 }, { x: -4.3, z: 3.9, w: 4.0, d: 2.2 }],
    serambi: { x: 2.1, z: 4.0, w: 8.4, d: 2.4, cols: [[-2.0, 5.1], [6.2, 5.1]] },
    carport: { x: 9.6, z: 2.2, w: 5.6, d: 6.4 },
    feature: { wall: 1, side: 'front', from: -6.3, to: -2.3 },
    door: { x: 1.6 },
  },
  rimbun: {
    name: 'Sela Rimbun', storeys: 1,
    roofs: [{ x: 0, z: -0.6, w: 14.4, d: 10.0, at: STOREY }, { x: -4.4, z: 3.6, w: 5.6, d: 6.0, at: STOREY }],
    walls: [{ x: 0, z: -1.2, w: 14.4, d: 8.8 }, { x: -4.4, z: 4.0, w: 5.6, d: 4.4 }],
    serambi: { x: 3.4, z: 4.0, w: 7.6, d: 2.4, cols: [[7.1, 4.25]] },
    carport: { x: 10.8, z: 2.0, w: 5.6, d: 6.6 },
    feature: { wall: 1, side: 'front', from: -7.2, to: -1.6 },
    door: { x: 2.2 },
  },
  bayu: {
    name: 'Sela Bayu', storeys: 2,
    roofs: [{ x: 0, z: -0.8, w: 11.6, d: 9.6, at: STOREY * 2 }, { x: 1.4, z: 4.2, w: 7.4, d: 3.2, at: STOREY, into: 2.4 }],
    walls: [{ x: 0, z: -0.8, w: 11.6, d: 9.6 }],
    serambi: { x: 1.4, z: 5.2, w: 7.4, d: 2.4, cols: [[-2.0, 6.15], [4.8, 6.15]] },
    carport: { x: 9.2, z: 2.4, w: 5.6, d: 6.4 },
    feature: { wall: 0, side: 'front', from: -5.8, to: -2.2, storey: 1 },
    door: { x: 1.4 },
  },
};

export const MOODS = {
  pagi:  { hdr: 'kloofendal_48d_partly_cloudy_puresky', exposure: 1.0, sun: [-0.3, 0.55, 0.85], sunColor: 0xfff3e2, sunI: 4.2, envI: 0.5, rot: 1.2, lamps: 0 },
  petang:{ hdr: 'qwantani_late_afternoon_puresky', exposure: 0.85, sun: [-0.7, 0.32, 0.62], sunColor: 0xffd6a8, sunI: 3.6, envI: 0.85, rot: 2.6, lamps: 0.15 },
  senja: { hdr: 'qwantani_dusk_2_puresky', exposure: 1.15, sun: [-0.8, 0.12, 0.5], sunColor: 0xff9b6a, sunI: 0.9, envI: 0.75, rot: 2.4, lamps: 1 },
};

/* ---------- materials ---------- */
const texLoader = new THREE.TextureLoader();
const texCache = new Map();
function tex(name, kind, srgb) {
  const key = name + kind;
  if (!texCache.has(key)) {
    const t = texLoader.load(`${BASE}tex/${name}_${kind}.jpg`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    texCache.set(key, t);
  }
  return texCache.get(key);
}
// size: metres one texture tile covers. UVs below are written in metres.
function pbr(name, size, extra = {}) {
  const mk = (k, s) => { const t = tex(name, k, s).clone(); t.repeat.set(1 / size, 1 / size); t.needsUpdate = true; return t; };
  const arm = mk('arm');
  return new THREE.MeshStandardMaterial({
    map: mk('diff', true), normalMap: mk('nor'), roughnessMap: arm, aoMap: arm, metalnessMap: null,
    roughness: 1, metalness: 0, ...extra,
  });
}

function makeMaterials() {
  return {
    plaster: Object.assign(pbr('white_plaster_02', 1.6, { color: 0xeeeae2, normalScale: new THREE.Vector2(0.6, 0.6) }), { map: null, aoMap: null }),
    plasterBare: Object.assign(pbr('white_rough_plaster', 1.2, { color: 0xa9a49b }), { map: null }),
    plinth: Object.assign(pbr('grey_plaster', 1.2, { color: 0xb9b5ad }), { map: null }),
    roofGrey: pbr('grey_roof_tiles', 2.6, { color: 0x8c8f92, side: THREE.DoubleSide }),
    roofClay: pbr('clay_roof_tiles', 3.2, { color: 0xb59a8a, side: THREE.DoubleSide }),
    timber: pbr('brown_planks_05', 1.0, { color: 0xc89c74 }),
    floorTile: pbr('large_grey_tiles', 2.4, { color: 0xffffff }),
    concrete: Object.assign(pbr('brushed_concrete', 2.5, { color: 0xc7c2b8 }), { map: null }),
    grass: pbr('leafy_grass', 2.2, { color: 0x9cc070 }),
    soil: pbr('brushed_concrete', 3, { color: 0x8a6b52 }),
    frame: new THREE.MeshStandardMaterial({ color: 0x2b2d2e, roughness: 0.42, metalness: 0.55 }),
    fascia: new THREE.MeshStandardMaterial({ color: 0x3a3b3b, roughness: 0.6 }),
    soffit: new THREE.MeshStandardMaterial({ color: 0xf1eee8, roughness: 0.9 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x1d262b, roughness: 0.04, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 3, emissive: 0xffb36b, emissiveIntensity: 0 }),
    door: pbr('brown_planks_05', 0.9, { color: 0x9a6a46 }),
    rebar: new THREE.MeshStandardMaterial({ color: 0x6b4a36, roughness: 0.7, metalness: 0.5 }),
    truss: new THREE.MeshStandardMaterial({ color: 0x9aa0a4, roughness: 0.45, metalness: 0.7 }),
    lamp: new THREE.MeshStandardMaterial({ color: 0xfff2dc, emissive: 0xffcf8f, emissiveIntensity: 0 }),
  };
}

/* ---------- geometry helpers ---------- */
function box(w, h, d, mat, x, y, z) {
  const g = new THREE.BoxGeometry(w, h, d);
  boxUV(g, w, h, d);
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
// metre-based UVs on a box so textures keep their real size
function boxUV(g, w, h, d) {
  const uv = g.attributes.uv, n = g.attributes.normal, p = g.attributes.position;
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i));
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (ny > 0.5) uv.setXY(i, x, z); else if (nx > 0.5) uv.setXY(i, z, y); else uv.setXY(i, x, y);
  }
  g.setAttribute('uv1', uv.clone());
}

// a wall panel lying in local XY with rectangular holes, extruded along +Z by t
function wallPanel(len, h, t, holes, mat) {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(len, 0); s.lineTo(len, h); s.lineTo(0, h); s.lineTo(0, 0);
  for (const o of holes) {
    const p = new THREE.Path();
    p.moveTo(o.x, o.y); p.lineTo(o.x, o.y + o.h); p.lineTo(o.x + o.w, o.y + o.h); p.lineTo(o.x + o.w, o.y); p.lineTo(o.x, o.y);
    s.holes.push(p);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false });
  // re-map UVs in metres: faces use x/y; hole reveals use z
  const uv = g.attributes.uv, pos = g.attributes.position;
  g.computeVertexNormals();
  const n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const nz = Math.abs(n.getZ(i)), nx = Math.abs(n.getX(i));
    if (nz > 0.5) uv.setXY(i, pos.getX(i), pos.getY(i));
    else if (nx > 0.5) uv.setXY(i, pos.getZ(i), pos.getY(i));
    else uv.setXY(i, pos.getX(i), pos.getZ(i));
  }
  g.setAttribute('uv1', uv.clone());
  const m = new THREE.Mesh(g, mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}

// hip roof over rectangle (w along x, d along z) at eave height y0, centred at x,z
function hipRoof(w, d, y0, mat) {
  const W = w / 2, D = d / 2, t = Math.tan(PITCH);
  const r = Math.min(W, D), h = r * t;
  const ridgeHalf = Math.abs(W - D);
  const alongX = W >= D;
  const A = alongX ? [-ridgeHalf, h, 0] : [0, h, -ridgeHalf];
  const B = alongX ? [ridgeHalf, h, 0] : [0, h, ridgeHalf];
  const c = { lf: [-W, 0, D], rf: [W, 0, D], rb: [W, 0, -D], lb: [-W, 0, -D] };
  const pos = [], uvs = [];
  const slope = 1 / Math.cos(PITCH);
  // each face: list of verts; uv u along eave, v up the slope (metres)
  function face(verts, eaveDir, inward) {
    const base = verts.length === 4 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 2]];
    for (const tri of base) for (const k of tri) {
      const v = verts[k];
      pos.push(v[0], v[1], v[2]);
      const u = v[0] * eaveDir[0] + v[2] * eaveDir[2];
      const dist = (r - Math.abs(r - (v[0] * inward[0] + v[2] * inward[2] + r))) ;
      uvs.push(u, (v[1] / t) * slope + 0 * dist);
    }
  }
  const fA = alongX ? A : A, fB = alongX ? B : B;
  if (alongX) {
    face([c.lf, c.rf, B, A], [1, 0, 0], [0, 0, -1]);       // front
    face([c.rb, c.lb, A, B], [-1, 0, 0], [0, 0, 1]);       // back
    face([c.rf, c.rb, B], [0, 0, -1], [-1, 0, 0]);          // right
    face([c.lb, c.lf, A], [0, 0, 1], [1, 0, 0]);            // left
  } else {
    face([c.lf, c.rf, B], [1, 0, 0], [0, 0, -1]);
    face([c.rb, c.lb, A], [-1, 0, 0], [0, 0, 1]);
    face([c.rf, c.rb, A, B], [0, 0, -1], [-1, 0, 0]);
    face([c.lb, c.lf, B, A], [0, 0, 1], [1, 0, 0]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setAttribute('uv1', new THREE.Float32BufferAttribute(uvs, 2));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.position.y = y0;
  m.castShadow = m.receiveShadow = true;
  return m;
}

/* ---------- house builder ---------- */
function buildHouse(spec, M, stage = 5, roofMat) {
  const g = new THREE.Group();
  const top = spec.storeys * STOREY;
  const allRoofs = spec.roofs;

  // site pad + plinth
  const pad = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
  for (const r of [...spec.walls, spec.serambi]) {
    pad.minX = Math.min(pad.minX, r.x - r.w / 2); pad.maxX = Math.max(pad.maxX, r.x + r.w / 2);
    pad.minZ = Math.min(pad.minZ, r.z - r.d / 2); pad.maxZ = Math.max(pad.maxZ, r.z + r.d / 2);
  }
  if (stage === 0) {
    g.add(box(pad.maxX - pad.minX + 3, 0.05, pad.maxZ - pad.minZ + 3, M.soil, (pad.minX + pad.maxX) / 2, 0.02, (pad.minZ + pad.maxZ) / 2));
    for (const r of spec.walls) for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      g.add(box(0.06, 0.9, 0.06, M.timber, r.x + sx * r.w / 2, 0.45, r.z + sz * r.d / 2));
    }
    for (const r of spec.walls) {
      g.add(box(r.w, 0.012, 0.012, M.lamp, r.x, 0.8, r.z + r.d / 2)); g.add(box(r.w, 0.012, 0.012, M.lamp, r.x, 0.8, r.z - r.d / 2));
      g.add(box(0.012, 0.012, r.d, M.lamp, r.x - r.w / 2, 0.8, r.z)); g.add(box(0.012, 0.012, r.d, M.lamp, r.x + r.w / 2, 0.8, r.z));
    }
    return g;
  }
  for (const r of [...spec.walls, spec.serambi]) {
    const p = box(r.w + 0.3, FL, r.d + 0.3, stage >= 5 ? M.plinth : M.plasterBare, r.x, FL / 2, r.z);
    g.add(p);
  }
  if (stage === 1) {
    for (const r of spec.walls) {
      const nx = Math.ceil(r.w / 4), nz = Math.ceil(r.d / 4);
      for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
        if (i > 0 && i < nx && j > 0 && j < nz) continue;
        const x = r.x - r.w / 2 + (r.w / nx) * i, z = r.z - r.d / 2 + (r.d / nz) * j;
        for (const [dx, dz] of [[-0.07, -0.07], [0.07, -0.07], [0.07, 0.07], [-0.07, 0.07]]) g.add(box(0.025, 1.4, 0.025, M.rebar, x + dx, FL + 0.7, z + dz));
      }
    }
    return g;
  }
  if (stage >= 4) {
    const s = spec.serambi;
    const tile = box(s.w, 0.02, s.d, M.floorTile, s.x, FL + 0.01, s.z);
    g.add(tile);
    // steps
    for (let i = 0; i < 3; i++) g.add(box(2.2, FL / 3, 0.32, stage >= 5 ? M.floorTile : M.plasterBare, spec.door.x, FL / 3 * (i + 0.5), s.z + s.d / 2 + 0.15 + 0.32 * (2 - i) + 0.01));
  }
  if (stage < 1) return g;

  // columns on serambi + frame columns at corners (structure stage)
  const colMat = stage >= 5 ? M.plaster : M.plasterBare;
  const colH = (spec.storeys === 2 && spec.serambi.z > 4.5 ? STOREY : top);
  for (const [cx, cz] of spec.serambi.cols) g.add(box(0.3, colH, 0.3, colMat, cx, FL + colH / 2, cz));
  if (stage === 2) {
    for (const r of spec.walls) for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const n = Math.ceil(r.w / 4);
      for (let i = 0; i <= n; i++) {
        const x = r.x - r.w / 2 + (r.w / n) * i;
        if (sz === 1 || sz === -1) g.add(box(0.25, top, 0.25, M.plasterBare, x, FL + top / 2, r.z + sz * r.d / 2));
      }
      for (let s = 1; s <= spec.storeys; s++) {
        g.add(box(r.w, 0.35, 0.25, M.plasterBare, r.x, FL + STOREY * s - 0.17, r.z + r.d / 2));
        g.add(box(r.w, 0.35, 0.25, M.plasterBare, r.x, FL + STOREY * s - 0.17, r.z - r.d / 2));
        g.add(box(0.25, 0.35, r.d, M.plasterBare, r.x - r.w / 2, FL + STOREY * s - 0.17, r.z));
        g.add(box(0.25, 0.35, r.d, M.plasterBare, r.x + r.w / 2, FL + STOREY * s - 0.17, r.z));
      }
      for (const [sx2, sz2] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const d = r.d, nz = Math.ceil(d / 4);
        for (let i = 1; i < nz; i++) g.add(box(0.25, top, 0.25, M.plasterBare, r.x + sx2 * r.w / 2, FL + top / 2, r.z - d / 2 + (d / nz) * i));
      }
    }
    return g;
  }

  // walls with openings
  const inside = (x, z, skip) => spec.walls.some((r, i) => i !== skip && Math.abs(x - r.x) < r.w / 2 - 0.05 && Math.abs(z - r.z) < r.d / 2 - 0.05);
  const T = 0.2;
  const wallMat = stage >= 5 ? M.plaster : M.plasterBare;
  spec.walls.forEach((r, wi) => {
    const sides = [
      { name: 'front', len: r.w, ox: r.x - r.w / 2, oz: r.z + r.d / 2 - T, rot: 0, along: [1, 0], out: [0, 1] },
      { name: 'back', len: r.w, ox: r.x + r.w / 2, oz: r.z - r.d / 2 + T, rot: Math.PI, along: [-1, 0], out: [0, -1] },
      { name: 'right', len: r.d, ox: r.x + r.w / 2 - T, oz: r.z + r.d / 2, rot: Math.PI / 2, along: [0, -1], out: [1, 0] },
      { name: 'left', len: r.d, ox: r.x - r.w / 2 + T, oz: r.z - r.d / 2, rot: -Math.PI / 2, along: [0, 1], out: [-1, 0] },
    ];
    for (const s of sides) {
      for (let st = 0; st < spec.storeys; st++) {
        const holes = [];
        const isFront = s.name === 'front';
        const doorHere = isFront && st === 0 && Math.abs((spec.door.x - r.x)) < r.w / 2 && Math.abs(spec.serambi.z - spec.serambi.d / 2 - (r.z + r.d / 2)) < 0.3;
        const n = Math.max(1, Math.round(s.len / 3.4));
        for (let i = 0; i < n; i++) {
          const cx = (s.len / n) * (i + 0.5);
          const wx = s.ox + s.along[0] * cx + s.out[0] * 0.5, wz = s.oz + s.along[1] * cx + s.out[1] * 0.5;
          if (inside(wx, wz, wi)) continue;
          const wide = isFront || s.name === 'back';
          const w = wide ? 1.8 : 1.2;
          if (doorHere && Math.abs(r.x - r.w / 2 + cx - spec.door.x) < 1.9) continue;
          if (spec.feature && spec.feature.wall === wi && spec.feature.side === s.name && (spec.feature.storey ?? 0) === st) {
            const fx = r.x - r.w / 2 + cx;
            if (fx > spec.feature.from && fx < spec.feature.to) continue;
          }
          holes.push({ x: cx - w / 2, y: st === 0 ? 0.95 : 0.9, w, h: 1.55, kind: 'win' });
        }
        if (doorHere && stage >= 3) holes.push({ x: spec.door.x - (r.x - r.w / 2) - 0.6, y: 0, w: 1.2, h: 2.3, kind: 'door' });
        const panel = wallPanel(s.len, STOREY, T, stage >= 3 ? holes : [], wallMat);
        panel.rotation.y = s.rot;
        panel.position.set(s.ox, FL + st * STOREY, s.oz);
        g.add(panel);
        if (stage < 4) continue;
        // frames, glass, door
        for (const o of holes) {
          const fr = new THREE.Group();
          if (o.kind === 'win') {
            const d = 0.08;
            fr.add(box(o.w, 0.06, d, M.frame, o.x + o.w / 2, o.y + 0.03, 0.06));
            fr.add(box(o.w, 0.06, d, M.frame, o.x + o.w / 2, o.y + o.h - 0.03, 0.06));
            fr.add(box(0.06, o.h, d, M.frame, o.x + 0.03, o.y + o.h / 2, 0.06));
            fr.add(box(0.06, o.h, d, M.frame, o.x + o.w - 0.03, o.y + o.h / 2, 0.06));
            fr.add(box(0.05, o.h, d, M.frame, o.x + o.w / 2, o.y + o.h / 2, 0.06));
            fr.add(box(o.w, 0.05, d, M.frame, o.x + o.w / 2, o.y + o.h * 0.72, 0.06));
            const gl = box(o.w - 0.1, o.h - 0.1, 0.01, stage >= 5 ? M.glass : M.frame, o.x + o.w / 2, o.y + o.h / 2, 0.06);
            gl.castShadow = false;
            fr.add(gl);
            // sill
            fr.add(box(o.w + 0.12, 0.05, 0.26, M.plinth, o.x + o.w / 2, o.y - 0.025, T + 0.02));
          } else if (stage >= 5) {
            fr.add(box(o.w, o.h, 0.06, M.door, o.x + o.w / 2, o.y + o.h / 2, 0.08));
            fr.add(box(0.04, 0.5, 0.04, M.frame, o.x + o.w - 0.18, o.y + 1.05, 0.15));
          }
          fr.rotation.y = s.rot;
          fr.position.set(s.ox, FL + st * STOREY, s.oz);
          g.add(fr);
        }
      }
      // timber feature cladding
      if (stage >= 5 && spec.feature && spec.feature.wall === wi && spec.feature.side === s.name) {
        const f = spec.feature, st = f.storey ?? 0;
        const fw = f.to - f.from;
        const clad = box(fw, STOREY - 0.05, 0.04, M.timber, (f.from + f.to) / 2, FL + st * STOREY + STOREY / 2, r.z + r.d / 2 + 0.02);
        // vertical boards: rotate UV
        const uv = clad.geometry.attributes.uv;
        for (let i = 0; i < uv.count; i++) { const a = uv.getX(i), b = uv.getY(i); uv.setXY(i, b, a); }
        g.add(clad);
      }
    }
    // floor band on two-storey
    if (spec.storeys === 2 && stage >= 3) {
      g.add(box(r.w + 0.08, 0.22, r.d + 0.08, wallMat, r.x, FL + STOREY, r.z));
    }
  });

  if (stage < 4) return g;

  // roofs
  for (const rf of allRoofs) {
    const y0 = FL + rf.at;
    const R = hipRoof(rf.w + EAVE * 2, rf.d + EAVE * 2, y0 - 0.02, roofMat);
    R.position.x = rf.x; R.position.z = rf.z;
    g.add(R);
    // soffit + fascia
    const sw = rf.w + EAVE * 2, sd = rf.d + EAVE * 2;
    const so = box(sw, 0.03, sd, M.soffit, rf.x, y0 - 0.05, rf.z);
    so.castShadow = false;
    g.add(so);
    const fz = 0.22;
    g.add(box(sw + 0.04, fz, 0.035, M.fascia, rf.x, y0 - fz / 2 + 0.01, rf.z + sd / 2));
    g.add(box(sw + 0.04, fz, 0.035, M.fascia, rf.x, y0 - fz / 2 + 0.01, rf.z - sd / 2));
    g.add(box(0.035, fz, sd + 0.04, M.fascia, rf.x + sw / 2, y0 - fz / 2 + 0.01, rf.z));
    g.add(box(0.035, fz, sd + 0.04, M.fascia, rf.x - sw / 2, y0 - fz / 2 + 0.01, rf.z));
    // serambi ceiling lights
  }

  // carport: flat slab on slim columns
  const c = spec.carport;
  if (c) {
    g.add(box(c.w, 0.22, c.d, M.plaster, c.x, FL + 2.75, c.z));
    g.add(box(c.w + 0.06, 0.06, c.d + 0.06, M.fascia, c.x, FL + 2.88, c.z));
    for (const [sx, sz] of [[1, 1], [1, -1]]) g.add(box(0.2, 2.75 + FL, 0.2, M.frame, c.x + sx * (c.w / 2 - 0.25), (2.75 + FL) / 2, c.z + sz * (c.d / 2 - 0.25)));
    g.add(box(c.w, 0.12, c.d + 2, M.concrete, c.x, 0.06, c.z + 1));
  }

  // downlights in serambi (glow at dusk)
  const s = spec.serambi;
  const lampY = FL + (spec.storeys === 2 && s.z > 4.5 ? STOREY : top) - 0.06;
  for (let i = 0; i < 3; i++) {
    const l = box(0.18, 0.02, 0.18, M.lamp, s.x - s.w / 3 + (s.w / 3) * i, lampY, s.z);
    l.castShadow = false; l.userData.lamp = true;
    g.add(l);
  }
  return g;
}


/* ---------- coconut palm, drawn in code ---------- */
const PALM = {};
function palmMats() {
  if (!PALM.trunk) {
    PALM.trunk = new THREE.MeshStandardMaterial({ color: 0x8a7a66, roughness: 0.95 });
    PALM.leaf = new THREE.MeshStandardMaterial({ color: 0x5f7a3a, roughness: 0.75, side: THREE.DoubleSide });
    PALM.leafDry = new THREE.MeshStandardMaterial({ color: 0x9a8a55, roughness: 0.8, side: THREE.DoubleSide });
  }
  return PALM;
}
function rand(seed) { let s = seed * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }
export function makePalm(height = 9, seed = 1) {
  const R = rand(seed), m = palmMats();
  const g = new THREE.Group();
  const lean = (R() - 0.5) * 0.35, dir = R() * Math.PI * 2;
  const pts = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    pts.push(new THREE.Vector3(Math.cos(dir) * lean * height * t * t, height * t, Math.sin(dir) * lean * height * t * t));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const tube = new THREE.TubeGeometry(curve, 40, 0.16, 10, false);
  // taper + rings
  const p = tube.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / height;
    const c = curve.getPoint(Math.min(1, Math.max(0, y)));
    const ring = 1 + 0.06 * Math.sin(y * height * 9);
    const k = (1.25 - 0.45 * y) * ring;
    p.setX(i, c.x + (p.getX(i) - c.x) * k); p.setZ(i, c.z + (p.getZ(i) - c.z) * k);
  }
  tube.computeVertexNormals();
  const trunk = new THREE.Mesh(tube, m.trunk); trunk.castShadow = true; g.add(trunk);
  const crown = curve.getPoint(1);
  const n = 14 + Math.floor(R() * 5);
  for (let f = 0; f < n; f++) {
    const az = (f / n) * Math.PI * 2 + R() * 0.3;
    const up = 0.55 - R() * 0.9;            // initial pitch of the frond
    const len = 3.6 + R() * 1.2;
    const dry = R() < 0.1;
    const pos = [];
    const seg = 18;
    const spine = [];
    for (let i = 0; i <= seg; i++) {
      const t = i / seg;
      const pitch = up - t * t * 1.6;        // droops toward the tip
      const r = t * len;
      spine.push(new THREE.Vector3(Math.cos(az) * r * Math.cos(pitch * 0.6), Math.sin(pitch) * r * 0.55 + 0.0, Math.sin(az) * r * Math.cos(pitch * 0.6)));
    }
    // leaflets: thin blades both sides, hanging down
    for (let i = 2; i < seg; i++) {
      const a = spine[i], b = spine[i + 1];
      const along = b.clone().sub(a).normalize();
      const side = new THREE.Vector3().crossVectors(along, new THREE.Vector3(0, 1, 0)).normalize();
      const t = i / seg, ll = 0.9 * Math.sin(Math.PI * Math.min(1, t * 1.15)) + 0.15;
      for (const sgn of [-1, 1]) for (let k = 0; k < 2; k++) {
        const base = a.clone().lerp(b, k * 0.5);
        const tip = base.clone().addScaledVector(side, sgn * ll).add(new THREE.Vector3(0, -ll * 0.55, 0)).addScaledVector(along, ll * 0.35);
        const w = along.clone().multiplyScalar(0.07);
        pos.push(base.x, base.y, base.z, base.x + w.x, base.y + w.y, base.z + w.z, tip.x, tip.y, tip.z);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    const fr = new THREE.Mesh(geo, dry ? m.leafDry : m.leaf);
    fr.castShadow = true;
    fr.position.copy(crown);
    g.add(fr);
  }
  return g;
}


/* ---------- shrubs, drawn in code ---------- */
const BUSH = {};
export function makeBush(size = 0.8, seed = 1, tone = 0) {
  const R = rand(seed + 101);
  if (!BUSH.mats) {
    const n = tex('leafy_grass', 'nor').clone(); n.repeat.set(3, 3); n.needsUpdate = true;
    BUSH.mats = [0x3f5a2a, 0x4b6a2f, 0x56722f, 0x36502a].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, normalMap: n, normalScale: new THREE.Vector2(2.5, 2.5) }));
    BUSH.flower = new THREE.MeshStandardMaterial({ color: 0xd8344a, roughness: 0.7 });
  }
  const g = new THREE.Group();
  const parts = 4 + Math.floor(R() * 4);
  for (let i = 0; i < parts; i++) {
    const geo = new THREE.IcosahedronGeometry(size * (0.45 + R() * 0.25), 3);
    const p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const v = new THREE.Vector3().fromBufferAttribute(p, k);
      const nn = 1 + 0.12 * Math.sin(v.x * 23 + seed) * Math.sin(v.y * 19 + i) * Math.sin(v.z * 17) + (R() - 0.5) * 0.08;
      v.multiplyScalar(nn); p.setXYZ(k, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, BUSH.mats[(tone + i) % BUSH.mats.length]);
    const a = R() * Math.PI * 2, r = size * 0.35 * R();
    m.position.set(Math.cos(a) * r, size * (0.35 + R() * 0.3), Math.sin(a) * r);
    m.scale.y = 0.8 + R() * 0.3;
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  }
  if (tone === 2) for (let i = 0; i < 10; i++) {   // bunga raya dots
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.035 + R() * 0.02, 6, 4), BUSH.flower);
    const a = R() * Math.PI * 2, e = R() * 1.2;
    f.position.set(Math.cos(a) * Math.cos(e) * size * 0.62, size * 0.55 + Math.sin(e) * size * 0.5, Math.sin(a) * Math.cos(e) * size * 0.62);
    g.add(f);
  }
  return g;
}

/* ---------- landscape ---------- */
/* ---------- scene ---------- */
export async function createScene(canvas, opts = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: !!opts.still, powerPreference: 'high-performance' });
  renderer.setPixelRatio(opts.pixelRatio ?? Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xc9d3d8, 40, 150);
  const camera = new THREE.PerspectiveCamera(opts.fov ?? 32, 1, 0.1, 600);
  const M = makeMaterials();

  // ground
  const ground = new THREE.Mesh(new THREE.CircleGeometry(160, 64), M.grass);
  ground.rotation.x = -Math.PI / 2;
  { const uv = ground.geometry.attributes.uv, p = ground.geometry.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i), p.getY(i));
    ground.geometry.setAttribute('uv1', uv.clone()); }
  ground.receiveShadow = true;
  scene.add(ground);

  const sun = new THREE.DirectionalLight(0xffffff, 3);
  sun.castShadow = true;
  const sm = opts.shadowSize ?? 2048;
  sun.shadow.mapSize.set(sm, sm);
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 120 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4;
  scene.add(sun, sun.target);

  const lampLights = [];
  const hemi = new THREE.HemisphereLight(0xdbe8ff, 0x55623e, 0.15);
  scene.add(hemi);

  // plants

  const site = new THREE.Group(); scene.add(site);
  let house = null, current = {};
  const hdrCache = {};
  const rgbe = new RGBELoader();
  const pmrem = new THREE.PMREMGenerator(renderer);

  function landscape(spec, stage = 5) {
    const veg = !!opts.vegetation;
    site.clear();
    const s = spec.serambi;
    const front = Math.max(...spec.walls.map(r => r.z + r.d / 2), s.z + s.d / 2);
    // path from gate to steps
    const path = box(1.6, 0.04, 9, M.concrete, spec.door.x, 0.02, front + 0.9 + 4.5);
    site.add(path);
    let k = 0;
    if (stage >= 5 && veg) {
    // shrubs along the plinth
    for (const r of spec.walls) {
      const fz = r.z + r.d / 2 + 0.7;
      if (fz < front - 0.5) continue;
      for (let x = r.x - r.w / 2 + 0.6; x < r.x + r.w / 2 - 0.4; x += 0.95) {
        if (Math.abs(x - spec.door.x) < 1.4) continue;
        const b = makeBush(0.75 + (k % 3) * 0.12, k++, k % 5 === 0 ? 2 : k % 2); b.position.set(x, 0, fz); site.add(b);
      }
    }
    for (let x = s.x - s.w / 2 + 0.6; x < s.x + s.w / 2; x += 0.9) {
      if (Math.abs(x - spec.door.x) < 1.6) continue;
      const b = makeBush(0.6 + (k % 2) * 0.12, k++, k % 4 === 0 ? 2 : 1); b.position.set(x, 0, s.z + s.d / 2 + 0.55); site.add(b);
    }
    }
    // trees: front-left and far right, framing the view
    if (veg) for (const [x, z, h, sd] of [[-12, 6, 10.5, 3], [-14.5, 2.5, 8.5, 7], [17, -6, 11, 5], [14, -10, 9, 11], [-9, -12, 12, 13]]) {
      const pm = makePalm(h, sd); pm.position.set(x, 0, z); site.add(pm);
    }
    // tree line far away
    if (veg) for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const rr = 55 + (i * 37) % 30;
      const pm = makePalm(9 + (i * 13) % 6, i + 20); pm.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr); site.add(pm);
    }
    // low boundary hedge on the lot front
    if (veg) for (let x = -16; x < 18; x += 1.1) {
      if (Math.abs(x - spec.door.x) < 1.2 || Math.abs(x - spec.carport.x) < 2.4) continue;
      const b = makeBush(0.85, k++, 3); b.scale.set(1.3, 0.75, 1); b.position.set(x, 0, front + 10.5); site.add(b);
    }
    // driveway to carport
    site.add(box(4, 0.04, 8.5, M.concrete, spec.carport.x, 0.02, spec.carport.z + spec.carport.d / 2 + 4.7));
  }

  async function setMood(name) {
    const m = MOODS[name];
    if (!hdrCache[m.hdr]) {
      const t = await rgbe.loadAsync(`${BASE}hdr/${m.hdr}.hdr`);
      t.mapping = THREE.EquirectangularReflectionMapping;
      hdrCache[m.hdr] = { bg: t, env: pmrem.fromEquirectangular(t).texture };
    }
    const h = hdrCache[m.hdr];
    scene.background = h.bg;
    scene.environment = h.env;
    scene.backgroundRotation.y = scene.environmentRotation.y = m.rot;
    scene.environmentIntensity = m.envI;
    scene.backgroundIntensity = 1;
    renderer.toneMappingExposure = m.exposure;
    sun.color.set(m.sunColor); sun.intensity = m.sunI;
    sun.position.set(...m.sun).normalize().multiplyScalar(60);
    M.glass.emissiveIntensity = m.lamps * 0.55;
    M.lamp.emissiveIntensity = m.lamps * 6;
    for (const l of lampLights) l.intensity = m.lamps * 6;
    scene.fog.color.set(m.fog ?? 0xc9d3d8);
    current.mood = name;
  }


  // a client's own SketchUp model (exported as .dae)
  const customCache = {};
  async function loadCustom(url, { log } = {}) {
    if (!customCache[url]) {
      const dae = await new ColladaLoader().loadAsync(url);
      const root = dae.scene;
      const drop = [];
      const mats = new Map();
      root.traverse(o => {
        if (o.isLineSegments || o.isLine || o.isPoints) { drop.push(o); return; }
        if (!o.isMesh) return;
        o.castShadow = o.receiveShadow = true;
        const conv = m => {
          if (mats.has(m)) return mats.get(m);
          const name = (m.name || '').toLowerCase();
          const glass = /glass|kaca/.test(name) || (m.transparent && m.opacity < 0.9);
          let n;
          if (glass) n = M.glass;
          else {
            const metal = /steel|metal|frame/.test(name);
            n = new THREE.MeshStandardMaterial({ name: m.name, color: m.color ? m.color.clone() : 0xffffff, map: m.map || null, roughness: metal ? 0.4 : 0.88, metalness: metal ? 0.6 : 0, side: THREE.DoubleSide });
            if (!n.map && !metal) { n.normalMap = M.plaster.normalMap; n.normalScale = new THREE.Vector2(0.45, 0.45); n.roughnessMap = M.plaster.roughnessMap; }
            if (n.map) { n.map.colorSpace = THREE.SRGBColorSpace; n.map.anisotropy = 8; }
          }
          mats.set(m, n);
          return n;
        };
        o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material);
        // metre-based box projection so untextured faces can carry a plaster normal map
        const g = o.geometry, pos = g.attributes.position;
        if (pos && !g.attributes.uv) {
          g.computeVertexNormals();
          const nrm = g.attributes.normal, uv = new Float32Array(pos.count * 2), v = new THREE.Vector3(), n = new THREE.Vector3();
          const nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
          o.updateMatrixWorld(true);
          for (let i = 0; i < pos.count; i++) {
            v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
            n.fromBufferAttribute(nrm, i).applyMatrix3(nm).normalize();
            const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
            if (ay > ax && ay > az) { uv[i * 2] = v.x; uv[i * 2 + 1] = v.z; }
            else if (ax > az) { uv[i * 2] = v.z; uv[i * 2 + 1] = v.y; }
            else { uv[i * 2] = v.x; uv[i * 2 + 1] = v.y; }
          }
          g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        }
      });
      drop.forEach(o => o.parent && o.parent.remove(o));
      root.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(root);
      const c = b.getCenter(new THREE.Vector3());
      const wrap = new THREE.Group();
      root.position.sub(new THREE.Vector3(c.x, b.min.y, c.z));
      wrap.add(root);
      wrap.userData.size = b.getSize(new THREE.Vector3());
      wrap.userData.materials = [...new Set(mats.values())].map(m => m.name);
      customCache[url] = wrap;
    }
    if (house) scene.remove(house);
    house = customCache[url];
    scene.add(house);
    const sz = house.userData.size;
    site.clear();
    current.model = 'custom';
    return house.userData;
  }
  function frameCustom(az = -0.6, el = 0.18, dist = 1.0, tx = 0, ty = 0.38) {
    const sz = house.userData.size, R = Math.max(sz.x, sz.z, sz.y * 1.5);
    const d = R * 1.6 * dist / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 0.5;
    const side = new THREE.Vector3(Math.cos(az), 0, -Math.sin(az));
    const t = [side.x * tx * R, sz.y * ty, side.z * tx * R];
    setView({ pos: [Math.sin(az) * d * Math.cos(el), t[1] + Math.sin(el) * d, Math.cos(az) * d * Math.cos(el)], target: t });
    if (controls) { controls.minDistance = d * 0.5; controls.maxDistance = d * 1.8; }
  }

  async function setModel(key, { stage = 5, roof } = {}) {
    const spec = MODELS[key];
    if (spec.dae) {
      lampLights.forEach(l => scene.remove(l)); lampLights.length = 0;
      await loadCustom(BASE + spec.dae);
      current.model = key;
      if (!opts.still) frameCustom(...(opts.frame || [-0.5, 0.1, opts.small ? 1.35 : 0.72, opts.small ? 0 : -0.12, opts.small ? 0.05 : 0.12]));
      return;
    }
    if (house) { scene.remove(house); }
    const roofMat = (roof ?? current.roof ?? 'konkrit') === 'tanah-liat' ? M.roofClay : M.roofGrey;
    house = buildHouse(spec, M, stage, roofMat);
    scene.add(house);
    landscape(spec, stage);
    lampLights.forEach(l => scene.remove(l)); lampLights.length = 0;
    house.traverse(o => {
      if (o.userData.lamp) {
        const p = new THREE.PointLight(0xffc98a, 0, 6, 2);
        p.position.copy(o.position).add(new THREE.Vector3(0, -0.3, 0));
        lampLights.push(p); scene.add(p);
      }
    });
    if (current.mood) { const m = MOODS[current.mood]; for (const l of lampLights) l.intensity = m.lamps * 6; }
    if (controls && current.model && MODELS[current.model]?.dae) { controls.minDistance = 12; controls.maxDistance = 42; setView(opts.houseView || 'hero'); }
    Object.assign(current, { model: key, stage, roof: roof ?? current.roof ?? 'konkrit' });
  }

  const VIEWS = {
    hero:    { pos: [-17, 4.2, 23], target: [1.5, 2.6, 0] },
    front:   { pos: [1, 2.4, 26], target: [1, 2.8, 0] },
    corner:  { pos: [19, 3.4, 17], target: [1, 2.6, 0] },
    serambi: { pos: [-3.5, 1.9, 10.5], target: [3.5, 2.2, 3.0] },
    aerial:  { pos: [-22, 21, 22], target: [1, 1, 0] },
    back:    { pos: [-14, 3.2, -20], target: [0, 2.6, 0] },
    low:     { pos: [-9, 1.0, 14], target: [2, 3.6, 0] },
    stage:   { pos: [-21, 14, 25], target: [1.5, 1.0, 0] },
    card:    { pos: [-25, 7.5, 32], target: [2, 1.4, 0] },
    roof:    { pos: [-8, 6.5, 9], target: [-2, 4.2, 0] },
    window:  { pos: [-9.5, 2.2, 5.5], target: [-6.3, 1.9, -1.5] },
    plinth:  { pos: [-11, 1.1, 5.5], target: [-6.4, 0.9, -1.5] },
    carport: { pos: [16, 2.2, 12], target: [8, 1.8, 2] },
    door:    { pos: [0.2, 1.7, 9.2], target: [1.6, 1.8, 2.8] },
  };
  function setView(v) {
    const p = VIEWS[v] || v;
    camera.position.set(...p.pos);
    controls?.target.set(...p.target);
    camera.lookAt(...p.target);
    controls?.update();
  }

  let controls = null;
  if (opts.interactive) {
    controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 12; controls.maxDistance = 42;
    controls.minPolarAngle = 0.9; controls.maxPolarAngle = 1.5;
    controls.autoRotate = !!opts.autoRotate;
    controls.autoRotateSpeed = 0.35;
    controls.addEventListener('start', () => { controls.autoRotate = false; });
  }

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const ao = new GTAOPass(scene, camera, 16, 16);
  ao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1.2, scale: 1.1, samples: opts.still ? 24 : 12 });
  ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: opts.still ? 16 : 8 });
  ao.blendIntensity = 0.9;
  composer.addPass(ao);
  composer.addPass(new OutputPass());
  const draw = () => composer.render();

  function resize() {
    const w = canvas.clientWidth || opts.width, h = canvas.clientHeight || opts.height;
    renderer.setSize(w, h, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  await setMood(opts.mood || 'pagi');
  await setModel(opts.model || 'rona', { stage: opts.stage ?? 5, roof: opts.roof });
  if (!MODELS[opts.model || 'rona'].dae || opts.still) setView(opts.view || 'hero');
  resize();

  // wait for textures
  await new Promise(r => {
    const check = () => (THREE.DefaultLoadingManager.itemsLoaded >= THREE.DefaultLoadingManager.itemsTotal) ? r() : setTimeout(check, 60);
    THREE.DefaultLoadingManager.onLoad = r; check();
  });

  let running = false;
  function frame() {
    if (!running) return;
    controls?.update();
    draw();
    requestAnimationFrame(frame);
  }
  return {
    renderer, scene, camera, controls, current,
    setModel, setMood, setView, resize, loadCustom, frameCustom,
    render: draw,
    start() { if (!running) { running = true; frame(); } },
    stop() { running = false; },
  };
}
