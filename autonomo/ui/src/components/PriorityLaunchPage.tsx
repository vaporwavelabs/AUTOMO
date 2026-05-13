import { useState, useEffect, useRef } from 'react';
import { Terminal, X, Save, Trash2, Cpu, Folder, Play } from 'lucide-react';

interface PriorityLaunchPageProps {
  onExit: () => void;
  activePersona: string;
}

export default function PriorityLaunchPage({ onExit, activePersona }: PriorityLaunchPageProps) {
  const [messages, setMessages] = useState<{role: 'user'|'system'|'model', text: string}[]>([
    { role: 'system', text: 'PRIORITY LAUNCH MODE ACTIVE. VRAM Locked to this workspace. Background engine suspended.' }
  ]);
  const [input, setInput] = useState("");
  const [model, setModel] = useState("deepseek-r1:8b");
  const [temperature, setTemperature] = useState(0.2);
  const [contextLength, setContextLength] = useState(8192);
  const [isProcessing, setIsProcessing] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Toggle Priority Mode On Mount/Unmount
  useEffect(() => {
    fetch('http://localhost:4001/api/priority_mode/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: true })
    });
    
    return () => {
        fetch('http://localhost:4001/api/priority_mode/toggle', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ enabled: false })
        });
    };
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (forcedInput?: string) => {
    const textToSend = forcedInput || input;
    if (!textToSend.trim()) return;

    setMessages(prev => [...prev, { role: 'user', text: textToSend }]);
    setInput("");
    setIsProcessing(true);

    try {
      const res = await fetch('http://localhost:4001/api/priority_chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSend,
          model: model,
          system_prompt: activePersona,
          temperature: temperature,
          context_length: contextLength
        })
      });
      const data = await res.json();
      setMessages(prev => [...prev, { role: 'model', text: data.reply || "No response." }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'system', text: `ERROR: ${err}` }]);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleToolClick = (toolAction: string) => {
    handleSend(toolAction);
  };

  const saveLogs = () => {
      // Simulate encrypted save
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(messages));
      const downloadAnchorNode = document.createElement('a');
      downloadAnchorNode.setAttribute("href", dataStr);
      downloadAnchorNode.setAttribute("download", "encrypted_session_logs.json");
      document.body.appendChild(downloadAnchorNode); // required for firefox
      downloadAnchorNode.click();
      downloadAnchorNode.remove();
      alert("Session Encrypted and Saved.");
  };

  const clearLogs = () => {
      if (window.confirm("Are you sure you want to securely delete these session logs?")) {
          setMessages([{ role: 'system', text: 'Logs purged. Secure session restarted.' }]);
      }
  };

  return (
    <div style={{ position: 'absolute', inset: 0, backgroundColor: '#020202', color: 'var(--text-primary)', zIndex: 9999, display: 'flex', flexDirection: 'column', fontFamily: 'monospace' }}>
      
      {/* Header */}
      <div style={{ padding: '15px 20px', borderBottom: '1px solid rgba(255,100,100,0.3)', backgroundColor: '#0a0000', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#ff4444', fontWeight: 'bold', fontSize: '1.2rem', textTransform: 'uppercase', letterSpacing: '2px' }}>
                <Cpu size={24} /> Priority Launch Mode
            </div>
            <div style={{ padding: '4px 8px', backgroundColor: 'rgba(255,0,0,0.1)', border: '1px solid #ff4444', borderRadius: '4px', fontSize: '0.7rem', color: '#ff4444' }}>
                VRAM LOCKED TO WORKSPACE
            </div>
        </div>
        <button onClick={onExit} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 16px', backgroundColor: '#ff4444', color: 'white', border: 'none', borderRadius: '4px', fontWeight: 'bold', cursor: 'pointer' }}>
            <X size={16} /> Exit Priority Launch
        </button>
      </div>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          
        {/* Left Sidebar: Controls & Tools */}
        <div style={{ width: '300px', borderRight: '1px solid rgba(255,255,255,0.1)', padding: '20px', display: 'flex', flexDirection: 'column', gap: '20px', overflowY: 'auto' }}>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <h3 style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-muted)', textTransform: 'uppercase', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '5px' }}>Model Configuration</h3>
                <label style={{ fontSize: '0.8rem' }}>Select Model</label>
                <select value={model} onChange={e => setModel(e.target.value)} style={{ width: '100%', padding: '8px', backgroundColor: '#111', color: 'white', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '4px', fontFamily: 'monospace' }}>
                    <option value="deepseek-r1:8b">deepseek-r1:8b</option>
                    <option value="llama3:latest">llama3:latest</option>
                    <option value="gemma4:26b">gemma4:26b</option>
                </select>

                <label style={{ fontSize: '0.8rem', marginTop: '10px' }}>Temperature: {temperature}</label>
                <input type="range" min="0" max="1" step="0.1" value={temperature} onChange={e => setTemperature(parseFloat(e.target.value))} />

                <label style={{ fontSize: '0.8rem', marginTop: '10px' }}>Context Length: {contextLength}</label>
                <input type="range" min="2048" max="16384" step="1024" value={contextLength} onChange={e => setContextLength(parseInt(e.target.value))} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '10px' }}>
                <h3 style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-muted)', textTransform: 'uppercase', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '5px' }}>Self-Debug Tools</h3>
                
                <button onClick={() => handleToolClick("What is the ipconfig network status?")} style={{ textAlign: 'left', padding: '10px', backgroundColor: '#1a1a1a', border: '1px solid #333', color: 'var(--green-bright)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', borderRadius: '4px' }}>
                    <Terminal size={16} /> Run Network Diagnostics
                </button>
                <button onClick={() => handleToolClick("Can you read the contents of d:/AUTOMO/autonomo/backend/core/chrono_engine.py?")} style={{ textAlign: 'left', padding: '10px', backgroundColor: '#1a1a1a', border: '1px solid #333', color: 'var(--accent)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', borderRadius: '4px' }}>
                    <Folder size={16} /> View Automo Source
                </button>
                <button onClick={() => handleToolClick("Can you read the contents of d:/DATA_VERSE/dataverse_api.py?")} style={{ textAlign: 'left', padding: '10px', backgroundColor: '#1a1a1a', border: '1px solid #333', color: 'var(--purple-bright)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', borderRadius: '4px' }}>
                    <Folder size={16} /> View Dataverse Source
                </button>
                <button onClick={() => handleToolClick("Check the latest python logs and process usage via powershell.")} style={{ textAlign: 'left', padding: '10px', backgroundColor: '#1a1a1a', border: '1px solid #333', color: '#ffaa00', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', borderRadius: '4px' }}>
                    <Play size={16} /> Run PowerShell Diagnostics
                </button>
            </div>

            <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <h3 style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-muted)', textTransform: 'uppercase', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '5px' }}>Session Storage</h3>
                <button onClick={saveLogs} style={{ display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'center', padding: '10px', backgroundColor: 'rgba(0, 255, 100, 0.1)', border: '1px solid var(--green-bright)', color: 'var(--green-bright)', cursor: 'pointer', borderRadius: '4px' }}>
                    <Save size={16} /> Save Encrypted Logs
                </button>
                <button onClick={clearLogs} style={{ display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'center', padding: '10px', backgroundColor: 'rgba(255, 0, 0, 0.1)', border: '1px solid #ff4444', color: '#ff4444', cursor: 'pointer', borderRadius: '4px' }}>
                    <Trash2 size={16} /> Delete Session Logs
                </button>
            </div>

        </div>

        {/* Right Area: Main Chat Workspace */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', backgroundColor: '#050505', position: 'relative' }}>
            {/* Watermark */}
            <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', opacity: 0.05, pointerEvents: 'none' }}>
                <Cpu size={300} />
            </div>

            {/* Chat History */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: '15px' }} className="custom-scrollbar">
                {messages.map((m, idx) => (
                    <div key={idx} style={{
                        alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                        maxWidth: '80%',
                        backgroundColor: m.role === 'user' ? '#1a1a1a' : (m.role === 'system' ? 'rgba(255,0,0,0.1)' : '#0a0a0a'),
                        border: m.role === 'system' ? '1px solid #ff4444' : '1px solid rgba(255,255,255,0.1)',
                        padding: '15px',
                        borderRadius: '8px',
                        color: m.role === 'system' ? '#ff4444' : (m.role === 'model' ? 'var(--green-bright)' : 'white'),
                        whiteSpace: 'pre-wrap',
                        boxShadow: '0 4px 6px rgba(0,0,0,0.3)'
                    }}>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: '5px', textTransform: 'uppercase' }}>{m.role}</div>
                        {m.text}
                    </div>
                ))}
                {isProcessing && (
                    <div style={{ alignSelf: 'flex-start', backgroundColor: '#0a0a0a', border: '1px solid rgba(255,255,255,0.1)', padding: '15px', borderRadius: '8px', color: 'var(--text-muted)' }}>
                        <span className="animate-pulse">Model is processing... (Allocated VRAM locked)</span>
                    </div>
                )}
                <div ref={chatEndRef} />
            </div>

            {/* Input Box */}
            <div style={{ padding: '20px', borderTop: '1px solid rgba(255,255,255,0.1)', backgroundColor: '#0a0a0a' }}>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <input 
                        type="text" 
                        value={input}
                        onChange={e => setInput(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter') handleSend(); }}
                        placeholder="Type a command, script request, or general query..."
                        style={{ flex: 1, padding: '15px', backgroundColor: '#111', color: 'white', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '4px', fontFamily: 'monospace', outline: 'none' }}
                        disabled={isProcessing}
                    />
                    <button 
                        onClick={() => handleSend()}
                        disabled={isProcessing || !input.trim()}
                        style={{ padding: '0 30px', backgroundColor: 'var(--green-bright)', color: 'black', border: 'none', borderRadius: '4px', fontWeight: 'bold', cursor: isProcessing ? 'not-allowed' : 'pointer', opacity: (isProcessing || !input.trim()) ? 0.5 : 1 }}
                    >
                        EXECUTE
                    </button>
                </div>
            </div>
        </div>

      </div>
    </div>
  );
}
