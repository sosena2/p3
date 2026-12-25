import { Navigate, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/shared/index.js';
import { BusinessDetail } from './pages/BusinessDetail.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { ListingsPage } from './pages/ListingsPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { Reports } from './pages/Reports.jsx';
import { SubmissionsPage } from './pages/SubmissionsPage.jsx';

export function App() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/listings" element={<ListingsPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/submissions" element={<SubmissionsPage />} />
          <Route path="/business/:id" element={<BusinessDetail />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer className="footer">
        Ethiopian Business Directory &middot; Map, Listings &amp; Report Dashboard
      </footer>
    </div>
  );
}

export default App;
