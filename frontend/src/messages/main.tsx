import { createRoot } from 'react-dom/client';
import { Messages } from './Messages';
import './styles/messages.css';

createRoot(document.getElementById('messages-root')!).render(<Messages />);
