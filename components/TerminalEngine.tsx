
import React, { useEffect, useRef, useState } from 'react';
import { TerminalLine, GeoNode } from '../types';

interface TerminalEngineProps {
  history: TerminalLine[];
  onCommand: (command: string) => void;
  intelMap?: Record<string, GeoNode>;
}

const COMMAND_SUGGESTIONS = [
  'dashboard', 'footprint', 'url_scan', 'social_graph', 'face_recon', 'db_recon', 'phone_intel', 'geo_track', 'dark_scan', 'help', 'clear', 'reboot'
];

const IPTooltip: React.FC<{ ip: string; info?: GeoNode }> = ({ ip, info }) => {
  const [show, setShow] = useState(false);
  return (
    <span 
      className="text-[#00f3ff] font-bold underline decoration-dotted cursor-help relative inline-block"
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
    >
      {ip}
      {show && info && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 p-3 bg-black border border-[#00f3ff] z-[100] w-56 rounded shadow-xl">
          <div className="text-[9px] text-[#00f3ff] border-b border-[#00f3ff]/30 pb-1 mb-2 font-black uppercase">IP_INTEL</div>
          <div className="space-y-1 text-[10px] text-white">
            <div><span className="text-gray-500">LOC:</span> {info.location}</div>
            <div><span className="text-gray-500">GEO:</span> {info.lat.toFixed(2)}, {info.lng.toFixed(2)}</div>
            <div className="mt-2 text-[8px] bg-cyan-900/40 p-1 rounded uppercase">{info.type || 'IDENTIFIED'}</div>
          </div>
        </div>
      )}
    </span>
  );
};

const TerminalEngine: React.FC<TerminalEngineProps> = ({ history, onCommand, intelMap = {} }) => {
  const [input, setInput] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [history]);

  useEffect(() => {
    const trimmed = (input || "").trim();
    const parts = trimmed.split(' ');
    const lastWord = parts[parts.length - 1]?.toLowerCase() || '';
    if (lastWord.length > 0) {
      setSuggestions(COMMAND_SUGGESTIONS.filter(cmd => cmd.startsWith(lastWord) && cmd !== lastWord));
    } else {
      setSuggestions([]);
    }
  }, [input]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim()) {
      onCommand(input.trim());
      setInput('');
    }
  };

  const renderTextWithIPs = (text: string = "") => {
    const ipRegex = /\b(?:\d{1,3}\.){3}\d{1,3}\b/g;
    const matches = text.match(ipRegex);
    if (!matches) return text;
    const parts = text.split(ipRegex);
    return parts.reduce((acc: any[], part, i) => {
      acc.push(part);
      if (matches[i]) {
        const ip = matches[i];
        acc.push(<IPTooltip key={i} ip={ip} info={intelMap[ip]} />);
      }
      return acc;
    }, []);
  };

  return (
    <div className="flex-1 flex flex-col p-4 font-mono text-xs overflow-hidden bg-black">
      <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-1 mb-4 custom-scrollbar">
        {history.map((line, idx) => (
          <div key={idx} className="animate-in fade-in slide-in-from-left-1">
            <span className="opacity-30 mr-2">[{line.timestamp}]</span>
            <span className={`
              ${line.type === 'error' ? 'text-red-500' : ''}
              ${line.type === 'warning' ? 'text-yellow-500' : ''}
              ${line.type === 'success' ? 'text-green-500' : ''}
              ${line.type === 'command' ? 'text-cyan-400' : ''}
              ${line.type === 'info' ? 'text-gray-500' : ''}
            `}>
              {renderTextWithIPs(line.text)}
            </span>
          </div>
        ))}
      </div>
      <form onSubmit={handleSubmit} className="flex items-center gap-2 border-t border-[#003300] pt-4">
        <span className="text-[#00ff41] font-black">root@trace#</span>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="flex-1 bg-transparent outline-none text-[#00ff41]"
          autoComplete="off"
          spellCheck="false"
        />
      </form>
    </div>
  );
};

export default TerminalEngine;
