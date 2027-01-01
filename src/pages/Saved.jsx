import { useShop } from '../hooks/Shop.jsx';

const NAMES = { sneakers: 'Sneakers', sandals: 'Slides and sandals', watches: 'Watches', sunglasses: 'Sunglasses', caps: 'Caps', belts: 'Belts', wallets: 'Wallets' };

export default function Saved() {
  const shop = useShop();

  const open = item => {
    shop.choose({ kind: item.kind, design: item.design });
    location.hash = item.kind;
  };

  return (
    <div className="page">
      <p className="kick">Your designs</p>
      <h1>Saved designs</h1>

      {shop.saved.length === 0 ? (
        <div className="empty">
          <p>Nothing saved yet. Press <strong>Save</strong> in any studio and your design will wait for you here.</p>
          <div className="maison-actions">
            <a className="solid" href="#sneakers">Sneakers</a>
            <a className="ghost" href="#watches">Watches</a>
            <a className="ghost" href="#sunglasses">Sunglasses</a>
          </div>
        </div>
      ) : (
        <div className="collection saved-grid">
          {shop.saved.map(item => (
            <div key={item.id} className="tile">
              <div className="tile-picture"><img src={item.image} alt={item.name} /></div>
              <div className="tile-text">
                <h2>{item.name}</h2>
                <p>{NAMES[item.kind]} · saved {new Date(item.id).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                <div className="maison-actions">
                  <button className="solid" onClick={() => open(item)}>Open in studio</button>
                  <button className="ghost" onClick={() => shop.deleteDesign(item.id)}>Delete</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}