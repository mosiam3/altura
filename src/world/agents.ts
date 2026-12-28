import * as THREE from 'three';
import { type Agent, CYAN } from './data';
import { Batch, loft, plate, T, type Section } from './geo';
import { clamp, damp, lerp, smooth, TAU, wander } from './math';
import { suitSurface } from './render';

const shell = '#121429';
const carbon = '#080916';
const panel = '#1e243d';
const black = '#03030c';
const seam = '#394565';
const polished = { rough: 0.12, metal: 0.88 };
const hard = { rough: 0.35, metal: 0.5 };
const light = { glow: 1.04 };
const dim = { glow: 0.63 };
const sides = [-1, 1] as const;
const halfPi = Math.PI / 2;

function helmet(b: Batch, eyes: Batch, a: Agent) {
  const { frame, color } = a;
  const hood = frame === 'pulse' || frame === 'oracle' || frame === 'wisp';
  const blade = frame === 'blade';
  const titan = frame === 'titan';
  if (hood) {
    b.add(
      loft(
        [
          [-0.235, 0.164, 0.173, 0, -0.044],
          [-0.16, 0.21, 0.22, 0, -0.055],
          [-0.025, 0.222, 0.248, 0, -0.031],
          [0.112, 0.215, 0.247, 0, -0.028],
          [0.19, 0.173, 0.201, -0.012, -0.038],
          [0.228, 0.093, 0.133, -0.019, -0.066],
          [0.239, 0.025, 0.051, -0.028, -0.084],
        ],
        2.15,
        24,
        0.032
      ),
      null,
      shell
    );
    b.add(
      loft(
        [
          [-0.19, 0.12, 0.12],
          [-0.11, 0.19, 0.133],
          [0, 0.201, 0.172],
          [0.092, 0.187, 0.166],
          [0.14, 0.135, 0.14],
          [0.157, 0.061, 0.071],
        ],
        2.4,
        24
      ),
      T(0, 0.007, 0.096),
      black,
      { rough: 0.32 }
    );
    // A separate lip around the opening lets the visor catch light under the hood.
    for (const s of sides) {
      b.bar(s * 0.011, 0.155, 0.209, s * 0.122, 0.119, 0.228, 0.011, panel);
      b.bar(s * 0.122, 0.119, 0.228, s * 0.183, 0.028, 0.179, 0.01, panel);
      b.bar(s * 0.183, 0.028, 0.179, s * 0.179, -0.087, 0.167, 0.009, panel);
      b.bar(s * 0.179, -0.087, 0.167, s * 0.132, -0.158, 0.161, 0.012, shell);
    }
  } else {
    b.add(
      loft(
        [
          [-0.206, 0.062, 0.089, 0, 0.036],
          [-0.166, 0.121, 0.165, 0, 0.016],
          [-0.088, 0.166, 0.191],
          [0.035, 0.178, 0.206],
          [0.107, 0.167, 0.193],
          [0.164, 0.142, 0.147],
          [0.197, 0.076, 0.081],
          [0.202, 0.01, 0.025],
        ],
        titan ? 3.5 : 2.4,
        20
      ),
      null,
      shell,
      polished
    );
    b.add(
      loft(
        [
          [-0.13, 0.087, 0.083],
          [-0.069, 0.154, 0.135],
          [0.011, 0.172, 0.148],
          [0.071, 0.154, 0.139],
          [0.08, 0.129, 0.09],
        ],
        2.65,
        18
      ),
      T(0, 0.003, 0.072),
      black,
      { rough: 0.22, metal: 0.1 }
    );
  }
  for (const s of sides) {
    const ear = hood ? 0.222 : 0.178;
    b.cyl(0.087, 0.096, 0.04, s * ear, 0, 0.005, carbon, hard, 12, 0, 0, halfPi);
    b.cyl(0.064, 0.064, 0.043, s * (ear + 0.007), 0, 0.005, panel, hard, 12, 0, 0, halfPi);
    b.add(new THREE.TorusGeometry(0.046, 0.006, 4, 16), T(s * (ear + 0.032), 0, 0.005, 0, halfPi, 0), color, dim);
    if (frame === 'horn' || frame === 'wisp') {
      b.add(
        plate(
          [
            [0, -0.067],
            [0.068, 0.097],
            [0.09, -0.075],
          ],
          0.08
        ),
        T(s * 0.11, 0.16, 0, -0.26, 0, 0, s, 1, 1),
        carbon,
        hard
      );
      b.add(
        plate(
          [
            [0.033, -0.027],
            [0.066, 0.053],
            [0.071, -0.04],
          ],
          0.009,
          0
        ),
        T(s * 0.11, 0.16, 0.069, -0.26, 0, 0, s, 1, 1),
        color,
        light
      );
    }
    if (blade || frame === 'horn') {
      b.add(
        plate(
          [
            [-0.23, 0],
            [-0.034, -0.145],
            [0.09, -0.073],
            [0.3, 0.107],
            [0.12, 0.05],
            [-0.145, 0.059],
          ],
          0.069
        ),
        T(s * 0.135, 0.079, 0, -0.12, s * 1.52, 0),
        carbon,
        polished
      );
      b.bar(s * 0.17, 0.104, 0.199, s * 0.232, 0.158, -0.252, 0.013, color, light);
    }
    if (titan) {
      b.add(
        plate(
          [
            [0, -0.142],
            [0.15, -0.086],
            [0.15, 0.106],
            [0.09, 0.14],
            [0, 0.095],
          ],
          0.067
        ),
        T(s * 0.154, -0.016, 0.107, 0, s * 1.38, 0, s),
        panel,
        hard
      );
      b.box(0.022, 0.057, 0.032, s * 0.206, 0.055, 0.11, color, light);
    }
    if (frame === 'pulse' || frame === 'wisp') {
      eyes.ball(0.033, s * 0.081, 0, 0.259, color, light, 0.91, 1.48, 0.39, 14);
      eyes.ball(0.022, s * 0.081, 0.004, 0.265, '#a3ffff', light, 0.91, 1.63, 0.42, 12);
    } else if (blade || frame === 'horn') {
      eyes.add(
        plate(
          [
            [0, -0.08],
            [0.156, 0.04],
            [0.141, -0.027],
            [0, -0.121],
          ],
          0.018,
          0.001
        ),
        T(0, 0.033, 0.227, 0, s * 0.32, 0, s),
        color,
        light
      );
    } else {
      const d = hood ? 0.274 : 0.222;
      eyes.rbox(0.155, 0.039, 0.023, s * 0.076, 0.008, d - 0.024, color, light, 0.011, 0, s * 0.295, s * 0.039);
      eyes.rbox(
        0.15,
        0.012,
        0.027,
        s * 0.076,
        0.009,
        d - 0.024,
        color === CYAN ? '#90ffff' : '#ffc6fc',
        light,
        0.003,
        0,
        s * 0.295,
        s * 0.039
      );
      b.bar(0.035 * s, -0.131, d - 0.052, 0.115 * s, -0.087, d - 0.052, 0.009, panel);
    }
  }
  if (blade)
    b.add(
      plate(
        [
          [-0.14, -0.013],
          [0.009, 0.065],
          [0.33, 0.181],
          [0.091, -0.071],
        ],
        0.09
      ),
      T(0, 0.102, -0.078, 0, halfPi),
      shell,
      polished
    );
  if (frame === 'mask') {
    b.bar(-0.19, 0.015, -0.065, -0.209, 0.278, -0.136, 0.009, carbon);
    b.ball(0.016, -0.209, 0.278, -0.136, color, light);
  }
}

