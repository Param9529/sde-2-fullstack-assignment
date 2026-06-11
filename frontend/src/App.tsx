import { useState } from 'react';
import MailboxQuota from './pages/MailboxQuota';
import Login from './pages/Login';
import SequenceList from './components/SequenceList';

function App() {
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));

  if (!token) {
    return <Login onLogin={setToken} />;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-white border-b border-slate-200 px-8 py-4 flex justify-between items-center mb-8">
        <h1 className="text-xl font-bold text-slate-900">Sequencer Dashboard</h1>
        <button 
          onClick={() => {
            localStorage.removeItem('token');
            setToken(null);
          }}
          className="text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors"
        >
          Sign Out
        </button>
      </nav>

      <MailboxQuota />
      <SequenceList />
    </div>
  );
}

export default App;
