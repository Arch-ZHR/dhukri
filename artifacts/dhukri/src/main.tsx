import { createRoot } from 'react-dom/client';

import App from './App';
import { ErrorBoundary } from '@/components/error-boundary';

import './index.css';

const initialLanguage = (() => {
  try {
    return localStorage.getItem('dhukri-language') === 'en' ? 'en' : 'ar';
  } catch {
    return 'ar';
  }
})();
document.documentElement.lang = initialLanguage;
document.documentElement.dir = initialLanguage === 'ar' ? 'rtl' : 'ltr';
document.title = initialLanguage === 'ar'
  ? 'ذُخري | خيط يوصلك لحقّك'
  : "Dhukri | The thread back to what's yours";

createRoot(document.getElementById('root')!, {
  // Keeps caught errors off reportError(), which would raise the dev overlay.
  onCaughtError: (error, errorInfo) => {
    console.error(error, errorInfo.componentStack);
  },
}).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
);
