import * as THREE from 'three';
import { CYAN, PINK } from './data';
import { Batch, plate, T } from './geo';
import { rng } from './math';
import { citySurface, sky } from './render';
import { Signs } from './signs';
import { cityLimits } from './skyline';

const lit = { glow: 1 };
const dim = { glow: 0.46 };
const lamp = '#b1fbff';
const candy = '#ff2eba';
const indigo = '#a17cff';
const black = '#060615';
const titanium = '#212443';
const dark = '#0d1021';
const slate = '#181c37';
const halfPi = Math.PI / 2;

// Each street face has its own coordinate system. Z=0 is the shopfront, +Z the pavement.
function block(
  parent: THREE.Group,
  x: number,
  z: number,
  yaw: number,
  mat: THREE.Material,
  fill: (b: Batch, root: THREE.Group) => void
) {
  const root = new THREE.Group();
  const b = new Batch();
  fill(b, root);
  root.add(new THREE.Mesh(b.build(), mat));
  root.position.set(x, 0, z);
  root.rotation.y = yaw;
  parent.add(root);
  return root;
}

function column(b: Batch, x: number, h: number, color: string, width = 0.44) {
  b.box(width, h, 0.54, x, h / 2, 0, dark);
  b.box(width * 0.82, h - 1.2, 0.15, x, h / 2 + 0.14, 0.22, titanium);
  b.box(width * 0.15, h - 1.3, 0.05, x, h / 2 + 0.24, 0.308, color, lit);
  b.box(width * 1.26, 0.7, 0.77, x, 0.35, 0.04, slate);
  b.box(width * 1.28, 0.046, 0.8, x, 0.63, 0.04, color, dim);
  for (let k = 0; k < 4; k++) b.box(width * 0.32, 0.025, 0.014, x, 0.44 - k * 0.058, 0.44, black);
}

