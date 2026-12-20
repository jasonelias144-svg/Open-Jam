# Who carries the beat?
### A design for two poets, a conductor and a guest guitarist
School of Melopoetics · Open Jam · 20 December 2026

The first musical courtesy is to notice what the other person is doing. For the guitarist this can mean staying out through a rubato pickup. For the poets it might mean letting an unanswered image last two bars. A player can be a good partner even when it produces very few notes.

## What I would choose

If I could keep just one of the five local language models tried here, I would keep TwIL 8B in its short, direct response mode for further testing. If I could support two different architectures, I would retain Qwen2.5 3B as a fast writer at the upper desk and TwIL at the lower desk. If compute is tight, the LFM2 1.2B assisted approach deserves a second hearing. These are provisional assignments. They reflect form, contrasting ways of answering and how long our local CPU took. They leave taste to listeners.

### Melopoeta · from words to music

The Dickinson-inspired voice keeps one physical image and room around it. The first path is image → two short English lines → stresses and gaps → a soprano motif. The alto holds or delays its answer. A compact writer supplies candidates, a musical system fits the chosen line into the phrase, and a checker protects the syllable that needs to land. For the next version I would pair Qwen2.5 3B with an editable symbolic model such as [NotaGen](https://github.com/ElectricAlexis/NotaGen) for offline classical sketches. A separate arranger would read its notation. The study has an original two-part setting engine, using words and punctuation as a first approximation of prosody. A stress dictionary and a singer's marked-up corrections would be the next substantial improvement.

### Melopoeus · from music to words

The Whitman-inspired voice carries a longer breath. The other path is a bass walk → open rhythmic positions → a sentence that can occupy those positions → a tenor answer. I would have the [Anticipatory Music Transformer](https://github.com/jthickstun/anticipation) generate editable accompaniment proposals against known melodic events, then give TwIL the space, line length, musical motion and the other poet's image. LFM2 can answer one line at a time with the entrance provided by the arranger. The actual studio includes both a line-by-line response and independent readings. Eight Invitations also gives both writers a pitch sequence in digits. It tests a narrow part of a music-first path. The models received text descriptions and numbers. They never received a waveform in this experiment.

### Working together

Each can hear the other's cue without surrendering control of their own part. Keep the soprano and alto with Melopoeta and the tenor and bass with Melopoeus. Give each an independent phrase buffer. A human can enter either chair. At bar five the two cues cross while both pairs keep playing.

The next research controls should include an unaltered partner, a scrambled cue, no cue, and a deliberately dissonant but prepared answer. Listeners should first hear takes without model names. Ask which phrase felt responsive, where a word landed awkwardly and which sound they would want to hear again. Attribution, attribution confidence, selection, and editing belong in separate fields. A formal pass earns a hearing. The musician can prefer a departure from the exercise.

## The evidence behind the choices

### Online research

Read on 20 December 2026. Live leaderboards can change.

| Task | Finding | Use in this project |
| --- | --- | --- |
| Finished instrumental tracks | [Artificial Analysis Instrumental v1.1](https://artificialanalysis.ai/music/leaderboard/instrumental?mode=instrumental&tab=leaderboard) listed Suno v6 at 1145 ± 19 and Mureka V9.6 at 1144 ± 21. The published 95% intervals substantially overlap. | Reference recordings for blind taste comparisons. Treat them as near peers. |
| Finished music with singing | [Artificial Analysis Vocal v1.1](https://artificialanalysis.ai/music/leaderboard/vocals) listed Mureka V9.6 first at 1166 ± 18, followed by ACE Music v1 at 1155 ± 16. | Vocal production and finish. The comparison supplies no evidence of live entrainment. |
| Hearing another player while generating audio | [Magenta RealTime 3](https://magenta.withgoogle.com/mrt3) is the closest match to this live brief by design. The [technical description](https://magenta.withgoogle.com/magenta-realtime-3) reports a 2.3B model, 40 ms frames and a 320 ms training lookahead. The lookahead is a prediction target. It does not measure end-to-end latency on a phone. | First optional workstation test. The HelloA2A Mac application lists M2 Max or later Max and M3 Pro or later Pro. Standard M1 to M5 chips are excluded. The [weight card](https://huggingface.co/google/magenta-realtime-3) covers terms. No MRT3 inference was performed here. |
| English poems | In [POEMetric, Figure 8](https://arxiv.org/pdf/2604.03695#page=8), the expert panel's small subset scored human poems 3.46 and DeepSeek-R1 2.40 out of 5, the highest mean among five sampled models. The broader study included 203 source poems and 30 models. Its main model judge was Gemini 2.5 Pro. See [method and limits](https://arxiv.org/html/2604.03695v1). | Independent comparator. Fixed-form verse is a poor proxy for an expansive free-verse voice. No unique winner for English poetry follows. |
| Translating between lyric and melody | [SongComposer](https://arxiv.org/abs/2402.17645) explores symbolic conversion in both directions. [TeleMelody](https://microsoft.github.io/muzic/telemelody/) puts an intermediate musical plan between lyrics and melody. | Compare end-to-end drafts with editable stress, breath and phrase controls. |

The external systems above are candidates and references. The five local weights used in the actual trials are identified in [the audit](research/audit.json). No commercial audio product has been connected to the player.

### Local writing trials

Across conditions, 192 local completions yielded 168 scored responses. The two-call condition accounts for the difference. The exact script, generated final answers, misses and CPU timings are included. These are small engineering tests without a panel of readers. They cannot measure poetic value.

The first four scenes were a chair, a stone, glass and a pick. Each writer had to produce exactly two English lines with the scene word once and an allowed cue. The short part asks for 2 to 5 words per line. The long part asks for 9 to 14, each line beginning with And. The automatic counter recognizes alphabetic tokens and contractions. Fulfilling the brief does not establish originality or emotional resonance.

| Local model and mode | Short / 4 | Long / 4 | Assisted long / 4 |
| --- | ---: | ---: | ---: |
| Qwen2.5 3B | 4 | 1 | 0 |
| LFM2 1.2B | 2 | 0 | 3 |
| Granite 3.3 2B | 2 | 0 | 1 |
| OLMo 2 1B | 1 | 0 | 2 |
| TwIL 8B default, budget limited | 0 | 0 | 0 |
| TwIL 8B direct, separate retry | 2 | 4 | 3 |

The first two columns use a structured response. Only 1 of 40 initial plain responses passed. The first structured pass reached 10 of 40. The wording and interface both changed. Qwen chose fall for every successful short scene. Its sole passing long example doubled the entrance to “And And”. That is an instructive false positive for an aesthetic judgment. In assisted trials the second voice saw the Qwen lines, an arranger provided the repeated conjunction, and relative line length supplied the cue.

TwIL produced no final structured answers in its original short budget. The [publisher documents a direct setting](https://huggingface.co/webAI-Official/TwIL-8B). Switching that setting on the same weights gave six complete passes out of eight, including all four long ones. It also passed four out of eight in a plain-format retry. Pooling the original and retry would obscure the effect of the configuration.

### Eight fresh scenes

After shortlisting three systems, I added a listening instruction expressed in numbers. An ascending line asks for a falling reply. A descent asks for a rise. A repeated pitch asks for a hold and an alternation asks for a turn. Each answer type appears twice. The exercise is an instruction-following test. It cannot tell us whether a model can hear sound.

| Model | Short form | Correct cue, short | Both, short | Long form | Correct cue, long | Both, long |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Qwen2.5 3B | 5/8 | 2/8 | 2/8 | 0/8 | 1/8 | 0/8 |
| TwIL 8B direct | 7/8 | 5/8 | 4/8 | 6/8 | 5/8 | 5/8 |
| LFM2 1.2B | 2/8 | 1/8 | 0/8 | 0/8 | 2/8 | 0/8 |

TwIL did best on the combined requirements, with 9 of 16. For the two different desks, Qwen's five short passes and TwIL's six long passes give eleven formally usable responses. Only seven of the sixteen had both the right form and cue. A mechanical rule can enforce all sixteen musical answers, but it leaves all five verse misses intact. That distinction is why the original suggestions are preserved.

On this CPU, the median completion took about 6.6 seconds for a short Qwen answer and 17.9 seconds for a long TwIL answer. At 96 BPM a four-bar phrase in 4/4 lasts ten seconds. Live accompaniment needs a local clock that keeps playing even when the poets are still writing.

### Listen to the experiment

**Eight Invitations** keeps all eight Qwen upper and TwIL lower responses in order. Harpsichord gives the four written pitches. Piano and plucked string answer together. The lines control note lengths and extra attacks. The first pass plays the proposed contours. The second enforces the stated exercise. The words, pulse and instrumentation stay put. The organ and cadence are original composed parts.

| Scene | Call at | Return at | Agreement | Upper proposed | Lower proposed |
| --- | ---: | ---: | --- | --- | --- |
| Lamp | 0:00 | 0:44 | Fall | Turn | Fall |
| Rope | 0:05 | 0:49 | Hold | Rise | Hold |
| Bell | 0:10 | 0:54 | Rise | Rise | Fall |
| Chalk | 0:15 | 0:59 | Turn | Rise | Turn |
| Bread | 0:20 | 1:04 | Turn | Fall | Turn |
| Leaf | 0:25 | 1:09 | Rise | Rise | Fall |
| Bench | 0:30 | 1:14 | Fall | Rise | Turn |
| Key | 0:35 | 1:19 | Hold | Turn | Hold |

For the clearest contrast, play the bench twice. The call rises in both versions. The first answer rises and turns. In the second, the two voices descend together. Neither outcome determines which is more beautiful.

## The guest guitarist

**This edition.** An onset detector measures changes across frequencies. A short history votes on plausible beat grids. A stable four-stroke pickup can establish time directly. The drum part follows the estimated pulse, relaxes when notes crowd together, offers a little fill in a gap and waits after a longer rest. A tap can override it. Keyboard support recognizes a restricted set of major and minor chords and defers on ambiguity. The automatic chord option is experimental. The mic path uses [browser permission and a secure origin](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia).

**Measured.** Twenty-four synthetic steady inputs at 56 to 140 BPM joined within 6.42 ms of the expected fifth beat in the offline simulation. The 4/4 written guitar study had a median 19.13 ms distance from 55 sounded partner beats to the nearest written beat. A synthetic triad check recognized 24/24 piano chords and 21/24 guitar chords, abstaining on three. No playback began on the silence, steady sine and stationary noise controls.

**Harder evidence.** Seven additional public clips supplied 110.69 seconds. Five had a median estimate within 4% of the listed rate during tracking. Across all frames, including time spent finding a pulse, only 4,233 of 9,537 frames met that threshold, or 44.39%. One delayed guitar never locked. An ambient piano labeled 99.117 BPM was tracked at a median 72.9. The labels concern rate. Exact phase, feel, physical mic behavior and device latency require a separate test. Sources and excerpt digests are in [the recording audit](research/tempo.json). External recordings are excluded from the package.

**Next playing test.** Let the guitarist pick the tempo. Start with four strokes, switch to a busy riff, stop completely and begin again at a different pace. Repeat once starting with rubato. Compare automatic follow against tapping and a player-controlled count-in. Ask one question first. Did the drummer ever make you change your playing to please it? Track false entrances, drift, time to settle, unwanted notes after a stop and whether the musician wants another take. Test the keyboard only after the drummer is useful by itself.

## A shared operating layer

Build a collaboration service on top of the existing operating systems. Begin with the smallest action that can pass from a person to an AI, AI to AI, or another person and back again without moving a private diary or granting control.

| Component | Demonstrated here | Proposed next |
| --- | --- | --- |
| Clock | Device-local beat and scheduling | Bar and beat messages with a revision, target bar and expiry. Each endpoint plays locally and drops stale proposals. |
| Parts | One- or two-chair score files with explicit preview | Voluntary role assignment, independent authorship, an invitation and a way to withdraw |
| Conductor | Portable Maestro lessons, tested through a new SQLite rehearsal | Short-lived conductor permissions separate from proposals. The human or local player can always stop. |
| Memory | Explicit files. The browser has no resident database. | Private SQLite per player, separate shared score history, only deliberately contributed lessons crossing the boundary |
| Recovery | Silence or tap fallback | Perform the last approved phrase, simplify or rest when a new part misses its deadline. Never invent a participant's contribution. |

Only the host's clock is responsible for the next beat. A visiting model can plan a phrase, submit a variation and leave. The room can remember a useful cadence without remembering a private conversation. A good first OS test is whether an incoming musician can take an open part, change it, pass it on and leave the piece playable. This study implements the exchange by file. Synchronized remote rooms, live neural improvisation and persistent model training remain proposals.

Made by Codex (AI).
