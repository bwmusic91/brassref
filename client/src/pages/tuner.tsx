import { useState, useEffect, useRef, useCallback } from "react";

// ─── Music Theory Helpers ────────────────────────────────────────────────────

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

function frequencyToNoteInfo(freq: number) {
  const midi = 12 * Math.log2(freq / 440) + 69;
  const rounded = Math.round(midi);
  const cents = (midi - rounded) * 100;
  const name = NOTE_NAMES[((rounded % 12) + 12) % 12];
  const octave = Math.floor(rounded / 12) - 1;
  return { name, octave, cents, freq };
}

// ACF2+ autocorrelation pitch detection
function detectPitch(buf: Float32Array, sampleRate: number): number {
  const SIZE = buf.length;
  let rms = 0;
  for (let i = 0; i < SIZE; i++) rms += buf[i] * buf[i];
  rms = Math.sqrt(rms / SIZE);
  if (rms < 0.01) return -1;

  let r1 = 0, r2 = SIZE - 1;
  for (let i = 0; i < SIZE / 2; i++) {
    if (Math.abs(buf[i]) < 0.2) { r1 = i; break; }
  }
  for (let i = 1; i < SIZE / 2; i++) {
    if (Math.abs(buf[SIZE - i]) < 0.2) { r2 = SIZE - i; break; }
  }

  const trimmed = buf.slice(r1, r2);
  const N = trimmed.length;
  const c = new Array(N).fill(0);
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N - i; j++) {
      c[i] += trimmed[j] * trimmed[j + i];
    }
  }

  let d = 0;
  while (c[d] > c[d + 1]) d++;
  let maxval = -1, maxpos = -1;
  for (let i = d; i < N; i++) {
    if (c[i] > maxval) { maxval = c[i]; maxpos = i; }
  }
  if (maxpos < 1) return -1;

  const T0 = maxpos;
  const x1 = c[T0 - 1], x2 = c[T0], x3 = c[T0 + 1] ?? 0;
  const a = (x1 + x3 - 2 * x2) / 2;
  const b = (x3 - x1) / 2;
  const T = a ? T0 - b / (2 * a) : T0;
  return sampleRate / T;
}

// ─── Pixel Art Style Primitives ──────────────────────────────────────────────

const PIXEL = 4; // base pixel size in px

const px = (style: React.CSSProperties): React.CSSProperties => ({
  imageRendering: "pixelated",
  fontFamily: "'Courier New', Courier, monospace",
  ...style,
});

// CRT scanline overlay as a data-URI background
const SCANLINES =
  `repeating-linear-gradient(
    0deg,
    transparent,
    transparent ${PIXEL * 2 - 1}px,
    rgba(0,0,0,0.15) ${PIXEL * 2}px
  )`;

// ─── Sub-components ──────────────────────────────────────────────────────────

/** Horizontal pixel meter: -50…+50 cents, 21 segments */
function CentsMeter({ cents }: { cents: number }) {
  const SEGS = 21;
  const center = Math.floor(SEGS / 2); // index 10

  return (
    <div style={px({ display: "flex", gap: 3, alignItems: "center" })}>
      {Array.from({ length: SEGS }, (_, i) => {
        const offset = i - center; // -10 … +10
        const filled =
          cents >= 0
            ? offset >= 0 && offset <= Math.round(cents / 5)
            : offset <= 0 && offset >= Math.round(cents / 5);
        const isCenter = i === center;

        let bg = "#1a2e1a";
        if (isCenter) bg = filled || Math.abs(cents) < 3 ? "#39ff14" : "#1a4a1a";
        else if (filled) {
          bg = offset > 0 ? "#ff4444" : "#44aaff";
        }

        return (
          <div
            key={i}
            style={{
              width: isCenter ? 6 : 10,
              height: isCenter ? 32 : 22,
              background: bg,
              boxShadow: (filled || (isCenter && Math.abs(cents) < 3))
                ? `0 0 6px ${bg}`
                : "none",
              transition: "background 0.05s, box-shadow 0.05s",
            }}
          />
        );
      })}
    </div>
  );
}

