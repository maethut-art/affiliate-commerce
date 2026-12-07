import { useQuery } from '@tanstack/react-query';
import { api } from './api';
import type { AffiliateProfile, Category } from './types';
import { useAuth } from '@/stores/auth';

export const useCategories = () => useQuery({ queryKey: ['categories'], queryFn: () => api<Category[]>('/categories'), staleTime: Infinity });

export function useCategoryNames() {
  const { data } = useCategories();
  return Object.fromEntries((data ?? []).map((c) => [c.id, c.name])) as Record<string, string>;
}

/** Current user's affiliate profile (null if never applied). Disabled for guests and admins. */
export function useMyAffiliate() {
  const user = useAuth((s) => s.user);
  return useQuery({
    queryKey: ['affiliate', 'me', user?.id],
    queryFn: async () => (await api<{ profile: AffiliateProfile | null }>('/affiliate/me')).profile,
    enabled: !!user && user.role !== 'ADMIN',
  });
}
