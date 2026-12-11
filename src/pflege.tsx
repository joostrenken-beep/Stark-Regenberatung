import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import './pflege/pflege.css';
import { Pflege } from './pflege/Pflege';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Pflege />
  </StrictMode>,
);