function coat(b: Batch, a: Agent, w: number) {
  const { frame, color } = a;
  const long = frame === 'oracle';
  const lean = frame === 'blade' || frame === 'horn';
  const tank = frame === 'titan';
  const waist = w * 0.19;
  const chest = w * 0.257;
  const depth = tank ? 0.25 : 0.184;
  b.cyl(0.116, 0.13, 0.29, 0, 0.57, 0, carbon, hard);
  const torso: Section[] = [
    [-0.01, waist, 0.137],
    [-0.081, waist + 0.019, 0.166],
    [0.055, waist, 0.158],
    [0.16, waist * (lean ? 0.8 : 1.03), depth * 0.87],
    [0.232, waist * 1.08, depth * 0.96],
    [0.33, chest * 0.922, depth],
    [0.424, chest, depth],
    [0.48, chest - 0.02, depth - 0.018],
    [0.54, chest * 0.62, 0.108],
  ];
  b.add(loft(torso, 2.55, 18, 0.035), null, carbon);
  if (long) {
    b.add(
      loft(
        [
          [-0.74, 0.32, 0.246, 0, -0.048],
          [-0.7, 0.32, 0.24, 0, -0.048],
          [-0.038, 0.194, 0.183],
          [0.29, 0.224, 0.199],
        ],
        2.15,
        18,
        0.035
      ),
      null,
      shell
    );
    b.add(
      loft(
        [
          [-0.654, 0.319, 0.244, 0, -0.042],
          [-0.633, 0.318, 0.244, 0, -0.045],
        ],
        2.12
      ),
      null,
      color,
      dim
    );
  }
  for (const s of sides) {
    const side = s * (waist + 0.014);
    // Collar, inset chest plates, shoulder webbing and buckles.
    b.add(
      plate(
        [
          [-0.017, 0.28],
          [chest * 0.75, 0.255],
          [chest * 0.99, 0.408],
          [chest * 0.82, 0.463],
          [0.004, 0.439],
        ],
        0.038
      ),
      T(0, 0, depth - 0.01, -0.03, s * 0.29, 0, s),
      shell,
      hard
    );
    b.bar(s * 0.091, 0.274, depth + 0.007, s * chest * 0.76, 0.321, depth - 0.018, 0.007, seam);
    b.bar(s * chest * 0.82, 0.46, 0.117, s * chest * 0.6, 0.217, depth * 0.91, lean ? 0.012 : 0.026, black);
    b.box(0.053, 0.067, 0.027, s * chest * 0.7, 0.384, depth * 0.92, panel, hard, 0, s * 0.34, -s * 0.15);
    b.box(0.037, 0.012, 0.031, s * chest * 0.7, 0.385, depth * 0.923, color, light, 0, s * 0.34, -s * 0.15);
    if (tank || frame === 'mask') {
      b.rbox(0.087, 0.326, 0.127, s * 0.153, 0.28, -depth - 0.032, panel, hard, 0.024);
      b.box(0.04, 0.124, 0.02, s * 0.153, 0.29, -depth - 0.106, color, light);
    }
    if (!lean && !long) {
      b.rbox(0.13, 0.159, 0.104, side * 0.8, -0.025, 0.139, shell, hard, 0.026, 0, s * 0.52, s * 0.064);
      b.box(0.096, 0.045, 0.036, side * 0.91, 0.019, 0.184, panel, hard, 0, s * 0.55);
      b.box(0.033, 0.044, 0.021, side * 0.915, 0.002, 0.197, black, {}, 0, s * 0.55);
    }
    b.box(0.039, 0.015, 0.015, s * 0.125, 0.197, depth - 0.016, color, dim, 0, s * 0.25, 0.07);
  }
  b.add(
    loft(
      [
        [0.006, waist + 0.029, 0.176],
        [0.074, waist + 0.03, 0.18],
      ],
      2.7
    ),
    null,
    black,
    hard
  );
  b.rbox(0.091, 0.066, 0.035, 0, 0.04, 0.184, panel, hard, 0.01);
  b.box(0.057, 0.011, 0.014, 0, 0.04, 0.206, color, light);
  if (lean) {
    for (const s of sides) b.bar(0, 0.224, depth + 0.035, s * 0.107, 0.391, depth + 0.019, 0.018, color, light);
  } else {
    const r = tank ? 0.089 : 0.057;
    b.cyl(r + 0.029, r + 0.029, 0.053, 0, 0.333, depth + 0.014, black, polished, 16, halfPi);
    b.add(new THREE.TorusGeometry(r, 0.014, 7, 24), T(0, 0.333, depth + 0.044), color, light);
    b.cyl(r * 0.42, r * 0.42, 0.036, 0, 0.333, depth + 0.036, color, dim, 12, halfPi);
  }
  if (tank) {
    b.add(
      loft(
        [
          [0.041, waist + 0.064, 0.256],
          [0.17, waist + 0.078, 0.278],
          [0.291, chest, 0.249],
        ],
        2.4,
        20,
        0.045
      ),
      T(0, 0, -0.02),
      shell
    );
    b.add(
      loft(
        [
          [0.43, 0.351, 0.274],
          [0.538, 0.342, 0.24],
          [0.641, 0.272, 0.23],
        ],
        2.5
      ),
      null,
      carbon,
      hard
    );
    b.add(
      loft(
        [
          [0.593, 0.312, 0.255],
          [0.612, 0.304, 0.25],
        ],
        2.5
      ),
      null,
      color,
      dim
    );
  } else if (frame === 'pulse' || frame === 'blade' || frame === 'wisp') {
    const scarf = frame === 'pulse' || frame === 'wisp';
    const scale = scarf ? 1 : 0.75;
    b.add(
      loft(
        [
          [0.46, 0.17, 0.164],
          [0.525, 0.211, 0.184],
          [0.604, 0.214, 0.189],
        ],
        2.4,
        24
      ),
      T(0, 0, 0, 0.01, 0, 0.07, scale, 1, scale),
      color,
      { glow: 0.31 }
    );
    b.add(
      loft(
        [
          [-0.036, 0.176, 0.189],
          [-0.003, 0.251, 0.225],
          [0.045, 0.254, 0.224],
          [0.059, 0.208, 0.187],
        ],
        2.26,
        30,
        0.025
      ),
      T(0, 0.501, 0.014, 0.21, -0.08, -0.14, scale, 1, scale),
      color,
      { glow: 0.9 }
    );
    b.add(
      loft(
        [
          [-0.052, 0.214, 0.185],
          [-0.018, 0.239, 0.213],
          [0.022, 0.253, 0.216],
          [0.04, 0.212, 0.199],
        ],
        2.35,
        24,
        0.025
      ),
      T(0, 0.563, 0.002, -0.04, 0.19, 0.119, scale, 1, scale),
      color,
      { glow: 0.6 }
    );
    b.add(
      loft(
        [
          [-0.009, 0.244, 0.207],
          [0.002, 0.25, 0.218],
          [0.011, 0.214, 0.197],
        ],
        2.35,
        24
      ),
      T(0, 0.594, 0.006, -0.05, 0.19, 0.119, scale, 1, scale),
      color,
      light
    );
  } else {
    b.add(
      loft(
        [
          [0.48, 0.214, 0.19],
          [0.59, 0.238, 0.19],
          [0.656, 0.237, 0.208],
        ],
        2.3
      ),
      T(0, 0, 0, 0.11),
      shell,
      hard
    );
    b.add(
      loft(
        [
          [0.598, 0.246, 0.208],
          [0.617, 0.246, 0.207],
        ],
        2.3
      ),
      T(0, 0, 0, 0.11),
      color,
      dim
    );
  }
  if (frame === 'mask' || frame === 'wisp') b.rbox(0.35, 0.43, 0.19, 0, 0.255, -0.183, shell, hard, 0.042);
  b.box(0.141, 0.027, 0.024, 0, 0.333, frame === 'mask' || frame === 'wisp' ? -0.288 : -depth - 0.014, color, light);
}

