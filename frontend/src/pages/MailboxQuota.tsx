import { useState, useEffect } from 'react';
import { Mail, Clock, Calendar, AlertCircle, RefreshCw } from 'lucide-react';
import { mailboxesApi } from '../api/client';

interface Quota {
  used: number;
  limit: number;
}

interface MailboxSnapshot {
  mailboxId: number;
  email: string;
  daily: Quota;
  hourly: Quota;
}

interface Mailbox {
  id: number;
  email: string;
}

export default function MailboxQuota() {
  const [mailboxes, setMailboxes] = useState<MailboxSnapshot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  const loadData = async () => {
    try {
      // 1. Get all mailboxes
      const mbxs: Mailbox[] = await mailboxesApi.getAll();
      
      // 2. Fetch quota snapshot for each mailbox
      const snapshots = await Promise.all(
        mbxs.map((mb: Mailbox) => mailboxesApi.getQuota(mb.id))
      );
      
      setMailboxes(snapshots);
      setLastUpdated(new Date());
      setError('');
    } catch (err: any) {
      setError('Failed to load quota data. Ensure you are logged in (token in localStorage).');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Initial load
    loadData();

    // Auto-refresh every 5 seconds
    // Decision: 5 seconds is frequent enough to see real-time dispatch progress 
    // without aggressively hammering the backend. A websocket would be better for true real-time, 
    // but polling is completely fine for a simple quota dashboard.
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, []);

  if (loading && mailboxes.length === 0) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <div className="flex items-center gap-2 text-slate-500">
          <RefreshCw className="h-5 w-5 animate-spin" />
          <span>Loading mailboxes...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-8 font-sans">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex items-end justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">Mailbox Quotas</h1>
            <p className="mt-1 text-slate-500">Monitor your daily and hourly sending limits.</p>
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <RefreshCw className="h-4 w-4 animate-spin" />
            Live updating (Last: {lastUpdated.toLocaleTimeString()})
          </div>
        </header>

        {error && (
          <div className="mb-6 rounded-lg bg-red-50 p-4 text-red-600 border border-red-200 flex items-start gap-3">
            <AlertCircle className="h-5 w-5 mt-0.5" />
            <p>{error}</p>
          </div>
        )}

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {mailboxes.map((mb) => {
            const dailyPct = (mb.daily.used / mb.daily.limit) * 100;
            const hourlyPct = (mb.hourly.used / mb.hourly.limit) * 100;

            const isDailyNearLimit = dailyPct >= 80;
            const isHourlyNearLimit = hourlyPct >= 80;

            return (
              <div 
                key={mb.mailboxId}
                className="group relative flex flex-col justify-between overflow-hidden rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 transition-all hover:shadow-md"
              >
                <div>
                  <div className="flex items-center gap-3 mb-6">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600 ring-1 ring-inset ring-blue-500/20">
                      <Mail className="h-5 w-5" />
                    </div>
                    <h3 className="truncate text-lg font-semibold text-slate-900" title={mb.email}>
                      {mb.email}
                    </h3>
                  </div>

                  <div className="space-y-5">
                    {/* Daily Limit */}
                    <div>
                      <div className="mb-2 flex items-center justify-between text-sm">
                        <div className="flex items-center gap-1.5 text-slate-600 font-medium">
                          <Calendar className="h-4 w-4" />
                          Daily Limit
                        </div>
                        <span className={`font-semibold ${isDailyNearLimit ? 'text-rose-600' : 'text-slate-900'}`}>
                          {mb.daily.used} / {mb.daily.limit}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${isDailyNearLimit ? 'bg-rose-500' : 'bg-blue-500'}`}
                          style={{ width: `${Math.min(100, dailyPct)}%` }}
                        />
                      </div>
                      {isDailyNearLimit && (
                        <p className="mt-1.5 text-xs font-medium text-rose-500 flex items-center gap-1">
                          <AlertCircle className="h-3 w-3" /> Approaching daily limit
                        </p>
                      )}
                    </div>

                    {/* Hourly Limit */}
                    <div>
                      <div className="mb-2 flex items-center justify-between text-sm">
                        <div className="flex items-center gap-1.5 text-slate-600 font-medium">
                          <Clock className="h-4 w-4" />
                          Hourly Limit
                        </div>
                        <span className={`font-semibold ${isHourlyNearLimit ? 'text-amber-500' : 'text-slate-900'}`}>
                          {mb.hourly.used} / {mb.hourly.limit}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${isHourlyNearLimit ? 'bg-amber-400' : 'bg-emerald-500'}`}
                          style={{ width: `${Math.min(100, hourlyPct)}%` }}
                        />
                      </div>
                      {isHourlyNearLimit && (
                        <p className="mt-1.5 text-xs font-medium text-amber-600 flex items-center gap-1">
                          <AlertCircle className="h-3 w-3" /> Approaching hourly limit
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {mailboxes.length === 0 && !loading && !error && (
            <div className="col-span-full py-12 text-center text-slate-500">
              No mailboxes found. Create one to see it here!
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
