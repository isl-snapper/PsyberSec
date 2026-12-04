import { useState } from 'react';
import { Tag } from 'lucide-react';

// A single metadata field rendered as a "tag chip" — this is the thing
// that visually peels/flies away (tag-peel-away keyframe) when the user
// strips metadata, making the abstract "removing hidden data" action
// concrete and watchable.

export function MetadataTagChip({ label, value, peeling }: { label: string; value: string; peeling: boolean }) {
  const [peelVector] = useState(() => ({
    x: (Math.random() - 0.5) * 100,
    y: -40 - Math.random() * 60,
    rot: (Math.random() - 0.5) * 50,
  }));

  return (
    <div
      className={peeling ? 'tag-peel' : ''}
      style={
        peeling
          ? ({ '--peel-x': `${peelVector.x}px`, '--peel-y': `${peelVector.y}px`, '--peel-rot': `${peelVector.rot}deg` } as React.CSSProperties)
          : undefined
      }
    >
      <div className="flex items-center gap-2.5 rounded-lg border border-magenta/20 bg-magenta/[0.05] px-3 py-2">
        <Tag className="h-3.5 w-3.5 shrink-0 text-magenta-soft" />
        <div className="min-w-0">
          <p className="font-mono text-[0.62rem] uppercase tracking-wider text-white/35">{label}</p>
          <p className="truncate text-xs text-white/80">{value}</p>
        </div>
      </div>
    </div>
  );
}
