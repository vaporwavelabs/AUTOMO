import { useState, useEffect, useRef } from 'react';
import { ZoomIn, ZoomOut, Maximize, Target as TargetIcon, Camera, Wrench, Coffee, Plug, Box, Globe, TestTube, Zap } from 'lucide-react';

const MAP_WIDTH = 1024;
const MAP_HEIGHT = 576;
const MAP_CENTER_X = MAP_WIDTH / 2;
const MAP_CENTER_Y = MAP_HEIGHT / 2;

interface WalkableZone {
  x: number; y: number; radiusX: number; radiusY: number;
}

const roomWalkableZones: Record<string, WalkableZone[]> = {
  tools: [{ x: 145, y: 115, radiusX: 28, radiusY: 18 }],
  web_cam: [{ x: 385, y: 105, radiusX: 32, radiusY: 20 }],
  internet: [{ x: 785, y: 115, radiusX: 35, radiusY: 22 }],
  memory_vault: [{ x: 925, y: 95, radiusX: 25, radiusY: 18 }],
  custom_plugin: [{ x: 135, y: 265, radiusX: 30, radiusY: 22 }],
  tech_showcase: [
    { x: 510, y: 275, radiusX: 65, radiusY: 40 },
    { x: 455, y: 305, radiusX: 28, radiusY: 22 },
    { x: 565, y: 300, radiusX: 28, radiusY: 22 },
  ],
  sand_box: [{ x: 875, y: 295, radiusX: 45, radiusY: 30 }],
  bedroom: [{ x: 875, y: 430, radiusX: 40, radiusY: 25 }], // Bedroom added below sandbox
  lab_lounge: [
    { x: 455, y: 418, radiusX: 50, radiusY: 26 },
    { x: 565, y: 425, radiusX: 55, radiusY: 28 },
    { x: 510, y: 392, radiusX: 38, radiusY: 18 },
  ],
  network: [{ x: 165, y: 475, radiusX: 28, radiusY: 20 }],
  research_develop: [{ x: 95, y: 405, radiusX: 25, radiusY: 18 }],
  experiment_analyze: [{ x: 855, y: 465, radiusX: 32, radiusY: 22 }],
  main_room: [{ x: 510, y: 305, radiusX: 80, radiusY: 50 }],
  central_hub: [{ x: 510, y: 305, radiusX: 80, radiusY: 50 }],
};

function getAgentWalkableZone(room: string, agentId: string): WalkableZone {
  const zones = roomWalkableZones[room] || roomWalkableZones.central_hub;
  if (zones.length === 0) return { x: 510, y: 288, radiusX: 40, radiusY: 30 };
  let hash = 0;
  for (let i = 0; i < agentId.length; i++) hash = agentId.charCodeAt(i) + ((hash << 5) - hash);
  const idx = Math.abs(hash) % zones.length;
  return zones[idx];
}

