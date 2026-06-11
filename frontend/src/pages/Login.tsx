import { authApi } from '../api/client';

interface LoginProps {
  onLogin: (token: string) => void;
}

export default function Login({ onLogin }: LoginProps) {
  const handleLogin = async () => {
    try {
      const data = await authApi.login('alice@test.com', 'password123');
      if (data.token) {
        onLogin(data.token);
      } else {
        alert('Login failed: ' + data.error);
      }
    } catch (err: any) {
      alert('Error connecting to backend: ' + (err.response?.data?.error || err.message));
    }
  };

  return (
    <div className="flex h-screen items-center justify-center bg-slate-50">
      <div className="text-center bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
        <h1 className="text-2xl font-bold mb-4 text-slate-900">Sequencer App</h1>
        <p className="mb-6 text-slate-600 max-w-sm">
          Please log in to view your mailbox quotas and manage your active email sequences.
        </p>
        <button 
          onClick={handleLogin}
          className="w-full px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors"
        >
          Login as alice@test.com
        </button>
      </div>
    </div>
  );
}
