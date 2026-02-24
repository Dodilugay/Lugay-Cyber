
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { ModuleType, TerminalLine, GeoNode } from './types';
import TerminalEngine from './components/TerminalEngine';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import ModuleView from './components/ModuleView';

// --- BOOT SCREEN COMPONENT ---
const BootScreen: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
  const [lines, setLines] = useState<string[]>([]);
  const bootText = [
    "INITIALIZING LUGAY_KERNEL_V3.0...",
    "LOADING MODULES: [ OK ]",
    "CHECKING MEMORY INTEGRITY... [ OK ]",
    "DECRYPTING SECURE KEYS... [ SUCCESS ]",
    "ESTABLISHING UPLINK TO SATELLITE NODE 7...",
    "HANDSHAKE ACCEPTED.",
    "MOUNTING FILE SYSTEM (READ-ONLY)...",
    "LOADING NEON_GRAPHICS_ENGINE...",
    "SYSTEM READY."
  ];

  useEffect(() => {
    let delay = 0;
    bootText.forEach((text, index) => {
      delay += Math.random() * 300 + 100;
      setTimeout(() => {
        setLines(prev => [...prev, text]);
        if (index === bootText.length - 1) {
          setTimeout(onComplete, 800);
        }
      }, delay);
    });
  }, []);

  return (
    <div className="h-screen w-screen bg-black text-[#00ff41] font-mono p-10 text-xs md:text-sm flex flex-col justify-end pb-20 z-[3000] fixed inset-0">
      {lines.map((line, i) => (
        <div key={i} className="mb-1">{`> ${line}`}</div>
      ))}
      <div className="animate-pulse mt-2">_</div>
    </div>
  );
};

// --- SECURITY LOCKOUT COMPONENT ---
const SecurityLockout: React.FC<{ onReEngage: () => void }> = ({ onReEngage }) => (
  <div className="fixed inset-0 z-[9999] bg-black flex flex-col items-center justify-center text-center p-6 animate-in fade-in duration-300">
    <div className="border-4 border-red-600 p-8 max-w-2xl w-full bg-red-950/10 shadow-[0_0_100px_rgba(220,38,38,0.5)]">
      <h1 className="text-4xl md:text-6xl font-black text-red-500 mb-4 tracking-tighter glitch-effect">SECURITY BREACH</h1>
      <p className="text-red-400 font-mono text-sm md:text-lg mb-8 tracking-[0.2em] uppercase">
        VISUAL CONNECTION LOST via ESCAPE SEQUENCE.<br/>
        FULLSCREEN MODE REQUIRED FOR OPERATIONAL SECURITY.
      </p>
      <button 
        onClick={onReEngage}
        className="bg-red-600 text-black px-8 py-4 font-black uppercase tracking-[0.3em] hover:bg-white transition-all shadow-[0_0_30px_rgba(220,38,38,0.6)]"
      >
        RE-ENGAGE SYSTEM
      </button>
    </div>
  </div>
);