function arcade(b: Batch, signs: Signs, root: THREE.Group, bowl: boolean) {
  const neon = bowl ? candy : CYAN;
  const steel = bowl ? '#26142e' : '#101e35';
  const hue = bowl ? '#861960' : '#035277';
  const dir = bowl ? -1 : 1;
  const w = 7.26;
  const top = bowl ? 14 : 18;
  b.box(w, top - 3, 4.6, 0, (top + 3) / 2, -2.47, dark);
  b.box(w, 3.12, 2.1, 0, 1.54, -3.61, dark);
  b.box(w, 0.12, 3.43, 0, 0.04, -0.86, titanium);
  b.box(6.9, 0.052, 0.087, 0, 0.069, 0.86, neon, dim);
  for (const s of [-1, 1]) {
    b.box(0.37, 3.25, 2.98, s * 3.48, 1.54, -1.43, steel);
    column(b, s * 3.47, 6, neon, 0.46);
    b.box(0.09, top - 6.3, 0.24, s * 3.54, (top + 5.57) / 2, 0, neon, lit);
    b.box(0.35, top - 6.31, 0.65, s * 3.31, (top + 5.6) / 2, -0.1, slate);
    // The returning side of the shop is visible from the mouth of the avenue.
    for (let y = 5; y < top; y += 2.2) {
      b.box(0.12, 0.04, 4.55, s * 3.65, y, -2.43, neon, dim);
      b.box(0.11, 0.22, 4.6, s * 3.67, y - 0.2, -2.43, slate);
    }
  }
  // Deep flared fascias and overhangs break up the stacked tower silhouettes.
  b.box(7.9, 0.3, 5.07, 0.15 * dir, 4.68, -1.97, slate);
  b.box(8.04, 0.044, 5.13, 0.15 * dir, 4.57, -1.97, neon, lit);
  b.box(7.65, 0.38, 4.95, 0.12 * dir, 5.08, -2.03, black);
  b.box(6.88, 1.4, 0.32, 0, 3.72, 0.02, black);
  b.box(6.78, 1.28, 0.24, 0, 3.72, 0.082, hue);
  b.box(7.3, 0.19, 1.46, 0, 2.94, 0.2, black);
  b.box(7.27, 0.065, 1.52, 0, 2.96, 0.21, neon, lit);
  b.box(7.22, 0.022, 1.43, 0, 2.83, 0.16, bowl ? indigo : lamp, dim);
  for (let k = 0; k < 8; k++) {
    b.box(0.18, 0.085, 0.095, -3.17 + k * 0.9, 2.82, 0.66, bowl ? '#ffc8f5' : lamp, lit);
  }
  signs.put(root, bowl ? 'bowl' : 'exchange', 0, 3.72, 0.21, 6.09, 0, bowl ? 1 : 4);

  for (let row = 0; row < 5; row++) {
    const y = 6.38 + row * 1.66;
    b.box(6.37, 1.31, 0.14, 0, y, -0.132, steel);
    b.box(6.38, 0.1, 0.29, 0, y - 0.64, 0, titanium);
    for (let k = 0; k < 11; k++) {
      const x = (k - 5) * 0.561;
      b.box(0.45, 1.18, 0.13, x, y, -0.04, black);
      const on = (k * 7 + row * (bowl ? 1 : 5)) % 9;
      if (on < 4) {
        b.box(0.36, 1.13, 0.02, x, y, 0.034, on === 3 ? indigo : neon, { glow: 0.1 + 0.072 * on });
        b.box(0.41, 0.058, 0.04, x, y + 0.1, 0.075, black);
      }
    }
    b.box(4.7, 0.036, 0.057, 0.59 * dir, y + 0.59, 0.09, neon, { glow: row % 2 ? 0.3 : 0.72 });
  }
  // Stacked air-handling units, louvers, conduit, maintenance lights.
  b.box(2.34, 5.28, 0.99, dir * 2.42, 8.06, 0.08, dark);
  for (let j = 0; j < 13; j++) b.box(1.81, 0.063, 0.22, dir * 2.36, 6.19 + j * 0.12, 0.51, steel);
  for (let j = 0; j < 3; j++) b.box(0.19, 0.062, 0.13, dir * (2.63 + j * 0.26), 5.8, 0.56, neon, lit);
  for (let i = 0; i < 2; i++) {
    b.cyl(0.072, 0.072, 5.1, dir * (0.78 + i * 0.24), 7.85, 0.37, titanium);
    b.cyl(0.087, 0.087, 0.17, dir * (0.78 + i * 0.24), 6.3, 0.37, neon, dim);
  }
  const bx = -dir * 2.4;
  for (const h of [5.53, 7.8]) b.bar(bx, h, -0.25, bx, h, 0.96, 0.062, titanium);
  b.box(1.15, 2.93, 0.27, bx, 6.68, 1.01, black);
  b.box(1.1, 2.88, 0.28, bx, 6.68, 1.03, neon, { glow: 0.19 });
  if (bowl) signs.put(root, 'bowlBlade', bx, 6.68, 1.18, 1.06, 0, 1);
  else {
    signs.put(root, 'emblem', bx, 6.67, 1.19, 1.05, 0, 4);
    for (let i = 0; i < 3; i++) {
      for (const d of [-1, 1]) b.box(0.53, 0.024, 0.28, bx, 6.67 + d * (0.85 + i * 0.15), 1.06, lamp, lit);
    }
  }
  if (bowl) foodStall(b, root, signs);
  else market(b, root, signs);
}

