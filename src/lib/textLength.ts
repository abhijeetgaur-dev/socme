import { PlatformId } from '@/types';

const URL_PATTERN = /https?:\/\/[^\s]+/gi;
const URL_LENGTH = 23; // X and Mastodon count every link as 23 characters

const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' });

function graphemes(text: string): string[] {
  return Array.from(segmenter.segment(text), (s) => s.segment);
}

function isSingleWeight(cp: number): boolean {
  return (
    cp <= 0x10ff ||
    (cp >= 0x2000 && cp <= 0x200d) ||
    (cp >= 0x2010 && cp <= 0x201f) ||
    (cp >= 0x2032 && cp <= 0x2037)
  );
}

// X's weighted count: emoji are 2 each, CJK and most symbols 2, Latin 1.
function xWeight(text: string): number {
  return graphemes(text.normalize('NFC')).reduce((sum, g) => {
    if (/\p{Emoji_Presentation}|\p{Extended_Pictographic}️/u.test(g)) return sum + 2;
    return sum + Array.from(g).reduce((n, c) => n + (isSingleWeight(c.codePointAt(0)!) ? 1 : 2), 0);
  }, 0);
}

/** Length of `text` the way `platform` counts it. */
export function countChars(platform: PlatformId, text: string): number {
  if (platform === 'linkedin') return text.length;
  if (platform === 'bluesky') return graphemes(text).length;

  const links = text.match(URL_PATTERN)?.length ?? 0;
  const rest = text.replace(URL_PATTERN, '');
  return links * URL_LENGTH + (platform === 'twitter' ? xWeight(rest) : graphemes(rest).length);
}

export function containsUrl(text: string): boolean {
  return /https?:\/\/\S+|\b[a-z0-9-]+\.(com|org|net|io|dev|ai|co|app)\b/i.test(text);
}

/** A platform's own text if one was written, otherwise the shared text. */
export function textFor(
  platform: PlatformId,
  text: string,
  overrides: Partial<Record<PlatformId, string>> = {}
): string {
  const override = overrides[platform];
  return override?.trim() ? override : text;
}
