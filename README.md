# Fastest Bulk IBAN Checksum Validator in Node

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/yuyan5319-crypto/makefun-u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/yuyan5319-crypto/makefun-u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

Validates bulk IBAN candidates by the ISO 13616 mod-97 rule in pure
Node.js (`main.ts`, standard library only). It reads the single
`/input/<id>.in` file (or `$MAKEFUN_INPUT_DIR`) and writes one
`<CC> VALID` / `<CC> INVALID` answer per input line to
`/output/<id>.out` (or `$MAKEFUN_OUTPUT_DIR`), answering
`XX INVALID` when a line has fewer than two leading ASCII letters
after spaces are removed and the rest is upper-cased. A line is valid
when it is 15-34 characters, matches `/^[A-Z]{2}\d{2}[A-Z0-9]+$/`,
and the rearranged number (first four characters moved to the end,
letters read as 10-35) is 1 mod 97.

The implementation makes one pass over the raw input bytes, skipping
spaces and upper-casing a-z as bytes arrive, so no per-line strings
are built. The running remainder is reduced mod 97 only once it grows
past 4e13 (every intermediate stays exact in a double), lines known
to be invalid early are skipped with a native newline search, and
answers are written into a single preallocated buffer.
