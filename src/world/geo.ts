import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/** Per-vertex finish, so a whole street can share one material and one draw call. */
export interface Finish {
  glow?: number;
  rough?: number;
  metal?: number;
}

type Tint = THREE.ColorRepresentation;

const _v = new THREE.Vector3();
const _nm = new THREE.Matrix3();
const _c = new THREE.Color();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();
const _p = new THREE.Vector3();

export const T = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));

const cache = new Map<string, THREE.BufferGeometry>();
const once = (key: string, make: () => THREE.BufferGeometry) => {
  let g = cache.get(key);
  if (!g) cache.set(key, (g = make()));
  return g;
};

const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);

export class Batch {
  private pos: number[] = [];
  private nor: number[] = [];
  private col: number[] = [];
  private mat: number[] = [];
  private idx: number[] = [];
  private stack: THREE.Matrix4[] = [new THREE.Matrix4()];

  /** Everything added inside fn is placed relative to m. */
  at(m: THREE.Matrix4, fn: () => void) {
    this.stack.push(this.stack[this.stack.length - 1].clone().multiply(m));
    fn();
    this.stack.pop();
    return this;
  }

  add(g: THREE.BufferGeometry, m: THREE.Matrix4 | null, color: Tint, f: Finish = {}) {
    const top = this.stack[this.stack.length - 1];
    _m.copy(top);
    if (m) _m.multiply(m);
    _nm.getNormalMatrix(_m);
    const flip = _m.determinant() < 0;
    const base = this.pos.length / 3;
    const p = g.attributes.position;
    const n = g.attributes.normal;
    // The city's custom shaders shade in display space, like the illustrated signs.
    _c.set(color).convertLinearToSRGB();
    const glow = f.glow ?? 0;
    const rough = f.rough ?? 0.85;
    const metal = f.metal ?? 0;
    for (let i = 0; i < p.count; i++) {
      _v.fromBufferAttribute(p, i).applyMatrix4(_m);
      this.pos.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(n, i).applyMatrix3(_nm).normalize();
      this.nor.push(_v.x, _v.y, _v.z);
      this.col.push(_c.r, _c.g, _c.b);
      this.mat.push(glow, rough, metal);
    }
    const ix = g.index;
    const count = ix ? ix.count : p.count;
    for (let i = 0; i < count; i += 3) {
      const a = base + (ix ? ix.getX(i) : i);
      const b = base + (ix ? ix.getX(i + 1) : i + 1);
      const d = base + (ix ? ix.getX(i + 2) : i + 2);
      if (flip) this.idx.push(a, d, b);
      else this.idx.push(a, b, d);
    }
    return this;
  }

  /** Plain box, centred on x/z, with y as its centre. */
  box(w: number, h: number, d: number, x: number, y: number, z: number, color: Tint, f?: Finish, rx = 0, ry = 0, rz = 0) {
    return this.add(UNIT_BOX, T(x, y, z, rx, ry, rz, w, h, d), color, f);
  }

  /** Box with softened edges, for anything the camera can get close to. */
  rbox(
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    color: Tint,
    f?: Finish,
    r = 0.03,
    rx = 0,
    ry = 0,
    rz = 0
  ) {
    const rr = Math.min(r, w * 0.49, h * 0.49, d * 0.49);
    const g = once(
      `rb${w.toFixed(3)},${h.toFixed(3)},${d.toFixed(3)},${rr.toFixed(3)}`,
      () => new RoundedBoxGeometry(w, h, d, 1, rr)
    );
    return this.add(g, T(x, y, z, rx, ry, rz), color, f);
  }

  cyl(
    rt: number,
    rb: number,
    h: number,
    x: number,
    y: number,
    z: number,
    color: Tint,
    f?: Finish,
    seg = 12,
    rx = 0,
    ry = 0,
    rz = 0
  ) {
    const g = once(`cy${rt},${rb},${h.toFixed(3)},${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg));
    return this.add(g, T(x, y, z, rx, ry, rz), color, f);
  }

  ball(r: number, x: number, y: number, z: number, color: Tint, f?: Finish, sx = 1, sy = 1, sz = 1, seg = 12) {
    const g = once(`sp${seg}`, () => new THREE.SphereGeometry(1, seg, Math.max(6, Math.round(seg * 0.7))));
    return this.add(g, T(x, y, z, 0, 0, 0, r * sx, r * sy, r * sz), color, f);
  }

  /** Round bar between two points. */
  bar(ax: number, ay: number, az: number, bx: number, by: number, bz: number, r: number, color: Tint, f?: Finish, seg = 6) {
    const a = new THREE.Vector3(ax, ay, az);
    const b = new THREE.Vector3(bx, by, bz);
    const len = a.distanceTo(b);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    const g = once(`br${seg}`, () => new THREE.CylinderGeometry(1, 1, 1, seg));
    return this.add(g, new THREE.Matrix4().compose(a.add(b).multiplyScalar(0.5), q, new THREE.Vector3(r, len, r)), color, f);
  }

  /** Cable hanging between two points. */
  cable(
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    sag: number,
    r = 0.014,
    color: Tint = '#14181a'
  ) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      pts.push(new THREE.Vector3(ax + (bx - ax) * t, ay + (by - ay) * t - sag * 4 * t * (1 - t), az + (bz - az) * t));
    }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, r, 4);
    this.add(g, null, color, { rough: 0.8 });
    g.dispose();
    return this;
  }

  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aMat', new THREE.Float32BufferAttribute(this.mat, 3));
    g.setIndex(
      this.pos.length / 3 > 65535
        ? new THREE.Uint32BufferAttribute(this.idx, 1)
        : new THREE.Uint16BufferAttribute(this.idx, 1)
    );
    g.computeBoundingSphere();
    this.pos = [];
    this.nor = [];
    this.col = [];
    this.mat = [];
    this.idx = [];
    return g;
  }
}

/** Horizontal sections: height, x radius, z radius, x and z offsets. */
export type Section = [number, number, number, number?, number?];

export function loft(rings: Section[], power = 2, sides = 16, folds = 0) {
  const positions: number[] = [];
  const indices: number[] = [];
  const shape = (v: number) => Math.sign(v) * Math.abs(v) ** (2 / power);
  rings.forEach(([y, w, d, x = 0, z = 0], i) => {
    for (let j = 0; j < sides; j++) {
      const a = (j * Math.PI * 2) / sides;
      const k = 1 + folds * Math.sin(3 * a + 1.3 * i) * Math.cos(2 * a - i);
      positions.push(x + w * k * shape(Math.sin(a)), y, z + d * k * shape(Math.cos(a)));
      if (!i) continue;
      const p = j + (i - 1) * sides;
      const q = ((j + 1) % sides) + (i - 1) * sides;
      indices.push(p, q, p + sides, q, q + sides, p + sides);
    }
  });
  const last = (rings.length - 1) * sides;
  for (let j = 1; j < sides - 1; j++) indices.push(0, j + 1, j, last, last + j, last + j + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

export function plate(points: [number, number][], depth = 0.04, bevel = 0.008) {
  const path = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.ExtrudeGeometry(path, {
    depth,
    bevelEnabled: !!bevel,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
    curveSegments: 1,
  }).translate(0, 0, -depth / 2);
}
