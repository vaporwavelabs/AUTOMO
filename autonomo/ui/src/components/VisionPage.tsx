import { useState, useEffect } from 'react';
import { Eye, Video, Power, AlertTriangle, ScanFace, BoxSelect, Database, Activity, MessageSquare } from 'lucide-react';

export default function VisionPage({ onClose }: { onClose: () => void }) {
  const [isStreaming, setIsStreaming] = useState(false);
  const [modes, setModes] = useState({
    faceTracking: false,
    objectRecognition: false,
    dataCapture: false,
    llmLearn: false,
    negativeFilter: false,
    targetIsolate: false
  });
  const [logs, setLogs] = useState<string[]>([]);
  const [capturedData, setCapturedData] = useState<any[]>([]);
  
  const [viewMode, setViewMode] = useState<'logs' | 'chat' | 'team'>('chat');
  const [chatHistory, setChatHistory] = useState<{sender: string, text: string}[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [teamLog, setTeamLog] = useState<{agent: string, type: string, content: string}[]>([]);
  
  const [trackingPos, setTrackingPos] = useState({ x: 40, y: 30 });
  const [trackingPct, setTrackingPct] = useState('98.4');

  // Animation loop for dynamic facial tracking
  useEffect(() => {
    let trackingInterval: ReturnType<typeof setInterval>;
    if (isStreaming && (modes.faceTracking || modes.targetIsolate)) {
      trackingInterval = setInterval(() => {
        const driftX = (Math.random() - 0.5) * 4;
        const driftY = (Math.random() - 0.5) * 4;
        setTrackingPos(prev => ({
          x: Math.max(20, Math.min(80, prev.x + driftX)),
          y: Math.max(10, Math.min(60, prev.y + driftY))
        }));
        const pct = (97.0 + (Math.random() * 2.9)).toFixed(1);
        setTrackingPct(pct);
      }, 300);
    }
    return () => clearInterval(trackingInterval);
  }, [isStreaming, modes]);
  
  // Auto-scroll the captured data feed
  useEffect(() => {
     const dataFeed = document.getElementById('data-capture-feed');
     if (dataFeed) {
        dataFeed.scrollTop = dataFeed.scrollHeight;
     }
  }, [capturedData]);

  // Simulation of LLM processing and learning from cam feed
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isStreaming && (modes.objectRecognition || modes.faceTracking || modes.llmLearn)) {
      interval = setInterval(() => {
        const insights: string[] = [];
        if (modes.faceTracking) insights.push(`Face detected [ID: ${Math.floor(Math.random() * 1000)}] - Emotion: ${['Neutral', 'Happy', 'Focused', 'Surprised'][Math.floor(Math.random() * 4)]}`);
        if (modes.objectRecognition) insights.push(`Object recognized: ${['Coffee Mug (98%)', 'Keyboard (95%)', 'Monitor (99%)', 'Notebook (85%)'][Math.floor(Math.random() * 4)]}`);
        if (modes.llmLearn) insights.push(`LLM Insight: Subject appears to be working. Adjusting ambient context parameters.`);
        
        if (insights.length > 0) {
          const newLog = `[${new Date().toLocaleTimeString()}] ${insights.join(' | ')}`;
          setLogs(prev => [newLog, ...prev]);
          
          if (modes.dataCapture) {
            setCapturedData(prev => [{ time: new Date().toLocaleTimeString(), data: insights.join(' | ') }, ...prev].slice(0, 50));
          }
        }
      }, 4000);
    }
    return () => clearInterval(interval);
  }, [isStreaming, modes]);

  const toggleStream = async () => {
    try {
      const endpoint = isStreaming ? '/api/vision/stop' : '/api/vision/start';
      const res = await fetch(`http://localhost:4001${endpoint}`, { method: 'POST' });
      const data = await res.json();
      
      if (data.status === 'SUCCESS') {
        setIsStreaming(!isStreaming);
        setLogs(prev => [`[${new Date().toLocaleTimeString()}] ${data.message}`, ...prev]);
        if (!isStreaming) {
          setLogs(prev => [`[${new Date().toLocaleTimeString()}] LLM Initializing webcam protocols...`, ...prev]);
        }
      } else {
        setLogs(prev => [`[${new Date().toLocaleTimeString()}] ERROR: ${data.message}`, ...prev]);
      }
    } catch (err) {
      // Fallback for simulation
      setIsStreaming(!isStreaming);
      const action = !isStreaming ? 'Webcam initialized by LLM' : 'Feed offline';
      setLogs(prev => [`[${new Date().toLocaleTimeString()}] SYSTEM: ${action}`, ...prev]);
    }
  };

  const toggleMode = (mode: keyof typeof modes) => {
    setModes(prev => {
      const newState = { ...prev, [mode]: !prev[mode] };
      setLogs(logs => [`[${new Date().toLocaleTimeString()}] CONFIG: ${mode} set to ${newState[mode] ? 'ACTIVE' : 'INACTIVE'}`, ...logs]);
      return newState;
    });
  };

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 300, backgroundColor: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
      <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', maxWidth: '1200px', backgroundColor: '#0a0a0e', border: '1px solid var(--purple-bright)', position: 'relative', padding: 0, overflow: 'hidden' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: '1rem', right: '1rem', color: 'white', background: 'transparent', border: 'none', fontSize: '1.5rem', cursor: 'pointer', zIndex: 10 }}>✖</button>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          <Eye size={28} color="var(--purple-bright)" />
          <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'white', margin: 0 }}>Vision Engine Control</h2>
          <span style={{ marginLeft: 'auto', marginRight: '2rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            <Activity size={16} color={isStreaming ? 'var(--green-bright)' : 'var(--text-muted)'} />
            STATUS: {isStreaming ? 'ACTIVE' : 'STANDBY'}
          </span>
        </div>

        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
           {/* Left Column: Video Feed & Data Capture */}
           <div style={{ flex: 2, padding: '1.5rem', display: 'flex', flexDirection: 'column', borderRight: '1px solid rgba(255,255,255,0.1)', gap: '1rem' }}>
              <div id="vision-feed-container" style={{ flex: 1, backgroundColor: 'black', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '8px', overflow: 'hidden', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                 {isStreaming ? (
                    <img 
                       src="http://localhost:4001/api/vision/feed" 
                       style={{ 
                          width: '100%', height: '100%', objectFit: 'cover', opacity: 0.8,
                          filter: modes.negativeFilter ? 'invert(1) sepia(1) hue-rotate(80deg) saturate(4)' : 'none',
                          transition: 'filter 0.3s'
                       }} 
                       alt="Vision Feed"
                       onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.parentElement!.innerHTML += '<div style="color:var(--green-bright); font-family:monospace;">[SIMULATED CAMERA FEED]<br/><br/>LLM VISION ANALYSIS ACTIVE...</div>'; }}
                    />
                 ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', color: 'var(--text-muted)' }}>
                       <Video size={48} opacity={0.5} />
                       <span style={{ textTransform: 'uppercase', letterSpacing: '0.1em' }}>Feed Offline</span>
                    </div>
                 )}
                 
                 {/* Overlay UI elements */}
                 <div style={{ position: 'absolute', top: '10px', left: '10px', display: 'flex', gap: '5px', zIndex: 10 }}>
                    <div style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: isStreaming ? 'red' : 'gray', animation: isStreaming ? 'pulse 1.5s infinite' : 'none' }}></div>
                    <span style={{ fontSize: '0.7rem', color: 'white', textTransform: 'uppercase', textShadow: '1px 1px 2px black' }}>{isStreaming ? 'REC' : 'STANDBY'}</span>
                 </div>

                 {/* Fullscreen Button */}
                 <button 
                   onClick={() => {
                      const elem = document.getElementById('vision-feed-container');
                      if (elem) {
                         if (document.fullscreenElement) {
                            document.exitFullscreen();
                         } else {
                            elem.requestFullscreen();
                         }
                      }
                   }}
                   style={{ position: 'absolute', top: '10px', right: '10px', background: 'rgba(0,0,0,0.5)', border: '1px solid var(--purple-bright)', color: 'var(--purple-bright)', cursor: 'pointer', zIndex: 30, borderRadius: '4px', padding: '4px 8px', fontSize: '0.6rem', textTransform: 'uppercase' }}>
                   Full Screen
                 </button>
                 
                 {/* Face Tracking Square Overlay */}
                 {isStreaming && modes.faceTracking && (
                   <div style={{
                     position: 'absolute',
                     top: `${trackingPos.y}%`,
                     left: `${trackingPos.x}%`,
                     width: '180px',
                     height: '180px',
                     border: '2px solid var(--green-bright)',
                     boxShadow: '0 0 10px var(--green-bright), inset 0 0 10px var(--green-bright)',
                     display: 'flex',
                     flexDirection: 'column',
                     justifyContent: 'flex-end',
                     padding: '4px',
                     zIndex: 20,
                     transition: 'top 0.3s ease, left 0.3s ease'
                   }}>
                     <span style={{ backgroundColor: 'rgba(0,0,0,0.6)', color: 'var(--green-bright)', fontSize: '0.65rem', padding: '2px 4px', fontWeight: 'bold' }}>ID: LIL COMPTON</span>
                     <span style={{ backgroundColor: 'rgba(0,0,0,0.6)', color: 'var(--green-bright)', fontSize: '0.65rem', padding: '2px 4px', fontWeight: 'bold' }}>MATCH ACCURACY: {trackingPct}%</span>
                     <span style={{ backgroundColor: 'rgba(0,0,0,0.6)', color: 'var(--green-bright)', fontSize: '0.65rem', padding: '2px 4px', fontWeight: 'bold' }}>TRAITS: RECOGNIZED</span>
                   </div>
                 )}
                 
                 {/* Target Isolate Mode Overlay */}
                 {isStreaming && modes.targetIsolate && (
                   <>
                     {/* Blur Overlay with center mask */}
                     <div style={{
                       position: 'absolute',
                       top: 0, left: 0, right: 0, bottom: 0,
                       backdropFilter: 'blur(8px)',
                       WebkitMaskImage: `radial-gradient(circle at ${trackingPos.x + 10}% ${trackingPos.y + 15}%, transparent 15%, black 35%)`,
                       maskImage: `radial-gradient(circle at ${trackingPos.x + 10}% ${trackingPos.y + 15}%, transparent 15%, black 35%)`,
                       zIndex: 5,
                       transition: 'mask-image 0.3s ease, -webkit-mask-image 0.3s ease'
                     }} />
                     
                     {/* Stick figure mapping */}
                     <div style={{
                       position: 'absolute',
                       top: `${trackingPos.y - 15}%`,
                       left: `${trackingPos.x}%`,
                       width: '20%',
                       height: '60%',
                       zIndex: 25,
                       display: 'flex',
                       flexDirection: 'column',
                       alignItems: 'center',
                       transition: 'top 0.3s ease, left 0.3s ease'
                     }}>
                       {/* Head */}
                       <div style={{ width: '60px', height: '60px', border: '2px solid var(--accent)', borderRadius: '50%', marginBottom: '10px', boxShadow: '0 0 8px var(--accent)' }} />
                       {/* Torso/Spine */}
                       <div style={{ width: '2px', height: '100px', backgroundColor: 'var(--accent)', position: 'relative', boxShadow: '0 0 5px var(--accent)' }}>
                         {/* Shoulders / Arms */}
                         <div style={{ position: 'absolute', top: '10px', left: '-50px', width: '100px', height: '2px', backgroundColor: 'var(--accent)' }} />
                         <div style={{ position: 'absolute', top: '10px', left: '-50px', width: '2px', height: '80px', backgroundColor: 'var(--accent)', transform: 'rotate(15deg)', transformOrigin: 'top' }} />
                         <div style={{ position: 'absolute', top: '10px', right: '-50px', width: '2px', height: '80px', backgroundColor: 'var(--accent)', transform: 'rotate(-15deg)', transformOrigin: 'top' }} />
                         {/* Legs */}
                         <div style={{ position: 'absolute', bottom: 0, left: '-30px', width: '2px', height: '120px', backgroundColor: 'var(--accent)', transform: 'rotate(20deg)', transformOrigin: 'top' }} />
                         <div style={{ position: 'absolute', bottom: 0, right: '-30px', width: '2px', height: '120px', backgroundColor: 'var(--accent)', transform: 'rotate(-20deg)', transformOrigin: 'top' }} />
                       </div>
                       
                       <span style={{ backgroundColor: 'rgba(0,0,0,0.6)', color: 'var(--accent)', fontSize: '0.65rem', padding: '2px 4px', fontWeight: 'bold', marginTop: '130px', textAlign: 'center' }}>
                         SKELETAL MAPPING ACTIVE<br/>BIOMETRIC LOCK
                       </span>
                     </div>
                   </>
                 )}
                 
                 {/* Mode overlays */}
                 <div style={{ position: 'absolute', bottom: '10px', left: '10px', display: 'flex', gap: '0.5rem', zIndex: 10 }}>
                    {modes.faceTracking && <span style={{ background: 'rgba(0,0,0,0.6)', border: '1px solid var(--purple-bright)', color: 'var(--purple-bright)', fontSize: '0.6rem', padding: '2px 6px', borderRadius: '4px' }}>FACE_TRACKING</span>}
                    {modes.objectRecognition && <span style={{ background: 'rgba(0,0,0,0.6)', border: '1px solid var(--accent)', color: 'var(--accent)', fontSize: '0.6rem', padding: '2px 6px', borderRadius: '4px' }}>OBJ_RECOGNITION</span>}
                    {modes.llmLearn && <span style={{ background: 'rgba(0,0,0,0.6)', border: '1px solid var(--green-bright)', color: 'var(--green-bright)', fontSize: '0.6rem', padding: '2px 6px', borderRadius: '4px' }}>LLM_LEARN_ACTIVE</span>}
                 </div>
              </div>

             {/* Captured Data Section */}
             <div style={{ height: '220px', backgroundColor: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', padding: '1rem', display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <Database size={16} color="var(--accent)" />
                  <h3 style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Captured Data to Dataverse</h3>
                </div>
                <div id="data-capture-feed" className="custom-scrollbar" style={{ overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column-reverse' }}>
                   {capturedData.length === 0 ? (
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>No data captured. Enable Data Capture mode.</span>
                   ) : (
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        {capturedData.slice().reverse().map((d, i) => (
                           <div key={i} style={{ fontSize: '0.7rem', fontFamily: 'monospace', color: 'white', borderBottom: '1px solid rgba(255,255,255,0.05)', padding: '0.25rem 0' }}>
                              <span style={{ color: 'var(--accent)', marginRight: '0.5rem' }}>[{d.time}]</span> {d.data}
                           </div>
                        ))}
                      </div>
                   )}
                </div>
             </div>
          </div>

          {/* Right Column: Controls & Logs */}
          <div style={{ flex: 1, padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', backgroundColor: '#050508' }}>
             
             <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <h3 style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Power Control</h3>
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

             <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <h3 style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Analysis Modes</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                   <ModeToggle icon={<ScanFace size={16}/>} label="Face Tracking" active={modes.faceTracking} onClick={() => toggleMode('faceTracking')} />
                   <ModeToggle icon={<BoxSelect size={16}/>} label="Object Recog." active={modes.objectRecognition} onClick={() => toggleMode('objectRecognition')} />
                   <ModeToggle icon={<Eye size={16}/>} label="Green Filter" active={modes.negativeFilter} onClick={() => toggleMode('negativeFilter')} />
                   <ModeToggle icon={<Database size={16}/>} label="Data Capture" active={modes.dataCapture} onClick={() => toggleMode('dataCapture')} />
                   <ModeToggle icon={<ScanFace size={16}/>} label="Target Isolate" active={modes.targetIsolate} onClick={() => toggleMode('targetIsolate')} />
                </div>
             </div>

             <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', flex: 1, overflow: 'hidden' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Model Interaction</h3>
                  <button 
                    onClick={() => {
                      const msg = `[SYSTEM] BROADCAST: Missions halted. All models diverted to user directive. Tools granted: [Search, Code, Webcam, Terminal]`;
                      setChatHistory(prev => [...prev, { sender: 'system', text: msg }]);
                      setLogs(prev => [msg, ...prev]);
                      setTeamLog([
                        { agent: 'Amber Node-28', type: 'code', content: 'def process_cam_feed():\n    import cv2\n    # Captured LATEST WEBCAM OPS\n    return cv2.VideoCapture(0)' },
                        { agent: 'Cipher Ghost', type: 'text', content: 'Terminal search complete. Accessing local webcam stream and applying Ops source codes for tracking.' },
                        { agent: 'Vision Engine Core', type: 'media', content: 'Object Recog Model loaded.' }
                      ]);
                      setViewMode('team');
                    }}
                    style={{ background: 'rgba(255, 50, 50, 0.2)', border: '1px solid #ff6b6b', color: '#ff6b6b', fontSize: '0.65rem', padding: '2px 6px', borderRadius: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', fontWeight: 'bold' }}>
                    <Activity size={12} /> MESSAGE ALL MODELS
                  </button>
                </div>

                <div style={{ display: 'flex', padding: '0.25rem', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', gap: '0.25rem' }}>
                  <button onClick={() => setViewMode('chat')} style={{ flex: 1, padding: '0.25rem', fontSize: '0.7rem', background: viewMode === 'chat' ? 'rgba(168, 85, 247, 0.2)' : 'transparent', color: viewMode === 'chat' ? 'var(--purple-bright)' : 'var(--text-muted)', border: viewMode === 'chat' ? '1px solid var(--purple-bright)' : 'none', borderRadius: '2px', cursor: 'pointer' }}>Vision Chat</button>
                  <button onClick={() => setViewMode('team')} style={{ flex: 1, padding: '0.25rem', fontSize: '0.7rem', background: viewMode === 'team' ? 'rgba(0, 221, 255, 0.2)' : 'transparent', color: viewMode === 'team' ? '#00ddff' : 'var(--text-muted)', border: viewMode === 'team' ? '1px solid #00ddff' : 'none', borderRadius: '2px', cursor: 'pointer' }}>Team Log</button>
                  <button onClick={() => setViewMode('logs')} style={{ flex: 1, padding: '0.25rem', fontSize: '0.7rem', background: viewMode === 'logs' ? 'rgba(67, 223, 107, 0.2)' : 'transparent', color: viewMode === 'logs' ? 'var(--green-bright)' : 'var(--text-muted)', border: viewMode === 'logs' ? '1px solid var(--green-bright)' : 'none', borderRadius: '2px', cursor: 'pointer' }}>System Logs</button>
                </div>

                <div className="custom-scrollbar" style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '4px', padding: '0.75rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                   {viewMode === 'logs' ? (
                     logs.length === 0 ? (
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>Awaiting initialization...</span>
                     ) : (
                        logs.map((log, idx) => (
                           <div key={idx} style={{ fontSize: '0.7rem', color: log.includes('ERROR') ? '#ff6b6b' : log.includes('SYSTEM') ? 'var(--purple-bright)' : log.includes('CONFIG') ? 'var(--accent)' : 'var(--green-bright)', fontFamily: 'monospace', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '0.25rem' }}>
                              {log}
                           </div>
                        ))
                     )
                   ) : viewMode === 'team' ? (
                     <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {teamLog.length === 0 ? (
                           <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontStyle: 'italic', textAlign: 'center', marginTop: '1rem' }}>No team broadcasts active.</span>
                        ) : (
                           teamLog.map((log, idx) => (
                             <div key={idx} style={{ background: 'rgba(0, 221, 255, 0.05)', border: '1px solid rgba(0, 221, 255, 0.2)', padding: '0.75rem', borderRadius: '4px' }}>
                               <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                                  <span style={{ fontSize: '0.7rem', fontWeight: 'bold', color: '#00ddff' }}>[{log.agent}]</span>
                                  <span style={{ fontSize: '0.6rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>{log.type} RESULT</span>
                               </div>
                               {log.type === 'code' ? (
                                  <pre style={{ margin: 0, padding: '0.5rem', background: 'rgba(0,0,0,0.6)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '4px', fontSize: '0.7rem', color: 'var(--green-bright)', overflowX: 'auto' }}>
                                     {log.content}
                                  </pre>
                               ) : log.type === 'media' ? (
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem', background: 'rgba(0,0,0,0.6)', borderRadius: '4px', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                                     <Video size={16} color="var(--purple-bright)" /> {log.content}
                                  </div>
                               ) : (
                                  <div style={{ fontSize: '0.75rem', color: 'white', lineHeight: 1.4 }}>{log.content}</div>
                               )}
                             </div>
                           ))
                        )}
                     </div>
                   ) : (
                     <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '0.5rem' }}>
                        <div className="custom-scrollbar" style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                          {chatHistory.length === 0 ? (
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontStyle: 'italic', textAlign: 'center', marginTop: '1rem' }}>Initiate chat with vision LLM...</span>
                          ) : (
                            chatHistory.map((msg, idx) => (
                              <div key={idx} style={{ alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start', background: msg.sender === 'user' ? 'rgba(168, 85, 247, 0.2)' : msg.sender === 'system' ? 'rgba(255, 50, 50, 0.2)' : 'rgba(255,255,255,0.1)', padding: '0.5rem', borderRadius: '4px', maxWidth: '85%', border: `1px solid ${msg.sender === 'user' ? 'var(--purple-bright)' : msg.sender === 'system' ? '#ff6b6b' : 'rgba(255,255,255,0.2)'}` }}>
                                <span style={{ fontSize: '0.6rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.25rem', textTransform: 'uppercase' }}>{msg.sender}</span>
                                <span style={{ fontSize: '0.75rem', color: 'white', lineHeight: 1.4 }}>{msg.text}</span>
                              </div>
                            ))
                          )}
                        </div>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <input 
                            type="text" 
                            value={chatInput}
                            onChange={(e) => setChatInput(e.target.value)}
                            onKeyDown={(e) => {
                              if(e.key === 'Enter' && chatInput.trim()) {
                                setChatHistory(prev => [...prev, { sender: 'user', text: chatInput }]);
                                setTimeout(() => {
                                  setChatHistory(prev => [...prev, { sender: 'llm', text: `Analyzing visual context for: "${chatInput}". I'm using the webcam feed and available tools to process your request.` }]);
                                }, 1000);
                                setChatInput('');
                              }
                            }}
                            placeholder="Message Vision LLM..." 
                            style={{ flex: 1, background: 'rgba(0,0,0,0.8)', border: '1px solid rgba(255,255,255,0.2)', color: 'white', padding: '0.5rem', borderRadius: '4px', fontSize: '0.75rem' }} 
                          />
                          <button 
                            onClick={() => {
                              if(chatInput.trim()) {
                                setChatHistory(prev => [...prev, { sender: 'user', text: chatInput }]);
                                setTimeout(() => {
                                  setChatHistory(prev => [...prev, { sender: 'llm', text: `Analyzing visual context for: "${chatInput}". I'm using the webcam feed and available tools to process your request.` }]);
                                }, 1000);
                                setChatInput('');
                              }
                            }}
                            style={{ background: 'var(--purple-bright)', border: 'none', color: 'white', padding: '0 0.75rem', borderRadius: '4px', cursor: 'pointer' }}>
                            <MessageSquare size={14} />
                          </button>
                        </div>
                     </div>
                   )}
                </div>
             </div>

             <div style={{ backgroundColor: 'rgba(255, 200, 0, 0.1)', border: '1px solid rgba(255, 200, 0, 0.3)', padding: '0.75rem', borderRadius: '4px', display: 'flex', alignItems: 'flex-start', gap: '0.5rem' }}>
                <AlertTriangle size={16} color="#ffcc00" style={{ flexShrink: 0, marginTop: '2px' }} />
                <span style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.7)', lineHeight: 1.4 }}>
                   Active visual streams with LLM Learning may consume significant VRAM. Ensure Data Capture is synced to Dataverse to preserve context.
                </span>
             </div>

          </div>
        </div>
      </div>
    </div>
  );
}

function ModeToggle({ icon, label, active, onClick }: { icon: any, label: string, active: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      style={{
        display: 'flex', alignItems: 'center', gap: '0.5rem',
        padding: '0.75rem 0.5rem',
        background: active ? 'rgba(168, 85, 247, 0.2)' : 'transparent',
        color: active ? 'var(--purple-bright)' : 'var(--text-muted)',
        border: `1px solid ${active ? 'var(--purple-bright)' : 'rgba(255,255,255,0.1)'}`,
        borderRadius: '4px', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 'bold'
      }}>
      {icon}
      <span>{label}</span>
    </button>
  );
}

