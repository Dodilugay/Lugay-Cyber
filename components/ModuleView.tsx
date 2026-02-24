
import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { ModuleType, GeoNode, IntelCard, OSINTResult } from '../types';
import { GeminiOSINTService } from '../services/geminiService';
import { Icons } from '../constants';
import L from 'leaflet';

interface ModuleViewProps {
  module: ModuleType;
  addLog: (text: string, type?: any) => void;
  remoteTrigger?: { target: string; timestamp: number } | null;
  onIntelAcquired?: (nodes: GeoNode[]) => void;
}

// --- SUB-COMPONENTS ---

const ThreatGauge: React.FC<{ score: number, isDeepWeb: boolean }> = ({ score, isDeepWeb }) => {
  const radius = 70;
  const strokeWidth = 14;
  const normalizedRadius = radius - strokeWidth / 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const arcLength = circumference / 2;
  const strokeDashoffset = arcLength - (score / 100) * arcLength;

  const colorConfig = useMemo(() => {
    if (isDeepWeb) return { text: 'text-[#ff003c]', stroke: '#ff003c', bg: 'bg-[#ff003c]/10' };
    if (score > 80) return { text: 'text-red-500', stroke: '#ff3131', bg: 'bg-red-500/10' };
    if (score > 50) return { text: 'text-orange-500', stroke: '#f97316', bg: 'bg-orange-500/10' };
    return { text: 'text-[#00ff41]', stroke: '#00ff41', bg: 'bg-green-500/10' };
  }, [score, isDeepWeb]);

  return (
    <div className="flex flex-col items-center justify-center py-4 relative">
      <div className="relative h-[90px] w-[130px] flex items-end justify-center overflow-hidden">
        <svg height="130" width="130" className="transform -rotate-180">
          <circle stroke="#111" fill="transparent" strokeWidth={strokeWidth} strokeDasharray={`${arcLength} ${circumference}`} r={normalizedRadius} cx="65" cy="65" />
          <circle 
            stroke={colorConfig.stroke} 
            fill="transparent" 
            strokeWidth={strokeWidth} 
            strokeDasharray={`${arcLength} ${circumference}`} 
            style={{ strokeDashoffset, transition: 'stroke-dashoffset 1.5s ease-out' }} 
            strokeLinecap="butt" 
            r={normalizedRadius} 
            cx="65" 
            cy="65" 
            className={score > 80 ? 'animate-pulse' : ''} 
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-end pb-1">
          <span className={`text-3xl font-black leading-none ${colorConfig.text}`}>{score}<span className="text-[10px] ml-0.5">%</span></span>
          <div className={`text-[7px] font-black tracking-widest mt-1 px-1.5 py-0.5 rounded-sm border ${colorConfig.text} ${colorConfig.bg} border-current uppercase`}>RISK_LEVEL</div>
        </div>
      </div>
    </div>
  );
};