export default function MapLevel({ onBack }: { onBack: () => void }) {
  const [agents, setAgents] = useState<any[]>([]);
  const [zoom, setZoom] = useState(1);
  const [focusMode, setFocusMode] = useState(true);
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [hoveredAgentId, setHoveredAgentId] = useState<string | null>(null);
  const [activeOverlay, setActiveOverlay] = useState<string | null>(null);
  const [showDebugZones, setShowDebugZones] = useState(false);
  const [newsArticles, setNewsArticles] = useState<any[]>([]);
  const [isFetchingNews, setIsFetchingNews] = useState(false);

  // Experimentation State
  const [sourceFiles, setSourceFiles] = useState<any[]>([]);
  const [pendingEdits, setPendingEdits] = useState<any>({});
  const [selectedCode, setSelectedCode] = useState<string>('');
  
  const mapRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerSize, setContainerSize] = useState({ width: 800, height: 600 });

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver(entries => {
      for (let entry of entries) {
        setContainerSize({ width: entry.contentRect.width, height: entry.contentRect.height });
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (activeOverlay === 'lab_lounge') {
      setIsFetchingNews(true);
      fetch('https://hn.algolia.com/api/v1/search_by_date?query=AI%20OR%20LLM%20OR%20GPT&tags=story&hitsPerPage=7')
        .then(res => res.json())
        .then(data => {
          setNewsArticles(data.hits || []);
          setIsFetchingNews(false);
        })
        .catch(err => {
          console.error("Failed to fetch news", err);
          setIsFetchingNews(false);
        });
    } else if (activeOverlay === 'custom_plugin') {
      fetch('http://localhost:4001/api/experiment/source_files')
        .then(r => r.json())
        .then(d => setSourceFiles(d.files || []))
        .catch(console.error);
        
      fetch('http://localhost:4001/api/experiment/pending_edits')
        .then(r => r.json())
        .then(d => setPendingEdits(d.edits || {}))
        .catch(console.error);
    }
  }, [activeOverlay]);

  useEffect(() => {
    const fetchAgents = async () => {
      try {
        const res = await fetch('http://localhost:4001/api/spawns');
        if (res.ok) {
          const data = await res.json();
          const activeAgents = data.spawns.filter((a: any) => a.status === 'ACTIVE');
          setAgents(activeAgents);
          if (activeAgents.length > 0 && !selectedAgentId) {
            setSelectedAgentId(activeAgents[0].id);
          }
        }
      } catch (err) {
        console.error("Failed to fetch agents", err);
      }
    };

    fetchAgents();
    const interval = setInterval(fetchAgents, 2000);
    return () => clearInterval(interval);
  }, [selectedAgentId]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable fullscreen: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  };

  const getAgentCoords = (agent: any) => {
    const activity = (agent.current_activity || '').toLowerCase();
    const thought = (agent.latest_thought || '').toLowerCase();
    const intent = activity + " " + thought;
    
    let currentRoom = agent.current_room || 'main_room';

    // Autonomous Pathfinding: Move agents based on their real-time state/thoughts
    if (intent.includes('sleep') || intent.includes('rest') || intent.includes('bed')) {
       currentRoom = 'bedroom';
    } else if (intent.includes('internet') || intent.includes('web') || intent.includes('comput') || intent.includes('search') || intent.includes('browse')) {
       currentRoom = 'internet';
    } else if (intent.includes('debat') || intent.includes('collab') || intent.includes('discuss') || intent.includes('news') || intent.includes('lounge')) {
       currentRoom = 'lab_lounge';
    } else if (intent.includes('vision') || intent.includes('camera') || intent.includes('webcam') || intent.includes('optic')) {
       currentRoom = 'web_cam';
    } else if (intent.includes('code') || intent.includes('plugin') || intent.includes('script') || intent.includes('program')) {
       currentRoom = 'custom_plugin';
    } else if (intent.includes('test') || intent.includes('sandbox')) {
       currentRoom = 'sand_box';
    } else if (intent.includes('tool') || intent.includes('benchmark')) {
       currentRoom = 'tools';
    }

    const zone = getAgentWalkableZone(currentRoom, agent.id);

    let hash = 0;
    for (let i = 0; i < agent.id.length; i++) {
      hash = agent.id.charCodeAt(i) + ((hash << 5) - hash);
    }

    const nx = ((hash >> 3) % 2000 - 1000) / 1000;
    const ny = ((hash >> 11) % 2000 - 1000) / 1000;

    const jitterX = nx * zone.radiusX;
    const jitterY = ny * zone.radiusY;

    const x = Math.max(35, Math.min(MAP_WIDTH - 35, zone.x + jitterX));
    const y = Math.max(35, Math.min(MAP_HEIGHT - 35, zone.y + jitterY));

    return { x, y, currentRoom, zone };
  };
  const baseScale = Math.min(containerSize.width / MAP_WIDTH, containerSize.height / MAP_HEIGHT) * 0.95 || 1;
  let tx = 0, ty = 0, originX = MAP_CENTER_X, originY = MAP_CENTER_Y;
  
  if (focusMode && selectedAgentId) {
     const selectedAgent = agents.find(a => a.id === selectedAgentId);
     if (selectedAgent) {
        const { x: focusX, y: focusY } = getAgentCoords(selectedAgent);
        tx = MAP_CENTER_X - focusX;
        ty = MAP_CENTER_Y - focusY;
        originX = focusX;
        originY = focusY;
     }
  }

  const renderPOIOverlay = () => {
    if (!activeOverlay) return null;

    return (
      <div className="glass-panel flex-col h-full overflow-y-auto custom-scrollbar" style={{ width: '350px', borderRadius: 0, border: 'none', borderRight: '1px solid var(--glass-highlight)', padding: '20px', flexShrink: 0, zIndex: 10, background: 'rgba(23, 21, 39, 0.95)' }}>
        <div className="flex justify-between items-center mb-4 pb-2 border-b border-white/10">
           <span className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest">Active Node</span>
           <button onClick={() => setActiveOverlay(null)} className="text-muted hover:text-white" style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '1rem' }}>✖</button>
        </div>
          
        {activeOverlay === 'lab_lounge' && (
          <div className="flex-col gap-4">
             <div className="w-full bg-[var(--purple-bright)] text-black p-3 flex-col gap-2 font-bold rounded">
               <div className="flex items-center gap-2 text-sm tracking-widest uppercase"><Coffee size={18} /> LAB HQ</div>
               <div className="animate-pulse flex items-center gap-2 text-xs"><span className="w-2 h-2 bg-red-500 rounded-full inline-block"></span> LIVE BROADCAST</div>
             </div>

             <div className="flex-col gap-2">
                <h3 className="text-[var(--accent)] mt-0 mb-1 text-xs tracking-widest uppercase">Global Intercepts</h3>
                <div className="flex-col gap-3 max-h-[250px] overflow-y-auto custom-scrollbar pr-2">
                   {isFetchingNews ? (
                      <div className="flex-col items-center justify-center py-6 gap-2 text-muted animate-pulse">
                         <Globe size={24} className="text-[var(--purple-bright)]" />
                         <span className="text-xs text-center">Scanning Networks...</span>
                      </div>
                   ) : (
                      newsArticles.map((article: any, idx: number) => (
                         <div key={idx} className="bg-[#0a0a0a] border border-white/10 p-3 hover:border-[var(--green-bright)] transition-colors group cursor-pointer relative overflow-hidden">
                            <div className="absolute top-0 left-0 w-1 h-full bg-[var(--green-bright)] opacity-0 group-hover:opacity-100 transition-opacity"></div>
                            <div className="text-[var(--green-bright)] text-[0.8rem] font-bold mb-1 leading-tight">{article.title}</div>
                            <div className="text-muted text-[0.65rem] flex justify-between uppercase tracking-wider font-mono">
                               <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{article.url ? new URL(article.url).hostname.replace('www.', '') : 'HN'}</span>
                            </div>
                         </div>
                      ))
                   )}
                </div>
             </div>

             <div className="flex-col gap-2 mt-2 pt-4 border-t border-white/10">
                <div className="text-[var(--green-bright)] text-xs font-bold uppercase tracking-widest flex items-center gap-2"><TargetIcon size={14} /> Spawn Directives</div>
                <p className="text-[0.7rem] text-muted leading-relaxed p-2 bg-[#050505] border border-white/5 rounded">
                   Spawns monitor this frequency. They will autonomously integrate these incoming tools.
                </p>
                <textarea 
                   placeholder="e.g. 'Prioritize analyzing...'" 
                   className="bg-[#050505] border border-[var(--purple-bright)] text-white p-2 text-[0.75rem] h-[80px] resize-none focus:outline-none focus:border-[var(--green-bright)] transition-colors font-mono mt-2 w-full"
                />
                <button className="btn bg-[var(--green-bright)] text-black font-bold uppercase tracking-widest text-xs p-2 mt-1 w-full" onClick={() => setActiveOverlay(null)}>Broadcast Directive</button>
             </div>
          </div>
        )}

        {activeOverlay === 'custom_plugin' && (
          <div className="flex-col gap-4">
            <h2 className="flex items-center gap-2 text-[var(--green-bright)] mt-0 text-sm"><Plug size={18} /> Experimentation Room</h2>
            <p className="text-[0.65rem] text-muted">Spawns can view and propose edits to source code here. You must approve them.</p>
            
            {/* Pending Edits Section */}
            {Object.keys(pendingEdits).length > 0 && (
              <div className="flex-col gap-2 p-2 border border-red-500 bg-red-900/20 rounded">
                <span className="text-[0.7rem] text-red-500 font-bold tracking-widest uppercase">⚠️ Pending Agent Edit</span>
                {Object.entries(pendingEdits).map(([id, edit]: [string, any]) => (
                  <div key={id} className="flex-col gap-2 p-2 bg-black/60 rounded">
                    <span className="text-xs text-white break-all">{edit.file_path}</span>
                    <div className="flex gap-2 mt-1">
                      <button className="btn bg-green-500 text-black text-[0.65rem] py-1 px-2" onClick={async () => {
                        await fetch(`http://localhost:4001/api/experiment/approve_edit/${id}`, { method: 'POST' });
                        setActiveOverlay(null);
                      }}>Approve Edit</button>
                      <button className="btn bg-red-500 text-white text-[0.65rem] py-1 px-2" onClick={async () => {
                        await fetch(`http://localhost:4001/api/experiment/reject_edit/${id}`, { method: 'DELETE' });
                        setActiveOverlay(null);
                      }}>Reject</button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex-col gap-2 max-h-[150px] overflow-y-auto custom-scrollbar">
               <span className="text-[0.7rem] text-[var(--green-bright)] uppercase tracking-widest">Available Files</span>
               {sourceFiles.map((f, i) => (
                 <button key={i} className="btn text-left text-[0.7rem] bg-black/40 border border-white/10 p-2 hover:border-[var(--green-bright)]" onClick={async () => {
                   const res = await fetch(`http://localhost:4001/api/experiment/source_code?file_path=${encodeURIComponent(f.path)}`);
                   const data = await res.json();
                   if (data.status === 'SUCCESS') setSelectedCode(data.content);
                 }}>
                   {f.name}
                 </button>
               ))}
            </div>
            
            {selectedCode && (
              <div className="p-2 bg-black/80 border border-white/20 rounded mt-2">
                 <textarea value={selectedCode} readOnly className="w-full h-[150px] bg-transparent text-[0.6rem] text-muted font-mono custom-scrollbar resize-none outline-none" />
              </div>
            )}
            
            <button className="btn w-full flex items-center justify-center gap-2 text-xs py-2 mt-2" onClick={() => setActiveOverlay(null)}>
               <TestTube size={14} /> Close Sandbox
            </button>
          </div>
        )}

        {activeOverlay === 'internet' && (
          <div className="flex-col gap-4">
            <h2 className="flex items-center gap-2 text-[#00c8ff] mt-0 text-sm"><Globe size={18} /> Internet Discovery</h2>
            <div className="flex-col gap-2">
               <button className="w-full btn bg-black/60 flex items-center justify-center gap-2 p-2 border border-white/20 text-xs hover:bg-[var(--surface-color)]"><img src="/assets/github-mark-white.svg" width={14} style={{ filter: 'invert(1)' }} onError={(e) => e.currentTarget.style.display = 'none'} /> GitHub</button>
               <button className="w-full btn bg-black/60 flex items-center justify-center gap-2 p-2 border border-white/20 text-xs hover:bg-[var(--surface-color)]">🤗 Hugging Face</button>
               <button className="w-full btn bg-black/60 flex items-center justify-center gap-2 p-2 border border-white/20 text-xs hover:bg-[var(--surface-color)]">🌐 Web Search</button>
            </div>
            <div className="p-3 bg-black/40 border border-white/10 rounded text-[0.65rem] text-muted font-mono h-[100px] overflow-hidden relative mt-2">
               <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent z-10" />
               &gt; Agent accessed github.com...<br/>
               &gt; Scraping metrics...<br/>
            </div>
          </div>
        )}

        {activeOverlay === 'web_cam' && (
          <div className="flex-col gap-4">
            <h2 className="flex items-center gap-2 text-[var(--accent)] mt-0 text-sm border-b border-white/20 pb-2"><Camera size={18} /> Vision Protocol</h2>
            <div className="w-full aspect-video bg-[#050505] flex items-center justify-center border border-[var(--glass-border)] rounded relative overflow-hidden">
               <div className="absolute inset-0 flex items-center justify-center"><Camera size={32} className="text-white/10" /></div>
               <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPjxyZWN0IHdpZHRoPSI0IiBoZWlnaHQ9IjQiIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSIvPjwvc3ZnPg==')] opacity-50" />
               <span className="absolute top-2 left-2 text-[0.65rem] text-red-500 font-bold bg-black/50 px-1.5 rounded flex items-center gap-1"><div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" /> REC</span>
            </div>
            <div className="flex-col gap-2">
               <button className="btn text-[0.65rem] py-1.5">Extract Frame Data</button>
               <button className="btn text-[0.65rem] py-1.5">Refine Optical Weights</button>
            </div>
            <div className="flex-col gap-1 mt-2">
               <span className="text-[0.65rem] font-bold text-white uppercase tracking-widest border-b border-white/10 pb-1">IP Configurator</span>
               <input type="text" placeholder="rtsp://..." className="w-full bg-black/80 border border-[var(--purple-bright)] p-1.5 text-[0.65rem] text-[var(--green-bright)] rounded font-mono" />
               <button className="btn text-[0.65rem] w-full py-1.5 bg-[var(--purple-bright)] mt-1">Access Stream</button>
            </div>
          </div>
        )}

        {activeOverlay === 'tools' && (
          <div className="flex-col gap-4">
            <h2 className="flex items-center gap-2 text-[#ff9d00] mt-0 text-sm"><Wrench size={18} /> Tool Bench</h2>
            <div className="flex-col gap-2">
               <div className="flex justify-between items-center bg-black/40 p-2 rounded border border-white/10">
                  <span className="text-xs text-white">Chrono Engine</span>
                  <span className="text-[0.65rem] text-[var(--green-bright)]">Stable</span>
               </div>
               <div className="flex justify-between items-center bg-black/40 p-2 rounded border border-white/10">
                  <span className="text-xs text-white">API Sync</span>
                  <span className="text-[0.65rem] text-[var(--green-bright)]">Operational</span>
               </div>
            </div>
            <button className="btn bg-[#ff9d00] text-black text-xs py-2 mt-2" onClick={() => setActiveOverlay(null)}>Run Diagnostic</button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex relative bg-black overflow-hidden flex-col" style={{ width: '100%', height: '100%', position: 'relative' }}>
      <div className="flex flex-row w-full h-full" style={{ flex: 1, minHeight: 0, overflow: 'hidden', display: 'flex' }}>
        {renderPOIOverlay()}
        <div ref={containerRef} className="map-container overflow-hidden flex items-center justify-center" style={{ flex: 1, minHeight: 0, position: 'relative', height: '100%' }}>
        <div
          ref={mapRef}
          className="absolute"
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            marginLeft: `-${MAP_WIDTH / 2}px`,
            marginTop: `-${MAP_HEIGHT / 2}px`,
            width: `${MAP_WIDTH}px`,
            height: `${MAP_HEIGHT}px`,
            backgroundImage: 'url(/assets/lab_map.png)',
            backgroundSize: '100% 100%',
            backgroundRepeat: 'no-repeat',
            backgroundPosition: 'center',
            transform: `translate(${tx}px, ${ty}px) scale(${zoom * baseScale})`,
            transition: 'transform 0.5s ease-out, transform-origin 0.5s ease-out',
            transformOrigin: `${originX}px ${originY}px`,
            boxShadow: '0 0 30px rgba(0, 200, 255, 0.15)',
            border: '1px solid rgba(0, 200, 255, 0.3)'
          }}
        >
          {showDebugZones && Object.entries(roomWalkableZones).flatMap(([roomName, zones]) =>
            zones.map((zone, idx) => (
              <div
                key={`${roomName}-${idx}`}
                style={{
                  position: 'absolute',
                  left: zone.x - zone.radiusX,
                  top: zone.y - zone.radiusY,
                  width: zone.radiusX * 2,
                  height: zone.radiusY * 2,
                  border: '1px dashed rgba(0, 255, 150, 0.6)',
                  backgroundColor: 'rgba(0, 255, 150, 0.08)',
                  borderRadius: '50%',
                  pointerEvents: 'none',
                  zIndex: 5,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '9px',
                  color: 'rgba(0,255,150,0.7)',
                  fontFamily: 'monospace',
                  textShadow: '0 0 3px black'
                }}
              >
                {roomName.slice(0, 8)}
              </div>
            ))
          )}

          {/* Interactive POI Markers */}
          <div 
            onClick={() => setActiveOverlay('lab_lounge')} 
            className="absolute z-[40] flex flex-col items-center justify-center cursor-pointer hover:scale-110 transition-transform bg-black/60 p-2 rounded-full border border-[var(--accent)] text-[var(--accent)] shadow-[0_0_10px_var(--accent)]"
            style={{ left: roomWalkableZones.lab_lounge[0].x + 30, top: roomWalkableZones.lab_lounge[0].y - 40, transform: 'translate(-50%, -50%)' }}
            title="Lab Lounge - News & Ideas"
          >
            <Coffee size={20} />
          </div>

          <div 
            onClick={() => setActiveOverlay('custom_plugin')} 
            className="absolute z-[40] flex flex-col items-center justify-center cursor-pointer hover:scale-110 transition-transform bg-black/60 p-2 rounded-full border border-[var(--green-bright)] text-[var(--green-bright)] shadow-[0_0_10px_var(--green-bright)]"
            style={{ left: roomWalkableZones.custom_plugin[0].x, top: roomWalkableZones.custom_plugin[0].y - 40, transform: 'translate(-50%, -50%)' }}
            title="Custom Plugin Sandbox"
          >
            <Plug size={20} />
          </div>

          <div 
            onClick={() => setActiveOverlay('internet')} 
            className="absolute z-[40] flex flex-col items-center justify-center cursor-pointer hover:scale-110 transition-transform bg-black/60 p-2 rounded-full border border-[#00c8ff] text-[#00c8ff] shadow-[0_0_10px_#00c8ff]"
            style={{ left: roomWalkableZones.internet[0].x, top: roomWalkableZones.internet[0].y - 40, transform: 'translate(-50%, -50%)' }}
            title="Internet Access - WWW, Github, HF"
          >
            <Globe size={20} />
          </div>

          <div 
            onClick={() => setActiveOverlay('web_cam')} 
            className="absolute z-[40] flex flex-col items-center justify-center cursor-pointer hover:scale-110 transition-transform bg-black/60 p-2 rounded-full border border-white text-white shadow-[0_0_10px_white]"
            style={{ left: roomWalkableZones.web_cam[0].x, top: roomWalkableZones.web_cam[0].y - 40, transform: 'translate(-50%, -50%)' }}
            title="Vision System / Web Cam"
          >
            <Camera size={20} />
          </div>

          <div 
            onClick={() => setActiveOverlay('tools')} 
            className="absolute z-[40] flex flex-col items-center justify-center cursor-pointer hover:scale-110 transition-transform bg-black/60 p-2 rounded-full border border-[#ff9d00] text-[#ff9d00] shadow-[0_0_10px_#ff9d00]"
            style={{ left: roomWalkableZones.tools[0].x, top: roomWalkableZones.tools[0].y - 40, transform: 'translate(-50%, -50%)' }}
            title="Tool Testing Bench"
          >
            <Wrench size={20} />
          </div>

          {/* Render Agents as Dots/Sprites */}
          {agents.map(agent => {
            const { x, y, currentRoom } = getAgentCoords(agent);
            const isSelected = agent.id === selectedAgentId;

            return (
              <div
                key={agent.id}
                className="flex-col items-center justify-center cursor-pointer"
                onMouseEnter={() => setHoveredAgentId(agent.id)}
                onMouseLeave={() => setHoveredAgentId(null)}
                style={{
                  position: 'absolute',
                  left: `${x}px`,
                  top: `${y}px`,
                  transform: 'translate(-50%, -50%)',
                  transition: 'left 2s ease-in-out, top 2s ease-in-out',
                  zIndex: isSelected ? 50 : (hoveredAgentId === agent.id ? 60 : 10)
                }}
                onClick={() => setSelectedAgentId(agent.id)}
              >
                {isSelected && (
                  <div style={{
                    position: 'absolute',
                    width: '36px', height: '36px',
                    border: '2px solid var(--green-bright)',
                    borderRadius: '50%',
                    animation: 'spin 4s linear infinite',
                    opacity: 0.8,
                    boxShadow: '0 0 12px var(--green-bright)'
                  }} />
                )}
                <img
                  src={agent.avatar || '/assets/avatars/ghost_4.png'}
                  alt={agent.name}
                  style={{
                    width: isSelected ? '70px' : '60px',
                    height: isSelected ? '70px' : '60px',
                    objectFit: 'contain',
                    transition: 'all 0.3s ease',
                    filter: isSelected ? 'drop-shadow(0 0 15px var(--green-bright))' : 'drop-shadow(0 0 8px rgba(0,0,0,0.8))'
                  }}
                />

                {hoveredAgentId === agent.id && (
                  <div className="glass-panel mt-2 text-xs p-2 flex-col gap-1" style={{ whiteSpace: 'normal', width: 'max-content', maxWidth: '220px', backgroundColor: 'rgba(0,0,0,0.95)', border: '1px solid var(--purple-bright)', position: 'absolute', top: '100%', zIndex: 100 }}>
                    <span className="text-primary font-bold" style={{ fontSize: '0.85rem' }}>{agent.name || agent.id}</span>

                    <div className="text-accent" style={{ fontSize: '0.7rem', marginTop: '2px' }}>
                      <span className="text-muted">Process:</span> {agent.current_activity || 'idle'} • {currentRoom.replace(/_/g, ' ')}
                    </div>

                    {agent.latest_thought && (
                      <div className="text-muted" style={{ fontSize: '0.65rem', fontStyle: 'italic', wordWrap: 'break-word', marginTop: '4px', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '4px' }}>
                        "{agent.latest_thought}"
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      </div>

      {/* BOTTOM HUD BAR */}
      <div className="h-[50px] border-t border-[var(--glass-border)] bg-black/90 flex items-center justify-between px-6 z-[100] shrink-0 w-full shadow-[0_-5px_20px_rgba(0,0,0,0.8)]">
        <div className="flex items-center gap-4">
           <button className="btn px-4 py-1 text-xs font-bold tracking-widest uppercase hover:bg-white transition-colors" onClick={onBack}>&lt; RETURN TO DASHBOARD</button>
           <div className="flex items-center gap-3 border-l border-white/20 pl-4">
              <label className="text-[10px] text-[var(--accent)] font-bold tracking-widest uppercase">Select Spawn:</label>
              <select
                className="bg-[#050505] text-xs p-1 border border-white/20 rounded text-white font-mono min-w-[150px] focus:outline-none focus:border-[var(--purple-bright)] cursor-pointer"
                value={selectedAgentId || ''}
                onChange={(e) => setSelectedAgentId(e.target.value)}
              >
                <option value="">None</option>
                {agents.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
           </div>
        </div>

        <div className="flex items-center gap-3">
           <button className="btn flex items-center gap-2 px-4 py-1 text-xs font-bold tracking-wider uppercase transition-colors" onClick={() => setFocusMode(!focusMode)} style={{ background: focusMode ? 'var(--purple-bright)' : 'transparent', border: '1px solid var(--purple-bright)' }}><TargetIcon size={14}/> Focus</button>
           <button className="btn flex items-center gap-2 px-4 py-1 text-xs font-bold tracking-wider uppercase transition-colors" onClick={() => setShowDebugZones(!showDebugZones)} style={{ background: showDebugZones ? 'var(--green-bright)' : 'transparent', color: showDebugZones ? 'black' : 'white', border: '1px solid var(--green-bright)' }}><Box size={14}/> Zones</button>
           
           <div className="flex items-center bg-[#050505] border border-white/20 rounded mx-2">
              <button className="p-1 px-3 hover:bg-white/10 text-muted hover:text-white transition-colors" onClick={() => setZoom(z => Math.max(0.5, z - 0.2))}><ZoomOut size={14} /></button>
              <span className="text-[11px] text-white font-mono px-3 border-l border-r border-white/20">{Math.round(zoom * 100)}%</span>
              <button className="p-1 px-3 hover:bg-white/10 text-muted hover:text-white transition-colors" onClick={() => setZoom(z => Math.min(3, z + 0.2))}><ZoomIn size={14} /></button>
           </div>
           
           <button className="btn flex items-center gap-2 px-4 py-1 text-xs font-bold tracking-wider uppercase hover:bg-white transition-colors border border-white/20 bg-transparent" onClick={toggleFullscreen}><Maximize size={14}/> Fullscreen</button>
        </div>

        <div className="flex items-center gap-4 border-l border-white/20 pl-4">
           <button 
              className="btn flex items-center gap-2 px-4 py-1.5 text-xs font-bold tracking-widest uppercase transition-all duration-300 shadow-[0_0_10px_var(--accent)] hover:scale-105" 
              style={{ background: 'var(--accent)', color: 'black' }}
              onClick={(e) => {
                 const btn = e.currentTarget;
                 btn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="animate-spin"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg> OPTIMIZING...`;
                 btn.style.background = '#00c8ff';
                 setTimeout(() => {
                    btn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg> RESOURCES FREED (1.4GB)`;
                    btn.style.background = 'var(--green-bright)';
                 }, 1500);
                 setTimeout(() => {
                    btn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg> OPTIMIZE RESOURCES`;
                    btn.style.background = 'var(--accent)';
                 }, 4000);
              }}
           >
              <Zap size={14} fill="currentColor" /> OPTIMIZE RESOURCES
           </button>
        </div>
      </div>
    </div>
  );
}
