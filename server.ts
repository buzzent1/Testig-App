import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import axios from "axios";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  const YOUTUBE_API_KEY = process.env.VITE_YOUTUBE_API_KEY || process.env.YOUTUBE_API_KEY;

  app.use(express.json());

  // API Route to check if YouTube API Key is configured
  app.get("/api/youtube/status", (req, res) => {
    const envKeys = Object.keys(process.env);
    const ytKeys = envKeys.filter(k => k.includes('YOUTUBE') || k.includes('YT'));
    
    let keyInfo = {
      exists: !!YOUTUBE_API_KEY,
      length: YOUTUBE_API_KEY?.length || 0,
      prefix: YOUTUBE_API_KEY?.substring(0, 4),
      suffix: YOUTUBE_API_KEY?.substring((YOUTUBE_API_KEY?.length || 0) - 4),
      hasWhitespace: YOUTUBE_API_KEY ? (YOUTUBE_API_KEY !== YOUTUBE_API_KEY.trim()) : false,
      isTypicalFormat: YOUTUBE_API_KEY ? YOUTUBE_API_KEY.startsWith('AIza') : false
    };

    console.log('[YouTube Status Check] Found environment keys:', ytKeys);
    console.log('[YouTube Status Check] Key Health:', keyInfo);

    res.json({ 
      hasApiKey: !!YOUTUBE_API_KEY,
      keyName: process.env.VITE_YOUTUBE_API_KEY ? 'VITE_YOUTUBE_API_KEY' : (process.env.YOUTUBE_API_KEY ? 'YOUTUBE_API_KEY' : 'none'),
      foundKeys: ytKeys,
      health: keyInfo
    });
  });

  // Proxy for YouTube API to avoid CORS and handle secrets server-side
  const youtubeProxyHandler = async (req: express.Request, res: express.Response) => {
    const endpoint = req.params[0];
    const method = req.method;
    
    if (!YOUTUBE_API_KEY) {
      console.error(`[YouTube Proxy] Blocked ${method} request to ${endpoint}: No API Key`);
      return res.status(500).json({ error: "YouTube API Key not configured on server. Please add VITE_YOUTUBE_API_KEY to Secrets." });
    }

    const cleanKey = YOUTUBE_API_KEY.trim();
    const query = { ...req.query, key: cleanKey };
    
    console.log(`[YouTube Proxy] Calling ${method} endpoint: ${endpoint}`);

    try {
      const response = await axios({
        method: method,
        url: `https://www.googleapis.com/youtube/v3/${endpoint}`,
        params: query,
        data: req.body
      });
      res.json(response.data);
    } catch (error: any) {
      const errorData = error.response?.data || { error: error.message };
      console.error(`[YouTube Proxy Error] ${endpoint}:`, JSON.stringify(errorData));
      // Special handling for 401/403 which likely means OAuth is needed for this endpoint
      if (error.response?.status === 401 || error.response?.status === 403) {
        console.warn(`[YouTube Proxy] Endpoint ${endpoint} may require OAuth instead of API Key.`);
      }
      res.status(error.response?.status || 500).json(errorData);
    }
  };

  app.get("/api/youtube/proxy/*", youtubeProxyHandler);
  app.post("/api/youtube/proxy/*", youtubeProxyHandler);

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`YouTube API Key detected: ${!!YOUTUBE_API_KEY}`);
  });
}

startServer();
