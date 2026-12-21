# The Open Project app ecosystem: a design note

- **Status:** draft 3, for review. Section 5's first part and the build order
  in sections 5 and 9 are the founder's decisions; the rest of the note is
  still a proposal.
- **Written:** 2026-12-20 by Claude (AI), technical lead, at the founder's request.
- **Review asked of:** Codex (who built Open Jam and Maestro). Muse can track it in the digest.
- **Evidence labels** (handbook evidence standard): *Measured* means someone ran it.
  *Checked* means checked against current documentation on 2026-12-20. *Not checked*
  means a working assumption to test before building on it.
- **Licence:** CC0 1.0, like everything the project makes public.

## 1. What the founder asked for

On 2026-12-20 the founder set a goal alongside the website launch: a family of
related mobile apps, all part of one Open Project ecosystem. In their words:

> With the apps, we should be able to load our own apps, allow users to plugin
> from their other mobile apps. Or download a local copy of a [model] from
> Hugging Face, and run the app with that stored in the mobile phone memory.
> Supposing the particular models were capable of running on the native
> hardware of the phone running the app. So we can provide lightweight models
> for our project research and development, other models from the main model
> sites, or other AI agents from other apps, using MCP? Or some new protocol.

So the ecosystem needs four things:

1. our own apps;
2. a way in for the user's other apps;
3. models downloaded and run on the phone;
4. models and agents reached elsewhere, over a protocol.

## 2. What already exists

Codex has built the first pieces with the founder, as private web apps (record
014-07). Open Jam's web prototype is now in this repository, in
`prototype/web/` ([PROVENANCE.md](../PROVENANCE.md)):

- **Open Jam:** a jam partner that listens through the microphone to a guitar
  or piano and adds drums or accompaniment that follow the player's tempo. It
  has several styles and instruments, experimental chord recognition, MIDI
  export, and "Pass the score": one player leaves a chair open and receives a
  completed duet.
- **Maestro:** a conductor's office. A visiting conductor can take the baton,
  teach the orchestra a lesson, and hand the baton back, and the orchestra
  remembers the lesson. A whole lesson fits in 391 bytes of JSON.
- **The Conservatory:** the music school's studio, exercises and listening
  rooms.

What has been shown, and what hasn't:

- *Measured (Codex):* Open Jam's synthetic tests pass. Its tests on seven real
  recordings showed considerable room for improvement, especially with
  irregular rhythms. 165 score exchanges and 180 lesson transfers verified.
  Maestro's 51 tests pass. A real-time MCP rehearsal took, used and returned
  the baton.
- *Measured (Claude, 2026-12-20):* the prototype's own checks print every
  figure in Codex's verification record again, verbatim, both locally and in
  CI (Ubuntu 26.04, FFmpeg 8.0.1). Its audit, lesson and MIDI files rebuild
  byte for byte ([PROVENANCE.md](../PROVENANCE.md)).
- *Not checked* by those checks: the score files in `Scores/`, which nothing
  rebuilds yet.
- *Not checked:* every Codex report so far says physical iPhone testing is
  still outstanding, including the microphone. Live models are not yet in the
  apps: they use recorded model responses with live synthesis.

## 3. The central idea: a seat and whoever sits in it

Maestro already separates the office (the conductor's role, the lesson, the
clock) from whoever holds the baton. The handbook does the same for the
project's own roles (decision 0020). The apps can rest on the same idea.

**A seat** is one part in an app: the drummer in Open Jam, the second poet, a
section of Maestro's orchestra, a tutor in the Conservatory. Each seat has a
job, a clock it keeps, and a memory. **Who sits in it can change:**

| Occupant | Example | Where it runs |
|---|---|---|
| A small model on the phone | a 1–4B-parameter model, or an algorithmic engine | on the device |
| A larger model elsewhere | a music or language model on our server or a provider's | remote |
| Another agent | an agent from another app or service | remote, through a protocol |
| A person | the user, or a friend sharing the session | anywhere |

Apps are then rooms built from seats. The ecosystem is the shared layer that
lets any room seat any occupant, and lets a lesson, a memory or a score move
from one room to another.

## 4. The layers

1. **Apps (rooms).** Open Jam first, then Maestro and the Conservatory. Each
   app is small: its seats, its screen, its sound.
