import { apiError, getSupabase } from './client';

export interface Partner {
  userId: string;
  displayName: string;
}

/** Empty for anyone who is not a partner (RLS), which the UI treats as "not allowed in". */
export async function listPartners(): Promise<Partner[]> {
  const { data, error } = await getSupabase().from('partners').select('user_id, display_name');
  if (error) throw apiError('Could not load partners', error);
  return data.map((row) => ({ userId: row.user_id, displayName: row.display_name }));
}
