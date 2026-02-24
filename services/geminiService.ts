
import { GoogleGenAI } from "@google/genai";
import { IntelCard } from "../types";

export class GeminiOSINTService {
  private ai: GoogleGenAI;

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  }

  // Helper to strip markdown JSON blocks if Gemini adds them
  private cleanJson(text: string): string {
    let clean = text.trim();
    if (clean.startsWith('```json')) {
      clean = clean.replace(/^```json/, '').replace(/```$/, '');
    } else if (clean.startsWith('```')) {
      clean = clean.replace(/^```/, '').replace(/```$/, '');
    }
    return clean;
  }

  // Helper to extract text parts safely without triggering thoughtSignature warnings
  private extractText(response: any): string {
    const parts = response.candidates?.[0]?.content?.parts;
    if (!parts) return '';
    return parts.map((p: any) => p.text || '').join('');
  }

  // Safely parse JSON or return a fallback structure
  private safeParse(text: string, defaultTitle: string = "RAW_DATA"): any {
    try {
      const clean = this.cleanJson(text);
      const parsed = JSON.parse(clean);
      // Ensure we always return an object, not null
      if (parsed === null || typeof parsed !== 'object') {
        throw new Error("Parsed JSON is null or not an object");
      }
      
      // Robustness: Filter out invalid geoNodes immediately
      if (parsed.geoNodes && Array.isArray(parsed.geoNodes)) {
         parsed.geoNodes = parsed.geoNodes.filter((n: any) => n && typeof n.lat === 'number' && typeof n.lng === 'number');
      }

      return parsed;
    } catch (e) {
      console.warn("JSON Parse Failed, falling back to raw text:", e);
      return {
        summary: "STRUCTURED_DATA_EXTRACTION_FAILED. DISPLAYING_RAW_OUTPUT.",
        cards: [
          {
            type: 'BREACH',
            title: defaultTitle,
            riskLevel: 'WARNING',
            data: { 'RAW_OUTPUT': text ? text.slice(0, 500) : "NO_DATA_RETURNED" } // Limit length for UI
          }
        ],
        geoNodes: [],
        sources: []
      };
    }
  }

  private async generate(model: string, contents: any, config: any = {}) {
    try {
      const response = await this.ai.models.generateContent({
        model,
        contents,
        config,
      });
      if (!response) throw new Error("EMPTY_RESPONSE");
      return response;
    } catch (error: any) {
      console.error("Gemini Engine Failure:", error);
      const msg = error.message || "INTERNAL_CORE_FAULT";
      throw new Error(msg);
    }
  }

  // --- GENERIC STRUCTURED SEARCH ---
  async performDeepSearch(target: string, module: string) {
    const systemPrompt = `You are LUGAY_CORE, an elite OSINT analysis engine. 
    Analyze the target: "${target}" using module: "${module}".
    
    PROTOCOL: REAL DATA ONLY. DO NOT SIMULATE. USE GOOGLE SEARCH TOOL.
    
    Structure:
    {
      "summary": "Tactical summary based on search findings.",
      "cards": [
        {
          "type": "IDENTITY" | "NETWORK" | "BREACH" | "FINANCIAL" | "SOCIAL" | "LOCATION" | "DEVICE" | "DARKWEB",
          "title": "Card Title",
          "riskLevel": "SAFE" | "WARNING" | "CRITICAL",
          "data": { "Key Label": "Value" } 
        }
      ],
      "geoNodes": [{"ip": "x.x.x.x", "lat": 0, "lng": 0, "location": "City, Country", "type": "server"}]
    }
    `;

    try {
      const response = await this.generate('gemini-3.1-pro-preview', systemPrompt, { 
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json"
      });

      const text = this.extractText(response);
      const data = this.safeParse(text || '{}', 'SEARCH_RESULTS');
      const sources = this.extractSources(response);

      return {
        analysis: data.summary || "Scan complete.",
        cards: data.cards || [],
        geoNodes: data.geoNodes || [],
        sources: [...(data.sources || []), ...sources]
      };
    } catch (e) {
      console.error(e);
      return { 
        analysis: "RAW_DATA_CORRUPTION. MANUAL_OVERRIDE_REQUIRED.", 
        cards: [], 
        geoNodes: [], 
        sources: [] 
      };
    }
  }

  // --- SPECIALIZED DIGITAL FOOTPRINT (REAL DATA ONLY) ---
  async performDigitalFootprint(target: string) {
    const prompt = `Perform a REAL-TIME DIGITAL FOOTPRINT SCAN for target: "${target}".
    
    STRICT PROTOCOL: 
    1. USE THE GOOGLE SEARCH TOOL. 
    2. DO NOT GENERATE FAKE OR SIMULATED DATA. 
    3. IF DATA IS NOT FOUND, RETURN "NOT_FOUND" IN THE VALUE FIELDS.
    
    SEARCH STRATEGY (DORKING):
    - Social: site:facebook.com OR site:instagram.com OR site:tiktok.com OR site:twitter.com OR site:youtube.com "${target}"
    - Professional: site:linkedin.com "${target}"
    - Academic/Gov: site:ac.id OR site:edu OR site:go.id "${target}"
    - General: "${target}" AND (Universitas OR Sekolah OR Perusahaan OR PT OR CV)

    OBJECTIVE: Recover traces across these pillars using LIVE SEARCH RESULTS:
    
    1. SOCIAL MEDIA IDENTITY
       - Extract Usernames, Real Names from profile titles.
       - Look for bios containing location or job info.
    
    2. PROFESSIONAL & ACADEMIC
       - Current Company or University.
       - Public records of employment or thesis/journals.
    
    3. GOVERNMENT & PUBLIC RECORDS
       - NIP (Civil Servant), PDDIKTI (Student Data), LPSE (Tender), or Court Rulings if public.
    
    OUTPUT FORMAT: JSON Only.
    {
      "summary": "Summary of confirmed public digital footprint.",
      "cards": [
        { 
          "type": "SOCIAL" | "IDENTITY" | "FINANCIAL" | "LOCATION", 
          "title": "Title (e.g. 'Found LinkedIn Profile')", 
          "riskLevel": "SAFE" | "WARNING",
          "data": { "Platform": "LinkedIn", "Url": "https://...", "Role": "Manager" } 
        }
      ],
      "geoNodes": []
    }
    `;

    try {
      const response = await this.generate('gemini-3.1-pro-preview', prompt, {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json"
      });
      
      const text = this.extractText(response);
      const data = this.safeParse(text || '{}', 'DIGITAL_FOOTPRINT');
      const sources = this.extractSources(response);

      return {
        analysis: data.summary || "Digital footprint reconstruction based on available public records complete.",
        cards: data.cards || [],
        geoNodes: data.geoNodes || [],
        sources: sources
      };
    } catch (e) { throw e; }
  }

  // --- SPECIALIZED DEEP WEB SCAN (REAL SEARCH) ---
  async performDeepWebScan(target: string) {
    const prompt = `You are a Threat Intelligence Analyst. 
    Perform a REAL SEARCH for "${target}" looking for:
    1. Data leaks indexed on Clear Web (Pastebin, text dumps, breached forums).
    2. References to the target in 'HaveIBeenPwned' style databases or news about leaks.
    3. Use Google Search to find if "${target}" appears in "site:pastebin.com" or "site:leaked.co" or similar public breach indexers.

    STRICT PROTOCOL:
    - DO NOT INVENT FAKE ONION LINKS. 
    - Only return .onion links if they are specifically mentioned in search results as a source of the leak.
    - If no leaks are found, explicitly state "No public breach data found" in the summary.

    JSON Structure:
    {
      "summary": "Analysis of exposure in public breach datasets.",
      "cards": [
        {
          "type": "BREACH" | "DARKWEB",
          "title": "Leak Source / Status",
          "riskLevel": "CRITICAL" | "SAFE",
          "data": {
            "Source": "e.g. Pastebin Search Result",
            "Details": "Context found in search snippet",
            "Reference": "URL found"
          }
        }
      ],
      "geoNodes": []
    }
    `;

    try {
      const response = await this.generate('gemini-3.1-pro-preview', prompt, {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json"
      });
      
      const text = this.extractText(response);
      const data = this.safeParse(text || '{}', 'DARK_WEB_INTEL');
      const sources = this.extractSources(response);
      
      return {
        analysis: data.summary || "External breach index scan complete.",
        cards: data.cards || [],
        geoNodes: data.geoNodes || [],
        sources: sources
      };
    } catch (e) { 
      console.warn("Deep Web Scan Error", e);
      return {
        analysis: "Unable to query breach indices at this time.",
        cards: [{ type: 'DARKWEB', title: 'Scan Error', riskLevel: 'SAFE', data: { 'Status': 'Query Failed' } }],
        geoNodes: [],
        sources: []
      };
    }
  }

  // --- PHONE INTEL (REAL SEARCH) ---
  async performPhoneIntel(phoneNumber: string) {
    const prompt = `OSINT Search for phone number: "${phoneNumber}".
    
    Use Google Search to find:
    1. Social media profiles linked to this number.
    2. Classified ads (OLX, marketplaces) containing this number.
    3. WhatsApp API links indexed (wa.me).
    4. Spam reports (GetContact public web, Truecaller public web results if indexed).

    PROTOCOL: REAL DATA ONLY.
    Return JSON with cards for found instances.`;

    try {
      const response = await this.generate('gemini-3.1-pro-preview', prompt, { 
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json" 
      });
      const text = this.extractText(response);
      const data = this.safeParse(text || '{}', 'PHONE_INTEL');
      const sources = this.extractSources(response);
      return { analysis: data.summary, cards: data.cards || [], sources: sources, geoNodes: [] };
    } catch (e) { return { analysis: "Error", cards: [], sources: [], geoNodes: [] }; }
  }

  // --- SOCIAL GRAPH (REAL SEARCH) ---
  async performSocialGraphAnalysis(target: string) {
    const prompt = `Construct a Social Graph for "${target}" using Google Search results.
    Look for:
    - "Friends" or "Tagged" interactions visible in public posts.
    - Co-workers listed in the same company/project.
    - Family members mentioned in bios or posts.
    
    PROTOCOL: REAL DATA ONLY.
    Return JSON.`;
    
    try {
      const response = await this.generate('gemini-3.1-pro-preview', prompt, { 
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json" 
      });
      const text = this.extractText(response);
      const data = this.safeParse(text || '{}', 'SOCIAL_GRAPH');
      const sources = this.extractSources(response);
      return { analysis: data.summary, cards: data.cards || [], sources: sources, geoNodes: [] };
    } catch (e) { return { analysis: "Error", cards: [], sources: [], geoNodes: [] }; }
  }

  // --- HELPERS ---
  
  private extractSources(response: any) {
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    return groundingChunks
      .filter((chunk: any) => chunk.web)
      .map((chunk: any) => ({
        title: chunk.web.title,
        uri: chunk.web.uri
      }));
  }

  // --- OTHER MODULES (UNCHANGED BUT SAFEGUARDS KEPT) ---

  async performUrlAnalysis(url: string) {
    const prompt = `Perform a deep technical reconnaissance on domain: "${url}". Return JSON format. Cards: WHOIS, DNS, SSL, Tech Stack.`;
    try {
      const response = await this.generate('gemini-3-flash-preview', prompt, { responseMimeType: "application/json" });
      const text = this.extractText(response);
      const data = this.safeParse(text || '{}', 'URL_INTEL');
      return { analysis: data.summary, cards: data.cards || [], geoNodes: data.geoNodes || [], sources: [] };
    } catch (e) { throw e; }
  }

  async performIpPortScan(target: string) {
    const prompt = `Port scan analysis for: "${target}". Return JSON. Cards: Open Ports, Service Versions.`;
    try {
      const response = await this.generate('gemini-3-flash-preview', prompt, { responseMimeType: "application/json" });
      const text = this.extractText(response);
      const data = this.safeParse(text || '{}', 'IP_INTEL');
      return { analysis: data.summary, cards: data.cards || [], ports: data.ports || [], geoNodes: data.geoNodes || [], sources: [] };
    } catch (e) { throw e; }
  }

  async performGeospatialSearch(locationQuery: string) {
    const prompt = `Geospatial intelligence report for "${locationQuery}". Return JSON. Cards: Coordinates, Infrastructure, Demographics. Include lat/lng in geoNodes.`;
    try {
      const response = await this.generate('gemini-3.1-pro-preview', prompt, { tools: [{ googleSearch: {} }], responseMimeType: "application/json" });
      const text = this.extractText(response);
      const data = this.safeParse(text || '{}', 'GEO_INTEL');
      const sources = this.extractSources(response);
      return { analysis: data.summary, cards: data.cards || [], geoNodes: data.geoNodes || [], sources: sources };
    } catch (e) { throw e; }
  }

  async performReverseImageSearch(image: {data: string, mimeType: string}, context: string) {
    const prompt = { text: `Analyze image. Context: "${context}". Return JSON. Cards: EXIF, Landmarks, Objects.` };
    const part = { inlineData: { data: image.data, mimeType: image.mimeType } };
    try {
      const response = await this.generate('gemini-3.1-pro-preview', { parts: [part, prompt] }, { responseMimeType: "application/json" });
      const text = this.extractText(response);
      const data = this.safeParse(text || '{}', 'IMAGE_INTEL');
      return { analysis: data.summary, cards: data.cards || [], geoNodes: data.geoNodes || [], sources: [] };
    } catch (e) { throw e; }
  }

  async performFacialOSINT(image: {data: string, mimeType: string}, context: string) {
    const prompt = { text: `Facial analysis. Context: "${context}". Return JSON. Cards: Biometrics, Demographics.` };
    const part = { inlineData: { data: image.data, mimeType: image.mimeType } };
    try {
      const response = await this.generate('gemini-3.1-pro-preview', { parts: [part, prompt] }, { responseMimeType: "application/json" });
      const text = this.extractText(response);
      const data = this.safeParse(text || '{}', 'FACIAL_INTEL');
      return { analysis: data.summary, cards: data.cards || [], geoNodes: [], sources: [] };
    } catch (e) { throw e; }
  }

  async performOsintToolsScan(target: string) {
    const prompt = `Perform a comprehensive OSINT investigation on target: "${target}".
    
    REQUIRED ANALYSIS PILLARS:
    1. SOCIAL MEDIA ANALYSIS: Search for profiles, posts, and mentions across major platforms (Twitter/X, LinkedIn, Facebook, Instagram, etc.).
    2. IP GEOLOCATION & SURROUNDINGS: If the target is an IP, provide precise geolocation. Additionally, identify nearby points of interest (POIs), data centers, or network infrastructure within a 5km radius of the coordinates.
    3. DOMAIN REPUTATION: Check for blacklisting, phishing history, registrar info, and overall trust score.
    
    PROTOCOL: USE GOOGLE SEARCH. REAL DATA ONLY.
    
    OUTPUT FORMAT: JSON Only.
    {
      "summary": "High-level intelligence summary.",
      "cards": [
        { 
          "type": "SOCIAL" | "NETWORK" | "LOCATION" | "IDENTITY", 
          "title": "Title", 
          "riskLevel": "SAFE" | "WARNING" | "CRITICAL",
          "data": { "Key": "Value" } 
        }
      ],
      "geoNodes": [{"ip": "x.x.x.x", "lat": 0, "lng": 0, "location": "City, Country", "isp": "ISP Name", "nearby_infrastructure": ["Data Center A", "Telecom Hub B"]}]
    }
    Note: For IP scans, include a card specifically for "Nearby Infrastructure & POIs" if significant nodes are detected.`;

    try {
      const response = await this.generate('gemini-3.1-pro-preview', prompt, {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json"
      });
      const text = this.extractText(response);
      const data = this.safeParse(text || '{}', 'OSINT_TOOLS');
      const sources = this.extractSources(response);
      return {
        analysis: data.summary || "OSINT investigation complete.",
        cards: data.cards || [],
        geoNodes: data.geoNodes || [],
        sources: sources
      };
    } catch (e) { throw e; }
  }
  
  async analyzeExternalFeed(name: string, url: string) {
     const prompt = `Analyze feed: "${name}" at ${url}. List 3 events as JSON.`;
    try {
      const response = await this.generate('gemini-3-flash-preview', prompt, { responseMimeType: "application/json" });
      const text = this.extractText(response);
      const data = this.safeParse(text || '{"intel_nodes":[]}', 'FEED_INTEL');
      return data.intel_nodes || [];
    } catch (e) { return []; }
  }
}
