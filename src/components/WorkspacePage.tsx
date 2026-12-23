import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  AlertTriangle,
  BookOpen,
  Camera,
  Check,
  ChevronRight,
  Copy,
  Crown,
  FileText,
  Flame,
  LogOut,
  MessageSquare,
  Monitor,
  Moon,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';

import {
  api,
  type AuthUser,
  type ConversationItem,
  type DocumentItem,
  type MessageItem,
  type SourceItem,
  type UserRole,
} from '../api/client';

import type { StudioTheme } from '../App';
import {
  loadRbacUsers,
  resolveRoleForEmail,
  saveRbacUsers,
} from '../utils/rbac';
import {
  RbacUsersModal,
  type RbacUserEntry,
} from './RbacUsersModal';

interface WorkspacePageProps {
  user: AuthUser;
  demoMode: boolean;
  theme: StudioTheme;
  onChangeTheme: (theme: StudioTheme) => void;
  onProfileNameChange?: (name: string) => void;
  onProfilePictureChange?: (profilePicture: string | null) => void;
  onDocumentsChange: (docs: DocumentItem[]) => void;
  onLogout: () => void;
}

const DEMO_DOCS: DocumentItem[] = [
  {
    id: 'demo-doc-1',
    originalName: 'rag-architecture.pdf',
    status: 'completed',
    chunkCount: 14,
    createdAt: new Date().toISOString(),
  },
];

const DEMO_MESSAGES: MessageItem[] = [
  {
    id: 'demo-m1',
    role: 'user',
    content: 'How does user isolation work between User A and User B?',
  },
  {
    id: 'demo-m2',
    role: 'assistant',
    content:
      'Every protected route extracts the authenticated userId from the JWT strategy and scopes database queries to that owner [1]. Vector similarity search also filters chunks by userId before returning top-K results to Groq [2].',
    sources: [
      {
        citationNumber: 1,
        documentTitle: 'rag-architecture.pdf',
        chunkIndex: 3,
        pageNumber: 2,
        similarity: 0.89,
        content:
          'JWT AuthGuard validates the Bearer token on /documents, /embedding, /retrieval, /generation, and /conversations, binding req.user.userId to every service call.',
      },
      {
        citationNumber: 2,
        documentTitle: 'rag-architecture.pdf',
        chunkIndex: 7,
        pageNumber: 5,
        similarity: 0.84,
        content:
          'Pgvector retrieval joins document_chunks with documents where d.userId = $userId and d.status = completed, preventing cross-tenant context injection.',
      },
    ],
  },
];

const STARTER_PROMPTS = [
  'Summarize the company leave and holiday policy',
  'What is the notice period during probation and confirmation?',
  'Explain information security & confidentiality guidelines',
];

const THEME_LABELS: Record<StudioTheme, string> = {
  system: 'System',
  dark: 'Dark',
  light: 'Light',
};

function getSourceFilename(source: SourceItem): string {
  return (
    source.filename ||
    source.fileName ||
    source.documentTitle ||
    source.chunk?.document?.filename ||
    'Uploaded document'
  );
}

function getSourcePage(source: SourceItem): number | null {
  return source.pageNumber ?? source.chunk?.pageNumber ?? null;
}

function getSourceContent(source: SourceItem): string {
  return (
    source.content ||
    source.snippet ||
    source.chunk?.content ||
    'Source content unavailable.'
  );
}

function getSourceChunkIndex(source: SourceItem): number | null {
  return source.chunkIndex ?? source.chunk?.chunkIndex ?? null;
}

function cleanCitationMarkers(
  content: string,
  sources?: SourceItem[],
): string {
  const validNumbers = new Set(
    (sources ?? [])
      .map((source) => source.citationNumber)
      .filter(
        (number): number is number =>
          typeof number === 'number',
      ),
  );

  return content.replace(/\[(\d+)\]/g, (match, number: string) => {
    return validNumbers.has(Number(number)) ? match : '';
  });
}

function formatAnswerWithCitationLinks(
  content: string,
  sources?: SourceItem[],
): string {
  const cleaned = cleanCitationMarkers(content, sources);
  return cleaned.replace(/\[(\d+)\]/g, '[[$1]](#cite-$1)');
}

