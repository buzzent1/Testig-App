import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export interface ViralFeedItem {
  id: string;
  originalHeadline: string;
  viralHeadline: string;
  category: "rap" | "local" | "trending" | "broadcast";
  summary: string;
  script: string;
  pressRelease: string;
  viralScore: number;
  imageUrl?: string;
}

// --- Static Fallback Library (No AI Required) ---
const STATIC_TOPICS = [
  "New Underground Rap Documentary leaked early",
  "Major Festival Lineup Rumors in the city",
  "Secret Collaboration between Rap Giants",
  "Local Street Label expands into Digital Sphere",
  "Breakthrough Independent Artist hitting 1M streams",
  "The Rise of Regional Soundscapes in 2024",
  "Fashion Brand partners with Local Rap Scene",
  "New Venue for Urban Culture opening downtown",
  "The Economic Impact of Live Streaming for Artists",
  "Trending Social Media Challenge hitting the streets"
];

const STATIC_STORIES: Partial<ViralFeedItem>[] = [
  {
    originalHeadline: "Major Movement in Underground Rap Scene Signals Trending Shift",
    viralHeadline: "🚨 THEY DON'T WANT YOU TO SEE THIS: The Underground Just Changed Forever!",
    summary: "Reports coming in suggest a massive shift in local dynamics. High-level engagement detected across all underground channels.",
    script: "Yo, listen up! This is not a drill. We're seeing some insane activity in the culture right now. Everyone's talking about the shift in the streets. You need to drop a comment right now if you're seeing this too—did the algorithm just change or is this real? I need 100 'W's in the chat if you're with me on this one. We're tracking the movement live!",
    pressRelease: "# FOR IMMEDIATE RELEASE\n\n## NARRATIVE SHIFT IN THE STREETS\n\nLocal signals indicate a significant rise in organic engagement. Authorities in the industry are monitoring closely as the situation evolves in **real-time**.\n\n### Key Takeaways:\n- Organic volume spiking\n- Sentiment shift detected\n- Local landmarks active\n\nStay tuned as this story breaks across the network.",
    viralScore: 98,
    imageUrl: "https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?auto=format&fit=crop&q=80&w=1000"
  },
  {
    originalHeadline: "Local Artist Rejects Major Label Deal to Stay Independent",
    viralHeadline: "👑 INDEPENDENT POWER: Why the Biggest Artist Just Said NO to $10M!",
    summary: "A local powerhouse has reportedly walked away from a massive contract, citing creative freedom as the primary driver.",
    script: "Check this out—one of our own just stood up to the machine! We're talking a $10 million figure on the table and they said NO. Why? Because the streets own the narrative now, not the suits in the boardroom. Who else respects the hustle? Type 'FREE' in the chat if you're rocking with independent energy!",
    pressRelease: "## THE INDEPENDENT UPRISING\n\nThe landscape of the music industry is shifting towards self-custody of intellectual property. Local benchmarks have been reset by this recent development, proving that community support outweighs corporate backing.\n\n- **Impact:** 10/10\n- **Legacy:** Permanent\n- **Signal:** High",
    viralScore: 95,
    imageUrl: "https://images.unsplash.com/photo-1514525253361-bee8a187499b?auto=format&fit=crop&q=80&w=1000"
  },
  {
    originalHeadline: "New Viral Sound Dominating Local Radio and Clubs",
    viralHeadline: "🔥 NEW SOUND UNLOCKED: Everyone is obsessed with this Regional Vibe!",
    summary: "A unique blend of regional instruments and heavy bass is taking over every speaker in the city.",
    script: "Do y'all hear that? That's the sound of the future. It started in the corner stores and now it's in every club from here to the coast. This is the energy the algorithm craves! If you're blasting this in your car right now, let me know which neighborhood you're reppin'!",
    pressRelease: "### SONIC EVOLUTION TRACKED\n\nA new sub-genre is emerging from the local ecosystem, characterized by high-tempo rhythms and authentic regional lyricism. Streaming numbers are projected to triple over the weekend.",
    viralScore: 92,
    imageUrl: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&q=80&w=1000"
  }
];

