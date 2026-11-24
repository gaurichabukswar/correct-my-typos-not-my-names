# Phase 2 Research & Brainstorm
## *Correct My Typos, Not My Names*: Selective Autocorrection for Names and Code-Mixed Text

> Purpose: a reference document for planning Phase 2. It covers why the problem matters, what the literature says, where Phase 1 falls short of a graduate-level project, a menu of Phase 2 enhancements, and a recommended scope.
> Compiled 2026-11-23 from web research. Most paper details come from abstracts, author pages and search excerpts, not full-text reading. Items marked ⚠️ should be checked against the original PDF before citing them in the paper.

---

## 0. TL;DR

- **The problem is real and documented.** The UK *I Am Not A Typo* campaign found that about **41% of names given to babies in England and Wales** are flagged as errors by a major English dictionary, most of them African or Asian names [1]. Autocorrect failures measurably increase **frustration, mental and physical demand** [6], and fixing a wrong autocorrection takes **about 5.5 s on average** [6].
- **The research gap is clear.** Autocorrect HCI research (Banovic, Alharbi & Stuerzlinger, Weir, Arif) assumes monolingual English typing. Code-mixed NLP research (LinCE, GLUECoS, L3Cube) builds offline models and does not study the keyboard interaction. **I found no keyboard user study that combines selective, per-word correction with names and code-mixed text.** That gap is our contribution.
- **What Phase 1 has:** a working phone-style prototype, a rule-based per-word decision engine, a study harness and a small offline test.
- **What Phase 2 needs to look like graduate-level work:**
  1. A **principled, calibrated model** with learned weights instead of hand-tuned ones, plus an ablation study.
  2. **Interaction techniques** grounded in the literature: three-tier "auto / suggest / protect" decisions, smart undo, and re-deciding a word using the words typed after it.
  3. A **rigorous evaluation**: a benchmark built from real code-mixed corpora, a pre-registered within-subjects study with standard text-entry metrics, a validated trust scale and proper statistics.
  4. **Professional engineering and deliverables**: tests, deployment, architecture documentation, a paper in ACM format, and a demo video.

---

## 1. Where Phase 1 stands (honest gap analysis)

| Area | Phase 1 (done) | Gap vs. graduate-level |
|---|---|---|
| Decision model | Hand-tuned additive weights over about 12 signals | Weights not learned or calibrated; no probabilistic interpretation; no ablation |
| Language ID | Character-trigram model trained on about 600 lexicon words | Tiny training data; real corpora exist (L3Cube HingLID: about 45k sentences [9]; LinCE [10]) |
| Typing model | Edit distance with keyboard-adjacency costs | Ignores *where* the finger actually touched; touch models are standard in the field [3][17] |
| Context | Left context only (previous six words) | Words typed *after* a word often settle the question (e.g. "Tanmay **kal** class…") |
| Interaction | Binary decision: correct or keep | No middle ground for uncertain words; Alharbi & Stuerzlinger suggest a confidence display [6]; mixed-initiative principles [12] |
| Spelling variants | "nahi", "nhi" and "nahin" are separate words | Romanized Hindi has heavy spelling variation; normalization research exists [13][14] |
| Evaluation | 262 synthetic typos plus about 100 held-out words | No real code-mixed test corpus; no precision/recall/F1 or calibration; no comparison against published baselines |
| Study | 3 conditions, custom 5-item Likert scale | Need validated instruments (trust scale [15], NASA-TLX, SUS), standard error metrics (total error rate [11]), power planning and statistics (ART/LMM [16]) |
| Engineering | Vite/React with localStorage | No unit tests, CI or deployment; study data stays on one device |

---

## 2. Why this matters (motivation for the paper's introduction)

