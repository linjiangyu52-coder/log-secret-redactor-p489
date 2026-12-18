// Log secret redactor: mask API keys, emails and card numbers, in that
// order, leaving every other byte untouched.
//
// The file is read as latin1, so one character is one byte and non-ASCII
// UTF-8 sequences pass through unchanged. Keys and cards use native
// regex replace (the card pattern spells out its sixteen digits, which
// V8 scans faster than the {4} form). Emails are the expensive pattern
// for the regex engine, so that pass instead splits the text on '@'
// and stitches the segments back together: the tail of one segment is
// the only possible local part for the '@' after it, and the head of
// the next segment is the only possible domain, so each segment is
// examined once at its two ends and the middle is never scanned.

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

// Character classes of the email pattern, as lookup tables.
const LOCAL = new Uint8Array(256); // [A-Za-z0-9._%+-]
const DOMAIN = new Uint8Array(256); // [A-Za-z0-9.-]
const ALPHA = new Uint8Array(256); // [A-Za-z]
for (let c = 0; c < 256; c++) {
  const alnum =
    (c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122);
  LOCAL[c] = alnum || c === 46 || c === 95 || c === 37 || c === 43 || c === 45 ? 1 : 0;
  DOMAIN[c] = alnum || c === 46 || c === 45 ? 1 : 0;
  ALPHA[c] = (c >= 65 && c <= 90) || (c >= 97 && c <= 122) ? 1 : 0;
}

// Replace every /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/ match
// with '[EMAIL]', with the regex's leftmost, greedy reading.
function maskEmails(text: string): string {
  const segments = text.split('@');
  if (segments.length === 1) return text;
  let out = '';
  // Text since the last emitted point, containing no '@'. Its tail is
  // the local-part candidate for the next '@'.
  let pending = segments[0];
  for (let i = 1; i < segments.length; i++) {
    const next = segments[i];
    let localStart = pending.length;
    while (localStart > 0 && LOCAL[pending.charCodeAt(localStart - 1)]) {
      localStart--;
    }
    let matchEnd = -1;
    if (localStart < pending.length) {
      // Domain characters at the head of the next segment.
      let domainEnd = 0;
      while (domainEnd < next.length && DOMAIN[next.charCodeAt(domainEnd)]) {
        domainEnd++;
      }
      // The regex's greedy domain backtracks to the rightmost dot that
      // still leaves at least one domain character before it and at
      // least two letters after it; the letters run as far as they go.
      for (let dot = domainEnd - 1; dot >= 1; dot--) {
        if (next.charCodeAt(dot) !== 46) continue;
        let tldEnd = dot + 1;
        while (tldEnd < domainEnd && ALPHA[next.charCodeAt(tldEnd)]) tldEnd++;
        if (tldEnd - dot - 1 >= 2) {
          matchEnd = tldEnd;
          break;
        }
      }
    }
    if (matchEnd >= 0) {
      out += pending.slice(0, localStart) + '[EMAIL]';
      pending = next.slice(matchEnd);
    } else {
      // No match at this '@': it is literal text, and the next segment
      // becomes the pending text for the following '@'.
      out += pending + '@';
      pending = next;
    }
  }
  return out + pending;
}

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir)[0];
const text = readFileSync(inDir + '/' + name, 'latin1');
const masked = maskEmails(
  text.replace(/(?:sk|pk|mfk)_[A-Za-z0-9_-]{12,}/g, '[KEY]'),
).replace(
  /\b\d\d\d\d[- ]?\d\d\d\d[- ]?\d\d\d\d[- ]?\d\d\d\d\b/g,
  '[CARD]',
);
writeFileSync(outDir + '/' + name.replace(/\.in$/, '.out'), masked, 'latin1');