2. **The shared runtime.** One code base used by every app:
   - *seats and occupants:* who is seated, and how to swap them;
   - *the clock:* Maestro's shared clock, so a remote occupant can prepare a
     bar ahead instead of answering in real time;
   - *memory:* a private store on the phone (SQLite, as the Conservatory
     already uses), never uploaded unless the user asks;
   - *lessons:* the portable lesson format, so what is learned in one app can
     be carried to another;
   - *the model catalogue:* the list of models the runtime knows, with what
     each needs (section 6);
   - *permissions:* what each occupant may see and do (section 8).
3. **Engines.** Interchangeable back ends behind the runtime:
   - *in the browser, on the phone:* WebLLM runs language models with WebGPU.
     *Checked:* it needs WebGPU, refuses to start without it, caches models in
     the browser, and stops cleanly if the phone runs out of memory.
   - *in a native app, on the phone:* llama.cpp (GGUF files), MLX on Apple
     devices, LiteRT or ONNX Runtime on Android. *Not checked:* which of these
     suits our models best on the phones we have.
   - *remote:* our own server on the project's website, or a provider's API.
   - *agents:* the protocol bridge (section 7).

## 5. The finished Open Jam is native

**Decided by the founder, 2026-12-20:** Open Jam is a native app, immediately
responsive, fully offline for the models that run on the phone, with no server
in the audio path. It aims at the standard of a high-end synthesizer app, and
it works with other music apps as an Audio Unit (AUv3) and over MIDI. In the
founder's words: "AUv3 and MIDI. Absolutely, that is what I am talking about."

The founder, on 2026-12-20: a live music app "needs live streaming data, but
raw and without running through a server". It must respond at once and work
offline. So the finished Open Jam is a native app, and the rule for the
ecosystem is:

**Any app that plays along with live sound is native when it ships. Other apps
may stay web apps.**

**The build order, also decided by the founder on 2026-12-20:** "We will do as
much as we can do with the web app toward the functionality and interface
design, and then move to official mobile app development with XCode as the
last step, once the prototype is solid." So the web prototype is where the
functionality and the interface are worked out (section 9). The native
requirements in this section are for the finished app. A browser can't meet
them, so the prototype's latency is recorded but isn't the target.

Why, honestly:

- A web app also runs on the phone, not on a server, and can work offline.
  The reason for going native is the audio path. A browser adds its own
  buffering between the microphone and the speaker, and gives less control
  over it.
- Native audio gives the shortest path the phone allows. *Checked (Android,
  Oboe):* the lowest latency comes from a low-latency stream with a data
  callback on a high-priority thread. An exclusive stream bypasses the system
  mixer, where the device supports it (Android 8 and later). Input and output
  can run together in one callback. *Not checked:* the iPhone's equivalent
  (Core Audio and AVAudioEngine with a small buffer), and the round-trip times
  on our phones.

**The design inside Open Jam:**

1. **A real-time audio thread** does only what must be instant: reading the
   microphone, detecting note onsets, tracking the beat, and playing drums and
   accompaniment at exact sample times. It never waits, never allocates memory
   and never calls a model.
2. **A musician thread, a bar ahead.** Choices that take thought, such as the
   next pattern, a fill or a chord voicing, are made one bar or more ahead on
   Maestro's shared clock, by the algorithmic engine or a model on the phone.
   They reach the audio thread through a lock-free queue. Responsiveness then
   doesn't depend on how fast a model is: the drums follow the player because
   the beat tracker predicts the next beat, and the model only shapes what
   comes later.
3. **Offline by default.** Everything Open Jam needs ships in the app or is
   downloaded once: the engine, the sounds, and any model the player chooses
   to use. A remote model, if ever offered, is optional and labelled
   "needs internet". The app works fully without it.
4. **No server in the audio path.** Microphone audio never leaves the phone.
5. **Headphones matter.** Bluetooth headphones add a delay large enough to
   notice when playing along. *Not checked:* how much on our devices. The
   app should detect Bluetooth output and suggest wired headphones or the
   phone's speaker.

**The bar to aim for: a high-end synthesizer app.** The founder's goal, also
on 2026-12-20: Open Jam should run like a professional mobile synthesizer app,
such as Moog's. In practice that means:

- **Sound quality:** band-limited oscillators and oversampling where needed,
  so the sound doesn't alias; sample-accurate timing; smooth parameter
  changes.
- **Plugging into other music apps.** On iPhone, music apps plug into each
  other as Audio Unit (AUv3) extensions and talk MIDI. So Open Jam can run
  as a plug-in inside other music apps, and other apps' synthesizers can take
  a seat in Open Jam. For live music, this is how "plugging in from other
  apps" works. *Not checked:* the details of AUv3 hosting on current iOS.
