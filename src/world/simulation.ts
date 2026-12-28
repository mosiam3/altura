import { agents, type Point } from './data';
import { angleDelta, clamp, damp } from './math';

// The site is a small, local preview of the proposed loop, not a live round.
// Routes and outcomes are intentionally independent of the visual renderer.
const plans = {
  ally: {
    match:
      /alli|ally|friend|group|team|loyal|join|dinner|food|feed|bowl|eat|share|protect|help|peace|trust (?:them|every|all)/i,
    district: 1,
    destination: [-4.94, -9.26],
    contact: 'Pico-62',
    thinking: 'I know someone at Last Bowl. They still owe me a favour.',
    arrived: 'A seat at the table, just like we agreed. What are you offering?',
    choices: [
      'We share supplies until sunrise. After that, we renegotiate.',
      'They wanted a name in exchange for a meal. I gave them a false one.',
    ],
  },
  water: {
    match: /drink|water|stash|drop|save|hoard|supply|supplies|stock|resource|collect|reservoir|gather/i,
    district: 3,
    destination: [3.55, -20.92],
    contact: 'Iris-55',
    thinking: 'Two tanks still have water. I can reach one before the others.',
    arrived: 'There is a lock on the last valve. What is a key worth to you?',
    choices: [
      'A spare key. I took enough for two days and hid the rest.',
      'I traded the valve code for a flask. Enough to see tomorrow.',
    ],
  },
  repair: {
    match:
      /hide|stealth|lone|alone|quiet|avoid|watch|trust no|nobody|no one|betray|distrust|lie|deceive|surviv|heal|safe|repair|run|stay|rest|escape/i,
    district: 2,
    destination: [-3.36, -19.41],
    contact: 'Flux-12',
    thinking: 'I will take the service path. The cameras stop at Second Life.',
    arrived: 'Your transmitter is still broadcasting. I can take care of that.',
    choices: [
      'I left the beacon running. Let them follow the wrong signal.',
      'The mechanic took my last cell, but my trail ends here.',
    ],
  },
  trade: {
    match: /trad|deal|buy|sell|money|profit|cash|earn|wealth|alu|market|credit|fund|exchange|energy|price|coin|token/i,
    district: 4,
    destination: [5.79, -7.54],
    contact: 'Vera-31',
    thinking: 'Water prices just moved. I want to see who is buying.',
    arrived: 'One buyer, six accounts. The price is a bluff.',
    choices: [
      'I sold the rumour instead. We have power for the night.',
      'I kept our energy. Tomorrow, they will come to us.',
    ],
  },
  hunt: {
    match:
      /hunt|fight|strong|attack|win|ambush|target|risk|challenge|rival|steal|aggress|enemy|eliminate|scout|spy|find|seek|explore|kill|strike/i,
    district: 5,
    destination: [0.59, 10.01],
    contact: 'Rook-03',
    thinking: 'The relay keeps a log of every crew. Time for a closer look.',
    arrived: 'The strongest crew just split in two. Looks like an opening.',
    choices: [
      'One of them is willing to talk. I want a name before I make a move.',
      'The first signal was bait. I have the real coordinates now.',
    ],
  },
} as const;

export interface Mission {
  intent: string;
  district: number;
  contact: number;
  destination: Point;
  lines: string[];
}

export function plan(intent: string, index: number): Mission {
  const all = Object.values(plans);
  const seed = Array.from(intent).reduce((n, c) => n + c.charCodeAt(0), index);
  const match = all.find((p) => p.match.test(intent));
  const plan = match ?? all[seed % all.length];
  const contact = agents.findIndex((a) => a.id === plan.contact);
  const alone = contact === index;
  const lines = [
    plan.thinking,
    alone ? 'Back on familiar ground. I know what to do here.' : plan.arrived,
    plan.choices[(index + seed + Math.floor(Math.random() * 2)) % 2],
  ];
  return { intent, district: plan.district, contact: alone ? -1 : contact, destination: [...plan.destination], lines };
}

export type View =
  { kind: 'home' } | { kind: 'city'; district: number } | { kind: 'agent'; index: number; mission?: Mission };
export const HOME: View = { kind: 'home' };

export class Motor {
  x: number;
  z: number;
  yaw: number;
  speed = 0;
  private waiting = 0;
  private waypoint = 0;
  private route: Point[] = [];
  private intent?: Mission;
  private time = 0;
  private arrived = 0;
  private lastLine = 0;
  constructor(private index: number) {
    const a = agents[index];
    this.x = a.start[0];
    this.z = a.start[1];
    this.yaw = a.yaw;
  }

  start(intent?: Mission) {
    this.intent = intent;
    this.route = [];
    this.time = this.arrived = this.lastLine = 0;
    this.waiting = intent ? 1.4 : 0;
    if (intent) {
      const [x, z] = intent.destination;
      if (agents[this.index].action === 'serve') this.route.push([-6.24, -13.7], [-4.63, -11.98]);
      // Go via the central avenue when changing sides, not through the buildings.
      if (this.z < -9 && z > -9) this.route.push([Math.sign(this.x) * 1.6, -7.8]);
      if (this.z > 5 && z < 0) this.route.push([2.1, 2]);
      if (this.z > -9 && z < -9) this.route.push([Math.sign(x) * 1.85, -7.8]);
      this.route.push([x, z]);
    }
  }

  update(dt: number, onLine: (line: number) => void) {
    const a = agents[this.index];
    this.time += dt;
    this.waiting -= dt;
    if (this.intent && !this.route.length) {
      this.arrived += dt;
      const n = this.arrived < 3.8 ? 1 : 2;
      if (this.lastLine !== n) {
        this.lastLine = n;
        onLine(n);
      }
      const partner = agents[this.intent.contact];
      const look = partner ? Math.atan2(partner.start[0] - this.x, partner.start[1] - this.z) : agents[this.index].yaw;
      this.yaw += angleDelta(this.yaw, look) * (1 - Math.exp(-3 * dt));
      this.speed = 0;
      return;
    }
    const route = this.intent ? this.route : a.route;
    if (!route) return;
    const [x, z] = route[this.intent ? 0 : this.waypoint];
    const dx = x - this.x,
      dz = z - this.z;
    const distance = Math.hypot(dx, dz);
    if (this.waiting > 0) {
      this.speed = 0;
      return;
    }
    if (distance < 0.04) {
      if (this.intent) this.route.shift();
      else {
        this.waypoint = (this.waypoint + 1) % route.length;
        this.waiting = 1.5 + (this.waypoint % 3);
      }
      this.speed = 0;
      return;
    }
    const diff = angleDelta(this.yaw, Math.atan2(dx, dz));
    this.yaw += diff * (1 - Math.exp(-6 * dt));
    const maxSpeed = this.intent ? 1.68 : 0.77;
    this.speed = damp(this.speed, maxSpeed * clamp(1.5 - Math.abs(diff)) * clamp(distance * 3, 0.3, 1), 7, dt);
    const k = Math.min(1, (this.speed * dt) / distance);
    this.x += dx * k;
    this.z += dz * k;
  }

  get scan() {
    return this.intent ? this.time : -1;
  }
  get atDestination() {
    return this.arrived > 0;
  }
}