function arm(upper: Batch, lower: Batch, a: Agent, s: number) {
  const { frame, color } = a;
  const tank = frame === 'titan';
  const lean = frame === 'blade' || frame === 'horn';
  const g = tank ? 1.48 : lean ? 0.72 : 1;
  const r = 0.11 * g;
  upper.add(
    loft(
      [
        [-0.369, r * 0.63, r * 0.61],
        [-0.291, r * 0.86, r * 0.82],
        [-0.213, r * 0.8, r * 0.81],
        [-0.14, r * 1.01, r],
        [-0.059, r, r],
        [0.013, r * 0.91, r * 0.95],
        [0.072, r * 0.6, r * 0.6],
        [0.091, 0.023, 0.026],
      ],
      2.4,
      14,
      0.09
    ),
    null,
    carbon
  );
  upper.add(
    loft(
      [
        [-0.103, r + 0.014, r + 0.032],
        [-0.062, r + 0.027, r + 0.037],
        [0.037, r + 0.015, r + 0.02],
        [0.11, r * 0.51, r * 0.66],
      ],
      2.4,
      14
    ),
    T(0, 0, 0, 0, 0, -0.07 * s),
    panel,
    hard
  );
  upper.add(
    loft(
      [
        [-0.108, r + 0.015, r + 0.034],
        [-0.084, r + 0.017, r + 0.037],
      ],
      2.4,
      14
    ),
    null,
    color,
    tank ? light : dim
  );
  if (tank || lean) {
    upper.cyl(0.073, 0.086, 0.05, s * r, 0.016, 0.011, black, hard, 12, 0, 0, halfPi);
    upper.cyl(0.055, 0.042, 0.058, s * (r + 0.029), 0.016, 0.011, color, light, 12, 0, 0, halfPi);
  } else {
    for (let j = 0; j < 3; j++)
      upper.box(
        0.012,
        0.024,
        0.098,
        s * (r + 0.008),
        -0.157 - j * 0.032,
        0.016,
        j === 0 ? color : panel,
        j === 0 ? light : hard,
        0.25,
        0,
        -s * 0.13
      );
  }
  upper.ball(0.072 * g, 0, -0.341, 0, black, hard, 1, 1, 1, 10);
  lower.add(
    loft(
      [
        [-0.333, r * 0.51, r * 0.56],
        [-0.296, r * 0.685, r * 0.706],
        [-0.19, r * 0.91, r * 0.93],
        [-0.115, r * 0.97, r],
        [-0.053, r * 0.89, r * 0.91],
        [-0.017, r * 0.57, r * 0.6],
      ],
      2.4,
      14,
      0.046
    ),
    null,
    shell,
    hard
  );
  lower.add(
    loft(
      [
        [-0.323, r * 0.64, r * 0.67],
        [-0.26, r * 0.79, r * 0.83],
      ],
      2.55,
      14
    ),
    null,
    black,
    hard
  );
  lower.add(
    loft(
      [
        [-0.268, r * 0.84, r * 0.87],
        [-0.248, r * 0.84, r * 0.87],
      ],
      2.5,
      14
    ),
    null,
    color,
    light
  );
  lower.rbox(0.042 * g, 0.169, 0.118 * g, s * 0.086 * g, -0.147, 0.008, panel, hard, 0.018, 0.01, 0, -0.13 * s);
  lower.box(0.024, 0.109, 0.027, s * 0.106 * g, -0.144, 0.014, color, dim, 0, 0, -0.13 * s);
  lower.rbox(0.11 * g, 0.147, 0.139 * g, 0, -0.384, 0.011, carbon, hard, 0.034);
  for (let i = 0; i < 4; i++)
    lower.rbox(
      0.086 * g,
      0.082,
      0.031 * g,
      -s * 0.023,
      -0.439 - Math.sin(i) * 0.012,
      (0.06 - 0.031 * i) * g,
      black,
      {},
      0.011
    );
  lower.ball(0.035 * g, -s * 0.034, -0.389, 0.066 * g, panel, {}, 1, 1.5, 1, 8);
}

