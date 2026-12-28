import * as THREE from 'three';
import { Batch, T } from './geo';
import { rng, TAU } from './math';
import { Signs } from './signs';

const magenta = '#fb2ac6';
const cyan = '#17e8ff';
const steel = '#181930';
const ink = '#08091a';
const lit = { glow: 1 };
const wall = new THREE.PlaneGeometry();

function skyline() {
  const b = new Batch();
  const r = rng(762);
  const palette = ['#1c1a39', '#101731', '#15152b', '#212342', '#131331', '#0e1029'];

  function tower(x: number, z: number, w: number, h: number, d: number, accent: string, close = false) {
    const base = r.pick(palette);
    const form = r.int(0, 3);
    const crown = r.range(0.5, 2.8);
    const roof = h - crown;
    const glow = { glow: r.range(0.42, 0.95) };
    // Turn the glass lobby, lit corners, and signage toward the centre of the city.
    const angle = Math.abs(z) > Math.abs(x) ? (z < 0 ? 0 : Math.PI) : (-Math.sign(x) * Math.PI) / 2;
    b.at(T(x, 0, z, 0, angle), () => {
      b.box(w, roof, d, 0, roof / 2, 0, base);
      const roofW = w * (form === 2 ? 0.98 : 0.78);
      b.box(roofW, crown, d * 0.87, 0, h - crown * 0.5, 0, base);
      b.box(roofW + 0.12, 0.12, d * 0.88, 0, h - 0.42, 0, accent, glow);
      b.box(w + 0.14, 0.18, d + 0.1, 0, roof - 0.53, 0, ink);
      if (form === 0 || form === 1) {
        const pipe = h * (form === 0 ? 0.75 : 0.31);
        b.box(w * 0.19, h * 0.92, d * 1.055, w * 0.32, h * 0.46, 0, ink);
        b.box(w * 0.025, pipe, 0.07, w * 0.392, h * 0.9 - pipe / 2, d * 0.53, accent, glow);
        b.box(w * 0.08, 0.13, 0.08, w * 0.31, h * 0.9, d * 0.53, accent, glow);
      } else {
        const sw = w * 0.13;
        for (let i = 0; i < 3; i++) b.box(w + 0.02, 0.07, d + 0.02, 0, roof - 0.9 - i * 0.38, 0, accent, { glow: 0.58 });
        b.box(sw, h * 0.87, d * 1.02, -w * 0.32, h * 0.435, 0, ink);
      }
      if (r.chance(0.8)) {
        for (let i = 0; i < r.int(2, 4); i++) {
          const ah = r.range(1.5, 4.5),
            ax = r.range(-0.33, 0.33) * w;
          b.box(0.055, ah, 0.055, ax, h + ah / 2, 0, steel);
          b.box(0.12, 0.17, 0.12, ax, h + ah, 0, magenta, { glow: 2 });
        }
      }
      const winCol = r.pick([accent, '#8589ff', '#51a4ff', '#b083ff']);
      // Banks of windows are recessed between the ribs, never a uniform checkerboard.
      for (let s = -1; s <= 1; s++) {
        if (s && !close && r.chance(0.65)) continue;
        const wide = s ? d : w;
        const den = close ? 1.2 : 1.6;
        const cols = Math.max(4, Math.floor(wide / 0.58));
        const bias = r.range(0.07, 0.26);
        b.at(T((s * w) / 2, 0, s ? 0 : d / 2, 0, (s * Math.PI) / 2), () => {
          const stripe = r.chance(0.5);
          for (let y = 4; y < roof - 2; y += den) {
            if (r.chance(0.33)) continue;
            let count = r.chance(bias) ? cols : 0;
            for (let j = 0; j < cols; j++) {
              if (count <= 0 && r.chance(bias)) count = r.int(1, 4);
              if (count-- <= 0) continue;
              const x0 = wide * ((j + 0.5) / cols - 0.5) * 0.91;
              b.add(wall, T(x0, y, 0.024, 0, 0, 0, stripe ? 0.34 : 0.18, stripe ? 0.1 : 0.38), winCol, {
                glow: r.range(0.18, 0.72),
              });
            }
          }
          if (close) {
            for (const edge of [-0.48, 0.48]) b.box(0.1, roof - 2, 0.14, wide * edge, (roof - 2) / 2, 0, ink);
            b.box(wide + 0.4, 0.32, 0.6, 0, 5.45, 0.1, '#12182b');
            b.box(wide * 0.94, 0.08, 0.22, 0, 5.36, 0.36, accent, glow);
          }
        });
      }
    });
  }

  for (let i = 0; i < 94; i++) {
    const az = (i * TAU) / 94;
    const radius = r.range(61, 105);
    const h = r.range(14, 55) * (0.21 + Math.min(0.79, Math.abs(Math.cos(az)) * 2.4));
    tower(
      Math.cos(az) * radius,
      Math.sin(az) * radius,
      r.range(4, 10),
      h,
      r.range(4, 8),
      r.pick([cyan, magenta, '#7f74ff', '#096cd7'])
    );
  }
  for (const s of [-1, 1]) {
    const hue = s > 0 ? cyan : magenta;
    for (const dir of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const z = 25 + i * 6.7;
        const x = 8.5 + r.range(0, 2.6) + i * 0.4;
        tower(x * s, z * dir, r.range(4, 6.3), r.range(5, 14), 5.8, i % 2 ? hue : '#8466f8', true);
        tower((x + 8.3) * s, (z + 0.6) * dir, r.range(5, 9), r.range(22, 45), 6.5, i % 2 ? magenta : cyan);
      }
      for (let i = 0; i < 6; i++) {
        tower(
          (19 + i * 7.3) * s,
          r.range(7.2, 13.2) * dir,
          r.range(5, 8),
          r.range(14, 38),
          r.range(5, 7.2),
          i % 2 ? cyan : hue,
          true
        );
      }
    }
    tower(s * 14, -13, 7, s > 0 ? 27 : 22, 6, hue, true);
    tower(s * 14, -5.8, 7, 19, 6, s > 0 ? magenta : cyan, true);
    tower(s * 14, 8.1, 7, 25, 6, hue, true);
    tower(s * 8.6, 15.2, 6.8, 29, 7, hue, true);
    tower(s * 11, 22.2, 7, 18, 6, '#7f74ff');
    tower(s * 20, 20.2, 7, 35, 6, hue);
    tower(s * 11.16, -21.4, 5.8, s === 1 ? 11.3 : 15.8, 5.3, hue, true);
    tower(s * 12.7, -17.2, 5.3, s === 1 ? 21.5 : 12.6, 4.8, '#a162fc', true);
    tower(s * 4.72, -53.4, 3.6, s > 0 ? 11.6 : 7.9, 4.5, hue);
    tower(s * 5.63, -40.8, 4.5, s > 0 ? 4.8 : 8.32, 5.1, hue);
    tower(s * 3.43, -64.9, 2.6, s > 0 ? 8.32 : 12.7, 4.3, '#6953df');
  }
  return b.build();
}

