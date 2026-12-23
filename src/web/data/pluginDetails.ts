export interface PluginSkillItem {
  id?: string;
  name: string;
  description: string;
  accentColor?: string;
  usePluginLogo?: boolean;
}

export interface PluginDetailMeta {
  author: string;
  tagline: string;
  overview: string;
  highlights?: string[];
  footerNote?: string;
  examplePrompts: string[];
  sectionTitle?: 'Skills' | 'Apps' | 'Capabilities';
  skills: PluginSkillItem[];
  accentTextDark: string;
  accentTextLight: string;
  bannerStyleDark: string;
  bannerStyleLight: string;
}

export interface PluginDetailInput {
  id: string;
  name: string;
  fullName?: string;
  description: string;
  category: string;
  imageUrl?: string | null;
  authPortalUrl?: string | null;
  authType?: string;
  mcpUrl?: string | null;
  command?: string | null;
  args?: string[];
  transport?: string;
}

const BANNER_THEMES = {
  indigo: {
    dark: 'radial-gradient(ellipse 85% 95% at 22% 18%, rgba(56, 114, 255, 0.36) 0%, transparent 62%), radial-gradient(ellipse 75% 85% at 84% 78%, rgba(168, 85, 247, 0.34) 0%, transparent 60%), radial-gradient(ellipse 60% 60% at 62% 28%, rgba(251, 191, 36, 0.16) 0%, transparent 55%), linear-gradient(135deg, #0b1124 0%, #151833 50%, #1d1636 100%)',
    light: 'radial-gradient(ellipse 85% 95% at 20% 20%, rgba(99, 102, 241, 0.22) 0%, transparent 62%), radial-gradient(ellipse 75% 85% at 82% 80%, rgba(168, 85, 247, 0.2) 0%, transparent 60%), radial-gradient(ellipse 55% 55% at 64% 26%, rgba(251, 191, 36, 0.16) 0%, transparent 55%), linear-gradient(135deg, #eef2ff 0%, #f3f0ff 52%, #e8eefc 100%)',
    accentDark: '#7dd3fc',
    accentLight: '#2563eb',
  },
  emerald: {
    dark: 'radial-gradient(ellipse 80% 90% at 18% 22%, rgba(16, 185, 129, 0.34) 0%, transparent 60%), radial-gradient(ellipse 75% 85% at 84% 76%, rgba(14, 165, 233, 0.28) 0%, transparent 60%), linear-gradient(135deg, #071917 0%, #0d2224 52%, #0c1726 100%)',
    light: 'radial-gradient(ellipse 80% 90% at 18% 22%, rgba(16, 185, 129, 0.2) 0%, transparent 60%), radial-gradient(ellipse 75% 85% at 84% 76%, rgba(14, 165, 233, 0.18) 0%, transparent 60%), linear-gradient(135deg, #ecfdf5 0%, #f0fdfa 52%, #eff6ff 100%)',
    accentDark: '#6ee7b7',
    accentLight: '#047857',
  },
  amber: {
    dark: 'radial-gradient(ellipse 80% 90% at 22% 20%, rgba(245, 158, 11, 0.28) 0%, transparent 58%), radial-gradient(ellipse 80% 85% at 82% 76%, rgba(99, 102, 241, 0.32) 0%, transparent 60%), linear-gradient(135deg, #17120c 0%, #191829 52%, #1d1530 100%)',
    light: 'radial-gradient(ellipse 80% 90% at 22% 20%, rgba(245, 158, 11, 0.18) 0%, transparent 58%), radial-gradient(ellipse 80% 85% at 82% 76%, rgba(99, 102, 241, 0.16) 0%, transparent 60%), linear-gradient(135deg, #fffbeb 0%, #f5f3ff 55%, #eef2ff 100%)',
    accentDark: '#fbbf24',
    accentLight: '#b45309',
  },
  rose: {
    dark: 'radial-gradient(ellipse 80% 90% at 20% 24%, rgba(244, 63, 94, 0.3) 0%, transparent 60%), radial-gradient(ellipse 80% 85% at 82% 76%, rgba(139, 92, 246, 0.3) 0%, transparent 60%), linear-gradient(135deg, #1b0d17 0%, #1c1327 52%, #141229 100%)',
    light: 'radial-gradient(ellipse 80% 90% at 20% 24%, rgba(244, 63, 94, 0.16) 0%, transparent 60%), radial-gradient(ellipse 80% 85% at 82% 76%, rgba(139, 92, 246, 0.16) 0%, transparent 60%), linear-gradient(135deg, #fff1f2 0%, #faf5ff 52%, #eef2ff 100%)',
    accentDark: '#fda4af',
    accentLight: '#be123c',
  },
  slate: {
    dark: 'radial-gradient(ellipse 80% 90% at 20% 20%, rgba(148, 163, 184, 0.24) 0%, transparent 60%), radial-gradient(ellipse 75% 85% at 82% 78%, rgba(99, 102, 241, 0.28) 0%, transparent 60%), linear-gradient(135deg, #0d1017 0%, #141722 52%, #171625 100%)',
    light: 'radial-gradient(ellipse 80% 90% at 20% 20%, rgba(100, 116, 139, 0.16) 0%, transparent 60%), radial-gradient(ellipse 75% 85% at 82% 78%, rgba(99, 102, 241, 0.14) 0%, transparent 60%), linear-gradient(135deg, #f8fafc 0%, #f1f5f9 52%, #eef2ff 100%)',
    accentDark: '#cbd5e1',
    accentLight: '#334155',
  },
  lime: {
    dark: 'radial-gradient(ellipse 80% 90% at 18% 22%, rgba(59, 130, 246, 0.34) 0%, transparent 58%), radial-gradient(ellipse 75% 85% at 82% 76%, rgba(168, 85, 247, 0.32) 0%, transparent 58%), radial-gradient(ellipse 55% 55% at 50% 88%, rgba(163, 230, 53, 0.18) 0%, transparent 55%), linear-gradient(135deg, #0b132b 0%, #161834 50%, #1f1733 100%)',
    light: 'radial-gradient(ellipse 80% 90% at 18% 22%, rgba(59, 130, 246, 0.18) 0%, transparent 58%), radial-gradient(ellipse 75% 85% at 82% 76%, rgba(168, 85, 247, 0.16) 0%, transparent 58%), radial-gradient(ellipse 55% 55% at 50% 88%, rgba(132, 204, 22, 0.18) 0%, transparent 55%), linear-gradient(135deg, #eff6ff 0%, #f5f3ff 52%, #f7fee7 100%)',
    accentDark: '#f59e0b',
    accentLight: '#b45309',
  },
};