### 2.1 Names
- **I Am Not A Typo (IANAT), UK, 2024:**
  - About 41% of baby names in England and Wales were flagged as errors by Microsoft's English (UK) dictionary, most of them African or Asian names [1].
  - In their own testing: 39% of girls' names and 46% of boys' names flagged [1].
  - Examples: *Dhruti* → "Dirty" or "Dorito"; *Savan* → "Satan"; Irish names (*Siobhan*, *Niamh*) and Welsh names (*Seren*, *Osian*) also affected [1].
  - The campaign frames this as **bias**, with emotional harm (being "mocked" for a non-English name).
- **Why this matters for HCI:** this is an *equity* problem, not only an efficiency problem. It also fits the CHI "values and inclusion" track.

### 2.2 Code-mixing
- **Hinglish is mainstream online:** L3Cube's HingCorpus holds 52.93M romanized Hinglish sentences scraped from Twitter alone [9].
- **Commercial keyboards have only partial answers:** Gboard has a "Hinglish" mode that suggests Hindi and English words [19], but the user must enable a language mode. Our approach is automatic and decides per word.
- **Spanish–English:** Pew reports that 36% of US Hispanics are bilingual, and 42% of those aged 18–29 [20] ⚠️ (survey data from 2013). Code-switching between the two is common, though Pew doesn't measure it directly.

### 2.3 The cost of autocorrect errors
- **Effect on users:** autocorrect failures raise frustration and workload, and fixing one takes about 5.5 s [6].
- **Defensive behaviour:** users slow down to avoid costly errors [4][5].
- **Speed and usage:** in 37,370 people, autocorrect use correlated with faster typing (average 36.2 WPM, 2.3% uncorrected errors) [2].
- **The resulting dilemma:** autocorrect helps speed, but failures are expensive. This is exactly the "global on/off" trade-off in our abstract.

### 2.4 Industry is moving the same way, but at sentence level and on a server
- **iOS 17:** autocorrected words are underlined so a tap can undo them. Users report the underlines as distracting [18]. This is a design data point for our "soft" visual design.
- **Gboard "Proofread":** an LLM on a server fixes a whole sentence in one tap [21]. It is post-hoc and sentence-level; ours is per-word and in the moment.

---

## 3. Related work map

| Theme | Key work | What we take from it |
|---|---|---|
| Autocorrect cost and frustration | Alharbi & Stuerzlinger, *Auto-Cucumber*, GI 2022 [6]; Banovic et al. CHI 2017, MobileHCI 2019 [4][5] | Measure frustration and workload, not only speed; correction time ≈ 5.5 s; the confidence-display idea |
| Large-scale typing behaviour | Palin et al., MobileHCI 2019, 37k volunteers [2] | Baseline numbers; public dataset for typo modelling |
| Typing in the wild | Komninos et al. MobileHCI 2018 [7]; Buschek et al. CHI 2018 [8] | Field-logging methods; autocorrect is only about 0.6% of events but a large share of frustration |
| Probabilistic text entry | Weir et al., *Uncertain Text Entry*, CHI 2014 [3]; Bi & Zhai, *Bayesian Touch*, UIST 2013 [17] | Touch-uncertainty models; giving users control over certainty |
| Personalization | Fowler et al., CHI 2015 (co-author **Xiaojun Bi, Stony Brook**) [22] | Personal language models cut word error rate by about 19%: grounds our "personal word history" signal |
| Error-correction techniques | Arif et al., *Smart-Restorable Backspace*, CHI 2016 [23] | Backspace-to-restore for cheap undo |
| Text-entry metrics | Soukoreff & MacKenzie, CHI 2003 [11] | Total error rate = corrected + uncorrected; MSD; KSPC |
| Phrase sets | Vertanen & Kristensson, MobileHCI 2011 (EnronMobile) [24]; MacKenzie & Soukoreff 2003 | Standard phrases; we need a code-mixed set, which is a contribution in itself |
| Code-mixed NLP benchmarks | LinCE (LREC 2020) [10]; GLUECoS (ACL 2020) [25] | Spanish–English and Hindi–English language-ID data for training and testing |
| Hinglish corpus and language ID | L3Cube HingCorpus, HingLID, HingBERT (2022) [9] | 52.93M sentences; about 45k labeled language-ID samples; a 98%-accurate BERT language identifier |
| Spelling normalization | Singh et al. 2018 [13]; Parikh & Solorio 2021 [14] | Treat "nahi/nhi/nahin" as variants of one word, not typos |
| Code-mixed names | Singh et al., NER for Hindi-English, 2018 [26]; COMI-LINGUA 2025 [27] | Person-name labels to evaluate name protection |
| Mixed-initiative interfaces | Horvitz, CHI 1999 [12] | Act automatically only when confidence is high; otherwise suggest |
| Trust and reliance | Jian et al. 2000 trust scale [15]; Lee & See 2004; work on explanations and over-reliance [28] | Use a validated trust scale; on-demand explanations can *increase* over-reliance, so design and measure carefully |
| On-device ML in the browser | Transformers.js (ONNX/WebGPU) [29]; WebLLM [30] | Run language-ID or name-recognition models locally, with no API key and privacy preserved |
| Stony Brook connection | Xiaojun Bi: keyboard decoding, Gboard integration, LLM-powered text entry [31] | Cite him; possibly get feedback. His work is the closest local expertise |

