import axios from 'axios';

export const apiClient = axios.create({
  baseURL: 'http://localhost:4000',
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authApi = {
  login: async (email: string, password: string) => {
    const { data } = await apiClient.post('/auth/login', { email, password });
    if (data.token) {
      localStorage.setItem('token', data.token);
    }
    return data;
  },
  logout: () => {
    localStorage.removeItem('token');
  }
};

export const mailboxesApi = {
  getAll: async () => {
    const { data } = await apiClient.get('/mailboxes');
    return data;
  },
  getQuota: async (id: number) => {
    const { data } = await apiClient.get(`/mailboxes/${id}/quota`);
    return data;
  }
};

export const sequencesApi = {
  getAll: async () => {
    const { data } = await apiClient.get('/sequences');
    return data;
  },
  get: async (id: number) => {
    const { data } = await apiClient.get(`/sequences/${id}`);
    return data;
  },
  schedule: async (id: number) => {
    const { data } = await apiClient.post(`/sequences/${id}/schedule`);
    return data;
  },
  pause: async (id: number) => {
    const { data } = await apiClient.post(`/sequences/${id}/pause`);
    return data;
  },
  resume: async (id: number) => {
    const { data } = await apiClient.post(`/sequences/${id}/resume`);
    return data;
  }
};
