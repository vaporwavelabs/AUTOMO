import { useState } from 'react';
import './index.css';
import RetroOS from './components/RetroOS';
import GameDashboard from './components/GameDashboard';
import ExistingSpawns from './components/ExistingSpawns';
import Login from './components/Login';
import NewSpawn from './components/NewSpawn';

function App() {
  const [activeView, setActiveView] = useState<'LOGIN' | 'OS' | 'EXISTING_SPAWNS' | 'GAME_DASHBOARD' | 'NEW_SPAWN'>('LOGIN');

  return (
    <div style={{ width: '100vw', height: '100vh', overflow: 'hidden' }}>
      {activeView === 'LOGIN' && (
        <Login onLogin={() => setActiveView('OS')} />
      )}
      {activeView === 'OS' && (
        <RetroOS 
          onDashboardOpen={() => setActiveView('GAME_DASHBOARD')}
          onExistingOpen={() => setActiveView('EXISTING_SPAWNS')}
          onNewSpawnOpen={() => setActiveView('NEW_SPAWN')}
        />
      )}
      {activeView === 'GAME_DASHBOARD' && <GameDashboard onNavigate={(v) => setActiveView(v === 'HOME' ? 'OS' : 'GAME_DASHBOARD')} />}
      {activeView === 'NEW_SPAWN' && <NewSpawn onBack={() => setActiveView('OS')} />}
      {activeView === 'EXISTING_SPAWNS' && (
        <div style={{ padding: '20px', height: '100%', overflowY: 'auto', backgroundColor: '#c0c0c0' }}>
            <button onClick={() => setActiveView('OS')} style={{ marginBottom: '20px', padding: '5px' }}>&lt; Back to OS</button>
            <ExistingSpawns onBack={() => setActiveView('OS')} />
        </div>
      )}
    </div>
  );
}

export default App;

