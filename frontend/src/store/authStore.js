import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,

      login: async (email, password) => {
        try {
          const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
          });

          // Surface the server's actual reason (invalid credentials, rate
          // limited, validation error, etc.) instead of a generic "Login
          // failed" for every failure - the rate-limit response in
          // particular comes back as plain text, not JSON, so this can't
          // just assume response.json() will parse.
          if (!response.ok) {
            const raw = await response.text();
            let message = raw;
            try {
              const parsed = JSON.parse(raw);
              message = parsed?.message || raw;
            } catch {
              // Not JSON (e.g. the rate limiter's plain-text body) - use raw text as-is.
            }

            if (response.status === 429) {
              const retryAfter = response.headers.get('Retry-After');
              message = retryAfter
                ? `Too many login attempts. Please try again in ${retryAfter} seconds.`
                : 'Too many login attempts. Please wait a bit and try again.';
            }

            throw new Error(message || 'Login failed');
          }

          const data = await response.json();
          set({
            user: data.data.user,
            accessToken: data.data.accessToken,
            refreshToken: data.data.refreshToken,
            isAuthenticated: true
          });

          return data;
        } catch (error) {
          throw error;
        }
      },

      logout: () => {
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false
        });
      },

      initializeAuth: () => {
        const state = get();
        if (state.accessToken && state.user) {
          set({ isAuthenticated: true });
        }
      },

      getAuthHeader: () => {
        const { accessToken } = get();
        return accessToken ? { Authorization: `Bearer ${accessToken}` } : {};
      }
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated
      })
    }
  )
);
