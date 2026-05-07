
import axios from 'axios';

export interface YouTubeChatMessage {
  id: string;
  authorName: string;
  messageText: string;
  publishedAt: string;
}

export const checkYouTubeApiStatus = async (): Promise<boolean> => {
  try {
    const response = await axios.get('/api/youtube/status');
    return response.data.hasApiKey;
  } catch {
    return false;
  }
};

export const getActiveLiveChatId = async (channelInput: string): Promise<{ chatId: string | null; channelId: string | null; videoId: string | null; error?: string } | null> => {
  try {
    // 1. Extract handle from input
    let input = channelInput.trim();
    let handle = input;
    let channelId: string | null = null;

    // 1. Direct Channel ID extraction (if provided)
    if (input.includes('youtube.com/channel/')) {
      channelId = input.split('youtube.com/channel/').pop()?.split('/')[0] || null;
      if (channelId) console.log('[YouTube Sync] Found direct Channel ID:', channelId);
    }

    if (!channelId) {
      if (input.includes('youtube.com/')) {
        handle = input.split('youtube.com/').pop() || input;
      }
      handle = handle.split('/').shift() || handle;
      handle = handle.replace('@', '');
      
      console.log('[YouTube Sync] Resolving via Proxy for handle:', handle);

      // 2. Try to get channel by handle (Both variations)
      
      // handles MUST start with @ in modern YouTube API for forHandle
      const variations = [`@${handle.replace(/^@/, '')}`, handle.replace(/^@/, '')];
      
      for (const v of variations) {
        if (channelId) break;
        try {
          console.log(`[YouTube Sync] Trying forHandle resolution for: ${v}`);
          const channelResponse = await axios.get(`/api/youtube/proxy/channels`, {
            params: { part: 'id,snippet', forHandle: v }
          });
          channelId = channelResponse.data.items?.[0]?.id;
          if (channelId) console.log(`[YouTube Sync] Found channel via handle: ${v} -> ${channelId}`);
        } catch (e: any) {
          console.warn(`[YouTube Sync] Handle lookup failed for ${v}:`, e.response?.data || e.message);
        }
      }

      // 3. Fallback: Search for the channel by name/handle if forHandle failed
      if (!channelId) {
        console.log('[YouTube Sync] Handle-direct lookup failed, trying search fallback...');
        try {
          // search for the handle
          const searchChannelResponse = await axios.get(`/api/youtube/proxy/search`, {
            params: {
              part: 'snippet',
              q: `${handle}`, 
              type: 'channel',
              maxResults: 5
            }
          });
          
          // Try to find a exact match in snippet.customUrl if possible
          const items = searchChannelResponse.data.items || [];
          if (items.length > 0) {
            channelId = items[0].id.channelId;
            console.log(`[YouTube Sync] Resolved channel via fuzzy search: ${channelId}`);
          }
        } catch (e: any) {
          if (e.response?.status === 403) return { chatId: null, channelId: null, videoId: null, error: 'API Key Restricted' };
          console.error('[YouTube Sync] Search fallback failed:', e.response?.data || e.message);
        }
      }
    }

    if (!channelId) return { chatId: null, channelId: null, videoId: null, error: 'Channel Not Found (Check @Handle)' };
    
    console.log('[YouTube Sync] Resolved Channel ID:', channelId);

    // 4. Find active live stream
    const searchResponse = await axios.get(`/api/youtube/proxy/search`, {
      params: {
        part: 'snippet',
        channelId: channelId,
        eventType: 'live',
        type: 'video'
      }
    });

    const videoId = searchResponse.data.items?.[0]?.id?.videoId;
    if (!videoId) return { chatId: null, channelId, videoId: null, error: 'No Live Stream' };

    // 5. Get Live Chat ID
    const videoResponse = await axios.get(`/api/youtube/proxy/videos`, {
      params: {
        part: 'liveStreamingDetails',
        id: videoId
      }
    });

    const chatId = videoResponse.data.items?.[0]?.liveStreamingDetails?.activeLiveChatId || null;
    return { chatId, channelId, videoId, error: chatId ? undefined : 'Live Chat Disabled' };
  } catch (error: any) {
    const errorData = error.response?.data;
    let errorMessage = 'Sync Error';
    
    if (errorData?.error?.message?.includes('API key not valid')) {
      errorMessage = 'Invalid API Key';
    } else if (errorData?.error?.reason === 'quotaExceeded') {
      errorMessage = 'API Quota Exceeded';
    } else if (error.response?.status === 403) {
      errorMessage = 'API Permission Denied';
    }

    console.error('YouTube Sync Error Detail:', errorData || error.message);
    return { chatId: null, channelId: null, videoId: null, error: errorMessage };
  }
};

export const getLiveChatMessages = async (liveChatId: string, nextPageToken?: string): Promise<{ messages: YouTubeChatMessage[], nextPageToken: string }> => {
  try {
    const response = await axios.get(`/api/youtube/proxy/liveChat/messages`, {
      params: {
        liveChatId,
        part: 'snippet,authorDetails',
        pageToken: nextPageToken
      }
    });

    const messages = (response.data.items || []).map((item: any) => ({
      id: item.id,
      authorName: item.authorDetails.displayName,
      messageText: item.snippet.displayMessage,
      publishedAt: item.snippet.publishedAt
    }));

    return {
      messages,
      nextPageToken: response.data.nextPageToken
    };
  } catch (error: any) {
    console.error('Error fetching YouTube messages:', error.response?.data || error.message);
    return { messages: [], nextPageToken: '' };
  }
};

export const sendLiveChatMessage = async (liveChatId: string, message: string): Promise<boolean> => {
  try {
    await axios.post(`/api/youtube/proxy/liveChat/messages`, {
      snippet: {
        liveChatId,
        type: 'textMessageEvent',
        textMessageDetails: {
          messageText: message
        }
      }
    }, {
      params: {
        part: 'snippet'
      }
    });
    return true;
  } catch (error: any) {
    console.error('Error sending YouTube message:', error.response?.data || error.message);
    return false;
  }
};
