import { useEffect, useState } from 'react';
import type { DocumentItem } from '../api/client';

export const ANNOUNCEMENT_TTL_MS = 2 * 24 * 60 * 60 * 1000;

interface AnnouncementBarProps {
  latestDoc?: DocumentItem | null;
}

function isWithinTwoDays(doc: DocumentItem | null | undefined, now: number): boolean {
  if (!doc?.createdAt) return false;
  const createdMs = Date.parse(doc.createdAt);
  if (Number.isNaN(createdMs)) return false;
  const ageMs = now - createdMs;
  return ageMs >= -60_000 && ageMs < ANNOUNCEMENT_TTL_MS;
}

export function AnnouncementBar({ latestDoc }: AnnouncementBarProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    setNow(Date.now());

    if (!latestDoc?.createdAt) return;
    const createdMs = Date.parse(latestDoc.createdAt);
    if (Number.isNaN(createdMs)) return;

    const remainingMs = createdMs + ANNOUNCEMENT_TTL_MS - Date.now();
    if (remainingMs <= 0) {
      return;
    }

    const timeoutId = window.setTimeout(
      () => setNow(Date.now()),
      Math.min(remainingMs + 50, 2_147_483_647),
    );
    return () => window.clearTimeout(timeoutId);
  }, [latestDoc?.id, latestDoc?.createdAt]);

  if (!isWithinTwoDays(latestDoc, now)) {
    return null;
  }

  const docName =
    latestDoc?.originalName ||
    latestDoc?.fileName ||
    latestDoc?.filename ||
    latestDoc?.title ||
    'New document';

  return (
    <div className="ticker-wrap flex h-8 items-center overflow-hidden border-b border-blue-900/40 bg-[#050b18] text-slate-200">
      <div className="z-10 mx-2 flex shrink-0 items-center gap-1.5 rounded-full bg-blue-900 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-blue-300" />
        Latest
      </div>
      <div className="flex-1 overflow-hidden">
        <div className="ticker-track text-[11px] text-slate-300">
          <div className="flex items-center gap-6 whitespace-nowrap px-4">
            <span>
              New document <strong className="font-semibold text-blue-300">{docName}</strong> is ready — ask questions or inspect cited excerpts now.
            </span>
            <span className="opacity-40">•</span>
            <span>
              Knowledge Base updated: vector embeddings indexed and ready for hybrid search.
            </span>
            <span className="opacity-40">•</span>
          </div>
          <div className="flex items-center gap-6 whitespace-nowrap px-4" aria-hidden="true">
            <span>
              New document <strong className="font-semibold text-blue-300">{docName}</strong> is ready — ask questions or inspect cited excerpts now.
            </span>
            <span className="opacity-40">•</span>
            <span>
              Knowledge Base updated: vector embeddings indexed and ready for hybrid search.
            </span>
            <span className="opacity-40">•</span>
          </div>
        </div>
      </div>
    </div>
  );
}
