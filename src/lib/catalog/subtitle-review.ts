import statusIndex from './subtitle-status.json' with { type: 'json' };
import { canonicalSlug } from './identity.ts';

// Server-only: the audit index is ~150 KB and must not reach the browser.

export type SubtitleStatus =
  | 'VERIFIED'
  | 'NEEDS_REVIEW'
  | 'DRAFT_TRANSLATION'
  | 'MISSING_ENGLISH_SOURCE'
  | 'MISSING_MONGOLIAN';

export type SubtitleAuditEntry = {
  status: 'NEEDS_REVIEW' | 'DRAFT_TRANSLATION';
  origin: 'human' | 'machine';
  source: string;
  coverage: 'full' | 'partial';
  cues: number;
  issues: Record<string, number>;
};

export const SUBTITLE_STATUS_TEXT: Record<SubtitleStatus, { label: string; detail: string }> = {
  VERIFIED: {
    label: 'Шалгагдсан монгол хадмал',
    detail: 'Админ кинотой тулгаж шалгасан.',
  },
  NEEDS_REVIEW: {
    label: 'Монгол хадмал — шалгах шаардлагатай',
    detail: 'Хүний орчуулга эсвэл засвар хэрэгтэй файл; хараахан шалгаагүй.',
  },
  DRAFT_TRANSLATION: {
    label: 'Машин орчуулгын ноорог',
    detail: 'Англи хадмалаас автоматаар орчуулсан; алдаа байж болно.',
  },
  MISSING_ENGLISH_SOURCE: {
    label: 'Англи эх хадмал алга',
    detail: 'Энэ киноны англи хадмал олдоогүй.',
  },
  MISSING_MONGOLIAN: {
    label: 'Монгол хадмал алга',
    detail: 'Энэ кинонд монгол хадмал одоогоор байхгүй.',
  },
};

const INDEX = statusIndex as Record<string, SubtitleAuditEntry>;

export function subtitleAudit(slug: string): SubtitleAuditEntry | null {
  return INDEX[canonicalSlug(slug)] ?? INDEX[slug] ?? null;
}

/** Audit status, replaced by an admin decision when one exists. */
export function subtitleStatus(slug: string, review?: { status?: string } | null): SubtitleStatus {
  const audit = subtitleAudit(slug);
  if (!audit) return 'MISSING_MONGOLIAN';
  const decided = review?.status;
  return decided === 'VERIFIED' || decided === 'NEEDS_REVIEW' || decided === 'DRAFT_TRANSLATION'
    ? decided
    : audit.status;
}

export function subtitleAuditEntries(): [string, SubtitleAuditEntry][] {
  return Object.entries(INDEX);
}
