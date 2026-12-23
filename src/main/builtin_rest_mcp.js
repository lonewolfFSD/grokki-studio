/**
 * Built-in Native REST MCP Bridge for Grokki Studio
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

  if (!token && srvConfig.requireCredential !== false) {
    throw new Error(`Missing API key or access token for ${srvConfig.name || serverId}.`);
  }

  // Real live credential verification when verifyPath is configured
  if (profile?.isTelegram) {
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
