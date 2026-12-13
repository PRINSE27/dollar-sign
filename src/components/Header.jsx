import Logo from './Logo.jsx';

const links = { home: 'Maison', sneakers: 'Sneakers', watches: 'Watches', sunglasses: 'Sunglasses' };

export default function Header({ page }) {
  return (
    <header>
      <a className="brand" href="#home"><Logo />Dollar $ign</a>
      <nav>
        {Object.entries(links).map(([id, name]) => (
          <a key={id} href={'#' + id} aria-current={page === id ? 'page' : undefined}>{name}</a>
        ))}
      </nav>
    </header>
  );
}