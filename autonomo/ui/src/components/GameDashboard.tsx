import { useState, useEffect, useRef } from 'react';
import { Settings as SettingsIcon, Send, Volume2, Moon, Target, Trash2 } from 'lucide-react';
import MapLevel from './MapLevel';
import MissionsPage from './MissionsPage';
import SpawnProfile from './SpawnProfile';
import DataversePage from './DataversePage';
import ErrorLogPage from './ErrorLogPage';
import PriorityLaunchPage from './PriorityLaunchPage';
import VisionPage from './VisionPage';
import TeamLogsPage from './TeamLogsPage';

const SpawnAvatar = ({ spawn, isLeader = false }: { spawn: any, isLeader?: boolean }) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // If not active, idle, sleeping or observing, reset progress
    if (!spawn || !spawn.current_activity || ['sleeping', 'idle', 'wandering', 'observing', 'spawning'].includes(spawn.current_activity)) {
      setProgress(0);
      return;
    }

    // Since we don't have real progress percentage from backend, we simulate a loading bar based on time
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 98) return 98; // Hold at 98% until task actually changes
        return prev + Math.floor(Math.random() * 8) + 1;
      });
    }, 400);

    return () => clearInterval(interval);
  }, [spawn?.current_activity, spawn?.id]);

  // Reset progress when activity string strictly changes
  useEffect(() => {
    setProgress(0);
  }, [spawn?.current_activity]);

  // Increase the avatar size to be prominent as requested (up to 40% of container)
  const avatarSize = 'clamp(100px, 15vw, 220px)'; 
  const showProgress = spawn?.current_activity && !['sleeping', 'idle', 'wandering', 'observing', 'spawning'].includes(spawn.current_activity);

  return (
    <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      {showProgress && (
        <div style={{ position: 'absolute', top: '-40px', width: '130%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', zIndex: 20 }}>
          <span style={{ fontSize: '0.65rem', color: '#00ddff', textTransform: 'uppercase', whiteSpace: 'nowrap', textShadow: '1px 1px 2px black, -1px -1px 2px black', fontWeight: 'bold' }}>
            {spawn.current_activity.replace(/_/g, ' ')} ({progress}%)
          </span>
          <div style={{ width: '100%', height: '6px', background: 'rgba(0,0,0,0.8)', borderRadius: '3px', overflow: 'hidden', border: '1px solid #333' }}>
            <div style={{ height: '100%', background: 'var(--green-bright)', width: `${progress}%`, transition: 'width 0.3s ease-out' }}></div>
          </div>
        </div>
      )}
      <img src={isLeader ? '/assets/avatars/ghost_2.png' : (spawn.avatar || '/assets/avatars/ghost_4.png')} style={{ width: avatarSize, height: avatarSize, objectFit: 'contain', filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.5))' }} alt={isLeader ? "Leader" : spawn.name} />
      {!isLeader && (
        <span style={{ fontSize: '0.75rem', color: 'white', background: 'rgba(0,0,0,0.8)', padding: '2px 8px', borderRadius: '6px', position: 'absolute', bottom: '-10px', whiteSpace: 'nowrap', zIndex: 10, border: '1px solid var(--glass-border)' }}>{spawn.name}</span>
      )}
      {isLeader && (
        <span style={{ fontSize: '0.75rem', color: 'var(--accent)', background: 'rgba(0,0,0,0.8)', padding: '2px 8px', borderRadius: '6px', position: 'absolute', bottom: '-10px', whiteSpace: 'nowrap', zIndex: 10, border: '1px solid var(--accent)' }}>Lil Compton</span>
      )}
    </div>
  );
};

