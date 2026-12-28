import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

// Everything, including the sign painter, uses the same display-referred palette.
// This keeps the identity colours intact instead of tonemapping them to white.
const screenVertex = /* glsl */ `
  varying vec2 vUv;
  void main(){vUv = uv; gl_Position = vec4(position.xy, 0., 1.);}`;

const noise = /* glsl */ `
  float hash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
`;

export function sky() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 dir;
      void main(){
        dir = position;
        vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position,1.);
        gl_Position = p.xyww;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 dir;
      ${noise}
      void main(){
        vec3 d = normalize(dir);
        float h=max(.0,d.y);
        vec3 horizon=mix(vec3(.95,.38,.75),vec3(.45,.69,.96),smoothstep(-.15,.21,d.x));
        vec3 col=mix(horizon,vec3(.17,.14,.43),smoothstep(-.015,.24,h));
        col=mix(col,vec3(.019,.019,.072),smoothstep(.07,.50,h));
        vec2 q=d.xz/(.55+h)*128.;
        float a=hash(floor(q));
        float star=1.-smoothstep(0.,.21,length(fract(q)-.5));
        col+=vec3(.65,.77,1.)*step(.953,a)*star;
        gl_FragColor=vec4(col,1.);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 30, 16), mat);
  mesh.renderOrder = 3;
  mesh.frustumCulled = false;
  return mesh;
}

// Surfaces on the two sides of the street pick up different stretches of neon.
export function citySurface(time: THREE.IUniform<number>) {
  return new THREE.ShaderMaterial({
    vertexColors: true,
    uniforms: { time },
    vertexShader: /* glsl */ `
      attribute vec3 aMat;
      varying vec3 vPos, vCol, vN;
      varying float vLit;
      uniform float time;
      void main(){
        mat4 world=modelMatrix;
        #ifdef USE_INSTANCING
          world=world*instanceMatrix;
        #endif
        vPos=(world*vec4(position,1.)).xyz;
        vN=normalize(mat3(world)*normal);
        vCol=color;
        vLit=aMat.x;
        if(vLit>1.5) vLit=.74+.26*sin(time*2.+vPos.x*.5+vPos.z*.3);
        gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vPos, vCol, vN;
      varying float vLit;
      void main(){
        vec3 n=normalize(vN);
        vec3 v=cameraPosition-vPos;
        float d=length(v);
        float fall=1.-smoothstep(3.,13.,vPos.y);
        vec3 spill=mix(vec3(.55,.035,.46),vec3(.015,.39,.52),smoothstep(-4.,4.,vPos.x));
        float rim=pow(1.-abs(dot(n,v/d)),3.);
        vec3 ambient=vCol*(.79+.22*n.y+.15*n.x);
        ambient+=vec3(.018,.025,.048)*max(n.y,0.);
        ambient+=spill*fall*(.055+rim*.17+abs(n.x)*.04);
        vec3 c=mix(ambient,vCol*min(vLit,1.25),step(.001,vLit));
        float far=smoothstep(16.,127.,d);
        vec3 air=mix(vec3(.62,.218,.63),vec3(.155,.46,.89),smoothstep(-.22,.17,-v.x/d));
        float height=max(0.,-v.y/d);
        air*=1.-.8*smoothstep(.0,.34,height);
        c=mix(c,air,far*.91);
        c+=air*.22*smoothstep(15.,35.,d);
        c+=vec3(.09,.07,.112)*smoothstep(16.,40.,d)*exp(-height*12.);
        gl_FragColor=vec4(c,1.);
      }`,
  });
}

