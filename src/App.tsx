import { useState, useEffect } from 'react';
import { MillionaireView } from './components/Millionaire/MillionaireView';
import { Login } from './components/Auth/Login';
import './App.css';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Check if they already have a token on initial load
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      setIsAuthenticated(true);
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setIsAuthenticated(false);
  };

  if (!isAuthenticated) {
    return <Login onLoginSuccess={() => setIsAuthenticated(true)} />;
  }

  return (
    <div className="app-container">
      {/* Dev Tool: A quick logout button to test different accounts */}
      <button 
        onClick={handleLogout}
        style={{ position: 'absolute', top: '1rem', left: '1rem', zIndex: 100, background: 'transparent', color: '#9ca3af', border: '1px solid #2e303a', padding: '0.5rem 1rem', borderRadius: '4px', cursor: 'pointer' }}
      >
        Sign Out
      </button>

      <MillionaireView />
    </div>
  );
}

export default App;