function bridge(b: Batch, z: number, h: number) {
  b.at(T(0, h, z), () => {
    b.box(23, 0.37, 1.54, 0, 0, 0, '#181539');
    b.box(23, 0.07, 1.62, 0, 0.2, 0, '#6250ab', lit);
    b.box(23, 0.033, 1.26, 0, -0.25, 0, '#bd57ff', lit);
    for (let x = -11; x < 11; x += 1.18) {
      b.box(0.12, 0.45, 1.64, x, -0.015, 0, ink);
      b.box(0.27, 0.06, 1.49, x + 0.42, 0.25, 0, cyan, lit);
    }
    for (const s of [-1, 1]) {
      b.box(0.57, h, 1.2, s * 4.4, -h / 2, 0, ink);
      b.box(0.055, h, 0.05, s * 4.35, -h / 2, 0.61, cyan, { glow: 0.57 });
      b.bar(s * 4.42, -1.95, 0, s * 2.55, -0.1, 0, 0.22, ink);
      b.bar(s * 4.42, -1.95, 0.28, s * 2.55, -0.1, 0.28, 0.04, '#8154ee', lit);
    }
  });
}

function monorail() {
  const b = new Batch();
  for (let j = -2; j <= 2; j++) {
    b.at(T(j * 4.62, 0.85, 0), () => {
      b.rbox(4.53, 1.13, 1.05, 0, 0, 0, '#0b142b', {}, 0.17);
      b.box(4.46, 0.045, 1.075, 0, -0.31, 0, '#09cfee', lit);
      b.box(4.05, 0.03, 1.04, 0, 0.43, 0, '#8e70ff', lit);
      for (let i = -3; i <= 3; i++) {
        const x = i * 0.55;
        b.box(0.47, 0.35, 1.07, x, 0.08, 0, '#70b8fa', { glow: i % 3 === 1 ? 0.5 : 0.8 });
      }
    });
  }
  return b.build();
}

