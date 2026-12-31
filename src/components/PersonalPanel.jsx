import { useEffect, useRef } from 'react';
import { FONTS, INKS, MAX_NAME, NO_PERSONAL, PERSONAL_PRICE, isPersonal } from '../data/personal.js';
import '../three/personal.js';   // starts loading the fonts

// A pad to draw a signature with a mouse or a finger
function SignaturePad({ strokes, onChange }) {
  const canvas = useRef(null);
  const live = useRef(null);

  const paint = list => {
    const el = canvas.current;
    const ctx = el.getContext('2d');
    ctx.clearRect(0, 0, el.width, el.height);
    ctx.strokeStyle = '#f4efe4';
    ctx.fillStyle = '#f4efe4';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const stroke of list) {
      const points = stroke.map(([x, y]) => [x * el.width, y * el.height]);
      ctx.beginPath();
      if (points.length === 1) {
        ctx.arc(points[0][0], points[0][1], 1.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.moveTo(...points[0]);
        points.slice(1).forEach(point => ctx.lineTo(...point));
        ctx.stroke();
      }
    }
  };
  useEffect(() => paint(strokes), [strokes]);

  const spot = event => {
    const box = canvas.current.getBoundingClientRect();
    return [
      Math.round(Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)) * 1000) / 1000,
      Math.round(Math.min(1, Math.max(0, (event.clientY - box.top) / box.height)) * 1000) / 1000,
    ];
  };

  return (
    <div className="signpad">
      <canvas
        ref={canvas}
        width="600"
        height="200"
        aria-label="Draw your signature here"
        onPointerDown={event => {
          event.currentTarget.setPointerCapture(event.pointerId);
          live.current = [spot(event)];
          paint([...strokes, live.current]);
        }}
        onPointerMove={event => {
          if (!live.current) return;
          const next = spot(event);
          const last = live.current.at(-1);
          if (Math.hypot(next[0] - last[0], next[1] - last[1]) > 0.004) {
            live.current.push(next);
            paint([...strokes, live.current]);
          }
        }}
        onPointerUp={() => {
          if (live.current) onChange([...strokes, live.current]);
          live.current = null;
        }}
        onPointerCancel={() => { live.current = null; paint(strokes); }}
      />
      <div className="row">
        <button onClick={() => onChange(strokes.slice(0, -1))} disabled={!strokes.length}>Undo stroke</button>
        <button onClick={() => onChange([])} disabled={!strokes.length}>Clear</button>
      </div>
    </div>
  );
}

// value: the personalisation. onChange: gets the new one. places: [['back', 'Case back'], ...]
export default function PersonalPanel({ value, onChange, places }) {
  const p = { ...NO_PERSONAL, ...value };
  const set = patch => onChange({ ...p, ...patch });
  const on = key => p.places[key] !== false;
  const modes = [['off', 'None'], ['name', 'Name'], ['sign', 'Signature']];

  return (
    <>
      <h3>Personalise (optional)</h3>
      <div className="row">
        {modes.map(([mode, label]) => (
          <button key={mode} aria-pressed={p.mode === mode} onClick={() => set({ mode })}>{label}</button>
        ))}
      </div>

      {p.mode === 'name' && (
        <>
          <input
            className="text"
            type="text"
            aria-label="Your name"
            placeholder="Your name"
            maxLength={MAX_NAME}
            value={p.text}
            onChange={event => set({ text: event.target.value })}
          />
          <div className="row fonts">
            {Object.entries(FONTS).map(([name, font]) => (
              <button key={name} aria-pressed={p.font === name} style={{ fontFamily: font.family, fontStyle: font.style }}
                onClick={() => set({ font: name })}>{name}</button>
            ))}
          </div>
        </>
      )}

      {p.mode === 'sign' && <SignaturePad strokes={p.strokes} onChange={strokes => set({ strokes })} />}

      {p.mode !== 'off' && (
        <>
          <div className="row">
            {INKS.map(ink => (
              <button key={ink} className="swatch" style={{ background: ink }} aria-label={'Colour ' + ink}
                aria-pressed={p.ink === ink} onClick={() => set({ ink })} />
            ))}
          </div>
          <div className="row">
            {places.map(([key, label]) => (
              <button key={key} aria-pressed={on(key)} onClick={() => set({ places: { ...p.places, [key]: !on(key) } })}>{label}</button>
            ))}
          </div>
          <p className="credit">
            {isPersonal(p)
              ? `Personalised: +₹${PERSONAL_PRICE.toLocaleString('en-IN')}`
              : p.mode === 'name' ? 'Type a name to see it on the product.' : 'Draw your signature above.'}
          </p>
        </>
      )}
    </>
  );
}