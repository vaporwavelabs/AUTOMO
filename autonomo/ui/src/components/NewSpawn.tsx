import React, { useState, useEffect } from 'react';
import { Upload, Lock, Eye, EyeOff, Info, ArrowRight, ChevronDown } from 'lucide-react';

const GhostIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 10h.01" />
    <path d="M15 10h.01" />
    <path d="M12 2a8 8 0 0 0-8 8v12l3-3 2.5 2.5L12 19l2.5 2.5L17 19l3 3V10a8 8 0 0 0-8-8z" />
  </svg>
);

export default function NewSpawn({ onBack }: { onBack: () => void }) {
  const [spawnType, setSpawnType] = useState<'custom' | 'auto'>('custom');
  const [spawnName, setSpawnName] = useState('');
  const [persona, setPersona] = useState('');
  const [showSecret, setShowSecret] = useState(false);
  const [secret, setSecret] = useState('');
  
  const [models, setModels] = useState<string[]>([]);
  const [selectedModel, setSelectedModel] = useState<string>('');
  
  const [sliderValue, setSliderValue] = useState(0);
  const [isSpawning, setIsSpawning] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    // Fetch local Ollama models
    fetch('http://localhost:11434/api/tags')
      .then(res => res.json())
      .then(data => {
        if (data.models && data.models.length > 0) {
          const modelNames = data.models.map((m: any) => m.name);
          setModels(modelNames);
          setSelectedModel(modelNames[0]);
        }
      })
      .catch(err => {
        console.error("Failed to fetch Ollama models, checking fallback endpoint", err);
        fetch('http://localhost:4001/api/models')
          .then(res => res.json())
          .then(data => {
            if (data.models && data.models.length > 0) {
              setModels(data.models);
              setSelectedModel(data.models[0]);
            }
          })
          .catch(e => console.error("All model fetch attempts failed", e));
      });
  }, []);

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value);
    setSliderValue(val);
    if (val >= 99) {
      setShowConfirm(true);
    } else {
      setShowConfirm(false);
    }
  };

  const handleSliderRelease = () => {
    if (sliderValue < 99) {
      setSliderValue(0);
    }
  };

  const handleConfirmCook = async () => {
    setIsSpawning(true);
    setShowConfirm(false);
    try {
      const res = await fetch('http://localhost:4001/api/spawn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          spawn_name: spawnType === 'custom' ? spawnName : '',
          persona: persona,
          model: selectedModel
        })
      });
      if (res.ok) {
        onBack();
      } else {
        console.error("Spawn failed");
        setIsSpawning(false);
      }
    } catch (e) {
      console.error(e);
      setIsSpawning(false);
    }
  };

  const handleCancelCook = () => {
    setShowConfirm(false);
    setSliderValue(0);
  };

  const containerStyle = {
    backgroundColor: '#0c111d', // Dark navy background matching image
    color: '#fff',
    height: '100vh',
    overflowY: 'auto' as const,
    boxSizing: 'border-box' as const,
    padding: '40px 20px',
    fontFamily: 'Inter, system-ui, sans-serif'
  };

  const cardStyle = {
    backgroundColor: '#111827', // Lighter navy for cards
    border: '1px solid #1f2937',
    borderRadius: '12px',
    padding: '24px',
    marginBottom: '20px'
  };

  const labelStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '16px',
    fontWeight: '600',
    marginBottom: '16px',
    color: '#f3f4f6'
  };

  const inputStyle = {
    width: '100%',
    backgroundColor: '#0f172a',
    border: '1px solid #1e293b',
    borderRadius: '8px',
    padding: '12px 16px',
    color: '#fff',
    fontSize: '14px',
    outline: 'none',
    boxSizing: 'border-box' as const
  };

  const helperTextStyle = {
    fontSize: '13px',
    color: '#64748b',
    marginTop: '8px'
  };

  return (
    <div style={containerStyle}>
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        
        {/* Header */}
        <div style={{ marginBottom: '40px' }}>
          <button onClick={onBack} style={{ background: 'transparent', border: 'none', color: '#3b82f6', cursor: 'pointer', padding: 0, marginBottom: '20px' }}>&lt; Back</button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
             <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 'bold' }}>AUTOMO</h1>
             <span style={{ color: '#00d2ff', fontSize: '10px', letterSpacing: '1px', marginTop: '4px' }}>AGENTIC DYNAMICS</span>
          </div>
          <p style={{ color: '#94a3b8', marginTop: '16px', fontSize: '16px' }}>Create a new autonomous agent model.</p>
        </div>

        {/* Form Container */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Spawn Name Card */}
          <div style={cardStyle}>
            <div style={labelStyle}>Spawn Name</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
              
              {/* Custom Radio */}
              <label style={{ 
                display: 'flex', alignItems: 'flex-start', gap: '12px', padding: '16px', 
                border: spawnType === 'custom' ? '1px solid #3b82f6' : '1px solid #1e293b', 
                borderRadius: '8px', cursor: 'pointer',
                backgroundColor: spawnType === 'custom' ? 'rgba(59, 130, 246, 0.05)' : 'transparent'
              }}>
                <input 
                  type="radio" 
                  checked={spawnType === 'custom'} 
                  onChange={() => setSpawnType('custom')}
                  style={{ accentColor: '#3b82f6', marginTop: '4px' }}
                />
                <div>
                  <div style={{ fontWeight: '500', color: '#f3f4f6', marginBottom: '4px' }}>Name Your Spawn</div>
                  <div style={{ fontSize: '13px', color: '#64748b' }}>Choose a custom name for your model.</div>
                </div>
              </label>

              {/* Auto Radio */}
              <label style={{ 
                display: 'flex', alignItems: 'flex-start', gap: '12px', padding: '16px', 
                border: spawnType === 'auto' ? '1px solid #3b82f6' : '1px solid #1e293b', 
                borderRadius: '8px', cursor: 'pointer',
                backgroundColor: spawnType === 'auto' ? 'rgba(59, 130, 246, 0.05)' : 'transparent'
              }}>
                <input 
                  type="radio" 
                  checked={spawnType === 'auto'} 
                  onChange={() => setSpawnType('auto')}
                  style={{ accentColor: '#3b82f6', marginTop: '4px' }}
                />
                <div>
                  <div style={{ fontWeight: '500', color: '#f3f4f6', marginBottom: '4px' }}>Generate Automatically</div>
                  <div style={{ fontSize: '13px', color: '#64748b' }}>Let AI generate a unique name.</div>
                </div>
              </label>

            </div>

            {spawnType === 'custom' && (
              <>
                <input 
                  type="text" 
                  value={spawnName}
                  onChange={(e) => setSpawnName(e.target.value)}
                  placeholder="Enter spawn name..."
                  style={inputStyle}
                />
                <div style={helperTextStyle}>Use letters, numbers, spaces, hyphens, or underscores.</div>
              </>
            )}
          </div>

          {/* Persona Card */}
          <div style={cardStyle}>
            <div style={labelStyle}>
              Persona <Info size={16} color="#64748b" />
            </div>
            <div style={{ position: 'relative' }}>
              <textarea 
                value={persona}
                onChange={(e) => setPersona(e.target.value)}
                placeholder="Describe your model's persona, purpose, style, and behavior..."
                style={{ ...inputStyle, minHeight: '120px', resize: 'vertical' }}
                maxLength={2000}
              />
              <div style={{ position: 'absolute', right: '12px', bottom: '12px', fontSize: '12px', color: '#64748b' }}>
                {persona.length} / 2000
              </div>
            </div>
          </div>

          {/* Files Card */}
          <div style={cardStyle}>
            <div style={labelStyle}>
              Files <Info size={16} color="#64748b" />
            </div>
            <label style={{ 
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              border: '1px dashed #334155', borderRadius: '8px', padding: '32px',
              backgroundColor: '#0f172a', cursor: 'pointer', transition: 'border-color 0.2s'
            }}
            onMouseOver={(e) => e.currentTarget.style.borderColor = '#3b82f6'}
            onMouseOut={(e) => e.currentTarget.style.borderColor = '#334155'}
            >
              <Upload size={24} color="#3b82f6" style={{ marginBottom: '12px' }} />
              <div style={{ color: '#e2e8f0', fontSize: '14px', marginBottom: '8px' }}>
                Drag & drop files here or <span style={{ color: '#3b82f6' }}>click to upload</span>
              </div>
              <div style={{ color: '#64748b', fontSize: '13px' }}>
                Supports .pdf, .txt, .md, .docx, .csv, .json (Max 20MB each)
              </div>
              <input type="file" multiple style={{ display: 'none' }} />
            </label>
          </div>

          {/* Secrets Card */}
          <div style={cardStyle}>
            <div style={labelStyle}>
              Secrets <Info size={16} color="#64748b" />
            </div>
            <div style={{ display: 'flex', gap: '12px' }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <Lock size={18} color="#64748b" style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)' }} />
                <input 
                  type={showSecret ? "text" : "password"}
                  value={secret}
                  onChange={(e) => setSecret(e.target.value)}
                  placeholder="Add a secret (e.g., API key, user:pass)"
                  style={{ ...inputStyle, paddingLeft: '48px', paddingRight: '48px' }}
                />
                <div 
                  onClick={() => setShowSecret(!showSecret)}
                  style={{ position: 'absolute', right: '16px', top: '50%', transform: 'translateY(-50%)', cursor: 'pointer', color: '#64748b', display: 'flex' }}
                >
                  {showSecret ? <EyeOff size={18} /> : <Eye size={18} />}
                </div>
              </div>
              <button style={{ 
                backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', 
                border: '1px solid rgba(59, 130, 246, 0.5)', borderRadius: '8px', 
                padding: '0 24px', fontWeight: '500', cursor: 'pointer', outline: 'none'
              }}>
                Add Secret
              </button>
            </div>
            <div style={helperTextStyle}>Secrets are securely stored and encrypted.</div>
          </div>

          {/* Base Model Card */}
          <div style={cardStyle}>
            <div style={labelStyle}>
              Base Model (LLM) <Info size={16} color="#64748b" />
            </div>
            <div style={{ position: 'relative', marginBottom: '16px' }}>
              <GhostIcon /> {/* Added for spacing/visual icon in select if wanted, though native select limits icon usage */}
              <select 
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                style={{ ...inputStyle, appearance: 'none', paddingRight: '40px', cursor: 'pointer' }}
              >
                {models.length === 0 && <option value="">Loading local models...</option>}
                {models.map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
              <ChevronDown size={20} color="#64748b" style={{ position: 'absolute', right: '16px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
            </div>
            <div style={helperTextStyle}>Choose the foundation LLM your model will run on. Models from Ollama and LM Studio (port 1234) are auto-detected.</div>
            
            <div style={{ marginTop: '16px' }}>
              <div style={{...labelStyle, fontSize: '14px', marginBottom: '8px'}}>Local Model Directory (optional)</div>
              <input 
                  type="text" 
                  placeholder="e.g. C:\LLM\models or /usr/share/models"
                  style={inputStyle}
              />
              <div style={helperTextStyle}>Provide a path to search for additional raw uncensored GGUF/Safetensor models.</div>
            </div>
          </div>

          {/* Slider To Spawn */}
          <div style={{ 
            marginTop: '20px', 
            backgroundColor: '#0f172a',
            border: '1px solid #1e293b',
            borderRadius: '16px',
            padding: '12px',
            position: 'relative',
            height: '70px',
            display: 'flex',
            alignItems: 'center',
            overflow: 'hidden'
          }}>
            {/* Background Text */}
            <div style={{ position: 'absolute', width: '100%', textAlign: 'center', color: sliderValue > 50 ? '#1e293b' : '#3b82f6', fontWeight: '500', fontSize: '18px', zIndex: 0, transition: 'color 0.3s', pointerEvents: 'none' }}>
              Slide to Spawn
            </div>
            
            {/* Arrow indicator right side */}
            <ArrowRight size={24} color="#1e293b" style={{ position: 'absolute', right: '24px', zIndex: 0 }} />
            
            {/* Dotted track */}
            <div style={{ position: 'absolute', left: '80px', right: '60px', top: '50%', transform: 'translateY(-50%)', display: 'flex', justifyContent: 'space-between', zIndex: 0 }}>
               {[...Array(15)].map((_, i) => (
                 <div key={i} style={{ width: '4px', height: '4px', borderRadius: '50%', backgroundColor: '#1e293b' }} />
               ))}
            </div>

            {/* Filled track overlay */}
            <div style={{ 
              position: 'absolute', left: 0, top: 0, bottom: 0, 
              width: `calc(${sliderValue}% + 35px)`, 
              backgroundColor: 'rgba(59, 130, 246, 0.1)', 
              zIndex: 1 
            }} />

            {/* Range Input mapping to Slider Handle */}
            <input 
              type="range" 
              min="0" max="100" 
              value={sliderValue}
              onChange={handleSliderChange}
              onMouseUp={handleSliderRelease}
              onTouchEnd={handleSliderRelease}
              style={{
                position: 'absolute',
                width: '100%',
                height: '100%',
                opacity: 0,
                zIndex: 10,
                cursor: 'grab'
              }}
            />
            
            {/* Draggable Button UI */}
            <div style={{ 
              position: 'absolute', 
              left: `calc(${sliderValue}% - ${sliderValue * 0.7}px)`, // Adjust so it stays within bounds
              width: '60px', height: '60px', 
              borderRadius: '50%', 
              backgroundColor: '#3b82f6',
              boxShadow: '0 0 20px rgba(59, 130, 246, 0.5)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              zIndex: 2,
              pointerEvents: 'none',
              marginLeft: '5px'
            }}>
              <GhostIcon />
            </div>

            {/* Confirm Popup Modal */}
            {showConfirm && (
               <div style={{
                 position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 100,
                 display: 'flex', alignItems: 'center', justifyContent: 'center'
               }}>
                 <div style={{ backgroundColor: '#111827', border: '1px solid #3b82f6', borderRadius: '12px', padding: '30px', textAlign: 'center', maxWidth: '400px' }}>
                    <h2 style={{ color: '#fff', marginTop: 0 }}>Initiate Sequence?</h2>
                    <p style={{ color: '#94a3b8', marginBottom: '24px' }}>Confirm you want to deploy this new autonomous agent model to the local environment.</p>
                    <div style={{ display: 'flex', gap: '16px', justifyContent: 'center' }}>
                      <button onClick={handleCancelCook} style={{ padding: '12px 24px', background: 'transparent', border: '1px solid #334155', color: '#fff', borderRadius: '8px', cursor: 'pointer' }}>Cancel</button>
                      <button onClick={handleConfirmCook} style={{ padding: '12px 24px', background: '#3b82f6', border: 'none', color: '#fff', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>Cook Now</button>
                    </div>
                 </div>
               </div>
            )}
            
            {/* Loading Overlay */}
            {isSpawning && (
               <div style={{
                 position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.9)', zIndex: 100,
                 display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'
               }}>
                 <div style={{ width: '50px', height: '50px', border: '3px solid rgba(59, 130, 246, 0.3)', borderTopColor: '#3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
                 <h2 style={{ color: '#fff', marginTop: '20px' }}>INITIALIZING VECTOR...</h2>
                 <p style={{ color: '#3b82f6' }}>Spinning up {selectedModel}</p>
                 <style>{`
                    @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
                 `}</style>
               </div>
            )}

          </div>

        </div>
      </div>
    </div>
  );
}
