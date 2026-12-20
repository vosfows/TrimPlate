import { useState } from 'react';
import { Eye, EyeOff, Leaf, LogIn, Mail, ShieldCheck, Smartphone, UserPlus } from 'lucide-react';
import { DownloadAppButtons } from './DownloadAppButtons';

interface WelcomeScreenProps {
  onContinueLocal: () => void;
  onSignIn: (email: string, password: string) => Promise<void> | void;
  onSignUp: (email: string, password: string) => Promise<void> | void;
  authConfigured: boolean;
  authBusy: boolean;
  authError: string | null;
  authNotice: string | null;
}

export function WelcomeScreen({
  onContinueLocal,
  onSignIn,
  onSignUp,
  authConfigured,
  authBusy,
  authError,
  authNotice,
}: WelcomeScreenProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authConfigured || authBusy) return;
    if (mode === 'signin') await onSignIn(email.trim(), password);
    else await onSignUp(email.trim(), password);
  };

  return (
    <div className="welcome-shell">
      <div className="welcome-intro">
        <div className="welcome-hero">
          <div className="welcome-mark" aria-hidden="true">
            <Leaf size={28} />
          </div>
          <p className="welcome-eyebrow">Your daily food companion</p>
          <h1 className="screen-title" style={{ fontSize: '2rem', marginTop: 6 }}>TrimPlate</h1>
          <p className="screen-subtitle" style={{ maxWidth: 320, margin: '8px auto 0' }}>
            Plan meals, log food, and hit your calorie goal — built for real life.
          </p>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="welcome-feature">
            <Smartphone size={18} color="var(--primary)" />
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Works on this device</div>
              <div className="field-hint">No account needed. Your data stays on your device.</div>
            </div>
          </div>
          <div className="welcome-feature">
            <ShieldCheck size={18} color="var(--primary)" />
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Optional cloud sync</div>
              <div className="field-hint">Sign in to back up and sync across devices.</div>
            </div>
          </div>

          <button type="button" className="btn btn-primary btn-block" onClick={onContinueLocal}>
            Continue on this device
          </button>
        </div>

        <DownloadAppButtons />
      </div>

      <div className="welcome-divider"><span>or sign in for cloud sync</span></div>

      <form className="card auth-form" onSubmit={submit}>
        <div className="segmented" style={{ marginBottom: 4 }}>
          <button type="button" className={mode === 'signin' ? 'active' : ''} onClick={() => setMode('signin')}>
            Sign in
          </button>
          <button type="button" className={mode === 'signup' ? 'active' : ''} onClick={() => setMode('signup')}>
            Create account
          </button>
        </div>

        {!authConfigured && (
          <div className="card-subtle" style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            Cloud sync not configured. Add Supabase keys to enable sign-in.
          </div>
        )}
        {authError && <div className="error-box">{authError}</div>}
        {authNotice && <div className="badge badge-primary" style={{ borderRadius: 10, padding: '10px 12px', display: 'block' }}>{authNotice}</div>}

        <div className="field-group">
          <label className="field-label" htmlFor="auth-email">Email</label>
          <div className="search-box">
            <Mail size={18} />
            <input
              id="auth-email"
              className="input"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={!authConfigured || authBusy}
            />
          </div>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="auth-password">Password</label>
          <div className="password-box">
            <input
              id="auth-password"
              className="input"
              type={showPassword ? 'text' : 'password'}
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              placeholder="At least 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={!authConfigured || authBusy}
            />
            <button
              type="button"
              className="password-toggle-btn"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((v) => !v)}
              disabled={!authConfigured || authBusy}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          className="btn btn-secondary btn-block"
          disabled={!authConfigured || authBusy || !email.trim() || password.length < 6}
        >
          {mode === 'signin' ? <LogIn size={17} /> : <UserPlus size={17} />}
          {authBusy ? 'Please wait...' : mode === 'signin' ? 'Sign in' : 'Create account'}
        </button>

        <p className="field-hint" style={{ margin: 0, textAlign: 'center' }}>
          You can always use TrimPlate without an account.
        </p>
      </form>
    </div>
  );
}