function heldItem(a: Agent) {
  const b = new Batch();
  if (a.action === 'signal') {
    b.at(T(-0.024, -0.454, 0.188, 0.48), () => {
      b.rbox(0.36, 0.053, 0.24, 0, 0, 0, carbon, hard, 0.021);
      b.box(0.32, 0.019, 0.203, 0, 0.023, 0, '#213459', light);
      b.box(0.346, 0.034, 0.025, 0, 0, 0.116, a.color, light);
      for (let i = 0; i < 5; i++) b.box(0.137 - i * 0.016, 0.009, 0.013, -0.058, 0.033, 0.06 - i * 0.029, a.color, dim);
      b.cyl(0.045, 0.045, 0.01, 0.097, 0.035, 0, a.color, light, 12);
    });
  } else if (a.action === 'eat') {
    b.cyl(0.143, 0.072, 0.111, -0.022, -0.412, 0.093, panel, hard, 16);
    b.cyl(0.145, 0.145, 0.015, -0.022, -0.412, 0.15, a.color, light, 16);
    b.cyl(0.126, 0.126, 0.009, -0.022, -0.412, 0.158, '#a9467e', light, 16);
    return b.build().translate(0, 0.412, -0.093).rotateX(halfPi).translate(0, -0.412, 0.093);
  } else if (a.action === 'serve') {
    b.bar(0.023, -0.42, -0.173, 0.023, -0.42, 0.14, 0.014, seam);
    b.ball(0.06, 0.023, -0.42, -0.17, shell, hard, 1, 1, 0.52, 9);
  } else return null;
  return b.build();
}

