import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { App } from './App';
import { requestPersistentStorage } from './storage';
import './styles.css';

registerSW({ immediate: true });
requestPersistentStorage();
// Leftover from an earlier export method that served the file from the service worker.
if ('caches' in window) void caches.delete('ics-export').catch(() => {});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