export const generateViralNews = async (topic: string, context: string = "", region: string = ""): Promise<ViralFeedItem> => {
  const prompt = `
    SEARCH FOR AND ANALYZE: Recent breaking news about "${topic}" ${region ? `specifically focusing on stories from ${region}. PRIORITIZE LOCAL IMPACT, COMMUNITY RELEVANCE, AND REGIONAL CONSEQUENCES.` : ''}.
    STRICT CONSTRAINT: News MUST be less than 24 hours old. If no new events exist, pivot to the MOST RECENT developing angle of a story.
    READING LEVEL: Write at a 9th grade reading level. Use professional, clear, and informative language. Avoid overly complex jargon but provide detailed explanations.
    
    YOU ARE: A YouTube Growth Genius & High-Impact Viral Producer.
    CHANNEL CONTEXT: ${context}
    
    ${topic.toLowerCase().includes('rap') || topic.toLowerCase().includes('artist') ? `SPECIAL INSTRUCTION (RAP CATEGORY): 
    - The headline must be AGGRESSIVE, CONTROVERSIAL, and use HEAVY STREET SLANG.
    - Reference specific beefs, label drama, or "realness" factors. Use phrases like "EXPOSED", "CAUGHT ON CAMERA", "THE TRUTH ABOUT...", "STREETS ARE TALKING".
    - Use CAPS for 2-3 high-impact words.
    - Maintain YouTube compliance (no explicit threats or illegal content) but push the edge of intrigue.` : ''}

    ${region ? `LOCAL FOCUS AREA: ${region}.
    INSTRUCTIONS:
    - Use specific local landmarks, neighborhood names, and community-specific terminology from ${region}.
    - Focus on how this event directly affects people living in ${region} (e.g., traffic, economy, culture, safety).
    - If it's a political story, ignore the national noise and focus on the local shift in ${region}.
    - Treat this like a "Local Intel" exclusive. Deep-dive into local social media sentiment if possible.` : ''}

    TASK:
    1. Find actual recent facts (using your googleSearch tool).
    2. Convert it into a "Nuclear" YouTube Headline (Extreme CTR potential).
    3. Write a high-energy Teleprompter Script (60-90 seconds) with built-in "Algo Triggers".
    4. Write a Professional Press Release written at a 5th GRADE READING LEVEL using Markdown formatting (headings, bullet points, bold text).
    5. Evaluate "Viral Odds" from 1-100.
    6. Provide a high-quality representative image URL related to this story from your search. 
    
    Return the response as JSON.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            originalHeadline: { type: Type.STRING },
            viralHeadline: { type: Type.STRING },
            summary: { type: Type.STRING },
            script: { type: Type.STRING },
            pressRelease: { type: Type.STRING },
            viralScore: { type: Type.NUMBER },
            imageUrl: { type: Type.STRING },
          },
          required: ["originalHeadline", "viralHeadline", "summary", "script", "pressRelease", "viralScore", "imageUrl"]
        }
      }
    });

    const data = JSON.parse(response.text || '{}');
    const normalizedCategory = region ? 'local' : (topic.toLowerCase().includes('rap') ? 'rap' : 'trending');

    return {
      ...data,
      id: Math.random().toString(36).substr(2, 9),
      category: normalizedCategory
    };
  } catch (error: any) {
    if (error.message?.includes('429') || error.message?.includes('RESOURCE_EXHAUSTED')) {
      console.warn("AI Quota hit. Deploying static fallback story.");
    } else {
      console.error("AI Generation failed:", error);
    }
    
    // FALLBACK: Rotate through high-quality static stories
    const randomStatic = STATIC_STORIES[Math.floor(Math.random() * STATIC_STORIES.length)];
    return {
      id: `fallback-${Date.now()}`,
      originalHeadline: randomStatic.originalHeadline!,
      viralHeadline: randomStatic.viralHeadline!,
      category: region ? "local" : "trending",
      summary: randomStatic.summary!,
      script: randomStatic.script!,
      pressRelease: randomStatic.pressRelease!,
      viralScore: randomStatic.viralScore!,
      imageUrl: randomStatic.imageUrl!
    };
  }
};

export const getTrendingTopics = async (region: string = ""): Promise<string[]> => {
  const prompt = `List 12 HIGH-IMPACT, unique news topics GLOBALLY today. Focus on "Rap Artist controversies", "Local Urban News", "New Music Releases", "Viral Social Media Events", and "Breaking World Events" ${region ? `especially in ${region}` : ''}.
  CONSTRAINT: News MUST be less than 24 hours old. Return as a JSON array of strings. Ensure topics are distinct and not overlapping.`;
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      }
    });
    return JSON.parse(response.text || '[]');
  } catch (error: any) {
    if (error.message?.includes('429') || error.message?.includes('RESOURCE_EXHAUSTED')) {
       console.warn("AI Quota hit. Using static topics.");
    } else {
       console.error("Topics generation failed:", error);
    }
    return [
      ...STATIC_TOPICS,
      ...(region ? [`Breaking news in ${region}`, `Local event impact in ${region}`] : [])
    ].sort(() => 0.5 - Math.random()).slice(0, 8);
  }
};

export interface ChatAnalysis {
  tip: string;
  usersToEngage: string[];
  algoTrigger: string;
  talkingPoints: string[];
  sentimentScore: {
    positive: number;
    negative: number;
    neutral: number;
  };
  tacticalManeuver: string;
  mood: 'hype' | 'hostile' | 'bored' | 'chaotic';
}

export const analyzeChat = async (chatMessages: string[], currentStory: string): Promise<ChatAnalysis> => {
  const prompt = `
    You are the Lead Algorithm Specialist for @ronbeestingersavage (the "Beestinger").
    You specialize in identifying "Street Energy" and triggering viral cascades.
    The broadcaster is a High-Impact, Aggressive, and Controversial Rap News personality.
    
    Current News Story: "${currentStory}"
    Live Chat Transcript: 
    ${chatMessages.join('\n')}
    
    OBJECTIVE: Give the Beestinger the exact ammo needed to spark a riot of engagement.
    
    TASK:
    1. Provide a "Broadcast Tip": Aggressive advice on how to handle the chat's current vibe.
    2. Identify 2-3 usernames to "Roast" or "Salute" to force them to react.
    3. Provide an "Algorithm Trigger Command": Something that forces everyone to type a specific emoji or word (e.g., "Tell everyone to type 'SNAKE' if they don't trust the source").
    4. Provide 3 "Viral Talking Points": Punchy, controversial takes.
    5. Provide a "Sentiment Score" percentage breakdown.
    6. Identify the "Mood" (hype, hostile, bored, chaotic).
    7. Provide a "Tactical Maneuver": A specific physical action (e.g., "Look directly into the lens and don't blink for 10 seconds while saying 'I see you'").
    
    Return as JSON matching the ChatAnalysis interface.
  `;
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-pro-preview",
      contents: prompt,
      config: { 
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            tip: { type: Type.STRING },
            usersToEngage: { type: Type.ARRAY, items: { type: Type.STRING } },
            algoTrigger: { type: Type.STRING },
            talkingPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
            sentimentScore: {
              type: Type.OBJECT,
              properties: {
                positive: { type: Type.NUMBER },
                negative: { type: Type.NUMBER },
                neutral: { type: Type.NUMBER }
              }
            },
            tacticalManeuver: { type: Type.STRING },
            mood: { type: Type.STRING, enum: ['hype', 'hostile', 'bored', 'chaotic'] }
          }
        }
      }
    });
    const parsed = JSON.parse(response.text || '{}');
    
    // Ensure all fields exist with defaults to prevent crashes in App.tsx
    const defaults: ChatAnalysis = {
      tip: "THE CHAT IS ICE COLD. STOP EVERYTHING. ASK THE AUDIENCE 'WHO IS LYING RIGHT NOW?'",
      usersToEngage: chatMessages.slice(0, 2).map(m => m.split(':')[0].trim()).filter(Boolean),
      algoTrigger: `DROP A '🚨' IN CHAT IF YOU THINK THE STREETS ARE FED UP WITH THIS SITUATION!`,
      talkingPoints: ["Wait, did y'all just see that comment?", "I need 50 'W's in the chat", "The algorithm is spiking right now!"],
      sentimentScore: { positive: 33, negative: 33, neutral: 34 },
      tacticalManeuver: "Stop talking and just stare at the camera for 5 seconds to reset the tension.",
      mood: 'chaotic'
    };

    const final = { ...defaults, ...parsed };
    
    // Ensure nested objects are also merged
    if (parsed.sentimentScore) {
      final.sentimentScore = { ...defaults.sentimentScore, ...parsed.sentimentScore };
    }

    if (!final.algoTrigger || final.algoTrigger.toLowerCase().includes('like button')) {
       final.algoTrigger = defaults.algoTrigger;
    }
    return final;
  } catch (error: any) {
    if (error.message?.includes('429') || error.message?.includes('RESOURCE_EXHAUSTED')) {
      console.warn("AI Quota hit. Using tactical fallback analysis.");
    } else {
      console.error("Chat Analysis failed:", error);
    }
    
    return {
      tip: "THE CHAT IS ICE COLD. STOP EVERYTHING. ASK THE AUDIENCE 'WHO IS LYING RIGHT NOW?'",
      usersToEngage: chatMessages.slice(0, 2).map(m => m.split(':')[0].trim()).filter(Boolean),
      algoTrigger: `SPAM 'FACTS' IN THE CHAT TO TRIGGER THE SPIKE!`,
      talkingPoints: ["Wait, did y'all just see that comment?", "I need 50 'W's in the chat", "The algorithm is spiking right now!"],
      sentimentScore: { positive: 33, negative: 33, neutral: 34 },
      tacticalManeuver: "Stop talking and just stare at the camera for 5 seconds to reset the tension.",
      mood: 'chaotic'
    };
  }
};

export const generateViralReply = async (username: string, message: string, currentStory: string): Promise<string> => {
  const prompt = `
    A user named "${username}" just said: "${message}" in your YouTube Live Chat.
    You are reading a news story about: "${currentStory}".
    
    Generate a 1-sentence viral reply for the broadcaster to say OUT LOUD. 
    It should be AGGRESSIVE, HIGH ENERGY, and SPARK A DEBATE. 
    Address them by name and ask a controversial follow-up. 
    
    Example: "@User, you're 100% right about the bias here, but do you think they'll ever admit it or are they too scared?"
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });
    return response.text.trim().replace(/^"|"$/g, '');
  } catch (error: any) {
    if (error.message?.includes('429') || error.message?.includes('RESOURCE_EXHAUSTED')) {
       console.warn("AI Quota hit. Using fallback viral reply.");
    } else {
       console.error("Viral Reply failed:", error);
    }
    return `Yo @${username}, that is a UNHINGED take! Chat, is he spitting or is he trippin? Drop a 'L' or 'W' right now!`;
  }
};

