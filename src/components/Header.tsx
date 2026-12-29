import ThemeToggle from './ThemeToggle';
import { HeartIcon, SignOutIcon, UploadIcon } from './icons';
import { Button } from './ui';

export default function Header({
  partnerName,
  onReplay,
  onUpload,
  onSignOut,
}: {
  partnerName: string;
  onReplay: () => void;
  onUpload: () => void;
  onSignOut: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3 sm:px-6">
        <div className="mr-auto min-w-0">
          <h1 className="truncate font-display text-xl sm:text-2xl">Timeline Vault</h1>
          <p className="truncate text-xs text-ink-muted">Hi, {partnerName}</p>
        </div>
        <Button variant="ghost" className="!px-2.5" onClick={onReplay} aria-label="Replay Valentine’s card" title="Replay Valentine’s card">
          <HeartIcon />
        </Button>
        <ThemeToggle />
        <Button variant="primary" onClick={onUpload}>
          <UploadIcon className="size-4" />
          <span className="hidden sm:inline">Upload</span>
        </Button>
        <Button variant="ghost" className="!px-2.5" onClick={onSignOut} aria-label="Sign out" title="Sign out">
          <SignOutIcon />
        </Button>
      </div>
    </header>
  );
}
