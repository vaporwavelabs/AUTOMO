import { useState } from 'react';
import { Database, Key, HardDrive, Plus } from 'lucide-react';

export default function DataversePage({ onClose, spawns }: { onClose: () => void, spawns: any[] }) {
  const [activeTab, setActiveTab] = useState<'vault'|'keys'>('vault');
  const [apiKeys, setApiKeys] = useState([
    { spawn: 'Amber Node-28', key: 'sk-amb-xxxx...1a2b' },
    { spawn: 'Cipher Ghost', key: 'sk-cph-xxxx...9f8e' }
  ]);

  const generateKey = () => {
    const randomSpawn = spawns[Math.floor(Math.random() * spawns.length)]?.name || 'New Spawn';
    setApiKeys([...apiKeys, { spawn: randomSpawn, key: `sk-${randomSpawn.substring(0,3).toLowerCase()}-xxxx...${Math.floor(Math.random()*10000)}` }]);
  };

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 300, backgroundColor: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
      <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', maxWidth: '900px', backgroundColor: '#0a0a0e', border: '1px solid var(--green-bright)', position: 'relative', padding: 0 }}>
        <button onClick={onClose} style={{ position: 'absolute', top: '1rem', right: '1rem', color: 'white', background: 'transparent', border: 'none', fontSize: '1.5rem', cursor: 'pointer', zIndex: 10 }}>✖</button>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          <Database size={28} color="var(--green-bright)" />
          <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'white', margin: 0 }}>Dataverse Control [D:\DATA_VERSE]</h2>
        </div>

        <div style={{ display: 'flex', padding: '1rem 1.5rem', gap: '1rem', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
           <button onClick={() => setActiveTab('vault')} style={{ padding: '0.5rem 1rem', background: activeTab === 'vault' ? 'rgba(67, 223, 107, 0.2)' : 'transparent', color: activeTab === 'vault' ? 'var(--green-bright)' : 'var(--text-muted)', border: activeTab === 'vault' ? '1px solid var(--green-bright)' : '1px solid rgba(255,255,255,0.1)', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>Data Vault</button>
           <button onClick={() => setActiveTab('keys')} style={{ padding: '0.5rem 1rem', background: activeTab === 'keys' ? 'rgba(67, 223, 107, 0.2)' : 'transparent', color: activeTab === 'keys' ? 'var(--green-bright)' : 'var(--text-muted)', border: activeTab === 'keys' ? '1px solid var(--green-bright)' : '1px solid rgba(255,255,255,0.1)', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>Spawn API Keys</button>
        </div>

        <div className="custom-scrollbar" style={{ flex: 1, padding: '1.5rem', overflowY: 'auto' }}>
           {activeTab === 'vault' ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
                 {[1,2,3,4,5].map(i => (
                    <div key={i} style={{ padding: '1.5rem', background: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                       <HardDrive size={32} color="var(--text-muted)" />
                       <span style={{ fontSize: '0.8rem', color: 'white' }}>Dataset_00{i}.json</span>
                       <span style={{ fontSize: '0.6rem', color: 'var(--text-muted)' }}>{Math.floor(Math.random()*500) + 10} MB</span>
                    </div>
                 ))}
              </div>
           ) : (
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
