import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../../api/client.js';
import { AuthContext } from './auth-context.js';

export function AuthProvider({ children }) {
  const recoveryFocus = useRef(null);
  const [auth, setAuth] = useState({ status: 'loading', user: null, lastUser: null, error: null });
  const bootstrap = useCallback(async () => {
    try {
      const session = await api.refreshSession();
      setAuth((previous) =>
        previous.status === 'expired' && !session.user
          ? previous
          : {
              status: session.user ? 'authenticated' : 'anonymous',
              user: session.user,
              lastUser: null,
              error: null,
            },
      );
    } catch {
      setAuth((previous) => ({
        ...previous,
        status: 'error',
        error: 'We could not check your session. Please try again.',
      }));
    }
  }, []);
  useEffect(() => {
    const unsubscribe = api.subscribe(({ type, session }) => {
      if (
        (type === 'expired' || (type === 'session' && !session?.user)) &&
        document.activeElement instanceof HTMLElement &&
        !['BODY', 'HTML'].includes(document.activeElement.tagName)
      )
        recoveryFocus.current = document.activeElement;
      setAuth((previous) => {
        if (type === 'expired' && !previous.user && !previous.lastUser)
          return { status: 'anonymous', user: null, lastUser: null, error: null };
        if (
          type === 'expired' ||
          (type === 'session' && !session?.user && (previous.user || previous.status === 'expired'))
        )
          return {
            status: 'expired',
            user: null,
            lastUser: previous.user || previous.lastUser,
            error: null,
          };
        return {
          status: session?.user ? 'authenticated' : 'anonymous',
          user: session?.user || null,
          lastUser: null,
          error: null,
        };
      });
    });
    void api.refreshSession().catch(() =>
      setAuth((previous) => ({
        ...previous,
        status: 'error',
        error: 'We could not check your session. Please try again.',
      })),
    );
    return unsubscribe;
  }, []);
  async function login(values) {
    return (await api.request('/api/v1/auth/login', { method: 'POST', body: values })).user;
  }
  async function register(values) {
    return (await api.request('/api/v1/auth/register', { method: 'POST', body: values })).user;
  }
  async function logout() {
    await api.refreshSession();
    await api.request('/api/v1/auth/logout', { method: 'POST' });
  }
  return (
    <AuthContext.Provider
      value={{
        ...auth,
        login,
        register,
        logout,
        retry: bootstrap,
        leave: () => api.leaveSession(),
        recoveryFocus,
        rememberFocus: (element) => {
          recoveryFocus.current = element;
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
