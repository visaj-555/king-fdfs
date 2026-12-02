import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabaseConfigError } from '../lib/supabase';

export function Login() {
  const { session, isAdmin, loading, signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!loading && session && isAdmin) return <Navigate to="/" replace />;

  return (
    <div className="login-page">
      <form
        className="card login-card"
        onSubmit={(e) => {
          e.preventDefault();
          if (supabaseConfigError) {
            setError(supabaseConfigError);
            return;
          }
          setBusy(true);
          setError('');
          void signIn(email, password).then((res) => {
            setBusy(false);
            if (!res.ok) setError(res.error ?? 'Sign in failed');
          });
        }}
      >
        <h1 className="section-title" style={{ marginTop: 0 }}>
          KING FDFS Admin
        </h1>
        <p className="page-sub">INOX Himalaya Mall · Ahmedabad</p>
        {supabaseConfigError ? (
          <p role="alert" style={{ color: 'var(--danger)', margin: 0 }}>
            {supabaseConfigError}
          </p>
        ) : null}
        <div className="field">
          <label htmlFor="admin-email">Email</label>
          <input
            id="admin-email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="admin-password">Password</label>
          <input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {error ? (
          <p role="alert" style={{ color: 'var(--danger)', margin: 0 }}>
            {error}
          </p>
        ) : null}
        <button type="submit" className="btn btn-primary" disabled={busy || loading}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </div>
  );
}
