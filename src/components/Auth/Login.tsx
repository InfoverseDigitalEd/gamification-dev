import React, { useState } from 'react';

interface LoginProps {
  onLoginSuccess: () => void;
}

export const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
      const response = await fetch(`${API_URL}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      // FIX: Look for the token inside data.data.token
      if (response.ok && data.data && data.data.token) {
        
        localStorage.setItem('token', data.data.token);
        
        if (data.data.user) {
          localStorage.setItem('user', JSON.stringify(data.data.user));
        }
        
        onLoginSuccess();
      } else {
        setError(data.message || 'Login failed');
      }
    } catch (err) {
      setError('Network error. Is the backend running?');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw', backgroundColor: '#16171d', alignItems: 'center', justifyContent: 'center' }}>
      <form onSubmit={handleLogin} style={{ background: '#1f2028', padding: '3rem', borderRadius: '8px', border: '1px solid #2e303a', display: 'flex', flexDirection: 'column', gap: '1.5rem', width: '400px' }}>
        <h2 style={{ color: '#f3f4f6', textAlign: 'center', margin: 0 }}>Infoverse Dev Login</h2>
        
        {error && <div style={{ color: '#ff4a4a', textAlign: 'center', fontWeight: 'bold' }}>{error}</div>}
        
        <input 
          type="email" 
          placeholder="Email address" 
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          style={{ padding: '1rem', borderRadius: '6px', border: '1px solid #2e303a', background: '#16171d', color: '#f3f4f6', fontSize: '1rem' }}
        />
        
        <input 
          type="password" 
          placeholder="Password" 
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          style={{ padding: '1rem', borderRadius: '6px', border: '1px solid #2e303a', background: '#16171d', color: '#f3f4f6', fontSize: '1rem' }}
        />
        
        <button 
          type="submit" 
          disabled={isLoading}
          style={{ background: '#aa3bff', color: '#fff', border: 'none', padding: '1rem', borderRadius: '6px', fontSize: '1.1rem', fontWeight: 'bold', cursor: isLoading ? 'not-allowed' : 'pointer' }}
        >
          {isLoading ? 'Authenticating...' : 'Enter Sandbox'}
        </button>
      </form>
    </div>
  );
};