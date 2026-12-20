
const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';
const TOKEN_KEY = 'rag_access_token';

export type UserRole = 'super_admin' | 'admin' | 'employee';

export interface AuthUser {
  id: string;
  email: string;
  name?: string | null;
  role?: UserRole;
  mustChangePassword?: boolean;
  profilePicture?: string | null;
}

export interface DocumentItem {
  id: string;
  title?: string;
  filename?: string;
  fileName?: string;
  originalName?: string;
  status: string;
  chunkCount?: number;
  createdAt?: string;
}

export interface SourceChunk {
  id?: string;
  documentId?: string;
  chunkIndex?: number;
  pageNumber?: number | null;
  content?: string;
  document?: {
    id?: string;
    filename?: string;
  };
}

export interface SourceItem {
  citationNumber?: number;
  documentId?: string;
  documentTitle?: string;
  filename?: string;
  fileName?: string;
  chunkId?: string;
  chunkIndex?: number;
  pageNumber?: number | null;
  score?: number | null;
  similarity?: number;
  content?: string;
  snippet?: string;
  chunk?: SourceChunk;
}

export interface MessageItem {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: SourceItem[];
  createdAt?: string;
}

export interface ConversationItem {
  id: string;
  title: string;
  createdAt?: string;
  updatedAt?: string;
  messages?: MessageItem[];
}

export interface SendMessageResponse {
  userMessage: MessageItem;
  assistantMessage: MessageItem;
  sources?: SourceItem[];
  model?: string;
  usage?: {
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
  };
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (
    !(options.body instanceof FormData) &&
    !headers.has('Content-Type')
  ) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const message = Array.isArray(data?.message)
      ? data.message.join(', ')
      : data?.message || `Request failed (${res.status})`;

    throw new Error(message);
  }

  return data as T;
}

export const api = {
  async login(email: string, password: string) {
    const data = await request<{
      accessToken: string;
      user: AuthUser;
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    setStoredToken(data.accessToken);
    return data.user;
  },

  async register(email: string, password: string, name?: string) {
    await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email,
        password,
        ...(name?.trim() ? { name: name.trim() } : {}),
      }),
    });

    return this.login(email, password);
  },

  getMe() {
    return request<AuthUser>('/auth/me');
  },

  updateProfileName(name: string) {
    return request<AuthUser>('/auth/profile-name', {
      method: 'PATCH',
      body: JSON.stringify({ name }),
    });
  },

  updateProfilePicture(profilePicture: string | null) {
    return request<AuthUser>('/auth/profile-picture', {
      method: 'PATCH',
      body: JSON.stringify({ profilePicture }),
    });
  },

  async changePassword(currentPassword: string, newPassword: string) {
    const data = await request<{
      message: string;
      accessToken?: string;
      user: AuthUser;
    }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });

    if (data.accessToken) {
      setStoredToken(data.accessToken);
    }

    return data;
  },

  logout() {
    return request<{ message: string }>('/auth/logout', {
      method: 'POST',
      keepalive: true,
    });
  },

  getUsers() {
    return request<AuthUser[]>('/auth/users');
  },

  createUser(email: string, password: string, role: UserRole, name?: string) {
    return request<AuthUser>('/auth/users', {
      method: 'POST',
      body: JSON.stringify({
        email,
        password,
        role,
        ...(name?.trim() ? { name: name.trim() } : {}),
      }),
    });
  },

  updateUserRole(id: string, role: UserRole) {
    return request<AuthUser>(`/auth/users/${id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
  },

  deleteUser(id: string) {
    return request<{ deleted: true; id: string }>(`/auth/users/${id}`, {
      method: 'DELETE',
    });
  },

  getDocuments() {
    return request<DocumentItem[]>('/documents');
  },

  async uploadDocument(file: File): Promise<DocumentItem> {
    const formData = new FormData();
    formData.append('file', file);

    const data = await request<
      DocumentItem | { document: DocumentItem }
    >('/documents/upload', {
      method: 'POST',
      body: formData,
    });

    return 'document' in data ? data.document : data;
  },

  embedDocument(documentId: string) {
    return request(`/embedding/documents/${documentId}`, {
      method: 'POST',
    });
  },

  deleteDocument(id: string) {
    return request(`/documents/${id}`, {
      method: 'DELETE',
    });
  },

  getConversations() {
    return request<ConversationItem[]>('/conversations');
  },

  createConversation(title?: string) {
    return request<ConversationItem>('/conversations', {
      method: 'POST',
      body: JSON.stringify(title ? { title } : {}),
    });
  },

  getConversation(id: string) {
    return request<ConversationItem>(`/conversations/${id}`);
  },

  sendMessage(
    conversationId: string,
    query: string,
    documentId?: string,
  ) {
    return request<SendMessageResponse>(
      `/conversations/${conversationId}/messages`,
      {
        method: 'POST',
        body: JSON.stringify({
          query,
          ...(documentId ? { documentId } : {}),
        }),
      },
    );
  },

  deleteConversation(id: string) {
    return request(`/conversations/${id}`, {
      method: 'DELETE',
    });
  },
};