function leg(thigh: Batch, shin: Batch, shoe: Batch, a: Agent, s: number) {
  const { frame, color } = a;
  const lean = frame === 'blade' || frame === 'horn';
  const g = frame === 'titan' ? 1.19 : lean ? 0.77 : 1;
  const r = 0.137 * g;
  thigh.add(
    loft(
      [
        [-0.54, r * 0.61, r * 0.65],
        [-0.464, r * 0.75, r * 0.84],
        [-0.399, r * 0.865, r * 0.86],
        [-0.37, r * 0.78, r * 0.85],
        [-0.265, r * 0.94, r * 0.96],
        [-0.118, r * 1.04, r * 1.15],
        [0, r * 0.93, r],
        [0.065, r * 0.56, r * 0.6],
      ],
      2.28,
      14,
      0.05
    ),
    null,
    carbon
  );
  thigh.add(
    loft(
      [
        [-0.395, r * 0.89, r * 0.94],
        [-0.339, r * 0.914, r * 0.96],
      ],
      2.35,
      14
    ),
    null,
    shell,
    hard
  );
  if (!lean || s === -1) {
    thigh.rbox(0.057, 0.18, 0.167, s * (r - 0.007), -0.236, 0.019, shell, hard, 0.018, 0, s * 0.17, -s * 0.1);
    thigh.box(0.027, 0.034, 0.146, s * (r + 0.021), -0.176, 0.018, panel, {}, 0, s * 0.17, -s * 0.1);
    thigh.box(0.045, 0.017, 0.052, s * (r + 0.008), -0.274, 0.078, color, dim, 0, s * 0.26);
  }
  shin.add(
    loft(
      [
        [-0.489, r * 0.49, r * 0.54],
        [-0.434, r * 0.664, r * 0.72],
        [-0.388, r * 0.715, r * 0.722],
        [-0.328, r * 0.63, r * 0.72],
        [-0.234, r * 0.77, r * 0.82],
        [-0.168, r * 0.81, r * 0.9],
        [-0.09, r * 0.704, r * 0.74],
        [0.005, r * 0.66, r * 0.72],
        [0.066, r * 0.46, r * 0.52],
      ],
      2.51,
      12,
      0.061
    ),
    null,
    shell,
    hard
  );
  shin.rbox(0.16 * g, 0.172, 0.115 * g, 0, -0.039, 0.065 * g, carbon, hard, 0.039, 0.164, 0.042 * s);
  shin.box(0.078, 0.014, 0.009, 0, -0.038, 0.126 * g, color, dim, 0.12);
  shin.rbox(0.074, 0.184, 0.082, s * 0.059 * g, -0.211, 0.057, panel, hard, 0.022, 0.166, 0.33 * s);
  shin.box(0.013, 0.142, 0.013, s * 0.078 * g, -0.212, 0.102, color, dim, 0.166, 0.33 * s);
  shin.add(
    loft(
      [
        [-0.413, r * 0.817, r * 0.803],
        [-0.395, r * 0.834, r * 0.847],
      ],
      2.3,
      14
    ),
    null,
    color,
    light
  );
  shoe.rbox(0.212 * g, 0.066, 0.371, 0, -0.087, 0.067, black, hard, 0.02);
  shoe.rbox(0.201 * g, 0.105, 0.35, 0, -0.042, 0.067, carbon, hard, 0.034, 0.037);
  shoe.rbox(0.186 * g, 0.099, 0.223, 0, 0.014, 0.024, shell, hard, 0.036, 0.34);
  shoe.box(0.147 * g, 0.015, 0.01, 0, -0.064, 0.253, color, light);
  shoe.box(0.01, 0.017, 0.18, s * 0.106 * g, -0.061, 0.1, color, light);
  shoe.box(0.109, 0.019, 0.011, 0, -0.065, -0.117, color, light);
}

