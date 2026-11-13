import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import '@/shared/styles/index.css';
import { App } from './app/App.tsx';

const root = document.getElementById('root');
if (!root) throw new Error('No se encontró el elemento #root en index.html');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