const TorButton: React.FC<{ url: string }> = ({ url }) => {
  const [copied, setCopied] = useState(false);

  const handleTorClick = (e: React.MouseEvent) => {
    // If it's a valid http onion link, try to open it. 
    // Android will often ask which app to use if Tor Browser is installed.
    // However, safety measures in Chrome might block non-standard ports or schemes.
    // Standard clipboard fallback is best for Tor.
    if (navigator.userAgent.match(/Android/i)) {
      window.open(url, '_blank');
    } else {
       // Desktop or generic fallback
       handleCopy();
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mt-1 flex gap-2">
      <a 
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex-1 bg-[#bc00ff]/20 hover:bg-[#bc00ff] hover:text-white border border-[#bc00ff] text-[#bc00ff] text-[8px] font-black uppercase tracking-widest py-1.5 px-3 flex items-center justify-center gap-2 transition-all"
      >
        <span>LAUNCH TOR</span>
        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
      </a>
      <button
        onClick={handleCopy}
        className="px-3 border border-gray-600 hover:border-white text-gray-400 hover:text-white transition-colors"
        title="Copy Onion Link"
      >
        {copied ? '✓' : <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" /></svg>}
      </button>
    </div>
  );
};

const IntelCardItem: React.FC<{ card: IntelCard, index: number, isDeepWeb: boolean }> = ({ card, index, isDeepWeb }) => {
  const riskColor = card.riskLevel === 'CRITICAL' ? 'text-red-500 border-red-500' : 
                   card.riskLevel === 'WARNING' ? 'text-yellow-500 border-yellow-500' : 
                   (isDeepWeb ? 'text-[#bc00ff] border-[#bc00ff]' : 'text-[#00ff41] border-[#00ff41]');
  
  const bgClass = isDeepWeb 
    ? (card.riskLevel === 'CRITICAL' ? 'bg-red-950/20' : 'bg-[#1a0022]/40') 
    : (card.riskLevel === 'CRITICAL' ? 'bg-red-950/20' : 'bg-[#001100]/40');

  const cardData = card.data || {};

  return (
    <div 
      className={`relative border-l-2 p-4 ${bgClass} ${riskColor} border-opacity-60 hover:bg-white/5 transition-all duration-500 animate-fade-in-up opacity-0`}
      style={{ animationDelay: `${index * 100}ms`, borderLeftColor: 'currentColor' }}
    >
      <div className="absolute top-0 right-0 p-1 opacity-50">
        {card.type === 'DARKWEB' && <Icons.Shield />}
        {card.type === 'IDENTITY' && <Icons.FaceID />}
        {card.type === 'NETWORK' && <Icons.Database />}
        {card.type === 'LOCATION' && <Icons.Globe />}
      </div>
      
      <div className="text-[9px] font-black tracking-[0.2em] uppercase opacity-70 mb-2">{card.type}</div>
      <h3 className="text-sm font-bold mb-4 uppercase tracking-wider text-white">{card.title}</h3>
      
      <div className="space-y-3">
        {Object.entries(cardData).map(([key, value], i) => {
          const isOnion = typeof value === 'string' && value.includes('.onion') && (value.startsWith('http') || value.startsWith('https'));
          
          return (
            <div key={i} className="flex flex-col border-b border-white/5 pb-2 last:border-0">
              <div className="flex justify-between items-start text-[10px]">
                <span className="text-gray-500 font-mono uppercase mr-2">{key}:</span>
                <span className={`font-mono text-right break-all ${card.riskLevel === 'CRITICAL' ? 'text-red-400' : 'text-gray-300'}`}>
                  {typeof value === 'string' ? value : JSON.stringify(value)}
                </span>
              </div>
              {isOnion && <TorButton url={value as string} />}
            </div>
          );
        })}
      </div>
      
      {card.riskLevel === 'CRITICAL' && (
        <div className="mt-3 text-[9px] bg-red-500/20 text-red-500 px-2 py-1 text-center font-black uppercase animate-pulse">
          ⚠️ CRITICAL_FLAG_DETECTED
        </div>
      )}
    </div>
  );
};

const GeoMap: React.FC<{ nodes: GeoNode[], isDeepWeb: boolean }> = ({ nodes, isDeepWeb }) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);

  const primaryColor = isDeepWeb ? '#bc00ff' : '#00ff41'; // Neon Purple or Neon Green

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      mapInstanceRef.current = L.map(mapContainerRef.current, {
        center: [20, 0],
        zoom: 2,
        zoomControl: false,
        attributionControl: false,
      });

      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        className: isDeepWeb ? 'deep-web-tiles' : 'neon-map-tiles',
        subdomains: 'abcd',
        maxZoom: 18
      }).addTo(mapInstanceRef.current);

      markersRef.current = L.layerGroup().addTo(mapInstanceRef.current);
    }

    const map = mapInstanceRef.current;
    markersRef.current?.clearLayers();

    const validNodes = nodes.filter(n => 
      n && typeof n.lat === 'number' && typeof n.lng === 'number' && !isNaN(n.lat) && !isNaN(n.lng)
    );

    if (validNodes.length > 0) {
      const bounds = L.latLngBounds([]);
      
      // Draw Flow Path
      if (validNodes.length > 1) {
        const pathPoints = validNodes.map(n => [n.lat, n.lng] as L.LatLngExpression);
        L.polyline(pathPoints, {
          color: primaryColor,
          weight: 1.5,
          opacity: 0.4,
          dashArray: '10, 10',
          className: 'neon-polyline'
        }).addTo(markersRef.current!);
      }

      validNodes.forEach((node) => {
        const latlng: L.LatLngExpression = [node.lat, node.lng];
        bounds.extend(latlng);
        
        // Differentiate colors based on node type
        let nodeColor = primaryColor;
        if (node.type === 'server') nodeColor = '#00f3ff'; // Neon Cyan
        if (node.type === 'infrastructure') nodeColor = '#ff9500'; // Neon Orange
        if (node.nearby_infrastructure?.length) nodeColor = '#ff3131'; // Neon Red for high-value targets

        const customIcon = L.divIcon({
          className: 'custom-neon-marker',
          html: `
            <div class="relative flex items-center justify-center">
              <div class="absolute w-6 h-6 rounded-full animate-ping opacity-20" style="background: ${nodeColor}"></div>
              <div class="w-3 h-3 rounded-full border border-white/40 shadow-[0_0_15px_${nodeColor}]" style="background: ${nodeColor}"></div>
            </div>
          `,
          iconSize: [24, 24],
        });
        
        L.marker(latlng, { icon: customIcon })
          .bindPopup(`<div class="bg-black text-[10px] font-mono p-1 border border-${nodeColor}">
            <div class="font-bold uppercase" style="color: ${nodeColor}">${node.ip || 'NODE'}</div>
            <div class="text-gray-400">${node.location}</div>
          </div>`)
          .addTo(markersRef.current!);
      });
      
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 8 });
    }
  }, [nodes, isDeepWeb, primaryColor]);

  return (
    <div className={`w-full h-80 border-b ${isDeepWeb ? 'border-[#bc00ff]' : 'border-[#00ff41]'} relative overflow-hidden bg-black`}>
      <div ref={mapContainerRef} className="w-full h-full opacity-80" />
      <div className="absolute top-2 left-2 z-[500] text-[9px] font-black uppercase tracking-widest text-white/50 bg-black/80 px-2 py-1 border border-white/10">GEOSPATIAL_RECON_LAYER</div>
      <div className="absolute bottom-2 right-2 z-[500] flex gap-2">
        <div className="flex items-center gap-1 bg-black/80 px-2 py-1 border border-white/10">
          <div className="w-1.5 h-1.5 rounded-full bg-[#00ff41]"></div>
          <span className="text-[7px] text-gray-400 uppercase">Target</span>
        </div>
        <div className="flex items-center gap-1 bg-black/80 px-2 py-1 border border-white/10">
          <div className="w-1.5 h-1.5 rounded-full bg-[#00f3ff]"></div>
          <span className="text-[7px] text-gray-400 uppercase">Server</span>
        </div>
        <div className="flex items-center gap-1 bg-black/80 px-2 py-1 border border-white/10">
          <div className="w-1.5 h-1.5 rounded-full bg-[#ff3131]"></div>
          <span className="text-[7px] text-gray-400 uppercase">Infra</span>
        </div>
      </div>
    </div>
  );
};

