#!/usr/bin/env node
// Verifies that anonymous visitors and a third, non-partner account can't read or write anything.
//
// Usage:
//   RLS_TEST_EMAIL=outsider@example.com RLS_TEST_PASSWORD=... npm run check:rls
//
// Create the outsider in Supabase (Authentication -> Users -> Add user) and do NOT add it to
// public.partners. Supabase URL and anon key are read from .env.local.
import { existsSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

if (existsSync('.env.local')) process.loadEnvFile('.env.local');

const url = process.env.VITE_SUPABASE_URL;
const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
const email = process.env.RLS_TEST_EMAIL;
const password = process.env.RLS_TEST_PASSWORD;

if (!url || !anonKey) {
  console.error('Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY (run scripts/setup.sh first).');
  process.exit(2);
}
if (!email || !password) {
  console.error('Set RLS_TEST_EMAIL and RLS_TEST_PASSWORD for a third account that is NOT a partner.');
  process.exit(2);
}

const NIL_UUID = '00000000-0000-0000-0000-000000000000';
const TABLES = ['photos', 'notes', 'partners'];
let failures = 0;

function report(ok, label, detail = '') {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  (${detail})` : ''}`);
}

function newClient() {
  return createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function checkReads(client, who) {
  for (const table of TABLES) {
    const { data, error } = await client.from(table).select('*').limit(5);
    report(Boolean(error) || data.length === 0, `${who}: cannot read ${table}`, error?.message ?? `${data.length} rows`);
  }
}

async function checkWrites(client, who, userId) {
  const photo = await client
    .from('photos')
    .insert({ storage_path: `rls-check/${Date.now()}.jpg`, captured_at: new Date().toISOString(), uploaded_by: userId ?? NIL_UUID })
    .select();
  report(Boolean(photo.error), `${who}: cannot insert photos`, photo.error?.message ?? 'insert succeeded');

  const note = await client
    .from('notes')
    .insert({ photo_id: NIL_UUID, author_id: userId ?? NIL_UUID, content: 'rls check' })
    .select();
  report(
    note.error?.code === '42501',
    `${who}: cannot insert notes (blocked by policy)`,
    note.error ? `${note.error.code} ${note.error.message}` : 'insert succeeded',
  );

  const updated = await client.from('photos').update({ location_label: 'rls check' }).neq('id', NIL_UUID).select();
  report(Boolean(updated.error) || updated.data.length === 0, `${who}: cannot update photos`, updated.error?.message ?? `${updated.data.length} rows`);

  const deleted = await client.from('photos').delete().neq('id', NIL_UUID).select();
  report(Boolean(deleted.error) || deleted.data.length === 0, `${who}: cannot delete photos`, deleted.error?.message ?? `${deleted.data.length} rows`);

  const partner = await client.from('partners').insert({ user_id: userId ?? NIL_UUID, display_name: 'intruder' }).select();
  report(Boolean(partner.error), `${who}: cannot add itself to partners`, partner.error?.message ?? 'insert succeeded');
}

async function checkStorage(client, who) {
  const listed = await client.storage.from('timeline').list('photos', { limit: 5 });
  report(Boolean(listed.error) || listed.data.length === 0, `${who}: cannot list timeline bucket`, listed.error?.message ?? `${listed.data.length} objects`);

  const upload = await client.storage
    .from('timeline')
    .upload(`photos/rls-check-${Date.now()}.jpg`, new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xd9])], { type: 'image/jpeg' }), {
      contentType: 'image/jpeg',
    });
  report(Boolean(upload.error), `${who}: cannot upload to timeline bucket`, upload.error?.message ?? 'upload succeeded');
}

console.log('Anonymous visitor');
const anon = newClient();
await checkReads(anon, 'anon');
await checkWrites(anon, 'anon', null);
await checkStorage(anon, 'anon');

console.log('\nThird (non-partner) account');
const outsider = newClient();
const signIn = await outsider.auth.signInWithPassword({ email, password });
if (signIn.error) {
  console.error(`Could not sign in as ${email}: ${signIn.error.message}`);
  process.exit(2);
}
const { data: isPartner } = await outsider.rpc('is_partner');
if (isPartner === true) {
  console.error(`${email} is listed in public.partners; use an account that is not a partner.`);
  process.exit(2);
}
report(isPartner === false, 'outsider: is_partner() is false', String(isPartner));
await checkReads(outsider, 'outsider');
await checkWrites(outsider, 'outsider', signIn.data.user.id);
await checkStorage(outsider, 'outsider');
await outsider.auth.signOut();

console.log(failures === 0 ? '\nAll access checks passed.' : `\n${failures} access check(s) FAILED.`);
process.exit(failures === 0 ? 0 : 1);
