import { useState, useEffect } from 'react';
import type { SpawnData } from './ExistingSpawns';

interface HabitatProps {
  activeSpawn: SpawnData | null;
}

export default function Habitat({ activeSpawn }: HabitatProps) {
  const [agentStatus, setAgentStatus] = useState<string>('main_room');

  // Simulated status changes for demonstration
  useEffect(() => {
    if (!activeSpawn) return;
    
    const statuses = ['computer_room', 'experimentation_room', 'main_room', 'bedroom', 'bathroom'];
    let idx = 0;
    
    const interval = setInterval(() => {
      idx = (idx + 1) % statuses.length;
      setAgentStatus(statuses[idx]);
    }, 8000); // Move every 8 seconds
    
    return () => clearInterval(interval);
  }, [activeSpawn]);

  // Coordinates based on a responsive percentage layout over the background image
  const getCoordinates = (status: string) => {
    switch (status) {
      case 'computer_room':
        return { top: '25%', left: '25%' };
      case 'experimentation_room':
        return { top: '25%', left: '75%' };
      case 'main_room':
        return { top: '55%', left: '50%' };
      case 'bedroom':
        return { top: '80%', left: '25%' };
      case 'bathroom':
        return { top: '80%', left: '80%' };
      default:
        return { top: '55%', left: '50%' };
    }
  };

  const currentCoords = getCoordinates(agentStatus);

  return (
    <div className="glass-panel flex-col h-full w-full relative" style={{ overflow: 'hidden', padding: 0 }}>
      {/* Background Map */}
      <img 
        src="/assets/habitat_map.png" 
        alt="Habitat Map" 
        style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.8 }} 
      />
      
      {/* HUD Overlay */}
      <div className="absolute top-4 left-4" style={{ backgroundColor: 'rgba(0,0,0,0.7)', padding: '8px 16px', borderRadius: '8px', border: '1px solid var(--accent)' }}>
        <h3 className="text-accent" style={{ margin: 0 }}>SPAWNR HABITAT</h3>
        <p className="text-muted" style={{ margin: 0, fontSize: '0.8rem' }}>
          {activeSpawn ? `TRACKING: ${activeSpawn.name}` : 'NO SPAWN ACTIVE'}
        </p>
      </div>

      {/* Agent Sprite */}
      {activeSpawn && activeSpawn.avatar && (
        <div 
          className="absolute flex-col items-center justify-center transition-all duration-1000 ease-in-out"
          style={{ 
            top: currentCoords.top, 
            left: currentCoords.left, 
            transform: 'translate(-50%, -50%)',
            zIndex: 10
          }}
        >
          {/* Status Bubble */}
          <div 
            style={{ 
              backgroundColor: 'rgba(0,0,0,0.8)', 
              border: '1px solid var(--primary)', 
              borderRadius: '4px', 
              padding: '2px 8px', 
              fontSize: '0.7rem',
              marginBottom: '4px',
              whiteSpace: 'nowrap'
            }}
          >
            {agentStatus.replace('_', ' ').toUpperCase()}
          </div>
          
          <img 
            src={activeSpawn.avatar} 
            alt="Spawn Avatar" 
            style={{ 
              width: '48px', 
              height: '48px', 
              borderRadius: '8px', 
              boxShadow: '0 0 10px var(--accent)',
              border: '2px solid var(--accent)'
            }} 
          />
        </div>
      )}
    </div>
  );
}
