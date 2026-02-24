
export enum ModuleType {
  PHONE = 'PHONE',
  FOOTPRINT = 'FOOTPRINT',
  DEEP_WEB = 'DEEP_WEB',
  GEO = 'GEO',
  FACE_RECON = 'FACE_RECON',
  IMAGE_RECON = 'IMAGE_RECON',
  DB_RECON = 'DB_RECON',
  REPORTS = 'REPORTS',
  SOCIAL_GRAPH = 'SOCIAL_GRAPH',
  URL_SCAN = 'URL_SCAN',
  IP_PORT_SCAN = 'IP_PORT_SCAN',
  OSINT_TOOLS = 'OSINT_TOOLS'
}

export interface OSINTFeed {
  id: string;
  name: string;
  url: string;
  status: 'active' | 'syncing' | 'error' | 'idle';
  lastSync: string;
  entryCount: number;
  type: 'API' | 'RSS' | 'WEBSOCKET';
}

export interface FeedEntry {
  id: string;
  feedId: string;
  feedName: string;
  timestamp: string;
  summary: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  tags: string[];
}

export interface IntelCard {
  id: string;
  type: 'IDENTITY' | 'NETWORK' | 'BREACH' | 'FINANCIAL' | 'SOCIAL' | 'LOCATION' | 'DEVICE' | 'DARKWEB';
  title: string;
  riskLevel: 'SAFE' | 'WARNING' | 'CRITICAL' | 'UNKNOWN';
  data: Record<string, string>;
  icon?: string;
  timestamp?: string;
}

export interface TraceData {
  id: string;
  type: ModuleType;
  timestamp: string;
  status: 'pending' | 'scanning' | 'complete' | 'error';
  target: string;
  results: any;
  riskScore: number;
}

export interface TerminalLine {
  text: string;
  type: 'info' | 'warning' | 'error' | 'success' | 'command';
  timestamp: string;
}

export interface OSINTResult {
  analysis: string;
  cards: IntelCard[];
  geoNodes: GeoNode[];
  sources: { title: string; uri: string }[];
  ports?: any[];
}

export interface GeoNode {
  ip: string;
  lat: number;
  lng: number;
  location: string;
  isp?: string;
  type?: string;
  nearby_infrastructure?: string[];
}
