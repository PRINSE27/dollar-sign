import Atelier from '../components/Atelier.jsx';
import Viewer from '../components/Viewer.jsx';
import ModelPicker from '../components/ModelPicker.jsx';
import { tagOf } from '../data/gender.js';
import PersonalPanel from '../components/PersonalPanel.jsx';
import useDesign from '../hooks/useDesign.js';
import { NO_PERSONAL } from '../data/personal.js';
import { createSunglasses, REAL_MODEL } from '../three/sunglasses.js';
import { MODELS, FRAMES, LENSES, STYLES } from '../data/sunglasses.js';

const START = { model: 'Aviator', frame: 'Yellow gold', lens: 'Smoke', style: 'Gradient', personal: NO_PERSONAL };
const pick = list => list[Math.floor(Math.random() * list.length)];

export default function Sunglasses() {
  const history = useDesign(START);
  const { design, change } = history;
  const { model, frame, lens, style, personal } = design;

  const surprise = () => change({
    model: pick(Object.keys(MODELS)),
    frame: pick(Object.keys(FRAMES)),
    lens: pick(Object.keys(LENSES)),
    style: pick(STYLES),
  });

  const choices = (names, current, key) => (
    <div className="row">
      {names.map(name => (
        <button key={name} aria-pressed={current === name} onClick={() => change({ [key]: name })}>{name}</button>
      ))}
    </div>
  );

  // the real model has no flat lens to etch a name on
  const places = [['arm', 'On the arms'], ...(model === REAL_MODEL ? [] : [['lens', 'Etched on lens']])];

  return (
    <Atelier
      kind="sunglasses"
      tag={tagOf('sunglasses', model)}
      name={model}
      price={MODELS[model]}
      design={design}
      tools={{ ...history, surprise }}
      viewer={ref => <Viewer ref={ref} create={createSunglasses} config={design} />}
      panel={
        <>
          <ModelPicker kind="sunglasses" models={Object.keys(MODELS)} current={model} onPick={value => change({ model: value })} />

          <h3>Frame</h3>
          {choices(Object.keys(FRAMES), frame, 'frame')}

          <h3>Lens colour</h3>
          <div className="row">
            {Object.entries(LENSES).map(([name, colour]) => (
              <button key={name} className="swatch" style={{ background: colour }} aria-label={name} title={name}
                aria-pressed={lens === name} onClick={() => change({ lens: name })} />
            ))}
          </div>

          <h3>Lens style</h3>
          {choices(STYLES, style, 'style')}

          <PersonalPanel value={personal} onChange={value => change({ personal: value })} places={places} />

          {model === REAL_MODEL && (
            <p className="credit">
              Riviera model by Eric Chadwick, Darmstadt Graphics Group (2024),{' '}
              <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, modified.
            </p>
          )}
        </>
      }
    />
  );
}