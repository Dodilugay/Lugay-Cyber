import React from 'react';
import { ModuleType } from '../types';
import { Icons } from '../constants';

interface SidebarProps {
  activeModule: ModuleType;
  onModuleChange: (module: ModuleType) => void;
  isOpen: boolean;
  onClose: () => void;
  addLog: (text: string, type?: any) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeModule, onModuleChange, isOpen, onClose, addLog }) => {
  const menuItems = [
    { id: ModuleType.REPORTS, label: 'DASHBOARD', icon: Icons.Terminal, desc: 'System Core Overview' },
    { id: ModuleType.FOOTPRINT, label: 'FOOTPRINT', icon: Icons.Search, desc: 'Digital Fingerprint Mapper' },
    { id: ModuleType.URL_SCAN, label: 'URL_SCANNER', icon: Icons.Link, desc: 'Deep Domain Reconnaissance' },
    { id: ModuleType.IP_PORT_SCAN, label: 'IP_PORT_SCAN', icon: Icons.Database, desc: 'Network Surface Analysis' },
    { id: ModuleType.SOCIAL_GRAPH, label: 'SOCIAL_GRAPH', icon: Icons.Share, desc: 'Relationship Triangulation' },
    { id: ModuleType.FACE_RECON, label: 'FACE_RECON', icon: Icons.FaceID, desc: 'Biometric OSINT Engine' },
    { id: ModuleType.IMAGE_RECON, label: 'IMAGE_INTEL', icon: Icons.Search, desc: 'Reverse Image & Landmark Lookup' },
    { id: ModuleType.DB_RECON, label: 'DB_RECON', icon: Icons.Database, desc: 'Exposed Database Scraper' },
    { id: ModuleType.PHONE, label: 'PHONE_INTEL', icon: Icons.Phone, desc: 'Cellular Intelligence Suite' },
    { id: ModuleType.GEO, label: 'GEO_TRACK', icon: Icons.Globe, desc: 'Spatial Data Analysis' },
    { id: ModuleType.DEEP_WEB, label: 'DARK_SCAN', icon: Icons.Shield, desc: 'Breach & Darknet Monitor' },
    { id: ModuleType.OSINT_TOOLS, label: 'OSINT_TOOLS', icon: Icons.Search, desc: 'Social, IP & Domain Intelligence' },
  ];

  return (
    <aside className={`
      fixed inset-y-0 left-0 z-[100] w-72 sm:w-80 border-r border-[#003300] bg-[#020202] flex flex-col transform transition-all duration-500 ease-in-out shadow-[20px_0_50px_rgba(0,0,0,0.9)]
      md:relative md:translate-x-0 md:shadow-none
      ${isOpen ? 'translate-x-0 opacity-100' : '-translate-x-full opacity-0 md:opacity-100'}
    `}>
      <div className="p-8 flex justify-between items-start border-b border-[#003300]/40 bg-[#050505]">
        <button 
          onClick={() => { onModuleChange(ModuleType.REPORTS); onClose(); }}
          className="text-left group transition-all"
        >
          <h1 className="text-3xl font-black tracking-tighter leading-none text-[#00ff41] group-hover:text-white transition-colors">
            LUGAY<br />CYBER<br /><span className="text-[#bc00ff]">CORE</span>
          </h1>
          <div className="text-[10px] opacity-40 mt-3 font-bold tracking-[0.4em] uppercase group-hover:opacity-80 transition-opacity">LUGAY_CORE_v3.0</div>
        </button>
        <button 
          onClick={onClose} 
          className="p-3 text-[#bc00ff] hover:text-white hover:bg-[#bc00ff]/20 border border-[#bc00ff]/20 transition-all rounded-sm flex items-center justify-center md:hidden"
        >
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto custom-scrollbar bg-black/40">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => { onModuleChange(item.id); onClose(); }}
              className={`w-full group relative flex items-center gap-5 p-4 rounded-sm transition-all duration-300 border-l-2 ${
                activeModule === item.id 
                  ? 'bg-[#00ff41]/10 border-[#00ff41] shadow-[0_0_20px_rgba(0,255,65,0.05)]' 
                  : 'hover:bg-[#bc00ff]/5 border-transparent hover:border-[#bc00ff]/40'
              }`}
            >
              <div className={`transition-all duration-300 transform group-hover:scale-110 ${activeModule === item.id ? 'text-[#00ff41]' : 'text-gray-700 group-hover:text-[#bc00ff]'}`}>
                <Icon />
              </div>
              <div className="text-left overflow-hidden">
                <div className={`text-[11px] font-black tracking-[0.15em] transition-colors duration-300 uppercase ${activeModule === item.id ? 'text-[#00ff41]' : 'text-gray-500 group-hover:text-white'}`}>
                  {item.label}
                </div>
                <div className="text-[8px] text-gray-700 font-mono tracking-tighter group-hover:text-gray-500 transition-colors whitespace-nowrap overflow-hidden text-ellipsis uppercase mt-0.5">
                  {item.desc}
                </div>
              </div>
              {activeModule === item.id && (
                <div className="absolute right-4 w-1.5 h-1.5 bg-[#00ff41] rounded-full shadow-[0_0_10px_#00ff41]"></div>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-8 border-t border-[#003300] bg-[#050505]">
        <div className="text-[9px] text-gray-600 font-mono italic mb-6 flex items-center gap-3">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-500 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
          </span>
          UPLINK_STABLE // LUGAY_NODE
        </div>
        <button 
          onClick={() => window.location.reload()}
          className="w-full py-4 text-[9px] border border-red-900/40 text-red-900/60 hover:bg-red-600 hover:text-white hover:border-red-600 transition-all rounded-sm font-black uppercase tracking-[0.4em]"
        >
          KILL_SESSION
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;