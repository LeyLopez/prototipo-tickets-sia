import { createContext, useContext, useEffect, useReducer } from 'react';
import { initialState, reducer } from './domain/reducer.js';

const KEY = 'sia-tickets-demo-v1';
const StoreCtx = createContext(null);

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...JSON.parse(raw), toast: null };
  } catch { /* almacenamiento no disponible: se usan los datos semilla */ }
  return initialState();
}

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  useEffect(() => {
    try {
      const { toast, ...persist } = state;
      localStorage.setItem(KEY, JSON.stringify(persist));
    } catch { /* sin persistencia */ }
  }, [state]);
  useEffect(() => {
    if (!state.toast) return undefined;
    const t = setTimeout(() => dispatch({ type: 'TOAST', text: null }), 4500);
    return () => clearTimeout(t);
  }, [state.toast]);
  return <StoreCtx.Provider value={{ state, dispatch }}>{children}</StoreCtx.Provider>;
}

export const useStore = () => useContext(StoreCtx);
