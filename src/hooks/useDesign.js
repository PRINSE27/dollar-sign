import { useState } from 'react';

// Holds one product design with undo, redo and reset.
export default function useDesign(start) {
  const [state, setState] = useState({ now: start, past: [], future: [] });

  return {
    design: state.now,
    // change(partial) merges a change into the design
    change: patch => setState(s => {
      const next = { ...s.now, ...(typeof patch === 'function' ? patch(s.now) : patch) };
      return { now: next, past: [...s.past.slice(-49), s.now], future: [] };
    }),
    undo: () => setState(s => s.past.length
      ? { now: s.past.at(-1), past: s.past.slice(0, -1), future: [s.now, ...s.future] } : s),
    redo: () => setState(s => s.future.length
      ? { now: s.future[0], past: [...s.past, s.now], future: s.future.slice(1) } : s),
    reset: () => setState(s => ({ now: start, past: [...s.past, s.now], future: [] })),
    load: design => setState(s => ({ now: design, past: [...s.past, s.now], future: [] })),
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
  };
}