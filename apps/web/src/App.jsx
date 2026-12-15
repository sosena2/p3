import { Route, Routes } from 'react-router-dom';

function PlaceholderPage({ title }) {
  return (
    <main className="main-content">
      <h1>{title}</h1>
    </main>
  );
}

export function App() {
  return (
    <div className="app-shell">
      <Routes>
        <Route path="/" element={<PlaceholderPage title="Ethiopian Business Directory" />} />
        <Route path="/register" element={<PlaceholderPage title="Register Business" />} />
        <Route path="/listings" element={<PlaceholderPage title="Listings" />} />
      </Routes>
    </div>
  );
}

export default App;
