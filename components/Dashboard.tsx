import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { jsPDF } from 'jspdf';
import { Icons } from '../constants';
import { OSINTFeed, FeedEntry } from '../types';
import { GeminiOSINTService } from '../services/geminiService';

const INITIAL_CHART_DATA = [
  { name: 'Jan', scans: 45, breaches: 12 },
  { name: 'Feb', scans: 52, breaches: 18 },
  { name: 'Mar', scans: 38, breaches: 9 },
  { name: 'Apr', scans: 65, breaches: 24 },
  { name: 'May', scans: 48, breaches: 15 },
  { name: 'Jun', scans: 70, breaches: 32 },
];

const DEFAULT_FEEDS: OSINTFeed[] = [
  { id: 'f1', name: 'HIBP_MAIN_NODE', url: 'https://haveibeenpwned.com/api/v3', status: 'idle', lastSync: 'NEVER', entryCount: 0, type: 'API' },
  { id: 'f2', name: 'SHODAN_SCAN_CORE', url: 'https://api.shodan.io', status: 'active', lastSync: '10:14:02', entryCount: 142, type: 'API' },
  { id: 'f3', name: 'VIRUSTOTAL_INTEL', url: 'https://www.virustotal.com/api', status: 'idle', lastSync: 'NEVER', entryCount: 0, type: 'API' }
];

const CustomBarTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-black/95 border border-[#00ff41] p-2 shadow-lg font-mono">
        <div className="text-[9px] text-[#00ff41] font-black border-b border-[#00ff41]/30 pb-1 mb-1 tracking-widest">
          {label?.toUpperCase()}
        </div>
        <div className="space-y-0.5 text-[10px]">
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex justify-between items-center gap-4">
              <span className="text-gray-400 uppercase">{entry.name}:</span>
              <span style={{ color: entry.color }} className="font-bold">{entry.value}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
};