/** Blocky pixel note display */
function NoteDisplay({ note, octave, active }: { note: string; octave: number; active: boolean }) {
  const color = active ? "#39ff14" : "#1a4a1a";
  return (
    <div style={px({ textAlign: "center", lineHeight: 1 })}>
      <span
        style={{
          fontSize: 96,
          fontWeight: 900,
          color,
          textShadow: active ? `0 0 20px ${color}, 0 0 40px ${color}` : "none",
          letterSpacing: "-2px",
          display: "inline-block",
          transition: "color 0.1s, text-shadow 0.1s",
        }}
      >
        {active ? note : "--"}
      </span>
      <span
        style={{
          fontSize: 40,
          color: active ? "#22cc00" : "#1a4a1a",
          verticalAlign: "super",
          marginLeft: 4,
          transition: "color 0.1s",
        }}
      >
        {active ? octave : ""}
      </span>
    </div>
  );
}

/** Status badge */
function StatusBadge({ cents, active }: { cents: number; active: boolean }) {
  if (!active) return (
    <div style={px({ color: "#2a4a2a", fontSize: 14, letterSpacing: 3 })}>
      NO SIGNAL
    </div>
  );

  const abs = Math.abs(cents);
  let label: string;
  let color: string;

  if (abs < 5) { label = "IN TUNE"; color = "#39ff14"; }
  else if (cents < 0) { label = `${Math.round(abs)}¢ FLAT`; color = "#44aaff"; }
  else { label = `${Math.round(abs)}¢ SHARP`; color = "#ff4444"; }

  return (
    <div
      style={px({
        color,
        fontSize: 14,
        letterSpacing: 3,
        textShadow: `0 0 8px ${color}`,
        transition: "color 0.1s",
      })}
    >
      {label}
    </div>
  );
}

/** Frequency readout */
function FreqDisplay({ freq, active }: { freq: number; active: boolean }) {
  return (
    <div style={px({ color: active ? "#22aa00" : "#1a4a1a", fontSize: 13, letterSpacing: 2 })}>
      {active ? `${freq.toFixed(1)} Hz` : "--- Hz"}
    </div>
  );
}

/** Pixel-art style button */
function PixelButton({
  children,
  onClick,
  active,
}: {
  children: React.ReactNode;
  onClick: () => void;
  active: boolean;
}) {
  return (
    <button
      onClick={onClick}
      style={px({
        background: active ? "#1a3a1a" : "#0f2a0f",
        color: active ? "#ff4444" : "#39ff14",
        border: "none",
        padding: "12px 32px",
        fontSize: 14,
        letterSpacing: 3,
        cursor: "pointer",
        boxShadow: active
          ? "inset 3px 3px 0 #0a1a0a, inset -3px -3px 0 #2a5a2a, 0 0 10px #ff444444"
          : "3px 3px 0 #0a1a0a, -1px -1px 0 #2a5a2a, 0 0 10px #39ff1444",
        transition: "all 0.05s",
        userSelect: "none",
      })}
    >
      {children}
    </button>
  );
}

/** Instrument selector */
const INSTRUMENTS = ["CHROMATIC", "GUITAR", "BASS", "VIOLIN", "UKULELE", "TRUMPET"];

