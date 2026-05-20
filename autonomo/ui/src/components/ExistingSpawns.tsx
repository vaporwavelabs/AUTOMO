import { useState, useEffect } from 'react';
import { Database, Target, BrainCircuit, Loader2, ArrowLeft } from 'lucide-react';
import Habitat from './Habitat';

export interface SpawnData {
  id: string;
  name: string;
  model: string;
  affinity: number;
  created_at: string;
  avatar: string;
  mission: string;
  goal: string;
  latest_thought: string;
  status: string;
  persona: string;
  past_tasks: string;
  plans: string;
}

export default function ExistingSpawns({ onBack }: { onBack: () => void }) {
  const [spawns, setSpawns] = useState<SpawnData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSpawn, setSelectedSpawn] = useState<SpawnData | null>(null);
  const [logFilter, setLogFilter] = useState('All Time');

  const fetchSpawns = () => {
    fetch('http://localhost:4001/api/spawns')
      .then(res => res.json())
      .then(data => {
        setSpawns(data.spawns || []);
        setLoading(false);
      })
      .catch(err => {
        console.error("Failed to fetch spawns", err);
        setLoading(false);
      });
  };

  const deleteSpawn = async (id: string) => {
    if (!confirm("Are you sure you want to delete this spawn? It will be archived in the Profile Index.")) return;
    try {
      await fetch(`http://localhost:4001/api/spawns/${id}`, { method: 'DELETE' });
      fetchSpawns();
      setSelectedSpawn(null);
    } catch (err) {
      console.error("Failed to delete spawn", err);
    }
  };

  useEffect(() => {
    fetchSpawns();
    const interval = setInterval(fetchSpawns, 3000); // Poll every 3 seconds for REAL TIME data
    return () => clearInterval(interval);
  }, []);

  // Update selected spawn data dynamically when it updates
  useEffect(() => {
    if (selectedSpawn) {
      const updated = spawns.find(s => s.id === selectedSpawn.id);
      if (updated) setSelectedSpawn(updated);
    }
  }, [spawns, selectedSpawn]);

  if (loading) {
    return (
      <div className="flex-col items-center justify-center h-full gap-4">
        <Loader2 size={48} className="text-accent" style={{ animation: 'spin 2s linear infinite' }} />
        <h2 className="text-muted">ACCESSING VAULT...</h2>
      </div>
    );
  }

  if (spawns.length === 0) {
    return (
      <div className="flex-col items-center justify-center h-full gap-4">
        <button className="btn" onClick={onBack}>&lt; HOME</button>
        <Database size={64} className="text-muted" />
        <h2 className="text-muted">NO SPAWNS DETECTED</h2>
        <p>Return to the Initialization interface to create a new entity.</p>
      </div>
    );
  }

  if (!selectedSpawn) {
    return (
      <div className="flex-col gap-6" style={{ padding: '20px', overflowY: 'auto', height: '100%' }}>
        <div className="flex justify-between items-center mb-4">
          <button className="btn" onClick={onBack}>&lt; HOME</button>
          <h2 style={{ margin: 0, color: 'var(--accent)', letterSpacing: '2px', textShadow: '0 0 5px var(--accent)' }}>ACTIVE SPAWNS</h2>
          <div style={{ width: '80px' }}></div> {/* Spacer */}
        </div>
        <div className="grid grid-cols-4 gap-6">
          {spawns.filter(s => s.status !== 'ARCHIVED').map(s => (
            <div 
              key={s.id} 
              className="glass-panel flex-col items-center justify-center cursor-pointer transition-transform hover:scale-105"
              onClick={() => setSelectedSpawn(s)}
              style={{ padding: '20px', borderColor: 'var(--accent)', position: 'relative' }}
            >
              <div style={{ position: 'absolute', top: '10px', right: '10px', width: '10px', height: '10px', background: 'var(--green-bright)', borderRadius: '50%', boxShadow: '0 0 5px var(--green-bright)' }}></div>
              <img src={s.avatar || '/assets/avatars/ghost_4.png'} alt={s.name} style={{ width: '100px', height: '100px', borderRadius: '12px', border: '2px solid var(--accent)' }} />
              
              <div style={{ width: '100%', marginTop: '15px' }}>
                <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '3px', overflow: 'hidden' }}>
                  <div className="progress-bar-anim" style={{ width: s.status === 'IDLE' ? '10%' : '75%', height: '100%', background: s.status === 'IDLE' ? 'var(--text-muted)' : 'var(--accent)', transition: 'width 2s ease' }}></div>
                </div>
              </div>
              
              <h3 style={{ marginTop: '10px', marginBottom: '2px', textAlign: 'center' }}>{s.name}</h3>
              <span style={{ fontSize: '0.75rem', color: 'var(--accent)', fontWeight: 'bold' }}>{s.status}</span>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textAlign: 'center', marginTop: '2px', maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {s.latest_thought ? s.latest_thought.substring(0, 30) + '...' : 'Processing...'}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-col gap-4" style={{ height: '100%', overflowY: 'auto', paddingRight: '10px', paddingBottom: '20px' }}>
      <div className="flex justify-between items-center mb-4 sticky top-0 bg-[var(--bg-color)] py-2 z-10" style={{ borderBottom: '1px solid var(--glass-border)' }}>
        <button className="btn flex items-center gap-2" onClick={() => setSelectedSpawn(null)}><ArrowLeft size={16} /> ACTIVE SPAWNS</button>
        <div className="flex-col items-end">
          <span className="text-primary" style={{ fontSize: '1.2rem', letterSpacing: '4px' }}>
            {selectedSpawn.name.toUpperCase()}
          </span>
          <span className={selectedSpawn.status === 'ARCHIVED' ? 'text-muted' : 'text-accent'} style={{ fontSize: '0.8rem', fontWeight: 'bold' }}>
            STATUS: {selectedSpawn.status}
          </span>
        </div>
      </div>

      <div className="grid gap-6" style={{ gridTemplateColumns: '1fr 2fr' }}>
        {/* Left Column: Metadata & Directive */}
        <div className="flex-col gap-6">
          
          <div className="glass-panel flex-col gap-4 items-center">
            {selectedSpawn.avatar && (
              <img src={selectedSpawn.avatar} alt="Avatar" style={{ width: '150px', height: '150px', borderRadius: '8px', border: '1px solid var(--accent)' }} />
            )}
            <div className="flex items-center gap-2 mt-2 w-full border-b pb-2" style={{ borderColor: 'var(--glass-border)' }}>
              <Database size={20} className="text-accent" />
              <h3 style={{ margin: 0, letterSpacing: '1px' }}>SPAWN PROFILE</h3>
            </div>
            <div className="flex-col gap-2" style={{ fontSize: '0.9rem', width: '100%' }}>
              <div className="flex justify-between"><span className="text-muted">MODEL:</span><span>{selectedSpawn.model}</span></div>
              <div className="flex justify-between"><span className="text-muted">SPAWN DATE:</span><span>{selectedSpawn.created_at.split('T')[0]}</span></div>
              <div className="flex justify-between"><span className="text-muted">TRAITS:</span><span>Adaptive, Synthetic</span></div>
              <div className="flex justify-between"><span className="text-muted">DESIRE ENGINE:</span><span className="text-[var(--purple-bright)]">Self-Evolution</span></div>
              <div className="flex justify-between"><span className="text-muted">DATAVERSE API:</span><span className="text-[var(--green-bright)]">Connected</span></div>
              <div className="flex justify-between"><span className="text-muted">ACHIEVEMENTS:</span><span>3 Unlocked</span></div>
              <div className="flex justify-between mt-2 pt-2 border-t" style={{ borderColor: 'var(--glass-border)' }}>
                <span className="text-muted">AFFINITY POINTS:</span>
                <span className="text-accent" style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>{selectedSpawn.affinity}</span>
              </div>
            </div>
          </div>

          <div className="glass-panel flex-col gap-4">
            <div className="flex items-center gap-2 border-b pb-2" style={{ borderColor: 'var(--glass-border)' }}>
              <Target size={20} className="text-accent" />
              <h3 style={{ margin: 0, letterSpacing: '1px' }}>PERSONA & GOALS</h3>
            </div>
            
            <div className="flex-col gap-1">
              <span className="text-muted" style={{ fontSize: '0.8rem' }}>SUMMARY:</span>
              <p style={{ margin: 0, fontSize: '0.85rem', fontStyle: 'italic', maxHeight: '120px', overflowY: 'auto', paddingRight: '5px' }}>
                {selectedSpawn.persona}
              </p>
            </div>
            
            <div className="flex-col gap-1 mt-2">
              <span className="text-muted" style={{ fontSize: '0.8rem' }}>CURRENT GOAL:</span>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-primary)' }}>{selectedSpawn.goal || selectedSpawn.mission}</p>
            </div>
            
            <div className="flex-col gap-1 mt-2">
              <span className="text-muted" style={{ fontSize: '0.8rem' }}>ACTIVE PLANS:</span>
              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{selectedSpawn.plans}</p>
            </div>

            {selectedSpawn.status !== 'ARCHIVED' && (
              <button 
                className="btn mt-4 w-full" 
                style={{ borderColor: 'rgba(255,50,50,0.5)', color: '#ff6b6b', backgroundColor: 'rgba(255,0,0,0.1)' }}
                onClick={() => deleteSpawn(selectedSpawn.id)}
              >
                DELETE SPAWN
              </button>
            )}
          </div>

        </div>

        {/* Right Column: Live Feed & Habitat */}
        <div className="flex-col gap-6 h-full">
          
          <div className="glass-panel flex-col gap-4" style={{ borderColor: 'var(--accent)', flex: 1, maxHeight: '350px' }}>
            <div className="flex items-center justify-between border-b pb-2" style={{ borderColor: 'var(--glass-border)' }}>
              <div className="flex items-center gap-2">
                <BrainCircuit size={20} className="text-accent" />
                <h3 style={{ margin: 0, color: 'var(--accent)', letterSpacing: '1px' }}>ACTIVITY LOGS</h3>
              </div>
              <div className="flex gap-2">
                {['Last Hour', '12h', 'Days', 'Weeks', 'All Time'].map(filter => (
                  <button 
                    key={filter}
                    onClick={() => setLogFilter(filter)}
                    style={{ 
                      background: logFilter === filter ? 'var(--accent)' : 'transparent',
                      color: logFilter === filter ? 'black' : 'var(--text-muted)',
                      border: '1px solid',
                      borderColor: logFilter === filter ? 'var(--accent)' : 'var(--glass-border)',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      fontSize: '0.7rem',
                      cursor: 'pointer'
                    }}
                  >
                    {filter}
                  </button>
                ))}
              </div>
            </div>
            
            <div className="flex-col gap-4" style={{ overflowY: 'auto', flex: 1, paddingRight: '10px' }}>
               <div className="flex-col gap-1">
                 <span style={{ fontSize: '0.75rem', color: 'var(--green-bright)' }}>[LIVE THOUGHT]</span>
                 <p style={{ fontStyle: 'italic', margin: 0, padding: '10px', backgroundColor: 'rgba(67, 223, 107, 0.1)', borderLeft: '2px solid var(--green-bright)', fontSize: '0.9rem' }}>
                   "{selectedSpawn.latest_thought}"
                 </p>
               </div>
               
               <div className="flex-col gap-1">
                 <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>[RECENT ACTIVITIES]</span>
                 <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                   {selectedSpawn.past_tasks ? selectedSpawn.past_tasks : "Awaiting directives..."}
                 </p>
                 <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '4px' }}>Showing logs for: {logFilter}</span>
               </div>
            </div>
          </div>

          {/* Habitat View */}
          <div className="glass-panel flex-col p-0 h-full w-full" style={{ flex: 1, minHeight: '350px', overflow: 'hidden' }}>
             <Habitat activeSpawn={selectedSpawn} />
          </div>

        </div>
      </div>
    </div>
  );
}
