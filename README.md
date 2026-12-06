# Correct My Typos, Not My Names

**Selective Autocorrection for Names and Code-Mixed Text on Mobile Keyboards**
Gauri Chabukswar · Stony Brook University · HCI course project

Phone autocorrect is a single global switch: when it's on, it rewrites names and Hinglish/Spanglish words; when it's off, real typos stay. This project builds a keyboard that makes the **correct-or-protect decision per word**. It fixes genuine typing slips and protects names and code-mixed words.

## Repository layout

| Path | Contents |
|---|---|
| [`selective-keyboard/`](selective-keyboard/) | The prototype (React + Vite): keyboard, decision engine, study mode, evaluation suite. See its [README](selective-keyboard/README.md). |
| [`selective-keyboard/docs/PHASE2_RESULTS.md`](selective-keyboard/docs/PHASE2_RESULTS.md) | Evaluation results (benchmark, ablation, end-to-end tests) |
| [`selective-keyboard/docs/ARCHITECTURE.md`](selective-keyboard/docs/ARCHITECTURE.md) | System design |
| [`selective-keyboard/docs/HOW_IT_WORKS.md`](selective-keyboard/docs/HOW_IT_WORKS.md) | Step-by-step walkthrough of one sentence through the engine |
| [`PHASE2_RESEARCH.md`](PHASE2_RESEARCH.md) | Literature review and Phase 2 plan |
| [`screenshots/`](screenshots/) | Screenshots of the app |

## Key results (held-out test, 787 real sentences)

| | Standard autocorrect | Selective (this project) |
|---|---|---|
| Words wrongly changed | 4,613 | **57** |
| Names kept | 17.5% | **97.5%** |
| Typos fixed | 91.3% | 83.5% |
| F1 | 26.1% | **86.3%** |

## Quick start

```bash
cd selective-keyboard
npm install
npm run dev        # open http://localhost:5173
```
