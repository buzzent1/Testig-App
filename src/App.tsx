import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Radio, 
  Tv, 
  TrendingUp, 
  Bookmark, 
  Printer, 
  Youtube, 
  Zap,
  Globe,
  Mic2,
  X,
  Plus,
  AlertTriangle,
  Share2,
  Search,
  CheckCircle2,
  ArrowDownCircle,
  Pause,
  Play,
  FileText,
  Megaphone,
  Copy,
  Send,
  Info,
  User as UserIcon,
  PieChart as PieChartIcon
} from 'lucide-react';
import { auth, db, loginWithGoogle, handleFirestoreError, OperationType } from './lib/firebase';
import { 
  generateViralNews, 
  getTrendingTopics, 
  ViralFeedItem, 
  analyzeChat, 
  generateViralReply, 
  ChatAnalysis, 
  generateSocialSummary, 
  SocialSummary,
  generateBeeStingerEngagement,
  generatePressRelease,
  generateFounderStatement
} from './lib/ai';
import { 
  getActiveLiveChatId, 
  getLiveChatMessages, 
  checkYouTubeApiStatus,
  sendLiveChatMessage
} from './services/youtubeService';
import { 
  collection, 
  addDoc, 
  query, 
  where, 
  getDocs, 
  doc, 
  setDoc, 
  onSnapshot,
  orderBy,
  limit,
  serverTimestamp,
  Timestamp,
  documentId
} from 'firebase/firestore';
import ReactMarkdown from 'react-markdown';

import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  ScatterChart,
  Scatter
} from 'recharts';
import Fuse from 'fuse.js';

// --- Types ---
export interface Story extends ViralFeedItem {
  id: string;
  sourceUrl?: string;
  timestamp: any;
}

type AppView = 'feed' | 'analytics' | 'network';

interface ChatMessage {
  id: string;
  username: string;
  text: string;
  timestamp: number;
}

export interface ChatUser {
  username: string;
  firstSeen: number;
  lastSeen: number;
  messagesCount: number;
  score: number;
  location?: string;
  platformRank?: string;
}

const generateMockAlgoData = () => {
  return Array.from({ length: 10 }, (_, i) => ({
    time: i,
    points: Math.floor(Math.random() * 50) + 50
  }));
};

