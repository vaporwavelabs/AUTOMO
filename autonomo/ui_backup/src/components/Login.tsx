import React, { useState } from 'react';
import { Mail, Lock, Eye, EyeOff, Globe } from 'lucide-react';
import { supabase } from '../supabaseClient';

const GhostIcon = () => (
  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#00d2ff', filter: 'drop-shadow(0 0 8px rgba(0, 210, 255, 0.8))' }}>
    <path d="M9 10h.01" />
    <path d="M15 10h.01" />
    <path d="M12 2a8 8 0 0 0-8 8v12l3-3 2.5 2.5L12 19l2.5 2.5L17 19l3 3V10a8 8 0 0 0-8-8z" />
  </svg>
);

const GoogleIcon = () => (
  <svg width="20" height="20" viewBox="0 0 48 48">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
  </svg>
);

export default function Login({ onLogin }: { onLogin: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isSignUp) {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        alert('Check your email for the login link!');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        onLogin();
      }
    } catch (err: any) {
      // Local Standalone Bypass for 'Failed to fetch' error
      if (err.message && (err.message.includes('Failed to fetch') || err.message.includes('fetch failed'))) {
        console.warn("Supabase auth unreachable. Bypassing login for local offline mode.");
        onLogin();
        return;
      }
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#050505',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      color: '#fff',
      fontFamily: 'system-ui, -apple-system, sans-serif'
    }}>
      <div style={{ width: '100%', maxWidth: '400px', padding: '20px' }}>
        
        {/* Logo Section */}
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <div style={{ position: 'relative', display: 'inline-block', marginBottom: '10px' }}>
            <Globe size={100} color="#0055ff" style={{ opacity: 0.5, position: 'absolute', top: '-10px', left: '-26px', filter: 'drop-shadow(0 0 10px rgba(0,85,255,0.5))' }} />
            <GhostIcon />
          </div>
          <h1 style={{ margin: 0, fontSize: '38px', fontWeight: '900', letterSpacing: '2px', textShadow: '0 0 15px rgba(255,255,255,0.8)' }}>AUTOMO</h1>
          <p style={{ margin: 0, fontSize: '15px', fontWeight: '500', letterSpacing: '4px', color: '#88d2ff', textShadow: '0 0 8px rgba(136, 210, 255, 0.6)' }}>AGENTIC DYNAMICS</p>
        </div>

        {/* Welcome Text */}
        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <h2 style={{ margin: '0 0 8px 0', fontSize: '24px', fontWeight: '600' }}>Welcome back</h2>
          <p style={{ margin: 0, color: '#999', fontSize: '15px' }}>Log in to continue to your account</p>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', marginBottom: '24px', borderBottom: '1px solid #222' }}>
          <button 
            onClick={() => setIsSignUp(false)}
            style={{ 
              flex: 1, 
              background: 'transparent', 
              border: 'none', 
              borderBottom: !isSignUp ? '2px solid #3b82f6' : '2px solid transparent',
              color: !isSignUp ? '#3b82f6' : '#888',
              padding: '12px 0',
              fontSize: '15px',
              fontWeight: '500',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
          >
            Log In
          </button>
          <button 
            onClick={() => setIsSignUp(true)}
            style={{ 
              flex: 1, 
              background: 'transparent', 
              border: 'none', 
              borderBottom: isSignUp ? '2px solid #3b82f6' : '2px solid transparent',
              color: isSignUp ? '#888' : '#888',
              padding: '12px 0',
              fontSize: '15px',
              fontWeight: '500',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
          >
            Sign Up
          </button>
        </div>

        {/* Google Login */}
        <button style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '10px',
          background: '#0a0a0a',
          border: '1px solid #2a2a2a',
          color: '#fff',
          padding: '12px',
          borderRadius: '8px',
          fontSize: '14px',
          fontWeight: '500',
          cursor: 'pointer',
          marginBottom: '24px',
          transition: 'background 0.2s'
        }}
        onMouseOver={(e) => e.currentTarget.style.background = '#1a1a1a'}
        onMouseOut={(e) => e.currentTarget.style.background = '#0a0a0a'}
        >
          <GoogleIcon />
          Continue with Google
        </button>

        {/* Divider */}
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '24px' }}>
          <div style={{ flex: 1, height: '1px', background: '#2a2a2a' }}></div>
          <span style={{ padding: '0 15px', color: '#666', fontSize: '11px', fontWeight: '600' }}>OR</span>
          <div style={{ flex: 1, height: '1px', background: '#2a2a2a' }}></div>
        </div>

        {/* Error Message */}
        {error && (
          <div style={{ background: 'rgba(255,0,0,0.1)', color: '#ff4444', padding: '10px', borderRadius: '6px', marginBottom: '20px', fontSize: '13px', textAlign: 'center' }}>
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit}>
          {/* Email */}
          <div style={{ position: 'relative', marginBottom: '16px' }}>
            <Mail size={18} color="#666" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
            <input 
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={{
                width: '100%',
                background: '#0a0a0a',
                border: '1px solid #2a2a2a',
                color: '#fff',
                padding: '14px 14px 14px 44px',
                borderRadius: '8px',
                fontSize: '14px',
                outline: 'none',
                boxSizing: 'border-box'
              }}
              onFocus={(e) => e.target.style.borderColor = '#444'}
              onBlur={(e) => e.target.style.borderColor = '#2a2a2a'}
            />
          </div>

          {/* Password */}
          <div style={{ position: 'relative', marginBottom: '24px' }}>
            <Lock size={18} color="#666" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
            <input 
              type={showPassword ? 'text' : 'password'}
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={{
                width: '100%',
                background: '#0a0a0a',
                border: '1px solid #2a2a2a',
                color: '#fff',
                padding: '14px 44px 14px 44px',
                borderRadius: '8px',
                fontSize: '14px',
                outline: 'none',
                boxSizing: 'border-box'
              }}
              onFocus={(e) => e.target.style.borderColor = '#444'}
              onBlur={(e) => e.target.style.borderColor = '#2a2a2a'}
            />
            <div 
              onClick={() => setShowPassword(!showPassword)}
              style={{ position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', cursor: 'pointer', color: '#666', display: 'flex' }}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </div>
          </div>

          {/* Options */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input type="checkbox" style={{ accentColor: '#3b82f6', width: '16px', height: '16px', background: '#0a0a0a', border: '1px solid #333' }} />
              <span style={{ color: '#888', fontSize: '13px' }}>Remember me</span>
            </label>
            <a href="#" style={{ color: '#3b82f6', fontSize: '13px', textDecoration: 'none' }}>Forgot password?</a>
          </div>

          {/* Submit */}
          <button 
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              background: '#3b82f6',
              color: '#fff',
              border: 'none',
              padding: '14px',
              borderRadius: '8px',
              fontSize: '15px',
              fontWeight: '600',
              cursor: loading ? 'not-allowed' : 'pointer',
              marginBottom: '24px',
              transition: 'background 0.2s',
              opacity: loading ? 0.7 : 1
            }}
            onMouseOver={(e) => { if(!loading) e.currentTarget.style.background = '#2563eb' }}
            onMouseOut={(e) => { if(!loading) e.currentTarget.style.background = '#3b82f6' }}
          >
            {loading ? 'Processing...' : (isSignUp ? 'Sign Up' : 'Log In')}
          </button>
        </form>

        {/* Footer */}
        <div style={{ textAlign: 'center', fontSize: '13px', color: '#888' }}>
          {isSignUp ? "Already have an account? " : "Don't have an account? "}
          <span 
            onClick={() => setIsSignUp(!isSignUp)}
            style={{ color: '#3b82f6', cursor: 'pointer', fontWeight: '500' }}
          >
            {isSignUp ? 'Log In' : 'Sign up'}
          </span>
        </div>
      </div>
    </div>
  );
}