**The gap:** no prior keyboard study evaluates *per-word, automatic protection of names and code-mixed words* with real bilingual users. Bilingual keyboard studies are scarce: the closest is a 2010 color-coded keytop study for Chinese–English on physical keyboards [32].

---

## 4. Contribution & research questions (draft)

**Contributions**
1. **Technique:** a calibrated, per-word *correct / suggest / protect* model that combines touch, lexical, orthographic, language-ID, personal and bidirectional sentence-context evidence.
2. **Interaction design:** a three-tier intervention with low-cost recovery (tap and backspace-to-restore) and on-demand explanation.
3. **Benchmark:** a code-mixed typing benchmark (Hinglish and Spanglish sentences with real names and realistic typos), released for reuse.
4. **Empirical evidence:** a within-subjects study comparing Off, Standard and Selective autocorrect on errors, effort, workload and trust.

**Research questions**
- **RQ1 (accuracy):** Does selective correction keep typo-correction recall comparable to standard autocorrect while cutting false corrections of names and code-mixed words?
- **RQ2 (effort):** Does it reduce correction effort (total error rate, correction time, keystrokes per character) compared with both Off and Standard?
- **RQ3 (experience):** Does it improve perceived workload (NASA-TLX), trust (TIAS) and preference?
- **RQ4 (design):** Does a middle "suggest" tier for uncertain words help or hurt compared with binary decisions?

**Hypotheses (to pre-register)**
- H1: wrong autocorrections: Selective < Standard.
- H2: uncorrected errors: Selective < Off.
- H3: total error rate and correction time: Selective < both baselines.
- H4: trust: Selective > Standard and Off.

---

## 5. Phase 2 brainstorm: what we can add

Effort: S < 0.5 day · M ≈ 1–2 days · L ≈ 3+ days. Value: ★ to ★★★.

### A. The technique (engine)