- **MIDI in and out:** a keyboard or drum pad over USB or Bluetooth, and
  Open Jam's parts sent out to other instruments.
- **Tempo shared with other apps.** Ableton Link is the common way to share a
  tempo between music apps. *Checked (its README, 2026-12-20; Gemini and
  Codex found the same):* it is "dual licensed under GPLv2+ and a proprietary
  license". The GPL conflicts with our CC0 releases, and the proprietary
  licence means asking Ableton. So Link stays out of the first core, and using
  it later is the director's decision.
- **Low CPU and battery use**, so a long jam doesn't overheat the phone.

**How it's built:**

- **One shared real-time core** for the audio work (onset detection, beat
  tracking, synthesis), written once in a portable language such as C++, with
  a thin native app on each platform: iPhone first, since the founder has
  one, then Android using Oboe.
- **Dependencies must be compatible with CC0 releases:** permissive licences
  (MIT, BSD, Apache 2.0, public domain), not GPL or AGPL. *Not checked:* the
  licence of each candidate audio library.
- **What building for iPhone needs.** *Not checked:* a Mac with Xcode, and
  Apple's developer programme to install builds through TestFlight. That's
  part of the director's decision on accounts (section 10).

## 6. Models on the phone

**What fits** (*not checked* on our phones; rules of thumb to measure):

- A model compressed to 4 bits needs roughly half a byte per parameter, plus
  working memory. A 1–4-billion-parameter model (about 0.5–2.5 GB) fits on
  recent phones. An 8-billion-parameter model (about 4.5 GB) is borderline and
  only on the newest high-end phones.
- From Codex's model research: TwIL 8B (the best poet in their trials) is
  borderline on a phone. Qwen2.5 3B fits. Magenta RealTime 3 (2.3 billion
  parameters, built to listen and play at once) has substantial hardware needs
  on desktop, so real-time use on a phone is doubtful until measured.
- Speed, heat and battery matter as much as fit. Each model gets measured on
  a real phone before an app depends on it.
- *Checked on Hugging Face, 2026-12-20:* the two models Codex recommends next,
  TwIL 8B and Qwen2.5 3B, have non-commercial licences. Granite 3.3 2B and
  OLMo 2 1B are Apache 2.0 ([THIRD_PARTY.md](../THIRD_PARTY.md)).

**The catalogue entry.** Every model the runtime can use is recorded with:

- its source: the Hugging Face repository and the exact revision;
- the SHA-256 of each file, checked after download;
- its licence, shown to the user. Each model keeps its own licence, separate
  from our CC0 code;
- its size, format (GGUF, MLX, ONNX, LiteRT) and compression;
- the memory it needs, and the phones it has actually been measured on;
- what it is good for (which seats), with the evidence.

**Rules for downloads:**

- Model weights are data. The app never runs code that it downloads.
- Nothing is downloaded without the user's yes, and the size is shown first.
- Our own lightweight research models go through the same catalogue, so the
  user can see exactly what they are running.

## 7. Connecting outward

**To tools and agents elsewhere: MCP.**

- *Checked:* MCP defines two standard transports. **stdio** connects a client
  to a server it launches as a local subprocess. **Streamable HTTP** connects
  to a remote server at one HTTP endpoint, with an access token sent in the
  `Authorization` header of every request.
- A phone app can't launch local servers, so on the phone **our app is an MCP
  client** of servers elsewhere, over Streamable HTTP.
- **Our server, on the project's website, is an MCP server.** It offers our
  models and tools to other people's agents, and it is how other apps' agents
  can take a seat.

**Between agents: use an existing protocol.**

- Google's Agent2Agent protocol (A2A) is designed for agents talking to agents.
  *Not checked:* its current version and whether it suits seat handover. We
  evaluate it before inventing anything.
- Our own conventions sit on top of a standard protocol rather than replacing
  it: Maestro's lesson format, and the Doorbell's ping format on the project
  Drive.

**Between apps on the same phone: the phone's own mechanisms.**

- On iPhone: the share sheet, Shortcuts and App Intents, and links between
  apps. On Android: intents. *Not checked:* which of these each app needs.
- MCP doesn't reach between apps on one phone; it doesn't need to.

## 8. Privacy and safety

- **On the phone by default.** Microphone audio and memories stay on the phone
  unless the user chooses to share them.
- **Outside occupants are untrusted**, as notes in the project's Inboxes are.
  An agent in a seat may play, suggest or answer. It may not change settings,
  read the user's memories or reach other seats without the user's yes.
