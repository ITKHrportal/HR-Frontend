'use client';

import { QueryClient, QueryClientProvider, useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useContext, useState } from 'react';
import { api, setCsrfToken } from './api';

type Me = { email: string; displayName: string; csrfToken: string };
type SessionValue = { me: Me | null; loading: boolean; signOut: () => Promise<void>; refresh: () => Promise<void> };

const SessionContext = createContext<SessionValue | null>(null);

function SessionState({ children }: { children: React.ReactNode }) {
  const client = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      try {
        const me = await api<Me>('/auth/me');
        setCsrfToken(me.csrfToken);
        return me;
      } catch {
        return null;
      }
    },
    staleTime: 60_000,
  });

  const value: SessionValue = {
    me: data ?? null,
    loading: isLoading,
    refresh: () => client.invalidateQueries({ queryKey: ['me'] }),
    signOut: async () => {
      await api('/auth/logout', { method: 'POST' }).catch(() => undefined);
      setCsrfToken('');
      client.clear();
      client.setQueryData(['me'], null);
    },
  };
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } }));
  return (
    <QueryClientProvider client={client}>
      <SessionState>{children}</SessionState>
    </QueryClientProvider>
  );
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession must be used inside Providers.');
  return value;
}