| ID | Feature | What & why | Effort | Value |
|---|---|---|---|---|
| A1 | **Calibrated probabilistic model** | Replace hand weights with **logistic regression** trained on labeled examples (typo vs. intentional), using the same interpretable features. Output P(typo). Report ROC-AUC, F1 and calibration error. The weights stay explainable for the "Why?" panel. | M | ★★★ |
| A2 | **Three-tier decision** | P(typo) ≥ τ_high → auto-correct; τ_low–τ_high → **soft suggestion** (word left alone, subtle underline, one tap fixes it); below τ_low → protect. Grounded in mixed-initiative principles [12] and the confidence-display suggestion [6]. | M | ★★★ |
| A3 | **Bidirectional context** | Re-decide recent words once 1–2 more words are typed, so right-hand context counts. Commercial keyboards revise words too. Only revise words the user hasn't touched. | S–M | ★★★ |
| A4 | **Touch model** | Our web keyboard can record the exact (x, y) of every tap. Score candidate corrections with a 2D Gaussian touch likelihood (Bayesian touch [17]; Weir [3]) instead of fixed adjacency costs. An off-center tap near "j" when "kal" was meant matters. | M | ★★★ |
| A5 | **Better language ID** | Train the character n-gram model (or a small logistic-regression classifier) on **L3Cube HingLID** [9] and **LinCE Spanish–English** [10] instead of about 600 words. Report language-ID accuracy. Optional: run HingBERT-LID in the browser via Transformers.js [29]. | M | ★★★ |
| A6 | **Spelling-variant normalization** | Cluster romanized variants (nahi/nhi/nahin, accha/acha/achha) with phonetic rules (Soundex-like for Hinglish) [13][14]. Never "correct" one valid variant into another. | S–M | ★★ |
| A7 | **Per-chat language prior** | Each conversation keeps a running code-mixing ratio; mostly-Hinglish chats lean toward protection. Matches how code-switching depends on context [33]. | S | ★★ |
| A8 | **Name detection beyond capitals** | Lowercase names ("vedant", "tanmay") are the remaining weak spot. Add a name gazetteer from public baby-name lists (the UK ONS lists that IANAT used [1]; the US SSA list), plus name-cue context features. | S | ★★ |
| A9 | **Optional local LLM** | WebLLM [30] runs a small model in the browser with no API key, for the uncertain band only. Heavy download (hundreds of MB), so demo-only. The Claude-server version from Phase 1.5 stays as an option. | M–L | ★ |

### B. Interaction design

| ID | Feature | What & why | Effort | Value |
|---|---|---|---|---|
| B1 | **Soft-suggestion visual** | For the middle tier: a dotted underline that is quieter than the iOS-17 blue underline, which users find distracting [18]. Tap → correction or keep. Fades after the message is sent. | S | ★★★ |
| B2 | **Backspace-to-restore** | Backspace right after an autocorrection restores what was typed [23]. Cheap, familiar recovery. | S | ★★ |
| B3 | **Explanations on demand** | Keep "Why?" but only on request; measure whether it changes trust and over-reliance, since explanations can inflate trust [28]. | S | ★★ |
| B4 | **Protected-word management** | Import contacts from .vcf; "Never correct this word" with a long press; a personal dictionary screen. | S–M | ★★ |
| B5 | **Language-mix indicator** | A small chip (EN / HI-EN / ES-EN) showing what the keyboard thinks the sentence is. A transparency cue, not a mode switch. | S | ★ |
| B6 | **Accessibility & polish** | Haptic and audio cues on correction, large-key mode, a dark mode that's been tested, screen-reader labels. | S–M | ★ |

### C. Evaluation (what makes it graduate-level)

| ID | Item | Details | Effort | Value |
|---|---|---|---|---|
| C1 | **Offline benchmark** | Sample real sentences from HingLID/HingCorpus [9] and LinCE [10]; insert names (contacts and non-contacts); inject typos with a **noise model calibrated on real typing data** (Palin 37k dataset [2]: substitution, insertion, deletion and transposition rates, and touch offsets). Ground truth = original token. | M | ★★★ |
| C2 | **Metrics & baselines** | Per token: **false-correction rate** (intentional words changed), **typo-fix recall**, precision, F1; **calibration** (reliability diagram). Baselines: Off, Standard (nearest dictionary word), SymSpell-style frequency correction, Selective v1 (rules), Selective v2 (learned), plus an LLM variant if available. | M | ★★★ |
| C3 | **Ablation study** | Remove one signal group at a time (touch, language ID, context, capitalization, personal history) and report the drop in F1. A hallmark of a strong technique paper. | S (once C1 exists) | ★★★ |
| C4 | **User study v2** | Within-subjects with **4 conditions** (Off, Standard, Selective binary, Selective three-tier) or 3 if time is short. **N = 12–18** bilingual participants (Hinglish or Spanglish speakers), Latin-square order, phones not laptops. **Code-mixed phrase set** with names (from C1). Measures: WPM, **total error rate** (corrected + uncorrected [11]), KSPC, wrong-autocorrection count, **time to fix** each wrong correction [6], NASA-TLX, **Trust in Automation (12-item or short 3-item S-TIAS) [15]**, SUS, preference ranking, plus a short semi-structured interview. | L | ★★★ |
| C5 | **Statistics** | Linear mixed-effects models (participant as random effect) for continuous measures; **ART ANOVA** [16] for Likert scales and counts; Holm-corrected post-hoc tests; effect sizes. Analysis in a Python/R notebook that generates every figure. | M | ★★★ |
| C6 | **Ethics / IRB** | Check with the instructor whether a class project needs Stony Brook IRB (often exempt or "not human-subjects research" for class work, ⚠️ verify). Consent form, anonymized IDs, no message content leaves the device except study phrases. | S | ★★ |
| C7 | **Optional field diary** | A 3–5 day in-the-wild deployment (PWA) logging only decision statistics, not text. Strong if time allows [7][8]. | L | ★★ |

