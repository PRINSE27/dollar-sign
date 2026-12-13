import { useState } from 'react';
import Viewer from '../components/Viewer.jsx';
import { createWatch } from '../three/watch.js';
import { MODELS, CASES, DIALS, STRAPS } from '../data/watches.js';

export default function Watches() {
  const [model, setModel] = useState('Chronograph');
  const [caseName, setCaseName] = useState('Yellow gold');
  const [dial, setDial] = useState(DIALS[0]);
  const [strap, setStrap] = useState('Black leather');

  const choices = (names, current, choose) => names.map(name => (
    <button key={name} aria-pressed={current === name} onClick={() => choose(name)}>{name}</button>
  ));

  return (
    <section className="studio">
      <div>
        <h2>{model}</h2>
        <p className="kick">₹{MODELS[model].toLocaleString('en-IN')}</p>
        <Viewer create={createWatch} config={{ model, caseName, dial, strap }} />
      </div>

      <aside className="panel">
        <h3>Model</h3>
        {choices(Object.keys(MODELS), model, setModel)}

        <h3>Case</h3>
        {choices(Object.keys(CASES), caseName, setCaseName)}

        <h3>Dial</h3>
        {DIALS.map(colour => (
          <button key={colour} className="swatch" style={{ background: colour }} aria-label={colour}
            aria-pressed={dial === colour} onClick={() => setDial(colour)} />
        ))}

        <h3>Strap</h3>
        {choices(Object.keys(STRAPS), strap, setStrap)}
      </aside>
    </section>
  );
}