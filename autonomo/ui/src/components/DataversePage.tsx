import { useState } from 'react';
import { Database, Key, HardDrive, Plus, Network, Cpu } from 'lucide-react';

export default function DataversePage({ onClose, spawns }: { onClose: () => void, spawns: any[] }) {
  const [activeTab, setActiveTab] = useState<'vault'|'graph'|'insights'|'keys'>('vault');
  const [apiKeys, setApiKeys] = useState([
    { spawn: 'Amber Node-28', key: 'sk-amb-xxxx...1a2b' },
    { spawn: 'Cipher Ghost', key: 'sk-cph-xxxx...9f8e' }
  ]);

  const generateKey = () => {
    const randomSpawn = spawns[Math.floor(Math.random() * spawns.length)]?.name || 'New Spawn';
    setApiKeys([...apiKeys, { spawn: randomSpawn, key: `sk-${randomSpawn.substring(0,3).toLowerCase()}-xxxx...${Math.floor(Math.random()*10000)}` }]);
  };

  const capturedInsightFiles = [
    { name: 'vision_capture_13_40.json', size: '24 MB', type: 'Face Detection', tags: ['Emotion', 'Focus'] },
    { name: 'vision_capture_14_15.json', size: '12 MB', type: 'Object Recog', tags: ['Monitor', 'Keyboard'] },
    { name: 'llm_learning_weights.pt', size: '412 MB', type: 'LLM Weights', tags: ['Context', 'Ambient'] },
    { name: 'habitat_activity_log.db', size: '5 MB', type: 'Telemetry', tags: ['Spawns', 'Movement'] },
    { name: 'agent_interaction_net.json', size: '8 MB', type: 'Network', tags: ['Debate', 'LLM'] },
  ];

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 300, backgroundColor: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
      <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', maxWidth: '1100px', backgroundColor: '#0a0a0e', border: '1px solid var(--green-bright)', position: 'relative', padding: 0 }}>
        <button onClick={onClose} style={{ position: 'absolute', top: '1rem', right: '1rem', color: 'white', background: 'transparent', border: 'none', fontSize: '1.5rem', cursor: 'pointer', zIndex: 10 }}>✖</button>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          <Database size={28} color="var(--green-bright)" />
          <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'white', margin: 0 }}>Dataverse Control [D:\DATA_VERSE]</h2>
        </div>

        <div style={{ display: 'flex', padding: '1rem 1.5rem', gap: '1rem', borderBottom: '1px solid rgba(255,255,255,0.05)', flexWrap: 'wrap' }}>
           <TabButton active={activeTab === 'vault'} onClick={() => setActiveTab('vault')} label="Storage Vault" />
           <TabButton active={activeTab === 'insights'} onClick={() => setActiveTab('insights')} label="Vision Data Insights" />
           <TabButton active={activeTab === 'graph'} onClick={() => setActiveTab('graph')} label="Knowledge Graph" />
           <TabButton active={activeTab === 'keys'} onClick={() => setActiveTab('keys')} label="Spawn API Keys" />
        </div>

        <div className="custom-scrollbar" style={{ flex: 1, padding: '1.5rem', overflowY: 'auto' }}>
           
           {activeTab === 'vault' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
                 {[1,2,3,4,5,6,7,8].map(i => (
                    <div key={i} className="cursor-pointer transition-colors hover:border-[var(--green-bright)]" style={{ padding: '1.5rem', background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                       <HardDrive size={32} color="var(--text-muted)" />
                       <span style={{ fontSize: '0.8rem', color: 'white' }}>Dataset_00{i}.json</span>
                       <span style={{ fontSize: '0.6rem', color: 'var(--text-muted)' }}>{Math.floor(Math.random()*500) + 10} MB</span>
                    </div>
                 ))}
              </div>
           )}

           {activeTab === 'insights' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <h3 style={{ margin: 0, color: 'white', textTransform: 'uppercase', letterSpacing: '0.05em', fontSize: '0.9rem' }}>Captured Vision & System Data</h3>
                <div style={{ display: 'grid', gap: '0.5rem' }}>
                  {capturedInsightFiles.map((file, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem', background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <Cpu size={20} color="var(--purple-bright)" />
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <span style={{ color: 'white', fontWeight: 'bold', fontSize: '0.9rem' }}>{file.name}</span>
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>Type: {file.type}</span>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          {file.tags.map(t => <span key={t} style={{ background: 'rgba(67, 223, 107, 0.1)', color: 'var(--green-bright)', padding: '2px 6px', borderRadius: '4px', fontSize: '0.6rem', border: '1px solid rgba(67, 223, 107, 0.3)' }}>{t}</span>)}
                        </div>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem', width: '60px', textAlign: 'right' }}>{file.size}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
           )}

           {activeTab === 'graph' && (
              <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                 <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                    <Network size={20} color="var(--accent)" />
                    <h3 style={{ margin: 0, color: 'white', textTransform: 'uppercase', letterSpacing: '0.05em', fontSize: '0.9rem' }}>Data Correlation Map (Obsidian View)</h3>
                 </div>
                 <div style={{ flex: 1, position: 'relative', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', overflow: 'hidden', background: 'radial-gradient(circle at center, #111 0%, #050508 100%)' }}>
                    {/* Simulated Graph Nodes */}
                    <svg style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}>
                      <line x1="50%" y1="50%" x2="30%" y2="20%" stroke="rgba(255,255,255,0.1)" strokeWidth="2" />
                      <line x1="50%" y1="50%" x2="70%" y2="30%" stroke="rgba(255,255,255,0.1)" strokeWidth="2" />
                      <line x1="50%" y1="50%" x2="20%" y2="60%" stroke="rgba(255,255,255,0.1)" strokeWidth="2" />
                      <line x1="50%" y1="50%" x2="80%" y2="70%" stroke="rgba(255,255,255,0.1)" strokeWidth="2" />
                      <line x1="30%" y1="20%" x2="20%" y2="60%" stroke="rgba(255,255,255,0.05)" strokeWidth="1" strokeDasharray="4 4" />
                      <line x1="70%" y1="30%" x2="80%" y2="70%" stroke="rgba(255,255,255,0.05)" strokeWidth="1" strokeDasharray="4 4" />
                    </svg>
                    
                    <GraphNode top="50%" left="50%" label="LLM_CORE_DATA" color="var(--green-bright)" size={60} />
                    <GraphNode top="20%" left="30%" label="FACE_TRACKING_LOGS" color="var(--purple-bright)" size={40} />
                    <GraphNode top="30%" left="70%" label="AMBIENT_CONTEXT" color="var(--accent)" size={45} />
                    <GraphNode top="60%" left="20%" label="SPAWN_INTERACTIONS" color="#ffaa00" size={35} />
                    <GraphNode top="70%" left="80%" label="OBJECT_RECOGNITION" color="#00ddff" size={50} />
                 </div>
              </div>
           )}

           {activeTab === 'keys' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                 <button onClick={generateKey} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1.5rem', background: 'var(--surface-color)', color: 'var(--green-bright)', border: '1px solid var(--green-bright)', borderRadius: '4px', cursor: 'pointer', alignSelf: 'flex-start', fontWeight: 'bold' }}>
                    <Plus size={16} /> Generate API Key
                 </button>
                 
                 <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {apiKeys.map((k, idx) => (
                       <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                             <Key size={20} color="var(--accent)" />
                             <span style={{ color: 'white', fontWeight: 'bold', fontSize: '0.9rem' }}>{k.spawn}</span>
                          </div>
                          <div style={{ fontFamily: 'monospace', color: 'var(--green-bright)', background: 'rgba(0,0,0,0.8)', padding: '0.5rem 1rem', borderRadius: '4px', border: '1px solid rgba(255,255,255,0.05)' }}>
                             {k.key}
                          </div>
                       </div>
                    ))}
                 </div>
              </div>
           )}
        </div>
      </div>
    </div>
  );
}

function TabButton({ active, onClick, label }: { active: boolean, onClick: () => void, label: string }) {
  return (
    <button 
      onClick={onClick} 
      style={{ 
        padding: '0.5rem 1rem', 
        background: active ? 'rgba(67, 223, 107, 0.2)' : 'transparent', 
        color: active ? 'var(--green-bright)' : 'var(--text-muted)', 
        border: active ? '1px solid var(--green-bright)' : '1px solid rgba(255,255,255,0.1)', 
        borderRadius: '4px', 
        cursor: 'pointer', 
        fontWeight: 'bold' 
      }}>
      {label}
    </button>
  );
}

function GraphNode({ top, left, label, color, size }: { top: string, left: string, label: string, color: string, size: number }) {
  return (
    <div style={{ position: 'absolute', top, left, transform: 'translate(-50%, -50%)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
      <div style={{ width: size, height: size, borderRadius: '50%', backgroundColor: color, boxShadow: `0 0 20px ${color}80`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#000', fontWeight: 'bold', fontSize: '0.6rem' }}>
        {size > 40 ? 'NODE' : ''}
      </div>
      <span style={{ color: 'white', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.05em', background: 'rgba(0,0,0,0.6)', padding: '2px 6px', borderRadius: '4px', border: `1px solid ${color}40` }}>{label}</span>
    </div>
  );
}

