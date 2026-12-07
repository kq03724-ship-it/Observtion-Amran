import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Tajawal: the free typeface closest to the lettering of «رفيق» on the official app icon; used for the whole app.
import '@fontsource/tajawal/400.css';
import '@fontsource/tajawal/500.css';
import '@fontsource/tajawal/700.css';
import '@fontsource/tajawal/800.css';
import { initMotion } from './lib/motion';
import App from './App.jsx';
import './styles/tokens.css';
import './styles/base.css';

initMotion();
createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);
