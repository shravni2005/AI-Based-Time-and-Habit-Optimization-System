import { useState, FormEvent } from 'react';
import { motion } from 'motion/react';
import { Loader2 } from 'lucide-react';
import { showToast } from '../components/ToastPopup';

export default function LoginPage({ onLogin }: { onLogin: (token: string, username: string) => void }) {
  const [isRegistering, setIsRegistering] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password.trim()) {
      showToast('Please fill in all fields to continue.', 'warning');
      setIsLoading(false);
      return;
    }
    setIsLoading(true);

    const endpoint = isRegistering ? '/api/auth/register' : '/api/auth/login';

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Something went wrong');
      }

      if (isRegistering) {
        setIsRegistering(false);
        showToast('Registration successful! Please login.', 'success');
      } else {
        showToast('Login successful! Welcome back.', 'success');
        onLogin(data.token, data.username);
      }
    } catch (err: any) {
      setError(err.message);
      showToast(err.message || 'Invalid credentials. Please try again.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[80vh]">
      <div className="w-full max-w-md p-8 bg-lavender rounded-3xl shadow-xl text-center">
        <h2 className="text-4xl font-bold mb-12 text-gray-800">
          {isRegistering ? 'SIGN UP' : 'LOGIN'}
        </h2>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="bg-red-100 text-red-600 p-3 rounded-xl text-sm font-medium">
              {error}
            </div>
          )}
          
          <input 
            type="text" 
            placeholder="Username" 
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full px-6 py-4 rounded-xl bg-white/80 border-none focus:ring-2 focus:ring-lavender-dark outline-none text-lg"
            required
          />
          <input 
            type="password" 
            placeholder="Password" 
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-6 py-4 rounded-xl bg-white/80 border-none focus:ring-2 focus:ring-lavender-dark outline-none text-lg"
            required
          />
          
          <button 
            type="submit"
            disabled={isLoading}
            className="w-full bg-lavender-dark text-white py-3 rounded-xl font-bold text-xl hover:bg-opacity-90 transition-all shadow-md mt-4 flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isLoading && <Loader2 className="animate-spin" size={20} />}
            {isRegistering ? 'Register' : 'Login'}
          </button>
          
          {!isRegistering && (
            <p className="text-sm text-lavender-dark underline cursor-pointer font-medium"
              onClick={() => showToast('Password reset: contact support or re-register.', 'info')}>
              Forgot Password?
            </p>
          )}
          <p className="text-gray-600 mt-4">
            {isRegistering ? 'Already have an account?' : 'New User?'} 
            <span 
              onClick={() => setIsRegistering(!isRegistering)}
              className="underline cursor-pointer ml-1 font-medium text-lavender-dark"
            >
              {isRegistering ? 'Login' : 'Sign up'}
            </span>
          </p>
        </form>
      </div>
    </div>
  );
}
