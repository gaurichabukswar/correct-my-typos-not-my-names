# Prompt: 5-slide deck, white background (3-minute talk)

Copy everything below the line into your slide tool. Attach the screenshots from `presentation/assets/` when it asks for images.

---

Create a **5-slide, 16:9 presentation** for a **3-minute** graduate-level HCI course talk. Follow the content, numbers and layout below exactly. **Do not invent, round or change any number.**

## Hard requirements
1. **White background (#FFFFFF) on every slide.** No dark slides, no background images, no gradients.
2. The **project title appears on every slide**: large on slide 1, and as a small footer on slides 2–5.
   - Full title: **"Correct My Typos, Not My Names: Selective Autocorrection for Names and Code-Mixed Text on Mobile Keyboards"**
   - Footer text (bottom-left, 10 pt, grey): *Correct My Typos, Not My Names · Gauri Chabukswar · Stony Brook University*
   - Slide number bottom-right (10 pt, grey).
3. **No AI-generated images, illustrations, icons or stock "AI" visuals.** Use only the real app screenshots provided, plus simple shapes, tables, arrows and charts drawn from the numbers given.
4. A clean, professional, hand-made look: generous white space, one main idea per slide, about 45 words of body text per slide at most (tables and charts excluded).
5. Slide 3 contains a **video walkthrough** (a large placeholder for an embedded screen recording).

## Design system
- **Background:** pure white `#FFFFFF`. **Title text:** `#111111`. **Body text:** `#333333`. **Secondary text:** `#6B6B6B`. **Thin divider lines:** `#E5E5E5`.
- **Accent colours (use consistently; they match the app):**
  - Standard autocorrect = orange `#EB6834`
  - Autocorrect Off = blue `#2A78D6`
  - **Selective (ours) = green `#1BAF7A`**
  - Corrected = blue `#2B6FD6`; Suggested = amber `#C27C00`; Protected = green `#12895F`
- **Font:** Inter (or Helvetica Neue). Slide titles 34 pt bold, left-aligned, with a short 4 px green accent bar to their left. Body 18–20 pt. Table text 15–16 pt. Footer 10 pt.
- **Screenshots:** a 1 px `#E5E5E5` border and 12 px rounded corners; no heavy shadows.
- **Tables:** no vertical lines, light horizontal dividers, the "Selective (ours)" column in bold green.
- Citations: 9–10 pt grey, bottom of the slide, above the footer.

---

## Slide 1 — Title & the problem (≈30 s)
**Layout:** two columns. Left 55% text, right 45% picture.

**Left column:**
- Title (40 pt bold): **Correct My Typos, Not My Names**
- Subtitle (20 pt): Selective Autocorrection for Names and Code-Mixed Text on Mobile Keyboards
- Author (16 pt, grey): Gauri Chabukswar · Stony Brook University
- Thin divider
- **The problem** (18 pt): *Phone autocorrect is one global switch. ON rewrites names and Hinglish/Spanglish words; OFF leaves real typos in.*
- Two stat callouts (number 32 pt bold in colour, label 14 pt below):
  - **41%** (orange) — of baby names in England & Wales are flagged as errors by a standard dictionary
  - **5 of 11** (orange) — words wrongly changed in one ordinary message by standard autocorrect

**Right column (the introduction picture):** the two real phone screenshots side by side, same height:
- `phone-standard.png`, with the label above it: **Standard autocorrect** (orange pill)
- `phone-selective.png`, with the label above it: **Selective (ours)** (green pill)
- Caption below (13 pt, grey): *Typed: "hey Rohan kal ka plan kya hai yaar, I am so tierd" — Standard: Roman, kale, ma, hair, year · Ours: names & Hinglish kept, "tierd" → "tired"*

Citation: *I Am Not A Typo campaign (2024)*

---

## Slide 2 — How it works (≈40 s)
**Title:** How it works: a per-word decision

**Top: a horizontal pipeline of 4 rounded boxes connected by arrows** (white boxes, 1 px grey border, bold heading, 13 pt detail):
1. **Typed word**
2. **Evidence (23 clues):** finger-slip pattern · known misspellings · fit with neighbouring words · capital letters · names & contacts · your learned words · real Hinglish/Spanish usage · words before *and* after
3. **Learned model → P(typo)**: logistic regression trained on ~15k real examples
4. **Three-tier action** (three coloured chips stacked):
   - **≥ 70% → Autocorrect** (blue)
   - **40–70% → Suggest**: soft underline, one tap (amber)
   - **< 40% → Keep as typed** (green)

**Bottom left (60%): "Built from real data"**, a 2×3 grid of small number tiles (number 22 pt bold, label 12 pt):
- **11.6k** Hinglish words learned from real tweets (L3Cube-HingLID)
- **12k** first names (US + Indian)
- **2.6k** common English misspellings (Wikipedia)
- **89.7k** word pairs for context (Google Web 1T)
- **64k** word dictionary (incl. UK spellings, festivals, places, apps)
- **0.995** model AUC · calibration error **0.039**

**Bottom right (40%):** screenshot `keyboard-decision-log.png`, cropped to the **phone + Decision log panel**, with a small caption: *Every decision is explainable: the "Why?" panel shows P(typo) and the clues.*

**Also add a small grey note under the pipeline:** *Contacts, words you taught it, and chat slang are never changed. Offensive words are never offered as corrections.*

---

## Slide 3 — Walkthrough video (≈55 s)
**Title:** Walkthrough

- A large **16:9 video placeholder** (about 80% of the slide width), centred, 1 px grey border, rounded corners, labelled "Screen recording, 60 s".
- Under the video, **five numbered step chips** in one row (13 pt):
  **① Standard rewrites names → ② Selective keeps them and fixes the typo → ③ Uncertain word: one-tap suggestion → ④ "Keep" teaches the keyboard → ⑤ Side-by-side comparison**

---

## Slide 4 — Evaluation: accuracy (≈30 s)
**Title:** Results: far fewer wrong changes, typos still fixed

**Left (55%): horizontal bar chart** titled *Words wrongly changed, held-out test (787 real sentences)*. Bars, with values printed at the end of each bar:
- Standard autocorrect: **4,613** (orange)
- Our Phase 1 rules: **142** (light grey)
- **Selective (ours): 57** (green)
Under the chart (14 pt bold green): **98.8% fewer wrong changes than standard autocorrect**

**Right (45%): comparison table** (title: *Held-out test set, never used for tuning*):

| | Standard | **Selective (ours)** |
|---|---|---|
| Typos fixed | 91.3% | **83.5%** |
| Names kept | 17.5% | **97.5%** |
| Hinglish words kept | 16.8% | **99.5%** |
| Spanish words kept | 18.4% | **93.7%** |
| F1 score | 26.1% | **86.3%** |

**Bottom strip (one line, 15 pt):** *End-to-end in the real app: **95%** of messages come out fully correct with ours vs **20%** with standard autocorrect (160 + 100 hand-written test messages).*

Citation line: *Test data: L3Cube-HingLID tweets, EnronMobile messages · 921 typos · 5,546 intentional words · held-out names and misspellings*

---

## Slide 5 — HCI validation & next steps (≈25 s)
**Title:** Validation: GOMS task time and usability heuristics

**Left half: "GOMS: Keystroke-Level Model"**
- Operator line (13 pt): **K = 0.28 s** tap · **P = 1.10 s** point · **M = 1.35 s** think *(Card, Moran & Newell)*
- One sentence: *Fixing one wrong word = M + P + K + P + K = **4.11 s***
- Table: *Predicted time to send one message (61 characters)*

| | Off | Standard | **Selective** |
|---|---|---|---|
| Fixes needed | 1.17 | 5.96 | **0.27** |
| Total time | 21.90 s | 41.60 s | **18.18 s** |
| Speed | 32.4 WPM | 17.0 WPM | **39.0 WPM** |

- Callout (16 pt bold green): **56% faster than standard autocorrect**

**Right half: "Nielsen's usability heuristics"**, five rows, each with a small green check mark:
- **Error prevention:** names & code-mixed words protected (4,613 → 57)
- **User control & freedom:** one-tap undo or "Keep"
- **Visibility of system status:** colour-coded underlines
- **Recognition over recall:** a suggestion bar shows the fix
- **Error recovery:** a 4.11 s one-tap repair instead of retyping

**Bottom strip (thin divider above), "Next steps":** *Online version for phones · real-typing sessions · research paper*

Citations: *Card, Moran & Newell (1980) · Nielsen (1994) · Horvitz (1999), mixed-initiative interfaces*
