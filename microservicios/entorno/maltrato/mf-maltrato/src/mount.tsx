if (typeof window !== 'undefined' && !(window as any).process) {
  (window as any).process = { env: { NODE_ENV: 'production' } };
}

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

interface MountProps {
  idGeriatra?: string;
  idPaciente?: string;
  token?: string;
  modo?: 'form' | 'historial';
}

const rootsMap = new WeakMap<HTMLElement, ReactDOM.Root>();

export const mount = (element: HTMLElement, props: MountProps = {}) => {
  const root = ReactDOM.createRoot(element);
  rootsMap.set(element, root);
  root.render(
    <React.StrictMode>
      <App {...props} />
    </React.StrictMode>
  );

  return () => {
    root.unmount();
    rootsMap.delete(element);
  };
};

export const unmount = (element: HTMLElement) => {
  const root = rootsMap.get(element);
  if (root) {
    root.unmount();
    rootsMap.delete(element);
  }
};

