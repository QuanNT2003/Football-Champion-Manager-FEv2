import { request } from './client';
import { User, Club } from '../types';

function storeSession(res: any) {
  const token = res?.accessToken || res?.access_token || res?.token;
  if (!token || !res?.user) throw new Error('Invalid authentication response');
  localStorage.setItem('fc_token', token);
  localStorage.setItem('fc_user', JSON.stringify(res.user));
  if (res.user.club) localStorage.setItem('fc_club', JSON.stringify(res.user.club));
  else localStorage.removeItem('fc_club');
  return res;
}

export const authApi = {
  googleConfig: () => request<{ clientId: string; nonce: string }>('/auth/google/config'),

  googleLogin: async (credential: string, nonce: string, localPassword?: string) => {
    const res = await request('/auth/google', {
      method: 'POST', body: JSON.stringify({ credential, nonce, ...(localPassword ? { localPassword } : {}) }),
    });
    return storeSession(res);
  },
  login: async (usernameOrEmail: string, password: string) => {
    const res = await request<any>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ usernameOrEmail, password }),
    });
    const token = res?.accessToken || res?.access_token || res?.token;
    if (token) {
      localStorage.setItem('fc_token', token);
    }
    if (res?.user) {
      localStorage.setItem('fc_user', JSON.stringify(res.user));
      if (res.user.club) {
        localStorage.setItem('fc_club', JSON.stringify(res.user.club));
      }
    }
    return res;
  },

  register: async (username: string, email: string, password: string) => {
    const res = await request<any>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password }),
    });
    const token = res?.accessToken || res?.access_token || res?.token;
    if (token) {
      localStorage.setItem('fc_token', token);
    }
    if (res?.user) {
      localStorage.setItem('fc_user', JSON.stringify(res.user));
    }
    return res;
  },

  logout: () => {
    localStorage.removeItem('fc_token');
    localStorage.removeItem('fc_user');
    localStorage.removeItem('fc_club');
  },

  getProfile: () => request<User>('/auth/me'),

  getCurrentUser: (): User | null => {
    try {
      const u = localStorage.getItem('fc_user');
      return u ? JSON.parse(u) : null;
    } catch {
      return null;
    }
  },

  getCurrentClub: (): Club | null => {
    try {
      const c = localStorage.getItem('fc_club');
      return c ? JSON.parse(c) : null;
    } catch {
      return null;
    }
  },
};
