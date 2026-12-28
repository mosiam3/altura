import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

// A quiet, slowly changing synth loop. Nothing plays or loads until the listener opts in.
function soundscape() {
  const audio = new AudioContext();
  const output = audio.createGain();
  const lowpass = audio.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.value = 1150;
  lowpass.connect(output).connect(audio.destination);
  output.gain.value = 0.24;
  const delay = audio.createDelay();
  const echo = audio.createGain();
  delay.delayTime.value = 0.46;
  echo.gain.value = 0.36;
  lowpass.connect(delay).connect(echo).connect(lowpass);

  function note(midi: number, start: number, length: number, volume: number, lead = false) {
    const osc = audio.createOscillator(),
      envelope = audio.createGain();
    osc.type = lead ? 'sine' : 'triangle';
    osc.frequency.value = 440 * 2 ** ((midi - 69) / 12);
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(volume, start + (lead ? 0.045 : length * 0.32));
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(envelope).connect(lowpass);
    osc.start(start);
    osc.stop(start + length + 0.04);
  }

  const chords = [
    [38, 45, 53, 60, 64],
    [34, 41, 53, 57, 64],
    [36, 43, 52, 55, 62],
    [33, 40, 48, 55, 60, 64],
  ];
  let phrase = 0,
    next = 0;
  const play = () => {
    if (audio.currentTime + 1 < next) return;
    const chord = chords[phrase++ % chords.length];
    next = Math.max(next, audio.currentTime + 0.04);
    chord.forEach((key, i) => note(key, next, 7.6, 0.155 / (1 + i * 0.45)));
    [2, 4, 3, 2, 4, 2].forEach((i, j) => note(chord[i] + 12, next + [0, 1, 2.5, 4, 5, 6][j] * 0.69, 2.1, 0.043, true));
    next += 0.69 * 8;
  };
  play();
  const timer = window.setInterval(play, 700);
  return {
    audio,
    close() {
      clearInterval(timer);
      output.gain.setTargetAtTime(0, audio.currentTime, 0.06);
      window.setTimeout(() => void audio.close(), 280);
    },
  };
}

export function AudioControl() {
  const current = useRef<ReturnType<typeof soundscape> | null>(null);
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    const pause = () => {
      const a = current.current?.audio;
      if (a) void (document.hidden ? a.suspend() : a.resume());
    };
    document.addEventListener('visibilitychange', pause);
    return () => {
      current.current?.close();
      document.removeEventListener('visibilitychange', pause);
    };
  }, []);
  const title = enabled ? 'Mute sound' : 'Play ambient sound';
  return (
    <button
      className="icon-only audio"
      type="button"
      aria-label={title}
      title={title}
      aria-pressed={enabled}
      onClick={() => {
        if (current.current) {
          current.current.close();
          current.current = null;
        } else {
          current.current = soundscape();
          void current.current.audio.resume();
        }
        setEnabled(Boolean(current.current));
      }}
    >
      {enabled ? <Volume2 className="text-cyan" /> : <VolumeX />}
    </button>
  );
}
