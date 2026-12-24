import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Conversation, ChatMessage, ChatLockMethod } from '../types/jarvis';

const STORAGE_KEY = 'grokki_conversations';
const ACTIVE_CONVO_KEY = 'grokki_active_convo_id';

function generateId(): string {
  return 'c_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 7);
}

export function deriveSmartTitle(prompt: string, attachedFileName?: string): string {
  if (!prompt || !prompt.trim()) {
    return attachedFileName ? `File: ${attachedFileName}` : 'New Chat';
  }

  let text = prompt.trim().replace(/\n+/g, ' ');

  // 1. Handle Direct Slash Commands
  if (text.startsWith('/')) {
    const parts = text.slice(1).split(' ');
    const cmd = parts[0].toLowerCase();
    const arg = parts.slice(1).join(' ').trim();
    const cmdTitles: Record<string, string> = {
      status: 'System Diagnostics',
      clean: 'Disk Cleanup',
      screenshot: 'Screen Capture',
      lock: 'Lock PC',
      compact: 'Compacted Context',
      btw: arg ? `Quick: ${arg}` : 'Quick Inquiry',
      goal: arg ? `Goal: ${arg}` : 'Autonomous Goal',
      plan: arg ? `Plan: ${arg}` : 'Execution Plan',
      browser: arg ? `Browse: ${arg}` : 'Web Search',
      notes: arg ? `Notes: ${arg}` : 'Study Notes',
      schedule: arg ? `Schedule: ${arg}` : 'Task Schedule',
      'grill-me': arg ? `Interview: ${arg}` : 'Plan Alignment',
      'teamwork-preview': arg ? `Team: ${arg}` : 'Agent Team',
    };
    if (cmdTitles[cmd]) {
      const res = cmdTitles[cmd];
      return res.length > 26 ? res.slice(0, 24) + '...' : res;
    }
  }

  // 2. Filter out single greetings so title isn't literally "hi"
  const lower = text.toLowerCase().replace(/[!.,?]+$/, '').trim();
  const simpleGreetings = ['hi', 'hello', 'hey', 'yo', 'sup', 'grokki', 'hey grokki', 'hi grokki', 'hello grokki', 'test'];
  if (simpleGreetings.includes(lower)) {
    return 'General Chat';
  }

  // 3. Clean up common conversational prefixes
  const prefixes = [
    /^(can you\s+(please\s+)?(help me\s+with|explain|write|create|make|show me|build))\s+/i,
    /^(could you\s+(please\s+)?(help me\s+with|explain|write|create|make|show me|build))\s+/i,
    /^(how do i|how to|how can i|what is|what are|tell me about|explain to me|write a|create a)\s+/i,
    /^(i need to|i want to|help me with)\s+/i,
  ];

  let cleaned = text;
  for (const p of prefixes) {
    if (p.test(cleaned)) {
      cleaned = cleaned.replace(p, '');
      break;
    }
  }

  cleaned = cleaned.trim();
  if (cleaned) {
    cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  } else {
    cleaned = text;
  }

  if (cleaned.length > 26) {
    const truncated = cleaned.slice(0, 26);
    const lastSpace = truncated.lastIndexOf(' ');
    if (lastSpace > 14) {
      return truncated.slice(0, lastSpace) + '...';
    }
    return truncated + '...';
  }

  return cleaned;
}

