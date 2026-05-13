import { useState, useEffect, useRef } from 'react';
import { Settings as SettingsIcon, Send, Volume2, Moon, Target, Trash2 } from 'lucide-react';
import MapLevel from './MapLevel';
import MissionsPage from './MissionsPage';
import SpawnProfile from './SpawnProfile';
import DataversePage from './DataversePage';
import ErrorLogPage from './ErrorLogPage';
import PriorityLaunchPage from './PriorityLaunchPage';
import VisionPage from './VisionPage';

export default function GameDashboard({ onNavigate }: { onNavigate: (view: 'HOME' | 'NEW_SPAWN' | 'LAUNCH' | 'MAP') => void }) {
  const [chatInput, setChatInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [messages, setMessages] = useState<any[]>([]);
  const [activeSpawns, setActiveSpawns] = useState<any[]>([]);
  const [selectedSpawns] = useState<string[]>([]);
  const [isMapMode, setIsMapMode] = useState(false);
  const [activeDashboardOverlay, setActiveDashboardOverlay] = useState<string | null>(null);
  const [chatTarget, setChatTarget] = useState<string>('ALL');
  const [selectedProfileSpawn, setSelectedProfileSpawn] = useState<any>(null);
  const [telemetry, setTelemetry] = useState<any>({ ram_usage: 0, vram_usage: 0, dataverse_status: 'Offline' });
  const [currentTime, setCurrentTime] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateClock = () => {
      const time = new Date().toLocaleTimeString('en-US', { timeZone: 'America/Los_Angeles', hour: '2-digit', minute: '2-digit' });
      setCurrentTime(time);
    };
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const fetchTelemetry = async () => {
      try {
        const res = await fetch('http://localhost:4001/api/telemetry');
        if (res.ok) {
          const data = await res.json();
          setTelemetry(data);
        }
      } catch (err) {}
    };
    fetchTelemetry();
    const interval = setInterval(fetchTelemetry, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    const fetchThoughts = async () => {
      try {
        const res = await fetch('http://localhost:4001/api/spawns');
        if (res.ok) {
          const data = await res.json();
          if (data.spawns && data.spawns.length > 0) {
            setActiveSpawns(data.spawns.filter((s: any) => s.status !== 'ARCHIVED'));
            data.spawns.forEach((spawn: any) => {
              if (spawn.latest_thought) {
                setMessages(prev => {
                  const alreadyExists = prev.find(m => m.text === spawn.latest_thought && m.sender === spawn.name);
                  if (alreadyExists) return prev;
                  return [...prev, {
                    id: Date.now() + Math.random(),
                    sender: spawn.name,
                    text: spawn.latest_thought,
                    time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
                    avatar: spawn.avatar || '/assets/avatars/ghost_4.png'
                  }];
                });
              }
            });
          }
        }
      } catch (err) {
        console.error(err);
      }
    };
    
    fetchThoughts();
    const interval = setInterval(fetchThoughts, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleSend = async () => {
    if (!chatInput.trim()) return;
    const userMessage = chatInput;
    setMessages(prev => [...prev, { 
        id: Date.now(), 
        sender: 'You (Lil Compton)', 
        text: userMessage, 
        time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}), 
        avatar: '/assets/avatars/ghost_2.png' 
    }]);
    setChatInput('');
    setIsTyping(true);

    try {
      const isCommand = userMessage.startsWith('/');
      const targets = chatTarget === 'ALL' ? (selectedSpawns.length > 0 ? selectedSpawns : ['ALL']) : [chatTarget];

      const res = await fetch('http://localhost:4001/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMessage, targets: targets, isCommand: isCommand })
      });
      const data = await res.json();
      setMessages(prev => [...prev, {
          id: Date.now() + 1,
          sender: data.sender || 'Shadow',
          text: data.reply,
          time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
          avatar: data.avatar || '/assets/avatars/ghost_4.png'
      }]);
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, {
          id: Date.now() + 1,
          sender: 'System',
          text: 'Message dispatched. (Offline mode/Command executed)',
          time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
          avatar: '/assets/avatars/ghost_4.png'
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleClearChat = () => {
    setMessages([]);
  };

  return (
    <div className="game-dashboard" style={{ display: 'grid', gridTemplateColumns: isMapMode ? '1fr 320px' : '220px 1fr 320px', gridTemplateRows: '60px minmax(0, 1fr) 40px', height: '100vh', boxSizing: 'border-box', overflow: 'hidden', backgroundColor: 'var(--bg-color)', color: 'white', padding: '10px', gap: '10px', fontFamily: 'var(--font-sans)', transition: 'grid-template-columns 0.3s ease' }}>
      
      <div className="top-bar glass-panel" style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'space-between', padding: '10px 20px', alignItems: 'center', height: '60px' }}>
        <div className="flex items-center gap-4">
           <img src="/assets/avatars/ghost_2.png" width={40} height={40} style={{ borderRadius: '8px', background: '#333' }} />
           <div className="flex-col">
             <div style={{ fontWeight: 'bold' }}>Lil Compton</div>
             <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Lvl. 27 <span style={{ marginLeft: '10px', color: 'var(--purple-bright)' }}>3,680 / 5,400 XP</span></div>
           </div>
        </div>
        <div className="flex gap-4">
           <div className="glass-panel flex items-center gap-2" style={{ padding: '5px 15px', borderRadius: '20px' }}>❤️ <span style={{fontWeight:'bold'}}>120/120</span></div>
           <div className="glass-panel flex items-center gap-2" style={{ padding: '5px 15px', borderRadius: '20px' }}>🪙 <span style={{fontWeight:'bold'}}>18,750</span></div>
           <div className="glass-panel flex items-center gap-2" style={{ padding: '5px 15px', borderRadius: '20px' }}>💎 <span style={{fontWeight:'bold'}}>1,250</span></div>
           <div className="glass-panel flex items-center gap-2" style={{ padding: '5px 15px', borderRadius: '20px' }}>💵 <span style={{fontWeight:'bold'}}>420</span></div>
        </div>
        <div className="flex gap-4 items-center">
           <div className="flex items-center gap-2 px-3 py-1 glass-panel" style={{ borderRadius: '20px' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--green-bright)' }}></div>
              <span style={{ fontSize: '0.9rem' }}>Online</span>
           </div>
           <SettingsIcon size={20} color="var(--text-muted)" />
        </div>
      </div>

      {!isMapMode && (
        <div className="left-sidebar glass-panel flex-col gap-1 custom-scrollbar" style={{ padding: '15px 10px', overflowY: 'auto', overflowX: 'hidden', transition: 'opacity 0.3s' }}>
         <NavButton icon="🏠" label="Home" active onClick={() => onNavigate('HOME')} />
         <NavButton icon="🗄️" label="Dataverse" onClick={() => setActiveDashboardOverlay('dataverse')} />
         <NavButton icon="👁️" label="Vision Feed" onClick={() => setActiveDashboardOverlay('vision')} />
         <NavButton icon="📋" label="Missions" onClick={() => alert('Missions module coming soon')} />
         <NavButton icon="👾" label="Characters / Spawn" onClick={() => onNavigate('NEW_SPAWN')} />
         <NavButton icon="🎒" label="Inventory" onClick={() => alert('Inventory module coming soon')} />
         <NavButton icon="⚡" label="Skills" onClick={() => alert('Skills module coming soon')} />
         <NavButton icon="🗺️" label="Map" onClick={() => setIsMapMode(true)} />
         <NavButton icon="🚀" label="Priority Launch" onClick={() => setActiveDashboardOverlay('priorityLaunch')} />
         <NavButton icon="📅" label="Events" onClick={() => alert('Events module coming soon')} />
         <NavButton icon="☠️" label="Crew" onClick={() => onNavigate('LAUNCH')} />
         <NavButton icon="🏆" label="Leaderboards" onClick={() => alert('Leaderboards coming soon')} />
         <NavButton icon="🛒" label="Shop" onClick={() => alert('Shop module coming soon')} />
         <NavButton icon="⚙️" label="Settings" onClick={() => alert('Settings module coming soon')} />
         <NavButton icon="🛡️" label="Error Logs" onClick={() => setActiveDashboardOverlay('errors')} />
         
         <div className="mt-auto glass-panel flex-col gap-2" style={{ padding: '15px', borderColor: 'var(--purple-bright)', background: 'rgba(157, 91, 255, 0.05)', borderRadius: '12px' }}>
           <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontFamily: '"Courier New", monospace', borderBottom: '1px solid rgba(157,91,255,0.3)', paddingBottom: '6px', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Active LLM Fleet</div>
           <div className="flex-col gap-2 max-h-[120px] overflow-y-auto custom-scrollbar pr-1">
             {activeSpawns.length > 0 ? (
                 Array.from(new Set(activeSpawns.map(s => s.model || 'DeepSeek-R1'))).map((modelName) => {
                    const spawnsUsingModel = activeSpawns.filter(s => (s.model || 'DeepSeek-R1') === modelName);
                    const isAsleep = spawnsUsingModel.every(s => (s.current_activity || '').toLowerCase().includes('sleep') || (s.status || '').toLowerCase() === 'asleep');
                    return (
                      <div key={modelName} className="flex justify-between items-center bg-black/40 p-2 rounded border border-white/5">
                        <div className="flex items-center gap-2">
                           <span style={{ fontSize: '1rem' }}>🧠</span>
                           <span style={{ fontWeight: 'bold', color: 'var(--purple-bright)', fontSize: '0.8rem' }}>{modelName}</span>
                        </div>
                        <span className="text-[14px]" style={{ filter: isAsleep ? 'grayscale(100%) opacity(0.5)' : 'none' }} title={isAsleep ? 'Asleep' : 'Active'}>
                           {isAsleep ? '🌙' : '🟢'}
                        </span>
                      </div>
                    );
                 })
             ) : (
                <div style={{ fontWeight: 'bold', color: 'var(--text-muted)', fontSize: '0.8rem', textAlign: 'center', padding: '10px 0' }}>Fleet Offline</div>
             )}
           </div>
           <div className="flex items-center gap-2 mt-2">
             <div style={{ width: '100%', height: '8px', background: 'rgba(0,0,0,0.5)', borderRadius: '4px' }}>
               <div style={{ width: telemetry.vram_usage > 0 ? '100%' : '0%', height: '100%', background: telemetry.vram_usage > 0 ? 'var(--green-bright)' : 'var(--text-muted)', borderRadius: '4px', transition: 'width 0.5s, background 0.5s' }}></div>
             </div>
           </div>
           <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textAlign: 'center', marginTop: '4px' }}>
             {telemetry.vram_usage > 0 ? 'VRAM Allocated' : 'VRAM Available'}
           </div>
         </div>
        </div>
      )}

      <div className="main-area flex-col gap-3" style={{ overflow: 'hidden', display: 'flex', flex: 1, minHeight: 0 }}>
         {isMapMode ? (
            <div className="glass-panel flex items-center justify-center overflow-hidden" style={{ padding: 0, width: '100%', height: '100%', position: 'relative' }}>
              <MapLevel onBack={() => setIsMapMode(false)} />
            </div>
         ) : (
            <>
              <div className="glass-panel flex-col" style={{ flex: 1, padding: 0, position: 'relative', overflow: 'hidden', minHeight: '350px' }}>
                  <div style={{ position: 'absolute', top: '15px', left: '15px', background: 'rgba(0,0,0,0.6)', padding: '5px 15px', borderRadius: '8px', fontWeight: 'bold', zIndex: 10 }}>The Block <span style={{ color: 'var(--accent)', marginLeft: '10px', fontSize: '0.8rem' }}>👑 Power: 18,420</span></div>
                  <div style={{ position: 'absolute', inset: 0, background: 'url(/assets/pure_alleyway.png) center/100% 100% no-repeat', opacity: 1 }}></div>
                  <div style={{ position: 'relative', display: 'flex', justifyContent: 'center', alignItems: 'flex-end', height: '100%', paddingBottom: '70px', zIndex: 5, gap: '20px' }}>
                      {/* Avatars inside the alleyway */}
                      <img src="/assets/avatars/ghost_2.png" width={80} height={80} style={{ position: 'relative', top: '10px' }} />
                      {activeSpawns.map((spawn, idx) => (
                        <img key={spawn.id} src={spawn.avatar || '/assets/avatars/ghost_4.png'} width={80} height={80} style={{ position: 'relative', top: idx % 2 === 0 ? '-10px' : '10px' }} />
                      ))}
                  </div>
                  <div style={{ position: 'absolute', bottom: '15px', left: '0', right: '0', display: 'flex', justifyContent: 'center', gap: '15px', zIndex: 10 }}>
                     <button className="btn transition-transform hover:scale-105" onClick={() => {}} style={{ background: 'rgba(0,0,0,0.6)', color: 'var(--text-primary)', padding: '10px 30px', fontWeight: 'bold', letterSpacing: '1px', fontSize: '1rem', border: '1px solid var(--glass-border)', display: 'flex', alignItems: 'center', gap: '8px' }}><span style={{fontSize: '1.2rem'}}>👥</span> Edit Party</button>
                     <button className="btn transition-transform hover:scale-105" onClick={() => setIsMapMode(true)} style={{ background: 'var(--accent)', color: 'black', padding: '10px 30px', fontWeight: 'bold', letterSpacing: '1px', fontSize: '1rem', border: '2px solid #fff', display: 'flex', alignItems: 'center', gap: '8px' }}><span style={{fontSize: '1.2rem'}}>⚔️</span> Start Mission</button>
                  </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', minHeight: '180px' }}>
                  {/* Daily Missions Row */}
                  <div className="glass-panel flex-col w-full h-full cursor-pointer hover:bg-black/80 transition-colors" onClick={() => setActiveDashboardOverlay('missions')} style={{ background: 'rgba(0,0,0,0.6)', padding: '15px 20px', borderRadius: '12px', boxSizing: 'border-box' }}>
                    <div className="flex justify-between items-center mb-3">
                      <h3 style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-primary)' }}>Daily Missions</h3>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>🕒 15h 42m</span>
                    </div>
                    <div className="flex-col gap-3 custom-scrollbar" style={{ overflowY: 'auto', flex: 1, paddingRight: '5px' }}>
                      {(() => {
                        const allPlans = activeSpawns.flatMap(s => {
                           try {
                              return (JSON.parse(s.plans || '[]') as string[]).map(plan => ({
                                 spawnName: s.name,
                                 plan,
                                 isExecuting: s.current_activity === 'executing_task'
                              }));
                           } catch { return []; }
                        }).slice(0, 3); // Show top 3

                        if (allPlans.length === 0) {
                           return <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center', marginTop: '10px' }}>No active missions assigned.</div>;
                        }

                        return allPlans.map((m, i) => (
                          <div key={i} className="flex justify-between items-center w-full" style={{ fontSize: '0.8rem' }}>
                            <div className="flex items-center gap-2" style={{ maxWidth: '75%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                               <span style={{fontSize:'1.2rem'}}>{m.isExecuting ? '⏳' : '🎯'}</span> 
                               <span title={m.plan}>{m.plan}</span>
                            </div>
                            <div className="flex-col items-end gap-1">
                              <span style={{color:'var(--text-muted)', fontSize: '0.65rem'}}>{m.spawnName}</span>
                              <span className="flex items-center gap-1" style={{color: m.isExecuting ? 'var(--green-bright)' : 'var(--accent)', fontSize: '0.7rem'}}>
                                 {m.isExecuting ? 'In Progress' : 'Pending'}
                              </span>
                            </div>
                          </div>
                        ));
                      })()}
                    </div>
                    <button className="btn w-full mt-auto" style={{ background: 'rgba(255,255,255,0.05)', fontSize: '0.8rem', padding: '8px', border: '1px solid var(--glass-border)' }}>View All Missions &gt;</button>
                  </div>
                  
                  {/* Inventory Row */}
                  <div className="glass-panel flex-col w-full h-full" style={{ background: 'rgba(0,0,0,0.6)', padding: '15px 20px', borderRadius: '12px', boxSizing: 'border-box' }}>
                    <div className="flex justify-between items-center mb-3">
                      <h3 style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-primary)' }}>Inventory</h3>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>24 / 40</span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px' }}>
                      {[{i:'🥤',q:15}, {i:'🍔',q:8}, {i:'🥫',q:12}, {i:'🧪',q:6}, {i:'💵',q:30}, {i:'🔑',q:2}, {i:'🍩',q:9}, {i:'📻',q:1}].map((item, idx) => (
                        <div key={idx} className="flex-col items-center justify-center relative" style={{ width: '100%', aspectRatio: '1', background: 'rgba(0,0,0,0.4)', borderRadius: '8px', border: '1px solid var(--glass-border)' }}>
                          <span style={{ fontSize: '1.5rem' }}>{item.i}</span>
                          <span style={{ position: 'absolute', bottom: '2px', right: '4px', fontSize: '0.65rem', color: 'white', fontWeight: 'bold' }}>{item.q}</span>
                        </div>
                      ))}
                    </div>
                    <button className="btn w-full mt-auto" style={{ background: 'rgba(255,255,255,0.05)', fontSize: '0.8rem', padding: '8px', border: '1px solid var(--glass-border)' }}>Manage Inventory &gt;</button>
                  </div>

                  {/* Party Roster Row */}
                  <div className="glass-panel flex-col w-full h-full" style={{ background: 'rgba(0,0,0,0.6)', padding: '15px 20px', borderRadius: '12px', boxSizing: 'border-box' }}>
                    <div className="flex justify-between items-center mb-3">
                      <h3 style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-primary)' }}>Party Roster</h3>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{activeSpawns.length} Online</span>
                    </div>
                    <div className="custom-scrollbar" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', overflowY: 'auto', flex: 1, paddingRight: '4px' }}>
                      {activeSpawns.map((spawn) => (
                        <div key={spawn.id} className="relative">
                          <button onClick={(e) => { e.stopPropagation(); setChatTarget(spawn.name); }} style={{ position: 'absolute', top: '-10px', right: '-10px', background: chatTarget === spawn.name ? 'var(--green-bright)' : 'rgba(0,0,0,0.8)', color: chatTarget === spawn.name ? 'black' : 'white', borderRadius: '50%', width: '20px', height: '20px', border: '1px solid var(--glass-border)', fontSize: '0.6rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', zIndex: 10, transition: 'all 0.2s' }}>@</button>
                          <div onClick={() => { setSelectedProfileSpawn(spawn); setActiveDashboardOverlay('spawnProfile'); }} className="flex-col items-center justify-center relative cursor-pointer hover:bg-white/10 transition-colors" style={{ background: 'rgba(0,0,0,0.4)', borderRadius: '8px', border: '1px solid var(--glass-border)', padding: '6px 4px', height: '60px' }}>
                            <img src={spawn.avatar || '/assets/avatars/ghost_4.png'} width={28} height={28} style={{ objectFit: 'contain' }} />
                            <span style={{ fontSize: '0.6rem', fontWeight: 'bold', color: 'var(--text-primary)', marginTop: '2px', textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '100%' }}>{spawn.name || 'Agent'}</span>
                            <span style={{ position: 'absolute', bottom: '2px', fontSize: '0.55rem', color: 'var(--text-muted)' }}>Lvl. {Math.floor(Math.random() * 5) + 24}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-auto" style={{ background: 'rgba(255,255,255,0.05)', fontSize: '0.8rem', padding: '8px', border: '1px solid var(--glass-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', borderRadius: '4px' }}>
                       <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--text-muted)' }}>CHAT WITH:</span>
                       <div style={{ display: 'flex', gap: '5px' }}>
                          {activeSpawns.slice(0, 6).map(spawn => (
                             <img key={spawn.id} src={spawn.avatar || '/assets/avatars/ghost_4.png'} width={20} height={20} style={{ cursor: 'pointer', borderRadius: '4px', border: chatTarget === spawn.name ? '1px solid var(--green-bright)' : '1px solid transparent', transition: 'border 0.2s', objectFit: 'contain', background: 'rgba(0,0,0,0.5)' }} onClick={(e) => { e.stopPropagation(); setChatTarget(spawn.name); }} title={`Chat with ${spawn.name}`} />
                          ))}
                       </div>
                    </div>
                  </div>
              </div>
            </>
         )}
      </div>

      <div className="right-sidebar glass-panel flex-col" style={{ padding: '15px', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
         <div className="flex justify-between items-center mb-2 border-b pb-2" style={{ borderColor: 'var(--glass-border)' }}>
            <div className="flex items-center gap-2">
               <h3 style={{ margin: 0, letterSpacing: '1px' }}>Crew Chat</h3>
               <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.1)', padding: '2px 6px', borderRadius: '4px' }}>Target: {chatTarget === 'ALL' ? 'Everyone' : chatTarget}</span>
               {chatTarget !== 'ALL' && <button onClick={() => setChatTarget('ALL')} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', fontSize: '0.6rem', cursor: 'pointer', textDecoration: 'underline' }}>Reset</button>}
            </div>
            <div className="flex gap-3 items-center">
              <button 
                onClick={handleClearChat}
                className="flex items-center justify-center rounded transition-colors hover:bg-red-900"
                style={{ background: 'rgba(255, 50, 50, 0.2)', border: '1px solid rgba(255, 50, 50, 0.4)', padding: '4px 8px', cursor: 'pointer', fontSize: '0.75rem', color: '#ff6b6b' }}
              >
                <Trash2 size={14} style={{ marginRight: '4px' }} /> Clear
              </button>
              <span style={{ color: 'var(--green-bright)', fontSize: '0.8rem' }}>🟢 {activeSpawns.length} Online</span>
            </div>
         </div>
         
         <div className="flex-col gap-4 custom-scrollbar" style={{ flex: 1, overflowY: 'auto', paddingRight: '5px', borderBottom: '1px solid var(--glass-border)', paddingBottom: '10px', minHeight: 0 }}>
            {messages.length === 0 && <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '20px' }}>No messages. Start typing to command your crew!</div>}
            {messages.map(m => (
               <div key={m.id} className="flex gap-3">
                  <img src={m.avatar} width={36} height={36} style={{ borderRadius: '8px', background: 'rgba(0,0,0,0.5)', border: '1px solid var(--glass-border)' }} />
                  <div className="flex-col w-full">
                     <div className="flex justify-between items-end mb-1">
                        <span style={{ color: m.sender.includes('You') ? 'var(--text-primary)' : 'var(--text-secondary)', fontWeight: 'bold', fontSize: '0.9rem' }}>{m.sender}</span>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>{m.time}</span>
                     </div>
                     <div className="glass-panel" style={{ padding: '10px 12px', background: m.sender.includes('You') ? 'rgba(67, 223, 107, 0.15)' : 'var(--surface-color)', borderColor: m.sender.includes('You') ? 'rgba(67, 223, 107, 0.3)' : 'var(--glass-border)', color: 'var(--text-primary)', borderRadius: '8px', borderTopLeftRadius: 0, fontSize: '0.9rem', wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>
                        {m.text}
                     </div>
                  </div>
               </div>
            ))}
            <div ref={chatEndRef} />
         </div>

         <div className="flex gap-2">
            <input 
              type="text" 
              value={chatInput} 
              onChange={e => setChatInput(e.target.value)} 
              onKeyDown={e => e.key === 'Enter' && handleSend()} 
              placeholder={isTyping ? `${chatTarget === 'ALL' ? 'Team' : chatTarget} is typing...` : `Message ${chatTarget === 'ALL' ? 'LLM Team...' : chatTarget + '...'}`} 
              disabled={isTyping}
              style={{ flex: 1, borderRadius: '8px', background: 'rgba(0,0,0,0.5)', padding: '12px', border: '1px solid var(--glass-border)', color: 'white', opacity: isTyping ? 0.5 : 1 }} 
            />
            <button className="btn" onClick={handleSend} disabled={isTyping} style={{ padding: '0 20px', background: 'var(--purple-bright)', borderColor: 'var(--purple-bright)' }}><Send size={18} color="white" /></button>
         </div>
      </div>

      {/* Bottom Bar */}
      <div className="bottom-bar glass-panel" style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'space-between', padding: '0 20px', alignItems: 'center', fontSize: '0.85rem', color: 'var(--text-muted)', height: '40px', borderBottom: 'none', borderLeft: 'none', borderRight: 'none', borderRadius: '0 0 12px 12px' }}>
         <div className="flex gap-4 items-center">
            <span className="flex items-center gap-2">
              <Target size={14} color={telemetry.dataverse_status === 'Operational' ? 'var(--green-bright)' : (telemetry.dataverse_status === 'Offline' ? 'var(--red-bright)' : 'var(--purple-bright)')} /> 
              Dataverse Server: 
              <span style={{ color: telemetry.dataverse_status === 'Operational' ? 'var(--green-bright)' : (telemetry.dataverse_status === 'Offline' ? 'var(--red-bright)' : 'var(--purple-bright)') }}>
                {telemetry.dataverse_status}
              </span>
            </span>
         </div>
         <div className="flex gap-6 items-center">
            <span className="flex items-center gap-1"><span style={{color:'var(--accent)'}}>👑</span> GIGABYTE USE: {telemetry.ram_usage}%</span>
            <span className="flex items-center gap-1"><span style={{color:'var(--red-bright)'}}>🔥</span> VRAM USE: {telemetry.vram_usage}%</span>
         </div>
         <div className="flex gap-6 items-center">
            <span className="flex items-center gap-2"><Moon size={14} /> Night</span>
            <span>{currentTime}</span>
            <span className="flex items-center gap-2"><Volume2 size={14} color="var(--purple-bright)" /> Beats: Lo-Fi Block</span>
         </div>
      </div>
      
      {activeDashboardOverlay === 'dataverse' && (
        <DataversePage spawns={activeSpawns} onClose={() => setActiveDashboardOverlay(null)} />
      )}
      {activeDashboardOverlay === 'errors' && (
        <ErrorLogPage onClose={() => setActiveDashboardOverlay(null)} />
      )}
      {activeDashboardOverlay === 'missions' && (
        <MissionsPage spawns={activeSpawns} onClose={() => setActiveDashboardOverlay(null)} />
      )}
      {activeDashboardOverlay === 'spawnProfile' && (
        <SpawnProfile spawn={selectedProfileSpawn} onClose={() => { setActiveDashboardOverlay(null); setSelectedProfileSpawn(null); }} />
      )}
      {activeDashboardOverlay === 'priorityLaunch' && (
        <PriorityLaunchPage 
            onExit={() => setActiveDashboardOverlay(null)} 
            activePersona={selectedProfileSpawn?.persona || "You are an autonomous agent with root priority access. You are efficient, factual, and capable of executing code tools to debug the system."} 
        />
      )}
      {activeDashboardOverlay === 'vision' && (
        <VisionPage onClose={() => setActiveDashboardOverlay(null)} />
      )}
    </div>
  );
}

function NavButton({ icon, label, active = false, onClick }: { icon: string, label: string, active?: boolean, onClick?: () => void }) {
  return (
    <button onClick={onClick} className={`flex items-center gap-3 p-3 rounded`} style={{ background: active ? 'rgba(157, 91, 255, 0.15)' : 'transparent', color: active ? 'var(--text-primary)' : 'var(--text-muted)', border: 'none', cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s', width: '100%', borderLeft: active ? '3px solid var(--purple-bright)' : '3px solid transparent' }}>
       <div style={{ color: active ? 'var(--text-primary)' : 'inherit', fontSize: '1.2rem', filter: 'drop-shadow(1px 1px 0px rgba(0,0,0,0.5))' }}>{icon}</div>
       <span style={{ fontSize: '0.9rem', fontWeight: active ? 'bold' : 'normal', letterSpacing: '0.5px', fontFamily: '"Courier New", Courier, monospace' }}>{label}</span>
    </button>
  );
}
