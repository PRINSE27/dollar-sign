import Atelier from '../components/Atelier.jsx';
import Viewer from '../components/Viewer.jsx';
import ModelPicker from '../components/ModelPicker.jsx';
import { tagOf } from '../data/gender.js';
import PersonalPanel from '../components/PersonalPanel.jsx';
import useDesign from '../hooks/useDesign.js';
import { NO_PERSONAL } from '../data/personal.js';
import { createWatch } from '../three/watch.js';
import { MODELS, CASES, DIALS, STRAPS } from '../data/watches.js';

const START = { model: 'Chronograph', caseName: 'Yellow gold', dial: DIALS[0], strap: 'Black leather', personal: NO_PERSONAL };
const pick = list => list[Math.floor(Math.random() * list.length)];

export default function Watches() {
  const history = useDesign(START);
  const { design, change } = history;
  const { model, caseName, dial, strap, personal } = design;

  const surprise = () => change({
    model: pick(Object.keys(MODELS)),
    caseName: pick(Object.keys(CASES)),
    dial: pick(DIALS),
    strap: pick(Object.keys(STRAPS)),
  });

  const choices = (names, current, key) => (
    <div className="row">
      {names.map(name => (
        <button key={name} aria-pressed={current === name} onClick={() => change({ [key]: name })}>{name}</button>
      ))}
    </div>
  );

  return (
    <Atelier
      kind="watches"
      tag={tagOf('watches', model)}
      name={model}
      price={MODELS[model]}
      design={design}
      tools={{ ...history, surprise }}
      viewer={ref => <Viewer ref={ref} create={createWatch} config={design} />}
      panel={
        <>
          <ModelPicker kind="watches" models={Object.keys(MODELS)} current={model} onPick={value => change({ model: value })} />

          <h3>Case</h3>
          {choices(Object.keys(CASES), caseName, 'caseName')}

          <h3>Dial</h3>
          <div className="row">
            {DIALS.map(colour => (
              <button key={colour} className="swatch" style={{ background: colour }} aria-label={colour}
                aria-pressed={dial === colour} onClick={() => change({ dial: colour })} />
            ))}
          </div>

          <h3>Strap</h3>
          {choices(Object.keys(STRAPS), strap, 'strap')}

          <PersonalPanel value={personal} onChange={value => change({ personal: value })} places={[['dial', 'On the dial'], ['back', 'Case back']]} />
        </>
      }
    />
  );
}