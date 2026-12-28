import * as THREE from 'three';
import { agents, CYAN, PINK } from './data';

type Paint = CanvasRenderingContext2D;
const display = '"Orbitron Variable"';
const copy = '"Chakra Petch"';
const aqua = '#89fdff';
const rose = '#ff73eb';

export const signFonts = () =>
  Promise.all([document.fonts.load(`800 60px ${display}`), document.fonts.load(`600 40px ${copy}`)]);

function write(
  ctx: Paint,
  text: string,
  x: number,
  y: number,
  size: number,
  ink: string,
  width: number,
  luminous = 0,
  face = display,
  align: CanvasTextAlign = 'center'
) {
  ctx.font = `${face === copy ? 600 : 800} ${size}px ${face}`;
  ctx.fillStyle = ink;
  ctx.textAlign = align;
  const metric = ctx.measureText(text);
  y += (metric.actualBoundingBoxAscent - metric.actualBoundingBoxDescent) * 0.5;
  if (luminous) {
    ctx.shadowColor = ink;
    ctx.shadowBlur = luminous;
  }
  ctx.fillText(text, x, y, width);
  ctx.shadowBlur = 0;
}

function path(g: Paint, color: string, w: number, line: string, blur = 0) {
  g.strokeStyle = color;
  g.lineWidth = w;
  g.shadowColor = color;
  g.shadowBlur = blur;
  g.stroke(new Path2D(line));
  g.shadowBlur = 0;
}

function flood(g: Paint, w: number, h: number, ink: string) {
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#0a0b19');
  grad.addColorStop(0.66, ink);
  grad.addColorStop(1, '#111020');
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
}

function noodles(g: Paint, ink: string) {
  g.save();
  g.lineCap = g.lineJoin = 'round';
  const shape =
    'M15 92H164 Q152 157 90 157 Q28 157 15 92ZM29 114H147M63 171H117 M98 89L162 19M122 89L184 38 M56 71 C31 56 66 41 48 25 M81 74 C56 59 93 44 73 28';
  path(g, ink, 7, shape, 18);
  path(g, '#ffd6f6', 2.2, shape);
  g.restore();
}