export function useConversations() {
  const autoTitledIdsRef = useRef<Set<string>>(new Set());
  const manuallyRenamedIdsRef = useRef<Set<string>>(new Set());

  const [pendingConvoMeta, setPendingConvoMeta] = useState<{
    mode?: 'chat' | 'agent';
    workspaceRoot?: string;
    workspaceName?: string;
    effort?: 'low' | 'medium' | 'high' | 'highest';
    permission?: 'review' | 'default' | 'auto' | 'turbo';
  } | null>(null);

  const [conversations, setConversations] = useState<Conversation[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((c) => Array.isArray(c?.messages) && c.messages.length > 0);
        }
      }
      // Check legacy chat history
      const legacy = localStorage.getItem('grokki_chat_history');
      if (legacy) {
        const legacyMsgs: ChatMessage[] = JSON.parse(legacy);
        if (Array.isArray(legacyMsgs) && legacyMsgs.length > 0) {
          const firstUserMsg = legacyMsgs.find((m) => m.role === 'user');
          const title = firstUserMsg ? deriveSmartTitle(firstUserMsg.content) : 'Previous Chat';
          return [
            {
              id: generateId(),
              title,
              updatedAt: Date.now(),
              messages: legacyMsgs,
            },
          ];
        }
      }
    } catch (e) {
      console.error('Failed to load conversations:', e);
    }
    return [];
  });

  const [activeId, setActiveId] = useState<string>(() => {
    try {
      const savedActive = localStorage.getItem(ACTIVE_CONVO_KEY);
      if (savedActive && conversations.some((c) => c.id === savedActive && !c.isArchived)) {
        return savedActive;
      }
    } catch (e) {}
    const firstUnarchived = conversations.find((c) => !c.isArchived);
    return firstUnarchived?.id || generateId();
  });

  // Sync conversations to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
    } catch (e) {
      console.error('Failed to persist conversations:', e);
    }
  }, [conversations]);

  const selectConversation = useCallback((id: string) => {
    setActiveId(id);
    try {
      localStorage.setItem(ACTIVE_CONVO_KEY, id);
    } catch (e) {}
  }, []);

  const createConversation = useCallback((opts?: {
    mode?: 'chat' | 'agent';
    workspaceRoot?: string;
    workspaceName?: string;
    effort?: 'low' | 'medium' | 'high' | 'highest';
    permission?: 'review' | 'default' | 'auto' | 'turbo';
  }) => {
    const newId = generateId();
    setPendingConvoMeta(opts || null);
    setActiveId(newId);
    try {
      localStorage.setItem(ACTIVE_CONVO_KEY, newId);
    } catch (e) {}
    return newId;
  }, []);

  const updateConversationMeta = useCallback((id: string, meta: Partial<Conversation>) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...meta, updatedAt: Date.now() } : c))
    );
    if (id === activeId) {
      setPendingConvoMeta((prev) => ({ ...prev, ...meta }));
    }
  }, [activeId]);

  const deleteConversation = useCallback((id: string, fallbackMode?: 'chat' | 'agent') => {
    setConversations((prev) => {
      const deleted = prev.find((c) => c.id === id);
      const targetMode: 'chat' | 'agent' =
        fallbackMode || (deleted?.mode === 'agent' ? 'agent' : 'chat');
      const remaining = prev.filter((c) => c.id !== id);
      setActiveId((currActive) => {
        if (currActive === id) {
          const nextId = generateId();
          setPendingConvoMeta({
            mode: targetMode,
            workspaceRoot: undefined,
            workspaceName: undefined,
          });
          try {
            localStorage.setItem(ACTIVE_CONVO_KEY, nextId);
          } catch (e) {}
          return nextId;
        }
        return currActive;
      });
      return remaining;
    });
  }, []);

  const renameConversation = useCallback((id: string, newTitle: string) => {
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    manuallyRenamedIdsRef.current.add(id);
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, title: trimmed, updatedAt: Date.now() } : c))
    );
  }, []);

  const togglePinConversation = useCallback((id: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, isPinned: !c.isPinned } : c))
    );
  }, []);

  const toggleArchiveConversation = useCallback((id: string, forceState?: boolean) => {
    setConversations((prev) => {
      const target = prev.find((c) => c.id === id);
      const nextArchived = forceState !== undefined ? forceState : !target?.isArchived;
      const updated = prev.map((c) => (c.id === id ? { ...c, isArchived: nextArchived } : c));

      if (nextArchived) {
        const unarchived = updated.filter((c) => !c.isArchived);
        setActiveId((currActive) => {
          if (currActive === id) {
            const nextId = unarchived[0]?.id || generateId();
            try {
              localStorage.setItem(ACTIVE_CONVO_KEY, nextId);
            } catch (e) {}
            return nextId;
          }
          return currActive;
        });
      }

      return updated;
    });
  }, []);

  const setConversationLock = useCallback(
    (
      id: string,
      lockData: {
        isLocked: boolean;
        lockMethod?: ChatLockMethod;
        lockPasswordHash?: string;
      }
    ) => {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === id
            ? {
                ...c,
                isLocked: lockData.isLocked,
                lockMethod: lockData.isLocked ? lockData.lockMethod : undefined,
                lockPasswordHash: lockData.isLocked ? lockData.lockPasswordHash : undefined,
              }
            : c
        )
      );
    },
    []
  );

  const requestAiTitle = useCallback((convoId: string, userMessage: string, assistantReply = '') => {
    const trimmedUser = (userMessage || '').trim();
    if (
      !convoId ||
      !trimmedUser ||
      autoTitledIdsRef.current.has(convoId) ||
      manuallyRenamedIdsRef.current.has(convoId) ||
      typeof window === 'undefined' ||
      !window.jarvisAPI?.generateChatTitle
    ) {
      return;
    }

    autoTitledIdsRef.current.add(convoId);
    window.jarvisAPI
      .generateChatTitle({
        userMessage: trimmedUser,
        assistantReply: (assistantReply || '').trim(),
      })
      .then((res) => {
        if (res?.success && res.title && !manuallyRenamedIdsRef.current.has(convoId)) {
          setConversations((curr) =>
            curr.map((c) => (c.id === convoId ? { ...c, title: res.title! } : c))
          );
        } else {
          autoTitledIdsRef.current.delete(convoId);
        }
      })
      .catch(() => {
        autoTitledIdsRef.current.delete(convoId);
      });
  }, []);

  const updateConversationMessages = useCallback((convoId: string, updater: (prevMessages: ChatMessage[]) => ChatMessage[]) => {
    let pendingTitleReq: { id: string; userMessage: string; assistantReply?: string } | null = null;

    setConversations((prev) => {
      const targetId = convoId || activeId;
      const existing = prev.find((c) => c.id === targetId);
      if (!existing) {
        const nextMsgs = updater([]);
        if (!nextMsgs || nextMsgs.length === 0) return prev;
        let nextTitle = 'New Chat';
        const firstUser = nextMsgs.find((m) => m.role === 'user');
        if (firstUser) {
          const fileName = typeof firstUser.attachedFile === 'string'
            ? firstUser.attachedFile.split('\\').pop()
            : firstUser.attachedFile?.name;
          nextTitle = deriveSmartTitle(firstUser.content, fileName);
        }
        const now = Date.now();
        const mode = pendingConvoMeta?.mode || 'chat';
        const isAgent = mode === 'agent';
        const defaultTitle = isAgent ? 'New Agent Session' : 'New Chat';
        const finalTitle = nextTitle === 'New Chat' ? defaultTitle : nextTitle;
        const resolvedId = targetId || generateId();
        const newConvo: Conversation = {
          id: resolvedId,
          title: finalTitle,
          createdAt: now,
          updatedAt: now,
          messages: nextMsgs,
          mode,
          workspaceRoot: pendingConvoMeta?.workspaceRoot,
          workspaceName: pendingConvoMeta?.workspaceName,
          effort: pendingConvoMeta?.effort || 'high',
          permission: pendingConvoMeta?.permission || 'turbo',
        };
        if (firstUser && (firstUser.content || '').trim()) {
          const firstAssistant = nextMsgs.find(
            (m) => m.role === 'assistant' && !m.isStreaming && (m.content || '').trim().length > 2
          );
          pendingTitleReq = {
            id: resolvedId,
            userMessage: firstUser.content,
            assistantReply: firstAssistant?.content || '',
          };
        }
        setPendingConvoMeta(null);
        return [newConvo, ...prev];
      }

      return prev.map((convo) => {
        if (convo.id !== targetId) return convo;
        const nextMsgs = updater(convo.messages);
        let nextTitle = convo.title;
        // If title is default, derive temporary placeholder from first user message
        if (convo.title === 'New Chat' || convo.title === 'New Agent Session') {
          const firstUser = nextMsgs.find((m) => m.role === 'user');
          if (firstUser) {
            const fileName = typeof firstUser.attachedFile === 'string'
              ? firstUser.attachedFile.split('\\').pop()
              : firstUser.attachedFile?.name;
            nextTitle = deriveSmartTitle(firstUser.content, fileName);
          }
        }

        // Trigger AI-generated concise title immediately on the first user message (or retry once assistant replies)
        if (!autoTitledIdsRef.current.has(targetId) && !manuallyRenamedIdsRef.current.has(targetId)) {
          const firstUser = nextMsgs.find((m) => m.role === 'user' && (m.content || '').trim());
          if (firstUser) {
            const firstAssistant = nextMsgs.find(
              (m) => m.role === 'assistant' && !m.isStreaming && (m.content || '').trim().length > 2
            );
            pendingTitleReq = {
              id: targetId,
              userMessage: firstUser.content,
              assistantReply: firstAssistant?.content || '',
            };
          }
        }

        return {
          ...convo,
          title: nextTitle,
          updatedAt: Date.now(),
          messages: nextMsgs,
        };
      });
    });

    if (pendingTitleReq) {
      const req = pendingTitleReq as { id: string; userMessage: string; assistantReply?: string };
      requestAiTitle(req.id, req.userMessage, req.assistantReply || '');
    }
  }, [activeId, pendingConvoMeta, requestAiTitle]);

  const updateActiveMessages = useCallback((updater: (prevMessages: ChatMessage[]) => ChatMessage[]) => {
    updateConversationMessages(activeId, updater);
  }, [activeId, updateConversationMessages]);

  const activeConversation = useMemo(() => {
    const found = conversations.find((c) => c.id === activeId);
    if (found) return found;
    return {
      id: activeId || 'default',
      title: pendingConvoMeta?.mode === 'agent' ? 'New Agent Session' : 'New Chat',
      updatedAt: Date.now(),
      messages: [],
      mode: pendingConvoMeta?.mode || 'chat',
      workspaceRoot: pendingConvoMeta?.workspaceRoot,
      workspaceName: pendingConvoMeta?.workspaceName,
      effort: pendingConvoMeta?.effort || 'high',
      permission: pendingConvoMeta?.permission || 'turbo',
    };
  }, [conversations, activeId, pendingConvoMeta]);

  return {
    conversations,
    activeConversation,
    activeConversationId: activeConversation.id,
    selectConversation,
    createConversation,
    deleteConversation,
    renameConversation,
    togglePinConversation,
    toggleArchiveConversation,
    setConversationLock,
    updateActiveMessages,
    updateConversationMessages,
    updateConversationMeta,
  };
}
