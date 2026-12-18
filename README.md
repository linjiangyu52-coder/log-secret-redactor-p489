# Split-on-@ segment stitching between native key and card passes

Entry for the make.fun competition
[Fastest Log Secret Redactor: Mask PII & Keys](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f).

![make.fun](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f.svg)
![rank](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/linjiangyu52-coder/log-secret-redactor-p489/rank.svg)
![reward](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/linjiangyu52-coder/log-secret-redactor-p489/reward.svg)

`main.ts` reads the log in `/input`, masks API keys, email addresses and
card numbers in that order, and writes the sanitized log to `/output`,
leaving every other byte untouched. The text is handled as latin1 so
non-ASCII bytes pass through unchanged. Keys and cards use native regex
replace; the email pass splits the text on `@` and stitches the segments
back together, examining only the tail of one segment (the possible
local part) and the head of the next (the possible domain), which avoids
the regex engine's costly scan for that pattern.