const TopBarProgress = ({ spawn }: { spawn: any }) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!spawn || !spawn.current_activity || ['sleeping', 'idle', 'wandering', 'observing', 'spawning'].includes(spawn.current_activity)) {
      setProgress(0);
      return;
    }
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 98) return 98;
        return prev + Math.floor(Math.random() * 8) + 1;
      });
    }, 400);
    return () => clearInterval(interval);
  }, [spawn?.current_activity, spawn?.id]);

  useEffect(() => {
    setProgress(0);
  }, [spawn?.current_activity]);

  const showProgress = spawn?.current_activity && !['sleeping', 'idle', 'wandering', 'observing', 'spawning'].includes(spawn.current_activity);

  if (!showProgress) return null;

  return (
    <div className="glass-panel flex-col justify-center gap-1" style={{ padding: '4px 10px', borderRadius: '8px', minWidth: '140px', background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(0, 221, 255, 0.3)' }}>
       <span style={{ fontSize: '0.65rem', color: '#00ddff', textTransform: 'uppercase', whiteSpace: 'nowrap', fontWeight: 'bold' }}>
          {spawn.name}: {spawn.current_activity.replace(/_/g, ' ')} ({progress}%)
       </span>
       <div style={{ width: '100%', height: '4px', background: 'rgba(0,0,0,0.8)', borderRadius: '2px', overflow: 'hidden' }}>
          <div style={{ height: '100%', background: 'var(--green-bright)', width: `${progress}%`, transition: 'width 0.3s ease-out' }}></div>
       </div>
    </div>
  );
};

export default function GameDashboard({ onNavigate }: { onNavigate: (view: 'HOME' | 'NEW_SPAWN' | 'LAUNCH' | 'MAP') => void }) {
  const [chatInput, setChatInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [messages, setMessages] = useState<any[]>([]);
  const [activeSpawns, setActiveSpawns] = useState<any[]>([]);
  const [selectedSpawns] = useState<string[]>([]);
  const [isMapMode, setIsMapMode] = useState(false);
  const [activeDashboardOverlay, setActiveDashboardOverlay] = useState<string | null>(null);
  const [selectedReport, setSelectedReport] = useState<string | null>(null);
  const [topicFocus, setTopicFocus] = useState<string>('');
  const [isTopicFocusActive, setIsTopicFocusActive] = useState<boolean>(false);
  const [chatTarget, setChatTarget] = useState<string>('Crew Leader');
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

      if (targets.includes('ALL')) {
         setMessages(prev => [...prev, {
            id: Date.now() + 1,
            sender: 'System Broadcast',
            text: '[SYSTEM] Orchestrating 7-Agent Team Report. This will take 5-15 minutes to complete across the Clearnet and Tor. Please stand by...',
            time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
            avatar: '/assets/avatars/ghost_4.png'
         }]);
      }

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
        <div className="flex gap-2 flex-wrap items-center overflow-y-auto custom-scrollbar" style={{ maxHeight: '50px', maxWidth: '50%' }}>
           {activeSpawns.map(spawn => (
             <TopBarProgress key={spawn.id} spawn={spawn} />
           ))}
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
         <NavButton icon="📜" label="Team Logs" onClick={() => setActiveDashboardOverlay('teamLogs')} />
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

      <div className="main-area flex-col gap-3 custom-scrollbar" style={{ overflowY: 'auto', overflowX: 'hidden', display: 'flex', flex: 1, minHeight: 0, paddingRight: '5px' }}>
         {isMapMode ? (
            <div className="glass-panel flex items-center justify-center overflow-hidden" style={{ padding: 0, width: '100%', height: '100%', position: 'relative' }}>
              <MapLevel onBack={() => setIsMapMode(false)} />
            </div>
         ) : (
            <>
              <div className="glass-panel flex-col" style={{ flex: 1, padding: 0, position: 'relative', overflow: 'hidden', minHeight: '350px' }}>
                  <div style={{ position: 'absolute', top: '15px', left: '15px', background: 'rgba(0,0,0,0.6)', padding: '5px 15px', borderRadius: '8px', fontWeight: 'bold', zIndex: 10 }}>The Block <span style={{ color: 'var(--accent)', marginLeft: '10px', fontSize: '0.8rem' }}>👑 Power: 18,420</span></div>
                  <div style={{ position: 'absolute', inset: 0, background: 'url(/assets/pure_alleyway.png) center/100% 100% no-repeat', opacity: 1 }}></div>
                  <div className="custom-scrollbar" style={{ position: 'relative', display: 'flex', alignItems: 'flex-end', height: '100%', paddingBottom: '70px', zIndex: 5, overflowX: 'auto', paddingLeft: '20px', paddingRight: '20px', width: '100%' }}>
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-end', margin: '0 auto', minWidth: 'min-content' }}>
                        {/* Avatars inside the alleyway */}
                        <div style={{ position: 'relative', top: '10px', flexShrink: 0 }}>
                           <SpawnAvatar spawn={{}} isLeader={true} />
                        </div>
                        {activeSpawns.map((spawn, idx) => (
                          <div key={spawn.id} style={{ position: 'relative', top: idx % 2 === 0 ? '-15px' : '15px', flexShrink: 0, transition: 'transform 0.3s' }} className="hover:scale-105">
                             <SpawnAvatar spawn={spawn} isLeader={false} />
                          </div>
                        ))}
                      </div>
                  </div>
                  <div style={{ position: 'absolute', bottom: '15px', left: '0', right: '0', display: 'flex', justifyContent: 'center', gap: '15px', zIndex: 10 }}>
                     <button className="btn transition-transform hover:scale-105" onClick={() => {}} style={{ background: 'rgba(0,0,0,0.6)', color: 'var(--text-primary)', padding: '10px 30px', fontWeight: 'bold', letterSpacing: '1px', fontSize: '1rem', border: '1px solid var(--glass-border)', display: 'flex', alignItems: 'center', gap: '8px' }}><span style={{fontSize: '1.2rem'}}>👥</span> Edit Party</button>
                     <button className="btn transition-transform hover:scale-105" onClick={() => setIsMapMode(true)} style={{ background: 'var(--accent)', color: 'black', padding: '10px 30px', fontWeight: 'bold', letterSpacing: '1px', fontSize: '1rem', border: '2px solid #fff', display: 'flex', alignItems: 'center', gap: '8px' }}><span style={{fontSize: '1.2rem'}}>⚔️</span> Start Mission</button>
                  </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '10px', minHeight: '180px' }}>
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
                  
                  {/* Team Logs Row */}
                  <div className="glass-panel flex-col w-full h-full cursor-pointer hover:bg-black/80 transition-colors" onClick={() => setActiveDashboardOverlay('teamLogs')} style={{ background: 'rgba(0,0,0,0.6)', padding: '15px 20px', borderRadius: '12px', boxSizing: 'border-box' }}>
                    <div className="flex justify-between items-center mb-3">
                      <h3 style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-primary)' }}>Team Logs</h3>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Mission Results</span>
                    </div>
                    <div className="flex-col gap-2 custom-scrollbar" style={{ overflowY: 'auto', flex: 1, paddingRight: '5px' }}>
                      {(() => {
                        const logs = activeSpawns.flatMap(s => {
                          try {
                            const reps = JSON.parse(s.reports || '[]');
                            return reps.map((r: any) => ({ ...r, agentName: s.name }));
                          } catch { return []; }
                        }).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0, 3);
                        
                        if (logs.length === 0) {
                          return <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center', marginTop: '10px' }}>No completed missions.</div>;
                        }

                        return logs.map((log: any, i: number) => (
                          <div key={i} className="flex justify-between items-center w-full" style={{ fontSize: '0.8rem', background: 'rgba(255,255,255,0.05)', padding: '6px', borderRadius: '4px' }}>
                            <div className="flex items-center gap-2" style={{ maxWidth: '75%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                               <span style={{fontSize:'1.2rem'}}>📝</span> 
                               <span title={log.mission}>{log.mission}</span>
                            </div>
                            <span style={{color:'var(--text-muted)', fontSize: '0.65rem'}}>{log.agentName}</span>
                          </div>
                        ));
                      })()}
                    </div>
                    <button className="btn w-full mt-auto" style={{ background: 'rgba(255,255,255,0.05)', fontSize: '0.8rem', padding: '8px', border: '1px solid var(--glass-border)' }}>View All Team Logs &gt;</button>
                  </div>

                  {/* Party Roster Row */}
                  <div className="glass-panel flex-col w-full h-full" style={{ background: 'rgba(0,0,0,0.6)', padding: '15px 20px', borderRadius: '12px', boxSizing: 'border-box' }}>
                    <div className="flex justify-between items-center mb-3">
                      <h3 style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-primary)' }}>Party Roster</h3>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{activeSpawns.length} Online</span>
                    </div>
                    <div className="custom-scrollbar" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(65px, 1fr))', gap: '8px', overflowY: 'auto', flex: 1, paddingRight: '4px', minHeight: '120px' }}>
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
                    <div className="mt-auto" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                       <div style={{ background: 'rgba(255,255,255,0.05)', fontSize: '0.8rem', padding: '8px', border: '1px solid var(--glass-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', borderRadius: '4px' }}>
                          <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--text-muted)' }}>CHAT WITH:</span>
                          <div style={{ display: 'flex', gap: '5px' }}>
                             {activeSpawns.slice(0, 6).map(spawn => (
                                <img key={spawn.id} src={spawn.avatar || '/assets/avatars/ghost_4.png'} width={20} height={20} style={{ cursor: 'pointer', borderRadius: '4px', border: chatTarget === spawn.name ? '1px solid var(--green-bright)' : '1px solid transparent', transition: 'border 0.2s', objectFit: 'contain', background: 'rgba(0,0,0,0.5)' }} onClick={(e) => { e.stopPropagation(); setChatTarget(spawn.name); }} title={`Chat with ${spawn.name}`} />
                             ))}
                          </div>
                       </div>
                       <button 
                          onClick={async (e) => {
                             e.stopPropagation();
                             setChatTarget('ALL');
                             setMessages(prev => [...prev, {
                                id: Date.now(),
                                sender: 'System Broadcast',
                                text: '[SYSTEM] BROADCAST: Missions halted. All models diverted to prioritize user query. Generate Team Log Report immediately. Tools granted: [Search, Code, Webcam, Terminal]',
                                time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
                                avatar: '/assets/avatars/ghost_4.png'
                             }]);
                             await fetch('http://localhost:4001/api/priority_mode/toggle', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ enabled: true })
                             });
                          }}
                          style={{ background: 'rgba(255, 50, 50, 0.2)', border: '1px solid #ff6b6b', color: '#ff6b6b', fontSize: '0.7rem', padding: '6px', borderRadius: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem', fontWeight: 'bold', width: '100%', transition: 'background 0.2s' }}>
                          <Target size={12} /> MESSAGE ALL MODELS
                       </button>
                       {chatTarget === 'ALL' && (
                          <button 
                             onClick={async (e) => {
                                e.stopPropagation();
                                await fetch('http://localhost:4001/api/priority_mode/toggle', {
                                   method: 'POST',
                                   headers: { 'Content-Type': 'application/json' },
                                   body: JSON.stringify({ enabled: false })
                                });
                                setChatTarget('Crew Leader');
                                setMessages(prev => [...prev, {
                                   id: Date.now(),
                                   sender: 'System Broadcast',
                                   text: '[SYSTEM] BROADCAST: Approval granted. Active agents released to resume background tasks.',
                                   time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
                                   avatar: '/assets/avatars/ghost_4.png'
                                }]);
                             }}
                             style={{ background: 'rgba(50, 255, 50, 0.2)', border: '1px solid #6bff6b', color: '#6bff6b', fontSize: '0.7rem', padding: '6px', borderRadius: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem', fontWeight: 'bold', width: '100%', transition: 'background 0.2s' }}>
                             🟢 RELEASE AGENTS
                          </button>
                       )}
                       <div style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
                          <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--text-muted)' }}>TOPIC FOCUS OVERRIDE:</span>
                          <input 
                            type="text" 
                            value={topicFocus} 
                            onChange={e => setTopicFocus(e.target.value)} 
                            placeholder="e.g. quantum computing" 
                            disabled={isTopicFocusActive}
                            style={{ background: 'rgba(0,0,0,0.5)', border: '1px solid var(--glass-border)', color: 'white', padding: '4px 8px', borderRadius: '4px', fontSize: '0.8rem' }}
                          />
                          <div className="flex gap-2 w-full mt-1">
                            <button 
                               onClick={async (e) => {
                                  e.stopPropagation();
                                  const newStatus = !isTopicFocusActive;
                                  setIsTopicFocusActive(newStatus);
                                  await fetch('http://localhost:4001/api/topic_focus', {
                                     method: 'POST',
                                     headers: { 'Content-Type': 'application/json' },
                                     body: JSON.stringify({ enabled: newStatus, topic: topicFocus })
                                  });
                               }}
                               style={{ flex: 1, background: isTopicFocusActive ? 'rgba(50, 255, 50, 0.2)' : 'rgba(255, 255, 255, 0.1)', border: isTopicFocusActive ? '1px solid #6bff6b' : '1px solid var(--glass-border)', color: isTopicFocusActive ? '#6bff6b' : 'white', fontSize: '0.7rem', padding: '6px', borderRadius: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem', fontWeight: 'bold', transition: 'background 0.2s' }}>
                               {isTopicFocusActive ? '🟢 TOPIC FOCUS ACTIVE' : '⚪ SET TOPIC FOCUS'}
                            </button>
                            {isTopicFocusActive && (
                               <button 
                                  onClick={(e) => {
                                     e.stopPropagation();
                                     // Provide direct user feedback that override is running
                                     setMessages(prev => [...prev, {
                                        id: Date.now(),
                                        sender: 'System Command',
                                        text: `[SYSTEM] EXECUTING TOPIC OVERRIDE: Agents are now prioritizing deep research on '${topicFocus}'. Reports will populate automatically upon completion.`,
                                        time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
                                        avatar: '/assets/avatars/ghost_4.png'
                                     }]);
                                  }}
                                  style={{ background: 'var(--purple-bright)', border: '1px solid var(--purple-bright)', color: 'white', fontSize: '0.7rem', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', transition: 'background 0.2s' }}>
                                  ▶ RUN OVERRIDE
                               </button>
                            )}
                          </div>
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
                        {m.text.includes('[TEAM REPORT GENERATED]') ? (
                           <div 
                             onClick={() => setSelectedReport(m.text)}
                             className="hover:bg-white/10 p-2 rounded transition-colors"
                             style={{ cursor: 'pointer', color: '#6bff6b', fontWeight: 'bold', border: '1px dashed #6bff6b', textAlign: 'center' }}
                           >
                              📄 [TEAM REPORT GENERATED] - Click to View Full Screen
                           </div>
                        ) : (
                           m.text
                        )}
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
              placeholder={isTyping ? `Team is processing... (you can still type and send)` : `Message ${chatTarget === 'ALL' ? 'LLM Team...' : chatTarget + '...'}`} 
              style={{ flex: 1, borderRadius: '8px', background: 'rgba(0,0,0,0.5)', padding: '12px', border: '1px solid var(--glass-border)', color: 'white' }} 
            />
            <button className="btn" onClick={handleSend} style={{ padding: '0 20px', background: 'var(--purple-bright)', borderColor: 'var(--purple-bright)' }}><Send size={18} color="white" /></button>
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
      {activeDashboardOverlay === 'teamLogs' && (
        <TeamLogsPage spawns={activeSpawns} onClose={() => setActiveDashboardOverlay(null)} />
      )}

      {selectedReport && (
        <div className="flex items-center justify-center" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 9999, background: 'rgba(0,0,0,0.85)', padding: '32px' }}>
          <div className="flex-col relative custom-scrollbar" style={{ background: 'black', border: '1px solid #a855f7', borderRadius: '4px', padding: '24px', width: '100%', height: '100%', maxWidth: '1152px', maxHeight: '90vh' }}>
            <button onClick={() => setSelectedReport(null)} style={{ position: 'absolute', top: '16px', right: '16px', color: 'white', fontSize: '1.5rem', fontWeight: 'bold', cursor: 'pointer', background: 'transparent', border: 'none' }}>×</button>
            <h2 style={{ fontSize: '1.5rem', color: '#c084fc', marginBottom: '16px', borderBottom: '1px solid #581c87', paddingBottom: '8px' }}>📄 Autonomo Team Report</h2>
            <div className="custom-scrollbar" style={{ flex: 1, overflowY: 'auto', whiteSpace: 'pre-wrap', fontSize: '0.95rem', color: '#e5e7eb', padding: '16px', background: '#0a0a0a', borderRadius: '4px', border: '1px solid #1f2937' }}>
               {selectedReport}
            </div>
          </div>
        </div>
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
