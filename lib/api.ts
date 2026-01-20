import axios, { AxiosInstance } from 'axios';

// API Base URL - adjust this to match your Django backend
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

// Create axios instance with default config
const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
apiClient.interceptors.request.use(
  (config) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Handle 401 Unauthorized - token might be expired
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = typeof window !== 'undefined' ? localStorage.getItem('refresh_token') : null;
        if (refreshToken) {
          const response = await axios.post(`${API_BASE_URL}/token/refresh/`, {
            refresh: refreshToken,
          });
          const { access } = response.data;
          localStorage.setItem('access_token', access);
          originalRequest.headers.Authorization = `Bearer ${access}`;
          return apiClient(originalRequest);
        }
      } catch (refreshError) {
        // Refresh failed, redirect to login
        if (typeof window !== 'undefined') {
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// Types based on your serializers
export interface User {
  id: number;
  username: string;
  email: string;
}

export interface Capsule {
  id: number;
  title: string;
  theme: string;
  is_unlocked: boolean;
  unlock_date: string | null;
  created_at: string;
  description?: string;
  creator?: User;
  unlock_type?: 'DATE' | 'EVENT';
  privacy_level?: 'PRIVATE' | 'SHARED' | 'PUBLIC';
  user_role?: 'OWNER' | 'CONTRIBUTOR' | 'VIEWER' | null;
}

export interface CapsuleCreate {
  title: string;
  description?: string;
  theme: string;
  unlock_type: 'DATE' | 'EVENT';
  unlock_date?: string | null;
  privacy_level: 'PRIVATE' | 'SHARED' | 'PUBLIC';
}

export interface Memory {
  id: number;
  memory_type: 'TEXT' | 'IMAGE' | 'VIDEO' | 'AUDIO';
  caption?: string | null;
  created_at: string;
  created_by: User;
  text_content?: string | null;
  file?: string | null;
}

export interface Notification {
  id: number;
  notification_type: 'UNLOCK' | 'INVITE' | 'REMINDER' | 'INVITE_ACCEPTED' | 'REACTION';
  message?: string | null;
  created_at: string;
  is_sent: boolean;
  is_seen: boolean;
  capsule: number;
}

// Auth API
export const authAPI = {
  register: async (data: { email: string; username: string; password: string }) => {
    const response = await apiClient.post('/register/', data);
    return response.data;
  },

  login: async (username: string, password: string) => {
    const response = await apiClient.post('/token/', { username, password });
    const { access, refresh } = response.data;
    if (typeof window !== 'undefined') {
      localStorage.setItem('access_token', access);
      localStorage.setItem('refresh_token', refresh);
    }
    return response.data;
  },

  refreshToken: async (refresh: string) => {
    const response = await apiClient.post('/token/refresh/', { refresh });
    return response.data;
  },
};

// Capsule API
export const capsuleAPI = {
  // Create a new capsule
  create: async (data: CapsuleCreate) => {
    const response = await apiClient.post('/capsules/', data);
    return response.data;
  },

  // List all capsules for the authenticated user
  list: async (page = 1, filter?: string): Promise<PaginatedResponse<Capsule>> => {
    let url = `/capsules/list/?page=${page}`;
    if (filter && filter !== 'All') {
      url += `&search=${filter}`;
    }
    const response = await apiClient.get(url);
    return response.data;
  },

  // Get capsule details
  detail: async (capsuleId: number): Promise<Capsule> => {
    const response = await apiClient.get(`/capsules/${capsuleId}/`);
    return response.data;
  },

  // Unlock capsule (event-based)
  unlock: async (capsuleId: number) => {
    const response = await apiClient.post(`/capsules/${capsuleId}/unlock/`);
    return response.data;
  },

  // Get countdown timer
  countdown: async (capsuleId: number) => {
    const response = await apiClient.get(`/capsules/${capsuleId}/countdown`);
    return response.data;
  },
};

// Memory API
export const memoryAPI = {
  // List memories for a capsule
  list: async (capsuleId: number, page = 1): Promise<PaginatedResponse<Memory>> => {
    const response = await apiClient.get(`/capsules/${capsuleId}/memories/?page=${page}`);
    return response.data;
  },

  // Search memories (cursor paginated)
  search: async (capsuleId: number, searchTerm?: string, cursor?: string | null): Promise<CursorPaginatedResponse<Memory>> => {
    let url = `/capsules/${capsuleId}/memories/all/`;
    const params = new URLSearchParams();

    if (searchTerm) {
      params.append('search', searchTerm);
    }
    if (cursor) {
      params.append('cursor', cursor);
    }

    const queryString = params.toString();
    const requestUrl = queryString ? `${url}?${queryString}` : url;

    const response = await apiClient.get(requestUrl);
    return response.data;
  },

  // Create a new memory
  create: async (capsuleId: number, data: FormData) => {
    const response = await apiClient.post(`/capsules/${capsuleId}/memories/add/`, data, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  // Get memory details
  detail: async (capsuleId: number, memoryId: number): Promise<Memory> => {
    const response = await apiClient.get(`/capsules/${capsuleId}/memories/${memoryId}/`);
    return response.data;
  },
};

// Recipient API
export const recipientAPI = {
  // Add recipient to capsule
  add: async (capsuleId: number, data: { username: string; role: 'VIEWER' | 'CONTRIBUTOR' }) => {
    const response = await apiClient.post(`/capsules/${capsuleId}/recipients/add/`, data);
    return response.data;
  },

  // List recipients
  list: async (capsuleId: number): Promise<Recipient[]> => {
    const response = await apiClient.get(`/capsules/${capsuleId}/recipients/`);
    return response.data;
  },
};

// Invite API
export const inviteAPI = {
  // List all pending invites (notifications)
  list: async (cursor?: string | null): Promise<CursorPaginatedResponse<Notification>> => {
    let url = '/capsules/invites/';
    const params = new URLSearchParams();
    if (cursor) {
      params.append('cursor', cursor);
    }
    const queryString = params.toString();
    const requestUrl = queryString ? `${url}?${queryString}` : url;

    const response = await apiClient.get(requestUrl);
    return response.data;
  },

  // Accept invite
  accept: async (capsuleId: number) => {
    const response = await apiClient.post(`/capsules/${capsuleId}/invites/accept/`);
    return response.data;
  },

  // Decline invite
  decline: async (capsuleId: number) => {
    const response = await apiClient.post(`/capsules/${capsuleId}/invites/decline/`);
    return response.data;
  },
};

// Collaborator API
export const collaboratorAPI = {
  // List collaborators
  list: async (capsuleId: number): Promise<Collaborator[]> => {
    const response = await apiClient.get(`/capsules/${capsuleId}/collaborators/`);
    return response.data;
  },
};

export interface Reaction {
  id?: number;
  capsule: number;
  user: User;
  commented_text: string;
  created_at?: string;
}

export interface Recipient {
  email: string;
  role: 'VIEWER' | 'CONTRIBUTOR';
  has_accepted: boolean;
  decline: boolean;
  user?: User;
}

export interface Collaborator {
  user: User;
  permission: 'OWNER' | 'CONTRIBUTOR' | 'VIEWER';
  added_at: string;
}

// Reaction API
export const reactionAPI = {
  // Add reaction to capsule
  add: async (capsuleId: number, data: { commented_text: string }) => {
    const response = await apiClient.post(`/capsules/${capsuleId}/reactions/`, data);
    return response.data;
  },

  // Get reactions for a capsule
  list: async (capsuleId: number, page = 1): Promise<PaginatedResponse<Reaction>> => {
    const response = await apiClient.get(`/capsules/${capsuleId}/reactions/?page=${page}`);
    return response.data;
  },
};

// Notification API
export const notificationAPI = {
  // List notifications
  list: async (filter?: 'Read' | 'Unread' | 'All', cursor?: string | null): Promise<CursorPaginatedResponse<Notification>> => {
    let url = '/notifications/';
    const params = new URLSearchParams();
    if (filter && filter !== 'All') {
      params.append('search', filter);
    }
    if (cursor) {
      // The cursor is usually a full URL or a token. If it's a full URL, we can just use it.
      // But typically we pass parameters. DRF returns a full link for next/previous.
      // If we are passing the cursor token explicitly:
      params.append('cursor', cursor);
    }

    // If cursor is a full URL (from "next"), use it directly? 
    // Usually frontend state manages "next" URL. 
    // Let's assume we pass the cursor parameter value, or handle the full URL in the component.
    // Ideally, for infinite scroll, we call the "next" URL provided by the backend.

    // Simpler approach for this function: accept 'cursor' token.
    const queryString = params.toString();
    const requestUrl = queryString ? `${url}?${queryString}` : url;
    const response = await apiClient.get(requestUrl);
    return response.data;
  },

  // Mark notification as read
  markRead: async (notificationId: number) => {
    const response = await apiClient.post(`/notifications/${notificationId}/read/`);
    return response.data;
  },

  // Mark all notifications as read
  markAllRead: async () => {
    const response = await apiClient.post('/notifications/read-all/');
    return response.data;
  },

  // Get unread count
  unreadCount: async (): Promise<{ count: number }> => {
    const response = await apiClient.get('/notifications/unread-count/');
    return response.data;
  },
};

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface CursorPaginatedResponse<T> {
  next: string | null;
  previous: string | null;
  results: T[];
}




export default apiClient;