function foodStall(b: Batch, root: THREE.Group, signs: Signs) {
  b.box(6.2, 2.95, 0.2, 0, 1.55, -2.41, '#541540', lit);
  const r = rng(49);
  for (let j = 0; j < 3; j++) {
    const y = 1 + j * 0.53;
    b.box(5.7, 0.06, 0.2, 0, y, -2.19, black);
    b.box(5.7, 0.012, 0.2, 0, y - 0.036, -2.19, PINK, lit);
    for (let k = 0; k < 26; k++) {
      if (r.chance(0.17)) continue;
      const h = r.range(0.16, 0.36),
        x = -2.43 + k * 0.19;
      const bottle = r.pick([black, '#122c42', '#572a66', '#a42568']);
      b.cyl(0.049, 0.057, h, x, y + h / 2, -2.12, bottle, {}, 7);
      b.cyl(0.021, 0.024, 0.07, x, y + h, -2.12, bottle, {}, 6);
    }
  }
  for (let k = 0; k < 6; k++) {
    const x = (k - 2.5) * 0.77;
    b.bar(x, 2.94, -0.57, x, 2.45, -0.57, 0.014, black);
    b.cyl(0.096, 0.096, 0.55, x, 2.36, -0.57, black);
    b.ball(0.154, x, 2.36, -0.57, '#ff49ad', lit, 1, 1.43, 1, 14);
    for (const s of [-1, 1]) b.cyl(0.14, 0.14, 0.018, x, 2.36 + 0.11 * s, -0.57, '#ff94dd', lit, 14);
  }
  b.box(5.57, 1.05, 0.72, 0, 0.64, -0.16, '#12112c');
  b.box(5.76, 0.092, 0.89, 0, 1.2, -0.16, titanium);
  b.box(5.81, 0.04, 0.95, 0, 1.18, -0.15, CYAN, lit);
  b.box(5.59, 0.035, 0.76, 0, 0.21, -0.16, candy, lit);
  for (let i = 0; i < 23; i++) b.box(0.032, 0.83, 0.07, (i - 11) * 0.24, 0.66, 0.21, '#411836');
  for (const x of [-2.22, -1.1, 0, 1.1, 2.22]) {
    b.cyl(0.16, 0.079, 0.105, x, 1.27, 0.02, '#844776', {}, 12);
    b.cyl(0.155, 0.155, 0.023, x, 1.324, 0.02, '#ff90b8', dim, 12);
    b.cyl(0.045, 0.07, 0.59, x, 0.4, 0.7, titanium, {}, 8);
    b.cyl(0.2, 0.21, 0.097, x, 0.77, 0.7, black, {}, 12);
    b.cyl(0.2, 0.2, 0.017, x, 0.729, 0.7, PINK, lit, 12);
    b.add(new THREE.TorusGeometry(0.155, 0.012, 5, 14), T(x, 0.334, 0.7, halfPi), titanium);
  }
  b.box(0.71, 1.57, 0.16, 2.9, 1.79, 0.02, black);
  signs.put(root, 'menu', 2.9, 1.79, 0.11, 0.69, 0, 1);
  b.box(1.73, 1.44, 0.06, -2.3, 1.85, -0.82, black);
  signs.put(root, 'register', -2.3, 1.85, -0.78, 1.66);
}

function market(b: Batch, root: THREE.Group, signs: Signs) {
  b.box(6.61, 2.9, 1.77, 0, 1.55, -1.5, '#052435');
  signs.put(root, 'chart', 0, 1.65, -0.604, 6.2, 0, 4);
  for (const s of [-1, 1]) {
    b.box(0.09, 2.42, 0.11, s * 3.14, 1.65, -0.51, CYAN, lit);
    b.box(0.12, 2.7, 0.32, s * 3.25, 1.55, -0.38, titanium);
    b.box(1.27, 0.81, 0.52, s * 1.58, 0.52, 0.18, dark);
    b.box(1.48, 0.135, 0.68, s * 1.58, 0.97, 0.18, titanium);
    b.box(1.42, 0.047, 0.68, s * 1.58, 0.94, 0.19, lamp, lit);
    b.box(1.2, 0.037, 0.46, s * 1.58, 1.09, 0.16, '#006d8c', lit, 0.24);
    for (let i = 0; i < 5; i++) b.box(0.067, 0.023, 0.025, s * 1.58 - 0.16 + i * 0.09, 0.38, 0.44, CYAN, i < 3 ? lit : dim);
  }
}

