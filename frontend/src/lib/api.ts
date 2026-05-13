// src/lib/api.ts
import axios from 'axios';

const API_BASE = (import.meta as any).env?.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token from localStorage
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('linecaster_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 globally
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('linecaster_token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;

// Auth
export const authApi = {
  register: (data: { email: string; username: string; password: string }) =>
    api.post('/auth/register', data),
  login: (data: { email: string; password: string }) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
  updateMe: (data: Partial<{ username: string; avatar_url: string }>) =>
    api.patch('/auth/me', data),
};

// Podcasts
export const podcastsApi = {
  list: () => api.get('/podcasts'),
  add: (rssUrl: string) => api.post('/podcasts', { rssUrl }),
  get: (id: string) => api.get(`/podcasts/${id}`),
  remove: (id: string) => api.delete(`/podcasts/${id}`),
  refresh: (id: string) => api.post(`/podcasts/${id}/refresh`),
};

// Episodes
export const episodesApi = {
  feed: (page = 1, limit = 30) => api.get(`/episodes/feed?page=${page}&limit=${limit}`),
  saved: () => api.get('/episodes/saved'),
  inProgress: () => api.get('/episodes/in-progress'),
  get: (id: string) => api.get(`/episodes/${id}`),
  toggleSave: (id: string) => api.post(`/episodes/${id}/save`),
  updateProgress: (id: string, data: { position: number; duration?: number; completed?: boolean }) =>
    api.put(`/episodes/${id}/progress`, data),
};

// Playlists
export const playlistsApi = {
  list: () => api.get('/playlists'),
  create: (data: { name: string; description?: string; is_public?: boolean }) =>
    api.post('/playlists', data),
  get: (id: string) => api.get(`/playlists/${id}`),
  update: (id: string, data: Partial<{ name: string; description: string; is_public: boolean }>) =>
    api.patch(`/playlists/${id}`, data),
  delete: (id: string) => api.delete(`/playlists/${id}`),
  addEpisode: (playlistId: string, episodeId: string) =>
    api.post(`/playlists/${playlistId}/episodes`, { episodeId }),
  removeEpisode: (playlistId: string, episodeId: string) =>
    api.delete(`/playlists/${playlistId}/episodes/${episodeId}`),
};

// Search
export const searchApi = {
  search: (q: string) => api.get(`/search?q=${encodeURIComponent(q)}`),
};

// Groups
export const groupsApi = {
  list: () => api.get('/groups'),
  create: (data: { name: string; description?: string }) => api.post('/groups', data),
  get: (id: string) => api.get(`/groups/${id}`),
  update: (id: string, data: Partial<{ name: string; description: string }>) => api.patch(`/groups/${id}`, data),
  delete: (id: string) => api.delete(`/groups/${id}`),
  addPodcast: (groupId: string, podcastId: string) => api.post(`/groups/${groupId}/podcasts`, { podcastId }),
  removePodcast: (groupId: string, podcastId: string) => api.delete(`/groups/${groupId}/podcasts/${podcastId}`),
  feed: (id: string, page = 1, limit = 30) => api.get(`/groups/${id}/feed?page=${page}&limit=${limit}`),
  forPodcast: (podcastId: string) => api.get(`/groups/podcast/${podcastId}`),
};
