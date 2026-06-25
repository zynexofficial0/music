# Karsaaz Studio

A browser-based music production studio (online DAW) built with Next.js, Tone.js, and the Web Audio API. Upload audio, record vocals, build beats, apply effects, arrange on a timeline, and export finished songs as WAV.

## Tech Stack

- **Next.js 15** (App Router) + React + TypeScript
- **Tailwind CSS** + shadcn/ui for the UI
- **Framer Motion** for animations
- **Tone.js** for instruments, sequencing, and transport
- **Web Audio API** for routing, effects, and the export pipeline
- **Zustand** for studio state management
- **Supabase** for auth, database, and project storage (with localStorage fallback)

## Setup

```bash
npm install
npm run dev
```

Open http://localhost:3000

### Environment Variables

Create a `.env.local` file (a `.env` is already provisioned in this environment):

```
NEXT_PUBLIC_SUPABASE_URL=your-supabase-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```

If these are absent, the app runs in **demo mode**: auth accepts any email/password and projects save to localStorage. Supabase is already provisioned in this environment.

## Features

### Fully Implemented (v1)

| Feature | Status |
|---|---|
| Premium dark landing page | Working |
| Auth (login/signup) with Supabase + local fallback | Working |
| Dashboard: create, open, duplicate, delete, search projects | Working |
| Studio DAW layout (top bar, left sidebar, timeline, bottom panel, right sidebar) | Working |
| Multi-track system: add, remove, rename, duplicate tracks | Working |
| Audio upload (mp3/wav/ogg) with decode + waveform display | Working |
| Timeline arrangement: drag clips, trim, position | Working |
| Drum sequencer (16-step, synthesized kit) with playback | Working |
| Piano roll / MIDI editor with synth playback | Working |
| Virtual instruments (synth, FM, bass, pad, pluck) | Working |
| Effects rack: reverb, delay, EQ, compressor, distortion, filter, chorus, limiter, noise gate, high/low-pass | Working (Tone.js nodes) |
| Pitch Correction / AutoTune module (key, scale, retune, humanize, amount, bypass) | Architecture + PitchShift node |
| Mixer with channel strips, faders, pan, mute/solo, meters | Working |
| Transport: play, pause, stop, BPM, playhead | Working |
| Mic recording into armed tracks | Working |
| Project save/load (Supabase + localStorage) | Working |
| **WAV export** (OfflineAudioContext render + download) | Working |
| Export modal with progress states | Working |

### Architected for Future Upgrade

| Feature | Status |
|---|---|
| MP3 export | UI present, disabled with "coming soon". Plug an encoder (e.g. lamejs, already installed) into `lib/export/render.ts` |
| Full autotune (pitch detection + resynthesis) | `pitchCorrection` effect uses Tone.PitchShift. See below for upgrade path |
| Undo/Redo | UI placeholders present; wire to a history middleware in the Zustand store |
| Stereo width, de-esser | Effect slots defined; implement as additional Web Audio nodes |
| Cloud audio file storage | Currently in-memory; add Supabase Storage for persistent audio buffers |

## Architecture

```
/app                    Next.js App Router pages
  /login, /signup       Auth pages
  /dashboard            Project management
  /studio/[id]          The DAW editor
/components
  /studio               Top bar, sidebars, timeline, bottom panel, clip editor
  /mixer                Mixer channel strips
  /sequencer            Drum sequencer
  /piano-roll           MIDI editor
  /export               Export modal
  /auth                 Auth form
  /ui                   shadcn/ui components
/lib
  /audio/engine.ts      Tone.js audio engine (transport, instruments, effects, scheduling)
  /export/render.ts     OfflineAudioContext render pipeline
  /export/wav.ts        WAV encoder (AudioBuffer -> PCM -> Blob)
  /project/storage.ts   Project save/load (Supabase + localStorage)
  /supabase             Supabase client + auth helpers
  /studio/store.ts      Zustand store (all studio state + actions)
/types/studio.ts        Data models (Project, Track, Clip, Effect, etc.)
/hooks/use-recorder.ts  Microphone recording hook
```

## Where to Plug In a More Advanced AutoTune Engine

The pitch correction module lives in two places:

1. **`lib/audio/engine.ts`** — `buildEffectNode()` case `'pitchCorrection'`. Currently returns a `Tone.PitchShift`. Replace this with an `AudioWorkletNode` that does real-time pitch detection (e.g. autocorrelation/YIN) and resynthesis (PSOLA or phase vocoder). The effect params (key, scale, retune, humanize, amount) are already passed through and stored in the project.

2. **`lib/export/render.ts`** — `buildOfflineEffect()` case `'pitchCorrection'`. Currently passes through. Implement the same worklet logic for offline rendering so exports include pitch correction.

The UI controls in `components/studio/StudioRightSidebar.tsx` (`PitchCorrectionControls`) are already wired to the store and will drive any engine you drop in — no UI changes needed.

## Notes

- The studio is optimized for desktop. A "desktop recommended" notice appears on mobile.
- Audio buffers are held in memory for the session. For persistence across reloads, audio files would need to be stored in Supabase Storage (the project metadata is already persisted).
- The export pipeline renders drum patterns, synth notes, and audio clips through the offline audio graph with track volume, pan, and enabled effects applied.