const Dashboard: React.FC<{ addLog: any }> = ({ addLog }) => {
  const [chartData, setChartData] = useState(INITIAL_CHART_DATA);
  const [feeds, setFeeds] = useState<OSINTFeed[]>(DEFAULT_FEEDS);
  const [ingestedData, setIngestedData] = useState<FeedEntry[]>([]);
  const [nextRefresh, setNextRefresh] = useState(60);
  
  // Filtering States
  const [filterSeverity, setFilterSeverity] = useState<string>('all');
  const [filterTag, setFilterTag] = useState<string>('');

  const generateReport = () => {
    addLog("INITIATING_PDF_GENERATION_ENGINE...", "command");
    try {
      const doc = new jsPDF();
      doc.setFillColor(0, 0, 0);
      doc.rect(0, 0, 210, 297, 'F');
      doc.setTextColor(0, 255, 65);
      doc.setFontSize(22);
      doc.text("LUGAY CYBER CORE v3.0", 20, 30);
      doc.save('LUGAY_CYBER_INTEL_REPORT.pdf');
      addLog("PDF_REPORT_SUCCESSFULLY_GENERATED", "success");
    } catch (e) {
      addLog("REPORT_GENERATION_ERROR", "error");
    }
  };

  const handleSyncFeed = async (feedId: string) => {
    const feed = feeds.find(f => f.id === feedId);
    if (!feed) return;
    setFeeds(prev => prev.map(f => f.id === feedId ? { ...f, status: 'syncing' } : f));
    try {
      const gemini = new GeminiOSINTService();
      const nodes = await gemini.analyzeExternalFeed(feed.name, feed.url);
      const newEntries: FeedEntry[] = nodes.map((n: any) => ({
        id: Math.random().toString(36).substr(2, 9),
        feedId: feed.id,
        feedName: feed.name,
        summary: n.summary,
        severity: (n.severity || 'low').toLowerCase() as any,
        tags: n.tags || [],
        timestamp: n.timestamp || new Date().toLocaleTimeString()
      }));
      setIngestedData(prev => [...newEntries, ...prev].slice(0, 50));
      setFeeds(prev => prev.map(f => f.id === feedId ? { 
        ...f, 
        status: 'active', 
        lastSync: new Date().toLocaleTimeString(),
        entryCount: f.entryCount + newEntries.length
      } : f));
      addLog(`SYNC_COMPLETE: ${feed.name} - ${newEntries.length} NEW_RECORDS`, "success");
    } catch (error) {
      setFeeds(prev => prev.map(f => f.id === feedId ? { ...f, status: 'error' } : f));
      addLog(`SYNC_ERROR: ${feed.name}`, "error");
    }
  };

  const refreshIntel = useCallback(() => {
    setChartData(prev => prev.map(item => ({
      ...item,
      scans: Math.max(10, item.scans + Math.floor(Math.random() * 11) - 5),
      breaches: Math.max(2, item.breaches + Math.floor(Math.random() * 5) - 2)
    })));
    setNextRefresh(60);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setNextRefresh(prev => (prev <= 1 ? (refreshIntel(), 60) : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [refreshIntel]);

  const filteredData = useMemo(() => {
    return ingestedData.filter(entry => {
      const matchesSeverity = filterSeverity === 'all' || entry.severity === filterSeverity;
      const matchesTag = filterTag === '' || 
        entry.tags.some(tag => tag.toLowerCase().includes(filterTag.toLowerCase())) ||
        entry.summary.toLowerCase().includes(filterTag.toLowerCase());
      return matchesSeverity && matchesTag;
    });
  }, [ingestedData, filterSeverity, filterTag]);

  const severityColors: Record<string, string> = {
    critical: 'text-red-500 border-red-900/50 bg-red-950/20',
    high: 'text-orange-500 border-orange-900/50 bg-orange-950/20',
    medium: 'text-yellow-500 border-yellow-900/50 bg-yellow-950/20',
    low: 'text-green-500 border-green-900/50 bg-green-950/20',
  };

  return (
    <div className="space-y-4 md:space-y-8 pb-10 w-full">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-0 md:gap-6">
        <div className="p-4 border-y md:border border-[#003300] bg-[#050505] md:rounded-lg">
          <div className="text-[9px] opacity-50 mb-1 uppercase tracking-widest">RECORDS_INDEXED</div>
          <div className="text-2xl md:text-3xl font-black text-[#00ff41]">12,482</div>
          <div className="text-[8px] mt-1 text-[#00ff41]/50 tracking-widest">SYNC: {nextRefresh}S</div>
        </div>
        <div className="p-4 border-y md:border border-[#003300] bg-[#050505] md:rounded-lg">
          <div className="text-[9px] opacity-50 mb-1 uppercase tracking-widest text-red-900">ACTIVE_THREATS</div>
          <div className="text-2xl md:text-3xl font-black text-red-500 animate-pulse">42</div>
          <div className="text-[8px] mt-1 text-red-500/50">ELEVATED</div>
        </div>
        <div className="p-4 border-y md:border border-[#003300] bg-[#050505] md:rounded-lg sm:col-span-2 lg:col-span-1">
          <div className="text-[9px] opacity-50 mb-1 uppercase tracking-widest text-[#00f3ff]/50">CONNECTED_NODES</div>
          <div className="text-2xl md:text-3xl font-black text-[#00f3ff]">{feeds.length} STREAMS</div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-0 md:gap-8">
        <div className="border-y md:border border-[#bc00ff]/30 bg-[#050505] p-4 md:p-6 md:rounded-lg h-[250px] md:h-[350px]">
          <h3 className="text-[10px] font-bold text-white uppercase tracking-widest mb-4 flex items-center gap-2">
            INTELLIGENCE_FLOW
          </h3>
          <div className="h-full pb-8">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" stroke="#003300" fontSize={8} />
                <YAxis stroke="#003300" fontSize={8} />
                <Tooltip content={<CustomBarTooltip />} />
                <Bar dataKey="scans" fill="#00ff41" />
                <Bar dataKey="breaches" fill="#bc00ff" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="border-y md:border border-[#bc00ff]/30 bg-[#050505] p-4 md:p-6 md:rounded-lg h-[300px] md:h-[350px] flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-[10px] font-bold text-white uppercase tracking-widest">EXTERNAL_NODES</h3>
          </div>
          <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
            {feeds.map(feed => (
              <div key={feed.id} className="p-2 bg-black border border-[#003300] rounded flex justify-between items-center text-[10px]">
                <div className="truncate flex-1">
                  <div className="font-bold text-white uppercase truncate">{feed.name}</div>
                  <div className="text-gray-600 truncate text-[8px]">{feed.url}</div>
                </div>
                <button 
                  onClick={() => handleSyncFeed(feed.id)} 
                  disabled={feed.status === 'syncing'}
                  className={`ml-2 p-1 border border-[#003300] transition-colors ${feed.status === 'syncing' ? 'text-yellow-500 animate-spin' : 'text-gray-500 hover:text-[#00f3ff]'}`}
                >
                  <Icons.Activity />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="border-y md:border border-[#330044] bg-[#020202] md:rounded-lg overflow-hidden flex flex-col">
        <div className="p-4 border-b border-[#003300] bg-[#050505] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <h3 className="text-[10px] font-bold text-[#00ff41] uppercase tracking-widest">LIVE_INGESTION_STREAM</h3>
          
          <div className="flex flex-wrap items-center gap-3">
            {/* Severity Filter Toggle */}
            <div className="flex items-center gap-1 border border-[#003300] p-1 bg-black">
              {['all', 'low', 'medium', 'high', 'critical'].map((sev) => (
                <button
                  key={sev}
                  onClick={() => setFilterSeverity(sev)}
                  className={`px-2 py-0.5 text-[8px] font-black uppercase tracking-tighter transition-all ${
                    filterSeverity === sev 
                      ? 'bg-[#00ff41] text-black' 
                      : 'text-gray-600 hover:text-[#00ff41]'
                  }`}
                >
                  {sev}
                </button>
              ))}
            </div>

            {/* Tag Search Input */}
            <div className="relative">
              <input 
                type="text"
                placeholder="FILTER_TAGS_OR_SUMMARY..."
                value={filterTag}
                onChange={(e) => setFilterTag(e.target.value)}
                className="bg-black border border-[#003300] text-[9px] px-3 py-1.5 outline-none focus:border-[#bc00ff] text-[#bc00ff] w-48 font-mono placeholder-gray-800"
              />
              {filterTag && (
                <button 
                  onClick={() => setFilterTag('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-gray-700 hover:text-white"
                >
                  [X]
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="max-h-[400px] overflow-y-auto p-4 space-y-2 bg-black/40">
          {filteredData.length > 0 ? filteredData.map((entry) => (
            <div key={entry.id} className={`p-3 border rounded-sm bg-black/80 transition-all hover:bg-black group ${severityColors[entry.severity] || 'border-[#111]'}`}>
              <div className="flex justify-between items-start text-[9px] mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-[#00f3ff] uppercase font-black tracking-widest">{entry.feedName}</span>
                  <span className={`px-1.5 py-0.5 border text-[7px] font-black uppercase ${severityColors[entry.severity]}`}>
                    {entry.severity}
                  </span>
                </div>
                <span className="text-gray-600 font-mono">{entry.timestamp}</span>
              </div>
              <p className="text-[11px] text-gray-300 font-mono leading-relaxed mb-2">{entry.summary}</p>
              {entry.tags && entry.tags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {entry.tags.map((tag, idx) => (
                    <span key={idx} className="text-[7px] bg-white/5 border border-white/10 px-1 text-gray-500 uppercase tracking-tighter group-hover:border-[#00ff41]/30 transition-colors">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )) : (
            <div className="py-20 text-center text-[9px] tracking-[0.5em] uppercase flex flex-col items-center gap-4">
              <div className="opacity-20">NO_DATA_MATCHES_CRITERIA</div>
              { (filterSeverity !== 'all' || filterTag !== '') && (
                <button 
                  onClick={() => { setFilterSeverity('all'); setFilterTag(''); }}
                  className="text-[#00ff41] border border-[#00ff41]/40 px-4 py-2 hover:bg-[#00ff41]/10 transition-all font-black"
                >
                  RESET_FILTERS
                </button>
              ) }
            </div>
          )}
        </div>
        
        <div className="p-2 border-t border-[#003300] bg-[#050505] text-[7px] text-gray-600 tracking-widest uppercase flex justify-between">
          <span>STREAM_BUFFER: {filteredData.length} NODES</span>
          <span>TOTAL_UNFILTERED: {ingestedData.length}</span>
        </div>
      </div>

      <div className="flex justify-end gap-2 p-4 md:p-0">
        <button onClick={generateReport} className="w-full md:w-auto px-6 py-3 border border-[#bc00ff] text-[#bc00ff] text-[10px] font-black uppercase tracking-widest hover:bg-[#bc00ff] hover:text-black transition-all flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(188,0,255,0.2)]">
           EXPORT_INTEL_REPORT
        </button>
      </div>
    </div>
  );
};

export default Dashboard;