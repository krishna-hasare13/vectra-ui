import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 5, // 5 seconds default freshness
      gcTime: 1000 * 60 * 10, // 10 minutes cache garbage collection
      retry: (failureCount, error: any) => {
        // Do not retry 401, 403, or 404 client errors
        if (error?.status === 401 || error?.status === 403 || error?.status === 404) {
          return false;
        }
        return failureCount < 2;
      },
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
    },
  },
});

export const queryKeys = {
  auth: {
    me: ['auth', 'me'] as const,
  },
  warehouse: {
    locations: () => ['warehouse', 'locations'] as const,
    locationDetail: (code: string) => ['warehouse', 'locations', code] as const,
    pallets: () => ['warehouse', 'pallets'] as const,
    palletDetail: (id: number) => ['warehouse', 'pallets', id] as const,
  },
  analytics: {
    summary: () => ['analytics', 'summary'] as const,
    history: () => ['analytics', 'history'] as const,
  },
  shuttle: () => ['shuttle'] as const,
  users: {
    all: () => ['users'] as const,
    detail: (id: number) => ['users', id] as const,
  },
};