export interface SocialSummary {
  twitter: string;
  instagram: string;
  shortPreview: string;
}

export const generateSocialSummary = async (story: ViralFeedItem): Promise<SocialSummary> => {
  const prompt = `
    Generate viral social media summaries for the following news story:
    Headline: "${story.viralHeadline}"
    Summary: "${story.summary}"
    Category: "${story.category}"

    TASKS:
    1. Twitter/X: A punchy, controversial tweet under 280 chars with 3 relevant hashtags. Must use "Beestinger" slang if it's the rap category.
    2. Instagram/TikTok Caption: An engaging caption with emojis, a strong "hook" first line, and a "Read More/Link in Bio" vibe.
    3. Short Preview: A 2-sentence "quick hit" for a mobile notification or preview card that highlights the most SHOCKING part.

    Return as JSON matching the SocialSummary interface.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            twitter: { type: Type.STRING },
            instagram: { type: Type.STRING },
            shortPreview: { type: Type.STRING }
          },
          required: ["twitter", "instagram", "shortPreview"]
        }
      }
    });
    return JSON.parse(response.text || '{}');
  } catch (error: any) {
    console.error("Social Summary generation failed:", error);
    return {
      twitter: `🚨 BREAKING: ${story.viralHeadline} #Culture #News #Viral`,
      instagram: `😱 DID YOU SEE THIS? \n\n${story.viralHeadline}\n\nThis is getting out of hand. Full details on stream. 🔗 Link in Bio!`,
      shortPreview: `Critical update on the ${story.category} scene. This just changed everything.`
    };
  }
};