// Two broad coloured side lights, a skylight and a tight edge on polished armour.
export function suitSurface(hue: string) {
  return new THREE.ShaderMaterial({
    uniforms: {
      tint: { value: new THREE.Color(hue).convertLinearToSRGB() },
      scan: { value: -10 },
      light: { value: 0 },
    },
    vertexColors: true,
    vertexShader: /* glsl */ `
      attribute vec3 aMat;
      varying vec3 vN, vV, vCol, vMat, vWorld;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        vN=normalMatrix*normal;
        vV=-mv.xyz;
        vCol=color;
        vMat=aMat;
        vWorld=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 tint;
      uniform float scan, light;
      varying vec3 vN, vV, vCol, vMat, vWorld;
      void main(){
        vec3 n=normalize(vN), v=normalize(vV);
        float ndv=clamp(dot(n,v),0.,1.);
        float edge=pow(1.-ndv,2.8);
        float metal=vMat.z;
        float up=max(n.y*.8+.25,0.);
        float left=max(dot(n,vec3(-.85,.32,-.41)),0.);
        float right=max(dot(n,vec3(.86,.33,-.37)),0.);
        vec3 two=vec3(.98,.13,.68)*pow(left,2.8)+vec3(.03,.85,1.)*pow(right,2.8);
        vec3 c=vCol*(.65+up*.74+light*.65);
        c+=two*(.32+.22*metal+edge*.62);
        c+=edge*(mix(vec3(.68,.08,.45),vec3(.01,.53,.68),n.x*.5+.5)*.48+.05);
        c+=vec3(.15,.19,.3)*pow(up,4.)*(.36+metal);
        vec3 ref=reflect(-v,n);
        float gloss=1.-vMat.y;
        c+=vec3(.21,.26,.42)*pow(max(dot(ref,vec3(.24,.82,.51)),0.),16.+gloss*46.)*gloss;
        c+=tint*max(0.,-n.y)*.09;
        c=mix(c,vCol*(vMat.x+.09*up)+two*.09,step(.01,vMat.x));
        c+=tint*(1.-smoothstep(0.,.23,abs(scan-vWorld.y)))*.83;
        c+=light*tint*(.08+edge*.65);
        float distanceFade=smoothstep(10.,28.,length(vV));
        c=mix(c,vec3(.051,.034,.115),distanceFade*.56);
        gl_FragColor=vec4(c,1.);
      }`,
  });
}