### D. Engineering & professionalism

| ID | Item | Details | Effort | Value |
|---|---|---|---|---|
| D1 | Engine as a separate module | `engine/` with a typed API (TypeScript or JSDoc) and no React dependencies. Reusable by the benchmark script. | S–M | ★★ |
| D2 | Unit tests | Vitest for edit distance, language ID, decisions (golden cases), metrics (Soukoreff formulas). | S | ★★ |
| D3 | Deploy as PWA | Static hosting (GitHub Pages or Vercel) so participants open a link on their phone; installable; offline. | S | ★★★ |
| D4 | Study data collection | Export/import exists. For remote participants, add a one-click "submit results" to a simple backend (Google Form/Sheet endpoint, Supabase or Firebase), with consent. | S–M | ★★ |
| D5 | Architecture docs | README, architecture diagram, decision-model write-up, reproducibility steps (`npm run eval` regenerates every table). | S | ★★ |
| D6 | UI polish | Onboarding screen, consistent design system, landing page explaining the project. | S–M | ★★ |

### E. Deliverables

- **Paper** in ACM CHI format (about 8–10 pages): Intro → Related Work → Technique → Benchmark → User Study → Results → Discussion (equity, limits) → Conclusion.
- **Demo video** (2–3 min) and **slides**; optional poster.
- **Open artifact:** a GitHub repository with the benchmark and code.

---

## 6. Recommended Phase 2 scope

### Must-have (core of the graduate-level story)
1. **A1 + A2 + B1:** a calibrated model with three tiers and the soft-suggestion user interface.
2. **A3:** bidirectional re-decision.
3. **A5:** language ID trained on real corpora (HingLID, LinCE).
4. **C1 + C2 + C3:** an offline benchmark with baselines and an ablation table.
5. **C4 + C5:** a user study with standard metrics and validated scales, plus a statistics notebook.
6. **D3 + D4:** deployment as a PWA and remote data collection, so participants use their own phones.

### Should-have
- **A4:** touch-likelihood model. Strong novelty; the data is already available.
- **A6:** spelling-variant normalization.
- **A8:** name gazetteers.
- **B2:** backspace-to-restore.
- **B4:** contact import.
- **D2:** unit tests.

### Nice-to-have
- A7, B3 study, B5, B6, A9 local LLM, C7 field deployment.

### Suggested order
1. **Data first:** build the C1 benchmark. Everything else is measured against it.
2. **Model:** A5 language ID → A1 learned model → A2 tiers → A3 bidirectional context → A4 touch model. Run C2/C3 after each step.
3. **Interface:** B1, B2, B4 and a polish pass.
4. **Study infrastructure:** D3/D4, the new phrase set, the new questionnaires (TIAS, NASA-TLX, SUS), consent.
5. **Pilot** with 2–3 people → fix problems → **run the study** with N = 12–18.
6. **Analysis notebook** → paper → video and slides.

