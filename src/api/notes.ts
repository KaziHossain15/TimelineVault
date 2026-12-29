import { apiError, getSupabase, requireUserId } from './client';
import type { Database } from './database.types';

type NoteRow = Database['public']['Tables']['notes']['Row'];

export interface Note {
  id: string;
  photoId: string;
  authorId: string;
  content: string;
  createdAt: string;
  updatedAt: string | null;
  updatedBy: string | null;
}

function toNote(row: NoteRow): Note {
  return {
    id: row.id,
    photoId: row.photo_id,
    authorId: row.author_id,
    content: row.content,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
  };
}

function requireContent(content: string): string {
  const trimmed = content.trim();
  if (!trimmed) throw new Error('A note cannot be empty.');
  return trimmed;
}

export async function listNotesByPhoto(photoId: string): Promise<Note[]> {
  const { data, error } = await getSupabase()
    .from('notes')
    .select('*')
    .eq('photo_id', photoId)
    .order('created_at', { ascending: true });
  if (error) throw apiError('Could not load notes', error);
  return data.map(toNote);
}

export async function addNote(photoId: string, content: string): Promise<Note> {
  const authorId = await requireUserId();
  const { data, error } = await getSupabase()
    .from('notes')
    .insert({ photo_id: photoId, author_id: authorId, content: requireContent(content) })
    .select('*')
    .single();
  if (error) throw apiError('Could not add the note', error);
  return toNote(data);
}

/** Either partner may edit any note; the database records the editor. */
export async function updateNote(noteId: string, content: string): Promise<Note> {
  const { data, error } = await getSupabase()
    .from('notes')
    .update({ content: requireContent(content) })
    .eq('id', noteId)
    .select('*')
    .single();
  if (error) throw apiError('Could not save the note', error);
  return toNote(data);
}
