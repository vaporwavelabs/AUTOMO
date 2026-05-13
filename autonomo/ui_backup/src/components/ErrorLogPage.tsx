import { useState, useEffect } from 'react';
import { X, AlertCircle, CheckCircle, ShieldAlert } from 'lucide-react';

interface SystemError {
  id: number;
  timestamp: string;
  error_message: string;
  source: string;
  severity: string;
  status: string;
  llm_solution: string;
  parameters_set: string;
}

export default function ErrorLogPage({ onClose }: { onClose: () => void }) {
  const [errors, setErrors] = useState<SystemError[]>([]);

  useEffect(() => {
    const fetchErrors = async () => {
      try {
        const res = await fetch('http://localhost:4001/api/errors');
        if (res.ok) {
          const data = await res.json();
          setErrors(data.errors || []);
        }
      } catch (err) {
        console.error("Failed to fetch errors:", err);
      }
    };
    fetchErrors();
    const interval = setInterval(fetchErrors, 5000);
    return () => clearInterval(interval);
  }, []);

  const getSeverityIcon = (severity: string) => {
    if (severity === 'CRITICAL') return <ShieldAlert color="#ff4d4d" size={20} />;
    if (severity === 'WARNING') return <AlertCircle color="#ffcc00" size={20} />;
    return <AlertCircle color="#4dff4d" size={20} />; // HARMLESS
  };

  return (
    <div className="overlay-module glass-panel flex-col" style={{ position: 'absolute', top: '10px', left: '10px', right: '10px', bottom: '10px', zIndex: 100, background: 'rgba(10, 10, 15, 0.95)', border: '2px solid var(--glass-border)' }}>
      <div className="flex justify-between items-center mb-4" style={{ borderBottom: '1px solid var(--glass-border)', paddingBottom: '15px' }}>
        <h2 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '10px', color: '#ff4d4d' }}>
          <ShieldAlert size={28} /> Auto-Debugger Error Logs
        </h2>
        <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={24} /></button>
      </div>
      
      <div className="flex-col gap-4 overflow-y-auto custom-scrollbar" style={{ flex: 1, paddingRight: '10px' }}>
        {errors.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', marginTop: '40px' }}>No system errors detected. Systems Nominal.</div>
        ) : (
          errors.map((err) => (
            <div key={err.id} className="glass-panel flex-col gap-2" style={{ background: 'rgba(0,0,0,0.6)', borderLeft: `4px solid ${err.severity === 'CRITICAL' ? '#ff4d4d' : err.severity === 'WARNING' ? '#ffcc00' : '#4dff4d'}` }}>
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-2">
                  {getSeverityIcon(err.severity)}
                  <span style={{ fontWeight: 'bold', fontSize: '1.1rem', color: 'var(--text-primary)' }}>{err.severity}</span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>| {err.source} | {new Date(err.timestamp).toLocaleString()}</span>
                </div>
                <div className="flex items-center gap-1" style={{ fontSize: '0.8rem', color: err.status === 'RESOLVED' ? '#4dff4d' : '#ffcc00' }}>
                  {err.status === 'RESOLVED' ? <CheckCircle size={14} /> : <AlertCircle size={14} />} {err.status}
                </div>
              </div>
              
              <div style={{ padding: '10px', background: 'rgba(255,50,50,0.1)', borderRadius: '6px', fontFamily: '"Courier New", monospace', fontSize: '0.9rem', color: '#ff8080' }}>
                {err.error_message}
              </div>
              
              {err.llm_solution && (
                <div className="mt-2 flex-col gap-1">
                  <div style={{ fontSize: '0.8rem', color: 'var(--purple-bright)', fontWeight: 'bold' }}>AUTO-DEBUGGER SOLUTION:</div>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', padding: '10px', background: 'rgba(157, 91, 255, 0.1)', borderRadius: '6px' }}>
                    {err.llm_solution}
                  </div>
                </div>
              )}
              
              {err.parameters_set && err.parameters_set !== 'None' && (
                <div className="mt-1" style={{ fontSize: '0.8rem', color: 'var(--green-bright)' }}>
                  <strong>Parameters Applied:</strong> {err.parameters_set}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
