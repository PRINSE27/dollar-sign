import { useEffect, useState } from 'react';
import Header from './components/Header.jsx';
import Overlays from './components/Overlays.jsx';
import { ShopProvider } from './hooks/Shop.jsx';
import Home from './pages/Home.jsx';
import Sneakers from './pages/Sneakers.jsx';
import Sandals from './pages/Sandals.jsx';
import Watches from './pages/Watches.jsx';
import Sunglasses from './pages/Sunglasses.jsx';
import Accessories from './pages/Accessories.jsx';
import Saved from './pages/Saved.jsx';
import Contact from './pages/Contact.jsx';

const getPage = () => location.hash.slice(1) || 'home';

export default function App() {
  const [page, setPage] = useState(getPage);

  useEffect(() => {
    const update = () => setPage(getPage());
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);

  return (
    <ShopProvider>
      <Header page={page} />
      <main>
        {page === 'home' && <Home />}
        {page === 'sneakers' && <Sneakers />}
        {page === 'sandals' && <Sandals />}
        {page === 'watches' && <Watches />}
        {page === 'sunglasses' && <Sunglasses />}
        {['caps', 'belts', 'wallets'].includes(page) && <Accessories key={page} kind={page} />}
        {page === 'saved' && <Saved />}
        {page === 'contact' && <Contact />}
      </main>
      <Overlays />
    </ShopProvider>
  );
}