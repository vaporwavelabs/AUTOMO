import { useState } from 'react';
import { Eye, Video, Power, AlertTriangle } from 'lucide-react';

export default function VisionPage({ onClose }: { onClose: () => void }) {
  const [isStreaming, setIsStreaming] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);

  const toggleStream = async () => {
    try {
      const endpoint = isStreaming ? '/api/vision/stop' : '/api/vision/start';
      const res = await fetch(`http://localhost:4001${endpoint}`, { method: 'POST' });
      const data = await res.json();
      
      if (data.status === 'SUCCESS') {
        setIsStreaming(!isStreaming);
        setLogs(prev => [`[${new Date().toLocaleTimeString()}] ${data.message}`, ...prev]);
      } else {
        setLogs(prev => [`[${new Date().toLocaleTimeString()}] ERROR: ${data.message}`, ...prev]);
      }
    } catch (err) {
      setLogs(prev => [`[${new Date().toLocaleTimeString()}] ERROR: Connection to Vision Engine failed.`, ...prev]);
    }
  };

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 300, backgroundColor: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
      <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', maxWidth: '1000px', backgroundColor: '#0a0a0e', border: '1px solid var(--purple-bright)', position: 'relative', padding: 0, overflow: 'hidden' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: '1rem', right: '1rem', color: 'white', background: 'transparent', border: 'none', fontSize: '1.5rem', cursor: 'pointer', zIndex: 10 }}>✖</button>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          <Eye size={28} color="var(--purple-bright)" />
          <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'white', margin: 0 }}>Vision Engine Control</h2>
        </div>

        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          {/* Left Column: Video Feed */}
          <div style={{ flex: 2, padding: '1.5rem', display: 'flex', flexDirection: 'column', borderRight: '1px solid rgba(255,255,255,0.1)' }}>
             <div style={{ flex: 1, backgroundColor: 'black', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '8px', overflow: 'hidden', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {isStreaming ? (
                   <img 
                      src="http://localhost:4001/api/vision/feed" 
                      style={{ width: '100%', height: '100%', objectFit: 'contain' }} 
                      alt="Vision Feed"
                   />
                ) : (
                   <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', color: 'var(--text-muted)' }}>
                      <Video size={48} opacity={0.5} />
                      <span style={{ textTransform: 'uppercase', letterSpacing: '0.1em' }}>Feed Offline</span>
                   </div>
                )}
                
                {/* Overlay UI elements */}
                <div style={{ position: 'absolute', top: '10px', left: '10px', display: 'flex', gap: '5px' }}>
                   <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: isStreaming ? 'red' : 'gray', animation: isStreaming ? 'pulse 1.5s infinite' : 'none' }}></div>
                   <span style={{ fontSize: '0.7rem', color: 'white', textTransform: 'uppercase', textShadow: '1px 1px 2px black' }}>{isStreaming ? 'REC' : 'STANDBY'}</span>
                </div>
             </div>
          </div>

          {/* Right Column: Controls & Logs */}
          <div style={{ flex: 1, padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', backgroundColor: '#050508' }}>
             
             <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <h3 style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Controls</h3>
                <button 
                  onClick={toggleStream} 
                  style={{ 
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', 
                    padding: '1rem', 
                    background: isStreaming ? 'rgba(255, 50, 50, 0.2)' : 'rgba(67, 223, 107, 0.2)', 
                    color: isStreaming ? '#ff6b6b' : 'var(--green-bright)', 
                    border: `1px solid ${isStreaming ? 'rgba(255, 50, 50, 0.5)' : 'var(--green-bright)'}`, 
                    borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.1em',
                    transition: 'all 0.3s'
                  }}>
                  <Power size={18} /> {isStreaming ? 'Deactivate Feed' : 'Initialize Feed'}
                </button>
             </div>

             <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', flex: 1 }}>
                <h3 style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>System Logs</h3>
                <div className="custom-scrollbar" style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '4px', padding: '0.75rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                   {logs.length === 0 ? (
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>No events logged.</span>
                   ) : (
                      logs.map((log, idx) => (
                         <div key={idx} style={{ fontSize: '0.7rem', color: log.includes('ERROR') ? '#ff6b6b' : 'var(--green-bright)', fontFamily: 'monospace', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '0.25rem' }}>
                            {log}
                         </div>
                      ))
                   )}
                </div>
             </div>

             <div style={{ backgroundColor: 'rgba(255, 200, 0, 0.1)', border: '1px solid rgba(255, 200, 0, 0.3)', padding: '0.75rem', borderRadius: '4px', display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                <AlertTriangle size={16} color="#ffcc00" style={{ flexShrink: 0, marginTop: '2px' }} />
                <span style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.7)', lineHeight: 1.4 }}>
                   Active visual streams may consume significant VRAM and CPU cycles. Ensure proper VRAM handoff protocols are observed when running large LLM models concurrently.
                </span>
             </div>

          </div>
        </div>
      </div>
    </div>
  );
}
