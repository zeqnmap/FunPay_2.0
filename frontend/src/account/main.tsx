import { createRoot } from 'react-dom/client';
import { Account } from './Account';
import './styles/account.css';

createRoot(document.getElementById('account-root')!).render(<Account />);
