import { useState } from 'react';
import ShoeViewer, { VIEW_NAMES } from '../components/ShoeViewer.jsx';
import { PARTS, COLOURS, COLOURWAYS, HEIGHTS, FINISHES, START_FINISH, SIZES } from '../data/sneakers.js';

export default function Sneakers() {
  const [height, setHeight] = useState('High');
  const [colours, setColours] = useState(COLOURWAYS['Noir Or']);
  const [finishes, setFinishes] = useState(START_FINISH);
  const [part, setPart] = useState(0);
  const [size, setSize] = useState(null);
  const [view, setView] = useState({ name: 'Spin' });

  // change only the selected part in a list
  const change = (list, value) => list.map((old, i) => (i === part ? value : old));

  const choices = (names, current, choose, label = name => name) => (
    <div className="row">
      {names.map(name => (
        <button key={name} aria-pressed={current === name} onClick={() => choose(name)}>{label(name)}</button>
      ))}
    </div>
  );

  return (
    <section className="atelier">
      <div className="stage">
        <ShoeViewer config={{ height, colours, finishes }} view={view} />
        <div className="title">
          <h2>Sovereign {height}</h2>
          <p className="kick">₹{HEIGHTS[height].price.toLocaleString('en-IN')}</p>
        </div>
        <div className="views">
          {VIEW_NAMES.map(name => (
            <button key={name} aria-pressed={view.name === name} onClick={() => setView({ name })}>{name}</button>
          ))}
        </div>
      </div>

      <aside className="panel">
        <h3>Height</h3>
        {choices(Object.keys(HEIGHTS), height, setHeight, name => name + ' top')}

        <h3>Signature colourway</h3>
        <div className="row">
          {Object.entries(COLOURWAYS).map(([name, list]) => (
            <button key={name} aria-pressed={colours === list} onClick={() => setColours(list)}>{name}</button>
          ))}
        </div>

        <h3>Customise a part</h3>
        {choices(PARTS, PARTS[part], name => setPart(PARTS.indexOf(name)))}

        <h3>{PARTS[part]} colour</h3>
        <div className="row">
          {COLOURS.map(colour => (
            <button key={colour} className="swatch" style={{ background: colour }} aria-label={colour}
              aria-pressed={colours[part] === colour} onClick={() => setColours(change(colours, colour))} />
          ))}
          <input type="color" aria-label="Any colour" value={colours[part]}
            onChange={event => setColours(change(colours, event.target.value))} />
        </div>

        <h3>{PARTS[part]} finish</h3>
        {choices(Object.keys(FINISHES), finishes[part], name => setFinishes(change(finishes, name)))}

        <h3>Size (UK)</h3>
        {choices(SIZES, size, setSize)}

        <p className="credit">
          3D shoe © 2021 Shopify, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, modified.
        </p>
      </aside>
    </section>
  );
}