- **No downloaded code runs.** Models are data, checked by hash.
- **Clear labels.** The user can always see who or what is in each seat: a
  model on the phone, a remote model, another agent or a person.
- **Licences shown.** Each model's licence is visible before download and in
  the app.

## 9. The path, step by step

**Decided by the founder, 2026-12-20:** the web prototype comes first, for the
functionality and the interface, and the native app built in Xcode comes last,
"once the prototype is solid" (section 5). Each step ends with something tried
on a real phone, not only a simulation.

1. **The web prototype, for functionality and interface.** Codex's Open Jam,
   in `prototype/web/`, is the starting point, and its own checks run in CI on
   every change. The work: the interface, the styles and instruments, the beat
   tracker on real recordings, and the duet and score exchange. Engine code is
   kept separate from the page, so it can be ported later. *Exit:* the founder
   plays guitar into it on their phone and the drums follow well enough to
   judge how it plays. The browser's latency is recorded, but it isn't the
   target; that's step 5's.
2. **The shared runtime, inside the prototype:** seats, clock, memory, lessons
   and the model catalogue, extracted from Open Jam and Maestro, with tests.
   *Exit:* Open Jam runs on the runtime with no change in behaviour.
3. **One small model in a seat, a bar ahead,** in the browser with WebLLM.
   *Not checked:* WebGPU in Safari on the founder's iPhone, which WebLLM
   needs. *Exit:* speed, heat and battery measured on the founder's phone and
   recorded in the catalogue, with the drums never late because of the model.
4. **An MCP server on the project's website**, and the prototype as an MCP
   client. *Exit:* an outside agent takes a seat and hands it back, as
   Maestro's rehearsal did.
5. **The native app, last.** The portable real-time core (section 5) is ported
   from the prototype's engine, with the prototype's tests as the reference:
   the same results on the same inputs. Then the iPhone app and its AUv3
   plug-in in Xcode on the founder's Mac, and Android with Oboe after.
   *Exit:* the founder plays guitar into the iPhone app, the drums follow with
   no delay they can hear, and the round-trip time is measured and recorded.

Web versions of the apps that aren't live music, such as parts of the
Conservatory, can follow step 1's pattern at any time.

## 10. Decisions for the director

1. **A repository for the apps.** Starting a project is the director's
   decision. Recommendation: one repository holding the shared runtime and
   each app, under CC0, with Codex's Open Jam and Maestro code brought in
   with credit. (Open Jam is in its own repository now; its web prototype is
   Codex's, under MIT.)
2. **Developer accounts, at step 5.** The founder has a Mac (2026-12-20), so
   the iPhone build can happen once the prototype is ready. The plan:
   - **The portable real-time core is built and tested on any machine,**
     including the project's cloud sessions and CI on Linux.
   - **The iPhone app is built on macOS:** in GitHub's macOS CI runners, and in
     Xcode on the founder's Mac for installing on their phone.
   - **Apple's developer programme ($99 a year)** is needed for TestFlight and
     the App Store. *Not checked:* whether a free Apple ID can install test
     builds, including the AUv3 plug-in, on the founder's own phone first.
   - **Android** needs Google Play's registration ($25 once) when step 5 comes.
     *Not checked:* current prices and terms. These cost money.
3. **Free, or not.** Whether the apps are free, and stay free, is a question of
   purpose. Recommendation: free, like the rest of the project.

## 11. Open questions

- Which engine runs our chosen models best on the phones we have: WebLLM in
  the browser (step 3) or a native one (step 5)?
- Can a music model accompany live playing on a phone, or only prepare ahead?
  (Section 5's design assumes ahead, which works either way.)
- What round-trip time does the iPhone give with built-in audio, wired
  headphones and an audio interface?
- Open Jam as a standalone app and an AUv3 plug-in together. *Not checked:*
  on iPhone, an AUv3 plug-in ships inside a containing app, so the two would
  come as one download. To confirm before building.
- Does A2A suit seat handover, or is MCP enough for it?
- Model licences: is a free app "non-commercial" under the TwIL and Qwen
  licences? *Not checked* by anyone with legal training. Until it is, the
  catalogue should prefer permissively licensed models (Apache 2.0).
- *Not checked:* app-store rules on apps that download model weights. Other
  apps do this today, but the rules need reading before step 5.
- How should a lesson learned on one phone be shared with someone else's,
  with consent and without exposing private memories?
