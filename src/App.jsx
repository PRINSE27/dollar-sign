import { useEffect, useState } from 'react';
import Header from './components/Header.jsx';
import Home from './pages/Home.jsx';
import Sneakers from './pages/Sneakers.jsx';
import Watches from './pages/Watches.jsx';

const getPage = () => location.hash.slice(1) || 'home';

export default function App() {
  const [page, setPage] = useState(getPage);

  useEffect(() => {
    const update = () => setPage(getPage());
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);

  return (
    <>
      <Header page={page} />
      <main>
        {page === 'home' && <Home />}
        {page === 'sneakers' && <Sneakers />}
        {page === 'watches' && <Watches />}
        {page === 'sunglasses' && (
          <section className="soon"><h1>{page}</h1><p>Coming in the next stage.</p></section>
        )}
      </main>
    </>
  );
}