/** A double-faced ribbon, with a delayed wind wave down its length. */
class Streamer {
  readonly cloth: THREE.Mesh;
  private points: THREE.BufferAttribute;
  private divisions = 33;

  constructor(
    private a: Agent,
    private side: number,
    private length: number,
    private offset: number
  ) {
    const g = new THREE.BufferGeometry();
    const colors: number[] = [],
      faces: number[] = [];
    const hue = new THREE.Color(a.color).convertLinearToSRGB();
    this.points = new THREE.BufferAttribute(new Float32Array((this.divisions + 1) * 9), 3);
    for (let i = 0; i <= this.divisions; i++) {
      for (let j = 0; j < 3; j++) {
        const k = i === 27 || i === 29 ? 0.38 : j === 0 ? 0.43 : j === 1 ? 0.89 : 1;
        colors.push(k * hue.r, k * hue.g, k * hue.b);
        const p = i * 3 + j;
        if (i && j) faces.push(p - 4, p - 1, p, p - 4, p, p - 3);
      }
    }
    g.setAttribute('position', this.points);
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.setIndex(faces);
    this.cloth = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    this.cloth.frustumCulled = false;
  }

  update(time: number, walk: number) {
    const t = time * 2.2 + this.offset * 1.6;
    const blade = this.a.frame === 'blade';
    for (let i = 0; i <= this.divisions; i++) {
      const u = i / this.divisions;
      for (let j = 0; j < 3; j++) {
        const f = j - 1;
        const d = u * this.length - (j === 1 && i === this.divisions ? 0.13 : 0);
        const fold = Math.sin(t - 8.3 * u) * 0.59 + Math.sin(t * 0.58 - 14 * u) * 0.21;
        const w = (0.092 - u * 0.041) * (blade ? 0.55 : 1);
        const cx = 0.076 + d * 0.888;
        const cy =
          0.553 +
          u * (blade ? 0.31 : 0.17) +
          Math.sin(t - u * 9.6) * 0.108 * u +
          Math.sin(u * 6.4 - t * 0.53) * 0.113 * Math.sin(u * 2.8) +
          this.offset * 0.06;
        const cz = -0.152 - 0.31 * d + fold * u * 0.097;
        this.points.setXYZ(
          i * 3 + j,
          this.side * cx * (1 - walk * 0.88),
          cy + f * w * Math.cos(fold),
          cz + f * w * Math.sin(fold) + Math.abs(f) * 0.018 - d * walk * 0.5
        );
      }
    }
    this.points.needsUpdate = true;
  }
}

function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(48, 48, 0, 48, 48, 48);
  grad.addColorStop(0, 'rgba(0,0,9,.92)');
  grad.addColorStop(0.48, 'rgba(0,1,9,.61)');
  grad.addColorStop(1, 'rgba(0,0,6,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 96, 96);
  return new THREE.CanvasTexture(c);
}

export function contactMaterial() {
  return new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false });
}

