import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addNote, listNotesByPhoto, updateNote } from '../api/notes';
import { queryKeys } from './queryKeys';

export function useNotes(photoId: string) {
  const queryClient = useQueryClient();
  const key = queryKeys.notes(photoId);

  const notes = useQuery({
    queryKey: key,
    queryFn: () => listNotesByPhoto(photoId),
  });

  const add = useMutation({
    mutationFn: (content: string) => addNote(photoId, content),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key }),
  });

  const update = useMutation({
    mutationFn: ({ noteId, content }: { noteId: string; content: string }) => updateNote(noteId, content),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key }),
  });

  return { notes, add, update };
}