const DeepWebOverlay: React.FC = () => (
  <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
    <div className="absolute inset-0 bg-[url('https://media.giphy.com/media/oEI9uBYSzLpBK/giphy.gif')] opacity-[0.03] mix-blend-screen bg-cover"></div>
    <div className="absolute inset-0 bg-gradient-to-b from-[#2a0000]/20 to-black"></div>
  </div>
);

// --- MAIN MODULE VIEW ---

const ModuleView: React.FC<ModuleViewProps> = ({ module, addLog, remoteTrigger, onIntelAcquired }) => {
  const [target, setTarget] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [scanStage, setScanStage] = useState('');
  const [results, setResults] = useState<OSINTResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  const isDeepWeb = module === ModuleType.DEEP_WEB;
  const themeColor = isDeepWeb ? '#bc00ff' : '#00ff41';
  const borderColor = isDeepWeb ? 'border-[#bc00ff]' : 'border-[#00ff41]';
  const textColor = isDeepWeb ? 'text-[#bc00ff]' : 'text-[#00ff41]';

  const scanStages = [
    "INITIALIZING_HANDSHAKE...",
    "RESOLVING_DNS_POINTERS...",
    "BYPASSING_FIREWALL_RULES...",
    "CRAWLING_HIDDEN_DIRECTORIES...",
    "DECRYPTING_SSL_HEADERS...",
    "CROSS_REFERENCING_LEAK_DBS...",
    "ASSEMBLING_INTEL_PACKETS..."
  ];

  const handleScan = useCallback(async (overriddenTarget?: string) => {
    const activeTarget = overriddenTarget || target;
    if (!activeTarget && module !== ModuleType.FACE_RECON && module !== ModuleType.IMAGE_RECON) return;

    setIsScanning(true);
    setResults(null);
    addLog(`INITIATING ${module} SEQUENCE ON [ ${activeTarget || 'IMAGE_DATA'} ]`, 'command');

    // Simulated Scan Stages
    let stageIdx = 0;
    const stageInterval = setInterval(() => {
      if (stageIdx < scanStages.length) {
        setScanStage(scanStages[stageIdx]);
        stageIdx++;
      }
    }, 400);

    try {
      const gemini = new GeminiOSINTService();
      let findings: any;
      const getBase64 = (data: string | null) => (!data ? "" : data.includes(',') ? data.split(',')[1] : data);

      // Routing logic
      if (module === ModuleType.DEEP_WEB) {
        findings = await gemini.performDeepWebScan(activeTarget);
      } else if (module === ModuleType.FOOTPRINT) {
        findings = await gemini.performDigitalFootprint(activeTarget);
      } else if (module === ModuleType.URL_SCAN) {
        findings = await gemini.performUrlAnalysis(activeTarget);
      } else if (module === ModuleType.IP_PORT_SCAN) {
        findings = await gemini.performIpPortScan(activeTarget);
      } else if (module === ModuleType.OSINT_TOOLS) {
        findings = await gemini.performOsintToolsScan(activeTarget);
      } else if (module === ModuleType.FACE_RECON && selectedImage) {
        findings = await gemini.performFacialOSINT({ data: getBase64(selectedImage), mimeType: 'image/jpeg' }, activeTarget);
      } else if (module === ModuleType.IMAGE_RECON && selectedImage) {
        findings = await gemini.performReverseImageSearch({ data: getBase64(selectedImage), mimeType: 'image/jpeg' }, activeTarget);
      } else {
        findings = await gemini.performDeepSearch(activeTarget, module);
      }

      clearInterval(stageInterval);
      
      // Ensure we have a valid result structure even if API returns partial data
      setResults({
        analysis: findings.analysis || "No summary provided.",
        cards: findings.cards || [],
        geoNodes: findings.geoNodes || [],
        sources: findings.sources || [],
        ports: findings.ports
      });

      if (findings.geoNodes?.length) onIntelAcquired?.(findings.geoNodes);
      addLog(`[SUCCESS] TARGET_ACQUIRED: ${findings.cards?.length || 0} DATA_POINTS`, 'success');

    } catch (error: any) {
      clearInterval(stageInterval);
      addLog(`[FATAL] SCAN_ABORTED: ${error.message}`, 'error');
    } finally {
      setIsScanning(false);
      setScanStage('');
    }
  }, [module, target, selectedImage, addLog, onIntelAcquired, scanStages]);

  useEffect(() => {
    if (remoteTrigger) {
      setTarget(remoteTrigger.target);
      handleScan(remoteTrigger.target);
    }
  }, [remoteTrigger, handleScan]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setSelectedImage(reader.result as string);
      reader.readAsDataURL(file);
      addLog(`MEDIA_BUFFER_LOADED: ${file.name}`, 'info');
    }
  };

  const calculateRisk = () => {
    if (!results) return 0;
    const criticals = results.cards.filter(c => c.riskLevel === 'CRITICAL').length;
    const warnings = results.cards.filter(c => c.riskLevel === 'WARNING').length;
    let score = 20; // Base risk
    score += criticals * 25;
    score += warnings * 10;
    return Math.min(100, score);
  };

  return (
    <div className={`w-full min-h-full pb-24 relative overflow-x-hidden ${isDeepWeb ? 'bg-[#050005]' : 'bg-[#020202]'}`}>
      {isDeepWeb && <DeepWebOverlay />}
      
      {/* --- INPUT SECTION --- */}
      <div className={`relative z-10 p-6 md:p-10 border-b ${borderColor} bg-black/80 backdrop-blur-sm shadow-[0_10px_30px_rgba(0,0,0,0.5)]`}>
        <div className="flex justify-between items-start mb-6">
          <div>
            <div className={`text-[10px] font-black tracking-[0.4em] uppercase mb-1 ${textColor} opacity-60`}>ACTIVE_MODULE</div>
            <h2 className={`text-3xl md:text-5xl font-black tracking-tighter uppercase ${textColor} drop-shadow-[0_0_10px_rgba(0,255,0,0.3)]`}>
              {module.replace('_', ' ')}
            </h2>
          </div>
          {isScanning && (
             <div className="flex items-center gap-3">
               <span className={`text-[10px] font-mono ${textColor} animate-pulse`}>{scanStage}</span>
               <div className={`w-4 h-4 border-2 border-t-transparent rounded-full animate-spin ${borderColor}`}></div>
             </div>
          )}
        </div>

        {/* Image Input for Recon */}
        {(module === ModuleType.FACE_RECON || module === ModuleType.IMAGE_RECON) && (
          <div className="mb-6">
            <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" />
            <button 
              onClick={() => fileInputRef.current?.click()}
              className={`w-full py-12 border-2 border-dashed ${isDeepWeb ? 'border-[#bc00ff]/30 hover:border-[#bc00ff]' : 'border-[#00ff41]/30 hover:border-[#00ff41]'} transition-all bg-black/40 flex flex-col items-center gap-4 group`}
            >
              {selectedImage ? (
                <img src={selectedImage} alt="Preview" className={`h-40 border ${borderColor} shadow-lg object-contain`} />
              ) : (
                <>
                  <Icons.FaceID />
                  <span className={`text-[11px] uppercase font-black tracking-[0.3em] ${textColor} group-hover:scale-105 transition-transform`}>
                    UPLOAD_SOURCE_MEDIA
                  </span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Text Input */}
        <div className="flex flex-col md:flex-row gap-0 md:gap-0 border border-[#333] shadow-2xl">
          <input 
            type="text" 
            value={target} 
            onChange={(e) => setTarget(e.target.value)} 
            onKeyDown={(e) => e.key === 'Enter' && handleScan()}
            placeholder={isDeepWeb ? "ENTER_ONION_URL_OR_KEYWORD..." : `ENTER_${module}_TARGET...`}
            className={`flex-1 bg-black p-5 outline-none font-mono text-lg text-white placeholder-gray-700 focus:bg-[#0a0a0a] transition-colors`}
          />
          <button 
            disabled={isScanning} 
            onClick={() => handleScan()} 
            className={`px-10 py-5 font-black uppercase tracking-[0.2em] transition-all hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed ${isDeepWeb ? 'bg-[#bc00ff] text-black' : 'bg-[#00ff41] text-black'}`}
          >
            {isScanning ? 'SCANNING' : 'EXECUTE'}
          </button>
        </div>
      </div>

      {/* --- RESULTS SECTION --- */}
      {results && (
        <div className="relative z-10 animate-fade-in-up">
          
          {/* Map Strip */}
          {results.geoNodes.length > 0 && <GeoMap nodes={results.geoNodes} isDeepWeb={isDeepWeb} />}
          
          {/* Nearby Infrastructure Overlay (if available) */}
          {results.geoNodes.some(n => n.nearby_infrastructure?.length) && (
            <div className={`px-6 md:px-10 py-4 border-b ${borderColor} bg-black/40 flex flex-wrap gap-4 items-center`}>
              <span className={`text-[9px] font-black uppercase tracking-widest ${textColor} opacity-60`}>NEARBY_INFRASTRUCTURE:</span>
              {results.geoNodes.flatMap(n => n.nearby_infrastructure || []).map((infra, idx) => (
                <div key={idx} className={`px-2 py-1 border ${borderColor} bg-black text-[9px] font-mono ${textColor} flex items-center gap-2`}>
                  <div className={`w-1 h-1 rounded-full ${isDeepWeb ? 'bg-[#bc00ff]' : 'bg-[#00ff41]'} animate-pulse`}></div>
                  {infra}
                </div>
              ))}
            </div>
          )}
          
          <div className="p-6 md:p-10 grid grid-cols-1 xl:grid-cols-4 gap-8">
            
            {/* Left: Cards Grid */}
            <div className="xl:col-span-3 space-y-8">
              {/* Analysis Summary */}
              <div className={`p-6 border-l-4 ${borderColor} bg-black/60 backdrop-blur-md`}>
                <h3 className={`text-[10px] font-black uppercase tracking-widest mb-3 ${textColor}`}>TACTICAL_SUMMARY</h3>
                <p className="font-mono text-sm md:text-base text-gray-300 leading-relaxed max-w-4xl">
                  {results.analysis}
                </p>
              </div>

              {/* Data Cards */}
              {results.cards.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {results.cards.map((card, idx) => (
                    <IntelCardItem key={idx} card={card} index={idx} isDeepWeb={isDeepWeb} />
                  ))}
                </div>
              ) : (
                <div className="p-12 border border-dashed border-gray-800 text-center text-gray-600 font-mono text-xs uppercase tracking-widest">
                  NO_STRUCTURED_DATA_RETURNED
                </div>
              )}

              {/* Port Table (Legacy Support) */}
              {results.ports && results.ports.length > 0 && (
                <div className="mt-8 border border-gray-900 bg-black">
                  <div className={`px-4 py-2 text-[10px] font-black tracking-widest uppercase ${isDeepWeb ? 'bg-[#2a0000] text-red-500' : 'bg-[#001100] text-[#00ff41]'}`}>OPEN_PORTS_DETECTED</div>
                  <div className="grid grid-cols-3 md:grid-cols-6 gap-0 text-[10px] font-mono text-gray-400">
                    {results.ports.map((p, i) => (
                      <div key={i} className="p-3 border-r border-b border-gray-900 flex flex-col">
                        <span className="text-white font-bold">{p.port}</span>
                        <span className="opacity-50">{p.service}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right: Sidebar Stats */}
            <div className="space-y-6">
              <div className={`border ${borderColor} bg-black/80 p-6 text-center shadow-[0_0_20px_rgba(0,0,0,0.5)]`}>
                <ThreatGauge score={calculateRisk()} isDeepWeb={isDeepWeb} />
                <div className="mt-4 text-[9px] text-gray-500 font-mono">TARGET_VULNERABILITY_INDEX</div>
              </div>

              {results.sources.length > 0 && (
                <div className="bg-black/80 border border-gray-800 p-6 max-h-[60vh] overflow-y-auto custom-scrollbar">
                  <h3 className={`text-[10px] font-black uppercase tracking-widest mb-4 ${textColor} border-b border-gray-800 pb-2`}>INTELLIGENCE_SOURCES</h3>
                  <div className="space-y-3">
                    {results.sources.map((s, i) => (
                      <a key={i} href={s.uri} target="_blank" rel="noopener noreferrer" className="block group">
                        <div className="text-[10px] text-gray-300 font-bold group-hover:text-white transition-colors truncate">{s.title || 'Unknown Node'}</div>
                        <div className="text-[8px] text-gray-600 truncate font-mono mt-0.5 group-hover:text-[#00ff41]">{s.uri}</div>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
            
          </div>
        </div>
      )}
    </div>
  );
};

export default ModuleView;
