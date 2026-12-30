import { createContext, useContext, useEffect, useState } from 'react';

const Shop = createContext(null);
export const useShop = () => useContext(Shop);

const read = key => {
  try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; }
};

// The bag, the saved designs and the small message that pops up. Shared by every page.
export function ShopProvider({ children }) {
  const [bag, setBag] = useState(() => read('dollarsign-bag'));
  const [saved, setSaved] = useState(() => read('dollarsign-saved'));
  const [message, setMessage] = useState('');
  const [modal, setModal] = useState(null);   // the window shown on top of the page
  const [chosen, setChosen] = useState(null);  // a saved design waiting to be opened in its studio

  useEffect(() => {
    try { localStorage.setItem('dollarsign-bag', JSON.stringify(bag)); } catch { /* storage may be blocked */ }
  }, [bag]);
  useEffect(() => {
    try { localStorage.setItem('dollarsign-saved', JSON.stringify(saved)); } catch { /* storage may be blocked */ }
  }, [saved]);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(''), 2200);
    return () => clearTimeout(timer);
  }, [message]);

  const value = {
    bag,
    saved,
    modal,
    chosen,
    choose: setChosen,
    message,
    say: setMessage,
    open: setModal,
    close: () => setModal(null),
    addToBag: item => { setBag(list => [...list, { ...item, id: Date.now() + Math.random() }]); setMessage('Added to bag'); },
    removeFromBag: id => setBag(list => list.filter(item => item.id !== id)),
    emptyBag: () => setBag([]),
    saveDesign: item => { setSaved(list => [{ ...item, id: Date.now() }, ...list].slice(0, 12)); setMessage('Saved on this device'); },
    deleteDesign: id => setSaved(list => list.filter(item => item.id !== id)),
  };
  return <Shop.Provider value={value}>{children}</Shop.Provider>;
}