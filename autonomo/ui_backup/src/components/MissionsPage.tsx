import { useState } from 'react';
import { Target, Plus, RefreshCw, Award } from 'lucide-react';

export default function MissionsPage({ onClose, spawns }: { onClose: () => void, spawns: any[] }) {
  const [missions, setMissions] = useState([
    { id: 1, title: 'Gather Data on Quantization', type: 'Gather Data', complexity: 'High', status: 'In Progress', spawnId: null, xpAward: 500, hasTrophy: true },
    { id: 2, title: 'Create Code for Local RAG', type: 'Create Code', complexity: 'Expert', status: 'Pending', spawnId: null, xpAward: 1200, hasTrophy: true },
    { id: 3, title: 'Monitor Subreddit /r/LocalLLaMA', type: 'Monitor', complexity: 'Low', status: 'Active', spawnId: null, xpAward: 100, hasTrophy: false },
    { id: 4, title: 'Deep Dive into Agent Frameworks', type: 'Deep Dive', complexity: 'Medium', status: 'Completed', spawnId: null, xpAward: 300, hasTrophy: false }
  ]);

  const [selectedMission, setSelectedMission] = useState<any>(null);

  const handleAddMission = () => {
    const newMission = {
      id: Date.now(),
      title: 'New Custom Mission',
      type: 'Custom',
      complexity: 'Medium',
      status: 'Pending',
      spawnId: null,
      xpAward: 500,
      hasTrophy: false,
      parameters: 'Enter mission directives here...'
    };
    setMissions([newMission, ...missions]);
    setSelectedMission(newMission);
  };

  const updateSelectedMission = (field: string, value: any) => {
    if (!selectedMission) return;
    setSelectedMission({ ...selectedMission, [field]: value });
  };

  const saveMission = async () => {
    if (!selectedMission) return;
    
    // Check if we are assigning this to an agent
    if (selectedMission.spawnId) {
       try {
           await fetch('http://localhost:4001/api/assign_mission', {
               method: 'POST',
               headers: { 'Content-Type': 'application/json' },
               body: JSON.stringify({
                   agent_id: selectedMission.spawnId,
                   mission_title: selectedMission.title,
                   mission_parameters: selectedMission.parameters || "No extra parameters"
               })
           });
       } catch (err) {
           console.error("Failed to assign mission", err);
       }
    }
    
    setMissions(missions.map(m => m.id === selectedMission.id ? selectedMission : m));
    setSelectedMission(null); // Optional: close detail view after saving
  };

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 300, backgroundColor: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
      <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', maxWidth: '1000px', backgroundColor: '#0a0a0e', border: '1px solid var(--purple-bright)', position: 'relative', padding: 0 }}>
        <button onClick={onClose} style={{ position: 'absolute', top: '1rem', right: '1rem', color: 'white', background: 'transparent', border: 'none', fontSize: '1.5rem', cursor: 'pointer', zIndex: 10 }}>✖</button>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          <Target size={28} color="var(--accent)" />
          <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'white', margin: 0 }}>Mission Control</h2>
        </div>

        {/* Layout */}
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
           {/* Left: Mission List */}
           <div className="custom-scrollbar" style={{ width: '300px', borderRight: '1px solid rgba(255,255,255,0.1)', padding: '1.5rem', paddingRight: '1rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <button onClick={handleAddMission} className="btn" style={{ backgroundColor: 'var(--surface-color)', border: '1px solid rgba(255,255,255,0.2)', color: 'white', width: '100%', padding: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginBottom: '0.5rem', cursor: 'pointer', transition: 'background 0.2s' }}>
                <Plus size={16} /> Add Mission
              </button>
              <button className="btn transition-transform hover:scale-105" style={{ backgroundColor: 'var(--surface-color)', border: '1px solid rgba(255,255,255,0.2)', color: 'var(--green-bright)', width: '100%', padding: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginBottom: '1rem', cursor: 'pointer' }}>
                <RefreshCw size={16} /> Generate Autonomous Mission
              </button>
              <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Active Missions</div>
              
              {missions.map(m => (
                 <div key={m.id} onClick={() => setSelectedMission(m)} style={{ padding: '0.75rem', borderRadius: '4px', cursor: 'pointer', border: selectedMission?.id === m.id ? '1px solid var(--green-bright)' : '1px solid rgba(255,255,255,0.1)', backgroundColor: selectedMission?.id === m.id ? 'rgba(0,0,0,0.6)' : 'rgba(0,0,0,0.4)', transition: 'all 0.2s' }}>
                    <div style={{ fontWeight: 'bold', fontSize: '0.85rem', color: 'var(--accent)' }}>{m.title}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginTop: '0.5rem', color: 'var(--text-muted)' }}>
                       <span>{m.type}</span>
                       <span>{m.status}</span>
                    </div>
                 </div>
              ))}
           </div>
           
           {/* Right: Mission Details */}
           <div className="custom-scrollbar" style={{ flex: 1, padding: '1.5rem', overflowY: 'auto' }}>
              {selectedMission ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                   <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                     <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Mission Title</label>
                     <input 
                        type="text" 
                        value={selectedMission.title} 
                        onChange={(e) => updateSelectedMission('title', e.target.value)}
                        style={{ backgroundColor: 'transparent', border: 'none', borderBottom: '1px solid rgba(255,255,255,0.2)', color: 'white', fontSize: '1.5rem', fontWeight: 'bold', outline: 'none', padding: '0.5rem 0' }}
                     />
                     <div style={{ display: 'flex', gap: '0.5rem', fontSize: '0.75rem', flexWrap: 'wrap', marginTop: '0.5rem' }}>
                        <span style={{ padding: '0.25rem 0.5rem', backgroundColor: 'var(--surface-color)', borderRadius: '4px', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--green-bright)' }}>{selectedMission.type}</span>
                        <span style={{ padding: '0.25rem 0.5rem', backgroundColor: 'var(--surface-color)', borderRadius: '4px', border: '1px solid rgba(255,255,255,0.1)', color: 'white' }}>Complexity: {selectedMission.complexity}</span>
                        <span style={{ padding: '0.25rem 0.5rem', backgroundColor: 'var(--surface-color)', borderRadius: '4px', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--accent)' }}>XP Award: {selectedMission.xpAward}</span>
                        {selectedMission.hasTrophy && <span style={{ padding: '0.25rem 0.5rem', backgroundColor: 'var(--surface-color)', borderRadius: '4px', border: '1px solid rgba(255,255,255,0.1)', color: '#eab308', display: 'flex', alignItems: 'center', gap: '0.25rem' }}><Award size={12}/> Trophy Available</span>}
                     </div>
                   </div>
                   
                   <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                     <div style={{ fontSize: '0.875rem', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '0.25rem' }}>Mission Parameters</div>
                     <textarea 
                        value={selectedMission.parameters || `Execute operation type: ${selectedMission.type}\nTarget priority: ${selectedMission.complexity}\nStatus check...`}
                        onChange={(e) => updateSelectedMission('parameters', e.target.value)}
                        style={{ backgroundColor: '#050505', color: 'white', padding: '0.75rem', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '4px', minHeight: '100px', fontSize: '0.875rem', fontFamily: 'monospace', outline: 'none', resize: 'vertical' }} 
                     />
                   </div>

                   <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                     <div style={{ fontSize: '0.875rem', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '0.25rem' }}>Assign to Spawn</div>
                     <select 
                        value={selectedMission.spawnId || ""}
                        onChange={(e) => updateSelectedMission('spawnId', e.target.value)}
                        style={{ backgroundColor: '#050505', color: 'white', padding: '0.5rem', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '4px', fontFamily: 'monospace', outline: 'none' }}
                     >
                       <option value="">-- Unassigned --</option>
                       {spawns.map(s => <option key={s.id} value={s.id}>{s.name || s.id}</option>)}
                     </select>
                   </div>

                   <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                     <button onClick={saveMission} className="btn transition-transform hover:scale-105" style={{ backgroundColor: 'var(--green-bright)', color: 'black', fontWeight: 'bold', padding: '0.5rem 1.5rem', border: 'none', cursor: 'pointer' }}>Save Changes</button>
                     <button onClick={() => setSelectedMission(null)} className="btn transition-transform hover:scale-105" style={{ backgroundColor: 'var(--surface-color)', color: 'white', border: '1px solid rgba(255,255,255,0.2)', padding: '0.5rem 1.5rem', cursor: 'pointer' }}>Cancel</button>
                   </div>
                </div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', flexDirection: 'column', gap: '1rem' }}>
                  <Target size={48} style={{ opacity: 0.2 }} />
                  <span>Select a mission to view parameters and details.</span>
                </div>
              )}
           </div>
        </div>
      </div>
    </div>
  );
}
