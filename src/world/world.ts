import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { agents, districts, type Vec3 } from './data';
import { type View, Motor, HOME } from './simulation';
import { Figure, contactMaterial } from './agents';
import { angleDelta, clamp, lerp, smooth, rng } from './math';
import { street } from './street';
import { Pipeline } from './render';

interface Events {
  select: (view: View) => void;
  explore: () => void;
  hover: (name: string) => void;
  line: (n: number) => void;
}

type Shot = { center: THREE.Vector3; distance: number; az: number; el: number };
type Flight = { start: number; from: Shot; duration: number };

// Colliders for the street envelope. OrbitControls always keeps the desired
// radius. Only the render camera is shortened in narrow alleys.
const solids = [
  [-14, -6.9, -31, -16.1],
  [6.9, 14, -31, -16.1],
  [-14, -5.8, -24, -16.1],
  [4.95, 14, -24, -16.1],
  [-19, -10.5, -11, 12],
  [10.5, 19, -11, 12],
  [-14, 14, 12, 24],
  [-14, -5.4, 11.4, 12],
  [5.4, 14, 11.4, 12],
].map(([l, r, n, s]) => new THREE.Box3(new THREE.Vector3(l, 0, n), new THREE.Vector3(r, 25, s)));

/** Light specks accelerating up off the induction ring on deployment. */
function transfer() {
  const g = new THREE.BufferGeometry();
  const random = rng(804);
  const seeds = Array.from({ length: 850 }, () => [random.next(), random.next(), random.next()]).flat();
  g.setAttribute('position', new THREE.Float32BufferAttribute(seeds, 3));
  const points = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      uniforms: { progress: { value: 0 }, hue: { value: new THREE.Color() } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
      uniform float progress;
      varying float power;
      void main(){
        float t=clamp(progress*1.3-position.y*.31,0.,1.);
        float a=position.x*6.283+progress*1.5;
        float r=(.31+position.z*.4)*(1.-t*.67);
        vec4 p=modelViewMatrix*vec4(cos(a)*r,t*(1.25+position.y*1.8),sin(a)*r,1.);
        power=sin(3.14159*t);
        gl_PointSize=power*(8.+14.*position.z)/max(.1,-p.z);
        gl_Position=projectionMatrix*p;
      }`,
      fragmentShader: /* glsl */ `
      varying float power;
      uniform vec3 hue;
      void main(){gl_FragColor=vec4(mix(hue,vec3(1.),.28),power);}`,
    })
  );
  points.frustumCulled = false;
  return points;
}

export class World {
  private renderer: THREE.WebGLRenderer;
  private pipeline: Pipeline;
  private camera = new THREE.PerspectiveCamera(45, 1, 0.065, 265);
  private scene = new THREE.Scene();
  private moving = new THREE.Group();
  private controls: OrbitControls;
  private city: ReturnType<typeof street>;
  private effects = transfer();
  private motors = agents.map((_, i) => new Motor(i));
  private people: Figure[];
  private view: View = HOME;
  private trip?: Flight;
  private conversationLine = 0;
  private interacted = false;
  private paused = false;
  private frame = 0;
  private last = 0;
  private ticks = 0;
  private time = 0;
  private economical = false;
  private slow = 0;
  private resizeObserver: ResizeObserver;
  private calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private events = new AbortController();
  private mouse = new THREE.Vector2();
  private over = false;
  private hovered = '';
  private ray = new THREE.Raycaster();
  private boom = new THREE.Ray();
  private localRay = new THREE.Ray();
  private position = new THREE.Vector3();
  private hit = new THREE.Vector3();
  private foot = new THREE.Vector3();
  private crown = new THREE.Vector3();
  private center = new THREE.Vector3();
  private saved = new THREE.Vector3();
  private mirrorKey = new THREE.Matrix4();
  private firstFrame = true;

  constructor(
    private canvas: HTMLCanvasElement,
    context: WebGL2RenderingContext,
    private ev: Events
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, context });
    this.pipeline = new Pipeline(this.renderer);
    this.scene.add(this.pipeline.floor, this.moving);
    this.moving.add(this.effects);
    this.city = street(this.scene, this.moving, this.pipeline.time);
    const shade = contactMaterial();
    this.people = agents.map((a, i) => new Figure(a, shade, i));
    for (const a of this.people) this.moving.add(a.root);
    const c = (this.controls = new OrbitControls(this.camera, canvas));
    c.enableDamping = true;
    c.dampingFactor = 0.1;
    c.rotateSpeed = 0.6;
    c.zoomSpeed = 0.76;
    c.enablePan = false;
    c.minPolarAngle = 0.17;
    c.maxPolarAngle = 1.76;
    c.minDistance = 2.4;
    c.maxDistance = 19;
    this.resize();
    this.listen();
    this.resizeObserver = new ResizeObserver(this.resize);
    this.resizeObserver.observe(canvas);
    this.frame = requestAnimationFrame(this.loop);
  }

  private resize = () => {
    const w = Math.max(1, this.canvas.clientWidth),
      h = Math.max(1, this.canvas.clientHeight);
    const dpr = Math.min(
      devicePixelRatio,
      this.economical ? 1.45 : 1.7,
      Math.sqrt((this.economical ? 1120000 : 2900000) / w / h)
    );
    this.pipeline.resize(Math.round(w * dpr), Math.round(h * dpr), this.economical);
    this.camera.aspect = w / h;
    // On nearly square displays leave space on both sides for the shopfronts.
    const extra = smooth(0.86, 1.25, w / h) * smooth(1.6, 1.32, w / h);
    this.camera.fov = lerp(66, 45, smooth(0.46, 1.54, w / h)) + extra * 4.65;
    this.camera.updateProjectionMatrix();
    this.firstFrame = true;
    if (!this.interacted && !this.trip) this.move(this.goal());
  };

  private goal(): Shot {
    const v = this.view;
    const portrait = 1 - smooth(0.52, 1.5, this.camera.aspect);
    if (v.kind === 'agent') {
      const m = this.motors[v.index];
      const a = agents[v.index];
      if (a.action === 'serve' && !v.mission) {
        return { center: new THREE.Vector3(m.x, 1.43, m.z), az: a.portrait, el: 0.15, distance: 4.12 };
      }
      const angle = m.atDestination ? [0, -0.19, -0.095, -0.67, 0.27, 2.56] : [0, 0.78, 1.13, -1.18, -0.81, 2.81];
      const view = v.mission ? angle[v.mission.district] : a.portrait;
      return {
        center: new THREE.Vector3(m.x, (1 - 0.12 * portrait) * a.scale, m.z),
        az: view,
        el: v.mission ? 0.17 : 0.049,
        distance: (v.mission ? 6.05 : 5.08) * a.scale * (1 - portrait * 0.083),
      };
    }
    const home = v.kind === 'home' || v.district === 0;
    const district = districts[v.kind === 'home' ? 0 : v.district];
    const at: Vec3 = [...district.at];
    if (home) at[1] -= portrait * 0.13;
    return {
      center: new THREE.Vector3(...at),
      az: district.az,
      el: district.el,
      distance: district.distance * (home ? 1 - 0.26 * portrait : 1 + 0.32 * portrait),
    };
  }

  private move(v: Shot) {
    this.controls.target.copy(v.center);
    this.camera.position.setFromSphericalCoords(v.distance, Math.PI / 2 - v.el, v.az).add(v.center);
    this.camera.lookAt(v.center);
  }

  show(v: View) {
    const last = this.view;
    if (last.kind === 'agent' && last.mission && (v.kind !== 'agent' || v.index !== last.index || !v.mission)) {
      this.motors[last.index] = new Motor(last.index);
    }
    this.view = v;
    this.conversationLine = 0;
    if (v.kind === 'agent' && v.mission) this.motors[v.index].start(v.mission);
    this.interacted = false;
    this.setHover('');
    this.over = false;
    this.reframe();
  }

  private reframe() {
    // Consume any residual inertia before the guided move.
    this.controls.enableDamping = false;
    this.controls.update();
    this.controls.enableDamping = true;
    this.trip = undefined;
    const center = this.controls.target.clone();
    const off = this.camera.position.clone().sub(center);
    const from = { center, distance: off.length(), el: Math.asin(off.y / off.length()), az: Math.atan2(off.x, off.z) };
    if (this.calm) this.move(this.goal());
    else
      this.trip = {
        start: performance.now(),
        from,
        duration: clamp(860 + this.goal().center.distanceTo(center) * 39, 880, 1650),
      };
  }

  private onLine = (line: number) => {
    this.ev.line(line);
    this.conversationLine = line;
    // Frame both sides of the meeting, unless the visitor has taken over the camera.
    if (line === 1 && !this.interacted) this.reframe();
  };

  private steer(now: number) {
    const c = this.controls;
    if (this.trip) {
      const { from, duration, start } = this.trip;
      const end = this.goal();
      const k = smooth(0, duration, now - start);
      this.move({
        center: this.center.lerpVectors(from.center, end.center, k),
        az: from.az + angleDelta(from.az, end.az) * k,
        el: lerp(from.el, end.el, k) + Math.sin(k * Math.PI) * 0.122,
        distance: lerp(from.distance, end.distance, k) + Math.sin(k * Math.PI) * 0.55,
      });
      if (k >= 1) this.trip = undefined;
    } else {
      if (this.view.kind === 'agent') {
        const m = this.motors[this.view.index];
        this.camera.position.x += m.x - c.target.x;
        this.camera.position.z += m.z - c.target.z;
        c.target.x = m.x;
        c.target.z = m.z;
      }
      c.update();
    }
    const cam = this.camera;
    this.saved.copy(cam.position);
    this.boom.origin.copy(c.target);
    this.boom.direction.subVectors(cam.position, c.target).normalize();
    let arm = cam.position.distanceTo(c.target);
    for (const box of solids) {
      if (!box.containsPoint(c.target) && this.boom.intersectBox(box, this.hit))
        arm = Math.min(arm, this.hit.distanceTo(c.target) - 0.24);
    }
    for (const shop of this.city.walls) {
      const ray = this.localRay.copy(this.boom).applyMatrix4(shop.inverse);
      for (const box of shop.boxes) {
        if (!box.containsPoint(ray.origin) && ray.intersectBox(box, this.hit))
          arm = Math.min(arm, this.hit.distanceTo(ray.origin) - 0.17);
      }
    }
    this.boom.at(Math.max(1.1, arm), cam.position);
    cam.position.y = Math.max(0.26, cam.position.y);
    cam.lookAt(c.target);
    cam.updateMatrixWorld();
  }

  private touch = () => {
    this.trip = undefined;
    if (!this.interacted) this.ev.explore();
    this.interacted = true;
  };

  key(key: string) {
    const c = this.controls;
    this.touch();
    switch (key) {
      case 'ArrowLeft':
        c.rotateLeft(0.13);
        break;
      case 'ArrowRight':
        c.rotateLeft(-0.13);
        break;
      case 'ArrowUp':
        c.rotateUp(0.1);
        break;
      case 'ArrowDown':
        c.rotateUp(-0.1);
        break;
      case '-':
        c.dollyOut(0.87);
        break;
      default:
        c.dollyIn(0.87);
    }
  }

  private pick(): View | null {
    this.ray.setFromCamera(this.mouse, this.camera);
    const sign = this.ray.intersectObjects(this.city.targets, false)[0];
    let nearest = sign?.distance ?? 32;
    let target: View | null = sign ? { kind: 'city', district: sign.object.userData.district } : null;
    const ray = this.ray.ray;
    this.people.forEach(({ root, data }, index) => {
      if (!root.visible) return;
      this.foot.copy(root.position);
      this.foot.y = 0.2 * data.scale;
      this.crown.copy(this.foot);
      this.crown.y = 1.91 * data.scale;
      const gap = ray.distanceSqToSegment(this.foot, this.crown, this.position);
      const depth = this.position.distanceTo(ray.origin);
      if (depth < nearest && gap < (0.32 * data.scale + depth * 0.008) ** 2) {
        target = { kind: 'agent', index };
        nearest = depth;
      }
    });
    return target;
  }

  private setHover(label: string) {
    if (label === this.hovered) return;
    this.hovered = label;
    this.canvas.style.cursor = label ? 'pointer' : '';
    this.ev.hover(label);
  }

  private listen() {
    const canvas = this.canvas,
      opts = { signal: this.events.signal };
    let down: { x: number; y: number } | null = null;
    let dragging = false;
    const aim = (e: PointerEvent) => {
      const b = canvas.getBoundingClientRect();
      this.mouse.set((2 * (e.clientX - b.left)) / b.width - 1, 1 - (2 * (e.clientY - b.top)) / b.height);
    };
    canvas.addEventListener(
      'pointerdown',
      (e) => {
        if (!e.isPrimary) {
          dragging = true;
          this.touch();
          return;
        }
        down = { x: e.clientX, y: e.clientY };
        dragging = false;
        this.over = false;
        this.setHover('');
      },
      opts
    );
    canvas.addEventListener(
      'pointermove',
      (e) => {
        if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4) {
          dragging = true;
          this.touch();
        }
        aim(e);
        this.over = !down && !e.buttons && e.pointerType === 'mouse';
      },
      opts
    );
    canvas.addEventListener(
      'pointerleave',
      () => {
        this.over = false;
        this.setHover('');
      },
      opts
    );
    canvas.addEventListener(
      'pointercancel',
      () => {
        down = null;
      },
      opts
    );
    canvas.addEventListener(
      'pointerup',
      (e) => {
        if (!down) return;
        down = null;
        if (dragging || e.button !== 0) return;
        aim(e);
        const hit = this.pick();
        if (hit && !(hit.kind === 'agent' && this.view.kind === 'agent' && hit.index === this.view.index))
          this.ev.select(hit);
      },
      opts
    );
    canvas.addEventListener('wheel', this.touch, { ...opts, passive: true });
    canvas.addEventListener(
      'webglcontextrestored',
      () => {
        this.firstFrame = true;
      },
      opts
    );
    document.addEventListener(
      'visibilitychange',
      () => {
        this.last = 0;
      },
      opts
    );
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    this.last = 0;
  }

  private revealSubject() {
    const { target } = this.controls;
    const eye = this.camera.position;
    const distance = eye.distanceTo(target);
    this.boom.origin.copy(eye);
    this.boom.direction.subVectors(target, eye).normalize();
    this.people.forEach(({ root }, i) => {
      const selected = this.view.kind === 'agent' && this.view.index === i;
      this.position.copy(root.position);
      this.position.y = root.scale.y;
      const depth = this.position.distanceTo(eye);
      this.crown.copy(this.position);
      this.crown.y *= 2;
      const obstruction = this.boom.distanceSqToSegment(root.position, this.crown);
      const inWay = depth < distance - 0.65 && (obstruction < 0.76 || depth < distance * 0.56);
      root.visible = selected || (depth > 1.96 && (!inWay || this.view.kind !== 'agent'));
    });
  }

  private loop = (now: number) => {
    this.frame = requestAnimationFrame(this.loop);
    if (this.paused || document.hidden) return;
    if (this.last && now - this.last < 13) return;
    const elapsed = this.last ? now - this.last : 16;
    this.last = now;
    const dt = clamp(elapsed * 0.001, 0, 0.4);
    if (!this.economical && this.ticks > 3) {
      this.slow = Math.max(0, this.slow + (elapsed > 40 ? 1 : -1));
      if (this.slow >= (elapsed > 120 ? 3 : 18)) {
        this.economical = true;
        this.resize();
      }
    }
    this.time += dt * (this.calm ? 0.28 : 1);
    this.pipeline.time.value = this.time;
    this.city.update(this.time);
    this.effects.visible = false;
    this.pipeline.floor.material.uniforms.pulse.value = -1;
    const lead = this.view.kind === 'agent' ? this.view.index : -1;
    const contact =
      this.view.kind === 'agent' && this.view.mission && this.conversationLine ? this.view.mission.contact : -1;
    const substeps = Math.max(1, Math.ceil(dt / 0.04));
    for (let i = 0; i < this.people.length; i++) {
      const a = this.people[i],
        m = this.motors[i];
      for (let s = 0; s < substeps; s++) m.update((this.calm && m.scan < 0 ? dt * 0.38 : dt) / substeps, this.onLine);
      a.root.position.set(m.x, 0, m.z);
      const look = i === contact ? Math.atan2(this.motors[lead].x - m.x, this.motors[lead].z - m.z) : m.yaw;
      a.root.rotation.y += angleDelta(a.root.rotation.y, look) * (1 - Math.exp(-dt * 9));
      const speaking = this.conversationLine === 1 ? i === contact : this.conversationLine === 2 && i === lead;
      a.pose(this.time, dt, m.speed, this.hovered === a.data.id || speaking, m.scan);
      if (m.scan >= 0 && m.scan < 1.22 && !this.calm) {
        this.effects.visible = true;
        this.effects.position.copy(a.root.position);
        this.effects.material.uniforms.progress.value = m.scan / 1.22;
        this.effects.material.uniforms.hue.value.set(a.data.color).convertLinearToSRGB();
        if (i === 0) this.pipeline.floor.material.uniforms.pulse.value = m.scan / 1.22;
      }
    }
    this.steer(now);
    this.revealSubject();
    if (this.over && !this.trip) {
      const hit = this.pick();
      const label = hit?.kind === 'agent' ? agents[hit.index].id : hit?.kind === 'city' ? districts[hit.district].name : '';
      this.setHover(label);
    }
    const changed =
      this.firstFrame || this.mirrorKey.elements.some((v, i) => Math.abs(v - this.camera.matrixWorld.elements[i]) > 0.0001);
    if (changed) this.mirrorKey.copy(this.camera.matrixWorld);
    this.pipeline.draw(this.scene, this.moving, this.camera, changed, this.ticks % 2 === 0);
    this.camera.position.copy(this.saved);
    this.ticks++;
    this.firstFrame = false;
  };

  dispose() {
    this.events.abort();
    this.resizeObserver.disconnect();
    cancelAnimationFrame(this.frame);
    this.controls.dispose();
    const resources = new Set<THREE.BufferGeometry | THREE.Material | THREE.Texture>();
    this.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh || o instanceof THREE.Points)) return;
      resources.add(o.geometry);
      if (o.material.map) resources.add(o.material.map);
      resources.add(o.material);
    });
    for (const resource of resources) resource.dispose();
    this.pipeline.dispose();
    this.renderer.dispose();
  }
}