function utility(b: Batch, root: THREE.Group, signs: Signs, water: boolean) {
  const hue = water ? CYAN : candy;
  const side = water ? -1 : 1;
  b.box(8, 6.35, 3, 0, 3.15, -1.86, dark);
  b.box(8.6, 0.24, 3.9, 0, 5.36, -1.18, slate);
  b.box(8.5, 0.058, 3.88, 0, 5.47, -1.15, hue, lit);
  b.box(7.45, 1.29, 0.47, 0, 4.37, -0.18, black);
  signs.put(root, water ? 'reservoir' : 'second', 0, 4.37, 0.07, 5.34, 0, water ? 3 : 2);
  for (const s of [-1, 1]) column(b, s * 3.82, 6.3, hue);
  if (water) {
    for (let i = -1; i <= 1; i++) {
      const x = 1.88 * i;
      b.cyl(0.7, 0.7, 3.42, x, 1.8, 0.19, '#0d506b', lit, 16);
      b.cyl(0.71, 0.71, 2.53 - i * 0.71, x, 1.35 - i * 0.355, 0.19, '#0a87b5', lit, 16);
      for (const z of [-0.17, 0.17, 0.39]) b.box(0.06, 3.2, 0.17, x + z, 1.82, 0.78, '#26cdea', dim);
      b.cyl(0.74, 0.74, 0.06, x, 2.62 - i * 0.71, 0.19, lamp, lit, 20);
      for (const y of [0.26, 3.44]) b.cyl(0.78, 0.78, 0.34, x, y, 0.19, titanium, {}, 16);
      b.cyl(0.8, 0.8, 0.04, x, 0.28, 0.19, CYAN, lit, 16);
    }
  } else {
    b.box(5, 3.5, 0.3, 0, 1.71, -0.14, '#2c0f36');
    for (let i = 0; i < 19; i++) b.box(4.86, 0.095, 0.078, 0, 0.12 + i * 0.164, 0.02, dark);
    for (const s of [-1, 1]) {
      b.box(0.08, 3.54, 0.1, s * 2.48, 1.76, 0.12, PINK, lit);
      b.box(0.8, 2.62, 0.76, s * 3.07, 1.3, 0.09, slate);
      b.box(0.68, 0.82, 0.06, s * 3.07, 1.68, 0.48, '#079fcc', lit);
      b.box(0.51, 0.085, 0.06, s * 3.07, 1.02, 0.48, lamp, lit);
    }
    signs.put(root, 'medical', 0, 1.85, 0.09, 1.91, 0, 2);
  }
  // High perpendicular wayfinding sign, also visible from the plaza.
  b.box(0.15, 1.71, 1.61, 3.75 * side, 5.68, 0.35, dark);
  signs.put(root, water ? 'drop' : 'medical', 3.84 * side, 5.68, 0.35, water ? 1.31 : 1.49, halfPi * side, water ? 3 : 2);
}

function relay(b: Batch, root: THREE.Group, signs: Signs) {
  b.box(11, 4.23, 3, 0, 2.07, -1.85, dark);
  b.box(11.24, 0.12, 3.81, 0, 4.22, -1.74, '#9360fd', lit);
  b.box(10.8, 1.28, 0.38, 0, 3.59, -0.23, slate);
  signs.put(root, 'jobs', 0, 3.54, -0.023, 6.52, 0, 5);
  signs.put(root, 'contract', 0, 1.52, -0.16, 3.8, 0, 5);
  for (const s of [-1, 1]) {
    const hue = s > 0 ? PINK : CYAN;
    column(b, s * 5.17, 4.1, hue);
    column(b, s * 2.32, 2.9, hue);
    b.box(1.62, 2.86, 0.32, s * 3.75, 1.44, 0.02, black);
    b.box(1.48, 2.82, 0.34, s * 3.75, 1.44, 0.024, hue, { glow: 0.28 });
    b.box(0.045, 2.81, 0.24, s * 3.75, 1.44, 0.12, hue, dim);
    b.box(1.66, 0.13, 0.35, s * 3.75, 2.81, 0.045, hue, lit);
    for (let i = 0; i < 3; i++) b.box(0.87, 0.09, 0.15, s * 3.75, 0.28 + 0.17 * i, 0.21, hue, lit);
  }
}

