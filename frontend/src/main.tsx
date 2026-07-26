import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { SourceLiteProvider } from './context/SourceLiteContext';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <SourceLiteProvider>
      <App />
    </SourceLiteProvider>
  </React.StrictMode>
);