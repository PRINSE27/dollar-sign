import { useSyncExternalStore } from 'react';

// who each model is made for, in every collection
export const GENDERS = ['All', 'Men', 'Women', 'Unisex'];

export const TAGS = {
  sneakers: { Sovereign: 'Unisex', Runner: 'Men', Court: 'Women' },
  sandals: { Slide: 'Men', Floater: 'Men', Sandal: 'Unisex', Clog: 'Unisex', Mule: 'Women', Strappy: 'Women' },
  watches: {
    Heritage: 'Men', Chronograph: 'Men', Marine: 'Men', 'Carré': 'Unisex', Skeleton: 'Men',
    Minimal: 'Unisex', Digital: 'Unisex', Smart: 'Unisex', Petite: 'Women', Luna: 'Women',
  },
  sunglasses: {
    Aviator: 'Unisex', Sovereign: 'Men', Halo: 'Women', 'Cat-eye': 'Women', Wayfarer: 'Unisex',
    Prism: 'Unisex', Panto: 'Unisex', Regent: 'Men', Shield: 'Men', Riviera: 'Unisex',
  },
};

export const tagOf = (kind, model) => TAGS[kind]?.[model] || 'Unisex';

// the Men tab also shows unisex models, and so does the Women tab
export const matches = (tag, gender) => gender === 'All' || tag === gender || (tag === 'Unisex' && gender !== 'Unisex') || (gender === 'Unisex' && tag === 'Unisex');

// the chosen tab is remembered, and shared by every page
const KEY = 'dollarsign-gender';
let current = 'All';
try { const saved = localStorage.getItem(KEY); if (GENDERS.includes(saved)) current = saved; } catch { /* no storage */ }
const listeners = new Set();

export function setGender(value) {
  current = value;
  try { localStorage.setItem(KEY, value); } catch { /* no storage */ }
  listeners.forEach(listener => listener());
}

export function useGender() {
  const value = useSyncExternalStore(
    listener => { listeners.add(listener); return () => listeners.delete(listener); },
    () => current,
  );
  return [value, setGender];
}