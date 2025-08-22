import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import './styles/global.css';
import { TitleProvider } from './Components/TitleContext';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <TitleProvider>
        <App />
      </TitleProvider>
    </BrowserRouter>
  </React.StrictMode>
);