const art = {
  bowl: [
    1200,
    210,
    (g) => {
      flood(g, 1200, 210, '#220d28');
      g.save();
      g.translate(20, 1);
      noodles(g, PINK);
      g.restore();
      write(g, 'LAST BOWL', 688, 106, 131, rose, 896, 23);
      write(g, 'LAST BOWL', 688, 106, 131, '#ff9ef0', 896);
    },
  ],
  exchange: [
    1200,
    196,
    (g) => {
      flood(g, 1200, 196, '#061e2a');
      write(g, 'THE EXCHANGE', 600, 100, 125, CYAN, 1110, 25);
      write(g, 'THE EXCHANGE', 600, 100, 125, aqua, 1110);
    },
  ],
  reservoir: [
    960,
    180,
    (g) => {
      flood(g, 960, 180, '#051f34');
      write(g, 'RESERVOIR', 480, 94, 113, aqua, 900, 14);
    },
  ],
  second: [
    960,
    180,
    (g) => {
      flood(g, 960, 180, '#200820');
      write(g, 'SECOND LIFE', 480, 74, 106, rose, 900, 14);
      write(g, 'REPAIRS   /   NO QUESTIONS', 480, 147, 34, '#ffc4fc', 680, 0, copy);
    },
  ],
  jobs: [
    1200,
    200,
    (g) => {
      flood(g, 1200, 200, '#1e1034');
      write(g, 'RELAY STATION', 600, 100, 134, aqua, 1120, 20);
    },
  ],
  arrivals: [
    800,
    422,
    (g) => {
      flood(g, 800, 422, '#162547');
      path(g, CYAN, 4, 'M15 16H785V406H15Z', 5);
      write(g, 'TRANSIT', 60, 96, 85, aqua, 650, 9, display, 'left');
      path(g, rose, 6, 'M0 272H182L241 216H451L495 260H800 M0 358H377L475 260', 4);
      for (const [x, y] of [
        [104, 272],
        [302, 216],
        [578, 260],
        [709, 260],
        [315, 358],
      ]) {
        g.beginPath();
        g.arc(x, y, 11, 0, Math.PI * 2);
        g.fillStyle = aqua;
        g.fill();
      }
    },
  ],
  gate: [
    900,
    260,
    (g) => {
      flood(g, 900, 260, '#211037');
      write(g, 'SECTOR', 46, 94, 87, rose, 510, 9, display, 'left');
      write(g, 'ACCESS   /   ALTURIANS ONLY', 51, 193, 34, '#d1c7ed', 523, 0, copy, 'left');
      write(g, '07', 705, 126, 174, rose, 328, 13);
    },
  ],
  contract: [
    900,
    580,
    (g) => {
      flood(g, 900, 580, '#111b30');
      write(g, 'AGENT CONTRACTS', 54, 86, 60, '#fff', 800, 4, display, 'left');
      for (const [i, task] of [
        'GUARD THE WATER SUPPLY',
        'DELIVER A MESSAGE TO SABLE',
        'ESCORT A COURIER',
        'RECOVER A MEMORY CORE',
      ].entries()) {
        g.fillStyle = '#102d3a';
        g.fillRect(56, 147 + i * 96, 775, 3);
        write(g, `0${i + 1}    ${task}`, 58, 193 + i * 96, 36, '#8fefff', 595, 2, copy, 'left');
        write(g, `${45 - i * 5} EN`, 820, 193 + i * 96, 36, rose, 165, 1, copy, 'right');
      }
    },
  ],
  round: [
    960,
    590,
    (g) => {
      flood(g, 960, 590, '#141538');
      write(g, 'SURVIVAL ROUND', 480, 90, 52, '#dfe5ff', 768, 0, copy);
      write(g, 'DAY 03', 480, 265, 171, '#e5eeff', 854, 17);
      write(g, '53 REMAIN', 480, 450, 96, PINK, 822, 13);
      path(g, CYAN, 4, 'M50 535H910');
    },
  ],
  chart: [
    1152,
    435,
    (g) => {
      flood(g, 1152, 435, '#051528');
      const text = ['WATER 31', 'ENERGY 12', 'ALU  0.84'];
      for (let i = 0; i < 3; i++) {
        const x = 27 + 387 * i;
        write(g, text[i], x + 125, 49, 38, aqua, 272, 7);
        g.fillStyle = i === 1 ? rose : aqua;
        g.fill(new Path2D(`M${x + 270},${i === 1 ? 38 : 60}h38l-19,${i === 1 ? 22 : -22}Z`));
      }
      for (let j = 0; j < 4; j++) {
        for (let i = 0; i < 12; i++) {
          g.fillStyle = `rgba(0,234,255,${0.1 + ((i * 37 + j * 81) % 18) * 0.013})`;
          g.fillRect(i * 96 + 6, 105 + j * 82, 85, 73);
        }
      }
      path(
        g,
        PINK,
        7,
        'M0 313L78 286L131 309L241 224L304 254L400 171L459 258L494 271L574 219L693 302L746 295L885 186L975 226L1100 154L1152 172',
        16
      );
      path(
        g,
        CYAN,
        4,
        'M0 270L102 326L190 290L241 308L314 268L382 312L501 293L596 325L647 323L750 244L841 276L945 220L1025 246L1152 204',
        12
      );
    },
  ],
  menu: [
    238,
    434,
    (g) => {
      flood(g, 238, 434, '#1f102a');
      write(g, 'MENU', 119, 48, 36, aqua, 200, 6);
      ['BROTH', 'NOODLES', 'RUMOURS'].forEach((item, i) => {
        write(g, item, 119, 142 + i * 100, 32, i === 2 ? rose : '#fff', 214, 3, copy);
        write(g, ['2 ENERGY', '3 ENERGY', 'FREE'][i], 119, 181 + i * 100, 20, '#bbd1ff', 204, 0, copy);
      });
      g.lineWidth = 3;
      g.strokeStyle = '#ed39cb';
      g.strokeRect(4, 4, 230, 426);
    },
  ],
  register: [
    570,
    460,
    (g) => {
      flood(g, 570, 460, '#251939');
      write(g, 'LAST TRANSMISSIONS', 19, 39, 25, rose, 526, 3, display, 'left');
      for (let i = 0; i < 14; i++) {
        const x = 18 + (i % 2) * 282,
          y = 102 + Math.floor(i / 2) * 52;
        write(g, agents[i].id.toUpperCase(), x, y, 24, '#cacbed', 210, 2, display, 'left');
        g.fillStyle = agents[i].color;
        g.fillRect(x + 239, y - 7, 8, 14);
      }
    },
  ],
  medical: [
    256,
    256,
    (g) => {
      flood(g, 256, 256, '#440738');
      path(g, PINK, 12, 'M92 28H164V92H228V164H164V228H92V164H28V92H92Z', 22);
      path(g, '#ffe6fc', 4, 'M92 28H164V92H228V164H164V228H92V164H28V92H92Z');
    },
  ],
  emblem: [
    400,
    480,
    (g) => {
      flood(g, 400, 480, '#042339');
      g.lineCap = 'round';
      path(g, PINK, 42, 'M52 330 L200 76', 19);
      path(g, CYAN, 42, 'M200 76 L348 330', 19);
      g.fillStyle = 'white';
      g.fill(new Path2D('M200 219L213 256L250 269L213 282L200 319L187 282L150 269L187 256Z'));
      write(g, 'ALTURA', 200, 416, 67, '#cfeaff', 330, 8);
    },
  ],
  drop: [
    260,
    320,
    (g) => {
      flood(g, 260, 320, '#042635');
      path(
        g,
        aqua,
        12,
        'M130 45 C125 68 40 165 54 217 A77 77 0 0 0 206 217 C220 165 135 68 130 45Z M89 195 Q90 227 122 234',
        19
      );
    },
  ],
  bowlBlade: [
    240,
    612,
    (g) => {
      flood(g, 240, 612, '#3d0e3c');
      for (let i = 0; i < 4; i++) write(g, 'BOWL'[i], 120, 96 + i * 140, 120, rose, 166, 12);
    },
  ],
  number: [
    320,
    465,
    (g) => {
      flood(g, 320, 465, '#211136');
      write(g, 'SECTOR', 160, 93, 48, '#d9a5ff', 270);
      write(g, '07', 160, 244, 184, PINK, 294, 13);
      path(g, rose, 7, 'M52 348H267 M52 395H267', 10);
    },
  ],
} satisfies Record<string, [number, number, (g: Paint) => void]>;

export class Signs {
  private materials = new Map<string, THREE.MeshBasicMaterial>();
  private plane = new THREE.PlaneGeometry();
  targets: THREE.Mesh[] = [];

  put(
    parent: THREE.Object3D,
    id: keyof typeof art,
    x: number,
    y: number,
    z: number,
    width: number,
    yaw = 0,
    location?: number
  ) {
    const [w, h, paint] = art[id];
    let material = this.materials.get(id);
    if (!material) {
      const cv = document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      paint(cv.getContext('2d')!);
      const map = new THREE.CanvasTexture(cv);
      map.anisotropy = 4;
      material = new THREE.MeshBasicMaterial({ map });
      this.materials.set(id, material);
    }
    const panel = new THREE.Mesh(this.plane, material);
    panel.scale.set(width, (width * h) / w, 1);
    panel.rotation.y = yaw;
    panel.position.set(x, y, z);
    if (location !== undefined) {
      panel.userData.district = location;
      this.targets.push(panel);
    }
    parent.add(panel);
  }
}
