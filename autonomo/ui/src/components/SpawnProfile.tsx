import { Target, Award, Code, Box, Edit2, Terminal, Trash2, Save, Settings } from 'lucide-react';
import { useState, useEffect } from 'react';

export default function SpawnProfile({ spawn, onClose }: { spawn: any, onClose: () => void }) {
  const [isEditingPersona, setIsEditingPersona] = useState(false);
  const [personaText, setPersonaText] = useState(spawn?.persona || 'Seeks to optimize data paths and acquire new knowledge paradigms.');
  
  const [settingsModel, setSettingsModel] = useState(spawn?.model || '');
  const [settingsTemp, setSettingsTemp] = useState(spawn?.temperature || 0.7);
  const [settingsCtx, setSettingsCtx] = useState(spawn?.context_length || 8192);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetch('http://localhost:4001/api/models')
      .then(r => r.json())
      .then(d => setAvailableModels(d.models || []))
      .catch(console.error);
  }, []);

  const handleSaveSettings = async () => {
    setIsSaving(true);
    try {
      await fetch(`http://localhost:4001/api/spawns/${spawn.id}/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: settingsModel,
          temperature: parseFloat(settingsTemp.toString()),
          context_length: parseInt(settingsCtx.toString()),
          persona: personaText
        })
      });
      setIsEditingPersona(false);
      // Ideally we'd trigger a refresh here, but it will update on next open
    } catch (e) {
      console.error("Failed to save settings", e);
    }
    setIsSaving(false);
  };

  const handleUploadDataverse = async (title: string, content: string) => {
    try {
      const res = await fetch(`http://localhost:4001/api/dataverse/upload`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title,
          content: content,
          agent_id: spawn.id
        })
      });
      const data = await res.json();
      if (data.status === 'SUCCESS') alert('Successfully uploaded log to Dataverse!');
      else alert('Failed: ' + data.message);
    } catch (e) {
      alert('Upload failed: ' + e);
    }
  };

  if (!spawn) return null;

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 300, backgroundColor: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
      <div className="glass-panel" style={{ display: 'flex', width: '100%', height: '100%', maxWidth: '900px', backgroundColor: '#0a0a0e', border: '1px solid var(--purple-bright)', position: 'relative', padding: 0, overflow: 'hidden' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: '1rem', right: '1rem', color: 'white', background: 'transparent', border: 'none', fontSize: '1.5rem', zIndex: 10, cursor: 'pointer' }}>✖</button>
        
        {/* Left Col: Identity */}
        <div style={{ width: '300px', backgroundColor: '#050508', borderRight: '1px solid rgba(255,255,255,0.1)', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '1.5rem', position: 'relative' }}>
           <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100px', background: 'linear-gradient(to bottom, rgba(157, 91, 255, 0.2), transparent)' }}></div>
           <img src={spawn.avatar || '/assets/avatars/ghost_4.png'} width={120} height={120} style={{ position: 'relative', zIndex: 10, marginBottom: '1rem', backgroundColor: 'rgba(0,0,0,0.5)', padding: '0.5rem', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', objectFit: 'contain' }} />
           <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', color: 'white', margin: 0, textAlign: 'center' }}>{spawn.name || 'Agent Zero'}</h2>
           <div style={{ color: 'var(--accent)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '1.5rem', fontFamily: 'monospace' }}>{spawn.model || 'Unknown Model'}</div>
           
           <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.5rem' }}>
             <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--text-muted)' }}><span>Level {spawn.level || Math.floor(Math.random() * 10) + 1}</span><span>{spawn.xp || 420} / 1000 XP</span></div>
             <div style={{ width: '100%', height: '8px', backgroundColor: 'black', borderRadius: '9999px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)' }}>
               <div style={{ height: '100%', backgroundColor: 'var(--green-bright)', width: `${((spawn.xp || 420)/1000)*100}%` }}></div>
             </div>
           </div>

           <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
             <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '0.25rem' }}>
               <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)' }}>Persona Core</div>
               {!isEditingPersona && <Edit2 size={12} color="var(--text-muted)" style={{ cursor: 'pointer' }} onClick={() => setIsEditingPersona(true)} />}
             </div>
             {isEditingPersona ? (
               <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                 <textarea value={personaText} onChange={e => setPersonaText(e.target.value)} style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.9)', lineHeight: 1.5, margin: 0, backgroundColor: 'rgba(0,0,0,0.6)', padding: '0.75rem', borderRadius: '4px', border: '1px solid var(--purple-bright)', width: '100%', boxSizing: 'border-box', minHeight: '80px', fontFamily: 'inherit', resize: 'vertical' }} />
                 <button onClick={() => setIsEditingPersona(false)} style={{ alignSelf: 'flex-end', background: 'var(--green-bright)', color: 'black', border: 'none', padding: '4px 10px', fontSize: '0.7rem', fontWeight: 'bold', borderRadius: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}><Save size={12} /> Save</button>
               </div>
             ) : (
               <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.8)', lineHeight: 1.5, margin: 0, fontStyle: 'italic', backgroundColor: 'rgba(0,0,0,0.4)', padding: '0.75rem', borderRadius: '4px', border: '1px solid rgba(255,255,255,0.05)' }}>
                  "{personaText}"
               </p>
             )}
           </div>
        </div>

        {/* Right Col: Details */}
        <div className="custom-scrollbar" style={{ flex: 1, padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', overflowY: 'auto' }}>
           
           <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
             <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-primary)', fontSize: '0.875rem', textTransform: 'uppercase', letterSpacing: '0.1em', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '0.5rem', margin: 0 }}>
                <Target size={16} color="var(--green-bright)"/> Assigned Missions
             </h3>
             <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem', overflowX: 'auto', paddingBottom: '0.5rem' }} className="custom-scrollbar">
               {(() => {
                 let plans = [];
                 try { plans = JSON.parse(spawn.plans || '[]'); } catch(e) {}
                 
                 let reports = [];
                 try { reports = JSON.parse(spawn.reports || '[]'); } catch(e) {}

                 const combined = [
                    ...plans.map((p: string) => ({ name: p, status: 'Active', isPlan: true })),
                    ...reports.map((r: any) => ({ name: r.mission, status: r.status, outcome: r.outcome, timestamp: r.timestamp, isPlan: false }))
                 ].reverse(); // Show newest first

                 if (combined.length === 0) {
                    return <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>No active missions or reports.</div>;
                 }

                 return combined.map((item: any, idx: number) => (
                   <div key={idx} style={{ backgroundColor: '#121218', border: '1px solid var(--glass-border)', padding: '0.75rem', borderRadius: '4px', minWidth: '220px', maxWidth: '300px', display: 'flex', flexDirection: 'column', gap: '0.5rem', transition: 'border-color 0.2s' }}>
                     <div style={{ fontSize: '0.75rem', fontWeight: 'bold', color: item.isPlan ? 'var(--accent)' : 'white' }}>{item.name}</div>
                     <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '0.25rem' }}>
                       <span style={{ color: item.isPlan ? 'var(--green-bright)' : 'var(--text-muted)' }}>{item.status}</span>
                       {!item.isPlan && <span>{new Date(item.timestamp).toLocaleTimeString()}</span>}
                     </div>
                     {!item.isPlan && item.outcome && (
                       <>
                         <div style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.8)', maxHeight: '100px', overflowY: 'auto', whiteSpace: 'pre-wrap', lineHeight: 1.4 }} className="custom-scrollbar">
                           {item.outcome}
                         </div>
                         <button onClick={() => handleUploadDataverse(item.name, item.outcome)} className="transition-colors hover:bg-purple-900" style={{ background: 'rgba(157, 91, 255, 0.2)', border: '1px solid var(--purple-bright)', color: 'white', fontSize: '0.6rem', padding: '4px', cursor: 'pointer', borderRadius: '4px', alignSelf: 'flex-start' }}>
                           ↑ Upload to Dataverse
                         </button>
                       </>
                     )}
                   </div>
                 ));
               })()}
             </div>
           </div>

           <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '1rem' }}>
             <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-primary)', fontSize: '0.875rem', textTransform: 'uppercase', letterSpacing: '0.1em', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '0.5rem', margin: 0 }}>
                <Box size={16} color="var(--purple-bright)"/> Personal Inventory & Artifacts
             </h3>
             <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.75rem', marginTop: '0.5rem' }}>
                <div style={{ backgroundColor: '#121218', border: '1px solid var(--glass-border)', aspectRatio: '1', borderRadius: '4px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0.5rem', textAlign: 'center', cursor: 'pointer', position: 'relative' }}>
                   <Code size={24} color="var(--green-bright)" style={{ marginBottom: '0.25rem' }} />
                   <span style={{ fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>HTTP Parser.js</span>
                </div>
                <div style={{ backgroundColor: '#121218', border: '1px solid var(--glass-border)', aspectRatio: '1', borderRadius: '4px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0.5rem', textAlign: 'center', cursor: 'pointer', position: 'relative' }}>
                   <Award size={24} color="#eab308" style={{ marginBottom: '0.25rem' }} />
                   <span style={{ fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Data Hunter</span>
                </div>
                <div style={{ backgroundColor: '#121218', border: '1px dashed rgba(255,255,255,0.1)', aspectRatio: '1', borderRadius: '4px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0.5rem', textAlign: 'center' }}>
                   <span style={{ fontSize: '0.6rem', color: 'var(--text-muted)' }}>Empty Slot</span>
                </div>
                <div style={{ backgroundColor: '#121218', border: '1px dashed rgba(255,255,255,0.1)', aspectRatio: '1', borderRadius: '4px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0.5rem', textAlign: 'center' }}>
                   <span style={{ fontSize: '0.6rem', color: 'var(--text-muted)' }}>Empty Slot</span>
                </div>
             </div>
           </div>

           <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '1rem' }}>
             <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-primary)', fontSize: '0.875rem', textTransform: 'uppercase', letterSpacing: '0.1em', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '0.5rem', margin: 0 }}>
                <Terminal size={16} color="var(--green-bright)"/> Activity Log
             </h3>
             <div style={{ backgroundColor: '#050508', border: '1px solid var(--glass-border)', borderRadius: '4px', padding: '0.75rem', fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'monospace', minHeight: '80px', maxHeight: '120px', overflowY: 'auto' }}>
                <div style={{ color: 'var(--green-bright)', marginBottom: '4px' }}>[SYSTEM] Initialization sequence nominal.</div>
                <div>{spawn.latest_thought ? `> ${spawn.latest_thought}` : '> Awaiting core directives...'}</div>
             </div>
           </div>

           <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '1rem' }}>
             <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-primary)', fontSize: '0.875rem', textTransform: 'uppercase', letterSpacing: '0.1em', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '0.5rem', margin: 0 }}>
                <Settings size={16} color="var(--purple-bright)"/> Cognitive Parameters
             </h3>
             <div style={{ backgroundColor: '#050508', border: '1px solid var(--glass-border)', borderRadius: '4px', padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  <label style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Assigned Model</label>
                  <select value={settingsModel} onChange={(e) => setSettingsModel(e.target.value)} style={{ backgroundColor: '#121218', color: 'white', border: '1px solid rgba(255,255,255,0.2)', padding: '0.5rem', borderRadius: '4px', fontSize: '0.75rem', outline: 'none', cursor: 'pointer' }}>
                    <option value="">-- Select Local Model --</option>
                    {availableModels.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>

                <div style={{ display: 'flex', gap: '1rem' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', flex: 1 }}>
                    <label style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Temperature ({settingsTemp})</label>
                    <input type="range" min="0" max="2" step="0.1" value={settingsTemp} onChange={(e) => setSettingsTemp(parseFloat(e.target.value))} style={{ cursor: 'pointer' }} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', flex: 1 }}>
                    <label style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Context Length</label>
                    <input type="number" step="1024" value={settingsCtx} onChange={(e) => setSettingsCtx(parseInt(e.target.value))} style={{ backgroundColor: '#121218', color: 'white', border: '1px solid rgba(255,255,255,0.2)', padding: '0.5rem', borderRadius: '4px', fontSize: '0.75rem', outline: 'none' }} />
                  </div>
                </div>

             </div>
           </div>

           <div style={{ display: 'flex', gap: '1rem', marginTop: 'auto', paddingTop: '1.5rem' }}>
             <button className="btn" onClick={handleSaveSettings} disabled={isSaving} style={{ flex: 1, backgroundColor: 'var(--green-bright)', border: 'none', padding: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', fontSize: '0.75rem', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.1em', cursor: 'pointer', color: 'black' }}>
               <Save size={16} /> {isSaving ? 'Saving...' : 'Save Settings'}
             </button>
             <button className="btn" style={{ backgroundColor: 'rgba(255, 50, 50, 0.1)', border: '1px solid rgba(255, 50, 50, 0.4)', padding: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', fontSize: '0.75rem', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.1em', cursor: 'pointer', color: '#ff6b6b' }}>
               <Trash2 size={16} /> Delete Spawn
             </button>
           </div>
        </div>
      </div>
    </div>
  );
}