function serviceBay(b: Batch, root: THREE.Group, signs: Signs, transit: boolean) {
  const hue = transit ? CYAN : candy;
  b.box(6.5, 4.6, 0.23, 0, 2.3, -0.06, black);
  for (const s of [-1, 1]) {
    column(b, 3.13 * s, 5.18, hue, 0.35);
    b.box(0.34, 4.5, 0.22, s * 2.48, 2.26, 0.126, slate);
    b.box(0.063, 3.53, 0.038, s * 2.34, 2.33, 0.25, hue, dim);
    b.box(0.24, 2.9, 0.3, s * 1.89, 1.54, 0.2, dark);
    b.box(0.095, 2.76, 0.07, s * 1.83, 1.52, 0.37, indigo, dim);
  }
  b.box(6.43, 0.33, 1.57, 0, 4.36, 0.42, titanium);
  b.box(6.43, 0.047, 1.6, 0, 4.32, 0.45, hue, lit);
  for (let i = -3; i <= 3; i++) b.box(0.42, 0.042, 0.19, i * 0.86, 4.18, 0.87, lamp, lit);
  if (transit) {
    signs.put(root, 'arrivals', 0, 2.41, 0.125, 3.57);
    for (const x of [-0.92, 0.92]) {
      b.box(1.54, 0.48, 0.55, x, 0.25, 1.16, slate);
      b.box(1.58, 0.028, 0.6, x, 0.49, 1.16, hue, dim);
      b.box(1.6, 0.075, 0.6, x, 0.56, 1.16, titanium);
    }
  } else {
    signs.put(root, 'gate', 0, 3.32, 0.16, 4.16);
    for (let i = -4; i <= 4; i++) {
      b.box(0.376, 2.55, 0.13, i * 0.385, 1.32, 0.17, Math.abs(i) % 2 === 1 ? slate : dark);
      b.box(0.37, 0.15, 0.14, i * 0.385, 1.54, 0.19, hue, dim, 0.0, 0, -0.24);
    }
    b.box(0.07, 2.67, 0.17, 0, 1.33, 0.27, black);
    b.box(0.72, 0.28, 0.37, 0, 1.49, 0.295, black);
    b.box(0.48, 0.042, 0.038, 0, 1.5, 0.48, hue, lit);
  }
}

function interceptor(b: Batch, x: number, z: number, yaw: number, hue: string) {
  const body = plate(
    [
      [-2.12, 0.42],
      [-1.98, 0.79],
      [-0.92, 0.88],
      [1.2, 0.76],
      [2.15, 0.48],
      [2.09, 0.29],
      [-1.89, 0.275],
    ],
    1.74,
    0.055
  );
  const glass = plate(
    [
      [-1.59, 0.83],
      [-0.88, 1.2],
      [0.057, 1.21],
      [0.962, 0.803],
    ],
    1.48,
    0.04
  );
  b.at(T(x, 0, z, 0, yaw), () => {
    b.add(body, T(0, 0, 0, 0, -halfPi), titanium);
    b.add(glass, T(0, 0, 0, 0, -halfPi), black);
    b.box(1.56, 0.058, 0.99, 0, 1.243, -0.413, dark);
    b.box(1.72, 0.06, 0.22, 0, 1.12, -1.923, black);
    b.box(1.72, 0.032, 0.028, 0, 1.115, -2.04, hue, lit);
    b.box(1.88, 0.102, 0.052, 0, 0.42, 2.191, black);
    b.box(1.81, 0.034, 0.056, 0, 0.437, 2.196, lamp, lit);
    b.box(1.87, 0.065, 0.037, 0, 0.622, -2.12, candy, lit);
    b.box(1.73, 0.192, 0.24, 0, 0.279, -2, black);
    for (const side of [-1, 1]) {
      b.box(0.057, 0.34, 0.085, side * 0.57, 0.944, -1.93, dark);
      b.box(0.062, 0.102, 1.92, side * 0.93, 0.29, 0, black);
      b.box(0.078, 0.033, 1.82, side * 0.92, 0.332, 0, hue, lit);
      b.box(0.065, 0.025, 1.67, side * 0.899, 0.685, -0.075, hue, lit, 0.04);
      b.box(0.23, 0.075, 0.1, side * 0.942, 0.942, 0.599, titanium);
      b.bar(side * 0.77, 0.808, 0.89, side * 0.739, 1.207, 0.049, 0.021, titanium);
      b.bar(side * 0.77, 0.81, -0.66, side * 0.739, 1.21, -0.49, 0.031, titanium);
      for (const hub of [-1.4, 1.36]) {
        b.cyl(0.431, 0.431, 0.286, side * 0.875, 0.43, hub, black, {}, 22, 0, 0, halfPi);
        b.cyl(0.286, 0.286, 0.316, side * 0.875, 0.43, hub, titanium, {}, 22, 0, 0, halfPi);
        b.add(new THREE.TorusGeometry(0.288, 0.018, 5, 30), T(side * 1.042, 0.43, hub, 0, halfPi), hue, lit);
        for (let i = 0; i < 7; i++) {
          const a = (i * 2 * Math.PI) / 7;
          b.box(
            0.03,
            0.042,
            0.16,
            side * 1.031,
            0.43 + Math.sin(a) * 0.164,
            hub + Math.cos(a) * 0.164,
            black,
            {},
            -a + 0.32
          );
        }
      }
    }
  });
}

