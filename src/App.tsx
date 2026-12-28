import { useEffect, useRef, useState } from 'react';
import { AgentInfo, Command, Header, Situation, Tools } from './ui/Controls';
import { Panels, type Panel } from './ui/Panels';
import { Logotype } from './ui/Identity';
import { HOME, type View } from './world/simulation';
import { signFonts } from './world/signs';
import { World } from './world/world';
import { districts } from './world/data';

// One contact sheet of camera renders provides the same cast and location
// selection on browsers that have no WebGL context at all.
function Still({ view }: { view: View }) {
  const index = view.kind === 'agent' ? districts.length - 1 + view.index : view.kind === 'city' ? view.district - 1 : -1;
  if (index < 0) return null;
  const x = (index % 5) * 25;
  const y = (Math.floor(index / 5) * 100) / 3;
  return <div className="still" aria-hidden style={{ backgroundPosition: `${x}% ${y}%` }} />;
}

export default function App() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const label = useRef<HTMLDivElement>(null);
  const scene = useRef<World | null>(null);
  const current = useRef<View>(HOME);
  const [view, setView] = useState<View>(HOME);
  const [hover, setHover] = useState('');
  const [line, setLine] = useState(0);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'fallback'>('loading');

  const select = (v: View) => {
    current.current = v;
    setView(v);
    setLine(0);
    scene.current?.show(v);
  };

  useEffect(() => {
    let cancelled = false;
    void signFonts()
      .catch(() => null)
      .then(() => {
        if (cancelled) return;
        try {
          const node = canvas.current!;
          const gl = node.getContext('webgl2', { powerPreference: 'high-performance', alpha: false, antialias: false });
          if (!gl) {
            setStatus('fallback');
            return;
          }
          const world = new World(node, gl, {
            select,
            explore: () => {
              if (current.current.kind !== 'home') return;
              current.current = { kind: 'city', district: 0 };
              setView(current.current);
            },
            hover: setHover,
            line: setLine,
          });
          scene.current = world;
          if (current.current !== HOME) world.show(current.current);
          setStatus('ready');
        } catch (error) {
          console.error('Could not start the 3D preview', error);
          setStatus('fallback');
        }
      });
    return () => {
      cancelled = true;
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  useEffect(() => {
    scene.current?.setPaused(Boolean(panel));
    if (panel) setHover('');
  }, [panel, status]);

  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (panel || e.key !== 'Escape' || document.body.classList.contains('theatre') || document.fullscreenElement) return;
      if (document.activeElement?.id === 'intent') (document.activeElement as HTMLElement).blur();
      else if (current.current.kind !== 'home') select(HOME);
    };
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [panel]);

  useEffect(() => {
    if (status !== 'fallback' || view.kind !== 'agent' || !view.mission) return;
    const one = window.setTimeout(() => setLine(1), 4600);
    const two = window.setTimeout(() => setLine(2), 8700);
    return () => {
      clearTimeout(one);
      clearTimeout(two);
    };
  }, [view, status]);

  return (
    <main
      aria-label="Planet Altura"
      className={`planet mode-${view.kind} ${status} relative isolate h-dvh w-full overflow-hidden`}
    >
      {status === 'fallback' && <Still view={view} />}
      <canvas
        ref={canvas}
        role="application"
        tabIndex={status === 'fallback' ? -1 : 0}
        aria-hidden={status === 'fallback'}
        className="scene absolute inset-0 block h-full w-full"
        aria-label="Planet Altura in 3D. Drag or use arrow keys to orbit. Scroll, pinch or use plus and minus to zoom. Select an Alturian to follow. Escape returns to the plaza."
        onPointerMove={(e) => {
          if (!label.current) return;
          const x = Math.min(window.innerWidth - 166, e.clientX + 17),
            y = Math.min(window.innerHeight - 62, e.clientY + 18);
          label.current.style.transform = `translate3d(${x}px,${y}px,0)`;
        }}
        onKeyDown={(e) => {
          if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', '+', '-', '='].includes(e.key)) {
            e.preventDefault();
            scene.current?.key(e.key);
          }
        }}
      />
      <div className="veil pointer-events-none absolute inset-0" />
      <div ref={label} className="name-tag" hidden={!hover} aria-hidden="true">
        {hover}
      </div>
      <Header view={view} select={select} open={setPanel} />
      {view.kind === 'home' ? (
        <div className="mast-title pointer-events-none absolute inset-x-0 mx-auto text-center select-none">
          <h1>
            <span className="sr-only">Planet Altura</span>
            <Logotype />
          </h1>
          <p>Fund the world. Agents play.</p>
        </div>
      ) : (
        view.kind === 'agent' && <AgentInfo key={`bio-${view.index}`} view={view} select={select} />
      )}
      {(view.kind === 'home' || (view.kind === 'agent' && !view.mission)) && (
        <Command
          key={view.kind === 'agent' ? `intent-${view.index}` : 'home'}
          home={view.kind === 'home'}
          index={view.kind === 'agent' ? view.index : 0}
          select={select}
        />
      )}
      <Situation view={view} select={select} line={line} />
      {status === 'fallback' ? (
        <div className="no-webgl">Still preview. Enable WebGL 2 to explore in 3D.</div>
      ) : (
        <Tools reset={() => select(HOME)} />
      )}
      {panel && <Panels key={panel} panel={panel} change={setPanel} />}
    </main>
  );
}
