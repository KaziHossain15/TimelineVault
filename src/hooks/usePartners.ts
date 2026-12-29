import { useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { listPartners } from '../api/partners';

export const partnersKey = ['partners'] as const;

export function usePartners(enabled: boolean) {
  const query = useQuery({
    queryKey: partnersKey,
    queryFn: listPartners,
    enabled,
    staleTime: Infinity,
  });

  const nameOf = useCallback(
    (userId: string | null | undefined): string =>
      query.data?.find((partner) => partner.userId === userId)?.displayName ?? 'Someone',
    [query.data],
  );

  return { ...query, nameOf };
}
