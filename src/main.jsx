import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { AppProvider } from './app/app_provider.jsx';
import { router } from './app/routes.jsx';
import { ToastProvider } from './component/ui/index.js';
import './style/font.css';
import './style/tokens.css';
import './style/reset.css';

createRoot(document.getElementById('root')).render(<StrictMode><AppProvider><ToastProvider><RouterProvider router={router}/></ToastProvider></AppProvider></StrictMode>);

// Instalação como aplicativo (PWA). Só no build: em desenvolvimento o service worker atrapalharia o recarregamento.
if (import.meta.env.PROD && 'serviceWorker' in navigator)
    window.addEventListener('load', () => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined));