function InstrumentSelector({
  selected,
  onSelect,
}: {
  selected: string;
  onSelect: (s: string) => void;
}) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, justifyContent: "center" }}>
      {INSTRUMENTS.map((inst) => (
        <button
          key={inst}
          onClick={() => onSelect(inst)}
          style={px({
            background: selected === inst ? "#39ff14" : "#0f2a0f",
            color: selected === inst ? "#0a1a0a" : "#39ff14",
            border: "none",
            padding: "5px 10px",
            fontSize: 10,
            letterSpacing: 2,
            cursor: "pointer",
            boxShadow:
              selected === inst
                ? "0 0 8px #39ff14"
                : "inset 1px 1px 0 #0a1a0a, 1px 1px 0 #2a5a2a",
          })}
        >
          {inst}
        </button>
      ))}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Tuner() {
  const [listening, setListening] = useState(false);
  const [noteInfo, setNoteInfo] = useState<{ name: string; octave: number; cents: number; freq: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [instrument, setInstrument] = useState("CHROMATIC");

  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const bufferRef = useRef<Float32Array | null>(null);

  const tick = useCallback(() => {
    const analyser = analyserRef.current;
    const buffer = bufferRef.current;
    if (!analyser || !buffer) return;

    analyser.getFloatTimeDomainData(buffer);
    const ctx = audioCtxRef.current!;
    const freq = detectPitch(buffer, ctx.sampleRate);

    if (freq > 50 && freq < 5000) {
      setNoteInfo(frequencyToNoteInfo(freq));
    } else {
      setNoteInfo(null);
    }

    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const startListening = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      streamRef.current = stream;

      const ctx = new AudioContext();
      audioCtxRef.current = ctx;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      analyserRef.current = analyser;
      bufferRef.current = new Float32Array(analyser.fftSize);

      const source = ctx.createMediaStreamSource(stream);
      source.connect(analyser);

      setListening(true);
      setError(null);
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setError("MIC ACCESS DENIED");
    }
  }, [tick]);

  const stopListening = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    audioCtxRef.current?.close();
    audioCtxRef.current = null;
    analyserRef.current = null;
    bufferRef.current = null;
    setListening(false);
    setNoteInfo(null);
  }, []);

  const toggleListening = useCallback(() => {
    if (listening) stopListening();
    else startListening();
  }, [listening, startListening, stopListening]);

  useEffect(() => () => stopListening(), [stopListening]);

  const active = listening && noteInfo !== null;

  return (
    <div
      style={{
        minHeight: "calc(100vh - 56px - 49px)", // header + footer
        background: "#0a1a0a",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "32px 16px",
        gap: 0,
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* CRT scanlines overlay */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: SCANLINES,
          pointerEvents: "none",
          zIndex: 10,
        }}
      />

      {/* CRT glow vignette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse at center, transparent 60%, rgba(0,0,0,0.6) 100%)",
          pointerEvents: "none",
          zIndex: 11,
        }}
      />

      {/* Screen content */}
      <div style={{ position: "relative", zIndex: 12, display: "flex", flexDirection: "column", alignItems: "center", gap: 28 }}>

        {/* Title */}
        <div
          style={px({
            fontSize: 11,
            letterSpacing: 8,
            color: "#1a6a1a",
            textShadow: "0 0 6px #39ff1444",
          })}
        >
          ▓▓ PIXEL TUNER v1.0 ▓▓
        </div>

        {/* Instrument selector */}
        <InstrumentSelector selected={instrument} onSelect={setInstrument} />

        {/* Main display panel */}
        <div
          style={{
            background: "#060e06",
            border: "3px solid #1a4a1a",
            boxShadow: "0 0 0 1px #0f2a0f, 0 0 24px #39ff1422, inset 0 0 40px rgba(0,0,0,0.5)",
            padding: "32px 48px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 16,
            minWidth: 320,
          }}
        >
          {/* Note name */}
          <NoteDisplay note={active ? noteInfo!.name : "--"} octave={active ? noteInfo!.octave : 0} active={active} />

          {/* Frequency */}
          <FreqDisplay freq={active ? noteInfo!.freq : 0} active={active} />

          {/* Cents meter */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, marginTop: 8 }}>
            <CentsMeter cents={active ? noteInfo!.cents : 0} />
            <div style={px({ display: "flex", justifyContent: "space-between", width: "100%", color: "#1a5a1a", fontSize: 10, letterSpacing: 2 })}>
              <span>FLAT</span>
              <span>IN TUNE</span>
              <span>SHARP</span>
            </div>
          </div>

          {/* Status */}
          <StatusBadge cents={active ? noteInfo!.cents : 0} active={active} />
        </div>

        {/* Error */}
        {error && (
          <div style={px({ color: "#ff4444", fontSize: 11, letterSpacing: 3, textShadow: "0 0 8px #ff444488" })}>
            ⚠ {error}
          </div>
        )}

        {/* Toggle button */}
        <PixelButton onClick={toggleListening} active={listening}>
          {listening ? "■ STOP" : "▶ START TUNING"}
        </PixelButton>

        {/* Hint */}
        {!listening && !error && (
          <div style={px({ color: "#1a4a1a", fontSize: 10, letterSpacing: 2, textAlign: "center" })}>
            CLICK START AND PLAY A NOTE
          </div>
        )}

        {/* Animated dot when listening and no signal */}
        {listening && !active && (
          <div style={px({ color: "#2a7a2a", fontSize: 10, letterSpacing: 2 })}>
            LISTENING...
          </div>
        )}
      </div>
    </div>
  );
}
