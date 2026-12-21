import { Navigate, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/shared/index.js';
import { HomePage } from './pages/HomePage.jsx';
import { ListingsPage } from './pages/ListingsPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';

export function App() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/listings" element={<ListingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer className="footer">
        Ethiopian Business Directory &middot; Map &amp; Listing UI
      </footer>
    </div>
  );
}

export default App;