---

## 7. Datasets & resources

| Resource | Use | Notes |
|---|---|---|
| L3Cube HingCorpus / HingLID / HingBERT-LID [9] | Hinglish training/test sentences and language-ID labels | GitHub `l3cube-pune/code-mixed-nlp`; check the license |
| LinCE (Spa-Eng language ID) [10] | Spanglish sentences and labels | ritual.uh.edu; registration may be needed for test labels |
| GLUECoS [25] | More Hindi–English and Spanish–English tasks | Microsoft; links to the original datasets |
| Hindi-English NER tweets [26]; COMI-LINGUA [27] | Person names in code-mixed text | Evaluates name protection |
| Palin et al. 37k typing dataset [2] | Realistic typo/noise model | userinterfaces.aalto.fi/typing37k |
| EnronMobile phrase set [24] | English control phrases | keithv.com |
| UK ONS / US SSA baby-name lists | Name gazetteer; "IANAT-style" name test set | Public statistics |
| SCOWL + OpenSubtitles frequencies | English dictionary (already in Phase 1) | — |
| Transformers.js [29] / WebLLM [30] | Optional on-device models | Large downloads; demo-only |
| R `ARTool` [16] / Python `statsmodels` | Statistics | — |

---

## 8. Risks & mitigations

| Risk | Mitigation |
|---|---|
| Not enough bilingual participants | Recruit from Indian and Latino student groups at Stony Brook; allow either language pair; remote PWA so people join from their own phones |
| Laptop typing produces too few typos | Require phones (the PWA makes this easy); keep the touch-offset noise option for the offline benchmark only |
| Learned model overfits the lexicons | Train/test split by *sentence source*, held-out names and held-out words (as in Phase 1); report results on unseen words |
| Corpora licenses or access | Prefer openly released data (L3Cube on GitHub); otherwise build a smaller hand-made set |
| Explanations inflate trust | Treat "Why?" as on demand; measure trust with a validated scale; discuss over-reliance |
| Scope creep | Stick to the Must-have list; everything else is optional |

---

## 9. Open questions for us to decide

1. **Timeline:** when is the Phase 2 / final deadline? This sets user-study size and whether the touch model (A4) is in scope.
2. **Participants:** can we realistically recruit 12+ Hinglish/Spanglish speakers? Hinglish only, or both?
3. **Conditions:** 3 conditions (Off / Standard / Selective three-tier) or 4 (adding Selective binary to answer RQ4)?
4. **LLM:** drop it, keep the Claude-server option, or try an in-browser model (WebLLM)?
5. **Deployment:** is free static hosting (GitHub Pages or Vercel) OK, and how should results be collected (Google Sheet, Supabase, or manual JSON export)?
6. **Deliverable format:** does the course expect a CHI-style paper, a report, or slides plus a demo?
7. **IRB:** does the instructor require Stony Brook IRB review for the study?

---

## 10. References