function makeMeta(
  themeKey: keyof typeof BANNER_THEMES,
  meta: Omit<PluginDetailMeta, 'accentTextDark' | 'accentTextLight' | 'bannerStyleDark' | 'bannerStyleLight'> & {
    accentTextDark?: string;
    accentTextLight?: string;
  }
): PluginDetailMeta {
  const theme = BANNER_THEMES[themeKey];
  return {
    ...meta,
    accentTextDark: meta.accentTextDark || theme.accentDark,
    accentTextLight: meta.accentTextLight || theme.accentLight,
    bannerStyleDark: theme.dark,
    bannerStyleLight: theme.light,
  };
}

const CURATED_PLUGIN_DETAILS: Record<string, PluginDetailMeta> = {
  'google-drive': makeMeta('indigo', {
    author: 'Google',
    tagline: 'Drive, Docs, Sheets or Slides',
    overview:
      'Use Google Drive as one unified Google file plugin for search, file organization, sharing, and Google Docs, Google Sheets, and Google Slides workflows directly inside Grokki Studio.',
    examplePrompts: [
      'Search my Drive for the latest Q4 board deck and write a 10-bullet executive recap with the 3 biggest risks and 3 next actions',
      'Rewrite this product one-pager using our brand guidelines doc: match the voice and format while keeping facts intact',
      'From [folder], pull key deliverables, timeline, and open questions, then draft a client-ready status update',
    ],
    sectionTitle: 'Skills',
    skills: [
      { id: 'google-docs', name: 'Google Docs', description: 'Read, edit, and create Google Docs files.' },
      { id: 'google-drive', name: 'Google Drive', description: 'One entrypoint for Drive, Docs, Sheets, and Slides.' },
      { id: 'google-drive-comments', name: 'Google Drive Comments', description: 'Write, reply to, and resolve Drive comments.', accentColor: '#8b5cf6' },
      { id: 'google-sheets', name: 'Google Sheets', description: 'Find sheets, inspect ranges, and plan batch updates.' },
      { id: 'google-slides', name: 'Google Slides', description: 'Create, adapt, inspect, and edit Slides decks.', accentColor: '#f59e0b' },
    ],
  }),

  gmail: makeMeta('rose', {
    author: 'Google',
    tagline: 'Read, search, draft, and triage Gmail',
    overview:
      'Connect your Gmail inbox to Grokki Studio to search threads, summarize unread messages, draft context-aware replies, and organize labels without leaving your workspace.',
    highlights: [
      'Search emails by sender, label, attachment, or natural-language topic.',
      'Summarize long email threads and extract action items, dates, and owners.',
      'Draft polished replies in your tone and save them straight to Drafts.',
      'Triage priority messages and flag follow-ups for your daily schedule.',
    ],
    footerNote: 'Connect your Google account to get started.',
    examplePrompts: [
      'Summarize my unread emails from the last 24 hours and group them by urgent, follow-up, and FYI',
      'Find the latest invoice from AWS in Gmail and extract the billing period and total amount',
      'Draft a concise, friendly reply to Sarah confirming Thursday at 3 PM and sharing the updated deck link',
    ],
    sectionTitle: 'Skills',
    skills: [
      { id: 'gmail', name: 'Inbox Search & Triage', description: 'Query threads, unread messages, and attachments instantly.' },
      { name: 'Thread Summarizer', description: 'Distill multi-person conversations into decisions and next steps.', accentColor: '#ef4444' },
      { name: 'Smart Drafts', description: 'Compose and save contextual replies directly in Gmail Drafts.', accentColor: '#f97316' },
      { name: 'Label & Filter Management', description: 'Organize, archive, and categorize incoming mail.', accentColor: '#eab308' },
    ],
  }),

  'google-calendar': makeMeta('indigo', {
    author: 'Google',
    tagline: 'Events, schedules, reminders & Tasks',
    overview:
      'Sync Google Calendar with Grokki Studio to inspect availability, plan focus blocks, prepare meeting briefs, and create or reschedule events effortlessly.',
    examplePrompts: [
      'What does my schedule look like tomorrow? Highlight any back-to-back conflicts and suggest a 90-minute focus block',
      'Schedule a 30-minute design review with the team next Tuesday afternoon and include an agenda',
      'Prep a quick brief for my next 3 meetings using recent notes and attendee context',
    ],
    sectionTitle: 'Skills',
    skills: [
      { id: 'google-calendar', name: 'Schedule & Availability', description: 'Check daily agendas, free slots, and timezone overlaps.' },
      { name: 'Event Creation & Updates', description: 'Create, reschedule, or cancel meetings with attendees.', accentColor: '#3b82f6' },
      { name: 'Meeting Prep Briefs', description: 'Summarize upcoming meetings with context and talking points.', accentColor: '#6366f1' },
    ],
  }),

  'google-workspace': makeMeta('indigo', {
    author: 'Google',
    tagline: 'Gmail, Drive, Calendar, Docs & Sheets',
    overview:
      'Use Google Workspace as a unified productivity suite in Grokki Studio—connecting Gmail, Google Drive, Google Calendar, Docs, and Sheets under one secure Google OAuth session.',
    examplePrompts: [
      'Check my calendar for tomorrow, find the related Drive docs, and summarize what I need to prepare',
      'Search Gmail for recent client feedback and compile the key points into a structured brief',
      'Find my Q3 budget spreadsheet in Drive and highlight the top 5 variance items',
    ],
    sectionTitle: 'Skills',
    skills: [
      { id: 'gmail', name: 'Gmail', description: 'Search, summarize, and draft emails directly from chat.' },
      { id: 'google-drive', name: 'Google Drive', description: 'Find, inspect, and organize files across Drive.' },
      { id: 'google-calendar', name: 'Google Calendar', description: 'Inspect schedules, free slots, and manage events.' },
      { id: 'google-docs', name: 'Google Docs', description: 'Read, draft, and revise documents seamlessly.' },
      { id: 'google-sheets', name: 'Google Sheets', description: 'Inspect ranges, analyze tables, and summarize metrics.' },
    ],
  }),

  higgsfield: makeMeta('lime', {
    author: 'Higgsfield AI, Inc.',
    tagline: 'Every image and video model',
    overview:
      'Create images, videos, and product ads with Higgsfield in Grokki Studio. Start with an idea, a product photo, or reference media, then use image and video models, ready-made presets, and creative commands to bring it to life.',
    highlights: [
      'Generate images and videos from text or references. Explore different styles, create variations, and animate still images.',
      'Turn product photos into promotional visuals and short video ads. Try different looks and hooks with Marketing Studio.',
      'Browse Viral effects and Marketing Studio presets with /effects, /product, /motion, or /marketing-studio.',
      'Use motion transfer from a reference video or replace a subject or object in an existing clip using reference images.',
      'Create an AI Influencer character, refine its appearance, and use it as a reference for generated content.',
      'Generate voiceovers from your text and choose a narration voice.',
    ],
    footerNote: 'Connect your Higgsfield account to get started.',
    examplePrompts: [
      'Create 4 image ads for my product in different styles',
      'Generate 3 short video ads for my brand with different hooks',
      'Turn my product photo into a set of promotional images and videos',
    ],
    sectionTitle: 'Apps',
    skills: [
      {
        id: 'higgsfield',
        name: 'Higgsfield',
        description: 'Create images, videos, branded content, and ad creatives with Higgsfield in Grokki Studio.',
        usePluginLogo: true,
      },
    ],
  }),

  whatsapp: makeMeta('emerald', {
    author: 'Meta / Grokki Native',
    tagline: 'Send messages, read chats & manage contacts',
    overview:
      'Link your WhatsApp account via QR code to read recent conversations, summarize group threads, and send direct messages right from Grokki Studio.',
    highlights: [
      'Catch up on busy group chats with concise bullet summaries and action items.',
      'Search past messages and contacts without switching windows.',
      'Draft and send quick replies with your confirmation.',
    ],
    footerNote: 'Pair your phone via WhatsApp Linked Devices QR to get started.',
    examplePrompts: [
      'Summarize the unread messages from my Family and Work WhatsApp groups today',
      'Find the address Ravi sent me on WhatsApp last week',
      'Send a message to Alex letting them know I will be 10 minutes late',
    ],
    sectionTitle: 'Skills',
    skills: [
      { id: 'whatsapp', name: 'Chat Reader & Search', description: 'Read recent threads and locate specific messages or media.' },
      { name: 'Direct Messaging', description: 'Compose and dispatch WhatsApp messages to contacts or groups.', accentColor: '#22c55e' },
      { name: 'Group Catch-Up', description: 'Condense long group conversations into key decisions.', accentColor: '#10b981' },
    ],
  }),

  obsidian: makeMeta('indigo', {
    author: 'Obsidian / Grokki Native',
    tagline: 'Read, write & search your local Markdown vault',
    overview:
      'Connect any local Obsidian vault so Grokki Studio can search notes, follow bi-directional [[wikilinks]], synthesize research across folders, and create clean Markdown notes locally.',
    highlights: [
      'Full local privacy—reads and writes directly to your Markdown vault folder.',
      'Understands YAML frontmatter, tags, daily notes, and bi-directional links.',
      'Synthesize multi-note summaries, MOCs (Maps of Content), and structured templates.',
    ],
    footerNote: 'Select your local Obsidian vault folder to get started.',
    examplePrompts: [
      'Search my Obsidian vault for notes tagged #architecture and summarize our open design decisions',
      'Create a new Daily Note for today with my top 3 priorities and links to active projects',
      'Find orphan notes in my Projects folder and suggest [[wikilinks]] to connect them',
    ],
    sectionTitle: 'Skills',
    skills: [
      { id: 'obsidian', name: 'Vault Search & Indexing', description: 'Search Markdown files, tags, and frontmatter across your vault.' },
      { name: 'Note Authoring', description: 'Create and update formatted Markdown notes with wikilinks.', accentColor: '#8b5cf6' },
      { name: 'Knowledge Synthesis', description: 'Connect ideas across folders and generate clean summaries.', accentColor: '#6366f1' },
    ],
  }),

  'notion-mcp': makeMeta('slate', {
    author: 'Notion Labs',
    tagline: 'Search, read and write workspaces and databases',
    overview:
      'Connect your Notion workspace via official OAuth 2.1 MCP to search docs, query databases, create structured pages, and keep project trackers updated directly from Grokki Studio.',
    highlights: [
      'Search across pages, wikis, and teamspaces in seconds.',
      'Query Notion databases by status, owner, priority, or due date.',
      'Create new specs, meeting notes, and task items with clean blocks.',
    ],
    footerNote: 'Connect your Notion workspace to get started.',
    examplePrompts: [
      'Query our Roadmap database for all P0 tasks due this sprint and flag anything still unassigned',
      'Create a new Product Spec page in Notion from our meeting transcript with goals, scope, and milestones',
      'Search our Engineering Wiki for the deployment checklist and summarize the rollback steps',
    ],
    sectionTitle: 'Skills',
    skills: [
      { id: 'notion-mcp', name: 'Workspace Search', description: 'Find pages, wikis, and team docs across Notion.' },
      { name: 'Database Queries', description: 'Filter, sort, and update structured Notion databases.', accentColor: '#64748b' },
      { name: 'Page Authoring', description: 'Draft rich Notion pages with headings, checklists, and tables.', accentColor: '#475569' },
    ],
  }),

  github: makeMeta('slate', {
    author: 'GitHub',
    tagline: 'Triage PRs, issues, CI, and publish flows',
    overview:
      'Integrate GitHub with Grokki Studio to inspect repositories, review pull requests, triage issues, check workflow runs, and draft release notes from recent commits.',
    highlights: [
      'Review PR diffs, spot edge cases, and draft constructive review comments.',
      'Search issues, codebases, and commit history across your repositories.',
      'Generate crisp changelogs and release notes directly from merged PRs.',
    ],
    footerNote: 'Connect your GitHub Personal Access Token to get started.',
    examplePrompts: [
      'List all open pull requests in my repo that have failing checks or need review',
      'Summarize the commits merged since the last tag and draft release notes for the next version',
      'Triage the 10 newest issues, group them by bug vs feature, and suggest priority labels',
    ],
    sectionTitle: 'Skills',
    skills: [
      { id: 'github', name: 'Pull Request Reviews', description: 'Inspect diffs, review changes, and check CI status.' },
      { name: 'Issue Triage', description: 'Search, label, summarize, and create GitHub issues.', accentColor: '#6366f1' },
      { name: 'Repository & Releases', description: 'Browse files, commits, branches, and draft releases.', accentColor: '#10b981' },
    ],
  }),

  'desktop-automation': makeMeta('indigo', {
    author: 'Grokki Studio',
    tagline: 'Use your computer from chat',
    overview:
      'Built-in native desktop automation lets Grokki Studio inspect your screen, click UI elements, type text, switch windows, and automate repetitive desktop workflows safely.',
    highlights: [
      'Native OS window control, keyboard input, and precision UI clicking.',
      'Vision fallback for custom desktop apps without accessibility trees.',
      'Runs locally on your machine with zero cloud relay required.',
    ],
    examplePrompts: [
      'Take a look at my current screen and walk me through fixing the dialog that is open',
      'Open Notepad, paste my meeting summary, and save it to Desktop as notes.txt',
      'Organize my open desktop windows side by side for coding and previewing',
    ],
    sectionTitle: 'Skills',
    skills: [
      { id: 'desktop-automation', name: 'UI Click & Type', description: 'Interact with native buttons, inputs, and menus.' },
      { name: 'Window Management', description: 'Focus, resize, launch, and switch between desktop apps.', accentColor: '#3b82f6' },
      { name: 'Screen Vision', description: 'Inspect active windows and verify visual state.', accentColor: '#8b5cf6' },
    ],
  }),

  supabase: makeMeta('emerald', {
    author: 'Supabase',
    tagline: 'Manage and query Postgres databases',
    overview:
      'Connect Supabase to Grokki Studio to inspect schemas, run read-only or migration SQL queries, debug RLS policies, and manage Edge Functions and project logs.',
    examplePrompts: [
      'Inspect my Supabase schema and explain how users, teams, and subscriptions relate',
      'Check our Row Level Security policies on the orders table for any security gaps',
      'Write and validate a migration to add an index on created_at for the events table',
    ],
    sectionTitle: 'Skills',
    skills: [
      { id: 'supabase', name: 'SQL & Schema Explorer', description: 'Inspect tables, indexes, and run Postgres queries.' },
      { name: 'Auth & RLS Audit', description: 'Review Row Level Security policies and user auth config.', accentColor: '#10b981' },
      { name: 'Edge Functions & Logs', description: 'Inspect deployments, API logs, and project metrics.', accentColor: '#06b6d4' },
    ],
  }),

  figma: makeMeta('rose', {
    author: 'Figma',
    tagline: 'Inspect designs, tokens, and components',
    overview:
      'Bridge Figma and Grokki Studio to inspect design frames, extract design tokens, review component specs, and turn mockups into clean production UI code.',
    examplePrompts: [
      'Inspect this Figma frame and extract the exact typography, spacing, and color tokens',
      'Compare our Figma checkout screen against the current React component and list visual differences',
      'Generate a Tailwind component matching the card layout in this Figma link',
    ],
    sectionTitle: 'Skills',
    skills: [
      { id: 'figma', name: 'Frame & Node Inspection', description: 'Read layout hierarchy, spacing, and visual properties.' },
      { name: 'Design Tokens', description: 'Extract colors, typography scales, and radii automatically.', accentColor: '#f43f5e' },
      { name: 'Design-to-Code', description: 'Translate Figma frames into clean React and CSS.', accentColor: '#a855f7' },
    ],
  }),

  canva: makeMeta('indigo', {
    author: 'Canva',
    tagline: 'Create, edit, and resize designs',
    overview:
      'Connect Canva to find existing templates, generate branded social graphics and pitch decks, resize assets across formats, and export ready-to-publish visuals.',
    examplePrompts: [
      'Find our Q4 launch deck in Canva and create a 5-slide executive summary version',
      'Generate 3 LinkedIn carousel templates for our new product announcement',
      'Resize our hero banner design for Instagram Stories, YouTube thumbnail, and X header',
    ],
    sectionTitle: 'Skills',
    skills: [
      { id: 'canva', name: 'Design Search & Browse', description: 'Locate brand kits, folders, and saved designs.' },
      { name: 'Template Creation', description: 'Generate presentations, posters, and social graphics.', accentColor: '#06b6d4' },
      { name: 'Brand Resize & Export', description: 'Adapt layouts across channels and export assets.', accentColor: '#8b5cf6' },
    ],
  }),

  slack: makeMeta('rose', {
    author: 'Slack',
    tagline: 'Search channels, threads, and post updates',
    overview:
      'Bring Slack into Grokki Studio to search team conversations, summarize noisy channels, catch up on mentions, and draft crisp standup or incident updates.',
    examplePrompts: [
      'Summarize everything important discussed in #engineering and #product over the last 24 hours',
      'Find the thread where we decided the API rate limits and pull out the final numbers',
      'Draft a concise Friday progress update for #general based on this week’s milestones',
    ],
    sectionTitle: 'Skills',
    skills: [
      { id: 'slack', name: 'Channel & Thread Search', description: 'Find past decisions, links, and discussions fast.' },
      { name: 'Daily Catch-Up', description: 'Digest unread channels and mentions into action items.', accentColor: '#ec4899' },
      { name: 'Status Updates', description: 'Draft and post clear team updates to channels.', accentColor: '#eab308' },
    ],
  }),

  linear: makeMeta('indigo', {
    author: 'Linear',
    tagline: 'Issues, cycles, roadmaps, and triage',
    overview:
      'Connect Linear to create well-scoped issues, triage incoming bug reports, inspect active cycle progress, and keep engineering roadmaps aligned from Grokki Studio.',
    examplePrompts: [
      'Show all high-priority bugs in the current cycle that are still in progress or blocked',
      'Turn this bug report into a structured Linear issue with repro steps, labels, and priority',
      'Summarize what the team shipped this cycle and highlight any carryover items',
    ],
    sectionTitle: 'Skills',
    skills: [
      { id: 'linear', name: 'Issue Management', description: 'Create, update, assign, and search Linear issues.' },
      { name: 'Cycle & Sprint Tracking', description: 'Monitor velocity, blockers, and milestone progress.', accentColor: '#6366f1' },
      { name: 'Triage Assistant', description: 'Categorize, deduplicate, and prioritize incoming reports.', accentColor: '#8b5cf6' },
    ],
  }),

  stripe: makeMeta('indigo', {
    author: 'Stripe',
    tagline: 'Payments, subscriptions, invoices & revenue',
    overview:
      'Connect Stripe to inspect customer subscriptions, investigate failed payments, look up invoices, and summarize MRR or refund trends directly inside Grokki Studio.',
    examplePrompts: [
      'List all failed subscription payments in the last 7 days and summarize the top decline reasons',
      'Look up customer acme@example.com and show their active plan, invoices, and payment history',
      'Create a payment link for our Annual Pro plan and summarize the configured price details',
    ],
    sectionTitle: 'Skills',
    skills: [
      { id: 'stripe', name: 'Customer & Billing Lookup', description: 'Inspect customers, subscriptions, and invoices.' },
      { name: 'Payment Diagnostics', description: 'Investigate failed charges, disputes, and refunds.', accentColor: '#635bff' },
      { name: 'Products & Payment Links', description: 'Manage catalog prices and generate checkout links.', accentColor: '#0ea5e9' },
    ],
  }),

  spotify: makeMeta('emerald', {
    author: 'Spotify',
    tagline: 'Playlists, playback control & music discovery',
    overview:
      'Control Spotify playback, curate mood-based playlists, discover tracks similar to your favorites, and manage your listening queue right from Grokki Studio.',
    examplePrompts: [
      'Create a 25-track deep focus instrumental playlist inspired by my recently played songs',
      'What track is playing right now? Add 5 similar songs to my queue',
      'Find my Workout playlist and remove any tracks slower than 115 BPM',
    ],
    sectionTitle: 'Skills',
    skills: [
      { id: 'spotify', name: 'Playback Control', description: 'Play, pause, skip, and manage your active queue.' },
      { name: 'Playlist Curation', description: 'Create and organize custom playlists by mood or genre.', accentColor: '#1db954' },
      { name: 'Music Discovery', description: 'Find recommendations based on your listening history.', accentColor: '#10b981' },
    ],
  }),

  vercel: makeMeta('slate', {
    author: 'Vercel',
    tagline: 'Deployments, logs, domains & preview URLs',
    overview:
      'Inspect Vercel deployments, tail build and runtime logs, check preview URLs, and troubleshoot production issues without leaving Grokki Studio.',
    examplePrompts: [
      'Check the latest production deployment and explain why the build failed',
      'List all active preview deployments for my main web app with their branch and status',
      'Inspect runtime error logs from the last hour and group them by API route',
    ],
    sectionTitle: 'Skills',
    skills: [
      { id: 'vercel', name: 'Deployment Monitor', description: 'Check build status, preview URLs, and rollbacks.' },
      { name: 'Runtime & Build Logs', description: 'Inspect function errors and diagnose build failures.', accentColor: '#64748b' },
      { name: 'Projects & Domains', description: 'View environment settings, domains, and routes.', accentColor: '#3b82f6' },
    ],
  }),

  elevenlabs: makeMeta('amber', {
    author: 'ElevenLabs',
    tagline: 'Voice agents, text-to-speech & audio cloning',
    overview:
      'Generate studio-quality voiceovers, sound effects, and multilingual audio with ElevenLabs directly from Grokki Studio.',
    examplePrompts: [
      'Generate a warm 30-second product launch voiceover from this script in a natural conversational tone',
      'List my available ElevenLabs voices and recommend the best fit for an educational narration',
      'Create a subtle sci-fi UI chime sound effect for our app onboarding',
    ],
    sectionTitle: 'Skills',
    skills: [
      { id: 'elevenlabs', name: 'Text-to-Speech', description: 'Synthesize lifelike narration across 30+ languages.' },
      { name: 'Voice Library', description: 'Browse, preview, and manage custom voice clones.', accentColor: '#f59e0b' },
      { name: 'Sound Effects', description: 'Generate custom SFX and audio beds from text prompts.', accentColor: '#8b5cf6' },
    ],
  }),

  atlassian: makeMeta('indigo', {
    author: 'Atlassian',
    tagline: 'Jira issues, sprints & Confluence pages',
    overview:
      'Connect Jira and Confluence to search technical docs, update sprint tickets, triage backlogs, and draft project updates in one unified workflow.',
    examplePrompts: [
      'Summarize all Jira tickets in the current sprint that are blocked or awaiting QA',
      'Search Confluence for our onboarding architecture doc and pull out the setup steps',
      'Create a Jira epic with 5 scoped child stories from this product brief',
    ],
    sectionTitle: 'Skills',
    skills: [
      { id: 'atlassian', name: 'Jira Issues & Sprints', description: 'Query boards, create tickets, and track sprint status.' },
      { name: 'Confluence Docs', description: 'Search, summarize, and draft team wiki pages.', accentColor: '#2563eb' },
      { name: 'Backlog Triage', description: 'Link related issues and standardize acceptance criteria.', accentColor: '#0ea5e9' },
    ],
  }),

  cloudflare: makeMeta('amber', {
    author: 'Cloudflare',
    tagline: 'Workers, KV, D1, R2 & edge docs',
    overview:
      'Manage Cloudflare Workers, KV namespaces, D1 databases, and query up-to-date Cloudflare developer documentation directly from Grokki Studio.',
    examplePrompts: [
      'Inspect my Cloudflare Workers deployments and check recent error metrics',
      'Query Cloudflare docs for the latest Workers AI streaming pattern and show a working example',
      'List my D1 databases and summarize the schema for the analytics store',
    ],
    sectionTitle: 'Skills',
    skills: [
      { id: 'cloudflare', name: 'Workers & Edge', description: 'Inspect Workers, routes, and edge deployments.' },
      { name: 'Storage (KV / D1 / R2)', description: 'Explore edge databases, buckets, and key-value stores.', accentColor: '#f97316' },
      { name: 'Live Documentation', description: 'Search official Cloudflare API and platform docs.', accentColor: '#eab308' },
    ],
  }),

  discord: makeMeta('indigo', {
    author: 'Discord',
    tagline: 'Servers, channels, threads & community triage',
    overview:
      'Connect Discord to monitor community feedback, summarize active channels, search past discussions, and draft announcements for your server.',
    examplePrompts: [
      'Summarize the top feature requests and bug reports from #feedback over the past 3 days',
      'Draft a clean release announcement for #announcements with bullet highlights',
      'Find recent threads mentioning installation issues and list the common root causes',
    ],
    sectionTitle: 'Skills',
    skills: [
      { id: 'discord', name: 'Channel Digest', description: 'Summarize active community channels and threads.' },
      { name: 'Message Search', description: 'Locate discussions, bug reports, and links quickly.', accentColor: '#5865f2' },
      { name: 'Announcements', description: 'Draft and post structured server updates.', accentColor: '#8b5cf6' },
    ],
  }),

  shopify: makeMeta('emerald', {
    author: 'Shopify',
    tagline: 'Products, orders, inventory & store analytics',
    overview:
      'Connect your Shopify store to analyze sales trends, inspect orders, update product copy, and check low-stock inventory directly from Grokki Studio.',
    examplePrompts: [
      'Show our top 10 best-selling products over the last 30 days and flag any running low on stock',
      'Rewrite the product descriptions for our summer collection to be clearer and SEO-friendly',
      'Look up order #4821 and summarize its fulfillment and shipping status',
    ],
    sectionTitle: 'Skills',
    skills: [
      { id: 'shopify', name: 'Catalog & Products', description: 'Browse, audit, and improve product listings.' },
      { name: 'Orders & Fulfillment', description: 'Track customer orders, refunds, and shipping status.', accentColor: '#10b981' },
      { name: 'Store Insights', description: 'Summarize revenue trends and inventory alerts.', accentColor: '#059669' },
    ],
  }),

  hubspot: makeMeta('amber', {
    author: 'HubSpot',
    tagline: 'CRM contacts, deals, pipelines & outreach',
    overview:
      'Integrate HubSpot CRM with Grokki Studio to inspect deal pipelines, prepare call briefs, log notes, and spot stalled opportunities before quarter-end.',
    examplePrompts: [
      'List all open deals closing this month over $10k that have had no activity in 7+ days',
      'Prep a pre-call brief for Acme Corp using their CRM notes, contacts, and open tickets',
      'Draft a personalized follow-up email for the 5 leads who attended yesterday’s demo',
    ],
    sectionTitle: 'Skills',
    skills: [
      { id: 'hubspot', name: 'Deals & Pipeline', description: 'Track deal stages, forecasts, and stalled accounts.' },
      { name: 'Contacts & Companies', description: 'Pull full account history and stakeholder context.', accentColor: '#f97316' },
      { name: 'Sales Notes & Outreach', description: 'Summarize calls and draft tailored follow-ups.', accentColor: '#ef4444' },
    ],
  }),

  sentry: makeMeta('rose', {
    author: 'Sentry',
    tagline: 'Error tracking, stack traces & release health',
    overview:
      'Connect Sentry to investigate production crashes, inspect full stack traces, correlate regressions with recent releases, and prioritize high-impact bugs.',
    examplePrompts: [
      'Show the top 5 unresolved Sentry issues by affected users over the last 24 hours',
      'Analyze the stack trace for issue PROJ-142 and suggest a concrete code fix',
      'Check crash-free session rate for our latest release compared to the previous version',
    ],
    sectionTitle: 'Skills',
    skills: [
      { id: 'sentry', name: 'Issue Triage', description: 'Rank errors by user impact, frequency, and recency.' },
      { name: 'Stack Trace Analysis', description: 'Inspect frames, breadcrumbs, and likely root causes.', accentColor: '#e11d48' },
      { name: 'Release Health', description: 'Track regressions and crash-free rates across versions.', accentColor: '#8b5cf6' },
    ],
  }),

  playwright: makeMeta('emerald', {
    author: 'Playwright / TinyFish',
    tagline: 'Headless browser automation & E2E verification',
    overview:
      'Drive a real headless browser from Grokki Studio to inspect live web apps, verify UI flows, capture screenshots, and extract structured data from JS-rendered pages.',
    examplePrompts: [
      'Open http://localhost:5173, test the signup flow, and report any console or layout errors',
      'Navigate to our pricing page, capture a visual check of mobile vs desktop, and verify all CTA links',
      'Extract the comparison table from this documentation page into clean Markdown',
    ],
    sectionTitle: 'Skills',
    skills: [
      { id: 'playwright', name: 'Browser Navigation', description: 'Visit live pages, click controls, and fill forms.' },
      { name: 'DOM & Console Inspection', description: 'Catch runtime errors, network failures, and broken UI.', accentColor: '#10b981' },
      { name: 'Visual Verification', description: 'Capture screenshots and verify responsive layouts.', accentColor: '#06b6d4' },
    ],
  }),
};