export const generateBeeStingerEngagement = async (
  chatTranscript: string[], 
  currentStory: string, 
  mood: string
): Promise<string> => {
  const prompt = `
    YOU ARE: The "Bee Stinger" — an elite YouTube Engagement Bot for @ronbeestingersavage.
    GOAL: Trigger the YouTube algorithm by forcing the chat to explode with activity and high-value signals.
    YOUR VIBE: High energy, provocative, uses emojis, slightly chaotic, totally focused on the "Broadcaster's" viral success.
    
    Current News Story: "${currentStory}"
    Live Chat Transcript (Context): 
    ${chatTranscript.slice(-10).join('\n')}
    Current Chat Mood: ${mood}
    
    STRATEGIES:
    1. Ask a "1 in the chat" question.
    2. Respond to a recent comment with high energy.
    3. Drop a keyword-rich "Viral Leak" (e.g., "Wait, did anyone see the screenshot of...").
    4. Start a "Spam Loop" (e.g., "DROP 5 FIRE EMOJIS IF THE BEE STINGER REPRESENTS THE STREETS").
    5. CALL TO ACTION: Encourage the audience to support the movement with Super Chats / Gifts to trigger the "Gifting Algorithm". (e.g., "GIFT SPIKE INCOMING! WHO'S REPPING THE BEE STINGER WITH A SUPER CHAT?")
    
    TASK: Generate a 1-sentence engagement bomb. Keep it under 150 characters.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });
    return response.text.trim().replace(/^"|"$/g, '');
  } catch (error: any) {
    return "🚨 THE ALGO IS CHARGING! TYPE 'BEE' IF YOU'RE READY FOR THE TRUTH! 🚨";
  }
};

export const generatePressRelease = async (story: ViralFeedItem): Promise<string> => {
  const prompt = `
    TASK: Write a professional, high-impact Press Release for the "Hip Hop Movement".
    FOUNDER: Ron "Bee Stinger" Savage.
    STORY: "${story.viralHeadline}"
    SUMMARY: ${story.summary || story.originalHeadline || "Developing story in the Hip Hop culture."}
    
    FORMAT:
    [FOR IMMEDIATE RELEASE]
    TITLE: (Powerful, viral-ready headline)
    DATELINE: NEW YORK, NY
    LEAD: (Strong opening)
    BODY: (2 paragraphs analyzing the impact)
    QUOTE: (A profound quote from Ron "Bee Stinger" Savage about why this matters to the culture)
    BOILERPLATE: (About Hip Hop Movement)
    
    TONE: Authoritative, street-smart, industry-shaking.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });
    const text = response.text.trim();
    if (!text) throw new Error("Empty AI response");
    return text;
  } catch (error: any) {
    if (error.message?.includes('429') || error.message?.includes('RESOURCE_EXHAUSTED')) {
      return `[FOR IMMEDIATE RELEASE]
TITLE: ${story.viralHeadline}
DATELINE: NEW YORK, NY - THE STREETS

LEAD: The Hip Hop Movement, led by visionary founder Ron "Bee Stinger" Savage, officially announces a pivotal shift in the culture following recent developments regarding ${story.viralHeadline}.

BODY: This strategic movement marks a new era in global hip-hop influence. Ron Savage continues to bridge the gap between industry standards and street authenticity, ensuring the movement's legacy is preserved.

QUOTE: "This isn't just news; it's history in the making. We represent the heartbeat of the culture," says Ron "Bee Stinger" Savage.

BOILERPLATE: The Hip Hop Movement is the global authority on urban excellence and cultural preservation.`;
    }
    console.error("PR Gen Error:", error);
    return "Error generating press release signal. Check AI Configuration.";
  }
};

export const generateFounderStatement = async (story: ViralFeedItem): Promise<string> => {
  const prompt = `
    TASK: Write a direct, official statement from Ron "Bee Stinger" Savage.
    CONTEXT: ${story.viralHeadline}
    
    TONE: "Founder Talk". It should sound like a leader protecting the culture. Short, punchy, and viral. Use Ron's signature style.
    START WITH: "Official Statement from Ron 'Bee Stinger' Savage:"
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });
    const text = response.text.trim();
    if (!text) throw new Error("Empty AI response");
    return text;
  } catch (error: any) {
    if (error.message?.includes('429') || error.message?.includes('RESOURCE_EXHAUSTED')) {
      return `Official Statement from Ron 'Bee Stinger' Savage: Our movement is built on the truth. ${story.viralHeadline} is just the beginning. Stay locked in, stay loyal to the culture. We are the algorithm.`;
    }
    console.error("Statement Gen Error:", error);
    return "The streets are talking, but the signal is jammed.";
  }
};