function cityFurniture(b: Batch) {
  const r = rng(988);
  for (const s of [-1, 1]) {
    const hue = s < 0 ? candy : CYAN;
    for (const z of [-1, 1]) {
      // Edge lighting along the two crossing boulevards.
      for (let i = 0; i < 6; i++) {
        const x = s * (6.95 + i * 2.35);
        b.box(2.28, 0.095, 0.32, x, 0.022, 3.36 * z, slate);
        b.box(1.68, 0.062, 0.071, x, 0.068, 3.33 * z, hue, lit);
      }
      for (let i = 0; i < 3; i++) {
        const x = (7.51 + i * 2.3) * s;
        b.cyl(0.097, 0.146, 0.64, x, 0.32, z * 3.36, dark, {}, 8);
        b.cyl(0.105, 0.115, 0.068, x, 0.535, z * 3.36, hue, lit, 8);
      }
      const a = s * 10.03;
      b.cyl(0.064, 0.092, 4.68, a, 2.34, z * 3.77, black, {}, 8);
      b.bar(a, 4.64, z * 3.77, a, 5.14, z * 2.93, 0.084, titanium);
      b.box(0.18, 0.14, 1.94, a, 5.15, z * 2, titanium);
      b.box(0.15, 0.064, 1.8, a, 5.07, z * 2, lamp, lit);
      if (z < 0)
        for (let i = 0; i < 4; i++) b.cable(s * 10.5, 8.9, 7, s * 10.53, 7, -6, 1.28 + r.next() * 1.41, 0.019, black);
    }
    // Street hardware behind the front two shops.
    for (let z = -29; z < -9; z += 2.3) {
      b.box(0.22, 0.072, 2.26, s * 5.25, 0.02, z, slate);
      b.box(0.07, 0.024, 1.73, s * 5.25, 0.061, z, hue, lit);
    }
    for (const z of [-14.42, -22.58, -23.9, -24.85, 9.7]) {
      const x = (z < 0 ? 5.12 : 8.9) * s;
      b.box(0.65, 0.91, 0.78, x, 0.455, z, dark);
      b.box(0.67, 0.23, 0.81, x, 0.75, z, titanium);
      b.box(0.74, 0.054, 0.86, x, 0.88, z, hue, lit);
      b.box(0.38, 0.08, 0.05, x, 0.51, z + 0.392, hue, dim);
    }
    for (const z of [8.75, -3.7]) {
      const x = 8.93 * s;
      b.box(1.18, 2.26, 1, x, 1.14, z, slate);
      b.box(1.32, 0.11, 1.11, x, 2.25, z, hue, lit);
      for (let j = 0; j < 5; j++)
        for (let i = 0; i < 5; i++) {
          b.box(0.116, 0.17, 0.08, x + (j - 2) * 0.204, 1 + i * 0.24, z + 0.488, r.pick([CYAN, indigo, PINK]), {
            glow: r.range(0.24, 0.68),
          });
        }
      b.box(0.72, 0.25, 0.07, x, 0.52, z + 0.5, black);
    }
  }
  interceptor(b, -12.22, -1.78, 1.26, candy);
  interceptor(b, 15.65, 1.82, -halfPi, CYAN);
  // Short spans of lights down the side streets, clear of the central skyline.
  for (const s of [-1, 1])
    for (let j = 0; j < 3; j++) {
      const a = s * (11 + j * 5);
      const sag = 1.05 + j * 0.32;
      b.cable(a, 5.8, -5, a - 1, 6.1, 6.7, sag, 0.016, black);
      for (let i = 1; i < 13; i++) {
        const u = i / 13;
        b.ball(0.068, a - u, 5.71 - 4 * sag * u * (1 - u) + 0.3 * u, -5 + 11.7 * u, i % 2 ? lamp : PINK, lit, 1, 1.28, 1, 6);
      }
    }
  // Service conduits spanning the back alley.
  for (let k = 0; k < 3; k++) b.cable(-7, 6.2 + k * 0.08, -40, 7, 7.3, -38, 1.34 + k * 0.26, 0.02, black);
  // Angular ribs under the relay balconies, visible on the reverse orbit.
  const bracket = plate(
    [
      [-0.12, 0],
      [0.12, 0],
      [0.12, 3.5],
      [0.96, 4.51],
      [0.96, 5],
      [0.74, 5],
      [0.74, 4.63],
      [-0.12, 3.61],
    ],
    0.29
  );
  for (const s of [-1, 1])
    for (const i of [-1, 0, 1]) {
      b.add(bracket, T(s * 7.86 + i, 0, 10.88, 0, Math.PI, 0, s, 1, 1), titanium);
    }
}

