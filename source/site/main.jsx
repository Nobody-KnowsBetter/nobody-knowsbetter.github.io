import { createRoot, hydrateRoot } from 'react-dom/client';
import { App } from './App.jsx';
import './style.css';

const root = document.getElementById('page');
if (root.firstElementChild) hydrateRoot(root, <App />); else createRoot(root).render(<App />);