const App: React.FC = () => {
  // States
  const [bootComplete, setBootComplete] = useState(false);
  const [isSystemActivated, setIsSystemActivated] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  // App Logic States
  const [activeModule, setActiveModule] = useState<ModuleType>(ModuleType.REPORTS);
  const [isTerminalOpen, setIsTerminalOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [remoteTrigger, setRemoteTrigger] = useState<{ target: string; timestamp: number } | null>(null);
  const [intelMap, setIntelMap] = useState<Record<string, GeoNode>>({});
  
  const [terminalHistory, setTerminalHistory] = useState<TerminalLine[]>([
    { text: "LUGAY CYBER CORE v3.0 INITIALIZED...", type: 'info', timestamp: new Date().toLocaleTimeString() },
    { text: "SYSTEM STATUS: OPTIMAL", type: 'success', timestamp: new Date().toLocaleTimeString() },
  ]);

  const addLog = useCallback((text: string, type: 'info' | 'success' | 'warning' | 'error' | 'command' = 'info') => {
    setTerminalHistory(prev => [...prev, { text, type, timestamp: new Date().toLocaleTimeString() }]);
  }, []);

  const updateIntel = useCallback((nodes: GeoNode[]) => {
    setIntelMap(prev => {
      const next = { ...prev };
      nodes.forEach(n => { if (n.ip) next[n.ip] = n; });
      return next;
    });
  }, []);

  const requestFullscreen = useCallback(() => {
    const docEl = document.documentElement;
    if (docEl.requestFullscreen) {
      docEl.requestFullscreen()
        .then(() => setIsFullscreen(true))
        .catch((err) => {
          console.warn(`Fullscreen request failed: ${err.message}`);
          // Still allow system activation even if FS fails (e.g. user blocked it), 
          // but state remains non-fullscreen which might trigger lockout if we were strict.
          // For UX, we set fullscreen true to avoid loop if browser denies it.
          setIsFullscreen(true); 
        });
    }
  }, []);

  const activateCore = () => {
    requestFullscreen();
    setIsSystemActivated(true);
    addLog("CORE_ACTIVATED: LUGAY_CYBER_CONTEXT_ESTABLISHED", "success");
    addLog("FULL_IMMERSIVE_MODE_ENABLED", "info");
  };

  const handleReEngage = () => {
    requestFullscreen();
  };

  // Listen for fullscreen changes to force lockout
  useEffect(() => {
    const handleFsChange = () => {
      const isFs = !!document.fullscreenElement;
      setIsFullscreen(isFs);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const handleTerminalCommand = (fullCommand: string) => {
    const parts = (fullCommand || "").trim().split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const args = parts.slice(1).join(' ');

    addLog(`> ${fullCommand}`, 'command');
    if (cmd === 'help') {
      addLog("COMMANDS: dashboard, footprint, url_scan, ip_scan, phone, geo, osint, clear", "info");
    } else if (cmd === 'clear') {
      setTerminalHistory([]);
    } else if (cmd === 'dashboard') {
      setActiveModule(ModuleType.REPORTS);
    } else if (cmd === 'osint') {
      setActiveModule(ModuleType.OSINT_TOOLS);
      if (args) setRemoteTrigger({ target: args, timestamp: Date.now() });
    } else if (cmd === 'url_scan' || cmd === 'footprint') {
      setActiveModule(cmd === 'url_scan' ? ModuleType.URL_SCAN : ModuleType.FOOTPRINT);
      if (args) setRemoteTrigger({ target: args, timestamp: Date.now() });
    } else {
      addLog(`ERR: UNKNOWN_${cmd.toUpperCase()}`, "error");
    }
  };

  // 1. Boot Screen
  if (!bootComplete) {
    return <BootScreen onComplete={() => setBootComplete(true)} />;
  }

  // 2. Initial Authentication Screen (Before System Entry)
  if (!isSystemActivated) {
    return (
      <div className="h-[100dvh] w-screen bg-black flex flex-col items-center justify-center p-6 text-center font-mono overflow-hidden fixed inset-0 z-[2000]">
        <div className="mb-12 animate-pulse text-center">
          <div className="text-[10px] text-[#00ff41]/60 tracking-[1.5em] uppercase mb-6">IDENTITY_VERIFIED</div>
          <h1 className="text-5xl md:text-8xl font-black text-[#00ff41] tracking-tighter mb-4 uppercase select-none leading-none">LUGAY CYBER</h1>
          <h2 className="text-2xl md:text-4xl font-black text-[#bc00ff] tracking-[0.8em] uppercase select-none">CORE v3.0</h2>
        </div>
        
        <div className="relative group">
          <div className="absolute -inset-1 bg-[#00ff41] rounded-none opacity-20 group-hover:opacity-100 blur transition duration-1000 group-hover:duration-200"></div>
          <button 
            onClick={activateCore} 
            className="relative px-20 py-8 bg-black border border-[#00ff41] text-[#00ff41] font-black uppercase tracking-[0.5em] shadow-[0_0_50px_rgba(0,255,65,0.15)] hover:bg-[#00ff41] hover:text-black hover:shadow-[0_0_80px_rgba(0,255,65,0.6)] transition-all duration-500 transform active:scale-95 text-xl"
          >
            INITIALIZE_SYSTEM
          </button>
        </div>
        
        <div className="mt-16 text-[8px] text-gray-800 tracking-[0.5em] font-bold uppercase animate-pulse">
          SECURE_ENVIRONMENT_REQUIRED // FULLSCREEN_FORCE
        </div>
      </div>
    );
  }

  // 3. Security Lockout (If user escapes fullscreen)
  if (isSystemActivated && !isFullscreen) {
    return <SecurityLockout onReEngage={handleReEngage} />;
  }

  // 4. Main Application
  return (
    <div className="flex h-[100dvh] w-screen bg-black text-[#00ff41] font-mono overflow-hidden fixed inset-0 select-none">
      <Sidebar 
        activeModule={activeModule} 
        onModuleChange={(m) => { setActiveModule(m); setIsSidebarOpen(false); }} 
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        addLog={addLog}
      />
      
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/90 z-[95] md:hidden backdrop-blur-xl transition-all duration-500"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <main className="flex-1 flex flex-col relative overflow-hidden h-full z-10">
        <header className="h-16 border-b border-[#003300] flex items-center justify-between px-6 bg-[#050505] shrink-0 z-50">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(true)} 
              className="md:hidden text-[#00ff41] border border-[#00ff41]/40 p-2 hover:bg-[#00ff41]/10 rounded-sm"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16m-7 6h7" />
              </svg>
            </button>
            <h1 className="text-xs font-black tracking-[0.3em] flex items-center gap-3">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#bc00ff] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#bc00ff]"></span>
              </span>
              <span className="hidden sm:inline">LUGAY_CYBER_v3.0</span>
            </h1>
          </div>
          
          <div className="flex items-center gap-2 sm:gap-4">
            <div className="hidden lg:flex items-center gap-6 mr-8 text-[9px] text-gray-600 tracking-widest font-bold uppercase">
              <div>CPU_LOAD: 12%</div>
              <div>MEMORY: 4.2GB</div>
              <div>OS: LUGAY_OS_V3</div>
            </div>
            {/* Fullscreen toggle removed from UI since it is now enforced */}
            <div className="text-[9px] border border-[#bc00ff]/50 px-4 py-2 font-black uppercase tracking-widest bg-[#bc00ff] text-black shadow-[0_0_15px_#bc00ff]">
              SECURE_LINK_ACTIVE
            </div>
            <button 
              className={`text-[9px] border border-[#00ff41]/50 px-4 py-2 font-black uppercase tracking-widest transition-all ${isTerminalOpen ? 'bg-[#00ff41] text-black shadow-[0_0_15px_#00ff41]' : 'text-[#00ff41] hover:bg-[#00ff41]/10'}`} 
              onClick={() => setIsTerminalOpen(!isTerminalOpen)}
            >
              {isTerminalOpen ? 'KILL_TERM' : 'SYNC_TERM'}
            </button>
          </div>
        </header>

        <div className="flex-1 flex overflow-hidden relative w-full h-full">
          <div className={`flex-1 overflow-y-auto ${isTerminalOpen ? 'hidden lg:block' : 'block'} w-full bg-[#020202]`}>
            <div className="w-full h-full">
              {activeModule === ModuleType.REPORTS ? (
                <Dashboard addLog={addLog} />
              ) : (
                <ModuleView 
                  module={activeModule} 
                  addLog={addLog} 
                  remoteTrigger={remoteTrigger} 
                  onIntelAcquired={updateIntel} 
                />
              )}
            </div>
          </div>
          
          <div className={`${isTerminalOpen ? 'flex' : 'hidden'} w-full lg:w-[450px] border-l border-[#003300] bg-black absolute inset-0 z-40 lg:relative lg:z-0 flex-col h-full shadow-[-20px_0_40px_rgba(0,0,0,0.8)]`}>
            <TerminalEngine 
              history={terminalHistory} 
              onCommand={handleTerminalCommand} 
              intelMap={intelMap} 
            />
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