function formatDisplayName(email: string): string {
  const local = email.split('@')[0]?.trim() || 'User';
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

export function WorkspacePage({
  user,
  demoMode,
  theme,
  onChangeTheme,
  onProfileNameChange,
  onProfilePictureChange,
  onDocumentsChange,
  onLogout,
}: WorkspacePageProps) {
  const roleView: UserRole =
    user.role ?? resolveRoleForEmail(user.email);

  const isSuperAdmin = roleView === 'super_admin';
  const canUploadAndEmbed =
    roleView === 'super_admin' || roleView === 'admin';
  const canDeleteDocs =
    roleView === 'super_admin' || roleView === 'admin';
  const canManageUsers = isSuperAdmin;

  const [rbacUsers, setRbacUsers] = useState<RbacUserEntry[]>(() =>
    loadRbacUsers(),
  );

  const [usersModalOpen, setUsersModalOpen] = useState(false);
  const [roleInfoOpen, setRoleInfoOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true,
  );
  const [sidebarTab, setSidebarTab] = useState<'chats' | 'docs'>('chats');
  const [isDragging, setIsDragging] = useState(false);

  const [systemPrefersDark, setSystemPrefersDark] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : true,
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  const isDark =
    theme === 'dark' || (theme === 'system' && systemPrefersDark);

  const [documents, setDocuments] = useState<DocumentItem[]>(
    demoMode ? DEMO_DOCS : [],
  );

  const [conversations, setConversations] = useState<ConversationItem[]>(
    demoMode
      ? [{ id: 'demo-conv-1', title: 'Architecture & JWT Isolation' }]
      : [],
  );

  const [activeConvId, setActiveConvId] = useState<string | null>(
    demoMode ? 'demo-conv-1' : null,
  );

  const [messages, setMessages] = useState<MessageItem[]>(
    demoMode ? DEMO_MESSAGES : [],
  );

  const [query, setQuery] = useState('');
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [inspectorMsgId, setInspectorMsgId] = useState<string | null>(null);
  const [highlightedCitation, setHighlightedCitation] = useState<number | null>(
    null,
  );
  const [expandedChunkByKey, setExpandedChunkByKey] = useState<
    Record<string, boolean>
  >({});
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);

  const handleCopyMessage = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsgId(id);
      window.setTimeout(() => {
        setCopiedMsgId((prev) => (prev === id ? null : prev));
      }, 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);
  const themeMenuRef = useRef<HTMLDivElement | null>(null);
  const inspectorRef = useRef<HTMLElement | null>(null);
  const profilePicInputRef = useRef<HTMLInputElement | null>(null);
  const [profileName, setProfileName] = useState<string | null>(
    user.name ?? null,
  );
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [savingName, setSavingName] = useState(false);

  useEffect(() => {
    setProfileName(user.name ?? null);
  }, [user.name]);

  const displayName =
    profileName?.trim() || formatDisplayName(user.email);
  const avatarInitial =
    displayName.charAt(0).toUpperCase() || 'U';

  const handleSaveProfileName = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = nameDraft.trim();
    if (!trimmed || savingName) return;

    if (demoMode) {
      setProfileName(trimmed);
      setEditingName(false);
      onProfileNameChange?.(trimmed);
      return;
    }

    setSavingName(true);
    try {
      const updated = await api.updateProfileName(trimmed);
      const savedName = updated.name ?? trimmed;
      setProfileName(savedName);
      setEditingName(false);
      onProfileNameChange?.(savedName);
    } catch (err) {
      setStatusError(
        err instanceof Error ? err.message : 'Failed to update name',
      );
    } finally {
      setSavingName(false);
    }
  };

  const profilePicStorageKey = `rag_profile_pic_v1:${user.email.trim().toLowerCase()}`;
  const [profilePic, setProfilePic] = useState<string | null>(() => {
    if (!demoMode) {
      return user.profilePicture ?? null;
    }
    try {
      return localStorage.getItem(
        `rag_profile_pic_v1:${user.email.trim().toLowerCase()}`,
      );
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (!demoMode) {
      setProfilePic(user.profilePicture ?? null);
      return;
    }
    try {
      setProfilePic(localStorage.getItem(profilePicStorageKey));
    } catch {
      setProfilePic(null);
    }
  }, [demoMode, profilePicStorageKey, user.profilePicture]);

  const handleProfilePicChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setStatusError('Please select a valid image file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        if (demoMode) {
          try {
            localStorage.setItem(profilePicStorageKey, dataUrl);
          } catch {
            // ignore quota errors
          }
          setProfilePic(dataUrl);
          return;
        }

        try {
          const updated = await api.updateProfilePicture(dataUrl);
          const savedPic = updated.profilePicture ?? dataUrl;
          setProfilePic(savedPic);
          onProfilePictureChange?.(savedPic);
        } catch (err) {
          setStatusError(
            err instanceof Error
              ? err.message
              : 'Failed to save profile picture',
          );
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemoveProfilePic = async () => {
    if (demoMode) {
      try {
        localStorage.removeItem(profilePicStorageKey);
      } catch {
        // ignore storage errors
      }
      setProfilePic(null);
      return;
    }

    try {
      await api.updateProfilePicture(null);
      setProfilePic(null);
      onProfilePictureChange?.(null);
    } catch (err) {
      setStatusError(
        err instanceof Error
          ? err.message
          : 'Failed to remove profile picture',
      );
    }
  };

  useEffect(() => {
    if (!roleInfoOpen && !themeMenuOpen && !inspectorMsgId) return;
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        roleInfoOpen &&
        profileMenuRef.current &&
        !profileMenuRef.current.contains(target)
      ) {
        setRoleInfoOpen(false);
      }
      if (
        themeMenuOpen &&
        themeMenuRef.current &&
        !themeMenuRef.current.contains(target)
      ) {
        setThemeMenuOpen(false);
      }
      if (
        inspectorMsgId &&
        inspectorRef.current &&
        !inspectorRef.current.contains(target) &&
        !(
          target instanceof Element &&
          target.closest('[data-citation-trigger="true"]')
        )
      ) {
        setInspectorMsgId(null);
        setHighlightedCitation(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [roleInfoOpen, themeMenuOpen, inspectorMsgId]);

  useEffect(() => {
    onDocumentsChange(documents);
  }, [documents, onDocumentsChange]);

  useEffect(() => {
    saveRbacUsers(rbacUsers);
  }, [rbacUsers]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: 'smooth',
    });
  }, [messages.length]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [query]);

  const handleAddRbacUser = async (
    email: string,
    password: string,
    role: UserRole,
    name?: string,
  ) => {
    if (!demoMode) {
      try {
        const created = await api.createUser(email, password, role, name);
        setRbacUsers((prev) => [
          ...prev,
          {
            id: created.id,
            email: created.email,
            name: created.name ?? name ?? null,
            role: created.role ?? role,
          },
        ]);
        return;
      } catch (err) {
        setStatusError(
          err instanceof Error ? err.message : 'Failed to create user',
        );
        return;
      }
    }

    setRbacUsers((prev) => {
      if (
        prev.some(
          (u) => u.email.toLowerCase() === email.toLowerCase(),
        )
      ) {
        return prev.map((u) =>
          u.email.toLowerCase() === email.toLowerCase()
            ? { ...u, role, ...(name ? { name } : {}) }
            : u,
        );
      }

      return [
        ...prev,
        { id: `rbac-${Date.now()}`, email, name: name ?? null, role },
      ];
    });
  };

  const handleUpdateRbacRole = async (
    id: string,
    role: UserRole,
  ) => {
    if (!demoMode) {
      try {
        const updated = await api.updateUserRole(id, role);
        setRbacUsers((prev) =>
          prev.map((u) =>
            u.id === id
              ? { ...u, role: updated.role ?? role }
              : u,
          ),
        );
        return;
      } catch (err) {
        setStatusError(
          err instanceof Error
            ? err.message
            : 'Failed to update user role',
        );
        return;
      }
    }

    setRbacUsers((prev) =>
      prev.map((u) => (u.id === id ? { ...u, role } : u)),
    );
  };

  const handleRemoveRbacUser = async (id: string) => {
    if (!demoMode) {
      try {
        await api.deleteUser(id);
        setRbacUsers((prev) => prev.filter((u) => u.id !== id));
        return;
      } catch (err) {
        setStatusError(
          err instanceof Error ? err.message : 'Failed to remove user',
        );
        return;
      }
    }

    setRbacUsers((prev) =>
      prev.filter((u) => u.id !== id),
    );
  };

  useEffect(() => {
    if (demoMode) return;

    let cancelled = false;

    async function loadInitial() {
      try {
        const [docs, convs, backendUsers] = await Promise.all([
          api.getDocuments(),
          api.getConversations(),
          canManageUsers ? api.getUsers() : Promise.resolve(null),
        ]);

        if (cancelled) return;

        setDocuments(docs);
        setConversations(convs);

        if (backendUsers) {
          setRbacUsers(
            backendUsers.map((u) => ({
              id: u.id,
              email: u.email,
              name: u.name ?? null,
              role: u.role ?? 'employee',
            })),
          );
        }

        if (convs.length > 0) {
          setActiveConvId(convs[0].id);

          const detail = await api.getConversation(convs[0].id);

          if (!cancelled) {
            setMessages(detail.messages || []);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setStatusError(
            err instanceof Error
              ? err.message
              : 'Failed to load workspace',
          );
        }
      }
    }

    loadInitial();

    return () => {
      cancelled = true;
    };
  }, [demoMode, canManageUsers]);

  const handleSelectConversation = async (id: string) => {
    setActiveConvId(id);
    setInspectorMsgId(null);
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setSidebarOpen(false);
    }

    if (demoMode) return;

    setStatusError(null);

    try {
      const detail = await api.getConversation(id);
      setMessages(detail.messages || []);
    } catch (err) {
      setStatusError(
        err instanceof Error
          ? err.message
          : 'Failed to load conversation',
      );
    }
  };

  const handleNewConversation = async () => {
    setStatusError(null);
    setInspectorMsgId(null);
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setSidebarOpen(false);
    }

    if (demoMode) {
      const newId = `demo-conv-${Date.now()}`;

      setConversations((prev) => [
        { id: newId, title: 'New Conversation' },
        ...prev,
      ]);

      setActiveConvId(newId);
      setMessages([]);
      return;
    }

    try {
      const created = await api.createConversation(
        'New Conversation',
      );

      setConversations((prev) => [created, ...prev]);
      setActiveConvId(created.id);
      setMessages([]);
    } catch (err) {
      setStatusError(
        err instanceof Error
          ? err.message
          : 'Failed to create conversation',
      );
    }
  };

  const handleDeleteConversation = async (id: string) => {
    if (demoMode) {
      setConversations((prev) =>
        prev.filter((c) => c.id !== id),
      );

      if (activeConvId === id) {
        setActiveConvId(null);
        setMessages([]);
        setInspectorMsgId(null);
      }

      return;
    }

    try {
      await api.deleteConversation(id);

      const remaining = conversations.filter(
        (c) => c.id !== id,
      );

      setConversations(remaining);

      if (activeConvId === id) {
        const nextId = remaining[0]?.id ?? null;
        setActiveConvId(nextId);
        setMessages([]);
        setInspectorMsgId(null);

        if (nextId) {
          const detail = await api.getConversation(nextId);
          setMessages(detail.messages || []);
        }
      }
    } catch (err) {
      setStatusError(
        err instanceof Error
          ? err.message
          : 'Failed to delete conversation',
      );
    }
  };

  const uploadSingleFile = async (file: File) => {
    setStatusError(null);
    setUploading(true);

    try {
      if (demoMode) {
        const fakeDoc: DocumentItem = {
          id: `demo-doc-${Date.now()}`,
          originalName: file.name,
          status: 'completed',
          chunkCount: 8,
          createdAt: new Date().toISOString(),
        };

        setDocuments((prev) => [fakeDoc, ...prev]);
        return;
      }

      const uploaded = await api.uploadDocument(file);

      await api.embedDocument(uploaded.id).catch(() => null);

      const refreshed = await api.getDocuments();
      setDocuments(refreshed);
    } catch (err) {
      setStatusError(
        err instanceof Error ? err.message : 'Upload failed',
      );
    } finally {
      setUploading(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleFileUpload = async (
    e: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await uploadSingleFile(file);
  };

  const handleDropUpload = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (!canUploadAndEmbed || uploading) return;
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    await uploadSingleFile(file);
  };

  const handleEmbedDoc = async (docId: string) => {
    if (demoMode) {
      setDocuments((prev) =>
        prev.map((d) =>
          d.id === docId ? { ...d, status: 'completed' } : d,
        ),
      );
      return;
    }

    try {
      await api.embedDocument(docId);

      const refreshed = await api.getDocuments();
      setDocuments(refreshed);
    } catch (err) {
      setStatusError(
        err instanceof Error
          ? err.message
          : 'Embedding failed',
      );
    }
  };

  const handleDeleteDoc = async (docId: string) => {
    if (demoMode) {
      setDocuments((prev) =>
        prev.filter((d) => d.id !== docId),
      );
      return;
    }

    try {
      await api.deleteDocument(docId);

      setDocuments((prev) =>
        prev.filter((d) => d.id !== docId),
      );
    } catch (err) {
      setStatusError(
        err instanceof Error
          ? err.message
          : 'Delete failed',
      );
    }
  };

  const sendQueryText = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || sending) return;

    setStatusError(null);
    setSending(true);
    setQuery('');

    if (demoMode) {
      const userMsg: MessageItem = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: trimmed,
      };

      const assistantMsg: MessageItem = {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        content:
          'Demo preview response: Your query was matched against embedded document chunks [1]. Connect to your NestJS backend on port 3000 for live Groq answers.',
        sources: [
          {
            citationNumber: 1,
            documentTitle:
              documents[0]?.originalName ||
              'rag-architecture.pdf',
            chunkIndex: 1,
            pageNumber: 1,
            similarity: 0.91,
            content:
              'Live mode calls POST /conversations/:id/messages with JWT authentication and returns cited chunks from pgvector.',
          },
        ],
      };

      setMessages((prev) => [
        ...prev,
        userMsg,
        assistantMsg,
      ]);

      setSending(false);
      return;
    }

    try {
      let convId = activeConvId;

      if (!convId) {
        const created = await api.createConversation(
          trimmed.slice(0, 40),
        );

        setConversations((prev) => [created, ...prev]);

        convId = created.id;
        setActiveConvId(convId);
      }

      const res = await api.sendMessage(convId, trimmed);

      const assistantWithSources: MessageItem = {
        ...res.assistantMessage,
        sources:
          res.sources || res.assistantMessage.sources || [],
      };

      setMessages((prev) => [
        ...prev,
        res.userMessage,
        assistantWithSources,
      ]);

      const refreshed = await api.getConversations();
      setConversations(refreshed);
    } catch (err) {
      setStatusError(
        err instanceof Error ? err.message : 'Failed to send message',
      );
    } finally {
      setSending(false);
    }
  };

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    await sendQueryText(query);
  };

  const handleComposerKeyDown = async (
    e: KeyboardEvent<HTMLTextAreaElement>,
  ) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      await sendQueryText(query);
    }
  };

  const inspectedMessage = inspectorMsgId
    ? messages.find((m) => m.id === inspectorMsgId) ?? null
    : null;
  const inspectedSources = inspectedMessage?.sources
    ? [...inspectedMessage.sources].sort(
        (a, b) => (a.citationNumber ?? 0) - (b.citationNumber ?? 0),
      )
    : [];

  return (
    <div
      className={`smooth-ui flex min-h-0 flex-1 flex-col ${
        isDark ? 'bg-[#020617]' : 'bg-white'
      }`}
    >
      {/* Top Header */}
      <header className="glass-surface-strong flex shrink-0 items-center justify-between gap-2 border-x-0 border-t-0 px-3 py-2 sm:gap-3 sm:px-4 sm:py-2.5">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen((prev) => !prev)}
            aria-label={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
            className="smooth-ui flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--glass-border)] text-[var(--text-primary)] hover:bg-white/10 md:hidden"
          >
            {sidebarOpen ? (
              <PanelLeftClose className="h-4 w-4" />
            ) : (
              <PanelLeftOpen className="h-4 w-4" />
            )}
          </button>

          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-900 to-blue-600 text-white shadow-md shadow-blue-900/30">
            <Flame className="h-4 w-4" />
          </div>

          <span className="truncate text-sm font-bold tracking-tight text-[var(--text-primary)]">
            DocuMind AI
          </span>

          <span
            className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-md sm:inline-flex ${
              isSuperAdmin
                ? 'border-white/90 bg-white text-black shadow-sm'
                : canUploadAndEmbed
                  ? 'border-emerald-400/35 bg-emerald-500/12 text-emerald-300'
                  : 'border-[var(--glass-border-strong)] bg-white/5 text-[var(--text-secondary)]'
            }`}
          >
            {isSuperAdmin ? (
              <Crown className="h-3.5 w-3.5 text-black" />
            ) : canUploadAndEmbed ? (
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <UserIcon className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            )}

            {isSuperAdmin
              ? 'Super Admin'
              : canUploadAndEmbed
                ? 'Admin'
                : 'Employee'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {canManageUsers && (
            <button
              type="button"
              onClick={() => {
                setUsersModalOpen(true);
                if (!demoMode) {
                  api
                    .getUsers()
                    .then((backendUsers) =>
                      setRbacUsers(
                        backendUsers.map((u) => ({
                          id: u.id,
                          email: u.email,
                          name: u.name ?? null,
                          role: u.role ?? 'employee',
                        })),
                      ),
                    )
                    .catch((err) =>
                      setStatusError(
                        err instanceof Error
                          ? err.message
                          : 'Failed to load team members',
                      ),
                    );
                }
              }}
              className="smooth-ui inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-black px-2.5 py-1.5 font-semibold text-white shadow-sm hover:border-white hover:bg-white hover:text-black active:scale-[0.98] sm:px-3"
            >
              <Crown className="hidden h-3.5 w-3.5 sm:inline" />
              <Users className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Manage Users</span>
              <span className="font-mono-meta rounded-full bg-current/15 px-1.5 py-0.2 text-[10px]">
                {rbacUsers.length}
              </span>
            </button>
          )}

          <span className="glass-surface font-mono-meta hidden rounded-xl px-2.5 py-1.5 text-[11px] text-[var(--text-secondary)] lg:inline-flex">
            {user.email}
          </span>
        </div>
      </header>

      {/* Dismissible Amber Glass Notice Strip */}
      {statusError && (
        <div className="mx-3 mt-2 flex shrink-0 items-center justify-between gap-2 rounded-xl border border-amber-400/35 bg-amber-500/12 px-3.5 py-2 text-xs text-amber-200 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
            <span>{statusError}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusError(null)}
            className="smooth-ui rounded-md p-1 text-amber-300 hover:bg-amber-500/20"
            aria-label="Dismiss notice"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 4-Zone Workspace (Floating Rounded Panels, Slide-Over Drawers on Mobile/Tablet) */}
      <div className="relative flex min-h-0 flex-1 gap-2 overflow-hidden p-2 sm:gap-3 sm:p-3">
        {/* Mobile Sidebar Backdrop */}
        {sidebarOpen && (
          <div
            aria-hidden="true"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-30 bg-black/50 backdrop-blur-[2px] md:hidden"
          />
        )}

        {/* Left Floating Rounded Panel (Pure Black + Dark Blue Interactive Buttons) */}
        <div
          className={`flex shrink-0 overflow-hidden rounded-2xl border border-blue-900/60 bg-[#000000] text-blue-50 shadow-2xl shadow-blue-950/35 transition-transform duration-300 ease-in-out max-md:fixed max-md:inset-y-2 max-md:left-2 max-md:z-40 max-md:max-w-[calc(100vw-16px)] ${
            sidebarOpen ? 'max-md:translate-x-0' : 'max-md:-translate-x-[120%]'
          }`}
          style={
            {
              '--primary-gradient':
                'linear-gradient(135deg, #1e3a8a 0%, #1d4ed8 100%)',
              '--text-primary': '#f8fafc',
              '--text-secondary': '#cbd5e1',
              '--text-muted': '#94a3b8',
              '--glass-bg': 'rgba(15, 23, 42, 0.72)',
              '--glass-bg-strong': 'rgba(2, 6, 23, 0.92)',
              '--glass-border': 'rgba(59, 130, 246, 0.22)',
              '--glass-border-strong': 'rgba(59, 130, 246, 0.35)',
            } as CSSProperties
          }
        >
        {/* Zone 1: Slim Left Icon Rail (56px) */}
        <nav
          aria-label="Workspace navigation"
          className="flex w-14 shrink-0 flex-col items-center justify-between border-r border-blue-900/40 bg-[#000000] py-3"
        >
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
              className="smooth-ui flex h-9 w-9 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-white/5 hover:text-[var(--text-primary)]"
            >
              {sidebarOpen ? (
                <PanelLeftClose className="h-4 w-4" />
              ) : (
                <PanelLeftOpen className="h-4 w-4" />
              )}
            </button>

            <div className="my-1 h-px w-6 bg-[var(--glass-border)]" />

            <button
              type="button"
              onClick={() => {
                setSidebarTab('chats');
                setSidebarOpen(true);
              }}
              title="Conversations"
              className={`smooth-ui relative flex h-10 w-10 items-center justify-center rounded-xl active:scale-95 ${
                sidebarOpen && sidebarTab === 'chats'
                  ? 'bg-blue-900/50 text-blue-300 hover:bg-blue-800/70 hover:text-blue-100 active:bg-blue-950'
                  : 'text-slate-400 hover:bg-blue-900/35 hover:text-blue-200 active:bg-blue-950'
              }`}
            >
              {sidebarOpen && sidebarTab === 'chats' && (
                <span className="absolute -left-2 h-5 w-1 rounded-r-full bg-gradient-to-b from-blue-800 to-blue-400" />
              )}
              <MessageSquare className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setSidebarTab('docs');
                setSidebarOpen(true);
              }}
              title={`Documents (${documents.length})`}
              aria-label="Documents"
              className={`smooth-ui relative flex h-10 w-10 items-center justify-center rounded-xl active:scale-95 ${
                sidebarOpen && sidebarTab === 'docs'
                  ? 'bg-blue-900/50 text-blue-300 hover:bg-blue-800/70 hover:text-blue-100 active:bg-blue-950'
                  : 'text-slate-400 hover:bg-blue-900/35 hover:text-blue-200 active:bg-blue-950'
              }`}
            >
              {sidebarOpen && sidebarTab === 'docs' && (
                <span className="absolute -left-2 h-5 w-1 rounded-r-full bg-gradient-to-b from-blue-800 to-blue-400" />
              )}
              <FileText className="h-4 w-4" />
              {documents.length > 0 && (
                <span className="font-mono-meta absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-600 px-1 text-[9px] font-bold text-white shadow-sm">
                  {documents.length}
                </span>
              )}
            </button>
          </div>

          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setRoleInfoOpen(false);
                setThemeMenuOpen((prev) => !prev);
              }}
              title={`Theme: ${THEME_LABELS[theme]}`}
              aria-label="Theme settings"
              className={`smooth-ui flex h-10 w-10 items-center justify-center rounded-xl active:scale-95 ${
                themeMenuOpen
                  ? 'bg-blue-900/50 text-blue-300 hover:bg-blue-800/70 hover:text-blue-100'
                  : 'text-slate-400 hover:bg-blue-900/35 hover:text-blue-200 active:bg-blue-950'
              }`}
            >
              {theme === 'light' ? (
                <Sun className="h-4 w-4" />
              ) : theme === 'dark' ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Monitor className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setThemeMenuOpen(false);
                setRoleInfoOpen((prev) => !prev);
              }}
              title={`Profile (${user.email})`}
              aria-label="Open profile menu"
              className={`smooth-ui flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border text-xs font-bold ${
                roleInfoOpen
                  ? 'border-blue-500 bg-blue-900 text-white shadow-md shadow-blue-900/35'
                  : 'border-blue-900/50 bg-blue-950/60 text-white hover:border-blue-500'
              }`}
            >
              {profilePic ? (
                <img
                  src={profilePic}
                  alt={displayName}
                  className="h-full w-full object-cover"
                />
              ) : (
                avatarInitial
              )}
            </button>
          </div>
        </nav>

        {/* Hidden Profile Picture Input */}
        <input
          ref={profilePicInputRef}
          type="file"
          accept="image/*"
          onChange={handleProfilePicChange}
          className="hidden"
        />

        {/* Theme Switcher Popover (System / Dark / Light) */}
        {themeMenuOpen && (
          <div
            ref={themeMenuRef}
            className="glass-surface-strong fixed bottom-[72px] left-[70px] z-50 w-52 max-w-[calc(100vw-88px)] overflow-hidden rounded-2xl p-1.5 text-xs shadow-2xl sm:left-[76px]"
          >
            <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Appearance
            </div>
            {(
              [
                { id: 'system', label: 'System (Device)', Icon: Monitor },
                { id: 'dark', label: 'Dark', Icon: Moon },
                { id: 'light', label: 'Light', Icon: Sun },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = theme === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    onChangeTheme(id);
                    setThemeMenuOpen(false);
                  }}
                  className={`smooth-ui flex w-full items-center justify-between rounded-xl px-3 py-2 text-left ${
                    active
                      ? 'bg-blue-900/60 font-semibold text-blue-200'
                      : 'text-[var(--text-secondary)] hover:bg-white/5 hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    <span>{label}</span>
                  </span>
                  {active && <Check className="h-3.5 w-3.5" />}
                </button>
              );
            })}
          </div>
        )}

        {/* Bottom-Left Profile Dropdown Menu */}
        {roleInfoOpen && (
          <div
            ref={profileMenuRef}
            className="fixed bottom-4 left-[70px] z-50 w-72 max-w-[calc(100vw-88px)] overflow-hidden rounded-2xl border border-blue-900/60 bg-[#000000] text-xs text-slate-200 shadow-2xl shadow-blue-950/70 sm:left-[76px]"
          >
            <div className="border-b border-blue-900/40 px-4 py-3.5">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => profilePicInputRef.current?.click()}
                  title={profilePic ? 'Change profile photo' : 'Add profile photo'}
                  className="group relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-900 text-base font-bold text-white ring-2 ring-blue-500/50 shadow-md shadow-blue-950/60"
                >
                  {profilePic ? (
                    <img
                      src={profilePic}
                      alt={displayName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    avatarInitial
                  )}
                  <span className="smooth-ui absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100">
                    <Camera className="h-4 w-4 text-white" />
                  </span>
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-bold text-[var(--text-primary)]">
                      {displayName}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setNameDraft(displayName);
                        setEditingName((prev) => !prev);
                      }}
                      title="Edit name"
                      className="smooth-ui rounded-md p-1 text-slate-400 hover:bg-blue-900/50 hover:text-blue-300"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="font-mono-meta truncate text-[11px] text-[var(--text-muted)]">
                    {user.email}
                  </div>
                </div>
              </div>

              {editingName && (
                <form
                  onSubmit={handleSaveProfileName}
                  className="mt-3 flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    required
                    maxLength={120}
                    autoFocus
                    value={nameDraft}
                    onChange={(e) => setNameDraft(e.target.value)}
                    placeholder="Display name"
                    className="min-w-0 flex-1 rounded-xl border border-blue-900/60 bg-blue-950/30 px-2.5 py-1.5 text-xs text-white focus:border-blue-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={savingName}
                    className="smooth-ui rounded-xl bg-blue-900 px-3 py-1.5 text-[11px] font-semibold text-white shadow-sm hover:bg-blue-700 active:bg-blue-950 disabled:opacity-50"
                  >
                    {savingName ? '...' : 'Save'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingName(false)}
                    className="glass-surface smooth-ui rounded-xl px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    Cancel
                  </button>
                </form>
              )}

              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => profilePicInputRef.current?.click()}
                  className="smooth-ui inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-blue-900/60 bg-blue-950/40 px-2.5 py-1.5 text-[11px] font-medium text-blue-100 hover:border-blue-600/70 hover:bg-blue-900/50 hover:text-white active:scale-[0.98] active:bg-blue-950"
                >
                  <Camera className="h-3 w-3 text-blue-400" />
                  {profilePic ? 'Change photo' : 'Add photo'}
                </button>
                {profilePic && (
                  <button
                    type="button"
                    onClick={handleRemoveProfilePic}
                    className="smooth-ui inline-flex items-center justify-center gap-1 rounded-xl border border-rose-500/25 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-medium text-rose-500 hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3 w-3" />
                    Remove
                  </button>
                )}
              </div>
            </div>

            <div className="py-1.5">
              <div className="flex items-center justify-between px-4 py-2.5 text-[var(--text-secondary)]">
                <div className="flex items-center gap-3">
                  <UserIcon className="h-4 w-4 text-[var(--text-muted)]" />
                  <span className="font-medium">My Role</span>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                    isSuperAdmin
                      ? 'border-blue-400/35 bg-blue-500/15 text-blue-200'
                      : canUploadAndEmbed
                        ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                        : 'border-[var(--glass-border-strong)] bg-white/5 text-[var(--text-secondary)]'
                  }`}
                >
                  {isSuperAdmin ? (
                    <Crown className="h-3 w-3 text-blue-400" />
                  ) : canUploadAndEmbed ? (
                    <ShieldCheck className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <UserIcon className="h-3 w-3" />
                  )}
                  {isSuperAdmin
                    ? 'Super Admin'
                    : canUploadAndEmbed
                      ? 'Admin'
                      : 'Employee'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSidebarTab('chats');
                  setSidebarOpen(true);
                  setRoleInfoOpen(false);
                }}
                className="smooth-ui flex w-full items-center gap-3 px-4 py-2.5 text-left text-slate-300 hover:bg-blue-900/35 hover:text-white active:bg-blue-950"
              >
                <MessageSquare className="h-4 w-4 text-blue-400/80" />
                <span>Conversations ({conversations.length})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSidebarTab('docs');
                  setSidebarOpen(true);
                  setRoleInfoOpen(false);
                }}
                className="smooth-ui flex w-full items-center gap-3 px-4 py-2.5 text-left text-slate-300 hover:bg-blue-900/35 hover:text-white active:bg-blue-950"
              >
                <FileText className="h-4 w-4 text-blue-400/80" />
                <span>Knowledge Base ({documents.length})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const order: StudioTheme[] = ['system', 'dark', 'light'];
                  const next =
                    order[(order.indexOf(theme) + 1) % order.length];
                  onChangeTheme(next);
                }}
                className="smooth-ui flex w-full items-center justify-between px-4 py-2.5 text-left text-slate-300 hover:bg-blue-900/35 hover:text-white active:bg-blue-950"
              >
                <div className="flex items-center gap-3">
                  <Palette className="h-4 w-4 text-blue-400/80" />
                  <span>Theme</span>
                </div>
                <span className="font-mono-meta text-[10px] text-blue-400">
                  {THEME_LABELS[theme]}
                </span>
              </button>

              {canManageUsers && (
                <button
                  type="button"
                  onClick={() => {
                    setRoleInfoOpen(false);
                    setUsersModalOpen(true);
                  }}
                  className="smooth-ui flex w-full items-center justify-between px-4 py-2.5 text-left text-slate-300 hover:bg-blue-900/35 hover:text-blue-200 active:bg-blue-950"
                >
                  <div className="flex items-center gap-3">
                    <Users className="h-4 w-4 text-blue-400" />
                    <span>Manage Users</span>
                  </div>
                  <span className="font-mono-meta rounded-full bg-blue-500/25 px-1.5 py-0.2 text-[10px] text-blue-200">
                    {rbacUsers.length}
                  </span>
                </button>
              )}

              <div className="my-1.5 border-t border-blue-900/40" />

              <button
                type="button"
                onClick={onLogout}
                className="smooth-ui flex w-full items-center gap-3 px-4 py-2.5 text-left font-medium text-rose-400 hover:bg-rose-500/10"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        )}

        {/* Zone 2: Collapsible Context Sidebar (290px on desktop, fluid on mobile) */}
        <aside
          className={`smooth-ui flex shrink-0 flex-col overflow-hidden ${
            sidebarOpen ? 'w-[min(272px,calc(100vw-76px))] md:w-[272px] lg:w-[292px]' : 'w-0 opacity-0'
          }`}
        >
          {sidebarTab === 'chats' ? (
            <div className="flex min-h-0 flex-1 flex-col p-3">
              <button
                type="button"
                onClick={handleNewConversation}
                className="smooth-ui mb-3 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-900 px-3 py-2.5 text-xs font-semibold text-white shadow-md shadow-blue-950/60 hover:bg-blue-700 active:scale-[0.98] active:bg-blue-950"
              >
                <Plus className="h-4 w-4" />
                New Conversation
              </button>

              <div className="mb-2 px-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Chat History
              </div>

              <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
                {conversations.length === 0 ? (
                  <p className="px-2 py-4 text-center text-xs text-[var(--text-muted)]">
                    No conversations yet.
                  </p>
                ) : (
                  conversations.map((conv) => (
                    <div
                      key={conv.id}
                      onClick={() => handleSelectConversation(conv.id)}
                      className={`smooth-ui group flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs active:scale-[0.99] ${
                        activeConvId === conv.id
                          ? 'border-blue-800/80 bg-blue-900/35 text-white shadow-sm shadow-blue-950/50 hover:border-blue-600 hover:bg-blue-800/45 active:bg-blue-950'
                          : 'border-transparent text-slate-300 hover:border-blue-800/50 hover:bg-blue-900/30 hover:text-white active:bg-blue-950'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <MessageSquare
                          className={`h-3.5 w-3.5 shrink-0 ${
                            activeConvId === conv.id
                              ? 'text-blue-400 group-hover:text-blue-200'
                              : 'text-slate-400 group-hover:text-blue-300'
                          }`}
                        />
                        <span className="truncate font-medium">
                          {conv.title || 'Untitled chat'}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteConversation(conv.id);
                        }}
                        className="smooth-ui rounded-md p-1 text-[var(--text-muted)] opacity-0 hover:bg-rose-500/15 hover:text-rose-400 group-hover:opacity-100"
                        title="Delete chat"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col p-3">
              {canUploadAndEmbed ? (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.docx,.txt,.csv"
                    onChange={handleFileUpload}
                    className="hidden"
                  />

                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDropUpload}
                    onClick={() => fileInputRef.current?.click()}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        fileInputRef.current?.click();
                      }
                    }}
                    className={`smooth-ui mb-3 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed p-4 text-center ${
                      isDragging
                        ? 'border-blue-400 bg-blue-900/30'
                        : 'border-blue-900/50 bg-blue-950/20 hover:border-blue-600/70 hover:bg-blue-950/40'
                    }`}
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-900 to-blue-600 text-white shadow-sm">
                      <Upload className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[var(--text-primary)]">
                        {uploading ? 'Uploading & Indexing...' : 'Drop file or click to Upload'}
                      </p>
                    </div>
                  </div>
                </>
              ) : (
                <div className="glass-surface mb-3 flex items-start gap-2 rounded-xl p-3 text-[11px] text-[var(--text-muted)]">
                  <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-400" />
                  <span>
                    Shared Company Knowledge Base. Ask questions below to search all ready documents.
                  </span>
                </div>
              )}

              <div className="flex-1 space-y-2 overflow-y-auto pr-1">
                {documents.length === 0 ? (
                  <p className="px-2 py-4 text-center text-xs text-[var(--text-muted)]">
                    No documents uploaded yet.
                  </p>
                ) : (
                  documents.map((doc) => {
                    const isReady = doc.status === 'completed';
                    return (
                      <div
                        key={doc.id}
                        className="glass-surface smooth-ui rounded-2xl p-3 hover:border-[var(--glass-border-strong)]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <FileText className="h-4 w-4 shrink-0 text-blue-400" />
                            <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
                              {doc.originalName ||
                                doc.filename ||
                                doc.title ||
                                'Document'}
                            </span>
                          </div>

                          {canDeleteDocs && (
                            <button
                              type="button"
                              onClick={() => handleDeleteDoc(doc.id)}
                              title="Delete document"
                              className="smooth-ui rounded-lg p-1 text-[var(--text-muted)] hover:bg-rose-500/15 hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          <span className="font-mono-meta rounded-md bg-white/5 px-2 py-0.5 text-[10px] text-[var(--text-secondary)]">
                            {doc.chunkCount ?? 0} chunks
                          </span>

                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
                              <span
                                className={`h-2 w-2 rounded-full ${
                                  isReady
                                    ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]'
                                    : 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]'
                                }`}
                              />
                              {isReady ? 'ready' : doc.status}
                            </span>

                            {canUploadAndEmbed && !isReady && (
                              <button
                                type="button"
                                onClick={() => handleEmbedDoc(doc.id)}
                                className="font-mono-meta rounded-md bg-blue-900/60 px-2 py-0.5 text-[10px] font-semibold text-blue-200 hover:bg-blue-800"
                              >
                                Embed
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </aside>
        </div>

        {/* Zone 3: Main Chat Canvas (Theme-Aware Light Blue-White / Dark Midnight) */}
        <main
          className={`smooth-ui relative flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border shadow-2xl ${
            isDark
              ? 'border-blue-900/60 bg-gradient-to-br from-[#050c1f] via-[#0a1428] to-[#060b18] text-slate-100 shadow-black/60'
              : 'border-blue-200/80 bg-gradient-to-br from-[#eff6ff] via-white to-[#dbeafe] text-slate-900 shadow-blue-900/15'
          }`}
          style={
            (isDark
              ? {
                  '--bg-base': '#060b18',
                  '--text-primary': '#f8fafc',
                  '--text-secondary': '#cbd5e1',
                  '--text-muted': '#94a3b8',
                  '--glass-bg': 'rgba(15, 23, 42, 0.78)',
                  '--glass-bg-strong': 'rgba(10, 20, 40, 0.92)',
                  '--glass-border': 'rgba(59, 130, 246, 0.25)',
                  '--glass-border-strong': 'rgba(96, 165, 250, 0.4)',
                }
              : {
                  '--bg-base': '#dbeafe',
                  '--text-primary': '#0f172a',
                  '--text-secondary': '#1e3a8a',
                  '--text-muted': '#475569',
                  '--glass-bg': 'rgba(255, 255, 255, 0.86)',
                  '--glass-bg-strong': 'rgba(255, 255, 255, 0.96)',
                  '--glass-border': 'rgba(59, 130, 246, 0.22)',
                  '--glass-border-strong': 'rgba(37, 99, 235, 0.35)',
                }) as CSSProperties
          }
        >
          {/* Top Scroll Fade-Out Mask */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 top-0 z-10 h-16 bg-gradient-to-b to-transparent ${
              isDark
                ? 'from-[#050c1f] via-[#050c1f]/75'
                : 'from-[#eff6ff] via-[#eff6ff]/75'
            }`}
          />

          <div
            className="flex-1 overflow-y-auto px-3 pb-28 pt-8 sm:px-6 sm:pb-32 sm:pt-10 lg:px-8"
            style={{
              WebkitMaskImage:
                'linear-gradient(to bottom, transparent 0%, black 72px, black 100%)',
              maskImage:
                'linear-gradient(to bottom, transparent 0%, black 72px, black 100%)',
            }}
          >
            <div className="mx-auto max-w-3xl space-y-6">
              {messages.length === 0 ? (
                <div className="glass-surface-strong mx-auto mt-8 max-w-xl rounded-3xl p-8 text-center shadow-2xl">
                  <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-900 to-blue-600 text-white shadow-lg shadow-blue-900/25">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <h2 className="text-lg font-bold text-[var(--text-primary)]">
                    Ask your Knowledge Base
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                    Answers are grounded in your uploaded documents with interactive [1] [2] citations.
                  </p>

                  <div className="mt-6 flex flex-col gap-2 text-left">
                    {STARTER_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => sendQueryText(prompt)}
                        className="glass-surface smooth-ui flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs font-medium text-[var(--text-secondary)] hover:border-blue-400/60 hover:bg-blue-50 hover:text-blue-950"
                      >
                        <span>{prompt}</span>
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                messages.map((msg) => {
                  const isAssistant = msg.role === 'assistant';
                  const hasSources = Boolean(
                    isAssistant && msg.sources && msg.sources.length > 0,
                  );
                  const isInspected = inspectorMsgId === msg.id;

                  return (
                    <div
                      key={msg.id}
                      className={`flex ${
                        isAssistant ? 'justify-start' : 'justify-end'
                      }`}
                    >
                      {isAssistant ? (
                        <div className="glass-surface w-full max-w-2xl rounded-2xl rounded-tl-md border-l-2 border-l-blue-700 p-5 text-sm leading-relaxed text-[var(--text-primary)] shadow-lg">
                          <div className="max-w-none break-words [&_p]:mb-3 [&_p:last-child]:mb-0 [&_h1]:mb-3 [&_h1]:mt-4 [&_h1]:text-base [&_h1]:font-bold [&_h2]:mb-2 [&_h2]:mt-3 [&_h2]:text-sm [&_h2]:font-semibold [&_h3]:mb-1.5 [&_h3]:mt-2.5 [&_h3]:font-semibold [&_strong]:font-semibold [&_ul]:my-2.5 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:my-2.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-1 [&_blockquote]:my-3 [&_blockquote]:border-l-2 [&_blockquote]:border-blue-600 [&_blockquote]:pl-3 [&_blockquote]:text-[var(--text-secondary)] [&_code]:rounded [&_code]:bg-blue-50 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-xs [&_code]:text-blue-900">
                            <ReactMarkdown
                              remarkPlugins={[remarkGfm]}
                              components={{
                                a: ({ href, children }) => {
                                  if (href?.startsWith('#cite-')) {
                                    const num = Number(
                                      href.replace('#cite-', ''),
                                    );
                                    return (
                                      <button
                                        type="button"
                                        data-citation-trigger="true"
                                        onClick={() => {
                                          setInspectorMsgId(msg.id);
                                          setHighlightedCitation(num);
                                        }}
                                        className={`font-mono-meta mx-0.5 inline-flex items-center rounded-md border px-1.5 py-0.2 text-[11px] font-semibold transition ${
                                          isDark
                                            ? 'border-blue-500/40 bg-blue-900/50 text-blue-200 hover:border-blue-400 hover:bg-blue-800/70'
                                            : 'border-blue-200 bg-blue-50 text-blue-800 hover:border-blue-400 hover:bg-blue-100'
                                        }`}
                                      >
                                        [{num}]
                                      </button>
                                    );
                                  }
                                  return (
                                    <a
                                      href={href}
                                      target="_blank"
                                      rel="noreferrer"
                                      className={`font-medium underline ${
                                        isDark
                                          ? 'text-blue-400 hover:text-blue-200'
                                          : 'text-blue-700 hover:text-blue-900'
                                      }`}
                                    >
                                      {children}
                                    </a>
                                  );
                                },
                              }}
                            >
                              {formatAnswerWithCitationLinks(
                                msg.content,
                                msg.sources,
                              )}
                            </ReactMarkdown>
                          </div>

                          {hasSources && (
                            <div className="mt-4 flex items-center justify-between border-t border-[var(--glass-border)] pt-3">
                              <button
                                type="button"
                                data-citation-trigger="true"
                                onClick={() => {
                                  setHighlightedCitation(null);
                                  setInspectorMsgId((prev) =>
                                    prev === msg.id ? null : msg.id,
                                  );
                                }}
                                className={`smooth-ui inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${
                                  isInspected
                                    ? 'border-blue-700 bg-blue-900 text-white shadow-sm'
                                    : isDark
                                      ? 'border-blue-500/35 bg-blue-950/60 text-blue-200 hover:border-blue-400 hover:bg-blue-900/60'
                                      : 'border-blue-200 bg-blue-50/80 text-blue-900 hover:border-blue-400 hover:bg-blue-100'
                                }`}
                              >
                                <FileText
                                  className={`h-3.5 w-3.5 ${
                                    isInspected || isDark
                                      ? 'text-blue-300'
                                      : 'text-blue-700'
                                  }`}
                                />
                                <span>Sources</span>
                                <span
                                  className={`font-mono-meta rounded-full px-1.5 py-0.2 text-[10px] ${
                                    isInspected
                                      ? 'bg-blue-700 text-white'
                                      : isDark
                                        ? 'bg-blue-900/80 text-blue-200'
                                        : 'bg-blue-200/70 text-blue-900'
                                  }`}
                                >
                                  {msg.sources?.length ?? 0}
                                </span>
                                <ChevronRight className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="group flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopyMessage(msg.id, msg.content)}
                            title={copiedMsgId === msg.id ? 'Copied!' : 'Copy message'}
                            aria-label="Copy message"
                            className={`smooth-ui flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                              copiedMsgId === msg.id
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-700 opacity-100'
                                : isDark
                                  ? 'border-blue-500/40 bg-blue-950/80 text-blue-300 opacity-0 shadow-sm hover:border-blue-400 hover:bg-blue-900 group-hover:opacity-100'
                                  : 'border-blue-200 bg-white/90 text-blue-800 opacity-0 shadow-sm hover:border-blue-400 hover:bg-blue-50 group-hover:opacity-100'
                            }`}
                          >
                            {copiedMsgId === msg.id ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <div className="max-w-[82vw] rounded-2xl rounded-tr-md bg-gradient-to-br from-blue-900 to-blue-700 px-3.5 py-2.5 text-sm font-medium text-white shadow-lg shadow-blue-900/20 sm:max-w-xl sm:px-4 sm:py-3">
                            <p className="whitespace-pre-wrap break-words">
                              {msg.content}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}

              {sending && (
                <div className="flex justify-start">
                  <div className="glass-surface flex items-center gap-2 rounded-2xl px-4 py-3 text-xs text-[var(--text-muted)]">
                    <span className="h-2 w-2 animate-ping rounded-full bg-blue-600" />
                    Searching documents &amp; generating answer...
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* Floating Glassmorphic Composer */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[var(--bg-base)] via-[var(--bg-base)]/80 to-transparent px-4 pb-4 pt-6">
            <form
              onSubmit={handleSend}
              className="glass-surface-strong pointer-events-auto mx-auto flex max-w-[780px] items-end gap-2 rounded-3xl p-2 pl-4 shadow-2xl focus-within:border-blue-500/60 focus-within:ring-2 focus-within:ring-blue-500/20"
            >
              <textarea
                ref={textareaRef}
                rows={1}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleComposerKeyDown}
                placeholder="Ask anything about your company documents..."
                className="max-h-36 flex-1 resize-none bg-transparent py-2 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !query.trim()}
                aria-label="Send message"
                className="smooth-ui flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-900 text-white shadow-md shadow-blue-900/30 hover:scale-105 hover:bg-blue-700 active:scale-95 active:bg-blue-950 disabled:opacity-40 disabled:hover:scale-100"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </main>

        {/* Mobile/Tablet Citation Inspector Backdrop */}
        {inspectedMessage && (
          <div
            aria-hidden="true"
            onClick={() => {
              setInspectorMsgId(null);
              setHighlightedCitation(null);
            }}
            className="fixed inset-0 z-30 bg-black/50 backdrop-blur-[2px] lg:hidden"
          />
        )}

        {/* Zone 4: Right-Side Floating Citation Inspector Panel (Drawer on < lg) */}
        <aside
          ref={inspectorRef}
          aria-label="Citation Inspector"
          className={`flex shrink-0 flex-col overflow-hidden rounded-2xl bg-[#000000] text-slate-100 shadow-2xl shadow-blue-950/35 transition-all duration-500 ease-in-out max-lg:fixed max-lg:inset-y-2 max-lg:right-2 max-lg:z-40 ${
            inspectedMessage
              ? 'w-[min(92vw,20rem)] border border-blue-900/60 opacity-100 max-lg:translate-x-0 lg:w-80'
              : 'pointer-events-none w-0 border-0 opacity-0 max-lg:translate-x-[120%]'
          }`}
        >
          {inspectedMessage && (
            <>
              <div className="flex items-center justify-between border-b border-blue-900/40 px-4 py-3">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-blue-400" />
                  <span className="text-xs font-bold uppercase tracking-wider text-white">
                    Citation Inspector
                  </span>
                  <span className="font-mono-meta rounded-full bg-blue-900/60 px-2 py-0.5 text-[10px] text-blue-200">
                    {inspectedSources.length}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setInspectorMsgId(null);
                    setHighlightedCitation(null);
                  }}
                  aria-label="Close Citation Inspector"
                  className="smooth-ui rounded-lg p-1 text-slate-400 hover:bg-blue-900/50 hover:text-white active:bg-blue-950"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto p-3">
                {inspectedSources.map((source, index) => {
                  const filename = getSourceFilename(source);
                  const page = getSourcePage(source);
                  const content = getSourceContent(source);
                  const chunkIndex = getSourceChunkIndex(source);
                  const citationNumber = source.citationNumber ?? index + 1;
                  const sourceKey = `${inspectedMessage.id}-${source.chunkId ?? source.chunk?.id ?? filename}-${citationNumber}`;
                  const isExpanded = Boolean(expandedChunkByKey[sourceKey]);
                  const hasMore = content.length > 180;
                  const displayedContent =
                    isExpanded || !hasMore
                      ? content
                      : `${content.slice(0, 180).trimEnd()}...`;
                  const isHighlighted = highlightedCitation === citationNumber;

                  return (
                    <div
                      key={sourceKey}
                      className={`smooth-ui rounded-2xl border p-3.5 ${
                        isHighlighted
                          ? 'border-blue-500/80 bg-blue-900/30 shadow-md shadow-blue-950/50'
                          : 'border-blue-900/45 bg-blue-950/20 hover:border-blue-700/60 hover:bg-blue-950/35'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="font-mono-meta flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-blue-900 text-[11px] font-bold text-white shadow-sm shadow-blue-950/60">
                            {citationNumber}
                          </span>
                          <span className="truncate text-xs font-semibold text-white">
                            {filename}
                          </span>
                        </div>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {page !== null && (
                          <span className="font-mono-meta rounded-md border border-blue-900/60 bg-blue-950/50 px-2 py-0.5 text-[10px] text-blue-200">
                            Page {page}
                          </span>
                        )}
                        {canUploadAndEmbed && chunkIndex !== null && (
                          <span className="font-mono-meta rounded-md border border-blue-900/40 bg-blue-950/30 px-2 py-0.5 text-[10px] text-slate-300">
                            Chunk {chunkIndex}
                          </span>
                        )}
                      </div>

                      <p className="mt-2.5 whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-300">
                        {displayedContent}
                      </p>

                      {hasMore && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedChunkByKey((prev) => ({
                              ...prev,
                              [sourceKey]: !prev[sourceKey],
                            }))
                          }
                          className="smooth-ui mt-2 text-xs font-semibold text-blue-400 hover:text-blue-200 active:text-blue-500"
                        >
                          {isExpanded ? 'View less' : 'View more'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </aside>
      </div>

      <RbacUsersModal
        open={usersModalOpen}
        currentUserEmail={user.email}
        users={rbacUsers}
        onClose={() => setUsersModalOpen(false)}
        onAddUser={handleAddRbacUser}
        onUpdateRole={handleUpdateRbacRole}
        onRemoveUser={handleRemoveRbacUser}
      />
    </div>
  );
}
