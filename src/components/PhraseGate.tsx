import { useState, type FormEvent } from 'react';
import { phraseMatches } from '../lib/phrase';
import { Button, CenteredCard, ErrorText, inputClass } from './ui';

export default function PhraseGate({
  phraseHash,
  onUnlock,
  onSignOut,
}: {
  phraseHash: string;
  onUnlock: () => void;
  onSignOut: () => void;
}) {
  const [phrase, setPhrase] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    const ok = await phraseMatches(phrase, phraseHash);
    setBusy(false);
    if (ok) {
      onUnlock();
    } else {
      setError('That’s not our phrase. Try again.');
      setPhrase('');
    }
  }

  return (
    <CenteredCard>
      <h1 className="text-center font-display text-2xl">Our secret phrase</h1>
      <p className="mt-1 mb-6 text-center text-sm text-ink-muted">Say the magic words to open the vault.</p>
      <form onSubmit={submit} className="space-y-3">
        <input
          type="password"
          autoComplete="off"
          autoFocus
          aria-label="Secret phrase"
          value={phrase}
          onChange={(event) => {
            setPhrase(event.target.value);
            setError('');
          }}
          className={inputClass}
        />
        <ErrorText>{error}</ErrorText>
        <Button type="submit" variant="primary" className="w-full" disabled={busy || !phrase.trim()}>
          Unlock
        </Button>
      </form>
      <button type="button" onClick={onSignOut} className="mx-auto mt-4 block text-xs text-ink-muted hover:text-ink">
        Sign out
      </button>
    </CenteredCard>
  );
}
