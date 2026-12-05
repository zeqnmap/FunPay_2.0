import { createRoot } from 'react-dom/client';
import { AuthPage } from './AuthPage';
import './styles.css';

createRoot(document.getElementById('auth-root')!).render(<AuthPage />);