// Alias mappings so duplicate category IDs share curated entries
const DETAIL_ALIASES: Record<string, string> = {
  'cloudflare-docs': 'cloudflare',
  'git-tools': 'github',
  notion: 'notion-mcp',
};

const AUTHOR_OVERRIDES: Record<string, string> = {
  linkedin: 'LinkedIn',
  linktree: 'Linktree',
  'openai-platform': 'OpenAI',
  'icloud-mail': 'Apple iCloud',
  'icloud-calendar': 'Apple iCloud',
  sonos: 'Sonos',
  dropbox: 'Dropbox',
  'asana-sb': 'Asana',
  asana: 'Asana',
  'webflow-sb': 'Webflow',
  webflow: 'Webflow',
  'intercom-sb': 'Intercom',
  intercom: 'Intercom',
  'outlook-email': 'Microsoft',
  'microsoft-teams': 'Microsoft',
  'hostinger-mail': 'Hostinger',
  zoom: 'Zoom',
  runway: 'Runway',
  heygen: 'HeyGen',
  exa: 'Exa AI',
  base44: 'Base44',
  paypal: 'PayPal',
  ibkr: 'Interactive Brokers',
  binance: 'Binance',
  'public-equity': 'Public.com',
  longbridge: 'Longbridge',
  hevy: 'Hevy',
  coros: 'COROS',
  'calorie-tracker': 'Nutrition MCP',
  caliber: 'Caliber',
  'booking-com': 'Booking.com',
  skyscanner: 'Skyscanner',
  expedia: 'Expedia',
  tripadvisor: 'Tripadvisor',
  'apple-music': 'Apple',
  consensus: 'Consensus',
  scispace: 'SciSpace',
  zotero: 'Zotero',
  acumen: 'Talarion',
  'sider-scholar': 'Sider',
  scite: 'scite.ai',
  coursera: 'Coursera',
  'wolfram-alpha': 'Wolfram Research',
  telegram: 'Telegram',
  'x-twitter': 'X Corp.',
  reddit: 'Reddit',
  loom: 'Loom',
  miro: 'Miro',
  framer: 'Framer',
  youtube: 'YouTube',
  twitch: 'Twitch',
  'chess-com': 'Chess.com',
  neon: 'Neon',
  'brave-search': 'Brave',
  perplexity: 'Perplexity AI',
  posthog: 'PostHog',
  strava: 'Strava',
  oura: 'Oura',
  whoop: 'WHOOP',
  coinbase: 'Coinbase',
  tradingview: 'TradingView',
  quickbooks: 'Intuit QuickBooks',
  airbnb: 'Airbnb',
  kayak: 'KAYAK',
  uber: 'Uber',
  airtable: 'Airtable',
  clickup: 'ClickUp',
  trello: 'Atlassian Trello',
  calendly: 'Calendly',
  docusign: 'DocuSign',
  zendesk: 'Zendesk',
  'apollo-io': 'Apollo.io',
  pipedrive: 'Pipedrive',
  'monday-com': 'monday.com',
};

