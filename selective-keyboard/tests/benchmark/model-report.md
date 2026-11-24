# Model training report

lr-2026-11-24

- Training examples: 14848 OOV words (2048 typos)
- Dev examples: 2994
- AUC train 0.9965 · dev 0.9947
- Expected calibration error (dev): 0.0393
- Thresholds: auto-correct ≥ 0.7, suggest ≥ 0.4
- Dev at threshold: {"tau":0.7000000000000004,"fixed":360,"wrongFix":17,"wrongChange":17,"missed":53,"utility":309}

## Learned weights (positive = evidence of a typo)

| Feature | Weight |
|---|---|
| typo_pattern | 1.9356 |
| strong_fix | 1.2988 |
| edit_close | 1.2208 |
| ctx_fit | 1.0151 |
| cand_freq | 0.7268 |
| lm_english | 0.7016 |
| known_misspelling | 0.6692 |
| ctx_right | 0.1654 |
| ctx_left | 0.0999 |
| possessive | 0 |
| ctx_english | -0.009 |
| slang | -0.0273 |
| name_cue | -0.1244 |
| short_word | -0.1743 |
| cap_start | -0.1866 |
| no_candidate | -0.2913 |
| cap_mid | -0.2994 |
| ambiguous | -0.6544 |
| name_gaz | -0.6737 |
| lex_es | -0.8798 |
| lm_foreign | -1.1646 |
| ctx_x_foreign | -3.0051 |
| lex_hi | -4.1615 |
| (bias) | -2.6017 |

## Calibration (dev)

| P(typo) bin | n | mean predicted | actual typo rate |
|---|---|---|---|
| 0-0.1 | 2321 | 0.016 | 0.001 |
| 0.1-0.2 | 134 | 0.138 | 0.030 |
| 0.2-0.3 | 46 | 0.235 | 0.152 |
| 0.3-0.4 | 24 | 0.353 | 0.250 |
| 0.4-0.5 | 21 | 0.434 | 0.333 |
| 0.5-0.6 | 16 | 0.553 | 0.313 |
| 0.6-0.7 | 38 | 0.660 | 0.579 |
| 0.7-0.8 | 141 | 0.766 | 0.894 |
| 0.8-0.9 | 215 | 0.842 | 0.995 |
| 0.9-1 | 38 | 0.923 | 0.974 |