1. I Am Not A Typo campaign coverage: [TechSpot](https://www.techspot.com/news/103119-not-typo-campaign-fights-autocorrect-bias-against-names.html), [Irish Times](https://irishtimes.com/ireland/2024/03/11/popular-irish-names-deemed-typos-in-harmful-filters), [The Star](https://www.thestar.com.my/tech/2024/06/02/039i-am-not-a-typo039-tech-giants-called-out-for-autocorrecting-names), [CBC As It Happens](https://www.cbc.ca/radio/asithappens/autocorrected-names-tech-companies-1.7213177), [Hyphen](https://hyphenonline.com/2024/04/09/im-not-a-typo-so-why-does-autocorrect-keep-changing-my-name/)
2. Palin, Feit, Kim, Kristensson, Oulasvirta. *How do people type on mobile devices? Observations from a study with 37,000 volunteers.* MobileHCI 2019. [PDF](https://www.pokristensson.com/pubs/PalinEtAlMobileHCI2019.pdf) · [Dataset](https://userinterfaces.aalto.fi/typing37k)
3. Weir, Pohl, Rogers, Vertanen, Kristensson. *Uncertain Text Entry on Mobile Devices.* CHI 2014. [PDF](https://www.keithv.com/pub/uncertain/WeirEtAlCHI2014.pdf)
4. Banovic et al. *Quantifying aversion to costly typing errors in expert mobile text entry.* CHI 2017. ⚠️ title from memory; see [make4all project page](https://make4all.org/portfolio/expert-text-entry-with-autocorrect/)
5. Banovic et al. *The Limits of Expert Text Entry Speed on Mobile Keyboards with Autocorrect.* MobileHCI 2019. [Project page](https://make4all.org/portfolio/expert-text-entry-with-autocorrect/)
6. Alharbi & Stuerzlinger. *Auto-Cucumber: The Impact of Autocorrection Failures on Users' Frustration.* Graphics Interface 2022. [PDF](https://graphicsinterface.org/wp-content/uploads/gi2022-16.pdf) · [page](https://vvise.iat.sfu.ca/pubs/alharbi2022autocorrect)
7. Komninos, Dunlop, Katsaris, Garofalakis. *A glimpse of mobile text entry errors and corrective behaviour in the wild.* MobileHCI 2018. [PDF](https://strathprints.strath.ac.uk/66313/1/Komninos_etal_HCI_2018_A_glimpse_of_mobile_text_entry_errors_and_corrective.pdf)
8. Buschek, Bisinger, Alt. *ResearchIME: A Mobile Keyboard Application for Studying Free Typing Behaviour in the Wild.* CHI 2018. [PDF](https://www.medien.ifi.lmu.de/pubdb/publications/pub/buschek2018chi2/buschek2018chi2.pdf) ⚠️ verify title
9. Nayak & Joshi. *L3Cube-HingCorpus and HingBERT: A Code Mixed Hindi-English Dataset and BERT Language Models.* WILDRE 2022. [ACL Anthology](https://aclanthology.org/2022.wildre-1.2) · [arXiv](https://arxiv.org/abs/2204.08398)
10. Aguilar, Kar, Solorio. *LinCE: A Centralized Benchmark for Linguistic Code-switching Evaluation.* LREC 2020. [ACL Anthology](https://aclanthology.org/2020.lrec-1.223)
11. Soukoreff & MacKenzie. *Metrics for text entry research: an evaluation of MSD and KSPC, and a new unified error metric.* CHI 2003. [page](https://www.yorku.ca/mack/chi03.html)
12. Horvitz. *Principles of Mixed-Initiative User Interfaces.* CHI 1999. [page](https://erichorvitz.com/uiact.htm)
13. Singh, Choudhary, Shrivastava. *Automatic Normalization of Word Variations in Code-Mixed Social Media Text.* 2018. [arXiv](https://arxiv.org/pdf/1804.00804)
14. Parikh & Solorio. *Normalization and Back-Transliteration for Code-Switched Data.* CALCS 2021. [ACL Anthology](https://aclanthology.org/2021.calcs-1.15)
15. Jian, Bisantz, Drury. *Foundations for an empirically determined scale of trust in automated systems.* IJCE 2000. [Technical report PDF](https://apps.dtic.mil/sti/pdfs/ADA395339.pdf) · [scale info](https://hriscaledatabase.psychology.gmu.edu/trust/2025/02/20/TIA.html)
16. Wobbrock, Findlater, Gergle, Higgins. *The Aligned Rank Transform for Nonparametric Factorial Analyses Using Only ANOVA Procedures.* CHI 2011. [ARTool](https://depts.washington.edu/acelab/proj/art)
17. Bi & Zhai. *Bayesian Touch: A Statistical Criterion of Target Selection with Finger Touch.* UIST 2013. [page](https://ruofeidu.com/cites/Bi2013Bayesian.html)
18. iOS 17 autocorrect underline: [MacRumors guide](https://www.macrumors.com/guide/ios-17-keyboard/) · [user complaints](https://discussions.apple.com/thread/255490578) · [mjtsai](https://mjtsai.com/blog/2023/12/22/ios-17-autocorrect)
19. Gboard Hinglish & Indian languages: [Google blog](https://blog.google/products-and-platforms/products/search/gboard-android-gets-new-languages-and-tools/) · [Gboard help](https://support.google.com/gboard/answer/7068494)
20. Pew Research. *A majority of English-speaking Hispanics in the U.S. are bilingual.* 2015. [link](https://www.pewresearch.org/short-reads/2015/03/24/a-majority-of-english-speaking-hispanics-in-the-u-s-are-bilingual/)
21. *Proofread: Fixes All Errors with One Tap* (Gboard, 2024). [arXiv 2406.04523](https://arxiv.org/html/2406.04523)
22. Fowler, Partridge, Chelba, Bi, Ouyang, Zhai. *Effects of Language Modeling and its Personalization on Touchscreen Typing Performance.* CHI 2015. [Google Research](https://research.google/pubs/effects-of-language-modeling-and-its-personalization-on-touchscreen-typing-performance/)
23. Arif, Kim, Stuerzlinger, Lee, Mazalek. *Evaluation of a Smart-Restorable Backspace Technique to Facilitate Text Entry Error Correction.* CHI 2016. [page](https://vvise.iat.sfu.ca/pubs/arif2016smartbackspace)
24. Vertanen & Kristensson. *A Versatile Dataset for Text Entry Evaluations Based on Genuine Mobile Emails.* MobileHCI 2011. [page](https://keithv.com/pub/enronmobile/)
25. Khanuja et al. *GLUECoS: An Evaluation Benchmark for Code-Switched NLP.* ACL 2020. [ACL Anthology](https://aclanthology.org/2020.acl-main.329)
26. Singh et al. *Named Entity Recognition for Hindi-English Code-Mixed Social Media Text.* NEWS 2018. [ACL Anthology](https://aclanthology.org/W18-2405/)
27. *COMI-LINGUA: Expert Annotated Large-Scale Dataset for Multitask NLP in Hindi-English Code-Mixing.* 2025. [arXiv](https://arxiv.org/pdf/2503.21670)
28. Explanations and over-reliance: [AI & Society 2025 review](https://link.springer.com/article/10.1007/s00146-025-02422-7) · [AAAI-26 confidence study](https://ojs.aaai.org/index.php/AAAI/article/view/38798/42760). Also Lee & See, *Trust in Automation: Designing for Appropriate Reliance*, Human Factors 2004.
29. Transformers.js (in-browser ONNX/WebGPU): [docs](https://huggingface.co/docs/transformers.js/en/guides/webgpu) · [v4 blog](https://huggingface.co/blog/transformersjs-v4)
30. *WebLLM: A High-Performance In-Browser LLM Inference Engine.* 2024. [arXiv](https://arxiv.org/abs/2412.15803)
31. Xiaojun Bi, Stony Brook University. [Faculty page](https://www.cs.stonybrook.edu/people/faculty/XiaojunBi) · [Homepage](https://www3.cs.stonybrook.edu/~xiaojun/)
32. *Color-coded keytop legends for bilingual code-switching text input.* J. Chinese Inst. of Industrial Engineers, 2010. [T&F](https://www.tandfonline.com/doi/abs/10.1080/10170660903507071)
33. Code-switching depends on topic and context: [UCLA Language Life project](https://languagedlife.ucla.edu/tag/spanglish); Namibian messaging case study ([ResearchGate](https://www.researchgate.net/publication/314260864_A_Case_Study_of_Code-Switching_in_Multilingual_Namibian_Keyboard-to-Screen_Communication))

Standard instruments (cite the originals): NASA-TLX (Hart & Staveland 1988); SUS (Brooke 1996); MacKenzie & Soukoreff phrase set (CHI EA 2003).