const CATEGORY_THEME_MAP: Record<string, keyof typeof BANNER_THEMES> = {
  'For You': 'indigo',
  Popular: 'indigo',
  'New & Noteworthy': 'amber',
  'Small Business': 'emerald',
  Communication: 'rose',
  Creativity: 'lime',
  'Developer Tools': 'slate',
  Healthcare: 'emerald',
  Finance: 'emerald',
  Travel: 'indigo',
  Entertainment: 'rose',
  Education: 'indigo',
  Sales: 'amber',
};

function inferAuthor(item: PluginDetailInput): string {
  if (AUTHOR_OVERRIDES[item.id]) return AUTHOR_OVERRIDES[item.id];
  if (item.fullName && item.fullName.includes('/')) {
    const ns = item.fullName.split('/')[0].replace(/^@/, '');
    if (ns && ns.toLowerCase() !== 'modelcontextprotocol') {
      return ns
        .split(/[-_.]/)
        .filter(Boolean)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
    }
  }
  return item.name;
}

function buildCategoryFallback(item: PluginDetailInput): PluginDetailMeta {
  const themeKey = CATEGORY_THEME_MAP[item.category] || 'indigo';
  const name = item.name;
  const desc = item.description || `Connect ${name} to Grokki Studio.`;
  const cat = item.category || 'Developer Tools';

  let examplePrompts: string[];
  let highlights: string[];
  let skills: PluginSkillItem[];

  switch (cat) {
    case 'Communication':
      examplePrompts = [
        `Summarize my most important unread updates from ${name} over the last 24 hours`,
        `Search ${name} for recent conversations about our upcoming launch and list open action items`,
        `Draft a concise, friendly update for ${name} recapping this week's progress`,
      ];
      highlights = [
        `Search and read messages, threads, and updates from ${name} directly in chat.`,
        `Summarize noisy channels or conversations into clear decisions and next steps.`,
        `Draft context-aware replies and announcements faster.`,
      ];
      skills = [
        { id: item.id, name: `${name} Search`, description: `Find messages, threads, and contacts across ${name}.`, usePluginLogo: true },
        { name: 'Thread Summaries', description: 'Distill long discussions into key takeaways and action items.', accentColor: '#ec4899' },
        { name: 'Draft & Send', description: `Compose clear messages and updates for ${name}.`, accentColor: '#8b5cf6' },
      ];
      break;

    case 'Creativity':
      examplePrompts = [
        `Create 3 distinct creative concepts using ${name} tailored to our brand style`,
        `Turn this brief into ready-to-use assets and variations with ${name}`,
        `Review my recent ${name} projects and suggest layout or visual improvements`,
      ];
      highlights = [
        `Generate, iterate, and refine creative assets using ${name} inside Grokki Studio.`,
        `Explore visual variations, templates, and presets from natural-language prompts.`,
        `Streamline production workflows from rough brief to publish-ready output.`,
      ];
      skills = [
        { id: item.id, name: `${name} Studio`, description: desc, usePluginLogo: true },
        { name: 'Style & Variations', description: 'Iterate across formats, aspect ratios, and visual directions.', accentColor: '#a855f7' },
        { name: 'Asset Export', description: 'Organize and prepare finished creative outputs.', accentColor: '#f59e0b' },
      ];
      break;

    case 'Finance':
      examplePrompts = [
        `Pull my latest ${name} summary and highlight key movements or notable transactions`,
        `Analyze recent activity in ${name} and flag any anomalies or upcoming renewals`,
        `Generate a clean weekly financial snapshot from my ${name} account`,
      ];
      highlights = [
        `Inspect balances, transactions, or market data from ${name} in real time.`,
        `Summarize trends, recurring expenses, and portfolio shifts clearly.`,
        `Turn raw financial tables into concise executive briefs.`,
      ];
      skills = [
        { id: item.id, name: `${name} Overview`, description: desc, usePluginLogo: true },
        { name: 'Activity & Analytics', description: 'Inspect recent transactions, positions, or market trends.', accentColor: '#10b981' },
        { name: 'Reporting', description: 'Compile clean summaries and variance breakdowns.', accentColor: '#0ea5e9' },
      ];
      break;

    case 'Healthcare':
      examplePrompts = [
        `Summarize my ${name} activity and recovery trends over the past 14 days`,
        `Compare this week's ${name} metrics against my monthly baseline and suggest adjustments`,
        `Create a practical plan for next week based on my recent ${name} data`,
      ];
      highlights = [
        `Review workouts, sleep, nutrition, or recovery logs from ${name} in one place.`,
        `Spot weekly patterns, streaks, and progress toward personal goals.`,
        `Get structured, easy-to-read recaps without digging through charts.`,
      ];
      skills = [
        { id: item.id, name: `${name} Metrics`, description: desc, usePluginLogo: true },
        { name: 'Trend Analysis', description: 'Track weekly progress, consistency, and baselines.', accentColor: '#10b981' },
        { name: 'Routine Planning', description: 'Organize upcoming sessions and recovery targets.', accentColor: '#06b6d4' },
      ];
      break;

    case 'Travel':
      examplePrompts = [
        `Use ${name} to compare the best options for a 4-day trip to Tokyo next month`,
        `Find top-rated choices on ${name} with flexible cancellation and summarize the pros and cons`,
        `Build a day-by-day travel itinerary using live listings and details from ${name}`,
      ];
      highlights = [
        `Search and compare live travel options, pricing, and ratings on ${name}.`,
        `Filter by budget, dates, neighborhood, and cancellation policies.`,
        `Turn shortlisted options into a clean, shareable trip itinerary.`,
      ];
      skills = [
        { id: item.id, name: `${name} Search`, description: desc, usePluginLogo: true },
        { name: 'Compare & Shortlist', description: 'Evaluate pricing, ratings, and availability side by side.', accentColor: '#3b82f6' },
        { name: 'Itinerary Builder', description: 'Organize bookings and recommendations into a trip plan.', accentColor: '#8b5cf6' },
      ];
      break;

    case 'Education':
      examplePrompts = [
        `Search ${name} for peer-reviewed papers on transformer efficiency and summarize the top 5 findings`,
        `Compare the methodology and key takeaways across recent ${name} sources on this topic`,
        `Build a structured study guide with citations pulled from ${name}`,
      ];
      highlights = [
        `Search academic papers, citations, and reference libraries through ${name}.`,
        `Synthesize complex research into clear, cited summaries.`,
        `Organize reading lists, study guides, and literature reviews faster.`,
      ];
      skills = [
        { id: item.id, name: `${name} Research`, description: desc, usePluginLogo: true },
        { name: 'Citation & Synthesis', description: 'Extract key claims, methods, and verified references.', accentColor: '#6366f1' },
        { name: 'Study Workflows', description: 'Turn sources into structured outlines and review notes.', accentColor: '#0ea5e9' },
      ];
      break;

    case 'Sales':
    case 'Small Business':
      examplePrompts = [
        `Review my active ${name} items and highlight anything overdue or needing follow-up today`,
        `Summarize this week's pipeline and project progress from ${name} for our team standup`,
        `Create a new structured entry in ${name} from these notes with owner and next steps`,
      ];
      highlights = [
        `Query records, tasks, deals, and client workflows in ${name} from chat.`,
        `Spot bottlenecks, overdue milestones, and high-priority follow-ups early.`,
        `Automate routine updates and status summaries across your team.`,
      ];
      skills = [
        { id: item.id, name: `${name} Workspace`, description: desc, usePluginLogo: true },
        { name: 'Workflow & Tracking', description: 'Monitor tasks, records, and key milestones.', accentColor: '#f59e0b' },
        { name: 'Status Recaps', description: 'Generate clear client or team updates in seconds.', accentColor: '#10b981' },
      ];
      break;

    case 'Entertainment':
      examplePrompts = [
        `Explore ${name} and recommend 5 standout picks based on what I've been enjoying lately`,
        `Summarize trending highlights and recent activity from ${name}`,
        `Organize a curated list from ${name} I can jump into this weekend`,
      ];
      highlights = [
        `Search, browse, and get tailored recommendations from ${name}.`,
        `Check recent activity, playlists, streams, or matches in seconds.`,
        `Curate collections and jump straight into what you want next.`,
      ];
      skills = [
        { id: item.id, name: `${name} Discovery`, description: desc, usePluginLogo: true },
        { name: 'Activity & Library', description: 'Inspect saved items, history, and live status.', accentColor: '#f43f5e' },
      ];
      break;

    default:
      examplePrompts = [
        `Inspect my ${name} workspace and summarize the current status and recent activity`,
        `Use ${name} to troubleshoot this issue and propose the cleanest next step`,
        `Query ${name} for the latest details and format the output as a clear technical brief`,
      ];
      highlights = [
        `${desc}${desc.endsWith('.') ? '' : '.'}`,
        `Query live data, inspect resources, and run ${name} tools directly inside Grokki Studio.`,
        `Combine ${name} with your local workspace, code, and notes in a single conversation.`,
      ];
      skills = [
        { id: item.id, name, description: desc, usePluginLogo: true },
        { name: 'Live MCP Tools', description: `Invoke ${name} actions and queries directly from Agent mode.`, accentColor: '#6366f1' },
        { name: 'Context Integration', description: `Bring ${name} results into your docs, code, and summaries.`, accentColor: '#0ea5e9' },
      ];
      break;
  }

  return makeMeta(themeKey, {
    author: inferAuthor(item),
    tagline: desc,
    overview: `Connect ${name} to Grokki Studio to ${desc.charAt(0).toLowerCase()}${desc.slice(1).replace(/\.$/, '')}. Bring ${name} directly into your conversations to search, automate workflows, and combine live context with your local workspace.`,
    highlights,
    footerNote: `Connect your ${name} account to get started.`,
    examplePrompts,
    sectionTitle: 'Skills',
    skills,
  });
}

export function getPluginDetailMeta(item: PluginDetailInput): PluginDetailMeta {
  const key = DETAIL_ALIASES[item.id] || item.id;
  if (CURATED_PLUGIN_DETAILS[key]) {
    return CURATED_PLUGIN_DETAILS[key];
  }
  return buildCategoryFallback(item);
}

export function formatAuthTypeLabel(item: PluginDetailInput): string {
  switch (item.authType) {
    case 'google-oauth':
      return 'Google OAuth 2.0';
    case 'mcp-oauth':
      return item.transport === 'sse' ? 'OAuth 2.1 (SSE MCP)' : 'OAuth 2.1 (Streamable HTTP)';
    case 'mcp-remote':
      return 'Remote MCP Server';
    case 'api-key':
      return 'API Key / Access Token';
    case 'stdio-zero':
      return 'Local MCP (Zero Config)';
    case 'whatsapp-qr':
      return 'WhatsApp QR Pairing';
    case 'obsidian-vault':
      return 'Local Vault Folder';
    case 'native':
      return 'Built-in Native Integration';
    default:
      if (item.mcpUrl) return 'Remote MCP Server';
      if (item.command) return 'Local MCP (stdio)';
      return 'Plugin Integration';
  }
}
