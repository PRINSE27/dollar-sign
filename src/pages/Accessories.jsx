import { useState } from 'react';
import Atelier from '../components/Atelier.jsx';
import Viewer from '../components/Viewer.jsx';
import PersonalPanel from '../components/PersonalPanel.jsx';
import ModelPicker from '../components/ModelPicker.jsx';
import useDesign from '../hooks/useDesign.js';
import { NO_PERSONAL } from '../data/personal.js';
import { tagOf } from '../data/gender.js';
import { COLOURS } from '../data/sneakers.js';
import { KINDS, FINISHES, displayName } from '../data/accessories.js';
import { createCap, createBelt, createWallet } from '../three/accessoryModels.js';

const CREATE = { caps: createCap, belts: createBelt, wallets: createWallet };
const pick = list => list[Math.floor(Math.random() * list.length)];

// caps, belts and wallets all share this studio
export default function Accessories({ kind }) {
  const cfg = KINDS[kind];
  const names = Object.keys(cfg.models);
  const history = useDesign({
    model: names[0], colours: Object.values(cfg.colourways)[0], finishes: cfg.finish, size: null, personal: NO_PERSONAL,
  });
  const { design, change } = history;
  const { model, colours, finishes, size, personal } = design;
  const [part, setPart] = useState(0);
  const partName = cfg.parts[part];
  const paintedOnly = partName === 'logo' || partName === 'stitching';   // these have a colour but no finish

  const edit = (list, value) => list.map((old, i) => (i === part ? value : old));

  const surprise = () => change({
    model: pick(names),
    colours: cfg.parts.map((name, i) => (i >= 2 ? pick(['#d4af6a', '#f4efe4', '#b76e79', '#c9ccd3']) : pick(COLOURS))),
  });

  const choices = (list, current, choose) => (
    <div className="row">
      {list.map(name => (
        <button key={name} aria-pressed={current === name} onClick={() => choose(name)}>{name}</button>
      ))}
    </div>
  );

  return (
    <Atelier
      kind={kind}
      tag={tagOf(kind, model)}
      name={displayName(kind, model)}
      price={cfg.models[model]}
      design={design}
      needs={cfg.sizes.length && !size ? 'Choose a size first' : ''}
      tools={{ ...history, surprise }}
      viewer={ref => <Viewer ref={ref} create={CREATE[kind]} config={design} />}
      panel={
        <>
          <div className="row acc-tabs" role="navigation" aria-label="Accessories">
            {Object.entries(KINDS).map(([id, value]) => (
              <a key={id} href={'#' + id} aria-current={id === kind ? 'page' : undefined}>{value.title}</a>
            ))}
          </div>

          <ModelPicker kind={kind} title={cfg.heading} models={names} current={model} onPick={value => change({ model: value })} />

          <h3>Signature colourway</h3>
          <div className="row">
            {Object.entries(cfg.colourways).map(([name, list]) => (
              <button key={name} aria-pressed={colours === list} onClick={() => change({ colours: list })}>{name}</button>
            ))}
          </div>

          <h3>Customise a part</h3>
          {choices(cfg.parts, partName, name => setPart(cfg.parts.indexOf(name)))}

          <h3>{partName} colour</h3>
          <div className="row">
            {COLOURS.map(colour => (
              <button key={colour} className="swatch" style={{ background: colour }} aria-label={colour}
                aria-pressed={colours[part] === colour} onClick={() => change({ colours: edit(colours, colour) })} />
            ))}
            <input type="color" aria-label="Any colour" value={colours[part]}
              onChange={event => change({ colours: edit(colours, event.target.value) })} />
          </div>

          {!paintedOnly && (
            <>
              <h3>{partName} finish</h3>
              {choices(Object.keys(FINISHES), finishes[part], name => change({ finishes: edit(finishes, name) }))}
            </>
          )}

          {cfg.sizes.length > 0 && (
            <>
              <h3>{cfg.sizeLabel}</h3>
              {choices(cfg.sizes, size, value => change({ size: value }))}
            </>
          )}

          <PersonalPanel value={personal} onChange={value => change({ personal: value })} places={cfg.places} />
        </>
      }
    />
  );
}