export function street(scene: THREE.Scene, moving: THREE.Group, clock: THREE.IUniform<number>) {
  const signs = new Signs();
  const mat = citySurface(clock);
  const city = new THREE.Group();
  const walls = [];
  scene.add(sky(), city);
  for (const s of [-1, 1]) {
    const shop = block(city, s * 8.33, -11.27, -s * 0.99, mat, (b, root) => arcade(b, signs, root, s === -1));
    // Test the boom in shop space: the serving counter is open, the side walls are not.
    shop.updateMatrix();
    const boxes = [
      new THREE.Box3(new THREE.Vector3(-3.63, 0, -4.8), new THREE.Vector3(3.63, 17, s === -1 ? -2.1 : -0.65)),
      new THREE.Box3(new THREE.Vector3(-3.63, 2.86, -4.8), new THREE.Vector3(3.63, 17, 0.31)),
      ...[-3.5, 3.5].map((x) => new THREE.Box3(new THREE.Vector3(x - 0.24, 0, -4.8), new THREE.Vector3(x + 0.24, 4, 0.25))),
    ];
    walls.push({ inverse: shop.matrix.clone().invert(), boxes });
    block(city, s * 5.96, -20.48, -s * 1.49, mat, (b, root) => utility(b, root, signs, s === 1));
    for (const side of [-1, 1])
      block(city, s * 10.4, side === 1 ? 7.99 : -5.9, -s * halfPi, mat, (b, root) => serviceBay(b, root, signs, side === s));
    signs.put(city, s > 0 ? 'number' : 'emblem', s * 8.68, 6.8, 11.49, 2.73, Math.PI);
  }
  block(city, 0, 12.92, Math.PI, mat, (b, root) => relay(b, root, signs));
  const furniture = new Batch();
  cityFurniture(furniture);
  city.add(new THREE.Mesh(furniture.build(), mat));
  const update = cityLimits(city, moving, mat, signs);
  return { update, targets: signs.targets, walls };
}
