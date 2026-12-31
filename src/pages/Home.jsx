import { useEffect, useState } from 'react';
import Viewer from '../components/Viewer.jsx';
import { createWatch } from '../three/watch.js';
import { showcase } from '../three/showcase.js';
import { HEIGHTS } from '../data/sneakers.js';
import { MODELS as WATCHES } from '../data/watches.js';
import { MODELS as GLASSES } from '../data/sunglasses.js';
import { MODELS as SANDALS } from '../data/footwear.js';

// the watch that turns in the hero
const HERO = { model: 'Chronograph', caseName: 'Black onyx', dial: '#0f3d32', strap: 'Metal links' };

const lowest = prices => Math.min(...Object.values(prices));
const rupees = n => '₹' + n.toLocaleString('en-IN');

const COLLECTIONS = [
  { kind: 'sneakers', title: 'Sneakers', line: 'Low, mid and high tops, built your way.', from: Math.min(...Object.values(HEIGHTS).map(h => h.price)) },
    { kind: 'sandals', title: 'Slides and sandals', line: 'Slides, floaters, sandals and clogs.', from: lowest(SANDALS) },
  { kind: 'watches', title: 'Watches', line: 'Gold, platinum and onyx cases.', from: lowest(WATCHES) },
  { kind: 'sunglasses', title: 'Sunglasses', line: 'Frames and lenses, made to match.', from: lowest(GLASSES) },
];

export default function Home() {
  const [pictures, setPictures] = useState({});

  // draw the three pictures one after another, so the page stays smooth
  useEffect(() => {
    let alive = true;
    (async () => {
      for (const { kind } of COLLECTIONS) {
        try {
          const picture = await showcase(kind);
          if (!alive) return;
          setPictures(old => ({ ...old, [kind]: picture }));
        } catch { /* the tile keeps its plain background */ }
      }
    })();
    return () => { alive = false; };
  }, []);

  return (
    <div className="maison">
      <section className="maison-hero">
        <div className="maison-copy">
          <p className="kick">Dollar $ign · Maison</p>
          <h1>Wear your worth</h1>
          <p className="lead">Sneakers, watches and sunglasses. Choose every colour, every finish, and see it turn in front of you.</p>
          <div className="maison-actions">
            <a className="solid" href="#watches">Design your watch</a>
            <a className="ghost" href="#sneakers">See the sneakers</a>
          </div>
        </div>
        <div className="maison-3d">
          <Viewer create={createWatch} config={HERO} />
        </div>
      </section>

      <section className="collection">
        {COLLECTIONS.map(({ kind, title, line, from }) => (
          <a key={kind} className="tile" href={'#' + kind}>
            <div className="tile-picture">
              {pictures[kind] ? <img src={pictures[kind]} alt={title} /> : <span className="tile-wait">Preparing…</span>}
            </div>
            <div className="tile-text">
              <h2>{title}</h2>
              <p>{line}</p>
              <p className="kick">From {rupees(from)}</p>
            </div>
          </a>
        ))}
      </section>

      <footer className="maison-foot">
        <p>© Dollar $ign. A demo brand: nothing here is for sale.</p>
        <p>
          3D shoe © 2021 Shopify, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, modified.
        </p>
      </footer>
    </div>
  );
}