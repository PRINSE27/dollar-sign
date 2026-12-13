import { useState } from 'react';
import ShoeViewer from '../components/ShoeViewer.jsx';
import { PARTS, COLOURS, COLOURWAYS, HEIGHTS } from '../data/sneakers.js';

export default function Sneakers() {
  const [height, setHeight] = useState('High');
  const [colours, setColours] = useState(COLOURWAYS['Noir Or']);
  const [part, setPart] = useState(0);

  const paint = colour => setColours(colours.map((old, i) => (i === part ? colour : old)));

  return (
    <section className="studio">
      <div>
        <h2>Sovereign {height}</h2>
        <p className="kick">₹{HEIGHTS[height].price.toLocaleString('en-IN')}</p>
        <ShoeViewer config={{ height, colours }} />
      </div>

      <aside className="panel">
        <h3>Height</h3>
        {Object.keys(HEIGHTS).map(name => (
          <button key={name} aria-pressed={height === name} onClick={() => setHeight(name)}>{name} top</button>
        ))}

        <h3>Signature colourway</h3>
        {Object.entries(COLOURWAYS).map(([name, list]) => (
          <button key={name} aria-pressed={colours === list} onClick={() => setColours(list)}>{name}</button>
        ))}

        <h3>Part</h3>
        {PARTS.map((name, i) => (
          <button key={name} aria-pressed={part === i} onClick={() => setPart(i)}>{name}</button>
        ))}

        <h3>{PARTS[part]} colour</h3>
        {COLOURS.map(colour => (
          <button key={colour} className="swatch" style={{ background: colour }} aria-label={colour}
            aria-pressed={colours[part] === colour} onClick={() => paint(colour)} />
        ))}

        <p className="credit">
          3D shoe © 2021 Shopify, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, modified.
        </p>
      </aside>
    </section>
  );
}