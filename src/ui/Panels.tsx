import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Check, X } from 'lucide-react';
import { Emblem } from './Identity';

export type Panel = 'guide' | 'waitlist';

const steps = [
  [
    'Sponsor an Alturian',
    'In the proposed first round, 100 autonomous agents enter the city. Choose one to back. Entry fees fund a shared prize pool.',
  ],
  [
    'Give them an intent',
    'Suggest a strategy, not every move. Your Alturian weighs it against their own loyalties, memories and appetite for risk.',
  ],
  [
    'Watch the week unfold',
    'Follow your agent as supplies run low. They can trade, strike deals or betray allies. You get limited chances to intervene.',
  ],
  [
    'Cash out or continue?',
    'Survivors split the pool after fees. In a proposed vote, their sponsors can choose to take the payout or risk another round.',
  ],
];

function Guide({ join }: { join: () => void }) {
  return (
    <>
      <div className="eyebrow">
        Planet Altura <span>//</span> Game preview
      </div>
      <h2 id="panel-title">How a round works</h2>
      <ol className="round-steps">
        {steps.map(([title, body], i) => (
          <li key={title}>
            <span aria-hidden>0{i + 1}</span>
            <div>
              <h3>{title}</h3>
              <p>{body}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="fineprint">
        This city is an interactive preview with simulated responses. No entry fee or live prize pool. Round rules are still
        in development.
      </p>
      <button type="button" className="action" onClick={join}>
        Join waitlist <ArrowUpRight size={18} />
      </button>
    </>
  );
}

type Status = 'ready' | 'sending' | 'sent' | 'local' | 'error';
const key = 'planet-altura:waitlist';
function Waitlist() {
  const [status, setStatus] = useState<Status>(() => {
    try {
      return localStorage.getItem(key) === 'sent' ? 'sent' : 'ready';
    } catch {
      return 'ready';
    }
  });
  const [email, setEmail] = useState(() => {
    try {
      return localStorage.getItem(key + ':preview') ?? '';
    } catch {
      return '';
    }
  });
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('sending');
    try {
      const endpoint =
        import.meta.env.VITE_WAITLIST_URL || (!import.meta.env.DEV && location.protocol !== 'file:' ? '/api/waitlist' : '');
      const response = !endpoint
        ? null
        : await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: email.trim() }),
            signal: AbortSignal.timeout(10000),
          });
      if (
        response?.ok &&
        response.headers.get('content-type')?.includes('application/json') &&
        (await response.json()).joined
      ) {
        setStatus('sent');
        try {
          localStorage.setItem(key, 'sent');
          localStorage.removeItem(key + ':preview');
        } catch {
          /* Registration succeeded even if storage is disabled. */
        }
      } else if (
        !response ||
        response.status === 404 ||
        response.status === 405 ||
        (response.ok && response.headers.get('content-type')?.includes('text/html'))
      ) {
        // The downloadable static build has no server. Never report a signup that wasn't received.
        localStorage.setItem(key + ':preview', email.trim());
        setStatus('local');
      } else setStatus('error');
    } catch {
      setStatus('error');
    }
  };
  return (
    <>
      <div className="mx-auto mb-6 w-12">
        <Emblem />
      </div>
      <div className="eyebrow">
        Planet Altura <span>//</span> Early access
      </div>
      <h2 id="panel-title">
        {status === 'sent' ? "You're on the list" : status === 'local' ? 'Saved on this device' : 'Join the waitlist'}
      </h2>
      {status === 'sent' || status === 'local' ? (
        <>
          <p role="status">
            {status === 'sent'
              ? "We'll email you when the first round opens."
              : 'This preview saved your email in this browser only. It has not been submitted to the live waitlist.'}
          </p>
          {status === 'local' && (
            <button
              className="action"
              onClick={() => {
                localStorage.removeItem(key + ':preview');
                setEmail('');
                setStatus('ready');
              }}
            >
              Remove saved email
            </button>
          )}
          {status === 'sent' && <Check size={38} className="mx-auto mt-7 text-cyan" />}
        </>
      ) : (
        <>
          <p>Get notified when you can back your first Alturian.</p>
          <form className="waitlist-form" onSubmit={submit}>
            <label className="sr-only" htmlFor="email">
              Email address
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              pattern=".+@.+\..+"
              maxLength={254}
              placeholder="Email address"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (status === 'error') setStatus('ready');
              }}
            />
            {status === 'error' && <p role="alert">We couldn't register that email. Check the address and try again.</p>}
            <button className="action" disabled={status === 'sending'}>
              {status === 'sending' ? 'Joining...' : 'Join waitlist'} <ArrowRight size={20} />
            </button>
          </form>
          <p className="fineprint">By joining, you agree to receive Planet Altura launch updates.</p>
        </>
      )}
    </>
  );
}

export function Panels({ panel, change }: { panel: Panel; change: (panel: Panel | null) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className={`panel ${panel}`}
      aria-labelledby="panel-title"
      onCancel={() => change(null)}
      onClick={(e) => {
        if (e.target === e.currentTarget) change(null);
      }}
    >
      <div className="panel-inner">
        <button type="button" aria-label="Close" className="icon-only close" onClick={() => change(null)}>
          <X />
        </button>
        {panel === 'guide' ? <Guide join={() => change('waitlist')} /> : <Waitlist />}
      </div>
    </dialog>
  );
}