function shuttles(material: THREE.Material) {
  const b = new Batch();
  b.rbox(1.41, 0.4, 3.5, 0, -0.05, 0, '#242136', {}, 0.17);
  b.rbox(1.23, 0.56, 2.22, 0, 0.11, -0.25, '#0c1024', {}, 0.25);
  for (const s of [-1, 1]) {
    b.box(0.08, 0.07, 3.1, s * 0.67, -0.1, 0.01, cyan, lit);
    b.box(0.56, 0.08, 0.07, s * 0.32, -0.04, 1.75, '#e6fdff', lit);
    b.box(0.48, 0.11, 0.08, s * 0.34, -0.04, -1.75, '#ff2490', lit);
    b.box(0.07, 0.05, 1.46, s * 0.42, -0.23, -2.32, '#f139ae', { glow: 0.64 });
    for (const d of [-1, 1]) b.cyl(0.29, 0.35, 0.12, s * 0.59, -0.26, d * 1.17, '#2fcafa', lit, 8);
  }
  const r = rng(443);
  const vehicles = new THREE.InstancedMesh(b.build(), material, 16);
  vehicles.frustumCulled = false;
  const paths = Array.from({ length: vehicles.count }, (_, i) => ({
    offset: r.range(-0.6, 0.6) + (i % 2 ? 2.6 : -2.6),
    height: r.range(11, 14),
    phase: Math.floor((i % 8) / 2) * 26 + r.range(1, 10),
    speed: i % 2 ? 5.1 : 6.4,
  }));
  const m = new THREE.Matrix4();
  const run = (time: number) => {
    paths.forEach((p, i) => {
      const sign = i % 2 ? 1 : -1;
      const z = (((time * p.speed + p.phase) % 104) - 52) * sign;
      const y = p.height + Math.sin(time * 0.8 + i) * 0.22;
      if (i < 8) m.makeRotationY(sign === 1 ? 0 : Math.PI).setPosition(p.offset, y, z);
      else m.makeRotationY((Math.PI / 2) * sign).setPosition(z, y + 5, p.offset * 0.5);
      m.scale(scale.setScalar(0.52 * Math.min(1, (52 - Math.abs(z)) / 24)));
      vehicles.setMatrixAt(i, m);
    });
    vehicles.instanceMatrix.needsUpdate = true;
  };
  const scale = new THREE.Vector3();
  return { vehicles, run };
}

export function cityLimits(group: THREE.Group, moving: THREE.Group, mat: THREE.Material, signs: Signs) {
  const high = new THREE.Mesh(skyline(), mat);
  // Close buildings fill the depth buffer before the hundreds of far ones are drawn.
  high.renderOrder = 2;
  group.add(high);
  const bridgework = new Batch();
  bridge(bridgework, -34, 3.45);
  bridge(bridgework, 22, 6.7);
  bridgework.box(5.35, 3.28, 0.32, 0, 5.98, 12.25, '#251139');
  for (const s of [-1, 1]) {
    bridgework.box(0.06, 3.23, 0.38, s * 2.7, 5.98, 12.25, s > 0 ? cyan : magenta, lit);
    bridgework.box(0.2, 3.6, 0.36, s * 2, 5.95, 12.5, ink);
  }
  signs.put(group, 'round', 0, 5.98, 12.08, 5.25, Math.PI, 5);
  group.add(new THREE.Mesh(bridgework.build(), mat));
  const train = new THREE.Mesh(monorail(), mat);
  const traffic = shuttles(mat);
  moving.add(train, traffic.vehicles);
  return (time: number) => {
    const t = time % 32;
    train.position.set(t < 16 ? (t - 6.3) * 6.6 : (20.5 - t) * 6, t < 16 ? 3.45 : 6.7, t < 16 ? -34 : 22);
    train.visible = Math.abs(train.position.x) < 45;
    traffic.run(time);
  };
}
