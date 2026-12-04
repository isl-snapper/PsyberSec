import { useCallback, useRef, useState } from 'react';
import { UploadCloud, FileIcon } from 'lucide-react';
import { clsx } from '@/lib/clsx';

interface DropZoneProps {
  onFileSelected: (file: File) => void;
  selectedFile: File | null;
  accent?: 'violet' | 'cyan';
  hint?: string;
}

// Shared drag-and-drop surface for BOTH file pages in this bundle — the
// mechanism (drag/drop + click-to-browse + pulse-on-drag-over) is
// identical, which is appropriate since both pages take "a file" as input;
// what differs per page is everything AROUND this component (illustration,
// accent, post-upload treatment).

export function DropZone({ onFileSelected, selectedFile, accent = 'violet', hint }: DropZoneProps) {
  const [dragActive, setDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragActive(false);
      const file = e.dataTransfer.files?.[0];
      if (file) onFileSelected(file);
    },
    [onFileSelected],
  );

  const accentClasses = accent === 'violet' ? 'text-violet-soft' : 'text-cyan-soft';

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragActive(true);
      }}
      onDragLeave={() => setDragActive(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      className={clsx(
        'relative flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-all duration-200',
        dragActive ? 'dropzone-active border-violet/60 bg-violet/[0.04]' : 'border-white/15 hover:border-white/30 hover:bg-white/[0.02]',
      )}
    >
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFileSelected(file);
        }}
      />
      {selectedFile ? (
        <>
          <FileIcon className={clsx('h-8 w-8', accentClasses)} />
          <div>
            <p className="font-display text-sm font-medium text-white/90">{selectedFile.name}</p>
            <p className="font-mono text-xs text-white/35">{(selectedFile.size / 1024).toFixed(1)} KB</p>
          </div>
        </>
      ) : (
        <>
          <UploadCloud className={clsx('h-8 w-8', accentClasses, 'opacity-70')} />
          <div>
            <p className="font-display text-sm font-medium text-white/80">Drop a file here, or click to browse</p>
            {hint && <p className="mt-1 font-mono text-xs text-white/30">{hint}</p>}
          </div>
        </>
      )}
    </div>
  );
}
