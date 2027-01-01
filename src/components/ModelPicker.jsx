import { GENDERS, tagOf, matches, useGender } from '../data/gender.js';

// the model buttons, with the Men / Women / Unisex tabs above them
export default function ModelPicker({ kind, models, current, onPick, title = 'Model' }) {
  const [gender, setGender] = useGender();
  const inTab = (name, g) => matches(tagOf(kind, name), g);
  const shown = models.filter(name => name === current || inTab(name, gender));

  const choose = value => {
    setGender(value);
    const list = models.filter(name => inTab(name, value));
    if (list.length && !list.includes(current)) onPick(list[0]);
  };

  return (
    <>
      <h3>{title}</h3>
      <div className="row gender" role="tablist" aria-label="Shop for">
        {GENDERS.map(value => (
          <button key={value} role="tab" aria-selected={gender === value} aria-pressed={gender === value} onClick={() => choose(value)}>
            {value} <span className="count">{models.filter(name => inTab(name, value)).length}</span>
          </button>
        ))}
      </div>
      <div className="row">
        {shown.map(name => (
          <button key={name} aria-pressed={current === name} onClick={() => onPick(name)}>
            {name}<span className="tag">{tagOf(kind, name)}</span>
          </button>
        ))}
      </div>
    </>
  );
}