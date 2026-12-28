import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  EyeOff,
  Maximize,
  Menu,
  Minimize,
  Mouse,
  RotateCcw,
  Shield,
  Terminal,
  X,
} from 'lucide-react';
import { agents, districts } from '../world/data';
import { HOME, plan, type View } from '../world/simulation';
import { AudioControl } from './AudioControl';
import { Emblem } from './Identity';
import type { Panel } from './Panels';

type Select = (view: View) => void;
interface Navigation {
  view: View;
  select: Select;
}

export function Header({ view, select, open }: { open: (panel: Panel) => void } & Navigation) {
  const [menu, setMenu] = useState(false);
  const [places, setPlaces] = useState(false);
  const head = useRef<HTMLElement>(null);
  const close = () => {
    setMenu(false);
    setPlaces(false);
  };
  useEffect(() => {
    if (!menu && !places) return;
    const out = (e: Event) => {
      if (!head.current?.contains(e.target as Node)) close();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        close();
      }
    };
    document.addEventListener('pointerdown', out);
    document.addEventListener('focusin', out);
    document.addEventListener('keydown', key, true);
    return () => {
      document.removeEventListener('pointerdown', out);
      document.removeEventListener('focusin', out);
      document.removeEventListener('keydown', key, true);
    };
  }, [menu, places]);
  return (
    <header className="masthead" ref={head}>
      <button
        className="brand"
        type="button"
        aria-label="Altura home"
        onClick={() => {
          close();
          select(HOME);
        }}
      >
        <Emblem /> ALTURA
      </button>
      <nav className={`main-nav ${menu ? 'expanded' : ''}`} aria-label="Main navigation">
        <div className="world-nav">
          <button
            className="nav-title"
            aria-current={view.kind !== 'agent' ? 'page' : undefined}
            aria-expanded={places}
            onClick={() => setPlaces(!places)}
          >
            The world <ChevronDown size={15} />
          </button>
          {places && (
            <div className="places">
              {districts.map((place, district) => (
                <button
                  key={place.name}
                  type="button"
                  aria-current={
                    district === (view.kind === 'home' ? 0 : view.kind === 'city' ? view.district : -1)
                      ? 'location'
                      : undefined
                  }
                  onClick={() => {
                    select(district ? { kind: 'city', district } : HOME);
                    close();
                  }}
                >
                  <span>0{district + 1}</span> {place.name}
                </button>
              ))}
            </div>
          )}
        </div>
        <button
          className="nav-title"
          aria-current={view.kind === 'agent' ? 'page' : undefined}
          onClick={() => {
            select({ kind: 'agent', index: view.kind === 'agent' ? view.index : 0 });
            close();
          }}
        >
          Alturians
        </button>
        <button
          className="nav-title"
          onClick={() => {
            open('guide');
            close();
          }}
        >
          How it works
        </button>
      </nav>
      <div className="nav-actions">
        <AudioControl />
        <button
          className="action join"
          onClick={() => {
            open('waitlist');
            close();
          }}
        >
          Join waitlist <ArrowUpRight size={18} strokeWidth={2.4} />
        </button>
        <button
          className="icon-only burger"
          aria-label={menu ? 'Close menu' : 'Open menu'}
          aria-expanded={menu}
          onClick={() => {
            setMenu(!menu);
            setPlaces(false);
          }}
        >
          {menu ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}

const samples = [
  { text: 'Trust no one', icon: EyeOff },
  { text: 'Hunt the strongest', icon: Crosshair },
  { text: 'Protect my allies', icon: Shield },
];

export function Command({ index, home, select }: { index: number; home: boolean; select: Select }) {
  const [intent, setIntent] = useState('');
  const field = useRef<HTMLInputElement>(null);
  return (
    <form
      className="command pop-in"
      onSubmit={(e) => {
        e.preventDefault();
        if (!intent.trim()) {
          field.current?.focus();
          return;
        }
        select({ kind: 'agent', index, mission: plan(intent.trim(), index) });
      }}
    >
      <label htmlFor="intent" className="command-title">
        Give {home ? 'your Alturian' : agents[index].id} an intent
      </label>
      <div className="entry-ring">
        <div className="entry-line">
          <Terminal className="shrink-0 text-cyan" size={22} strokeWidth={2.2} />
          <input
            type="text"
            aria-label="Alturian intent"
            placeholder="Type an intent..."
            autoComplete="off"
            enterKeyHint="send"
            name="intent"
            id="intent"
            required
            pattern=".*\S.*"
            title="Enter a strategy for your Alturian"
            maxLength={120}
            ref={field}
            value={intent}
            onChange={(e) => setIntent(e.target.value)}
          />
          <button aria-label="Send intent" title="Send intent" type="submit">
            <ArrowRight size={24} strokeWidth={2.3} />
          </button>
        </div>
      </div>
      <div className="samples" aria-label="Try an intent">
        {samples.map(({ text, icon: Icon }) => (
          <button
            key={text}
            type="button"
            aria-pressed={intent === text}
            onClick={() => {
              setIntent(text);
              field.current?.focus();
            }}
          >
            <Icon size={15} strokeWidth={1.7} />
            {text}
          </button>
        ))}
      </div>
    </form>
  );
}

export function AgentInfo({ view, select }: { view: Extract<View, { kind: 'agent' }>; select: Select }) {
  const { index, mission } = view;
  const a = agents[index];
  const step = (d: number) => select({ kind: 'agent', index: (index + d + agents.length) % agents.length });
  return (
    <section className={`bio pop-in${mission ? ' on-mission' : ''}`} style={{ '--suit': a.color } as React.CSSProperties}>
      <button type="button" className="return" onClick={() => select(HOME)}>
        <ArrowLeft size={16} /> Back to world
      </button>
      <div className="agent-info" aria-live="polite">
        <div className="eyebrow">{a.role}</div>
        <div className="flex items-center gap-3">
          <h2>{a.id}</h2>
          {!mission && (
            <div className="cycle flex">
              <button
                type="button"
                className="icon-only"
                aria-label="Previous Alturian"
                title="Previous Alturian"
                onClick={() => step(-1)}
              >
                <ChevronLeft />
              </button>
              <button
                type="button"
                className="icon-only"
                aria-label="Next Alturian"
                title="Next Alturian"
                onClick={() => step(1)}
              >
                <ChevronRight />
              </button>
            </div>
          )}
        </div>
        <p className="bio-copy">{mission ? <>Intent: {mission.intent}</> : a.bio}</p>
        {!mission && <blockquote>&ldquo;{a.line}&rdquo;</blockquote>}
      </div>
    </section>
  );
}

export function Situation({ view, select, line }: { line: number } & Navigation) {
  if (view.kind === 'city') {
    const step = (delta: number) =>
      select({ kind: 'city', district: (view.district + delta + districts.length) % districts.length });
    return (
      <>
        <button type="button" className="return city-return" onClick={() => select(HOME)}>
          <ArrowLeft size={16} /> Back to world
        </button>
        <div className="situation pop-in">
          <div className="district">
            <button type="button" className="icon-only" aria-label="Previous location" onClick={() => step(-1)}>
              <ChevronLeft />
            </button>
            <h2 key={view.district} className="pop-in">
              {districts[view.district].name}
            </h2>
            <button type="button" className="icon-only" aria-label="Next location" onClick={() => step(1)}>
              <ChevronRight />
            </button>
          </div>
          <p>Choose an Alturian to follow their story</p>
        </div>
      </>
    );
  }
  if (view.kind === 'agent' && view.mission) {
    const speaker = agents[line === 1 && view.mission.contact !== -1 ? view.mission.contact : view.index];
    return (
      <div className="situation mission pop-in">
        <div className="eyebrow" style={{ color: speaker.color }}>
          {speaker.id} &nbsp; // &nbsp; {line === 0 ? 'Heading to ' : ''}
          {districts[view.mission.district].name}
        </div>
        <div aria-live="polite">
          <p key={line} className="pop-in">
            &ldquo;{view.mission.lines[line]}&rdquo;
          </p>
        </div>
        <button type="button" className="return" onClick={() => select({ kind: 'agent', index: view.index })}>
          <RotateCcw size={15} />
          New intent
        </button>
      </div>
    );
  }
  return null;
}

export function Tools({ reset }: { reset: () => void }) {
  const [full, setFull] = useState(false);
  useEffect(() => {
    const check = () => setFull(!!document.fullscreenElement);
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && document.body.classList.contains('theatre')) {
        e.stopImmediatePropagation();
        document.body.classList.remove('theatre');
        setFull(false);
      }
    };
    document.addEventListener('fullscreenchange', check);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('fullscreenchange', check);
      document.removeEventListener('keydown', escape);
    };
  }, []);
  const toggle = async () => {
    // A distraction-free view also works when an embedding page disallows fullscreen.
    if (document.body.classList.contains('theatre')) {
      document.body.classList.remove('theatre');
      setFull(false);
      return;
    }
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }
    try {
      await document.documentElement.requestFullscreen();
    } catch {
      document.body.classList.add('theatre');
      setFull(true);
    }
  };
  const title = full ? 'Exit fullscreen' : 'Fullscreen';
  return (
    <>
      <div className="gesture">
        <Mouse size={22} strokeWidth={1.55} />
        <span>Drag to orbit</span>
        <i />
        <span className="mouse-help">Scroll to zoom</span>
        <span className="touch-help">Pinch to zoom</span>
      </div>
      <div className="tools">
        <button className="icon-only reset" type="button" aria-label="Reset camera" title="Reset camera" onClick={reset}>
          <RotateCcw />
        </button>
        <button className="icon-only" type="button" aria-label={title} title={title} onClick={toggle}>
          {full ? <Minimize /> : <Maximize />}
        </button>
      </div>
    </>
  );
}
