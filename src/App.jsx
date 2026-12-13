import { useEffect, useState } from 'react';
import Header from './components/Header.jsx';
import Home from './pages/Home.jsx';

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
        {page === 'home'
          ? <Home />
          : <section className="soon"><h1>{page}</h1><p>Coming in the next stages.</p></section>}
      </main>
    </>
  );
}