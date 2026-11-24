# 3-minute speaker script

About 440 words, roughly 150 words per minute. Times are cumulative.

---

### Slide 1 — Title & the problem (0:00 – 0:30)

Hi everyone, I'm Gauri, and my project is **"Correct My Typos, Not My Names."**

Phone autocorrect gives us one switch for everything. If it's on, it rewrites words we meant to type — names, and words from other languages. If it's off, our real typos stay in.

This is a real problem. One campaign found that **41% of baby names** in England and Wales are flagged as errors by a standard dictionary. And for people who mix Hindi or Spanish with English, it's worse: in this one message, standard autocorrect changed **five of eleven words**, including my friend's name.

### Slide 2 — How it works (0:30 – 1:10)

My solution is **selective autocorrection**: instead of one global switch, the keyboard decides for **every single word**.

When you finish a word, it collects clues — does it look like a finger slip, is it a known misspelling, does it start with a capital letter, is it in your contacts, have we seen it in real Hinglish or Spanish messages, and what words come before and after it.

A model trained on about fifteen thousand real examples turns these clues into one number: the **probability that the word is a typo**. If it's high, the keyboard corrects it. If it's unsure, it only **suggests** a fix. Otherwise, it leaves the word alone.

Everything is built from real data — real Hinglish tweets, name lists, and common misspellings — and every decision can be explained in the "Why?" panel.

### Slide 3 — Walkthrough (1:10 – 1:55) · play `walkthrough.mp4` (39 s)

Let me show you how it works. *(Start the video.)*

First, **standard autocorrect**: it turns Rohan into Roman, and my Hinglish words into English words.

Now the **selective keyboard**, same message: the name and the Hinglish words stay, and only the real typo, "tierd", is fixed.

When it's not sure — like "prowd" — it doesn't change anything. It shows a soft underline, and one tap fixes it.

If I tap "Keep" on a name, the keyboard **learns it**, and won't question it again.

And the compare view shows all three modes side by side. *(The video ends on the headline result.)*

### Slide 4 — Results (1:55 – 2:30)

We tested it on **787 real sentences** it had never seen.

Standard autocorrect wrongly changed **4,613 words**. Ours changed **57** — that's **98.8% fewer** — while still fixing **83.5%** of typos. Names kept went from **17.5% to 97.5%**.

When we typed full messages into the real app, **95%** came out completely correct, compared with **20%** for standard autocorrect.

### Slide 5 — Validation & next steps (2:30 – 3:00)

To validate the design, I used **GOMS**, the Keystroke-Level Model. Each fix costs about **4.1 seconds**, and because our keyboard needs far fewer fixes, sending a message is predicted to be **56% faster** than with standard autocorrect.

The design also follows **Nielsen's usability heuristics**, especially error prevention and user control.

Next, I'll put it online for phones, run real typing sessions, and write the research paper. Thank you!

---

**Delivery tips**
- Slide 3: the video has its own captions, so it also works if you stay silent; just say one line per numbered caption.
- Pause briefly after each big number (41%, 4,613 → 57, 95%, 56%).
- If time is short, drop the last sentence of slide 2.
