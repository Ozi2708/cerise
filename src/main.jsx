import React from 'react';
import { createRoot } from 'react-dom/client';
import './ds/tokens.css';
import './ds/bundle.css';
import './app.css';
import './lib/swUpdate.js';
import './lib/install.js';
import './ds/bundle.js';
import App from './App.jsx';

// Les composants du design system lisent React sur window au moment du rendu.
window.React = React;

createRoot(document.getElementById('root')).render(<App />);
