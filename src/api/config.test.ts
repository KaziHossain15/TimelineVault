import { describe, expect, it } from 'vitest';
import { projectOrigin } from './config';

describe('projectOrigin', () => {
  it('keeps a bare project URL', () => {
    expect(projectOrigin('https://abcd.supabase.co')).toBe('https://abcd.supabase.co');
  });

  it('strips the REST API path people often copy from the dashboard', () => {
    expect(projectOrigin('https://abcd.supabase.co/rest/v1')).toBe('https://abcd.supabase.co');
    expect(projectOrigin('https://abcd.supabase.co/rest/v1/')).toBe('https://abcd.supabase.co');
  });
});
