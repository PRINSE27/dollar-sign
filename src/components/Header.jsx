import { useShop } from '../hooks/Shop.jsx';

const LINKS = [
  ['home', 'Maison'],
  ['sneakers', 'Sneakers'],
  ['sandals', 'Sandals'],
  ['watches', 'Watches'],
  ['sunglasses', 'Sunglasses'],
  ['caps', 'Accessories'],
];

export default function Header({ page }) {
  const shop = useShop();
  const current = id => ((id === 'caps' ? ['caps', 'belts', 'wallets'].includes(page) : page === id) ? 'page' : undefined);

  return (
    <div className="topbar">
      <a className="topbar-brand" href="#home" aria-label="Dollar $ign, home">
        <span className="topbar-mark">$</span>
        <span className="topbar-name">Dollar $ign</span>
      </a>

      <div className="topbar-links" role="navigation" aria-label="Collections">
        {LINKS.map(([id, label]) => (
          <a key={id} href={'#' + id} aria-current={current(id)}>{label}</a>
        ))}
      </div>

      <div className="topbar-tools">
        <a href="#saved" aria-current={current('saved')}>Saved {shop.saved.length}</a>
        <a href="#contact" aria-current={current('contact')}>Contact</a>
        <button className="bag" onClick={() => shop.open({ type: 'bag' })}>Bag {shop.bag.length}</button>
      </div>
    </div>
  );
}