import { useEffect, useRef } from 'react';
import { useShop } from '../hooks/Shop.jsx';
import { PERSONAL_PRICE, isPersonal } from '../data/personal.js';

const rupees = n => '₹' + n.toLocaleString('en-IN');

// The studio layout used by every product page.
// viewer: a function that returns the 3D view and uses the ref it is given
// panel: the buttons for choosing things
export default function Atelier({ tag, name: baseName, price: basePrice, design, tools, kind, needs, viewer, views, panel }) {
  const shop = useShop();
  const personalised = isPersonal(design.personal);
  const price = basePrice + (personalised ? PERSONAL_PRICE : 0);
  const name = baseName + (personalised ? ' · Personalised' : '');
  const stage = useRef(null);
  const snap = width => stage.current?.snap(width);

  const add = () => {
    if (needs) { shop.say(needs); return; }
    shop.addToBag({ kind, name, price, design, image: snap(240) });
  };

  const mine = shop.saved.filter(item => item.kind === kind);

  // a design saved earlier may lack newer choices, so fill those from the current design
  const openDesign = saved => tools.load({ ...design, ...saved });

  // a design opened from the Saved page
  useEffect(() => {
    if (shop.chosen && shop.chosen.kind === kind) {
      openDesign(shop.chosen.design);
      shop.choose(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section className="atelier">
      <div className="stage">
        <div className="watermark" aria-hidden="true">$</div>
        {viewer(stage)}
        <div className="title">
          <h2>{name}</h2>
          <p className="kick">{tag ? tag + ' · ' : ''}{rupees(price)}</p>
        </div>
        {views}
      </div>

      <aside className="panel">
        <div className="scroll">
          {panel}

          <h3>Studio</h3>
          <div className="row">
            <button onClick={tools.surprise}>Surprise me</button>
            <button onClick={tools.reset}>Reset</button>
            <button onClick={() => shop.open({ type: 'photo', image: snap(1200) })}>Take photo</button>
          </div>

          {mine.length > 0 && (
            <>
              <h3>Your saved designs</h3>
              <div className="saved">
                {mine.map(item => (
                  <div key={item.id} className="thumb">
                    <button className="plain" aria-label={'Open ' + item.name} onClick={() => openDesign(item.design)}>
                      <img src={item.image} alt={item.name} />
                    </button>
                    <button className="plain x" aria-label="Delete" onClick={() => shop.deleteDesign(item.id)}>✕</button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="buy">
          <strong className="amount">{rupees(price)}</strong>
          <button className="icon" aria-label="Undo" title="Undo" disabled={!tools.canUndo} onClick={tools.undo}>↶</button>
          <button className="icon" aria-label="Redo" title="Redo" disabled={!tools.canRedo} onClick={tools.redo}>↷</button>
          <button onClick={() => shop.saveDesign({ kind, name, design, image: snap(240) })}>Save</button>
          <button className="solid" onClick={add}>Add to bag</button>
        </div>
      </aside>
    </section>
  );
}