export class Figure {
  root = new THREE.Group();
  private body = new THREE.Group();
  private head = new THREE.Group();
  private arms: THREE.Group[] = [];
  private elbows: THREE.Group[] = [];
  private hips: THREE.Group[] = [];
  private knees: THREE.Group[] = [];
  private feet: THREE.Group[] = [];
  private litEyes = new THREE.Group();
  private trails: Streamer[] = [];
  private held?: THREE.Mesh;
  private suit: THREE.ShaderMaterial;
  private attention = 0;
  private step = 0;
  private walk = 0;
  private shadows: THREE.Mesh[] = [];
  constructor(
    readonly data: Agent,
    shadow: THREE.Material,
    private index: number
  ) {
    const a = data;
    this.suit = suitSurface(a.color);
    const width = a.frame === 'titan' ? 1.33 : a.frame === 'blade' || a.frame === 'horn' ? 0.79 : 1;
    const attach = (b: Batch, p: THREE.Group) => p.add(new THREE.Mesh(b.build(), this.suit));
    const torso = new Batch(),
      helm = new Batch(),
      eyes = new Batch();
    coat(torso, a, width);
    helmet(helm, eyes, a);
    this.root.add(this.body);
    attach(torso, this.body);
    this.body.add(this.head);
    this.head.position.set(0, 0.794, 0.035);
    this.head.add(this.litEyes);
    attach(helm, this.head);
    attach(eyes, this.litEyes);
    if (a.frame === 'wisp') this.head.scale.setScalar(1.2);
    for (const s of sides) {
      const thigh = new Batch(),
        shin = new Batch(),
        shoe = new Batch();
      leg(thigh, shin, shoe, a, s);
      const hip = new THREE.Group(),
        knee = new THREE.Group(),
        foot = new THREE.Group();
      this.root.add(hip);
      hip.add(knee);
      knee.add(foot);
      this.hips.push(hip);
      this.knees.push(knee);
      this.feet.push(foot);
      knee.position.y = -0.5;
      foot.position.y = -0.483;
      attach(thigh, hip);
      attach(shin, knee);
      attach(shoe, foot);
      const upper = new Batch(),
        lower = new Batch();
      arm(upper, lower, a, s);
      const shoulder = new THREE.Group(),
        elbow = new THREE.Group();
      this.body.add(shoulder);
      shoulder.add(elbow);
      this.arms.push(shoulder);
      this.elbows.push(elbow);
      shoulder.position.set(s * 0.266 * width, 0.424, 0);
      elbow.position.y = -0.343;
      attach(upper, shoulder);
      attach(lower, elbow);
    }
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(i === 2 ? 1.56 : 0.58, i === 2 ? 0.92 : 0.73).rotateX(-halfPi),
        shadow
      );
      m.position.y = 0.009;
      this.root.add(m);
      this.shadows.push(m);
    }
    const item = heldItem(a);
    if (item) {
      this.held = new THREE.Mesh(item, this.suit);
      this.elbows[1].add(this.held);
    }
    if (a.frame === 'pulse') this.trails.push(new Streamer(a, -1, 1.54, 0));
    if (a.frame === 'blade') this.trails.push(new Streamer(a, -1, 1.36, 0), new Streamer(a, -1, 1.07, 1));
    if (a.frame === 'wisp') this.trails.push(new Streamer(a, 1, 0.61, 0));
    for (const trail of this.trails) this.body.add(trail.cloth);
    this.root.scale.setScalar(a.scale);
    this.root.position.set(a.start[0], 0, a.start[1]);
    this.root.rotation.y = a.yaw;
  }

  pose(time: number, dt: number, speed: number, watched: boolean, activation: number) {
    const { data: a, index: i } = this;
    const tank = a.frame === 'titan';
    const lean = a.frame === 'blade';
    const t = time + i * 1.8;
    const w = (this.walk = damp(this.walk, Math.min(speed / 0.95, 1), 7, dt));
    const phase = (this.step = (this.step + (speed * dt * TAU) / (1.27 * a.scale)) % TAU);
    const drift = wander(t * 0.78, i);
    const rest = activation < 0 ? 1 : 1 - smooth(0.01, 0.58, activation);
    const seated = a.action === 'eat' ? rest : 0;
    const shift = (1 - w) * Math.sin(t * 0.61) * 0.047;
    if (this.held) this.held.visible = rest > 0.5;
    const rise = Math.cos(t * 1.79) * 0.009;
    const height = 1.062 + rise - w * (0.029 + 0.022 * Math.sin(phase * 2)) - seated * 0.141;
    const attention = (this.attention = damp(this.attention, watched ? 1 : 0, 5, dt));
    const scan = activation >= 0 && activation < 1 ? activation * 3 : -10;
    this.suit.uniforms.scan.value = scan;
    this.suit.uniforms.light.value = attention * 0.25;
    const turn = a.action === 'talk' ? Math.sin(t * 2) * 0.127 : (lean ? -0.16 : -0.09) + drift * 0.085;
    this.body.position.set(shift, height, 0);
    this.body.rotation.set(0.02 + rise + w * 0.077 + seated * 0.06, turn + w * 0.157 * Math.cos(phase), shift * -0.63);
    this.head.rotation.set(
      0.041 + Math.sin(t * 1.72) * 0.028 + attention * 0.059 + (a.action === 'talk' ? Math.sin(t * 3.2) * 0.063 : 0),
      (a.action === 'scan' ? 0.58 : 0.3) * wander(t * 0.72, i + 11) - turn * 0.5 - attention * 0.13,
      drift * 0.061
    );
    const checkTablet = a.action === 'signal' ? smooth(-0.66, 0.6, Math.sin(t * 0.86)) * rest : 0;
    this.head.rotation.x += checkTablet * 0.36 + seated * 0.19;
    this.head.rotation.y += checkTablet * 0.26;
    const blink = (time + i * 1.12) % 5.5;
    this.litEyes.scale.y = 1 - 0.9 * smooth(5.36, 5.435, blink) * smooth(5.5, 5.435, blink);

    sides.forEach((s, j) => {
      const wave = Math.cos(phase) * s;
      const gesture =
        a.action === 'talk' ? smooth(-0.6, 0.86, Math.sin(t * 1.3 + i)) : a.action === 'wait' ? attention * 0.59 : 0;
      const signal =
        s === 1
          ? Math.max(rest * gesture, activation >= 0 && activation < 1.35 ? Math.sin((activation / 1.35) * Math.PI) : 0)
          : 0;
      const posture = this.arms[j].rotation;
      const fore = this.elbows[j].rotation;
      posture.set(
        0.094 + wave * 0.45 * w + s * drift * 0.091 - signal * 0.87,
        -s * (0.17 + signal * 0.52),
        s * ((tank ? 0.268 : 0.156) - rise + 0.048 * drift + signal * 0.182)
      );
      fore.set(-0.346 - w * (0.165 - 0.08 * wave) - signal * 1.38, 0, s * (-0.068 + drift * 0.08));
      if (a.action === 'guard') {
        posture.set(lerp(posture.x, -0.18, rest), -s * lerp(0.17, 0.88, rest), s * lerp(0.21, 0.095, rest), 'YXZ');
        fore.x = lerp(fore.x, -1.48 + s * 0.21, rest);
      } else if (a.action === 'signal' && s === 1) {
        posture.x = lerp(posture.x, -0.07 - checkTablet * 0.18, rest);
        posture.y = lerp(posture.y, -0.39, rest);
        fore.x = lerp(fore.x, -1.55 - checkTablet * 0.35, rest);
      } else if (a.action === 'serve' && s === 1) {
        posture.x = lerp(posture.x, -0.39 + Math.sin(t * 2.74) * 0.12, rest);
        posture.y = lerp(posture.y, -0.48 + Math.cos(t * 2.74) * 0.21, rest);
        fore.x = lerp(fore.x, -1.35, rest);
      } else if (seated) {
        const lift = Math.max(0, Math.cos(0.9 * t));
        posture.set(lerp(posture.x, -0.37, seated), -s * lerp(0.17, 0.49, seated), s * 0.13, 'YXZ');
        fore.x = lerp(fore.x, -1.53 - (s === 1 ? 0.07 : lift * 0.76), seated);
      }
      // Two-link leg solve: the hips can shift independently of the planted boots.
      const spread = lean ? 0.212 : tank ? 0.298 : 0.246;
      const hx = s * (tank ? 0.153 : 0.122) + shift;
      const x = s * lerp(spread, 0.086, w);
      const y = 0.12 + w * 0.165 * Math.max(0, Math.sin(phase) * s) + seated * 0.32;
      const z = s * (lean ? 0.18 : 0.096) * (1 - w) + wave * 0.331 * w + seated * 0.366;
      const dist = Math.hypot(height - y, x - hx, z);
      const h = Math.acos(clamp((0.25 + dist * dist - 0.483 * 0.483) / dist, -1, 1));
      const hipAngle = -h - Math.atan2(z, height - y);
      const kneeAngle = h + Math.asin(clamp((0.5 * Math.sin(h)) / 0.483, -1, 1));
      const yaw = Math.atan2(x - hx, height - y);
      this.hips[j].position.set(hx, height, 0);
      this.hips[j].rotation.set(hipAngle, 0, yaw, 'ZXY');
      this.knees[j].rotation.x = kneeAngle;
      this.feet[j].rotation.set(-kneeAngle - hipAngle - 0.16 * w * wave, s * (0.13 + 0.1 * (1 - w)), -yaw, 'XZY');
      this.shadows[j].position.set(x, 0.012, z + 0.042);
      this.shadows[j].scale.setScalar(Math.max(0, 1 - (y - 0.12) * 3));
    });
    for (const trail of this.trails) trail.update(t, w);
  }
}