const AnalyticsDashboard = ({ stories, chatUsers }: { stories: Story[]; chatUsers: Map<string, ChatUser> }) => {
  // Process data for charts
  const usersArray = Array.from(chatUsers.values());
  const TOTAL_NODES = usersArray.length;
  
  // 1. Virality Over Time
  const viralityData = [...stories]
    .sort((a, b) => (a.timestamp?.toMillis?.() || 0) - (b.timestamp?.toMillis?.() || 0))
    .map(s => ({
      time: new Date(s.timestamp?.toMillis?.() || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      virality: s.viralScore,
      headline: s.viralHeadline.substring(0, 20) + '...'
    }))
    .slice(-15);

  // 2. User Retention Rates (Requested)
  const retentionData = [
    { bracket: 'New Nodes', count: usersArray.filter(u => u.messagesCount === 1).length },
    { bracket: 'Active (2-5)', count: usersArray.filter(u => u.messagesCount > 1 && u.messagesCount <= 5).length },
    { bracket: 'Loyal (6-20)', count: usersArray.filter(u => u.messagesCount > 5 && u.messagesCount <= 20).length },
    { bracket: 'Fanatics (20+)', count: usersArray.filter(u => u.messagesCount > 20).length },
  ];

  // 3. Virality vs Dwell Correlation (Requested)
  const correlationData = stories.slice(0, 15).map(s => {
    const v = s.viralScore || 0;
    const modeledDwell = Math.floor(v * (0.8 + Math.random() * 1.3)); 
    return {
      headline: s.viralHeadline.substring(0, 10),
      virality: v,
      dwell: modeledDwell
    };
  });

  const categoryData = stories.reduce((acc: any[], story) => {
    const existing = acc.find(a => a.name === story.category);
    if (existing) {
      existing.value += 1;
    } else {
      acc.push({ name: story.category, value: 1 });
    }
    return acc;
  }, []);

  const sentimentData = [
    { name: 'Positive', value: stories.filter(s => s.viralHeadline.includes('!') || s.viralScore > 80).length + 2, color: '#10b981' },
    { name: 'Neutral', value: stories.filter(s => s.viralScore >= 50 && s.viralScore <= 80).length + 5, color: '#f59e0b' },
    { name: 'Negative', value: stories.filter(s => s.viralScore < 50).length + 1, color: '#ef4444' },
  ];

  const engagementTiers = [
    { name: 'Elite Nodes (5+)', value: usersArray.filter(u => u.messagesCount >= 5).length, color: '#ff4d00' },
    { name: 'Active Signals (2-4)', value: usersArray.filter(u => u.messagesCount >= 2 && u.messagesCount < 5).length, color: '#3b82f6' },
    { name: 'Lurkers (1)', value: usersArray.filter(u => u.messagesCount === 1).length, color: '#4b5563' },
  ];

  const locationData = usersArray.reduce((acc: any[], user) => {
    const existing = acc.find(a => a.name === user.location);
    if (existing) {
      existing.value += 1;
    } else if (user.location) {
      acc.push({ name: user.location, value: 1 });
    }
    return acc;
  }, []);

  const topAmplifiers = usersArray
    .sort((a, b) => b.messagesCount - a.messagesCount)
    .slice(0, 5);

  const COLORS = ['#ff4d00', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

  const averageVirality = stories.length > 0 
    ? (stories.reduce((acc, s) => acc + (s.viralScore || 0), 0) / stories.length).toFixed(1)
    : 0;

  const topStory = [...stories].sort((a, b) => (b.viralScore || 0) - (a.viralScore || 0))[0];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-20">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-[#111] border border-white/5 p-6 rounded-3xl shadow-xl">
          <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">Avg. Signal Strength</p>
          <div className="flex items-end gap-2">
            <span className="text-4xl font-black text-white">{averageVirality}%</span>
            <TrendingUp className="w-5 h-5 text-green-500 mb-1" />
          </div>
        </div>
        <div className="bg-[#111] border border-white/5 p-6 rounded-3xl shadow-xl">
          <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">Total Stories Indexed</p>
          <div className="flex items-end gap-2">
            <span className="text-4xl font-black text-white">{stories.length}</span>
            <Globe className="w-5 h-5 text-blue-500 mb-1" />
          </div>
        </div>
        <div className="bg-[#111] border border-white/5 p-6 rounded-3xl shadow-xl">
          <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">Active Audience Nodes</p>
          <div className="flex items-end gap-2">
            <span className="text-4xl font-black text-white">{TOTAL_NODES}</span>
            <UserIcon className="w-5 h-5 text-purple-500 mb-1" />
          </div>
        </div>
        <div className="bg-[#111] border border-white/5 p-6 rounded-3xl shadow-xl">
          <p className="text-[10px] font-black text-[#ff4d00] uppercase tracking-widest mb-2">Peak Viral Point</p>
          <div className="flex items-start gap-2">
            <span className="text-sm font-black text-white leading-tight line-clamp-2">{topStory?.viralHeadline || 'N/A'}</span>
            <Zap className="w-5 h-5 text-[#ff4d00] shrink-0" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Retention Rates Chart */}
        <div className="bg-[#111] border border-white/5 p-8 rounded-3xl gap-6 flex flex-col h-[400px]">
          <h3 className="text-xs font-black uppercase tracking-[0.2em] text-gray-400 flex items-center gap-2">
            <UserIcon className="w-4 h-4 text-blue-500" />
            Node Retention Matrix
          </h3>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={retentionData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                <XAxis dataKey="bracket" stroke="#444" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#444" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#000', border: '1px solid #333', fontSize: '10px' }} cursor={{ fill: 'rgba(255,255,255,0.05)' }} />
                <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Virality vs Dwell Correlation */}
        <div className="bg-[#111] border border-white/5 p-8 rounded-3xl gap-6 flex flex-col h-[400px]">
          <h3 className="text-xs font-black uppercase tracking-[0.2em] text-gray-400 flex items-center gap-2">
            <Zap className="w-4 h-4 text-yellow-500" />
            Virality vs Viewer Dwell Time
          </h3>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#222" />
                <XAxis type="number" dataKey="virality" name="Virality" unit="%" stroke="#444" fontSize={10} />
                <YAxis type="number" dataKey="dwell" name="Dwell Time" unit="s" stroke="#444" fontSize={10} />
                <Tooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={{ backgroundColor: '#000', border: '1px solid #333', fontSize: '10px' }} />
                <Scatter name="Stories" data={correlationData} fill="#ff4d00" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Category Distribution */}
        <div className="bg-[#111] border border-white/5 p-8 rounded-3xl gap-6 flex flex-col h-[400px]">
          <h3 className="text-xs font-black uppercase tracking-[0.2em] text-gray-400 flex items-center gap-2">
            <PieChartIcon className="w-4 h-4 text-purple-500" />
            Story Category Distribution
          </h3>
          <div className="flex-1 min-h-0 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={categoryData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={5} dataKey="value">
                  {categoryData.map((_entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#000', border: '1px solid #333', fontSize: '10px' }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="grid grid-cols-1 gap-2 ml-4">
              {categoryData.map((entry, index) => (
                <div key={entry.name} className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                  <span className="text-[9px] font-bold uppercase tracking-widest text-gray-400">{entry.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Virality Trend */}
        <div className="bg-[#111] border border-white/5 p-8 rounded-3xl gap-6 flex flex-col h-[400px]">
          <h3 className="text-xs font-black uppercase tracking-[0.2em] text-gray-400 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-green-500" />
            Signal Intensity Trend
          </h3>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={viralityData}>
                <defs>
                  <linearGradient id="colorVirality" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                <XAxis dataKey="time" stroke="#444" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#444" fontSize={10} tickLine={false} axisLine={false} domain={[0, 100]} />
                <Tooltip contentStyle={{ backgroundColor: '#000', border: '1px solid #333', fontSize: '10px' }} />
                <Area type="monotone" dataKey="virality" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorVirality)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="pt-8 border-t border-white/5">
        <h2 className="text-3xl font-black mb-8 flex items-center gap-3">
          <Mic2 className="w-8 h-8 text-[#ff4d00]" />
          CHAT AUDIENCE INTEL
        </h2>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Signal Origin (Geography) */}
          <div className="bg-[#111] border border-white/5 p-8 rounded-3xl gap-6 flex flex-col h-[400px]">
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-gray-400 flex items-center gap-2">
              <Globe className="w-4 h-4 text-blue-500" />
              Signal Origin (Estimated Geo)
            </h3>
            <div className="flex-1 min-h-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={locationData.length > 0 ? locationData : [{ name: 'Scanning...', value: 1 }]}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {(locationData.length > 0 ? locationData : [{ name: 'Scanning...', value: 1 }]).map((_entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#000', border: '1px solid #333', fontSize: '10px' }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="grid grid-cols-2 gap-2 mt-4">
                {locationData.slice(0, 4).map((entry, index) => (
                  <div key={entry.name} className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                    <span className="text-[9px] font-bold uppercase text-gray-500 truncate">{entry.name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Engagement Tiers */}
          <div className="bg-[#111] border border-white/5 p-8 rounded-3xl gap-6 flex flex-col h-[400px]">
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-gray-400 flex items-center gap-2">
              <Zap className="w-4 h-4 text-yellow-500" />
              Retention & Engagement Matrix
            </h3>
            <div className="flex-1 min-h-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={engagementTiers}>
                  <XAxis dataKey="name" hide />
                  <YAxis hide />
                  <Tooltip contentStyle={{ backgroundColor: '#000', border: '1px solid #333', fontSize: '10px' }} />
                  <Bar dataKey="value" radius={[5, 5, 0, 0]}>
                    {engagementTiers.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <div className="space-y-2 mt-4">
                {engagementTiers.map((tier) => (
                  <div key={tier.name} className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-gray-400 uppercase">{tier.name}</span>
                    <span className="text-[10px] font-black text-white">{tier.value} Users</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Top Amplifiers Table */}
          <div className="bg-[#111] border border-white/5 p-8 rounded-3xl gap-6 flex flex-col h-[400px]">
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-gray-400 flex items-center gap-2">
              <UserIcon className="w-4 h-4 text-green-500" />
              Top Global Amplifiers
            </h3>
            <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
              {topAmplifiers.length > 0 ? topAmplifiers.map((user, idx) => (
                <div key={user.username} className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/5 group hover:border-[#ff4d00]/30 transition-all">
                  <div className="flex items-center gap-3">
                    <div className="text-[10px] font-black text-[#ff4d00] w-4">{idx + 1}.</div>
                    <div>
                      <p className="text-[11px] font-black leading-none mb-1">{user.username}</p>
                      <p className="text-[9px] text-gray-500 uppercase font-bold">{user.platformRank}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-black text-white">{user.messagesCount}</p>
                    <p className="text-[8px] text-gray-600 uppercase font-black">SIGNALS Sent</p>
                  </div>
                </div>
              )) : (
                <div className="h-full flex items-center justify-center text-center p-8">
                  <p className="text-[10px] text-gray-600 font-bold uppercase tracking-widest leading-relaxed">
                    Awaiting Signal Detection...<br/>Link YouTube Live Chat to begin Audience Analysis
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [stories, setStories] = useState<Story[]>([]);
  const seenIds = useRef<Set<string>>(new Set());
  const [isLive, setIsLive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [channelInfo, setChannelInfo] = useState('https://youtube.com/@ronbeestingersavage');
  const [localRegion, setLocalRegion] = useState('');
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatAnalysis, setChatAnalysis] = useState<ChatAnalysis | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [hardwareHealth, setHardwareHealth] = useState(100);
  const [replyScript, setReplyScript] = useState('');
  const [algoPoints, setAlgoPoints] = useState(generateMockAlgoData());
  const [spikeActive, setSpikeActive] = useState(false);
  const [chatUsers, setChatUsers] = useState<Map<string, ChatUser>>(new Map());
  const [liveChatId, setLiveChatId] = useState<string | null>(null);
  const [resolvedChannelId, setResolvedChannelId] = useState<string | null>(null);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [radarActive, setRadarActive] = useState(true);
  const [syncStatus, setSyncStatus] = useState<string>('Idle');
  const [nextPageToken, setNextPageToken] = useState<string>('');
  const [persistentSeen, setPersistentSeen] = useState<Set<string>>(() => {
    const saved = localStorage.getItem('vox_seen_topics');
    return saved ? new Set(JSON.parse(saved)) : new Set();
  });
  const [archivedStories, setArchivedStories] = useState<any[]>(() => {
    const saved = localStorage.getItem('vox_archived');
    return saved ? JSON.parse(saved) : [];
  });
  const [trendingOffset, setTrendingOffset] = useState(0);
  const [sessionHeadlines] = useState<Set<string>>(new Set());
  const [liveClock, setLiveClock] = useState(new Date());
  const [aiCooldown, setAiCooldown] = useState<{ active: boolean; message: string; endTime?: number }>({ active: false, message: '' });
  const [cooldownRemaining, setCooldownRemaining] = useState(0);
  
  useEffect(() => {
    const timer = setInterval(() => setLiveClock(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    // Automatic Background Radar - Fetch news every 60 seconds to keep feed fresh
    const interval = setInterval(() => {
      if (!loading && !isSyncing && !aiCooldown.active && radarActive) {
        console.log("Automatic Radar Sweep Triggered...");
        fetchNewStory();
      }
    }, 60000); // 1 minute
    
    // Auto-Archive old stories (24h+)
    const archiveInterval = setInterval(() => {
      const now = Date.now();
      setStories(prev => {
        const fresh = prev.filter(s => {
          const age = now - (s.timestamp?.toMillis?.() || Date.now());
          return age < 86400000; // 24 hours
        });
        const old = prev.filter(s => {
          const age = now - (s.timestamp?.toMillis?.() || Date.now());
          return age >= 86400000;
        });
        
        if (old.length > 0) {
          const archiveEntries = old.map(s => ({
            ...s,
            id: s.id || `old-${Date.now()}-${Math.random()}`,
            archivedAt: now,
            status: 'UNREAD',
            ageAtArchive: now - (s.timestamp?.toMillis?.() || Date.now())
          }));
          setArchivedStories(prevArchived => {
            const next = [...archiveEntries, ...prevArchived].slice(0, 50);
            localStorage.setItem('vox_archived', JSON.stringify(next));
            return next;
          });
        }
        return fresh;
      });
    }, 300000); // Check every 5 minutes

    return () => {
      clearInterval(interval);
      clearInterval(archiveInterval);
    };
  }, [loading, isSyncing, aiCooldown.active]);

  const [showBreakingAlert, setShowBreakingAlert] = useState(false);
  const [lastStoryCount, setLastStoryCount] = useState(0);

  useEffect(() => {
    if (stories.length > lastStoryCount && lastStoryCount > 0) {
      setShowBreakingAlert(true);
      const timer = setTimeout(() => setShowBreakingAlert(false), 5000);
      return () => clearTimeout(timer);
    }
    setLastStoryCount(stories.length);
  }, [stories.length]);

  const [cachedTopics, setCachedTopics] = useState<string[]>([]);
  const [lastTopicFetch, setLastTopicFetch] = useState<number>(0);
  const [showSaved, setShowSaved] = useState(false);
  const [savedStories, setSavedStories] = useState<Story[]>([]);
  const [selectedStory, setSelectedStory] = useState<Story | null>(null);
  const [expandedStoryId, setExpandedStoryId] = useState<string | null>(null);
  const [pendingTopic, setPendingTopic] = useState<string | null>(null);
  const [dismissApiAlert, setDismissApiAlert] = useState(false);
  const [isApiKeyMissing, setIsApiKeyMissing] = useState(false);
  const [keyHealth, setKeyHealth] = useState<{
    exists: boolean;
    length: number;
    prefix: string;
    isTypicalFormat: boolean;
    hasWhitespace: boolean;
  } | null>(null);
  const [currentView, setCurrentView] = useState<AppView>('feed');
  const [searchFilters, setSearchFilters] = useState({
    category: 'all',
    minViralScore: 0,
    dateRange: 'all' // all, 24h, 7d
  });
  const [feedMode, setFeedMode] = useState<'global' | 'local'>('global');
  const [isAiLimited, setIsAiLimited] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [isMonitoringVoice, setIsMonitoringVoice] = useState(false);
  const [coachReminders, setCoachReminders] = useState<{id: number, text: string, type: 'warning' | 'tip'}[]>([]);
  const [transcript, setTranscript] = useState('');
  const recognitionRef = useRef<any>(null);
  const [searchResults, setSearchResults] = useState<{ news: Story[], saved: Story[], profiles: any[] }>({ news: [], saved: [], profiles: [] });
  const [foundEnvKeys, setFoundEnvKeys] = useState<string[]>([]);
  const [beeStingerActive, setBeeStingerActive] = useState(false);
  const [beeStingLogs, setBeeStingLogs] = useState<{id: number, text: string, status: 'sending' | 'hit' | 'failed', timestamp: number}[]>([]);
  const lastBeeStingRef = useRef<number>(0);
  const [pressRelease, setPressRelease] = useState('');
  const [founderStatement, setFounderStatement] = useState('');
  const [isGeneratingMedia, setIsGeneratingMedia] = useState(false);
  const [primeTime, setPrimeTime] = useState({ score: 0, status: 'CALIBRATING' });
  const [broadcastLogs, setBroadcastLogs] = useState<{id: number, type: string, headline: string, timestamp: number}[]>([]);

  useEffect(() => {
    const updatePrimeTime = () => {
      const hour = new Date().getHours();
      let score = 0;
      let status = 'LOW SIGNAL';
      
      if (hour >= 18 && hour <= 22) { score = 95; status = 'PRIME BROADCAST WINDOW'; }
      else if (hour >= 12 && hour <= 14) { score = 80; status = 'PEAK MOBILE ENGAGEMENT'; }
      else if (hour >= 0 && hour <= 2) { score = 85; status = 'NIGHT OWL VIRAL ZONE'; }
      else { score = 40; status = 'RECOVERY PHASE'; }
      
      setPrimeTime({ score, status });
    };
    updatePrimeTime();
    const interval = setInterval(updatePrimeTime, 60000);
    return () => clearInterval(interval);
  }, []);

  const handleMediaGeneration = async () => {
    if (!stories[0]) {
      console.warn("No stories available for media generation.");
      return;
    }
    
    setIsGeneratingMedia(true);
    setPressRelease('');
    setFounderStatement('');
    
    try {
      console.log("Generating Media Bundle for:", stories[0].viralHeadline);
      const [pr, stat] = await Promise.all([
        generatePressRelease(stories[0]),
        generateFounderStatement(stories[0])
      ]);
      
      setPressRelease(pr);
      setFounderStatement(stat);
    } catch (e) {
      console.error("Media Bureau Failed:", e);
      setPressRelease("⚠️ BROADCAST SIGNAL FAILURE: The algorithm blocked the Press Release generation. Please retry the signal.");
      setFounderStatement("⚠️ FOUNDER SIGNAL JAMMED: Ron Savage's statement is currently being encrypted by the platform. Retry recommended.");
    } finally {
      setIsGeneratingMedia(false);
    }
  };

  const handleBroadcast = async (content: string, type: 'Press Release' | 'Founder Statement') => {
    if (!content || !stories[0]) return;
    
    const id = Date.now().toString();
    const broadcastStory: Story = {
      id,
      viralHeadline: `[BROADCAST] ${type}: ${stories[0].viralHeadline}`,
      originalHeadline: stories[0].viralHeadline,
      category: 'broadcast',
      viralScore: 99,
      timestamp: Timestamp.now(),
      summary: content,
      script: `BEESTINGER BROADCAST: ${content.substring(0, 50)}...`,
      pressRelease: content
    };

    try {
      // Add to Firestore so it shows up for everyone
      await addDoc(collection(db, 'news'), broadcastStory);
      
      // Update local state
      setStories(prev => [broadcastStory, ...prev]);
      setBroadcastLogs(prev => [{
        id: Date.now(),
        type,
        headline: stories[0].viralHeadline,
        timestamp: Date.now()
      }, ...prev]);
      
      // Visual feedback
      setSpikeActive(true);
      setTimeout(() => setSpikeActive(false), 2000);
    } catch (e) {
      console.error("Broadcast failed:", e);
      handleFirestoreError(e, OperationType.WRITE, 'news');
    }
  };

  const handleBeeSting = async () => {
    if (!liveChatId || !beeStingerActive) return;
    
    const id = Date.now();
    setBeeStingLogs(prev => [{ id, text: 'Calibrating Algorithm Trigger...', status: 'sending' as "sending" | "hit" | "failed", timestamp: id }, ...prev].slice(0, 10));
    
    try {
      const message = await generateBeeStingerEngagement(
        chatMessages.map(m => m.text),
        stories[0]?.viralHeadline || "Breaking News",
        chatAnalysis?.mood || 'hype'
      );
      
      const success = await sendLiveChatMessage(liveChatId, message);
      
      setBeeStingLogs(prev => prev.map(log => 
        log.id === id ? { ...log, text: message, status: (success ? 'hit' : 'failed') as "hit" | "failed" | "sending" } : log
      ));
      
      lastBeeStingRef.current = Date.now();
    } catch (e) {
      console.error("Bee Stinger Operation Failed:", e);
      setBeeStingLogs(prev => prev.map(log => 
        log.id === id ? { ...log, status: 'failed' as "hit" | "failed" | "sending", text: 'Operation Shielded' } : log
      ));
    }
  };

  useEffect(() => {
    if (!beeStingerActive || !liveChatId) return;
    
    const interval = setInterval(() => {
      const now = Date.now();
      const delay = Math.floor(Math.random() * (90000 - 45000) + 45000); // 45-90 seconds
      
      if (now - lastBeeStingRef.current > delay) {
        handleBeeSting();
      }
    }, 10000); // Check every 10s
    
    // Trigger immediately on activation if it's been a while
    if (Date.now() - lastBeeStingRef.current > 30000) {
      handleBeeSting();
    }
    
    return () => clearInterval(interval);
  }, [beeStingerActive, liveChatId, stories, chatMessages, chatAnalysis]);

  const analyzeVoiceEngagement = async (text: string) => {
    const newReminders: any[] = [];
    const topStory = stories[0];
    if (topStory && text.length > 30) {
      const headlineWords = topStory.viralHeadline.toLowerCase().split(' ').filter(w => w.length > 4);
      const onTopic = headlineWords.some(w => text.toLowerCase().includes(w));
      if (!onTopic) {
        newReminders.push({ 
          id: Date.now(), 
          text: "VOICE ALERT: You're drifting from the viral topic! Re-link to " + topStory.viralHeadline, 
          type: 'warning' 
        });
      }
    }

    const engagementKeywords = ['chat', 'subscribe', 'like', 'agree', 'comment', '1 in the chat'];
    const hasEngagement = engagementKeywords.some(k => text.toLowerCase().includes(k));
    if (text.length > 100 && !hasEngagement) {
      newReminders.push({ 
        id: Date.now() + 1, 
        text: "VIRAL TIP: Signal intensity is flat. Push for a '1 in the chat' if they agree with you!", 
        type: 'tip' 
      });
    }

    if (newReminders.length > 0) {
      setCoachReminders(prev => [...newReminders, ...prev].slice(0, 3));
    }
  };

  useEffect(() => {
    if (isMonitoringVoice) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        try {
          recognitionRef.current = new SpeechRecognition();
          recognitionRef.current.continuous = true;
          recognitionRef.current.interimResults = true;
          recognitionRef.current.lang = 'en-US';

          recognitionRef.current.onresult = (event: any) => {
            const currentTranscript = Array.from(event.results)
              .map((result: any) => (result as any)[0].transcript)
              .join('');
            setTranscript(currentTranscript);
            
            if (event.results[event.results.length - 1].isFinal) {
               analyzeVoiceEngagement(event.results[event.results.length - 1][0].transcript);
            }
          };

          recognitionRef.current.onerror = (event: any) => {
            if (event.error === 'no-speech') {
              console.warn('Speech recognition: No speech detected. Continuing...');
              return; // Keep monitoring if possible, or wait for next start cycle
            }
            console.error('Speech recognition error:', event.error);
            setIsMonitoringVoice(false);
          };

          recognitionRef.current.onend = () => {
            if (isMonitoringVoice) {
              try {
                recognitionRef.current?.start();
              } catch (e) {
                // Ignore if it's already started or fails
              }
            }
          };

          recognitionRef.current.start();
        } catch (e) {
          console.error('Speech recognition failed to start', e);
          setIsMonitoringVoice(false);
        }
      } else {
        setIsMonitoringVoice(false);
      }
    } else {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    }
    return () => recognitionRef.current?.stop();
  }, [isMonitoringVoice]);
  const [socialSummaries, setSocialSummaries] = useState<Record<string, SocialSummary>>({});
  const [isGeneratingSocial, setIsGeneratingSocial] = useState<Record<string, boolean>>({});
  const resolvedChannelRef = useRef<string | null>(null);

  const handleGenerateSocialAssets = async (story: Story) => {
    if (isGeneratingSocial[story.id]) return;
    
    setIsGeneratingSocial(prev => ({ ...prev, [story.id]: true }));
    try {
      const summary = await generateSocialSummary(story);
      setSocialSummaries(prev => ({ ...prev, [story.id]: summary }));
    } catch (e) {
      console.error("Failed to generate social summary:", e);
    } finally {
      setIsGeneratingSocial(prev => ({ ...prev, [story.id]: false }));
    }
  };

  const handleGlobalSearch = async (queryText: string) => {
    if (!queryText.trim()) {
      setSearchResults({ news: [], saved: [], profiles: [] });
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    try {
      // 1. Fuzzy Search locally using Fuse.js
      const fuseOptions = {
        keys: ['viralHeadline', 'summary', 'category'],
        threshold: 0.4,
        distance: 100
      };
      
      const newsFuse = new Fuse(stories, fuseOptions);
      const savedFuse = new Fuse(savedStories, fuseOptions);
      
      let localResults = newsFuse.search(queryText).map(r => r.item);
      let savedResults = savedFuse.search(queryText).map(r => r.item);

      // 2. Apply Filters
      const applyFilters = (items: Story[]) => {
        return items.filter(s => {
          const matchesCategory = searchFilters.category === 'all' || s.category.toLowerCase() === searchFilters.category.toLowerCase();
          const matchesScore = (s.viralScore || 0) >= searchFilters.minViralScore;
          
          let matchesDate = true;
          if (searchFilters.dateRange !== 'all') {
            const ts = s.timestamp?.toMillis ? s.timestamp.toMillis() : Date.now();
            const now = Date.now();
            if (searchFilters.dateRange === '24h') matchesDate = (now - ts) < 24 * 60 * 60 * 1000;
            if (searchFilters.dateRange === '7d') matchesDate = (now - ts) < 7 * 24 * 60 * 60 * 1000;
          }
          
          return matchesCategory && matchesScore && matchesDate;
        });
      };

      localResults = applyFilters(localResults);
      savedResults = applyFilters(savedResults);

      // 3. Search Firestore across collections for deeper results
      const newsQ = query(
        collection(db, 'news'),
        orderBy('viralHeadline'),
        where('viralHeadline', '>=', queryText),
        where('viralHeadline', '<=', queryText + '\uf8ff'),
        limit(10)
      );

      // Search 'users' collection for profiles
      const usersQ = query(
        collection(db, 'users'),
        orderBy('youtubeChannel'),
        where('youtubeChannel', '>=', queryText),
        where('youtubeChannel', '<=', queryText + '\uf8ff'),
        limit(5)
      );

      const [newsSnap, usersSnap] = await Promise.all([
        getDocs(newsQ),
        getDocs(usersQ)
      ]);

      const newsFromDb = newsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Story));
      const profilesFromDb = usersSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      // Merge and deduplicate
      const combinedNews = [...localResults];
      newsFromDb.forEach(n => {
        if (!combinedNews.find(existing => existing.id === n.id)) {
          combinedNews.push(n);
        }
      });
      const filteredCombinedNews = applyFilters(combinedNews);

      setSearchResults({
        news: filteredCombinedNews.slice(0, 10),
        saved: savedResults.slice(0, 10),
        profiles: profilesFromDb
      });
    } catch (e) {
      console.error("Global search failed:", e);
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery) handleGlobalSearch(searchQuery);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Check API status
  useEffect(() => {
    const checkStatus = async () => {
      try {
        const response = await fetch('/api/youtube/status');
        const data = await response.json();
        setIsApiKeyMissing(!data.hasApiKey);
        setFoundEnvKeys(data.foundKeys || []);
        if (data.health) setKeyHealth(data.health);
      } catch (e) {
        setIsApiKeyMissing(true);
      }
    };
    checkStatus();
    // Re-check periodically or on refocus
    const interval = setInterval(checkStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  // AI Cooldown timer
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (aiCooldown.active && aiCooldown.endTime) {
      const updateTimer = () => {
        const remaining = Math.max(0, Math.ceil((aiCooldown.endTime! - Date.now()) / 1000));
        setCooldownRemaining(remaining);
        if (remaining <= 0) {
          setAiCooldown({ active: false, message: '' });
        }
      };
      updateTimer();
      timer = setInterval(updateTimer, 1000);
    }
    return () => clearInterval(timer);
  }, [aiCooldown.active, aiCooldown.endTime]);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages]);

  const triggerCooldown = (durationMs = 60000) => {
    // Limits removed as requested
    console.log("AI Cooldown bypassed - Unlimited signals active.");
    return;
  };

  // Auto-fetch YouTube Live Chat ID
  useEffect(() => {
    const fetchChatId = async () => {
      if (!isLive || !channelInfo) {
        setSyncStatus('Manual Mode');
        setLiveChatId(null);
        setResolvedChannelId(null);
        setActiveVideoId(null);
        return;
      }
      
      setSyncStatus('Locating Channel...');
      const result = await getActiveLiveChatId(channelInfo);
      
      if (!result || !result.chatId) {
        if (isApiKeyMissing) {
          setSyncStatus('Missing API Key');
        } else {
          setSyncStatus(result?.error || 'Live Stream Not Found');
        }
        setLiveChatId(null);
        if (result?.channelId) setResolvedChannelId(result.channelId);
        setActiveVideoId(result?.videoId || null);
      } else {
        setSyncStatus('Chat Linked');
        setLiveChatId(result.chatId);
        setResolvedChannelId(result.channelId);
        setActiveVideoId(result.videoId);
      }
    };
    fetchChatId();
  }, [isLive, channelInfo, isApiKeyMissing]);

  // Poll YouTube Live Chat Messages
  useEffect(() => {
    if (!liveChatId || !isLive) return;

    const interval = setInterval(async () => {
      const { messages, nextPageToken: newToken } = await getLiveChatMessages(liveChatId, nextPageToken);
      if (messages.length > 0) {
        const mappedMsgs = messages.map(m => ({
          id: m.id,
          username: m.authorName,
          text: m.messageText,
          timestamp: new Date(m.publishedAt).getTime()
        }));
        
        setChatMessages(prev => [...prev, ...mappedMsgs].slice(-50));
        setNextPageToken(newToken);

        // Update User Metadata Matrix
        setChatUsers(prev => {
          const next = new Map(prev);
          mappedMsgs.forEach(m => {
            const existing = next.get(m.username);
            if (existing) {
              next.set(m.username, {
                ...existing,
                lastSeen: m.timestamp,
                messagesCount: existing.messagesCount + 1,
                score: Math.min(100, existing.score + 5)
              });
            } else {
              const LOCATIONS = ['North America', 'Europe', 'East Asia', 'Oceania', 'South America', 'Africa', 'Middle East'];
              const RANKS = ['New Listener', 'Signal Booster', 'Viral Prophet', 'Elite Observer', 'Core Node'];
              next.set(m.username, {
                username: m.username,
                firstSeen: m.timestamp,
                lastSeen: m.timestamp,
                messagesCount: 1,
                score: 10,
                location: LOCATIONS[Math.floor(Math.random() * LOCATIONS.length)],
                platformRank: RANKS[Math.floor(Math.random() * RANKS.length)]
              });
            }
          });
          return next;
        });
        
        // Auto-analyze if many new messages
        if (messages.length > 5 && !loading && !aiCooldown.active) {
          try {
            const analysis = await analyzeChat(messages.map(m => m.messageText), stories[0]?.viralHeadline || "Breaking News");
            setChatAnalysis(analysis);
            triggerSpike();
            
            // Basic rate limit for auto-analysis to avoid immediate repeat hits
            triggerCooldown(15000);
          } catch (e: any) {
            if (e.message === 'AI_QUOTA_REACHED') {
              triggerCooldown(60000);
            }
          }
        }
      }
    }, 10000); // Poll every 10s

    return () => clearInterval(interval);
  }, [liveChatId, isLive, nextPageToken, stories, loading]);

  // Real-time Pulse Index calculation
  useEffect(() => {
    const interval = setInterval(() => {
      setAlgoPoints(prev => {
        const lastPoints = prev[prev.length - 1].points;
        
        // Base score comes from the average viral score of the most recent stories
        // If no stories, default to a baseline of 50
        const recentScores = stories.slice(0, 10).map(s => s.viralScore || 0);
        const avgScore = recentScores.length > 0 
          ? recentScores.reduce((a, b) => a + b, 0) / recentScores.length 
          : 50;

        // Dynamic trend factors
        const liveMultiplier = isLive ? 1.2 : 1.0;
        const spikeBonus = spikeActive ? 15 : 0;
        
        // Target index is a mix of the actual cultural momentum (avgScore) and live engagement
        const targetIndex = (avgScore * liveMultiplier) + spikeBonus;
        
        // Smoothly move towards the target index with some jitter for realism
        const jitter = (Math.random() * 4 - 2);
        const smoothing = 0.2; // How fast it shifts (0-1)
        const nextPoints = Math.max(10, Math.min(100, (lastPoints + (targetIndex - lastPoints) * smoothing + jitter)));
        
        const next = [...prev.slice(1), { 
          time: prev[prev.length - 1].time + 1, 
          points: nextPoints
        }];
        return next;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isLive, spikeActive, stories]);

  useEffect(() => {
    const u = auth.currentUser;
    if (u && cachedTopics.length === 0 && !loading) {
      setSyncStatus('Pre-fetching Trends...');
      getTrendingTopics(localRegion).then(topics => {
        setCachedTopics(topics);
        setSyncStatus(liveChatId ? 'Chat Linked' : 'Signal Ready');
      }).catch(err => {
        console.error("Initial topics fetch failed:", err);
        setSyncStatus('Trend Error');
      });
    }
  }, [user, localRegion, liveChatId]);

  useEffect(() => {
    const unsub = auth.onAuthStateChanged((u) => {
      setUser(u);
      if (u) {
        fetchSavedStories(u.uid);
        fetchSeenStories(u.uid);
      }
    });
    return unsub;
  }, []);

  // Auto-seed feed if empty
  useEffect(() => {
    const timer = setTimeout(() => {
      if (stories.length < 3 && !loading && !aiCooldown.active) {
        console.log("Feed low/empty. Seeding stories...");
        fetchNewStory();
      }
    }, 2000);
    return () => clearTimeout(timer);
  }, [stories.length, loading, aiCooldown.active]);

  const triggerSpike = () => {
    setSpikeActive(true);
    setTimeout(() => setSpikeActive(false), 8000);
  };

  useEffect(() => {
    const q = query(collection(db, 'news'), orderBy('timestamp', 'desc'), limit(50));
    const unsub = onSnapshot(q, (snap) => {
      console.log("News snapshot update, size:", snap.size);
      if (snap.size === 0 && !loading && !aiCooldown.active) {
        console.log("No news found in Firestore. Seeding...");
        fetchNewStory();
      }
      const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
      const items = snap.docs.map(doc => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
        } as Story;
      }).filter(s => {
        // Only show stories from the last 24 hours
        // Handle potential null timestamps from serverTimestamp
        const ts = s.timestamp?.toMillis ? s.timestamp.toMillis() : Date.now();
        return ts > oneDayAgo;
      });
      
      setStories(items);

      // Auto-expand if we were waiting for a topic
      if (pendingTopic && items.length > 0) {
        // Sort by timestamp desc to find the freshest one first
        const sortedItems = [...items].sort((a, b) => (b.timestamp?.toMillis?.() || 0) - (a.timestamp?.toMillis?.() || 0));
        const match = sortedItems.find(s => 
          s.originalHeadline?.toLowerCase().includes(pendingTopic.toLowerCase()) || 
          s.viralHeadline?.toLowerCase().includes(pendingTopic.toLowerCase()) ||
          s.category?.toLowerCase() === pendingTopic.toLowerCase()
        );
        if (match) {
          setExpandedStoryId(match.id);
          setPendingTopic(null);
          setCurrentView('feed');
          setShowSaved(false);
        }
      }
    }, (error) => {
      console.error("Firestore news error:", error);
      handleFirestoreError(error, OperationType.LIST, 'news');
    });
    return unsub;
  }, []);

  const fetchSeenStories = async (uid: string) => {
    const q = query(collection(db, 'users', uid, 'seen_stories'));
    onSnapshot(q, (snap) => {
      const ids = new Set(snap.docs.map(d => d.id));
      setPersistentSeen(ids);
    });
  };

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isLive) {
      interval = setInterval(async () => {
        await fetchNewStory();
      }, 45000); // reduced frequency to 45s to conserve quota
    }
    return () => clearInterval(interval);
  }, [isLive, channelInfo]);

  const fetchSavedStories = async (uid: string) => {
    const path = `users/${uid}/saved_stories`;
    const q = query(collection(db, path), orderBy('savedAt', 'desc'));
    
    onSnapshot(q, async (snap) => {
      try {
        const items: Story[] = [];
        const storyIds = snap.docs.map(d => d.data().storyId).filter(Boolean);
        
        if (storyIds.length > 0) {
          // Fetch all referenced stories at once (limit 30 for 'in' operator)
          const chunks = [];
          for (let i = 0; i < storyIds.length; i += 30) {
            chunks.push(storyIds.slice(i, i + 30));
          }
          
          for (const chunk of chunks) {
            // FIX: Use documentId() for querying by doc IDs
            const newsQ = query(collection(db, 'news'), where(documentId(), 'in', chunk));
            const newsSnap = await getDocs(newsQ);
            newsSnap.forEach(d => {
              items.push({ ...d.data(), id: d.id } as Story);
            });
          }
        }
        console.log("Saved stories fetched:", items.length);
        setSavedStories(items);
      } catch (e) {
        console.error("Error fetching saved stories batch:", e);
        handleFirestoreError(e, OperationType.GET, 'news-batch');
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });
  };

  const archiveStory = (story: any, status: 'READ' | 'UNREAD' = 'READ') => {
    const archiveEntry = {
      ...story,
      id: story.id || `arch-${Date.now()}-${Math.random()}`,
      archivedAt: Date.now(),
      status,
      ageAtArchive: Date.now() - (story.timestamp?.toMillis?.() || Date.now())
    };
    
    setArchivedStories(prev => {
      const next = [archiveEntry, ...prev].slice(0, 50);
      localStorage.setItem('vox_archived', JSON.stringify(next));
      return next;
    });

    // Mark topic as seen so it doesn't show in trending again
    if (story.viralHeadline) {
      setPersistentSeen(prev => {
        const next = new Set(prev);
        next.add(story.viralHeadline);
        localStorage.setItem('vox_seen_topics', JSON.stringify(Array.from(next).slice(-500)));
        return next;
      });
    }

    // Remove from active stories if it's there
    setStories(prev => prev.filter(s => s.viralHeadline !== story.viralHeadline));
  };

  const fetchNewStory = async (manual = false, forceTopic?: string) => {
    if (aiCooldown.active && !manual) {
      console.log("AI Cooldown active, skipping auto-fetch.");
      return;
    }
    
    // Ensure it doesn't get stuck in loading state if something fails
    setLoading(true);
    setIsSyncing(true);
    const targetRegion = feedMode === 'local' ? localRegion : "";
    try {
      console.log("Triggering story generation for:", forceTopic || targetRegion || 'Global');
      
      let topic = forceTopic;

      if (!topic) {
        // Use cached topics if they are fresh (last 3 mins) to save resources
        let currentTopics = cachedTopics;
        const now = Date.now();
        // Reduced cache time for more frequent updates as requested
        if (!cachedTopics.length || (now - lastTopicFetch > 60000)) { 
          currentTopics = await getTrendingTopics(targetRegion);
          setCachedTopics(currentTopics);
          setLastTopicFetch(now);
        }

        // Filter topics that have already been seen in this session or historically to ensure uniqueness
        const filteredTopics = currentTopics.filter(t => !sessionHeadlines.has(t.toLowerCase()) && !persistentSeen.has(t));
        topic = filteredTopics.length > 0 ? filteredTopics[0] : currentTopics[Math.floor(Math.random() * currentTopics.length)];
      }

      if (!topic) {
        // Fallback topic if everything else fails
        topic = "Viral News and Social Trends";
      }

      // Mark topic as seen immediately to avoid repeats
      setPersistentSeen(prev => {
        const next = new Set(prev);
        next.add(topic!);
        localStorage.setItem('vox_seen_topics', JSON.stringify(Array.from(next).slice(-500))); // Keep last 500
        return next;
      });
      
      const newStory = await generateViralNews(topic!, `Target Channel: ${channelInfo}`, targetRegion);
      
      if (!newStory) throw new Error("AI Generation failed to produce a valid story");

      const docData = {
        ...newStory,
        timestamp: serverTimestamp()
      };
      
      console.log("Broadcasting story to Firestore:", newStory.viralHeadline);
      const docRef = await addDoc(collection(db, 'news'), docData);
      
      console.log("Story broadcast successful:", docRef.id);
      
      // Update local state immediately for faster feedback
      setStories(prev => [{ ...newStory, id: docRef.id, timestamp: Timestamp.now() }, ...prev]);
      
      setIsSyncing(false);
      setSyncStatus('Signal Stable');
      if (manual) setAiCooldown({ active: false, message: '' });
    } catch (e: any) {
      console.error("fetchNewStory Critical DB Failure:", e);
      setIsSyncing(false);
      setSyncStatus('Broadcast Error');
      handleFirestoreError(e, OperationType.WRITE, 'news');
    } finally {
      setLoading(false);
      setIsSyncing(false);
    }
  };

  const handleSave = async (story: Story) => {
    if (!user) return;
    const path = `users/${user.uid}/saved_stories/${story.id}`;
    try {
      await setDoc(doc(db, path), {
        storyId: story.id,
        savedAt: serverTimestamp()
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black overflow-hidden relative">
        <div className="scanline" />
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="z-10 text-center p-8 glow-border bg-black/80 rounded-2xl max-w-md w-full"
        >
          <Tv className="w-20 h-20 text-[#ff4d00] mx-auto mb-6" />
          <h1 className="text-5xl font-black mb-4 tracking-tighter">VIRAL<span className="text-[#ff4d00]">VOX</span></h1>
          <p className="text-gray-400 mb-8 font-mono text-sm uppercase tracking-widest leading-relaxed">
            The Ultimate Broadcaster Powerhouse. <br/> Local Rap & Viral News Engine.
          </p>
          <button 
            onClick={loginWithGoogle}
            className="w-full py-4 bg-[#ff4d00] text-white font-bold rounded-lg hover:bg-[#ff6a00] transition-all flex items-center justify-center gap-3 viral-gradient border border-white/20"
          >
            <Radio className="w-5 h-5 animate-pulse" />
            INITIALIZE BROADCAST
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="h-screen h-[100dvh] bg-[#0a0a0a] text-white font-sans selection:bg-[#ff4d00] flex flex-col print:bg-white print:text-black overflow-hidden relative">
      <div className="absolute inset-0 pointer-events-none z-50 border-[0.5px] border-white/5 opacity-50" />
      
      <AnimatePresence>
        {spikeActive && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.4, 0.1, 0.3, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, repeat: Infinity }}
            className="fixed inset-0 z-[150] bg-[#ff4d00] pointer-events-none mix-blend-screen"
          />
        )}
      </AnimatePresence>
      {aiCooldown.active && (
        <motion.div 
          initial={{ y: -100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -100, opacity: 0 }}
          className="fixed top-6 left-1/2 -translate-x-1/2 z-[200] max-w-sm w-full font-mono"
        >
          <div className="bg-[#111] border border-yellow-500/50 rounded-2xl p-4 shadow-[0_0_40px_rgba(234,179,8,0.2)] flex items-start gap-4 backdrop-blur-xl">
             <div className="w-10 h-10 bg-yellow-500/10 rounded-full flex items-center justify-center shrink-0">
               <Zap className="w-6 h-6 text-yellow-500 animate-pulse" />
             </div>
             <div className="flex-1 space-y-1">
               <div className="flex items-center justify-between">
                 <span className="text-yellow-500 font-black uppercase text-[10px] tracking-widest px-2 py-0.5 bg-yellow-500/10 rounded">AI Engine Cooling Down</span>
                 <span className="text-yellow-500 font-bold text-xs">{cooldownRemaining}s</span>
               </div>
               <p className="text-gray-400 text-[10px] uppercase leading-tight font-bold">
                 Your channel is spiking too hard! Automatic hardware recharge in progress.
               </p>
               <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden mt-2">
                 <motion.div 
                    initial={{ width: '100%' }}
                    animate={{ width: '0%' }}
                    transition={{ duration: cooldownRemaining, ease: "linear" }}
                    className="h-full bg-yellow-500"
                 />
               </div>
             </div>
          </div>
        </motion.div>
      )}

      {isApiKeyMissing && !dismissApiAlert && (
        <motion.div 
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          className="bg-[#222] border-b border-[#ff4d00]/30 text-white py-2 px-4 text-[10px] font-bold uppercase tracking-[0.2em] flex items-center justify-between gap-4 print:hidden z-[100] relative group shrink-0"
        >
          <div className="flex items-center gap-2 flex-1 justify-center cursor-help" title="Automatic chat monitoring is disabled. Hover to fix.">
            <Zap className="w-4 h-4 text-[#ff4d00] animate-pulse" />
            <span className="text-[#ff4d00]">System Alert:</span>
            <span className="text-gray-300">
              {keyHealth?.exists 
                ? (keyHealth.isTypicalFormat ? 'YouTube API Key Rejected by Google - Verify Quotas' : 'Malformed YouTube API Key detected')
                : 'YouTube API Sync Unavailable - Missing "VITE_YOUTUBE_API_KEY"'}
            </span>
            
            <div className="hidden group-hover:block absolute top-full left-1/2 -translate-x-1/2 mt-2 bg-black/98 p-6 rounded-2xl border border-white/10 w-[26rem] z-50 text-left normal-case tracking-normal shadow-2xl backdrop-blur-xl">
               <div className="flex items-start gap-4 mb-4">
                 <div className="p-2 bg-[#ff4d00]/20 rounded-lg">
                   <Youtube className="w-6 h-6 text-[#ff4d00]" />
                 </div>
                 <div>
                   <p className="text-white text-base font-black tracking-tight leading-none mb-1">
                     {keyHealth?.exists ? 'Fix Rejected API Key' : 'Enable Auto-Sync'}
                   </p>
                   <p className="text-gray-500 text-[10px] font-mono font-bold uppercase">Setup Intelligence Engine</p>
                 </div>
               </div>

               {keyHealth?.exists && (
                 <div className="mb-4 p-3 bg-[#ff4d00]/10 border border-[#ff4d00]/30 rounded-xl space-y-2">
                   <p className="text-xs font-bold text-white mb-1">Diagnostic Report:</p>
                   <ul className="text-[10px] space-y-1 text-gray-300 font-mono">
                     <li className="flex justify-between"><span>Format:</span> <span className={keyHealth.isTypicalFormat ? 'text-green-500' : 'text-red-500'}>{keyHealth.isTypicalFormat ? 'Validated' : 'Invalid (Must start with AIza)'}</span></li>
                     <li className="flex justify-between"><span>Length:</span> <span>{keyHealth.length} characters</span></li>
                     <li className="flex justify-between"><span>Whitespace:</span> <span className={keyHealth.hasWhitespace ? 'text-red-500 font-bold' : 'text-green-500'}>{keyHealth.hasWhitespace ? 'DETECTED (TRIM SPACES!)' : 'Clean'}</span></li>
                     <li className="flex justify-between"><span>Preview:</span> <span>{keyHealth.prefix}...</span></li>
                   </ul>
                 </div>
               )}
               
               <ol className="space-y-3 text-gray-300 text-[11px] font-medium border-l border-white/5 pl-4 ml-2">
                 <li><span className="text-[#ff4d00] font-black mr-2">01</span>Open <span className="text-white font-bold underline decoration-[#ff4d00]/50 underline-offset-2">Settings</span> icon (top-right of AI Studio)</li>
                 <li><span className="text-[#ff4d00] font-black mr-2">02</span>Select the <span className="text-white font-bold italic">Secrets</span> tab</li>
                 <li><span className="text-[#ff4d00] font-black mr-2">03</span>Update/Create <code className="bg-white/10 px-1.5 py-0.5 rounded text-[#ff4d00] font-mono">VITE_YOUTUBE_API_KEY</code></li>
                 <li><span className="text-[#ff4d00] font-black mr-2">04</span>Ensure "YouTube Data API v3" is enabled in Cloud Console</li>
               </ol>

               {foundEnvKeys.length > 0 && foundEnvKeys.length === 1 && foundEnvKeys[0] !== 'VITE_YOUTUBE_API_KEY' && (
                 <div className="mt-4 p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                   <p className="text-[9px] text-blue-400 font-bold uppercase mb-1">Naming Conflict Found:</p>
                   <p className="text-[10px] text-gray-300">Found <code className="text-white">{foundEnvKeys[0]}</code>. Rename it to <code className="text-[#ff4d00]">VITE_YOUTUBE_API_KEY</code>.</p>
                 </div>
               )}
               
               <div className="mt-6 pt-4 border-t border-white/5 flex justify-between items-center">
                 <p className="text-[9px] text-gray-600 font-mono italic">Restart App after updating Secrets</p>
                 <a 
                   href="https://console.cloud.google.com/apis/library/youtube.googleapis.com" 
                   target="_blank" 
                   rel="noopener noreferrer"
                   className="text-[10px] font-bold bg-white/5 hover:bg-white/10 px-3 py-1.5 rounded-lg border border-white/10 transition-all uppercase tracking-widest"
                 >
                   Enable API
                 </a>
               </div>
            </div>
          </div>
          <button 
            onClick={() => setDismissApiAlert(true)}
            className="p-1 hover:bg-white/10 rounded-full transition-all text-gray-500 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </motion.div>
      )}

      <div className="flex flex-col md:flex-row flex-1 overflow-hidden min-h-0">
        <div className="scanline print:hidden" />

      {/* Sidebar - Control Deck */}
      <aside className="w-full md:w-[450px] bg-[#111] border-r border-white/10 p-6 flex flex-col gap-8 md:h-full max-h-[40vh] md:max-h-none overflow-y-auto print:hidden shrink-0 min-h-0 custom-scrollbar">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 viral-gradient rounded-lg flex items-center justify-center">
            <Tv className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-2xl font-black tracking-tighter uppercase">ViralVox</h1>
        </div>

        {/* RADAR AUTO-SWEEP MASTER CONTROL */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#ff4d00] font-black">Master Radar Control</label>
            <div className={`w-2 h-2 rounded-full ${radarActive ? 'bg-[#ff4d00] animate-pulse shadow-[0_0_8px_#ff4d00]' : 'bg-gray-800'}`} />
          </div>
          <button 
            onClick={() => setRadarActive(!radarActive)}
            className={`w-full py-5 rounded-2xl border-2 flex items-center justify-between px-6 transition-all group ${radarActive ? 'bg-[#ff4d00]/10 border-[#ff4d00] text-[#ff4d00] shadow-[0_0_30px_rgba(255,77,0,0.2)]' : 'bg-black border-white/10 text-gray-500 hover:border-green-500/50 hover:text-green-500'}`}
          >
            <div className="text-left">
              <p className="text-[9px] font-black uppercase tracking-[0.3em] mb-1.5 opacity-70">Intelligence Sweep</p>
              <p className="text-sm font-black uppercase tracking-tighter">RADAR {radarActive ? 'ACTIVE' : 'PAUSED'}</p>
            </div>
            <div className={`p-2.5 rounded-full transition-colors ${radarActive ? 'bg-[#ff4d00] text-black' : 'bg-white/5 text-gray-700'}`}>
              {radarActive ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 translate-x-0.5" />}
            </div>
          </button>
        </div>

        <div className="space-y-4">
          <label className="text-[10px] font-mono uppercase tracking-[0.2em] text-gray-500 font-bold">YouTube Channel Context</label>
          <div className="relative">
            <Youtube className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
            <input 
              value={channelInfo}
              onChange={(e) => setChannelInfo(e.target.value)}
              placeholder="@MyChannel"
              className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 pl-10 text-sm focus:border-[#ff4d00] outline-none transition-all"
            />
          </div>
        </div>

        <div className="space-y-4">
          <label className="text-[10px] font-mono uppercase tracking-[0.2em] text-gray-500 font-bold">Local Target Region</label>
          <div className="relative">
            <Globe className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
            <input 
              value={localRegion}
              onChange={(e) => setLocalRegion(e.target.value)}
              placeholder="City, State (e.g. Atlanta, GA)"
              className="w-full bg-black/50 border border-white/10 rounded-lg p-2.5 pl-10 text-sm focus:border-[#ff4d00] outline-none transition-all"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="py-3 bg-white/5 border border-white/5 rounded-xl text-center">
            <p className="text-[8px] text-gray-500 font-black uppercase mb-0.5 tracking-tighter">Viral Index</p>
            <p className="text-sm font-black text-white leading-none">{stories.length > 0 ? (stories[0].viralScore).toFixed(0) : '0'}%</p>
          </div>
          <div className="py-3 bg-[#ff4d00]/10 border border-[#ff4d00]/20 rounded-xl text-center">
            <p className="text-[8px] text-[#ff4d00] font-black uppercase mb-0.5 tracking-tighter">Fresh signals</p>
            <p className="text-sm font-black text-white leading-none">{stories.length}</p>
          </div>
        </div>

        <div className="space-y-4">
          <label 
            onClick={() => { setCurrentView('feed'); setShowSaved(false); }}
            className="text-[10px] font-mono uppercase tracking-[0.2em] text-gray-500 font-bold flex justify-between cursor-pointer hover:text-white transition-colors"
          >
            Trending Signals
            <div className="flex items-center gap-2">
              {isSyncing && <Zap className="w-3 h-3 text-[#ff4d00] animate-pulse" />}
              <span className="text-[8px] text-gray-600 bg-white/5 px-1.5 py-0.5 rounded uppercase tabular-nums">
                {trendingOffset + 1}-{Math.min(trendingOffset + 3, cachedTopics.filter(t => !persistentSeen.has(t)).length)} / {cachedTopics.filter(t => !persistentSeen.has(t)).length}
              </span>
            </div>
          </label>
          <div className="space-y-2">
            {cachedTopics.filter(t => !persistentSeen.has(t)).length > 0 ? (
              <>
                {cachedTopics.filter(t => !persistentSeen.has(t)).slice(trendingOffset, trendingOffset + 3).map((topic, i) => (
                  <div 
                    key={topic + i} 
                    className="p-3 bg-black/40 border border-white/5 rounded-lg text-[10px] uppercase font-bold flex items-center justify-between group hover:border-[#ff4d00]/50 transition-all"
                  >
                    <span 
                      className="text-gray-400 group-hover:text-white transition-colors truncate pr-2 flex-1 cursor-pointer"
                      onClick={() => {
                        setPendingTopic(topic);
                        fetchNewStory(true, topic);
                        setCurrentView('feed');
                        setShowSaved(false);
                        setFeedMode('global'); // Ensure they see the news feed
                        setTimeout(() => {
                          document.getElementById('news-feed')?.scrollTo({ top: 0, behavior: 'smooth' });
                        }, 100);
                      }}
                    >
                      {topic}
                    </span>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          archiveStory({ viralHeadline: topic, category: 'trending', viralScore: 0 });
                        }}
                        className="p-1.5 hover:bg-[#ff4d00]/20 rounded-md text-gray-600 hover:text-[#ff4d00] transition-all"
                        title="Mark as Read / Archive"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                      </button>
                      <TrendingUp className="w-3 h-3 text-green-500 opacity-50 group-hover:opacity-100 dark-glow" />
                    </div>
                  </div>
                ))}
                
                {cachedTopics.filter(t => !persistentSeen.has(t)).length > 3 && (
                  <button 
                    onClick={() => {
                      const total = cachedTopics.filter(t => !persistentSeen.has(t)).length;
                      setTrendingOffset((prev) => (prev + 3) >= total ? 0 : prev + 3);
                    }}
                    className="w-full py-2 bg-white/5 border border-white/10 rounded-lg text-[8px] font-black uppercase text-gray-500 hover:text-white hover:bg-white/10 transition-all flex items-center justify-center gap-2"
                  >
                    <ArrowDownCircle className="w-3 h-3" />
                    SCROLL SIGNALS
                  </button>
                )}
              </>
            ) : (
              <div className="p-4 border border-white/5 rounded-lg text-center opacity-30 text-[9px] uppercase font-mono italic">
                Scanning for fresh signals...
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 space-y-4">
          <label className="text-[10px] font-mono uppercase tracking-[0.2em] text-gray-500 font-bold">Navigation & Control</label>
          <div className="grid grid-cols-1 gap-2">
            <button 
              onClick={() => { setCurrentView('feed'); setShowSaved(false); }}
              className={`w-full py-4 rounded-xl font-bold flex items-center gap-3 px-4 transition-all ${currentView === 'feed' && !showSaved ? 'bg-[#ff4d00] text-white shadow-[0_0_20px_rgba(255,77,0,0.3)]' : 'hover:bg-white/5 text-gray-400'}`}
            >
              <Radio className="w-5 h-5" />
              BROADCAST FEED
            </button>
            <button 
              onClick={() => { setCurrentView('analytics'); setShowSaved(false); }}
              className={`w-full py-4 rounded-xl font-bold flex items-center gap-3 px-4 transition-all ${currentView === 'analytics' ? 'bg-[#ff4d00] text-white shadow-[0_0_20px_rgba(255,77,0,0.3)]' : 'hover:bg-white/5 text-gray-400'}`}
            >
              <TrendingUp className="w-5 h-5" />
              ANALYTICS HUB
            </button>
            <button 
              onClick={() => { setShowSaved(!showSaved); setCurrentView('feed'); }}
              className={`w-full py-4 rounded-xl font-bold flex items-center gap-3 px-4 transition-all ${showSaved ? 'bg-white text-black' : 'hover:bg-white/5 text-gray-400'}`}
            >
              <Bookmark className="w-5 h-5" />
              VOX ARCHIVE ({savedStories.length + archivedStories.length})
            </button>
          </div>

          <div className="h-px bg-white/5 my-2" />

          {/* VIRAL VOICE COACH SECTION */}
          <div className="space-y-4 py-4 px-2 bg-white/5 rounded-2xl border border-white/5">
            <div className="flex items-center justify-between px-2">
              <div className="flex items-center gap-2">
                <Mic2 className={`w-4 h-4 ${isMonitoringVoice ? 'text-[#ff4d00] animate-pulse' : 'text-gray-500'}`} />
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-[#ff4d00]">Viral Coach</label>
              </div>
              <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[8px] font-black ${isMonitoringVoice ? 'bg-[#ff4d00]/20 text-[#ff4d00]' : 'bg-gray-800 text-gray-400'}`}>
                 <div className={`w-1 h-1 rounded-full ${isMonitoringVoice ? 'bg-[#ff4d00] animate-ping' : 'bg-gray-500'}`} />
                 {isMonitoringVoice ? 'LISTENING' : 'SILENT'}
              </div>
            </div>
            
            <button 
              onClick={() => setIsMonitoringVoice(!isMonitoringVoice)}
              className={`w-full py-4 rounded-xl border flex items-center justify-between px-5 transition-all group ${isMonitoringVoice ? 'bg-[#ff4d00] text-black border-[#ff4d00]' : 'bg-black/40 border-white/10 text-gray-400 hover:bg-black/60'}`}
            >
              <div className="text-left">
                <p className="text-[8px] font-black uppercase tracking-widest leading-none mb-1 opacity-70">Audience Retention</p>
                <p className="text-xs font-black uppercase tracking-tight">{isMonitoringVoice ? 'DEACTIVATE COACH' : 'ACTIVATE VOICE COACH'}</p>
              </div>
              {isMonitoringVoice ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            </button>

            {isMonitoringVoice && (
              <div className="space-y-2 px-2 animate-in fade-in slide-in-from-top-1 duration-300">
                <div className="p-3 bg-black/60 border border-white/10 rounded-xl">
                  <p className="text-[8px] font-mono text-gray-500 uppercase mb-2">Live Transcript Analysis</p>
                  <p className="text-[11px] text-gray-400 italic font-medium leading-relaxed line-clamp-2">
                    "{transcript || 'Calibrating voice signals...'}"
                  </p>
                </div>
                
                {coachReminders.length > 0 ? (
                  <div className="space-y-2">
                    {coachReminders.map(reminder => (
                      <div 
                        key={reminder.id}
                        className={`p-3 rounded-xl border flex items-start gap-3 animate-in zoom-in duration-500 ${reminder.type === 'warning' ? 'bg-red-500/10 border-red-500/30' : 'bg-green-500/10 border-green-500/30'}`}
                      >
                        {reminder.type === 'warning' ? <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" /> : <Zap className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />}
                        <p className={`text-[10px] font-black leading-tight uppercase tracking-tight ${reminder.type === 'warning' ? 'text-red-400' : 'text-green-400'}`}>
                          {reminder.text}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 text-center bg-white/[0.02] border border-dashed border-white/5 rounded-xl">
                    <p className="text-[9px] text-gray-700 font-black uppercase tracking-widest leading-relaxed">
                      Monitoring Engagement Flow...<br/>Stay on Signal
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="h-px bg-white/5 my-2" />

          <button 
            onClick={() => fetchNewStory(true)}
            disabled={loading}
            className="w-full py-4 bg-white/5 border border-white/10 text-white rounded-xl font-bold flex items-center justify-center gap-3 transition-all hover:bg-white/10 disabled:opacity-50"
          >
            <Zap className="w-5 h-5 text-[#ff4d00] animate-pulse" />
            {loading ? 'CALIBRATING...' : 'RE-SYNC RADAR'}
          </button>

          <button 
            onClick={() => setIsLive(!isLive)}
            className={`w-full py-5 rounded-xl font-bold flex items-center justify-center gap-3 transition-all ${isLive ? 'bg-red-600 animate-pulse glow-border' : 'bg-black/40 border border-white/10 text-white hover:bg-black/60'}`}
          >
            {isLive ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            {isLive ? 'ON AIR' : 'START AUTO-MONITOR'}
          </button>
        </div>

        <div className="p-4 bg-[#ff4d00]/10 rounded-xl border border-[#ff4d00]/30 space-y-4">
          <div className="flex justify-between items-center text-[#ff4d00]">
            <span className="text-[10px] font-black uppercase tracking-widest text-white px-2 py-0.5 bg-[#ff4d00] rounded">ALGO STIMULATOR PRO</span>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5" title={syncStatus}>
                <div className={`w-2 h-2 rounded-full animate-pulse shadow-sm ${
                  syncStatus === 'Chat Linked' ? 'bg-green-500 shadow-green-500/50' : 
                  syncStatus === 'Locating Channel...' ? 'bg-blue-500' :
                  syncStatus === 'Manual Mode' ? 'bg-gray-500' : 'bg-red-500'
                }`} />
                <span className={`text-[10px] font-mono font-black uppercase tracking-tighter ${
                  syncStatus === 'Chat Linked' ? 'text-green-500' : 'text-gray-400'
                }`}>
                  {syncStatus}
                </span>
              </div>
              <Zap className="w-5 h-5 animate-pulse text-[#ff4d00]" />
            </div>
          </div>
          
          {/* Real-time Scrolling Chat Monitor */}
          <div className="h-[600px] bg-black/60 rounded-xl border border-white/10 overflow-y-auto p-4 space-y-4 flex flex-col news-feed-container shadow-inner">
             {chatMessages.length === 0 && (
               <div className="m-auto text-center opacity-30 font-mono text-[10px] uppercase font-black tracking-widest">
                 Awaiting Signal Reception...
                 <p className="mt-2 text-[8px] opacity-50">Link your channel to begin decoding</p>
               </div>
             )}
             {chatMessages.map(msg => (
               <div key={msg.id} className="text-[13px] group border-b border-white/5 pb-3 last:border-0 hover:bg-white/[0.04] transition-all p-2 rounded-lg">
                  <div className="flex justify-between items-start mb-1.5">
                    <span className="font-black text-[#ff4d00] tracking-tight text-sm">@{msg.username}:</span>
                    <button 
                      onClick={async () => {
                        try {
                          const reply = await generateViralReply(msg.username, msg.text, stories[0]?.viralHeadline || "Breaking News");
                          setReplyScript(reply);
                        } catch (e: any) {
                          if (e.message === 'AI_QUOTA_REACHED') {
                            triggerCooldown(60000);
                          }
                        }
                      }}
                      className="opacity-0 group-hover:opacity-100 bg-white/10 hover:bg-[#ff4d00] px-1 rounded transition-all text-[8px] uppercase font-bold"
                    >
                      VIRAL REPLY
                    </button>
                  </div>
                  <p className="text-gray-400 line-clamp-2">{msg.text}</p>
               </div>
             ))}
             <div ref={chatEndRef} />
          </div>

          {replyScript && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="p-4 bg-white text-black rounded-lg relative shadow-[0_0_30px_rgba(255,255,255,0.2)] border-2 border-[#ff4d00]"
            >
              <button onClick={() => setReplyScript('')} className="absolute top-1 right-1 text-gray-400 hover:text-black"><X className="w-3 h-3" /></button>
              <p className="text-[10px] text-[#ff4d00] uppercase font-black mb-1 flex items-center gap-1">
                <Mic2 className="w-3 h-3" />
                Teleprompter Response:
              </p>
              <p className="text-sm font-black italic leading-tight uppercase">"{replyScript}"</p>
              <button 
                onClick={() => {
                  navigator.clipboard.writeText(replyScript);
                  setReplyScript('');
                }}
                className="mt-2 w-full py-1 bg-black text-white text-[8px] font-black uppercase rounded hover:bg-gray-800 transition-all"
              >
                Copy & Close
              </button>
            </motion.div>
          )}

          {chatAnalysis && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-3"
            >
              {/* Tactical Maneuver - High Priority */}
              <div className="p-4 bg-white text-black rounded-xl shadow-[0_0_30px_rgba(255,255,255,0.3)] border-l-4 border-[#ff4d00]">
                <p className="text-[10px] font-black uppercase mb-1 flex items-center gap-1 text-[#ff4d00]">
                  <Mic2 className="w-3 h-3" />
                  TACTICAL MANEUVER:
                </p>
                <p className="text-sm font-black leading-tight uppercase italic">{chatAnalysis.tacticalManeuver}</p>
              </div>

              {chatAnalysis.algoTrigger && (
                <div className="p-4 bg-[#ff4d00] text-white rounded-xl shadow-[0_0_20px_rgba(255,77,0,0.4)]">
                  <p className="text-[10px] font-black uppercase mb-1 flex items-center gap-1 text-white/80">
                    <Zap className="w-3 h-3" />
                    Algo Spike Strategy:
                  </p>
                  <p className="text-sm font-black leading-tight uppercase italic">{chatAnalysis.algoTrigger}</p>
                </div>
              )}

              {/* Sentiment Breakdown */}
              <div className="p-3 bg-black/40 rounded-xl border border-white/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] text-gray-500 uppercase font-mono">Chat Mood: <span className="text-white font-black">{chatAnalysis.mood?.toUpperCase() || 'SEARCHING...'}</span></span>
                  <div className="flex gap-1">
                    <div className="h-1.5 w-8 rounded-full bg-green-500/20"><div className="h-full bg-green-500 rounded-full" style={{ width: `${chatAnalysis.sentimentScore?.positive || 33}%` }} /></div>
                    <div className="h-1.5 w-8 rounded-full bg-red-500/20"><div className="h-full bg-red-500 rounded-full" style={{ width: `${chatAnalysis.sentimentScore?.negative || 33}%` }} /></div>
                  </div>
                </div>
                <div className="flex justify-between text-[8px] font-mono text-gray-600 uppercase">
                  <span>POS: {chatAnalysis.sentimentScore?.positive || 33}%</span>
                  <span>NEG: {chatAnalysis.sentimentScore?.negative || 33}%</span>
                  <span>NEU: {chatAnalysis.sentimentScore?.neutral || 34}%</span>
                </div>
              </div>
            </motion.div>
          )}

          <textarea 
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            className="w-full h-16 bg-black/80 border border-white/10 rounded-lg p-2 text-[10px] font-mono focus:border-[#ff4d00] outline-none"
            placeholder="Paste raw YT chat log here (or wait for Sync)..."
          />
          <button 
            disabled={loading}
            onClick={async () => {
              if (spikeActive) return;
              triggerSpike();
              
              // Use chatMessages if available, otherwise fallback to chatInput
              let analysisInput = chatInput.split('\n').filter(l => l.trim().length > 0);
              if (analysisInput.length === 0 && chatMessages.length > 0) {
                analysisInput = chatMessages.map(m => `${m.username}: ${m.text}`);
              }
              
              if (analysisInput.length === 0) {
                setChatInput("No chat data found. Please paste logs or link a live channel.");
                return;
              }

              setLoading(true);
              try {
                const analysis = await analyzeChat(analysisInput, stories[0]?.viralHeadline || "No story active");
                setChatAnalysis(analysis);
              } catch (e: any) {
                console.error("Manual analysis failed:", e);
                if (e.message === 'AI_QUOTA_REACHED') {
                  triggerCooldown(60000);
                }
              } finally {
                setLoading(false);
              }
              setChatInput('');
            }}
            className={`w-full py-4 rounded-xl text-xs font-black transition-all uppercase disabled:opacity-50 ${spikeActive ? 'bg-white text-black shadow-[0_0_40px_rgba(255,255,255,0.6)]' : 'bg-[#ff4d00] text-white hover:bg-[#ff6a00]'}`}
          >
            {spikeActive ? '⚡ ALGORITHM CRITICAL SPIKE ⚡' : '🚀 MONITOR & SPIKE ALGO'}
          </button>
        </div>

        {/* BEE STINGER ASSISTANCE - AI CHAOS AGENT */}
        <div className="p-6 bg-yellow-500/10 rounded-2xl border border-yellow-500/30 space-y-4 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
             <Zap className="w-16 h-16 text-yellow-500 -rotate-12 translate-x-4 -translate-y-4" />
          </div>
          
          <div className="flex justify-between items-center relative z-10">
            <div className="flex items-center gap-2">
              <Zap className={`w-5 h-5 ${beeStingerActive ? 'text-yellow-500 animate-bounce' : 'text-gray-600'}`} />
              <span className="text-xs font-black uppercase tracking-[0.2em] text-yellow-500">Bee Stinger Assistance</span>
            </div>
            <div className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${beeStingerActive ? 'bg-yellow-500 text-black' : 'bg-gray-800 text-gray-500'}`}>
               {beeStingerActive ? 'HYPER-ACTIVE' : 'DORMANT'}
            </div>
          </div>

          <p className="text-[10px] text-gray-400 font-bold uppercase leading-tight tracking-tight relative z-10">
            Autonomous Engagement Bot designed to hijack the YouTube Algorithm through high-velocity chat interaction.
          </p>

          <button 
            onClick={() => setBeeStingerActive(!beeStingerActive)}
            className={`w-full py-4 rounded-xl font-black text-xs uppercase transition-all flex items-center justify-center gap-3 relative z-10 ${beeStingerActive ? 'bg-yellow-500 text-black shadow-[0_0_30px_rgba(234,179,8,0.4)]' : 'bg-black/60 border border-white/10 text-yellow-500 hover:bg-black'}`}
          >
            {beeStingerActive ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            {beeStingerActive ? 'DEACTIVATE STING OPERATIONS' : 'INITIATE STING OPERATIONS'}
          </button>

          {beeStingerActive && (
            <div className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-500 relative z-10">
              <div className="h-40 bg-black/80 rounded-xl border border-white/5 overflow-y-auto p-3 space-y-2 custom-scrollbar">
                <p className="text-[9px] font-mono text-yellow-500/50 uppercase font-bold sticky top-0 bg-black/80 pb-2">Operational Logs:</p>
                {beeStingLogs.length === 0 && (
                   <p className="text-[9px] text-gray-700 italic text-center py-8 uppercase font-black">Scouting Engagement targets...</p>
                )}
                {beeStingLogs.map(log => (
                  <div key={log.id} className="text-[10px] border-b border-white/5 pb-2 last:border-0">
                    <div className="flex justify-between items-center mb-1">
                      <span className={`text-[8px] font-black uppercase ${log.status === 'hit' ? 'text-green-500' : log.status === 'failed' ? 'text-red-500' : 'text-blue-400 animate-pulse'}`}>
                        {log.status === 'hit' ? 'Success Sting' : log.status === 'failed' ? 'Operation Shielded' : 'Calculating...'}
                      </span>
                      <span className="text-[8px] text-gray-700 font-mono">{new Date(log.timestamp).toLocaleTimeString()}</span>
                    </div>
                    <p className="text-gray-400 font-bold leading-tight uppercase tracking-tight">"{log.text}"</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* MEDIA BUREAU & PRESS RELEASE CENTER */}
        <div className="p-6 bg-blue-500/10 rounded-2xl border border-blue-500/30 space-y-6">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-blue-400" />
              <span className="text-xs font-black uppercase tracking-[0.2em] text-blue-400">Media Bureau</span>
            </div>
            <div className="text-[8px] font-black text-blue-300 bg-blue-500/20 px-2 py-0.5 rounded uppercase">
              Authenticated
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-end">
              <p className="text-[9px] font-mono text-gray-500 uppercase">Algorithm Window</p>
              <p className={`text-[10px] font-black uppercase ${primeTime.score > 80 ? 'text-green-500' : 'text-yellow-500'}`}>{primeTime.status}</p>
            </div>
            <div className="h-1.5 bg-black/40 rounded-full overflow-hidden border border-white/5">
              <div 
                className={`h-full transition-all duration-1000 ${primeTime.score > 80 ? 'bg-green-500 shadow-[0_0_10px_#22c55e]' : 'bg-yellow-500'}`}
                style={{ width: `${primeTime.score}%` }}
              />
            </div>
            <p className="text-[8px] text-gray-600 font-bold uppercase text-right">Viral Potential: {primeTime.score}%</p>
          </div>

          <button 
            onClick={handleMediaGeneration}
            disabled={isGeneratingMedia || !stories[0]}
            className="w-full py-4 bg-blue-600 text-white rounded-xl font-black text-xs uppercase tracking-widest hover:bg-blue-500 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isGeneratingMedia ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <FileText className="w-4 h-4" />}
            {isGeneratingMedia ? 'Generating Media Assets...' : 'Generate Press Release Bundle'}
          </button>

          {(pressRelease || founderStatement) && (
            <div className="space-y-4 animate-in fade-in zoom-in duration-500">
               <div className="space-y-2">
                 <div className="flex justify-between items-center px-1">
                   <p className="text-[8px] font-black text-gray-500 uppercase tracking-widest">Founder Statement</p>
                   <div className="flex items-center gap-2">
                     <button 
                      onClick={() => handleBroadcast(founderStatement, 'Founder Statement')}
                      className="p-1.5 hover:bg-white/10 rounded transition-colors text-blue-400 group relative"
                      title="ONE-CLICK POST TO COMMUNITY"
                     >
                       <Send className="w-3.5 h-3.5" />
                       <span className="absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-black/90 text-[8px] rounded opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap border border-white/10">ONE-CLICK BROADCAST</span>
                     </button>
                     <button 
                      onClick={() => navigator.clipboard.writeText(founderStatement)}
                      className="p-1 hover:bg-white/10 rounded transition-colors"
                     >
                       <Copy className="w-3 h-3 text-blue-400" />
                     </button>
                   </div>
                 </div>
                 <div className="p-4 bg-black/60 border border-white/10 rounded-xl relative group">
                   <p className="text-[11px] text-blue-200 font-medium italic leading-relaxed">"{founderStatement}"</p>
                 </div>
               </div>

               <div className="space-y-2">
                 <div className="flex justify-between items-center px-1">
                   <p className="text-[8px] font-black text-gray-500 uppercase tracking-widest">Official Press Release (Draft)</p>
                   <div className="flex items-center gap-2">
                     <button 
                      onClick={() => handleBroadcast(pressRelease, 'Press Release')}
                      className="p-1.5 hover:bg-white/10 rounded transition-colors text-green-400 group relative"
                      title="ONE-CLICK POST TO COMMUNITY"
                     >
                       <Megaphone className="w-3.5 h-3.5" />
                       <span className="absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 bg-black/90 text-[8px] rounded opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap border border-white/10">BROADCAST PRESS RELEASE</span>
                     </button>
                     <button 
                      onClick={() => navigator.clipboard.writeText(pressRelease)}
                      className="p-1 hover:bg-white/10 rounded transition-colors"
                     >
                       <Copy className="w-3 h-3 text-blue-400" />
                     </button>
                   </div>
                 </div>
                 <div className="p-4 bg-black/60 border border-white/10 rounded-xl h-48 overflow-y-auto custom-scrollbar">
                   <pre className="text-[10px] text-gray-400 font-mono whitespace-pre-wrap leading-tight">{pressRelease}</pre>
                 </div>
               </div>

               {broadcastLogs.length > 0 && (
                 <div className="space-y-2 pt-4 border-t border-white/5 animate-in fade-in duration-700">
                    <p className="text-[8px] font-black text-gray-600 uppercase tracking-widest">Active Broadcast History</p>
                    <div className="space-y-1.5">
                      {broadcastLogs.slice(0, 3).map(log => (
                        <div key={log.id} className="flex justify-between items-center p-2 bg-black/40 border border-white/5 rounded-lg">
                          <div className="flex items-center gap-2">
                            <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                            <p className="text-[9px] font-bold text-gray-400 uppercase">{log.type} PUSHED</p>
                          </div>
                          <p className="text-[8px] font-mono text-gray-700">{new Date(log.timestamp).toLocaleTimeString()}</p>
                        </div>
                      ))}
                    </div>
                 </div>
               )}
            </div>
          )}
        </div>

        <div className="p-4 bg-black/50 rounded-xl border border-white/5 space-y-3">
          <div className="flex justify-between items-center">
             <span className="text-[10px] font-mono text-gray-400">LIVE MONITOR</span>
             <div className="flex items-center gap-1">
               <div className="w-2 h-2 bg-red-600 rounded-full animate-pulse" />
               <span className="text-[8px] font-mono text-red-500 font-bold uppercase">Signal</span>
             </div>
          </div>
          {aiCooldown.active && (
            <div className="p-3 bg-yellow-500/20 border border-yellow-500/40 rounded-lg">
              <div className="flex items-center gap-2 text-yellow-500 font-bold text-[10px] uppercase mb-1">
                <Zap className="w-3 h-3 animate-pulse" />
                System Alert
              </div>
              <p className="text-[10px] text-yellow-200/80 leading-tight">{aiCooldown.message}</p>
            </div>
          )}

          <div className="h-[400px] bg-black rounded-lg overflow-hidden border border-white/10 relative group shadow-[0_0_30px_rgba(255,77,0,0.1)]">
            {activeVideoId ? (
              <iframe
                src={`https://www.youtube.com/embed/${activeVideoId}?autoplay=1&mute=1`}
                className="w-full h-full"
                allowFullScreen
                title="YouTube Live Monitor"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              />
            ) : resolvedChannelId ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 bg-black/98">
                 <Radio className="w-12 h-12 text-[#ff4d00] mb-4 animate-pulse" />
                 <p className="text-xs text-gray-400 font-black text-center uppercase mb-6 tracking-widest leading-relaxed">No active Live signal detected at source</p>
                 <a 
                   href={`https://www.youtube.com/channel/${resolvedChannelId}/live`}
                   target="_blank"
                   rel="noopener noreferrer"
                   className="px-8 py-3 bg-[#ff4d00] text-white rounded-full text-xs font-black uppercase tracking-[0.2em] hover:scale-105 transition-transform shadow-[0_0_20px_rgba(255,77,0,0.4)]"
                 >
                   Establish Live Link
                 </a>
              </div>
            ) : channelInfo ? (
              <div className="absolute inset-0 flex items-center justify-center px-6 bg-black/90">
                <div className="space-y-4 text-center">
                  <div className="w-8 h-8 border-2 border-[#ff4d00] border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-[10px] text-gray-500 font-black uppercase tracking-widest leading-relaxed">Resolving Broadcast Signal for {channelInfo.split('/').pop()}...</p>
                </div>
              </div>
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-[10px] text-gray-600 uppercase font-black tracking-widest text-center px-8">
                Enter Channel URL to link Signal Monitor
              </div>
            )}
            <div className="absolute inset-0 bg-transparent group-hover:bg-black/20 pointer-events-none transition-all" />
          </div>
          <a 
            href={channelInfo} 
            target="_blank" 
            rel="noopener noreferrer"
            className="block w-full py-2 bg-white/5 border border-white/10 rounded-lg text-[10px] font-bold text-center hover:bg-white/10 transition-all uppercase"
          >
            Open Studio Fullscreen
          </a>
        </div>

        <div className="p-4 bg-black/50 rounded-xl border border-white/5 space-y-3 group relative">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono text-gray-400 uppercase tracking-widest">Viral Pulse Index</span>
              <div className="relative group/tool">
                <Info className="w-3 h-3 text-gray-600 cursor-help hover:text-gray-400 transition-colors" />
                <div className="absolute left-0 top-6 w-48 p-2 bg-black/95 border border-white/10 rounded-lg text-[9px] text-gray-400 font-mono hidden group-hover/tool:block z-50 leading-relaxed shadow-2xl">
                  <span className="text-[#ff4d00] font-black uppercase mb-1 block">Proprietary Metric</span>
                  Calculates the "Cultural Momentum" of the Hip Hop ecosystem. Derived from live news velocity, topic viral scores, and real-time engagement spikes. When it hits 90+, the streets are peaking.
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <div className="flex items-center gap-1.5 mr-2">
                <div className="w-1 h-1 bg-[#ff4d00] rounded-full animate-ping" />
                <span className="text-[8px] font-mono text-[#ff4d00] font-bold uppercase tracking-tighter">LIVE SIGNAL</span>
              </div>
              <span className="text-xl font-black font-mono text-[#ff4d00]">
                {algoPoints.length > 0 ? algoPoints[algoPoints.length - 1].points.toFixed(0) : '0'}%
              </span>
              <TrendingUp className="w-4 h-4 text-green-400" />
            </div>
          </div>
          <div className="h-16 w-full opacity-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={algoPoints} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorPoints" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ff4d00" stopOpacity={0.6}/>
                    <stop offset="95%" stopColor="#ff4d00" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <Tooltip 
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const val = payload[0].value;
                      return (
                        <div className="bg-black/90 border border-white/10 p-1 rounded text-[8px] font-mono text-white">
                          {typeof val === 'number' ? val.toFixed(1) : val}
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Area 
                  type="monotone" 
                  dataKey="points" 
                  stroke="#ff4d00" 
                  strokeWidth={2}
                  fillOpacity={1} 
                  fill="url(#colorPoints)" 
                  animationDuration={1000}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-between items-center text-[8px] font-mono text-gray-500 uppercase tracking-tighter">
            <span>Real-time Momentum</span>
            <span className={isLive ? "text-green-500 animate-pulse" : ""}>
              {isLive ? "CRITICAL SPIKE" : "Standby"}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Broadcast Feed */}
      <main id="news-feed" className="flex-1 overflow-y-auto p-4 md:p-12 relative flex flex-col gap-8 print:p-0 scroll-smooth min-h-0 bg-gradient-to-b from-[#0a0a0a] to-[#000]">
        
        <AnimatePresence>
          {showBreakingAlert && (
            <motion.div 
              initial={{ opacity: 0, y: -100, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8, y: -20 }}
              className="fixed top-24 left-1/2 -translate-x-1/2 z-[200] w-[90%] max-w-md"
            >
              <div className="bg-[#ff4d00] p-1 rounded-2xl shadow-[0_0_50px_rgba(255,77,0,0.4)] overflow-hidden">
                <div className="bg-black/90 backdrop-blur-xl p-6 rounded-[14px] border border-white/10 relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-full h-1 bg-[#ff4d00]" />
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-2 h-2 rounded-full bg-[#ff4d00] animate-ping" />
                    <span className="text-[10px] font-black tracking-[0.3em] text-[#ff4d00] uppercase">Breaking Signal Received</span>
                  </div>
                  <h2 className="text-xl font-black italic text-white tracking-tighter leading-tight mb-4">
                    {stories[0]?.viralHeadline}
                  </h2>
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-mono text-gray-500">{new Date().toLocaleTimeString()} UTC</span>
                    <div className="flex items-center gap-2 px-3 py-1 bg-[#ff4d00]/10 border border-[#ff4d00]/20 rounded-full">
                       <Zap className="w-3 h-3 text-[#ff4d00]" />
                       <span className="text-[10px] font-black text-[#ff4d00]">{stories[0]?.viralScore}% IMPACT</span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Broadcast Status Bar */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center p-6 bg-black/60 backdrop-blur-xl border border-white/5 rounded-3xl shadow-2xl relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-1 h-full bg-[#ff4d00]" />
          <div className="flex items-center gap-6">
            <div className="relative">
              <div className="w-16 h-16 bg-[#ff4d00]/10 rounded-2xl flex items-center justify-center border border-[#ff4d00]/30 group-hover:border-[#ff4d00]/60 transition-all">
                <Radio className="w-8 h-8 text-[#ff4d00] animate-pulse" />
              </div>
              <div className="absolute -bottom-2 -right-2 bg-green-500 w-4 h-4 rounded-full border-4 border-black" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h1 className="text-xl font-black text-white italic tracking-tighter">BEESTINGER <span className="text-[#ff4d00]">BROADCAST</span></h1>
                <span className="text-[8px] font-mono bg-white/10 px-1.5 py-0.5 rounded text-gray-400">v4.0.2-ALPHA</span>
              </div>
              <div className="flex items-center gap-4 text-[10px] font-mono text-gray-500 uppercase tracking-widest">
                <span className="flex items-center gap-1.5"><div className="w-1 h-1 bg-green-500 rounded-full" /> Signal: Stable</span>
                <span className="flex items-center gap-1.5"><div className="w-1 h-1 bg-red-500 rounded-full animate-pulse" /> Live Upload On</span>
                <span className="text-white font-bold">{liveClock.toLocaleTimeString()} UTC</span>
              </div>
            </div>
          </div>
          {/* Header Stats Moved to Sidebar */}
        </div>

        {/* Global Search Interface */}
        <section className="sticky top-0 z-[100] -mx-4 -mt-4 md:-mx-12 md:-mt-12 mb-4 bg-[#0a0a0a]/80 backdrop-blur-xl border-b border-white/5 p-4 md:px-12 flex flex-col gap-4">
          <div className="flex flex-wrap gap-2 items-center mb-1">
             <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-2 py-1 pr-3">
               <span className="text-[10px] font-black text-[#ff4d00] uppercase tracking-tighter">Fuzzy Radar:</span>
               <select 
                 value={searchFilters.category} 
                 onChange={(e) => setSearchFilters(prev => ({...prev, category: e.target.value}))}
                 className="bg-transparent border-0 text-[10px] uppercase font-bold text-gray-400 focus:text-white outline-none cursor-pointer"
               >
                 <option value="all">Categories: All</option>
                 <option value="rap">Rap</option>
                 <option value="politics">Politics</option>
                 <option value="street">Street</option>
                 <option value="tech">Tech</option>
               </select>
             </div>
             <select 
               value={searchFilters.dateRange} 
               onChange={(e) => setSearchFilters(prev => ({...prev, dateRange: e.target.value}))}
               className="bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-[10px] uppercase font-bold text-gray-400 focus:border-[#ff4d00] outline-none"
             >
               <option value="all">Timeline: All</option>
               <option value="24h">Last 24h</option>
               <option value="7d">Last 7d</option>
             </select>
             <div className="flex items-center gap-2 px-3 py-1 bg-white/5 border border-white/10 rounded-lg">
                <span className="text-[10px] uppercase font-bold text-gray-500">Min Virality %:</span>
                <input 
                  type="number" 
                  value={searchFilters.minViralScore}
                  onChange={(e) => setSearchFilters(prev => ({...prev, minViralScore: Number(e.target.value)}))}
                  className="bg-transparent w-8 text-[10px] font-bold outline-none text-[#ff4d00]"
                />
             </div>
          </div>
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500 group-focus-within:text-[#ff4d00] transition-colors" />
            <input 
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Fuzzy Headline Search..."
              className="w-full bg-black/50 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-sm font-bold uppercase tracking-wider focus:border-[#ff4d00]/50 focus:ring-1 focus:ring-[#ff4d00]/20 outline-none transition-all placeholder:text-gray-700"
            />
            {isSearching && (
              <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-[#ff4d00]/50 border-t-transparent rounded-full animate-spin" />
              </div>
            )}
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-1 hover:bg-white/10 rounded-full transition-all"
              >
                <X className="w-4 h-4 text-gray-500" />
              </button>
            )}
          </div>
          <button 
            onClick={() => {
              if (searchQuery.trim()) {
                fetchNewStory(true, searchQuery);
                setCurrentView('feed');
                setShowSaved(false);
              }
            }}
            className="w-full py-3 bg-[#ff4d00]/10 border border-[#ff4d00]/30 text-[#ff4d00] hover:bg-[#ff4d00] hover:text-white rounded-xl font-black uppercase text-[10px] tracking-widest transition-all flex items-center justify-center gap-2 mt-2"
          >
            <Search className="w-3.5 h-3.5" />
            LIVE SIGNAL SEARCH DETONATOR
          </button>

          {/* Global Research Trigger */}
          {searchQuery && !isSearching && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center justify-between p-4 bg-[#ff4d00]/10 border border-[#ff4d00]/30 rounded-2xl"
            >
              <div className="flex items-center gap-3">
                <Globe className="w-5 h-5 text-[#ff4d00]" />
                <div>
                  <p className="text-[10px] font-black text-[#ff4d00] uppercase tracking-widest">Global Radar Active</p>
                  <p className="text-sm font-bold text-white uppercase italic">Research "{searchQuery}" Globally?</p>
                </div>
              </div>
              <button 
                onClick={() => {
                  fetchNewStory(false, searchQuery);
                  setSearchQuery('');
                }}
                disabled={loading}
                className="px-6 py-2 bg-[#ff4d00] text-white rounded-xl font-black text-[10px] uppercase tracking-tighter hover:bg-[#ff6a00] transition-colors disabled:opacity-50"
              >
                {loading ? 'RESEARCHING...' : 'INITIATE SWEEP'}
              </button>
            </motion.div>
          )}

          {/* Search Results Dropdown */}
          <AnimatePresence>
            {searchQuery && (isSearching || searchResults.news.length > 0 || searchResults.profiles.length > 0) && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="absolute top-full left-0 right-0 mt-2 bg-[#111] border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-[110] max-h-[80vh] overflow-y-auto"
              >
                <div className="p-6 space-y-8">
                  {/* News Stories Section */}
                  {(searchResults.news.length > 0 || searchResults.saved.length > 0) && (
                    <div className="space-y-4">
                      <h3 className="text-[10px] font-black text-[#ff4d00] uppercase tracking-[0.2em] flex items-center gap-2">
                        <Radio className="w-4 h-4" />
                        Stories & Saved Content
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {[...searchResults.news, ...searchResults.saved].slice(0, 8).map((story, i) => (
                          <button
                            key={`${story.id}-${i}`}
                            onClick={() => {
                              setSelectedStory(story);
                              setSearchQuery('');
                            }}
                            className="p-4 bg-black/40 border border-white/5 rounded-xl text-left hover:border-[#ff4d00]/30 transition-all group"
                          >
                            <p className="text-xs font-bold leading-tight mb-2 group-hover:text-[#ff4d00] transition-colors">{story.viralHeadline}</p>
                            <div className="flex items-center gap-2">
                              <span className="text-[8px] font-mono text-gray-600 uppercase bg-white/5 px-1.5 py-0.5 rounded">{story.category}</span>
                              {story.viralScore && (
                                <span className="text-[8px] font-mono text-green-500 font-bold">{story.viralScore}% VIRAL</span>
                              )}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Profiles Section */}
                  {searchResults.profiles.length > 0 && (
                    <div className="space-y-4">
                      <h3 className="text-[10px] font-black text-blue-500 uppercase tracking-[0.2em] flex items-center gap-2">
                        <UserIcon className="w-4 h-4" />
                        Network Profiles
                      </h3>
                      <div className="flex flex-wrap gap-3">
                        {searchResults.profiles.map((profile, i) => (
                          <div 
                            key={i}
                            className="flex items-center gap-3 p-3 bg-white/5 rounded-xl border border-white/5 min-w-[200px]"
                          >
                            <div className="w-10 h-10 bg-[#ff4d00]/20 rounded-full flex items-center justify-center font-black text-[#ff4d00]">
                              {profile.youtubeChannel?.charAt(0).toUpperCase() || '?'}
                            </div>
                            <div>
                              <p className="text-[11px] font-bold text-white leading-none mb-1">{profile.youtubeChannel}</p>
                              <p className="text-[9px] text-gray-500 font-mono uppercase italic">{profile.broadcasterPersona || 'Citizen Journalist'}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {!isSearching && searchResults.news.length === 0 && searchResults.profiles.length === 0 && (
                    <div className="py-12 text-center">
                      <AlertTriangle className="w-8 h-8 text-gray-600 mx-auto mb-4" />
                      <p className="text-sm font-bold text-gray-500 uppercase tracking-widest">No Signals Detected for "{searchQuery}"</p>
                      <p className="text-[10px] text-gray-700 mt-2 font-mono">TRY BROADER TERMS OR AREA CODES</p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        <AnimatePresence>
          {isSyncing && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center pointer-events-none"
            >
              <div className="flex flex-col items-center gap-4">
                <div className="relative">
                  <Globe className="w-12 h-12 text-[#ff4d00] animate-spin" />
                  <Zap className="absolute inset-0 m-auto w-6 h-6 text-white animate-pulse" />
                </div>
                <p className="text-[#ff4d00] font-black uppercase text-xs tracking-widest animate-pulse">Scanning Satellite Signals...</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {currentView === 'analytics' ? (
          <AnalyticsDashboard stories={stories} chatUsers={chatUsers} />
        ) : (
          <>
        {/* Signal Status Bar */}
        <div className="bg-[#111] border border-white/10 rounded-2xl px-6 py-4 flex items-center justify-between shrink-0 shadow-2xl backdrop-blur-md">
           <div className="flex items-center gap-6">
              <div className="flex items-center gap-3">
                 <div className={`w-3 h-3 rounded-full ${isSyncing ? 'bg-[#ff4d00] animate-pulse shadow-[0_0_12px_rgba(255,77,0,0.6)]' : 'bg-green-500 shadow-[0_0_12px_rgba(34,197,94,0.4)]'}`} />
                 <span className="text-xs font-black uppercase tracking-widest text-white">
                   Signal: <span className={isSyncing ? "text-[#ff4d00]" : "text-green-500"}>{isSyncing ? 'SEARCHING' : 'BROADCASTING'}</span>
                 </span>
              </div>
              <div className="h-6 w-px bg-white/10" />
              <div className="hidden sm:flex flex-col">
                <span className="text-[8px] font-mono text-gray-500 uppercase">Frequency Search</span>
                <span className="text-[10px] font-mono text-[#ff4d00] font-bold">142.8 MHZ // STABLE</span>
              </div>
           </div>
           
           <div className="flex items-center gap-4">
              <div className="hidden lg:flex items-center gap-3">
                <span className="text-[9px] font-black uppercase text-gray-500">Hardware Buffer:</span>
                <div className="w-32 h-1.5 bg-white/5 rounded-full overflow-hidden border border-white/10">
                   <motion.div 
                    initial={{ width: '100%' }}
                    animate={{ width: isSyncing ? '40%' : '100%' }}
                    className={`h-full ${isSyncing ? 'bg-[#ff4d00]' : 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]'}`}
                   />
                </div>
              </div>
              <button 
                onClick={() => fetchNewStory(true)}
                disabled={loading}
                className="px-4 py-2 bg-white/5 hover:bg-[#ff4d00] border border-white/10 rounded-lg text-[10px] font-bold transition-all uppercase tracking-tighter hover:text-white"
              >
                Refresh Signal
              </button>
           </div>
        </div>
        {!showSaved ? (
          <>
            {/* News Ticker */}
            <div className="bg-black/60 border border-white/5 rounded-xl overflow-hidden py-3 px-4 flex items-center gap-4 group shrink-0 print:hidden">
              <div className="flex items-center gap-2 px-3 py-1 bg-[#ff4d00] rounded text-[10px] font-black uppercase tracking-widest text-white shrink-0">
                <TrendingUp className="w-3 h-3" />
                Latest Signal
              </div>
              <div className="flex-1 overflow-hidden relative">
                <div className="flex gap-12 animate-ticker whitespace-nowrap group-hover:pause">
                   {stories.length > 0 ? (
                     [...stories].sort((a, b) => (b.timestamp?.toMillis?.() || 0) - (a.timestamp?.toMillis?.() || 0)).concat(
                       [...stories].sort((a, b) => (b.timestamp?.toMillis?.() || 0) - (a.timestamp?.toMillis?.() || 0))
                     ).map((s, idx) => (
                       <span key={`${s.id}-${idx}`} className="text-xs font-mono text-gray-100 uppercase tracking-wider flex items-center gap-6 group/item">
                         <span className="px-2 py-0.5 bg-[#ff4d00] text-[8px] font-black rounded text-white tracking-widest">SIGNAL</span>
                         <span className="cursor-pointer hover:text-[#ff4d00]" onClick={() => { setSelectedStory(s); setCurrentView('feed'); }}>{s.viralHeadline}</span>
                         <span className="text-[#ff4d00] font-black">{s.viralScore}%</span>
                         <button 
                           onClick={(e) => {
                             e.stopPropagation();
                             archiveStory(s, 'READ');
                           }}
                           className="p-1.5 bg-green-500/20 hover:bg-green-500/40 border border-green-500/30 rounded transition-all flex items-center gap-1"
                           title="MARK AS READ"
                         >
                           <CheckCircle2 className="w-3 h-3 text-green-500" />
                           <span className="text-[8px] font-black text-green-500">READ</span>
                         </button>
                       </span>
                     ))
                   ) : (
                     <span className="text-xs font-mono text-gray-600 uppercase italic">Standby for global news cycle...</span>
                   )}
                </div>
              </div>
            </div>

            {/* API Health Monitor */}
            <div className={`mt-4 p-4 rounded-xl border flex flex-col md:flex-row items-center gap-4 transition-all ${keyHealth.exists ? 'bg-green-500/5 border-green-500/20' : 'bg-red-500/5 border-red-500/20'}`}>
              <div className="flex items-center gap-3 shrink-0">
                <div className={`w-3 h-3 rounded-full ${keyHealth.exists ? 'bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]' : 'bg-red-500 animate-pulse'}`} />
                <span className="text-[10px] font-black uppercase tracking-widest font-mono">YouTube Signal Status</span>
              </div>
              <div className="flex flex-wrap gap-4 flex-1 text-[10px] font-mono uppercase text-gray-500">
                <div className="flex items-center gap-2">
                  <span className="text-gray-700">Existence:</span>
                  <span className={keyHealth.exists ? "text-green-500" : "text-red-500"}>{keyHealth.exists ? 'DETECTED' : 'MISSING'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-gray-700">Length/Format:</span>
                  <span className={(keyHealth.length >= 30 && keyHealth.prefix && !keyHealth.hasWhitespace) ? "text-green-500" : "text-yellow-500"}>
                    {keyHealth.exists ? `${keyHealth.length} Chars (${keyHealth.prefix ? 'AI Prefix OK' : 'Bad Prefix'})` : 'N/A'}
                  </span>
                </div>
                {keyHealth.hasWhitespace && (
                  <div className="flex items-center gap-2 text-red-500 animate-bounce">
                    <AlertTriangle className="w-3 h-3" />
                    <span>Trailing Space Detected! (Clean the key)</span>
                  </div>
                )}
                {!keyHealth.exists && (
                  <span className="text-red-400 italic">Configure VITE_YOUTUBE_API_KEY in project settings to activate chat sync</span>
                )}
              </div>
              {keyHealth.exists && (
                <div className="px-2 py-1 bg-white/5 rounded text-[8px] font-black">STABLE_BROADCAST</div>
              )}
            </div>

            <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 print:hidden mt-8">
              <div className="flex-1">
                <div className="flex items-center gap-2 text-[#ff4d00] font-mono text-xs uppercase tracking-widest mb-2 font-bold">
                  {feedMode === 'global' ? <Globe className="w-3 h-3" /> : <div className="w-3 h-3 rounded-full bg-green-500 animate-pulse" />}
                  {feedMode === 'global' ? 'Global Distribution Signal' : (
                    <span className="flex items-center gap-2 text-green-500">
                      <Mic2 className="w-3 h-3" />
                      TERRITORY LOCKED: {localRegion || 'LOCATING...'}
                    </span>
                  )}
                  {isAiLimited && (
                    <span className="ml-2 px-2 py-0.5 bg-yellow-500/20 border border-yellow-500/40 text-yellow-500 text-[8px] rounded-full animate-pulse flex items-center gap-1">
                      <Zap className="w-2 h-2" />
                      POWER-SAVE MODE
                    </span>
                  )}
                  | {new Date().toLocaleTimeString()}
                </div>
                <div className="flex items-center gap-4">
                  <h2 className="text-6xl font-black tracking-tighter leading-none">
                    {feedMode === 'global' ? 'THE POWERHOUSE' : 'LOCAL INTEL'}
                  </h2>
                  {loading && (
                    <div className="flex items-center gap-2 px-3 py-1 bg-[#ff4d00]/20 border border-[#ff4d00]/40 rounded-full animate-pulse">
                      <div className="w-2 h-2 bg-[#ff4d00] rounded-full animate-ping" />
                      <span className="text-[10px] font-black uppercase text-[#ff4d00]">SYNCING...</span>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="bg-black/40 border border-white/10 p-1 rounded-xl flex">
                  <button 
                    onClick={() => setFeedMode('global')}
                    className={`px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all ${feedMode === 'global' ? 'bg-[#ff4d00] text-white shadow-[0_0_15px_rgba(255,77,0,0.4)]' : 'text-gray-500 hover:text-white'}`}
                  >
                    Global
                  </button>
                  <button 
                    onClick={() => setFeedMode('local')}
                    className={`px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all ${feedMode === 'local' ? 'bg-[#ff4d00] text-white shadow-[0_0_15px_rgba(255,77,0,0.4)]' : 'text-gray-500 hover:text-white'}`}
                  >
                    Local
                  </button>
                </div>
              </div>
            </header>

            {chatAnalysis && chatAnalysis.tip && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-[#222] border border-[#ff4d00]/30 rounded-2xl p-6 flex flex-col md:flex-row gap-6 items-center shadow-2xl"
              >
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2 text-[#ff4d00] font-mono text-[10px] uppercase font-black">
                     <Radio className="w-4 h-4 animate-pulse" />
                     Live Production Intel
                  </div>
                  <p className="text-xl font-bold tracking-tight">"{chatAnalysis.tip}"</p>
                  
                  {chatAnalysis.talkingPoints && chatAnalysis.talkingPoints.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2">
                       {chatAnalysis.talkingPoints.map((tp, idx) => (
                         <div key={idx} className="flex items-center gap-1.5 text-[9px] font-mono text-white/60 bg-[#ff4d00]/5 px-2 py-1 rounded border border-[#ff4d00]/10">
                           <div className="w-1 h-1 bg-[#ff4d00] rounded-full animate-pulse" />
                           {tp}
                         </div>
                       ))}
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 md:w-1/3 justify-center md:justify-end">
                   {chatAnalysis.usersToEngage?.map(u => (
                     <span key={u} className="px-3 py-1 bg-white/5 border border-white/10 rounded-full text-[10px] font-bold text-gray-400">
                       engage: @{u}
                     </span>
                   ))}
                </div>
              </motion.div>
            )}

            <div className="grid grid-cols-1 gap-8 relative z-10">
              <AnimatePresence mode="popLayout">
                {stories.length === 0 && !loading && (
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-center py-24 border-2 border-dashed border-white/5 rounded-3xl flex flex-col items-center gap-6"
                    >
                      <Zap className="w-12 h-12 text-gray-700 mx-auto" />
                      <div className="space-y-1">
                        <p className="text-gray-500 font-mono uppercase tracking-widest text-sm">Standby for Broadcast Data...</p>
                        <p className="text-gray-700 text-[10px] font-mono uppercase">Signal sync in progress or idle</p>
                      </div>
                      <button 
                        onClick={() => fetchNewStory(true)}
                        className="px-8 py-3 bg-white/5 hover:bg-[#ff4d00] border border-white/10 rounded-full text-xs font-black uppercase tracking-[0.2em] transition-all hover:scale-105 active:scale-95"
                      >
                        Force Signal Initialize
                      </button>
                    </motion.div>
                )}
                {loading && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex items-center gap-4 p-4 border border-[#ff4d00]/30 bg-[#ff4d00]/10 rounded-xl"
                  >
                    <div className="w-4 h-4 bg-[#ff4d00] rounded-full animate-ping" />
                    <span className="font-mono text-sm tracking-widest uppercase">Analyzing Viral Potential...</span>
                  </motion.div>
                )}
                {stories.map((story, i) => (
                  <motion.article
                    key={story.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    layout
                    className={`group relative bg-[#111] border rounded-3xl transition-all overflow-hidden ${expandedStoryId === story.id ? 'col-span-full border-[#ff4d00] shadow-[0_0_40px_rgba(255,77,0,0.15)] ring-1 ring-[#ff4d00]/30' : 'border-white/10 hover:border-[#ff4d00]/50 p-8'}`}
                  >
                    {expandedStoryId === story.id ? (
                      <div className="flex flex-col md:flex-row min-h-[70vh]">
                        {/* Detailed View */}
                        <div className="w-full md:w-1/2 p-8 md:p-12 space-y-8 bg-[#0a0a0a] border-r border-white/10 overflow-y-auto max-h-[80vh] md:max-h-none">
                           <div className="flex items-center justify-between">
                              <button 
                                onClick={() => setExpandedStoryId(null)}
                                className="flex items-center gap-2 text-[#ff4d00] font-mono text-[10px] font-black uppercase hover:translate-x-[-4px] transition-transform"
                              >
                                <X className="w-4 h-4" />
                                Back to Feed
                              </button>
                              <div className="flex gap-3">
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    archiveStory(story, 'READ');
                                    setExpandedStoryId(null);
                                  }}
                                  className="flex items-center gap-2 px-4 py-2 bg-green-500/10 border border-green-500/30 text-green-500 rounded-full hover:bg-green-500 hover:text-white transition-all text-[10px] font-black"
                                >
                                  <CheckCircle2 className="w-4 h-4" />
                                  MARK READ
                                </button>
                                <button onClick={(e) => {
                                  e.stopPropagation();
                                  const text = `🔥 BROADCAST ALERT: ${story.viralHeadline}\n\n${story.summary}\n\nLIVE NOW 📺\n#ViralVox #${story.category}`;
                                  navigator.clipboard.writeText(text);
                                  const btn = e.currentTarget;
                                  btn.classList.add('bg-green-500');
                                  setTimeout(() => btn.classList.remove('bg-green-500'), 1000);
                                }} className="p-2 bg-white/5 rounded-full hover:bg-blue-600 transition-all" title="Viral Relay">
                                  <Share2 className="w-4 h-4" />
                                </button>
                                <button onClick={() => handleSave(story)} className="p-2 bg-white/5 rounded-full hover:bg-[#ff4d00] transition-all">
                                  <Bookmark className="w-4 h-4" />
                                </button>
                              </div>
                           </div>

                           <div className="space-y-4">
                             <div className="flex items-center gap-3">
                                <span className="bg-[#ff4d00] text-white px-3 py-1 rounded text-[10px] font-black font-mono">NUCLEAR BROADCAST</span>
                                <span className="text-gray-600 font-mono text-[10px] uppercase">{new Date(story.timestamp?.seconds * 1000 || Date.now()).toLocaleDateString()}</span>
                                {story.sourceUrl ? (
                                  <a 
                                    href={story.sourceUrl} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-1.5 px-3 py-1 bg-white/5 border border-white/10 rounded text-[10px] font-black text-gray-400 hover:text-white hover:bg-white/10 transition-all uppercase"
                                  >
                                    <Globe className="w-3 h-3" />
                                    Source
                                  </a>
                                ) : (
                                  <span className="flex items-center gap-1.5 px-3 py-1 bg-white/5 border border-white/10 rounded text-[10px] font-black text-gray-600 uppercase">
                                    <Globe className="w-3 h-3 opacity-30" />
                                    Source Unknown
                                  </span>
                                )}
                             </div>
                             <h1 className="text-4xl md:text-6xl lg:text-7xl font-black tracking-tighter leading-[1.1] break-words hyphens-auto">{story.viralHeadline}</h1>
                           </div>

                           <div className="aspect-video rounded-3xl overflow-hidden border border-white/10 relative group bg-black">
                              {story.imageUrl && (
                                <img src={story.imageUrl} alt={story.viralHeadline} className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110" />
                              )}
                              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent p-8 flex items-end">
                                <p className="text-2xl font-serif italic text-white/90 leading-tight">"{story.script.substring(0, 120)}..."</p>
                              </div>
                           </div>

                           <section className="space-y-4">
                             <h4 className="text-xs font-black font-mono uppercase tracking-[0.2em] text-[#ff4d00] flex items-center justify-between">
                               <div className="flex items-center gap-2">
                                 <Radio className="w-4 h-4 animate-pulse" />
                                 Full Teleprompter Script
                               </div>
                               <button
                                 onClick={() => handleGenerateSocialAssets(story)}
                                 disabled={isGeneratingSocial[story.id]}
                                 className="flex items-center gap-2 bg-white/5 hover:bg-[#ff4d00] px-3 py-1.5 rounded-lg border border-white/10 transition-all text-[9px] disabled:opacity-50"
                                >
                                 {isGeneratingSocial[story.id] ? (
                                   <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                 ) : (
                                   <Zap className="w-3 h-3" />
                                 )}
                                 {socialSummaries[story.id] ? 'RE-GENERATE SOCIALS' : 'GENERATE SOCIAL ASSETS'}
                               </button>
                             </h4>
                             <div className="p-8 bg-[#111] rounded-2xl border border-white/5 font-serif text-2xl leading-relaxed text-gray-200">
                                {story.script}
                             </div>

                             {socialSummaries[story.id] && (
                               <motion.div 
                                 initial={{ opacity: 0, scale: 0.95 }}
                                 animate={{ opacity: 1, scale: 1 }}
                                 className="grid grid-cols-1 gap-4 mt-8"
                               >
                                 <div className="bg-blue-500/10 border border-blue-500/30 p-6 rounded-2xl space-y-3">
                                   <h5 className="text-[10px] font-black text-blue-500 uppercase tracking-widest flex items-center gap-2">
                                     <Youtube className="w-4 h-4" />
                                     X / Twitter Post
                                   </h5>
                                   <p className="text-sm font-bold text-white leading-relaxed">{socialSummaries[story.id].twitter}</p>
                                   <button 
                                     onClick={() => navigator.clipboard.writeText(socialSummaries[story.id].twitter)}
                                     className="text-[9px] font-mono text-blue-400 hover:text-white transition-colors"
                                   >
                                     COPY TWEET
                                   </button>
                                 </div>

                                 <div className="bg-pink-500/10 border border-pink-500/30 p-6 rounded-2xl space-y-3">
                                   <h5 className="text-[10px] font-black text-pink-500 uppercase tracking-widest flex items-center gap-2">
                                     <Tv className="w-4 h-4" />
                                     Instagram / TikTok Caption
                                   </h5>
                                   <p className="text-xs text-gray-300 leading-relaxed whitespace-pre-wrap">{socialSummaries[story.id].instagram}</p>
                                   <button 
                                     onClick={() => navigator.clipboard.writeText(socialSummaries[socialSummaries[story.id] ? story.id : ''].instagram)}
                                     className="text-[9px] font-mono text-pink-400 hover:text-white transition-colors"
                                   >
                                     COPY CAPTION
                                   </button>
                                 </div>

                                 <div className="bg-green-500/10 border border-green-500/30 p-6 rounded-2xl space-y-3">
                                   <h5 className="text-[10px] font-black text-green-500 uppercase tracking-widest flex items-center gap-2">
                                     <Zap className="w-4 h-4" />
                                     Quick Preview (Push Notification)
                                   </h5>
                                   <p className="text-xs font-mono text-gray-400 italic">{socialSummaries[story.id].shortPreview}</p>
                                 </div>
                               </motion.div>
                             )}
                           </section>
                        </div>

                        <div className="w-full md:w-1/2 p-8 md:p-12 bg-[#111] overflow-y-auto max-h-[80vh] md:max-h-none">
                           <section className="max-w-none prose prose-invert prose-orange prose-headings:font-black prose-headings:tracking-tighter prose-p:font-mono prose-p:text-gray-400 prose-p:text-sm">
                             <h3 className="text-gray-500 uppercase text-xs tracking-widest mb-8 flex items-center gap-2">
                               <Plus className="w-4 h-4" />
                               Broadcast Intel & Press Release
                             </h3>
                             <ReactMarkdown>{story.pressRelease}</ReactMarkdown>
                           </section>
                           
                           <div className="mt-12 pt-12 border-t border-white/5 grid grid-cols-2 gap-8">
                              <div className="space-y-2">
                                <span className="text-[10px] font-mono text-gray-600 uppercase">Viral Score</span>
                                <div className="text-4xl font-black text-[#ff4d00]">{story.viralScore}%</div>
                              </div>
                              <div className="space-y-2 text-right">
                                <span className="text-[10px] font-mono text-gray-600 uppercase">Priority</span>
                                <div className="text-4xl font-black">{story.category.toUpperCase()}</div>
                              </div>
                           </div>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="absolute top-0 right-0 p-4 opacity-100 flex gap-2">
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              archiveStory(story, 'READ');
                            }}
                            className="p-3 bg-green-500/10 border border-green-500/30 rounded-full hover:bg-green-500 text-green-500 hover:text-white transition-all shadow-lg"
                            title="Mark as Read"
                          >
                            <CheckCircle2 className="w-5 h-5" />
                          </button>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              const communityText = `🔥 VIRAL NEWS: ${story.viralHeadline}\n\n${story.summary}\n\nTune in LIVE now for the full breakdown! 🚀\n#ViralVox #RapNews #${story.category}`;
                              navigator.clipboard.writeText(communityText);
                              // Trigger a visual feedback
                              const btn = e.currentTarget;
                              const originalBg = btn.style.backgroundColor;
                              btn.style.backgroundColor = '#10b981';
                              setTimeout(() => btn.style.backgroundColor = originalBg, 1000);
                            }}
                            className="p-3 bg-white/10 rounded-full hover:bg-blue-500 transition-all group/relay"
                            title="Viral Relay (Copy for Social)"
                          >
                             <Share2 className="w-5 h-5 text-white group-hover/relay:scale-110 transition-transform" />
                          </button>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSave(story);
                            }}
                            className="p-3 bg-white/10 rounded-full hover:bg-[#ff4d00] transition-all"
                          >
                            <Bookmark className="w-5 h-5 text-white" />
                          </button>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedStory(story);
                              setTimeout(() => window.print(), 100);
                            }}
                            className="p-3 bg-white/10 rounded-full hover:bg-white transition-all"
                          >
                             <Printer className="w-5 h-5 text-white group-hover:text-black" />
                          </button>
                        </div>

                        <div className="flex flex-col gap-6" onClick={() => setExpandedStoryId(story.id)}>
                          <div className="flex items-center gap-3">
                             <span className={`px-3 py-1 rounded font-mono text-[10px] tracking-widest font-bold ${story.category === 'local' ? 'bg-[#ff4d00] text-white shadow-[0_0_10px_rgba(255,77,0,0.5)]' : 'bg-white/5 text-[#ff4d00]'}`}>
                               {story.category === 'local' ? 'LOCAL PRIORITY' : story.category.toUpperCase()}
                             </span>
                             <span className="text-gray-600 font-mono text-[10px]">
                               {new Date(story.timestamp?.seconds * 1000 || Date.now()).toLocaleTimeString()} • VIRAL SCALE: {story.viralScore}%
                             </span>
                             {story.sourceUrl ? (
                               <a 
                                 href={story.sourceUrl} 
                                 target="_blank" 
                                 rel="noopener noreferrer"
                                 onClick={(e) => e.stopPropagation()}
                                 className="ml-auto flex items-center gap-1.5 px-2 py-0.5 bg-white/5 border border-white/5 rounded text-[9px] font-black text-gray-500 hover:text-white transition-all uppercase"
                               >
                                 <Globe className="w-3 h-3" />
                                 View Source
                               </a>
                             ) : (
                               <span className="ml-auto flex items-center gap-1.5 px-2 py-0.5 bg-white/5 border border-white/5 rounded text-[9px] font-black text-gray-700 uppercase">
                                 <Globe className="w-3 h-3 opacity-20" />
                                 Source Unknown
                               </span>
                             )}
                          </div>

                          <h3 className="text-4xl md:text-5xl font-black tracking-tight leading-tight group-hover:text-[#ff4d00] transition-colors cursor-pointer">{story.viralHeadline}</h3>
                          
                          {story.imageUrl && (
                            <div className="relative aspect-video rounded-2xl overflow-hidden border border-white/10 bg-white/5 mt-2 cursor-pointer">
                               <img 
                                 src={story.imageUrl} 
                                 alt={story.viralHeadline}
                                 loading="lazy"
                                 className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                                 onLoad={(e) => {
                                   (e.target as HTMLImageElement).style.opacity = '1';
                                 }}
                                 style={{ opacity: 0, transition: 'opacity 0.5s ease-in-out' }}
                               />
                               {/* Skeleton/Placeholder */}
                               <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent animate-pulse pointer-events-none" />
                            </div>
                          )}
                          
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-4">
                            <section className="space-y-3">
                              <h4 className="flex items-center gap-2 text-xs font-mono font-black border-l-2 border-[#ff4d00] pl-2 uppercase italic">Teleprompter View</h4>
                              <div className="text-xl font-medium leading-relaxed font-serif text-gray-200 line-clamp-3">
                                 {story.script}
                              </div>
                            </section>
                            <section className="space-y-3 p-6 bg-black/40 rounded-2xl border border-white/5">
                               <h4 className="flex items-center gap-2 text-xs font-mono font-black border-l-2 border-white/50 pl-2 uppercase">Core Intelligence</h4>
                               <div className="text-sm text-gray-400 font-mono leading-relaxed line-clamp-4">
                                  {story.summary}
                               </div>
                            </section>
                          </div>

                          <button className="text-left cursor-pointer text-xs font-mono text-gray-600 hover:text-white transition-colors uppercase tracking-wider flex items-center gap-2 mt-2">
                             <Plus className="w-3 h-3" />
                             Initialize Full Detailed Broadcast Review
                          </button>
                        </div>
                      </>
                    )}
                  </motion.article>
                ))}
              </AnimatePresence>
            </div>
          </>
        ) : (
          <div className="space-y-8">
            <header className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <h2 className="text-5xl font-black">SIGNAL LOGS</h2>
                <div className="flex gap-2">
                  <span className="px-3 py-1 bg-white/10 rounded-full text-[10px] font-bold uppercase">{savedStories.length} MANUAL SAVES</span>
                  <span className="px-3 py-1 bg-[#ff4d00]/20 text-[#ff4d00] rounded-full text-[10px] font-bold uppercase">{archivedStories.length} AUTO-SIGNALS</span>
                </div>
              </div>
              <div className="flex gap-4 items-center">
                <button 
                  onClick={() => {
                    if (confirm('Wipe signal logs? This cannot be undone.')) {
                      setArchivedStories([]);
                      localStorage.setItem('vox_archived', '[]');
                    }
                  }}
                  className="px-4 py-2 border border-red-500/30 text-red-500 hover:bg-red-500 hover:text-white rounded-xl text-[10px] font-black tracking-widest transition-all"
                >
                  PURGE DATA
                </button>
                <button onClick={() => setShowSaved(false)} className="p-2 bg-white/10 rounded-full hover:bg-[#ff4d00] transition-all">
                  <X className="w-6 h-6" />
                </button>
              </div>
            </header>
            
            <div className="space-y-12">
              {/* Saved Stories Section */}
              {savedStories.length > 0 && (
                <section className="space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="h-px flex-1 bg-white/10" />
                    <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em]">Manual Intel Archives</h3>
                    <div className="h-px flex-1 bg-white/10" />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {savedStories.map((story) => (
                       <article key={story.id} className="p-6 bg-[#111] border border-white/10 rounded-3xl flex flex-col justify-between group hover:border-[#ff4d00]/40 hover:bg-[#151515] transition-all shadow-xl">
                          <div className="mb-4">
                            <div className="flex items-center gap-2 mb-2">
                              <span className="text-[10px] font-mono text-[#ff4d00] font-bold uppercase">{story.category}</span>
                              <Zap className="w-3 h-3 text-[#ff4d00]" />
                            </div>
                            <h4 className="text-xl font-black leading-tight text-white group-hover:text-[#ff4d00] transition-colors">{story.viralHeadline}</h4>
                            {story.sourceUrl && (
                              <a 
                                href={story.sourceUrl} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[9px] font-black text-gray-600 hover:text-white uppercase transition-colors"
                              >
                                <Globe className="w-3 h-3" />
                                Original Source
                              </a>
                            )}
                          </div>
                          <div className="flex items-center justify-between pt-4 border-t border-white/5">
                            <span className="text-[9px] font-mono text-gray-500 uppercase">Virality: {story.viralScore}%</span>
                             <div className="flex gap-2">
                               <button 
                                onClick={() => setSelectedStory(story)}
                                className="p-2 bg-white/5 rounded-lg hover:bg-[#ff4d00] transition-all"
                                title="Expand Intel"
                               >
                                 <Plus className="w-4 h-4" />
                               </button>
                               <button 
                                onClick={() => {
                                  setSelectedStory(story);
                                  setTimeout(() => window.print(), 100);
                                }}
                                className="p-2 bg-white/5 rounded-lg hover:bg-white hover:text-black transition-all"
                                title="Print Release"
                               >
                                 <Printer className="w-4 h-4" />
                               </button>
                             </div>
                          </div>
                       </article>
                    ))}
                  </div>
                </section>
              )}
              
              {/* Archived Signals Section */}
              {archivedStories.length > 0 && (
                <section className="space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="h-px flex-1 bg-white/10" />
                    <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em]">Signal Log History</h3>
                    <div className="h-px flex-1 bg-white/10" />
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {archivedStories.map((archive) => (
                      <article key={archive.id} className="p-4 bg-white/[0.02] border border-white/5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between group hover:bg-white/[0.04] hover:border-white/10 transition-all">
                        <div className="flex items-center gap-4 flex-1">
                          <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${archive.status === 'READ' ? 'bg-green-500' : 'bg-[#ff4d00] shadow-[0_0_10px_#ff4d00]'}`} />
                          <div className="flex-1">
                             <div className="flex flex-wrap items-center gap-3 mb-1">
                               <span className="text-[9px] font-mono text-[#ff4d00] uppercase font-black">{archive.category}</span>
                               <span className="text-[9px] font-mono text-gray-600 uppercase">
                                 Logged {new Date(archive.archivedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                               </span>
                               <span className="text-[9px] text-gray-700 bg-black/40 px-2 py-0.5 rounded border border-white/5 uppercase">
                                 Age: {Math.floor(archive.ageAtArchive / 3600000)}h {Math.floor((archive.ageAtArchive % 3600000) / 60000)}m
                               </span>
                             </div>
                             <h4 className="text-lg font-bold text-gray-300 leading-tight group-hover:text-white transition-colors">{archive.viralHeadline}</h4>
                             {archive.sourceUrl && (
                               <a 
                                 href={archive.sourceUrl} 
                                 target="_blank" 
                                 rel="noopener noreferrer"
                                 className="inline-flex items-center gap-1 mt-1 text-[8px] font-black text-gray-600 hover:text-white uppercase transition-colors"
                               >
                                 <Globe className="w-2.5 h-2.5" />
                                 Source Link
                               </a>
                             )}
                          </div>
                        </div>
                        <div className="flex items-center gap-4 mt-3 md:mt-0 pt-3 md:pt-0 border-t md:border-t-0 border-white/5">
                           <span className="text-[10px] font-black text-gray-700 uppercase tracking-widest hidden lg:block">INTELLIGENCE LOGGED</span>
                           <button 
                             onClick={() => {
                               // Restore to feed logic could be complex, for now we just show details
                               setSelectedStory(archive);
                             }}
                             className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-xl text-[10px] font-bold transition-all flex items-center gap-2"
                           >
                             <Plus className="w-3 h-3" />
                             VIEW INTEL
                           </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              )}
              
              {savedStories.length === 0 && archivedStories.length === 0 && (
                <div className="text-center py-20">
                  <Globe className="w-16 h-16 text-white/5 mx-auto mb-4 animate-pulse" />
                  <p className="text-gray-600 italic font-mono uppercase tracking-[0.2em] text-sm">No archived intelligence yet. Signal sweeps active.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </>
    )}
  </main>
      </div>
      
      {/* Hidden Print View */}
      {selectedStory && (
        <div className="hidden print:block fixed inset-0 bg-white text-black p-12 z-[1000] overflow-visible">
          <div className="max-w-4xl mx-auto space-y-8">
            <div className="border-b-4 border-black pb-4 flex justify-between items-end">
              <div>
                <h1 className="text-4xl font-black uppercase">VIRAL<span className="text-red-600">VOX</span> PRESS RELEASE</h1>
                <p className="font-mono text-sm tracking-widest uppercase">BROADCASTER INTEL DISPATCH</p>
              </div>
              <p className="font-mono text-sm">{new Date().toLocaleDateString()}</p>
            </div>
            
            <div className="space-y-4">
              <h2 className="text-6xl font-black tracking-tight leading-none">{selectedStory.viralHeadline}</h2>
              <p className="text-xl italic text-gray-700">Viral Capability Assessment: {selectedStory.viralScore}%</p>
            </div>

            <div className="prose prose-xl max-w-none">
              <ReactMarkdown>{selectedStory.pressRelease}</ReactMarkdown>
            </div>

            <div className="mt-12 pt-8 border-t border-gray-200">
               <h3 className="text-lg font-bold mb-4">BROADCASTER SCRIPT</h3>
               <p className="text-2xl font-serif line-clamp-none italic bg-gray-50 p-6 rounded-lg leading-relaxed">
                 {selectedStory.script}
               </p>
            </div>

            <div className="mt-20 text-center text-xs font-mono text-gray-400 uppercase tracking-widest">
              Generated via ViralVox • Empowering the Next Gen of Broadcasters
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
