import { useState, useEffect } from 'react';
import { sequencesApi } from '../api/client';

export default function SequenceList() {
  const [sequences, setSequences] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadSequences = async () => {
    try {
      const data = await sequencesApi.getAll();
      setSequences(data);
    } catch (err) {
      console.error('Failed to load sequences:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSequences();
  }, []);

  const handlePause = async (id: number) => {
    await sequencesApi.pause(id);
    loadSequences();
  };

  const handleResume = async (id: number) => {
    await sequencesApi.resume(id);
    loadSequences();
  };

  if (loading) return null;

  return (
    <div className="mx-auto max-w-5xl px-8 pb-12 font-sans">
      <h2 className="text-2xl font-bold tracking-tight text-slate-900 mb-6">Sequences (Pause/Resume Testing)</h2>
      <div className="grid gap-4">
        {sequences.length === 0 ? (
          <p className="text-slate-500">No sequences found.</p>
        ) : (
          sequences.map(seq => (
            <div key={seq.id} className="flex items-center justify-between p-4 bg-white rounded-lg shadow-sm border border-slate-200">
              <div>
                <h3 className="font-semibold text-lg">{seq.name}</h3>
                <p className="text-sm text-slate-500">Status: <span className="font-medium text-slate-700">{seq.status}</span></p>
              </div>
              <div className="flex gap-2">
                <button 
                  onClick={() => handlePause(seq.id)}
                  disabled={seq.status === 'paused'}
                  className="px-4 py-2 bg-amber-100 text-amber-700 rounded hover:bg-amber-200 disabled:opacity-50 disabled:cursor-not-allowed font-medium transition-colors"
                >
                  Pause
                </button>
                <button 
                  onClick={() => handleResume(seq.id)}
                  disabled={seq.status !== 'paused'}
                  className="px-4 py-2 bg-emerald-100 text-emerald-700 rounded hover:bg-emerald-200 disabled:opacity-50 disabled:cursor-not-allowed font-medium transition-colors"
                >
                  Resume
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
