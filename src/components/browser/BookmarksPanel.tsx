import { ExternalLink, Trash2, X } from 'lucide-react';
import { useBrowserStore } from '@/lib/browser-store';

interface BookmarksPanelProps {
  onClose: () => void;
  onOpenUrl: (url: string) => void;
}

export function BookmarksPanel({ onClose, onOpenUrl }: BookmarksPanelProps) {
  const bookmarks = useBrowserStore((state) => state.bookmarks);
  const removeBookmark = useBrowserStore((state) => state.removeBookmark);

  return (
    <div className="absolute right-3 top-2 z-20 w-80 rounded-md border border-white/10 bg-[#080712] shadow-xl">
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
        <span className="font-mono text-xs tracking-wide text-white/70">BOOKMARKS</span>
        <button type="button" onClick={onClose} className="rounded p-1 text-white/50 hover:bg-white/10">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="max-h-80 overflow-y-auto">
        {bookmarks.length === 0 && (
          <p className="px-3 py-6 text-center font-mono text-xs text-white/40">No bookmarks yet.</p>
        )}
        {bookmarks.map((bookmark) => (
          <div
            key={bookmark.id}
            className="flex items-center justify-between gap-2 border-b border-white/5 px-3 py-2 hover:bg-white/5"
          >
            <button
              type="button"
              onClick={() => onOpenUrl(bookmark.url)}
              className="flex min-w-0 flex-1 items-center gap-2 text-left"
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-cyan" />
              <span className="truncate font-mono text-xs text-white/80">{bookmark.title}</span>
            </button>
            <button
              type="button"
              onClick={() => removeBookmark(bookmark.id)}
              className="shrink-0 rounded p-1 text-white/40 hover:bg-danger/20 hover:text-danger"
              aria-label="Remove bookmark"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