function deck(mirror: THREE.Texture, size: THREE.Vector2, time: THREE.IUniform<number>) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { mirror: { value: mirror }, size: { value: size }, time, pulse: { value: -1 } },
    vertexShader: /* glsl */ `
      varying vec2 p;
      void main(){ p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: /* glsl */ `
      varying vec2 p;
      uniform sampler2D mirror;
      uniform vec2 size;
      uniform float time, pulse;
      ${noise}
      float line(float x,float w,float aa){return 1.-smoothstep(max(0.,w-aa),w+aa,abs(x));}
      float band(float x,float a,float b,float aa){return smoothstep(a-aa,a+aa,x)-smoothstep(b-aa,b+aa,x);}
      void main(){
        // Brushed carbon panels. Reflect the real geometry, with a slightly softer finish at the seams.
        vec2 g=p/vec2(2.55,1.75);
        vec2 tile=abs(fract(g+.5)-.5);
        float grain=hash(floor(p*vec2(55.,215.)));
        float variation=hash(floor(g+.5));
        vec2 delta=fwidth(g);
        float seam=max(line(tile.x,.004,delta.x*.55),line(tile.y,.005,delta.y*.55));
        vec2 uv=gl_FragCoord.xy/size;
        uv.y=1.-uv.y;
        float r=length(p);
        float aa=max(fwidth(r)*.65,.001);
        float t=atan(p.y,p.x);
        float base=1.-smoothstep(1.35,1.36,r);
        float rough=.95+variation*.5+grain*.18;
        float level=rough+smoothstep(.2,4.,r)*.64 + max(log2(size.y/900.),-.45);
        vec3 reflection=textureLod(mirror,uv,level).rgb*.72+textureLod(mirror,uv,level+1.6).rgb*.28;
        vec3 c=vec3(.027,.028,.055)+vec3(.014,.015,.023)*variation;
        c+=reflection*(.32+min(.20,.027*r)+variation*.08);
        c+=vec3(.055,.007,.045)*smoothstep(.0,7.,-p.x)+vec3(.0,.033,.064)*smoothstep(.0,7.,p.x);
        c+=vec3(.14,.025,.11)*exp(-.045*dot(p+vec2(6.,5.),p+vec2(6.,5.)));
        c+=vec3(.005,.115,.165)*exp(-.045*dot(p+vec2(-6.,5.),p+vec2(-6.,5.)));
        c*=1.-seam*.6*(1.-smoothstep(.03,.12,delta.y));
        c=mix(c,c*.54+vec3(.0,.038,.055),base);
        c+=(grain-.5)*.02;

        // An inlaid transponder, using world units so its markings stay attached when orbiting.
        vec3 cyan=vec3(.035,.93,1.);
        float sector=fract(t*.95493+.08);
        float dash=step(.18,fract(t*2.54648));
        float spin=fract(t*.47746+time*.024);
        float dial=band(r,.905,.913,aa)*.31;
        dial+=band(r,1.02,1.053,aa)*smoothstep(.08,.09,spin);
        dial+=band(r,1.115,1.157,aa)*step(.7,sector);
        dial+=band(r,1.11,1.15,aa)*step(.76,fract(t*22.9183))*.54;
        dial+=line(r-1.253,.01,aa)*.83;
        dial+=line(r-1.345,.024,aa)*dash*.27;
        dial+=band(r,1.35,1.384,aa)*step(.82,sector);
        c+=cyan*(dial+.29*exp(-abs(r-1.045)*8.)+.17*exp(-r*r*2.));
        c+=vec3(.45,.23,.81)*line(r-1.48,.012,aa)*.35;
        c+=vec3(.03,.16,.27)*line(r-1.75,.009,aa)*dash;
        float outer=line(r-4.57,.018,aa)+line(r-4.73,.011,aa)*.57;
        outer+=band(r,4.6,4.69,aa)*step(.5,fract(96.*t/6.2832))*.65;
        c+=mix(cyan,vec3(1.,.22,.8),smoothstep(-.2,2.,-p.x))*outer*.46*step(.17,sector);
        c+=cyan*.68*line(r-pulse*4.5,.016+aa,.02+aa)*(1.-pulse);
        // Light rails leading out of the square
        vec2 a=abs(p);
        float road=smoothstep(4.4,4.6,a.y)*(1.-smoothstep(23.,42.,a.y));
        float track=line(a.x-2.95,.03,delta.x)+line(a.x-3.2,.017,delta.x)*.36;
        track+=line(a.x-2.74,.038,delta.x)*step(.62,fract(p.y*.5));
        c+=mix(vec3(1.,.18,.68),cyan,step(0.,p.x))*track*road*.65;
        gl_FragColor=vec4(c,1.);
      }`,
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(260, 260).rotateX(-Math.PI / 2), mat);
}

const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) =>
  new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms,
    vertexShader: screenVertex,
    fragmentShader,
  });

/** A small mirror plus a thresholded light pyramid, rather than fog or a full-frame glow. */
export class Pipeline {
  private sceneBuffer = new THREE.WebGLRenderTarget(1, 1, { samples: 4 });
  private background = new THREE.WebGLRenderTarget(1, 1, { depthTexture: new THREE.DepthTexture(1, 1), samples: 4 });
  private economy = false;
  private cached = false;
  private restore = pass(
    /* glsl */ `
    varying vec2 vUv;
    uniform sampler2D image, depthMap;
    void main(){
      gl_FragColor=texture2D(image,vUv);
      gl_FragDepth=texture2D(depthMap,vUv).r;
    }`,
    { image: { value: this.background.texture }, depthMap: { value: this.background.depthTexture } }
  );
  private mirror = new THREE.WebGLRenderTarget(1, 1, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  private lights = new THREE.WebGLRenderTarget(1, 1, {
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
  });
  private eye = new THREE.PerspectiveCamera();
  private look = new THREE.Vector3();
  private size = new THREE.Vector2();
  private quad = new FullScreenQuad();
  readonly time = { value: 0 };
  readonly floor = deck(this.mirror.texture, this.size, this.time);
  private extract = pass(
    /* glsl */ `
    uniform sampler2D source;
    varying vec2 vUv;
    void main(){
      vec3 c=texture2D(source,vUv).rgb;
      gl_FragColor=vec4(c*smoothstep(.29,.81,max(c.r,max(c.g,c.b))),1.);
    }`,
    { source: { value: this.sceneBuffer.texture } }
  );
  private finish = pass(
    /* glsl */ `
    uniform sampler2D source, glints;
    uniform vec2 size;
    uniform bool fast;
    varying vec2 vUv;
    vec3 blur(float lod){
      if(fast) return textureLod(glints,vUv,lod).rgb;
      vec2 s=vec2(.72*exp2(lod))/size;
      return (textureLod(glints,vUv+s,lod).rgb+textureLod(glints,vUv-s,lod).rgb+
              textureLod(glints,vUv+vec2(s.x,-s.y),lod).rgb+textureLod(glints,vUv+vec2(-s.x,s.y),lod).rgb)*.25;
    }
    void main(){
      vec3 c=texture2D(source,vUv).rgb;
      vec3 glow=blur(1.)*.18+blur(2.8)*.36+blur(4.7)*.62;
      c+=glow*(1.-c*.89);
      c*=1.-.48*smoothstep(.38,.77,length(vUv-.5));
      float d=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      gl_FragColor=vec4(c+(d-.5)*.014,1.);
    }`,
    {
      source: { value: this.sceneBuffer.texture },
      glints: { value: this.lights.texture },
      size: { value: this.size },
      fast: { value: false },
    }
  );

  constructor(private renderer: THREE.WebGLRenderer) {
    this.restore.depthTest = true;
    this.restore.depthWrite = true;
    this.restore.depthFunc = THREE.AlwaysDepth;
  }

  resize(w: number, h: number, economy: boolean) {
    this.renderer.setSize(w, h, false);
    this.size.set(w, h);
    if (economy !== this.economy) this.sceneBuffer.dispose();
    this.economy = economy;
    this.cached = false;
    this.finish.uniforms.fast.value = economy;
    this.sceneBuffer.samples = economy ? 0 : 4;
    if (economy) this.background.setSize(w, h);
    this.sceneBuffer.setSize(w, h);
    const fraction = economy ? 0.34 : 0.52;
    this.mirror.setSize(Math.ceil(w * fraction), Math.ceil(h * fraction));
    this.lights.setSize(Math.ceil(w / 2), Math.ceil(h / 2));
  }

  draw(scene: THREE.Scene, moving: THREE.Group, camera: THREE.PerspectiveCamera, changed: boolean, refreshMirror: boolean) {
    const r = this.renderer;
    if (changed) this.cached = false;
    if (changed || (!this.economy && refreshMirror)) {
      // At Y=0 the reflected view is a vertical flip. All other geometry is above this plane.
      this.floor.visible = false;
      moving.visible = !this.economy;
      this.eye.position.copy(camera.position);
      this.eye.position.y *= -1;
      camera.getWorldDirection(this.look);
      this.look.y *= -1;
      this.eye.lookAt(this.look.add(this.eye.position));
      this.eye.projectionMatrix.copy(camera.projectionMatrix);
      r.setRenderTarget(this.mirror);
      r.render(scene, this.eye);
      this.floor.visible = true;
      moving.visible = true;
    }
    if (this.economy && !changed) {
      // On slower devices only re-shade static geometry once the camera settles.
      // Copy its depth as well as its colour so actors can pass behind the counter.
      if (!this.cached) {
        moving.visible = false;
        r.setRenderTarget(this.background);
        r.render(scene, camera);
        moving.visible = true;
        this.cached = true;
      }
      r.setRenderTarget(this.sceneBuffer);
      this.quad.material = this.restore;
      this.quad.render(r);
      r.autoClear = false;
      r.render(moving, camera);
      r.autoClear = true;
    } else {
      r.setRenderTarget(this.sceneBuffer);
      r.render(scene, camera);
    }
    r.setRenderTarget(this.lights);
    this.quad.material = this.extract;
    this.quad.render(r);
    r.setRenderTarget(null);
    this.quad.material = this.finish;
    this.quad.render(r);
  }

  dispose() {
    for (const disposable of [
      this.background,
      this.restore,
      this.mirror,
      this.sceneBuffer,
      this.lights,
      this.extract,
      this.finish,
      this.quad,
    ])
      disposable.dispose();
  }
}
