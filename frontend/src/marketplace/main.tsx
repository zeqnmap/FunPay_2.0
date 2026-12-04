import { createRoot } from 'react-dom/client';
import { Marketplace } from './Marketplace';
import './styles/marketplace.css';

const container = document.getElementById('marketplace-root');
if (container) createRoot(container).render(<Marketplace />);
