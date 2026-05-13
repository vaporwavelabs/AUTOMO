import { useState, useEffect } from 'react';
import '../retro.css';
import bgImage from '../assets/start_bg_new.png';
import ollamaIcon from '../assets/ollama_server.png';
import darthMaulSticker from '../assets/darth_maul.png';

interface RetroOSProps {
  onDashboardOpen: () => void;
  onExistingOpen: () => void;
  onNewSpawnOpen: () => void;
}

export default function RetroOS({ onDashboardOpen, onExistingOpen, onNewSpawnOpen }: RetroOSProps) {
  const [booting, setBooting] = useState(true);
  const [windowOpen, setWindowOpen] = useState<'NEW_SPAWN' | 'CALIBRATION' | null>(null);
  const [persona, setPersona] = useState('');
  const [model, setModel] = useState('gemma4:26b');
  const [prevInput, setPrevInput] = useState('');
  const [fileUploaded, setFileUploaded] = useState(false);
  const [showCredentials, setShowCredentials] = useState(true);
  const [logs, setLogs] = useState<string[]>([]);
  const [timeStr, setTimeStr] = useState('');

  // Update clock
  useEffect(() => {
    const updateTime = () => {
      const d = new Date();
      setTimeStr(d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    };
    updateTime();
    const int = setInterval(updateTime, 1000);
    return () => clearInterval(int);
  }, []);

  // Boot sequence
  useEffect(() => {
    const t = setTimeout(() => {
      setBooting(false);
    }, 3000);
    return () => clearTimeout(t);
  }, []);

  const handleSpawnNext = () => {
    setWindowOpen('CALIBRATION');
    startCalibration();
  };

  const startCalibration = async () => {
    setLogs(["C:\\> STARTING ONBOARDING PROTOCOL..."]);
    
    try {
      setLogs(prev => [...prev, "C:\\> INITIALIZING V1.0...", "C:\\> CONTACTING DATA VERSE..."]);
      
      const response = await fetch('http://localhost:4001/api/spawn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          persona: persona,
          model: model
        })
      });
      const data = await response.json();
      
      setLogs(prev => [...prev, `C:\\> SPAWN ID ACQUIRED: ${data.spawn_id}`, "C:\\> INITIATING DIAGNOSTICS SEQUENCE..."]);
      
      // Run diagnostic
      const diagRes = await fetch('http://localhost:4001/api/diagnostics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ spawn_id: data.spawn_id, model: data.model })
      });
      
      const reader = diagRes.body?.getReader();
      const decoder = new TextDecoder("utf-8");

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value);
          const lines = chunk.split('\n').filter(l => l.trim() !== '');
          
          lines.forEach(line => {
            if (line.startsWith('data: ')) {
              try {
                const pData = JSON.parse(line.replace('data: ', ''));
                if (pData.status) {
                  setLogs(prev => [...prev, `C:\\> ${pData.status}`]);
                }
              } catch (e) {}
            }
          });
        }
      }
      
      setLogs(prev => [...prev, "C:\\> CALIBRATION COMPLETE.", "C:\\> REDIRECTING TO DASHBOARD..."]);
      
      setTimeout(() => {
        onDashboardOpen();
      }, 3000);

    } catch (err) {
      setLogs(prev => [...prev, "C:\\> ERROR: CONNECTION TO DATA VERSE REFUSED."]);
    }
  };

  if (booting) {
    return (
      <div style={{ width: '100vw', height: '100vh', backgroundColor: 'black', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#00ffff' }}>
        <div style={{ fontSize: '80px', marginBottom: '20px', textShadow: '0 0 10px #00ffff' }}>👻</div>
        <h1 style={{ fontFamily: 'Courier New', textShadow: '0 0 5px #00ffff', letterSpacing: '4px' }}>AUTOMO</h1>
        <h2 style={{ fontFamily: 'Courier New', textShadow: '0 0 5px #00ffff', fontSize: '18px', letterSpacing: '2px', color: '#ffcc00' }}>AGENTIC DYNAMICS</h2>
      </div>
    );
  }

  const isNextEnabled = persona.trim() !== '' || fileUploaded;

  return (
    <div className="retro-desktop" style={{ backgroundColor: 'black', width: '100vw', height: '100vh', overflow: 'hidden' }}>
      <div style={{ 
        position: 'relative', 
        width: '100%', 
        height: '100%', 
        backgroundImage: `url(${bgImage})`, 
        backgroundSize: '100% 100%', 
        backgroundPosition: 'center', 
        backgroundRepeat: 'no-repeat',
        imageRendering: 'pixelated'
      }}>
        {/* Real Time Clock Overlay */}
        <div style={{
          position: 'absolute',
          bottom: '0.8%',
          right: '0.6%',
          width: '6.5%',
          height: '4.5%',
          backgroundColor: '#c0c0c0',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          fontFamily: '"Pixelated MS Sans Serif", Tahoma, sans-serif',
          fontSize: 'clamp(10px, 1.2vw, 16px)',
          color: 'black',
          zIndex: 5
        }}>
          {timeStr}
        </div>
        {/* Transparent clickable overlay for New Spawn */}
        <div 
          style={{ position: 'absolute', top: '5.5%', left: '1.5%', width: '10%', height: '18%', cursor: 'pointer' }} 
          onDoubleClick={onNewSpawnOpen}
          title="new spawn"
        />
        {/* Transparent clickable overlay for Existing Spawns */}
        <div 
          style={{ position: 'absolute', top: '27%', left: '1.5%', width: '10%', height: '18%', cursor: 'pointer' }} 
          onDoubleClick={onExistingOpen}
          title="existing spawn"
        />
        {/* Transparent clickable overlay for Dashboard */}
        <div 
          style={{ position: 'absolute', top: '49%', left: '1.5%', width: '10%', height: '18%', cursor: 'pointer' }} 
          onDoubleClick={onDashboardOpen}
          title="dashboard"
        />

        {/* Ollama Server Icon */}
        <div style={{ position: 'absolute', top: '10%', right: '5%', display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer' }} title="Ollama Server (Running)">
          <img src={ollamaIcon} style={{ width: '5vw', minWidth: '50px', aspectRatio: '1', mixBlendMode: 'multiply', filter: 'contrast(1.2)' }} alt="Ollama Server" />
          <span style={{ color: 'white', textShadow: '1px 1px 1px black', fontFamily: '"Pixelated MS Sans Serif", Tahoma, sans-serif', fontSize: '1vw', marginTop: '4px' }}>Ollama Server</span>
        </div>

        {/* Darth Maul Stickers */}
        <img src={darthMaulSticker} style={{ position: 'absolute', bottom: '15%', left: '25%', width: '8vw', minWidth: '80px', transform: 'rotate(-15deg)', mixBlendMode: 'multiply', opacity: 0.9, filter: 'contrast(1.1)' }} alt="Darth Maul Sticker" />
        <img src={darthMaulSticker} style={{ position: 'absolute', top: '25%', right: '35%', width: '6vw', minWidth: '60px', transform: 'rotate(20deg)', mixBlendMode: 'multiply', opacity: 0.85, filter: 'contrast(1.1)' }} alt="Darth Maul Sticker" />

        {/* Windows */}
        {windowOpen === 'NEW_SPAWN' && (
        <>
          <div className="retro-window" style={{ width: '400px', top: '100px', left: '150px', zIndex: 10 }}>
            <div className="retro-titlebar">
              <span>New spawn</span>
              <div className="retro-titlebar-buttons">
                <button className="retro-btn-sys">_</button>
                <button className="retro-btn-sys">☐</button>
                <button className="retro-btn-sys" onClick={() => setWindowOpen(null)}>X</button>
              </div>
            </div>
            <div className="retro-content">
              <div>
                <label className="retro-label">Model</label>
                <select className="retro-select" value={model} onChange={e => setModel(e.target.value)}>
                  <option value="gemma4:26b">Gemma 4</option>
                  <option value="llama3">Llama 3</option>
                  <option value="qwen2">Qwen 2</option>
                  <option value="qwen3-coder:30b">Qwen3 Coder 30B</option>
                  <option value="hf.co/unsloth/Qwen3-Coder-30B-A3B-Instruct-GGUF:UD-Q4_K_XL">Qwen3 Coder 30B (GGUF)</option>
                </select>
              </div>

              <div>
                <label className="retro-label">Persona</label>
                <textarea 
                  className="retro-textarea" 
                  rows={6}
                  value={persona}
                  onChange={e => setPersona(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <label className="retro-label">Upload file</label>
                  <button className="retro-btn" style={{ height: '50px', fontSize: '24px' }} onClick={() => setFileUploaded(!fileUploaded)}>
                    📁
                  </button>
                  {fileUploaded && <span style={{ fontSize: '10px', color: 'green', marginTop: '4px' }}>File Attached</span>}
                </div>
                <div style={{ flex: 2 }}>
                  <label className="retro-label">Previous input</label>
                  <textarea 
                    className="retro-textarea" 
                    rows={3}
                    value={prevInput}
                    onChange={e => setPrevInput(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '10px' }}>
                <button className="retro-btn" onClick={() => setWindowOpen(null)}>Cancel</button>
                <button className={`retro-btn ${isNextEnabled ? 'retro-btn-green' : ''}`} disabled={!isNextEnabled} onClick={handleSpawnNext}>
                  Spawn
                </button>
              </div>
            </div>
          </div>

          {showCredentials && (
            <div className="retro-window" style={{ width: '250px', top: '250px', left: '560px', zIndex: 9 }}>
              <div className="retro-titlebar">
                <span>Credentials (optional)</span>
                <div className="retro-titlebar-buttons">
                  <button className="retro-btn-sys">_</button>
                  <button className="retro-btn-sys">☐</button>
                  <button className="retro-btn-sys" onClick={() => setShowCredentials(false)}>X</button>
                </div>
              </div>
              <div className="retro-content">
                <div>
                  <label className="retro-label">GitHub token</label>
                  <input type="password" className="retro-input" />
                </div>
                <div>
                  <label className="retro-label">Hugging Face</label>
                  <input type="password" className="retro-input" />
                </div>
                <div>
                  <label className="retro-label">Data verse API</label>
                  <input type="password" className="retro-input" />
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {windowOpen === 'CALIBRATION' && (
        <div className="retro-window" style={{ width: '600px', height: '400px', top: '100px', left: '150px', zIndex: 11 }}>
          <div className="retro-titlebar">
            <span>MS-DOS Prompt - Calibration</span>
            <div className="retro-titlebar-buttons">
              <button className="retro-btn-sys">_</button>
              <button className="retro-btn-sys">☐</button>
              <button className="retro-btn-sys" onClick={() => setWindowOpen(null)}>X</button>
            </div>
          </div>
          <div className="retro-terminal" style={{ flexGrow: 1 }}>
            <div className="retro-terminal-title">
              =======================================<br/>
              * AUTOMO CALIBRATION PROTOCOL V1.0 *<br/>
              =======================================
            </div>
            {logs.map((log, i) => (
              <div key={i} style={{ marginBottom: '4px' }}>C:\&gt; {log}</div>
            ))}
          </div>
        </div>
      )}
      </div>
    </div>
  );
}

