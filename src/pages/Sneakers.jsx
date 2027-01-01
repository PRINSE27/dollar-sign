import { useState } from 'react';
import Atelier from '../components/Atelier.jsx';
import ShoeViewer, { VIEW_NAMES } from '../components/ShoeViewer.jsx';
import ModelPicker from '../components/ModelPicker.jsx';
import { tagOf } from '../data/gender.js';
import PersonalPanel from '../components/PersonalPanel.jsx';
import useDesign from '../hooks/useDesign.js';
import { NO_PERSONAL } from '../data/personal.js';
import { PARTS, COLOURS, COLOURWAYS, HEIGHTS, FINISHES, START_FINISH, SIZES, MODELS } from '../data/sneakers.js';

const START = { model: 'Sovereign', height: 'High', colours: COLOURWAYS['Noir Or'], finishes: START_FINISH, size: null, personal: NO_PERSONAL };
const pick = list => list[Math.floor(Math.random() * list.length)];

export default function Sneakers() {
  const history = useDesign(START);
  const { design, change } = history;
  const { model, height, colours, finishes, size, personal } = design;
  const [part, setPart] = useState(0);
  const [view, setView] = useState({ name: 'Spin' });

  // change only the selected part in a list
  const edit = (list, value) => list.map((old, i) => (i === part ? value : old));

  const surprise = () => change({
    model: pick(Object.keys(MODELS)),
    height: pick(Object.keys(HEIGHTS)),
    colours: PARTS.map((name, i) => (i === 4 || i === 6 ? pick(['#d4af6a', '#f4efe4', '#b76e79', '#c9ccd3']) : pick(COLOURS))),
    finishes: PARTS.map(() => pick(Object.keys(FINISHES))),
  });

  const choices = (names, current, choose, label = name => name) => (
    <div className="row">
      {names.map(name => (
        <button key={name} aria-pressed={current === name} onClick={() => choose(name)}>{label(name)}</button>
      ))}
    </div>
  );

  return (
    <Atelier
      kind="sneakers"
      tag={tagOf('sneakers', model)}
      name={`${model} ${height}`}
      price={HEIGHTS[height].price + MODELS[model].extra}
      design={design}
      needs={size ? '' : 'Choose a size first'}
      tools={{ ...history, surprise, load: history.load }}
      viewer={ref => <ShoeViewer ref={ref} config={design} view={view} />}
      views={
        <div className="views">
          {VIEW_NAMES.map(name => (
            <button key={name} aria-pressed={view.name === name} onClick={() => setView({ name })}>{name}</button>
          ))}
        </div>
      }
      panel={
        <>
          <ModelPicker kind="sneakers" models={Object.keys(MODELS)} current={model} onPick={value => change({ model: value })} />

          <h3>Height</h3>
          {choices(Object.keys(HEIGHTS), height, value => change({ height: value }), name => name + ' top')}

          <h3>Signature colourway</h3>
          <div className="row">
            {Object.entries(COLOURWAYS).map(([name, list]) => (
              <button key={name} aria-pressed={colours === list} onClick={() => change({ colours: list })}>{name}</button>
            ))}
          </div>

          <h3>Customise a part</h3>
          {choices(PARTS, PARTS[part], name => setPart(PARTS.indexOf(name)))}

          <h3>{PARTS[part]} colour</h3>
          <div className="row">
            {COLOURS.map(colour => (
              <button key={colour} className="swatch" style={{ background: colour }} aria-label={colour}
                aria-pressed={colours[part] === colour} onClick={() => change({ colours: edit(colours, colour) })} />
            ))}
            <input type="color" aria-label="Any colour" value={colours[part]}
              onChange={event => change({ colours: edit(colours, event.target.value) })} />
          </div>

          <h3>{PARTS[part]} finish</h3>
          {choices(Object.keys(FINISHES), finishes[part], name => change({ finishes: edit(finishes, name) }))}

          <h3>Size (UK)</h3>
          {choices(SIZES, size, value => change({ size: value }))}

          <PersonalPanel value={personal} onChange={value => change({ personal: value })} places={[['midsole', 'Midsole']]} />

          <p className="credit">
            3D shoe © 2021 Shopify, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, modified.
          </p>
        </>
      }
    />
  );
}