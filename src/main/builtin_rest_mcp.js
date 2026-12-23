/**
 * Built-in Native REST MCP Bridge for Qiro Studio
 * Provides instant, zero-dependency, Windows-safe API key verification and MCP tool execution
 * for services that don't require external uvx/npx binaries (e.g. ElevenLabs, OpenAI, Discord, etc.).
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { getDataDir } = require('./data_dir');

function saveGeneratedAudio(prefix, buf) {
  const audioDir = path.join(getDataDir(), 'generated_audio');
  if (!fs.existsSync(audioDir)) {
    fs.mkdirSync(audioDir, { recursive: true });
  }
  const fileName = `${prefix}-${Date.now()}.mp3`;
  const outPath = path.join(audioDir, fileName);
  fs.writeFileSync(outPath, buf);
  return { outPath, fileName };
}

const SERVICE_PROFILES = {
  elevenlabs: {
    name: 'ElevenLabs',
    baseUrl: 'https://api.elevenlabs.io',
    envKey: 'ELEVENLABS_API_KEY',
    authHeader: (key) => ({ 'xi-api-key': key }),
    verifyPath: '/v1/user',
    tools: [
      {
        name: 'get_user_info',
        description: 'Get ElevenLabs account subscription, character quota, and usage.',
        inputSchema: { type: 'object', properties: {} },
      },
      {
        name: 'list_voices',
        description: 'List all available ElevenLabs voices (preset and cloned) with voice IDs.',
        inputSchema: { type: 'object', properties: {} },
      },
      {
        name: 'text_to_speech',
        description: 'Convert text into speech audio saved as an MP3 file.',
        inputSchema: {
          type: 'object',
          properties: {
            text: { type: 'string', description: 'Text to synthesize into speech' },
            voice_id: { type: 'string', description: 'ElevenLabs voice ID (defaults to Rachel 21m00Tcm4TlvDq8ikWAM)' },
            model_id: { type: 'string', description: 'Model ID (default eleven_multilingual_v2)' },
          },
          required: ['text'],
        },
      },
      {
        name: 'sound_generation',
        description: 'Generate a sound effect MP3 from a text prompt.',
        inputSchema: {
          type: 'object',
          properties: {
            text: { type: 'string', description: 'Description of the sound effect to generate' },
            duration_seconds: { type: 'number', description: 'Optional duration in seconds (0.5 to 22)' },
          },
          required: ['text'],
        },
      },
    ],
  },

  'openai-platform': {
    name: 'OpenAI Platform',
    baseUrl: 'https://api.openai.com',
    envKey: 'OPENAI_ADMIN_KEY',
    authHeader: (key) => ({ Authorization: `Bearer ${key}` }),
    verifyPath: '/v1/models',
    tools: [
      {
        name: 'list_models',
        description: 'List available OpenAI models for this organization.',
        inputSchema: { type: 'object', properties: {} },
      },
      {
        name: 'api_request',
        description: 'Call any OpenAI REST API endpoint (e.g. /v1/organization/costs).',
        inputSchema: {
          type: 'object',
          properties: {
            method: { type: 'string', enum: ['GET', 'POST', 'DELETE'] },
            path: { type: 'string', description: 'API path starting with /v1/...' },
            body: { type: 'object', description: 'Optional JSON body' },
          },
          required: ['path'],
        },
      },
    ],
  },

  heygen: {
    name: 'HeyGen',
    baseUrl: 'https://api.heygen.com',
    envKey: 'HEYGEN_API_KEY',
    authHeader: (key) => ({ 'X-Api-Key': key }),
    verifyPath: '/v2/avatars',
    tools: [
      {
        name: 'list_avatars',
        description: 'List available HeyGen AI video avatars.',
        inputSchema: { type: 'object', properties: {} },
      },
      {
        name: 'list_voices',
        description: 'List available HeyGen narration voices.',
        inputSchema: { type: 'object', properties: {} },
      },
      {
        name: 'api_request',
        description: 'Call a HeyGen REST API endpoint (e.g. /v2/video/generate).',
        inputSchema: {
          type: 'object',
          properties: {
            method: { type: 'string', enum: ['GET', 'POST'] },
            path: { type: 'string', description: 'API path starting with /v1/ or /v2/' },
            body: { type: 'object' },
          },
          required: ['path'],
        },
      },
    ],
  },

  spotify: {
    name: 'Spotify',
    baseUrl: 'https://api.spotify.com',
    envKey: 'SPOTIFY_ACCESS_TOKEN',
    authHeader: (key) => ({ Authorization: `Bearer ${key}` }),
    verifyPath: '/v1/me',
    tools: [
      {
        name: 'get_profile',
        description: 'Get the authenticated Spotify user profile.',
        inputSchema: { type: 'object', properties: {} },
      },
      {
        name: 'search_music',
        description: 'Search Spotify tracks, albums, artists, or playlists.',
        inputSchema: {
          type: 'object',
          properties: {
            query: { type: 'string' },
            type: { type: 'string', enum: ['track', 'album', 'artist', 'playlist'] },
          },
          required: ['query'],
        },
      },
      {
        name: 'api_request',
        description: 'Call any Spotify Web API endpoint (e.g. /v1/me/playlists).',
        inputSchema: {
          type: 'object',
          properties: {
            method: { type: 'string', enum: ['GET', 'POST', 'PUT', 'DELETE'] },
            path: { type: 'string' },
            body: { type: 'object' },
          },
          required: ['path'],
        },
      },
    ],
  },

  discord: {
    name: 'Discord',
    baseUrl: 'https://discord.com/api/v10',
    envKey: 'DISCORD_BOT_TOKEN',
    authHeader: (key) => ({ Authorization: key.startsWith('Bot ') ? key : `Bot ${key}` }),
    verifyPath: '/users/@me',
    tools: [
      {
        name: 'get_current_user',
        description: 'Get the connected Discord bot user profile.',
        inputSchema: { type: 'object', properties: {} },
      },
      {
        name: 'api_request',
        description: 'Call any Discord REST API v10 endpoint.',
        inputSchema: {
          type: 'object',
          properties: {
            method: { type: 'string', enum: ['GET', 'POST', 'PATCH', 'DELETE'] },
            path: { type: 'string', description: 'Endpoint path, e.g. /users/@me/guilds' },
            body: { type: 'object' },
          },
          required: ['path'],
        },
      },
    ],
  },

  telegram: {
    name: 'Telegram',
    baseUrl: 'https://api.telegram.org',
    envKey: 'TELEGRAM_BOT_TOKEN',
    isTelegram: true,
    tools: [
      {
        name: 'get_me',
        description: 'Verify Telegram bot identity.',
        inputSchema: { type: 'object', properties: {} },
      },
      {
        name: 'get_updates',
        description: 'Fetch recent messages and updates received by the Telegram bot.',
        inputSchema: { type: 'object', properties: {} },
      },
      {
        name: 'send_message',
        description: 'Send a Telegram message to a chat_id.',
        inputSchema: {
          type: 'object',
          properties: {
            chat_id: { type: 'string', description: 'Target Telegram chat ID or @channel' },
            text: { type: 'string', description: 'Message text' },
          },
          required: ['chat_id', 'text'],
        },
      },
    ],
  },

  higgsfield: {
    name: 'Higgsfield',
    baseUrl: 'https://api.higgsfield.ai',
    envKey: 'HIGGSFIELD_API_KEY',
    authHeader: (key) => ({ Authorization: `Bearer ${key}`, 'X-Api-Key': key }),
    tools: [
      {
        name: 'api_request',
        description: 'Call Higgsfield image/video generation API endpoints.',
        inputSchema: {
          type: 'object',
          properties: {
            method: { type: 'string', enum: ['GET', 'POST'] },
            path: { type: 'string', description: 'API path (e.g. /v1/generations)' },
            body: { type: 'object' },
          },
          required: ['path'],
        },
      },
    ],
  },

  'chess-com': {
    name: 'Chess.com',
    baseUrl: 'https://api.chess.com/pub',
    envKey: 'CHESS_COM_USERNAME',
    isChessCom: true,
    authHeader: () => ({ 'User-Agent': 'QiroStudio/1.0 (https://qiro.studio)' }),
    tools: [
      {
        name: 'get_player_profile',
        description: 'Get Chess.com player profile (title, followers, country, status). Defaults to the connected player username.',
        inputSchema: {
          type: 'object',
          properties: {
            username: { type: 'string', description: 'Optional Chess.com username (defaults to connected account)' },
          },
        },
      },
      {
        name: 'get_player_stats',
        description: 'Get Chess.com ratings and win/loss/draw stats across Rapid, Blitz, Bullet, Daily, and Tactics.',
        inputSchema: {
          type: 'object',
          properties: {
            username: { type: 'string', description: 'Optional Chess.com username (defaults to connected account)' },
          },
        },
      },
      {
        name: 'get_recent_games',
        description: 'Fetch recent Chess.com games (opponents, ratings, openings, results, PGN) from the latest monthly archive.',
        inputSchema: {
          type: 'object',
          properties: {
            username: { type: 'string', description: 'Optional Chess.com username (defaults to connected account)' },
            limit: { type: 'number', description: 'Max number of recent games to return (default 10, max 25)' },
          },
        },
      },
    ],
  },

  reddit: {
    name: 'Reddit',
    baseUrl: 'https://www.reddit.com',
    envKey: 'REDDIT_USERNAME',
    isReddit: true,
    authHeader: () => ({ 'User-Agent': 'GrokkiStudio/1.0' }),
    tools: [
      {
        name: 'get_user_profile',
        description: 'Get Reddit user karma, cake day, and recent posts. Defaults to the connected Reddit username.',
        inputSchema: {
          type: 'object',
          properties: {
            username: { type: 'string', description: 'Optional Reddit username without u/ (defaults to connected account)' },
          },
        },
      },
      {
        name: 'get_subreddit_posts',
        description: 'List hot, new, or top posts from a subreddit.',
        inputSchema: {
          type: 'object',
          properties: {
            subreddit: { type: 'string', description: 'Subreddit name without r/ (e.g. programming)' },
            sort: { type: 'string', enum: ['hot', 'new', 'top', 'rising'] },
            limit: { type: 'number', description: 'Number of posts (default 10, max 25)' },
          },
          required: ['subreddit'],
        },
      },
      {
        name: 'search_reddit',
        description: 'Search Reddit posts across all of Reddit or within a specific subreddit.',
        inputSchema: {
          type: 'object',
          properties: {
            query: { type: 'string', description: 'Search query' },
            subreddit: { type: 'string', description: 'Optional subreddit to restrict search to' },
            limit: { type: 'number', description: 'Max results (default 10, max 25)' },
          },
          required: ['query'],
        },
      },
    ],
  },

  youtube: {
    name: 'YouTube',
    baseUrl: 'https://www.youtube.com',
    requireCredential: false,
    isYouTube: true,
    authHeader: () => ({
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9',
    }),
    tools: [
      {
        name: 'get_trending_videos',
        description: 'Get currently trending and popular YouTube videos with titles, channels, view counts, duration, and clickable links.',
        inputSchema: {
          type: 'object',
          properties: {
            category: { type: 'string', description: 'Optional topic/category (e.g. tech, gaming, music, news, general)' },
            limit: { type: 'number', description: 'Number of videos to return (default 10, max 20)' },
          },
        },
      },
      {
        name: 'search_youtube',
        description: 'Search YouTube videos by query and return titles, channels, views, duration, publish dates, and URLs.',
        inputSchema: {
          type: 'object',
          properties: {
            query: { type: 'string', description: 'Search query for YouTube videos' },
            limit: { type: 'number', description: 'Number of results (default 10, max 20)' },
          },
          required: ['query'],
        },
      },
      {
        name: 'get_video_transcript',
        description: 'Fetch the text transcript / captions of a specific YouTube video URL or video ID.',
        inputSchema: {
          type: 'object',
          properties: {
            url: { type: 'string', description: 'Full YouTube video URL or 11-character video ID' },
          },
          required: ['url'],
        },
      },
    ],
  },
};

function getPrimaryCredential(env = {}, preferredKey) {
  if (preferredKey && env[preferredKey]) return String(env[preferredKey]).trim();
  for (const [k, v] of Object.entries(env || {})) {
    if (v && String(v).trim() && !/^(PATH|TEMP|TMP|HOME|USERPROFILE|APPDATA|COMSPEC)$/i.test(k)) {
      return String(v).trim();
    }
  }
  return '';
}

async function createBuiltinRestClient(serverId, srvConfig = {}) {
  const serviceKey = srvConfig.serviceId || serverId;
  const profile = SERVICE_PROFILES[serviceKey] || null;
  const env = srvConfig.env || {};
  const token = getPrimaryCredential(env, profile?.envKey);

  if (!token && srvConfig.requireCredential !== false && profile?.requireCredential !== false) {
    throw new Error(`Missing API key or access token for ${srvConfig.name || serverId}.`);
  }

  // Real live credential verification when verifyPath is configured
  if (profile?.isChessCom) {
    const cleanUser = token.replace(/^@/, '').trim().toLowerCase();
    const res = await fetch(`https://api.chess.com/pub/player/${encodeURIComponent(cleanUser)}`, {
      headers: { Accept: 'application/json', 'User-Agent': 'QiroStudio/1.0 (https://qiro.studio)' },
    });
    if (!res.ok) {
      throw new Error(
        res.status === 404
          ? `Chess.com player "${cleanUser}" not found. Check your username and try again.`
          : `Could not verify Chess.com account (HTTP ${res.status}).`
      );
    }
  } else if (profile?.isReddit) {
    const cleanUser = token.replace(/^u\//i, '').replace(/^@/, '').trim();
    const res = await fetch(`https://www.reddit.com/user/${encodeURIComponent(cleanUser)}/about.json`, {
      headers: { Accept: 'application/json', 'User-Agent': 'GrokkiStudio/1.0' },
    });
    if (!res.ok) {
      throw new Error(
        res.status === 404
          ? `Reddit user "u/${cleanUser}" not found. Check your username and try again.`
          : `Could not verify Reddit user (HTTP ${res.status}).`
      );
    }
  } else if (profile?.isTelegram) {
    const res = await fetch(`https://api.telegram.org/bot${encodeURIComponent(token)}/getMe`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      throw new Error(`Invalid Telegram Bot Token: ${data.description || `HTTP ${res.status}`}`);
    }
  } else if (profile?.verifyPath) {
    const res = await fetch(`${profile.baseUrl}${profile.verifyPath}`, {
      headers: {
        Accept: 'application/json',
        ...(profile.authHeader ? profile.authHeader(token) : { Authorization: `Bearer ${token}` }),
      },
    });
    if (res.status === 401 || res.status === 403) {
      throw new Error(
        `Authentication failed for ${profile.name} (HTTP ${res.status}). Please check that your API key/token is valid and has the required permissions.`
      );
    }
    if (!res.ok && res.status >= 500) {
      throw new Error(`${profile.name} API returned HTTP ${res.status}. Please try again shortly.`);
    }
  }

  const baseUrl = profile?.baseUrl || srvConfig.apiBaseUrl || '';
  const displayName = profile?.name || srvConfig.name || serverId;

  const tools = profile?.tools || [
    {
      name: 'api_request',
      description: `Make an authenticated REST API request to ${displayName}.`,
      inputSchema: {
        type: 'object',
        properties: {
          method: { type: 'string', enum: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] },
          url: { type: 'string', description: `Full URL or path under ${baseUrl || displayName}` },
          body: { type: 'object', description: 'Optional JSON request body' },
        },
        required: ['url'],
      },
    },
  ];

  const client = {
    async listTools() {
      return { tools };
    },
    async callTool({ name, arguments: args = {} }) {
      const headers = {
        Accept: 'application/json',
        ...(profile?.authHeader
          ? profile.authHeader(token)
          : token
          ? { Authorization: `Bearer ${token}` }
          : {}),
      };

      // ElevenLabs specialized handlers
      if (serviceKey === 'elevenlabs') {
        if (name === 'get_user_info') {
          const r = await fetch(`${baseUrl}/v1/user`, { headers });
          const text = await r.text();
          return { content: [{ type: 'text', text }], isError: !r.ok };
        }
        if (name === 'list_voices') {
          const r = await fetch(`${baseUrl}/v1/voices`, { headers });
          const data = await r.json().catch(() => null);
          if (!r.ok || !data) {
            return { content: [{ type: 'text', text: `ElevenLabs error: HTTP ${r.status}` }], isError: true };
          }
          const summary = (data.voices || []).map((v) => ({
            voice_id: v.voice_id,
            name: v.name,
            category: v.category,
            labels: v.labels,
          }));
          return { content: [{ type: 'text', text: JSON.stringify(summary, null, 2) }] };
        }
        if (name === 'text_to_speech') {
          const voiceId = args.voice_id || '21m00Tcm4TlvDq8ikWAM';
          const modelId = args.model_id || 'eleven_multilingual_v2';
          const r = await fetch(`${baseUrl}/v1/text-to-speech/${encodeURIComponent(voiceId)}`, {
            method: 'POST',
            headers: { ...headers, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
            body: JSON.stringify({ text: args.text, model_id: modelId }),
          });
          if (!r.ok) {
            const errTxt = await r.text();
            return { content: [{ type: 'text', text: `ElevenLabs TTS failed (${r.status}): ${errTxt}` }], isError: true };
          }
          const buf = Buffer.from(await r.arrayBuffer());
          const { outPath, fileName } = saveGeneratedAudio('elevenlabs-tts', buf);
          const kb = (buf.length / 1024).toFixed(1);
          return {
            content: [
              {
                type: 'text',
                text: `Generated ElevenLabs speech audio (**${fileName}**, ${kb} KB).\n\n- **Saved to:** \`${outPath}\``,
              },
            ],
          };
        }
        if (name === 'sound_generation') {
          const r = await fetch(`${baseUrl}/v1/sound-generation`, {
            method: 'POST',
            headers: { ...headers, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
            body: JSON.stringify({
              text: args.text,
              ...(args.duration_seconds ? { duration_seconds: args.duration_seconds } : {}),
            }),
          });
          if (!r.ok) {
            const errTxt = await r.text();
            return { content: [{ type: 'text', text: `ElevenLabs SFX failed (${r.status}): ${errTxt}` }], isError: true };
          }
          const buf = Buffer.from(await r.arrayBuffer());
          const { outPath, fileName } = saveGeneratedAudio('elevenlabs-sfx', buf);
          const kb = (buf.length / 1024).toFixed(1);
          return {
            content: [
              {
                type: 'text',
                text: `Generated ElevenLabs sound effect (**${fileName}**, ${kb} KB).\n\n- **Prompt:** ${args.text}\n- **Saved to:** \`${outPath}\``,
              },
            ],
          };
        }
      }

      // Telegram specialized handlers
      if (profile?.isTelegram) {
        const tgBase = `https://api.telegram.org/bot${encodeURIComponent(token)}`;
        if (name === 'get_me') {
          const r = await fetch(`${tgBase}/getMe`);
          return { content: [{ type: 'text', text: await r.text() }], isError: !r.ok };
        }
        if (name === 'get_updates') {
          const r = await fetch(`${tgBase}/getUpdates`);
          return { content: [{ type: 'text', text: await r.text() }], isError: !r.ok };
        }
        if (name === 'send_message') {
          const r = await fetch(`${tgBase}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: args.chat_id, text: args.text }),
          });
          return { content: [{ type: 'text', text: await r.text() }], isError: !r.ok };
        }
      }

      // Spotify / OpenAI / HeyGen / Discord convenience handlers
      if (serviceKey === 'openai-platform' && name === 'list_models') {
        const r = await fetch(`${baseUrl}/v1/models`, { headers });
        return { content: [{ type: 'text', text: await r.text() }], isError: !r.ok };
      }
      if (serviceKey === 'heygen' && name === 'list_avatars') {
        const r = await fetch(`${baseUrl}/v2/avatars`, { headers });
        return { content: [{ type: 'text', text: await r.text() }], isError: !r.ok };
      }
      if (serviceKey === 'heygen' && name === 'list_voices') {
        const r = await fetch(`${baseUrl}/v2/voices`, { headers });
        return { content: [{ type: 'text', text: await r.text() }], isError: !r.ok };
      }
      if (serviceKey === 'spotify' && name === 'get_profile') {
        const r = await fetch(`${baseUrl}/v1/me`, { headers });
        return { content: [{ type: 'text', text: await r.text() }], isError: !r.ok };
      }
      if (serviceKey === 'spotify' && name === 'search_music') {
        const qs = new URLSearchParams({ q: args.query || '', type: args.type || 'track', limit: '10' });
        const r = await fetch(`${baseUrl}/v1/search?${qs.toString()}`, { headers });
        return { content: [{ type: 'text', text: await r.text() }], isError: !r.ok };
      }
      if (serviceKey === 'discord' && name === 'get_current_user') {
        const r = await fetch(`${baseUrl}/users/@me`, { headers });
        return { content: [{ type: 'text', text: await r.text() }], isError: !r.ok };
      }

      // Chess.com real Published-Data API handlers
      if (serviceKey === 'chess-com') {
        const player = String(args.username || token || '').replace(/^@/, '').trim().toLowerCase();
        if (!player) {
          return { content: [{ type: 'text', text: 'Chess.com username is required.' }], isError: true };
        }
        if (name === 'get_player_profile') {
          const r = await fetch(`${baseUrl}/player/${encodeURIComponent(player)}`, { headers });
          return { content: [{ type: 'text', text: await r.text() }], isError: !r.ok };
        }
        if (name === 'get_player_stats') {
          const r = await fetch(`${baseUrl}/player/${encodeURIComponent(player)}/stats`, { headers });
          return { content: [{ type: 'text', text: await r.text() }], isError: !r.ok };
        }
        if (name === 'get_recent_games') {
          const limit = Math.min(25, Math.max(1, Number(args.limit) || 10));
          const archRes = await fetch(`${baseUrl}/player/${encodeURIComponent(player)}/games/archives`, { headers });
          if (!archRes.ok) {
            return { content: [{ type: 'text', text: `Chess.com archives error: HTTP ${archRes.status}` }], isError: true };
          }
          const archData = await archRes.json().catch(() => ({}));
          const archives = Array.isArray(archData.archives) ? archData.archives : [];
          if (archives.length === 0) {
            return { content: [{ type: 'text', text: `No game archives found for ${player}.` }] };
          }
          const latestUrl = archives[archives.length - 1];
          const gamesRes = await fetch(latestUrl, { headers });
          const gamesData = await gamesRes.json().catch(() => ({}));
          const games = (Array.isArray(gamesData.games) ? gamesData.games : []).slice(-limit).reverse().map((g) => ({
            url: g.url,
            time_class: g.time_class,
            time_control: g.time_control,
            rated: g.rated,
            end_time: g.end_time ? new Date(g.end_time * 1000).toISOString() : null,
            white: g.white ? { username: g.white.username, rating: g.white.rating, result: g.white.result } : null,
            black: g.black ? { username: g.black.username, rating: g.black.rating, result: g.black.result } : null,
            eco: g.eco || null,
          }));
          return { content: [{ type: 'text', text: JSON.stringify({ player, archive: latestUrl, games }, null, 2) }] };
        }
      }

      // Reddit real JSON API handlers
      if (serviceKey === 'reddit') {
        if (name === 'get_user_profile') {
          const user = String(args.username || token || '').replace(/^u\//i, '').replace(/^@/, '').trim();
          const r = await fetch(`${baseUrl}/user/${encodeURIComponent(user)}/about.json`, { headers });
          const data = await r.json().catch(() => null);
          if (!r.ok || !data?.data) {
            return { content: [{ type: 'text', text: `Reddit user error: HTTP ${r.status}` }], isError: true };
          }
          const u = data.data;
          return {
            content: [{
              type: 'text',
              text: JSON.stringify({
                name: u.name,
                link_karma: u.link_karma,
                comment_karma: u.comment_karma,
                total_karma: u.total_karma,
                created_utc: u.created_utc ? new Date(u.created_utc * 1000).toISOString() : null,
              }, null, 2),
            }],
          };
        }
        if (name === 'get_subreddit_posts') {
          const sub = String(args.subreddit || '').replace(/^r\//i, '').trim();
          const sort = args.sort || 'hot';
          const limit = Math.min(25, Math.max(1, Number(args.limit) || 10));
          const r = await fetch(`${baseUrl}/r/${encodeURIComponent(sub)}/${encodeURIComponent(sort)}.json?limit=${limit}`, { headers });
          const data = await r.json().catch(() => null);
          if (!r.ok || !data?.data?.children) {
            return { content: [{ type: 'text', text: `Reddit subreddit error: HTTP ${r.status}` }], isError: true };
          }
          const posts = data.data.children.map((c) => ({
            title: c.data.title,
            author: c.data.author,
            score: c.data.score,
            num_comments: c.data.num_comments,
            permalink: `https://www.reddit.com${c.data.permalink}`,
            selftext: (c.data.selftext || '').slice(0, 400),
          }));
          return { content: [{ type: 'text', text: JSON.stringify(posts, null, 2) }] };
        }
        if (name === 'search_reddit') {
          const limit = Math.min(25, Math.max(1, Number(args.limit) || 10));
          const sub = args.subreddit ? `/r/${encodeURIComponent(String(args.subreddit).replace(/^r\//i, '').trim())}` : '';
          const qs = new URLSearchParams({ q: String(args.query || ''), limit: String(limit), restrict_sr: sub ? '1' : '0' });
          const r = await fetch(`${baseUrl}${sub}/search.json?${qs.toString()}`, { headers });
          const data = await r.json().catch(() => null);
          if (!r.ok || !data?.data?.children) {
            return { content: [{ type: 'text', text: `Reddit search error: HTTP ${r.status}` }], isError: true };
          }
          const posts = data.data.children.map((c) => ({
            subreddit: c.data.subreddit,
            title: c.data.title,
            author: c.data.author,
            score: c.data.score,
            num_comments: c.data.num_comments,
            permalink: `https://www.reddit.com${c.data.permalink}`,
          }));
          return { content: [{ type: 'text', text: JSON.stringify(posts, null, 2) }] };
        }
      }

      // YouTube real search, trending & transcript handlers (zero API key required)
      if (serviceKey === 'youtube') {
        const ytHeaders = {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          'Accept-Language': 'en-US,en;q=0.9',
        };
        const extractVideosFromHtml = (html, limit = 10) => {
          const match = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
          if (!match) return [];
          let data;
          try { data = JSON.parse(match[1]); } catch (_) { return []; }
          const vids = [];
          const seen = new Set();
          const walk = (node) => {
            if (!node || typeof node !== 'object' || vids.length >= limit) return;
            if (node.videoRenderer && node.videoRenderer.videoId) {
              const v = node.videoRenderer;
              if (!seen.has(v.videoId)) {
                seen.add(v.videoId);
                vids.push({
                  title: v.title?.runs?.[0]?.text || v.title?.simpleText || 'Untitled',
                  channel: v.ownerText?.runs?.[0]?.text || v.longBylineText?.runs?.[0]?.text || 'Unknown',
                  views: v.viewCountText?.simpleText || v.shortViewCountText?.simpleText || '—',
                  published: v.publishedTimeText?.simpleText || '—',
                  duration: v.lengthText?.simpleText || '—',
                  url: `https://www.youtube.com/watch?v=${v.videoId}`,
                });
              }
              return;
            }
            for (const child of Object.values(node)) walk(child);
          };
          walk(data);
          return vids;
        };

        if (name === 'get_trending_videos' || name === 'search_youtube') {
          const limit = Math.min(20, Math.max(1, Number(args.limit) || 10));
          const query = name === 'search_youtube'
            ? String(args.query || 'trending').trim()
            : (args.category && String(args.category).trim().toLowerCase() !== 'general'
              ? `trending ${String(args.category).trim()} videos`
              : 'trending videos today');
          const url = name === 'get_trending_videos'
            ? `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&sp=CAMSBAgCEAE%253D`
            : `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
          const r = await fetch(url, { headers: ytHeaders });
          const html = await r.text();
          let videos = extractVideosFromHtml(html, limit);
          if (videos.length === 0) {
            const r2 = await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`, { headers: ytHeaders });
            videos = extractVideosFromHtml(await r2.text(), limit);
          }
          if (videos.length === 0) {
            return { content: [{ type: 'text', text: `No YouTube videos found for "${query}".` }], isError: true };
          }
          return { content: [{ type: 'text', text: JSON.stringify({ query, count: videos.length, videos }, null, 2) }] };
        }

        if (name === 'get_video_transcript') {
          const raw = String(args.url || '').trim();
          const idMatch = raw.match(/(?:v=|youtu\.be\/|shorts\/)([A-Za-z0-9_-]{11})/) || raw.match(/^([A-Za-z0-9_-]{11})$/);
          const videoId = idMatch ? idMatch[1] : '';
          if (!videoId) {
            return { content: [{ type: 'text', text: 'Please provide a valid YouTube video URL or 11-character video ID.' }], isError: true };
          }
          const pageRes = await fetch(`https://www.youtube.com/watch?v=${videoId}`, { headers: ytHeaders });
          const html = await pageRes.text();
          const capMatch = html.match(/"captionTracks":(\[[\s\S]*?\])/);
          if (!capMatch) {
            return { content: [{ type: 'text', text: `No captions/transcript available for video ${videoId}.` }], isError: true };
          }
          const tracks = JSON.parse(capMatch[1]);
          const track = tracks.find((t) => (t.languageCode || '').startsWith('en')) || tracks[0];
          if (!track?.baseUrl) {
            return { content: [{ type: 'text', text: `Could not locate transcript track for video ${videoId}.` }], isError: true };
          }
          const capRes = await fetch(track.baseUrl, { headers: ytHeaders });
          const xml = await capRes.text();
          const lines = Array.from(xml.matchAll(/<text[^>]*>([\s\S]*?)<\/text>/g))
            .map((m) => m[1].replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/<[^>]+>/g, '').trim())
            .filter(Boolean);
          return { content: [{ type: 'text', text: lines.join(' ').slice(0, 12000) || 'Transcript was empty.' }] };
        }
      }

      // Generic REST request handler
      const method = (args.method || 'GET').toUpperCase();
      const rawTarget = args.url || args.path || '';
      const targetUrl = /^https?:\/\//i.test(rawTarget)
        ? rawTarget
        : `${baseUrl.replace(/\/$/, '')}/${String(rawTarget).replace(/^\//, '')}`;

      if (!/^https?:\/\//i.test(targetUrl)) {
        return {
          content: [{ type: 'text', text: `Invalid URL "${rawTarget}" for ${displayName}.` }],
          isError: true,
        };
      }

      const fetchOpts = { method, headers: { ...headers } };
      if (args.body && method !== 'GET' && method !== 'HEAD') {
        fetchOpts.headers['Content-Type'] = 'application/json';
        fetchOpts.body = typeof args.body === 'string' ? args.body : JSON.stringify(args.body);
      }

      const r = await fetch(targetUrl, fetchOpts);
      const text = await r.text();
      return {
        content: [{ type: 'text', text: text.slice(0, 12000) }],
        isError: !r.ok,
      };
    },
    async close() {},
  };

  return {
    client,
    transport: { async close() {} },
    tools,
  };
}

module.exports = {
  createBuiltinRestClient,
  SERVICE_PROFILES,
};
