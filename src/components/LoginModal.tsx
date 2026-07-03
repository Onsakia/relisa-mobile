import { useState } from 'react';
import { X, LogIn, UserPlus, AlertCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { COLORS } from '@/lib/constants';

interface LoginModalProps {
  open: boolean;
  onClose: () => void;
}

export default function LoginModal({ open, onClose }: LoginModalProps) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(username, password);
      } else {
        await register(username, password, email || undefined);
      }
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center" style={{ backgroundColor: 'rgba(0,0,0,0.7)' }}>
      <div
        className="w-full max-w-sm mx-4 rounded-2xl p-6"
        style={{ backgroundColor: COLORS.bgEarth, border: `1px solid ${COLORS.borderSubtle}` }}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold" style={{ color: COLORS.textPrimary }}>
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </h2>
          <button onClick={onClose} className="p-1 rounded-lg" style={{ color: COLORS.textMuted }}>
            <X size={18} />
          </button>
        </div>

        {error && (
          <div className="rounded-lg p-3 mb-4 text-xs flex items-center gap-2" style={{ backgroundColor: 'rgba(221,68,68,0.1)', border: '1px solid rgba(221,68,68,0.2)', color: '#d44' }}>
            <AlertCircle size={14} />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="text-xs font-medium mb-1 block" style={{ color: COLORS.textSecondary }}>Username</label>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              required
              className="w-full h-10 px-3 rounded-lg text-sm outline-none"
              style={{ backgroundColor: COLORS.bgMoss, color: COLORS.textPrimary, border: `1px solid ${COLORS.borderSubtle}` }}
              placeholder="Enter username"
            />
          </div>

          {mode === 'register' && (
            <div>
              <label className="text-xs font-medium mb-1 block" style={{ color: COLORS.textSecondary }}>Email (optional)</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full h-10 px-3 rounded-lg text-sm outline-none"
                style={{ backgroundColor: COLORS.bgMoss, color: COLORS.textPrimary, border: `1px solid ${COLORS.borderSubtle}` }}
                placeholder="email@example.com"
              />
            </div>
          )}

          <div>
            <label className="text-xs font-medium mb-1 block" style={{ color: COLORS.textSecondary }}>Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              className="w-full h-10 px-3 rounded-lg text-sm outline-none"
              style={{ backgroundColor: COLORS.bgMoss, color: COLORS.textPrimary, border: `1px solid ${COLORS.borderSubtle}` }}
              placeholder="Enter password"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-10 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-colors mt-4"
            style={{ backgroundColor: COLORS.accentOlive, color: COLORS.bgVoid, opacity: loading ? 0.6 : 1 }}
          >
            {mode === 'login' ? <LogIn size={16} /> : <UserPlus size={16} />}
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div className="mt-4 text-center">
          <button
            onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}
            className="text-xs transition-colors"
            style={{ color: COLORS.accentOlive }}
          >
            {mode === 'login' ? "Don't have an account? Register" : 'Already have an account? Sign In'}
          </button>
        </div>

        <p className="text-[10px] mt-4 text-center" style={{ color: COLORS.textMuted }}>
          Default login: admin / admin123 (create a superuser in Django)
        </p>
      </div>
    </div>
  );
}
