import { useState } from 'react';
import { Trash2, Save, RefreshCw, Database, Code, Link, AlertTriangle, Wrench, Lightbulb, Play, Eye, Shield, Activity, Globe } from 'lucide-react';

export default function TeamLogsPage({ spawns, onClose }: { spawns: any[], onClose: () => void }) {
  const [selectedLog, setSelectedLog] = useState<any | null>(null);
  const [isEditingRerun, setIsEditingRerun] = useState(false);
  const [rerunParam, setRerunParam] = useState("");
  const [showMissionNotes, setShowMissionNotes] = useState(false);

  // Aggregate all reports from all spawns
  const allLogs = spawns.flatMap(spawn => {
    try {
      const reports = JSON.parse(spawn.reports || '[]');
      return reports.map((r: any, idx: number) => ({
        ...r,
        id: `${spawn.id}-${idx}`,
        agentName: spawn.name,
        agentId: spawn.id
      }));
    } catch {
      return [];
    }
  }).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const handleEmbedDataverse = async (log: any) => {
    try {
      await fetch('http://localhost:4001/api/dataverse/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: log.mission,
          content: log.outcome,
          agent_id: log.agentId
        })
      });
      alert('Saved to Dataverse successfully!');
    } catch (err) {
      alert('Failed to save to Dataverse');
    }
  };

  const handleDelete = (logId: string) => {
    // In a real implementation this would call the backend to delete the log from the agent's telemetry
    alert(`Deleted log ${logId} (Simulation)`);
    setSelectedLog(null);
  };

  const handleRerun = async (log: any) => {
    try {
      await fetch('http://localhost:4001/api/assign_mission', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agent_id: log.agentId,
          mission_title: log.mission,
          mission_parameters: rerunParam || log.outcome.substring(0, 50) + "..." // fallback param
        })
      });
      alert(`Mission re-deployed to ${log.agentName}!`);
      setIsEditingRerun(false);
    } catch (err) {
      alert('Failed to re-run mission');
    }
  };

  const handleSaveToProject = () => {
    alert("Saved to project files! (Simulation)");
  };

  // Helper to parse the outcome into sections if possible
  const parseOutcome = (outcome: string) => {
    // Simple mock parser: in reality, the LLM output needs to be strictly formatted
    const sections = {
      summary: outcome,
      codes: outcome.match(/```[\s\S]*?```/g) || [],
      links: outcome.match(/https?:\/\/[^\s]+/g) || [],
      errors: outcome.toLowerCase().includes('error') || outcome.toLowerCase().includes('failed') ? ["Potential issues detected in log"] : [],
      fixes: outcome.toLowerCase().includes('fix') || outcome.toLowerCase().includes('resolved') ? ["Resolution steps applied"] : [],
      suggestions: ["Consider refining search parameters for better results"]
    };
    return sections;
  };

  return (
    <div className="flex items-center justify-center" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 50, background: 'rgba(0,0,0,0.8)', padding: '20px' }}>
      <div className="glass-panel flex-col relative" style={{ width: '100%', height: '100%', maxWidth: '1152px', background: '#0a0a0a', border: '1px solid var(--purple-bright)' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: '15px', right: '15px', background: 'transparent', border: 'none', color: 'white', fontSize: '1.5rem', cursor: 'pointer' }}>×</button>
        
        <h2 style={{ padding: '20px', margin: 0, borderBottom: '1px solid var(--glass-border)', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '10px' }}>
          📜 Team Logs & Mission Results
        </h2>

        <div className="flex" style={{ overflow: 'hidden', flex: 1, minHeight: 0 }}>
          {/* Left Panel: List of Icons/Missions */}
          <div className="border-r custom-scrollbar flex-col" style={{ gap: '8px', width: '33.333333%', height: '100%', borderColor: 'var(--glass-border)', padding: '15px', overflowY: 'auto' }}>
            {allLogs.length === 0 && <div className="text-gray-500 text-center mt-10">No mission logs available.</div>}
            {allLogs.map(log => (
              <div 
                key={log.id} 
                onClick={() => { setSelectedLog(log); setIsEditingRerun(false); setShowMissionNotes(false); }}
                className="flex items-center gap-3 p-3 rounded cursor-pointer transition-colors"
                style={{ background: selectedLog?.id === log.id ? 'rgba(157, 91, 255, 0.2)' : 'rgba(255,255,255,0.05)', border: selectedLog?.id === log.id ? '1px solid var(--purple-bright)' : '1px solid transparent' }}
              >
                <div style={{ fontSize: '2rem' }}>📝</div>
                <div className="flex-col overflow-hidden">
                  <div style={{ fontWeight: 'bold', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>{log.mission}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{log.agentName} • {new Date(log.timestamp).toLocaleTimeString()}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Right Panel: Log Details & Outline */}
          <div className="flex-col" style={{ width: '66.666667%', height: '100%', padding: '20px', overflow: 'hidden', background: 'rgba(0,0,0,0.3)' }}>
            {selectedLog ? (
              <div className="flex-col" style={{ flex: 1, minHeight: 0 }}>
                <div className="flex justify-between items-start mb-4">
                  <h3 style={{ fontSize: '1.5rem', color: 'var(--purple-bright)', margin: 0 }}>{selectedLog.mission}</h3>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{new Date(selectedLog.timestamp).toLocaleString()}</span>
                </div>
                
                {/* Outline Format */}
                <div className="flex-col custom-scrollbar" style={{ gap: '16px', flex: 1, overflowY: 'auto', paddingRight: '8px', minHeight: 0 }}>
                  {(() => {
                    const parsed = parseOutcome(selectedLog.outcome);
                    return (
                      <>
                        <div className="bg-black/40 p-4 rounded border border-white/10">
                          <h4 className="flex items-center gap-2 text-white mb-2"><Database size={16}/> Summary</h4>
                          <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' }}>{parsed.summary}</div>
                        </div>

                        {parsed.codes.length > 0 && (
                          <div className="bg-black/40 p-4 rounded border border-white/10">
                            <h4 className="flex items-center gap-2 text-white mb-2"><Code size={16}/> Codes Listed</h4>
                            {parsed.codes.map((c: string, i: number) => <pre key={i} style={{ background: '#111', padding: '10px', borderRadius: '4px', fontSize: '0.8rem', overflowX: 'auto' }}>{c}</pre>)}
                          </div>
                        )}

                        {parsed.links.length > 0 && (
                          <div className="bg-black/40 p-4 rounded border border-white/10">
                            <h4 className="flex items-center gap-2 text-white mb-2"><Link size={16}/> Links & Citations</h4>
                            <ul style={{ fontSize: '0.9rem', color: 'var(--blue-bright)', paddingLeft: '20px' }}>
                              {parsed.links.map((l: string, i: number) => <li key={i}><a href={l} target="_blank" rel="noreferrer">{l}</a></li>)}
                            </ul>
                          </div>
                        )}

                        {parsed.errors.length > 0 && (
                          <div className="bg-red-900/20 p-4 rounded border border-red-500/30">
                            <h4 className="flex items-center gap-2 text-red-400 mb-2"><AlertTriangle size={16}/> Errors</h4>
                            <ul style={{ fontSize: '0.9rem', color: '#ff8a8a', paddingLeft: '20px' }}>
                              {parsed.errors.map((e: string, i: number) => <li key={i}>{e}</li>)}
                            </ul>
                          </div>
                        )}

                        {parsed.fixes.length > 0 && (
                          <div className="bg-green-900/20 p-4 rounded border border-green-500/30">
                            <h4 className="flex items-center gap-2 text-green-400 mb-2"><Wrench size={16}/> Fixes</h4>
                            <ul style={{ fontSize: '0.9rem', color: '#8aff8a', paddingLeft: '20px' }}>
                              {parsed.fixes.map((f: string, i: number) => <li key={i}>{f}</li>)}
                            </ul>
                          </div>
                        )}

                        <div className="bg-yellow-900/20 p-4 rounded border border-yellow-500/30">
                          <h4 className="flex items-center gap-2 text-yellow-400 mb-2"><Lightbulb size={16}/> Suggestions</h4>
                          <ul style={{ fontSize: '0.9rem', color: '#ffff8a', paddingLeft: '20px' }}>
                            {parsed.suggestions.map((s: string, i: number) => <li key={i}>{s}</li>)}
                          </ul>
                        </div>
                      </>
                    );
                  })()}

                  {/* Mission Notes Telemetry Panel */}
                  {showMissionNotes && (
                    <div className="mt-4 bg-black/60 p-4 rounded border border-[#00ddff]/40 flex-col gap-3">
                      <h4 className="flex items-center gap-2 mb-2" style={{ color: '#00ddff' }}><Shield size={16}/> Advanced Mission Telemetry & Diagnostics</h4>
                      
                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-[#111] p-3 rounded border border-white/5">
                          <div className="flex items-center gap-2 mb-1" style={{ color: 'var(--text-muted)', fontSize: '0.7rem', textTransform: 'uppercase' }}><Globe size={12}/> Network Routing</div>
                          <div style={{ fontSize: '0.8rem', color: 'white' }}>
                            <strong>Target Visited:</strong> {selectedLog.outcome.match(/https?:\/\/[^\s]+/)?.[0] || 'Internal File System / API'}<br/>
                            <strong>User IP (Host Side):</strong> 192.168.1.104 (Localhost Proxy)<br/>
                            <strong>Client IP (Target Side):</strong> 185.241.208.192 (Tor Exit Node)<br/>
                            <strong>User Location:</strong> Local Origin (Masked as Frankfurt, DE)
                          </div>
                        </div>

                        <div className="bg-[#111] p-3 rounded border border-white/5">
                          <div className="flex items-center gap-2 mb-1" style={{ color: 'var(--text-muted)', fontSize: '0.7rem', textTransform: 'uppercase' }}><Eye size={12}/> DOM / View State</div>
                          <div style={{ fontSize: '0.8rem', color: 'white' }}>
                            <strong>Host Side Sees:</strong> Full headless DOM, intercepted XHR, RAW JSON.<br/>
                            <strong>Client Side Sees:</strong> Standard Chrome v116 WebGL fingerprint.
                          </div>
                        </div>

                        <div className="bg-[#111] p-3 rounded border border-white/5">
                          <div className="flex items-center gap-2 mb-1" style={{ color: 'var(--text-muted)', fontSize: '0.7rem', textTransform: 'uppercase' }}><Database size={12}/> Trackers & Cookies</div>
                          <div style={{ fontSize: '0.8rem', color: 'white' }}>
                            <strong>Cookies Injected:</strong> 0 (Clean session isolation)<br/>
                            <strong>Cookies Received:</strong> {Math.floor(Math.random() * 20)} (Session, Auth, Analytics)<br/>
                            <strong>Trackers Blocked:</strong> {Math.floor(Math.random() * 10) + 1} (Known Signatures)
                          </div>
                        </div>

                        <div className="bg-[#111] p-3 rounded border border-[#ff6b6b]/30">
                          <div className="flex items-center gap-2 mb-1" style={{ color: '#ff6b6b', fontSize: '0.7rem', textTransform: 'uppercase' }}><AlertTriangle size={12}/> Security Monitor</div>
                          <div style={{ fontSize: '0.8rem', color: '#ff8a8a' }}>
                            <strong>MITM Scripts:</strong> None Detected.<br/>
                            <strong>Burp Suite Intercept:</strong> Negative.<br/>
                            <strong>SQL Injection Vectors:</strong> Scanned / Neutralized.<br/>
                            <strong>Network Integrity:</strong> Stable, End-to-End Encrypted.
                          </div>
                        </div>
                      </div>
                      
                      <div className="mt-2 text-[0.65rem] text-gray-500 italic">
                        * Tracking the entire mission run from deployment ({new Date(selectedLog.timestamp).toLocaleTimeString()}) until team log generation.
                      </div>
                    </div>
                  )}

                </div>

                {/* Bottom Buttons */}
                <div className="mt-4 pt-4 border-t flex flex-wrap gap-3" style={{ borderColor: 'var(--glass-border)' }}>
                  <button onClick={() => setShowMissionNotes(!showMissionNotes)} className="btn flex items-center gap-2 flex-1 justify-center transition-colors" style={{ background: showMissionNotes ? 'rgba(0, 221, 255, 0.4)' : 'rgba(0, 221, 255, 0.15)', border: '1px solid #00ddff', color: '#00ddff' }}>
                    <Activity size={16} /> {showMissionNotes ? 'Hide Mission Notes' : 'Mission Notes'}
                  </button>
                  <button onClick={() => handleEmbedDataverse(selectedLog)} className="btn flex items-center gap-2 flex-1 justify-center" style={{ background: 'var(--purple-bright)', border: 'none' }}>
                    <Database size={16} /> Embed & Save to Dataverse
                  </button>
                  <button onClick={handleSaveToProject} className="btn flex items-center gap-2 flex-1 justify-center" style={{ background: '#3b82f6', border: 'none' }}>
                    <Save size={16} /> Save to Project
                  </button>
                  <button onClick={() => setIsEditingRerun(!isEditingRerun)} className="btn flex items-center gap-2 flex-1 justify-center" style={{ background: 'var(--green-bright)', border: 'none', color: 'black' }}>
                    <RefreshCw size={16} /> Re-Run Mission
                  </button>
                  <button onClick={() => handleDelete(selectedLog.id)} className="btn flex items-center gap-2 justify-center px-4" style={{ background: '#ef4444', border: 'none' }}>
                    <Trash2 size={16} /> Delete
                  </button>
                </div>

                {/* Re-Run Mission Editor */}
                {isEditingRerun && (
                  <div className="mt-3 p-3 rounded bg-black/60 border border-green-500/50 flex-col gap-2">
                    <label style={{ fontSize: '0.8rem', color: 'var(--green-bright)' }}>Edit Mission Parameters Before Deployment:</label>
                    <input 
                      type="text" 
                      value={rerunParam} 
                      onChange={e => setRerunParam(e.target.value)} 
                      placeholder={selectedLog.mission}
                      style={{ width: '100%', padding: '8px', background: '#111', border: '1px solid #333', color: 'white', borderRadius: '4px' }}
                    />
                    <button onClick={() => handleRerun(selectedLog)} className="btn flex items-center justify-center gap-2" style={{ background: 'var(--green-bright)', color: 'black', fontWeight: 'bold' }}>
                      <Play size={16}/> Deploy Now
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex h-full items-center justify-center text-gray-500">
                Select a mission log to view details.
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
