import { Suspense, lazy, useCallback, useState } from 'react';
import { ConfigError, getConfig, type VaultConfig } from './api/config';
import Header from './components/Header';
import LoginScreen from './components/LoginScreen';
import PhraseGate from './components/PhraseGate';
import TimelineFeed from './components/TimelineFeed';
import ValentineOpener from './components/ValentineOpener';
import { Button, CenteredCard, ErrorText, Spinner } from './components/ui';
import { useAuth } from './hooks/useAuth';
import { usePartners } from './hooks/usePartners';
import { PHRASE_SESSION_KEY } from './lib/phrase';
import { INTRO_SESSION_KEY, readFlag, writeFlag } from './lib/session';

const UploadModal = lazy(() => import('./components/UploadModal'));

function loadConfig(): { config: VaultConfig } | { error: string } {
  try {
    return { config: getConfig() };
  } catch (error) {
    return { error: error instanceof ConfigError ? error.message : String(error) };
  }
}

export default function App() {
  const [loaded] = useState(loadConfig);
  if ('error' in loaded) {
    return (
      <CenteredCard>
        <h1 className="mb-2 font-display text-2xl">Vault isn’t set up yet</h1>
        <ErrorText>{loaded.error}</ErrorText>
      </CenteredCard>
    );
  }
  return <Vault phraseHash={loaded.config.phraseHash} />;
}

function FullScreenSpinner({ label }: { label: string }) {
  return (
    <main className="flex min-h-screen items-center justify-center">
      <Spinner label={label} />
    </main>
  );
}

function Vault({ phraseHash }: { phraseHash: string }) {
  const { state, signIn, signOut } = useAuth();
  const signedIn = state.status === 'signedIn';
  const partners = usePartners(signedIn);
  const [phraseOk, setPhraseOk] = useState(() => readFlag(PHRASE_SESSION_KEY));
  const [showOpener, setShowOpener] = useState(() => !readFlag(INTRO_SESSION_KEY));
  const [uploadOpen, setUploadOpen] = useState(false);

  const handleSignOut = useCallback(() => {
    setPhraseOk(false);
    setUploadOpen(false);
    void signOut();
  }, [signOut]);

  const unlock = useCallback(() => {
    writeFlag(PHRASE_SESSION_KEY, true);
    setPhraseOk(true);
  }, []);

  const enterVault = useCallback(() => {
    writeFlag(INTRO_SESSION_KEY, true);
    setShowOpener(false);
  }, []);

  if (state.status === 'loading') return <FullScreenSpinner label="Opening the vault" />;
  if (state.status === 'error') {
    return (
      <CenteredCard>
        <ErrorText>{state.message}</ErrorText>
      </CenteredCard>
    );
  }
  if (state.status === 'signedOut') return <LoginScreen onSignIn={signIn} />;

  if (partners.isPending) return <FullScreenSpinner label="Checking access" />;
  if (partners.isError) {
    return (
      <CenteredCard>
        <ErrorText>{partners.error.message}</ErrorText>
        <div className="mt-4 flex gap-2">
          <Button variant="primary" onClick={() => void partners.refetch()}>
            Try again
          </Button>
          <Button onClick={handleSignOut}>Sign out</Button>
        </div>
      </CenteredCard>
    );
  }

  const userId = state.session.user.id;
  if (!partners.data.some((partner) => partner.userId === userId)) {
    return (
      <CenteredCard>
        <h1 className="mb-2 font-display text-2xl">This vault is private</h1>
        <p className="mb-4 text-sm text-ink-muted">This account isn’t one of the two partners.</p>
        <Button onClick={handleSignOut}>Sign out</Button>
      </CenteredCard>
    );
  }

  if (!phraseOk) return <PhraseGate phraseHash={phraseHash} onUnlock={unlock} onSignOut={handleSignOut} />;

  return (
    <>
      <Header
        partnerName={partners.nameOf(userId)}
        onReplay={() => setShowOpener(true)}
        onUpload={() => setUploadOpen(true)}
        onSignOut={handleSignOut}
      />
      <TimelineFeed nameOf={partners.nameOf} onUpload={() => setUploadOpen(true)} />
      {uploadOpen && (
        <Suspense fallback={null}>
          <UploadModal onClose={() => setUploadOpen(false)} />
        </Suspense>
      )}
      {showOpener && <ValentineOpener onEnter={enterVault} />}
    </>
  );
}
