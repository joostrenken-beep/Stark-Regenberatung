import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '@fontsource-variable/space-grotesk';
import './styles/global.css';
import { applyTokens } from './config/tokens';
import { LegalPage } from './pages/LegalPage';

applyTokens();
const root = document.getElementById('root')!;
const page = root.dataset.page === 'datenschutz' ? 'datenschutz' : 'impressum';
createRoot(root).render(
  <StrictMode>
    <LegalPage page={page} />
  </StrictMode>,
);
