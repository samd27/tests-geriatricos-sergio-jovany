import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// 1. Montaje en modo independiente (standalone)
const devRoot = document.getElementById('root');
if (devRoot) {
  const root = ReactDOM.createRoot(devRoot);
  const params = new URLSearchParams(window.location.search);
  const isDev = process.env.NODE_ENV !== 'production';
  const idPaciente = params.get('idPaciente') || (isDev ? 'P-001' : '');
  const idGeriatra = params.get('idGeriatra') || (isDev ? 'G-010' : '');
  const token = isDev ? (params.get('token') || '') : '';
  const modo = (params.get('modo') as 'form' | 'historial') || 'form';

  // Sanitizar URL para evitar fuga de credenciales en historial del navegador
  if (window.location.search && (params.has('token') || params.has('idPaciente') || params.has('idGeriatra'))) {
    const cleanUrl = window.location.pathname;
    window.history.replaceState({}, document.title, cleanUrl);
  }

  root.render(
    <React.StrictMode>
      <App idPaciente={idPaciente} idGeriatra={idGeriatra} token={token} modo={modo} />
    </React.StrictMode>
  );
}

// 2. Registro de Custom Element para integración con Shell Angular o contenedor
class MfBradenElement extends HTMLElement {
  private reactRoot: ReactDOM.Root | null = null;

  connectedCallback() {
    const mountPoint = document.createElement('div');
    this.appendChild(mountPoint);
    this.reactRoot = ReactDOM.createRoot(mountPoint);

    const isDev = process.env.NODE_ENV !== 'production';
    const idPaciente = this.getAttribute('idPaciente') || (isDev ? 'P-001' : '');
    const idGeriatra = this.getAttribute('idGeriatra') || (isDev ? 'G-010' : '');
    const token = this.getAttribute('token') || '';
    const modo = (this.getAttribute('modo') as 'form' | 'historial') || 'form';

    this.reactRoot.render(
      <React.StrictMode>
        <App idPaciente={idPaciente} idGeriatra={idGeriatra} token={token} modo={modo} />
      </React.StrictMode>
    );
  }

  disconnectedCallback() {
    if (this.reactRoot) {
      this.reactRoot.unmount();
      this.reactRoot = null;
    }
  }
}

if (!customElements.get('mf-braden')) {
  customElements.define('mf-braden', MfBradenElement);
}

export default App;

