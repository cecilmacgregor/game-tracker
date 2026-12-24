import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/app.css';
import './styles/stats.css';
import './styles/switch.css';
import { App } from './App';
import { applySwitchFallback } from './utils/switchFallback';

applySwitchFallback(
  document.documentElement,
  typeof HTMLInputElement !== 'undefined' ? HTMLInputElement.prototype : undefined,
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
