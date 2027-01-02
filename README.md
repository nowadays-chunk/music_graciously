# Music Graciously

Music Graciously is an AI-focused music platform for learning, composing, generating, transcribing, editing, and exporting music through clean symbolic formats such as MIDI, MusicXML, score PDF, and rendered audio.

## Architecture article

The project includes a dedicated architecture page:

- Page: `/music-architecture`
- Purpose: explains the recommended technical roadmap for AI music transcription, symbolic generation, rendering, desktop/mobile apps, GPU workers, and export formats.

## Complete design image

The architecture page uses the complete Music Graciously design image below:

![Complete Music Graciously design](public/assets/design/compelete-design-music-graciously.png)

Image path in the repository:

```txt
public/assets/design/compelete-design-music-graciously.png
```

Public URL path inside the Next.js app:

```txt
/assets/design/compelete-design-music-graciously.png
```

This image is intentionally used as a key visual asset for the `/music-architecture` page and should remain available for the full-screen architecture viewer.

## Core stack

- Next.js frontend
- MUI interface components
- MusicXML, MIDI, PDF, GP5, and audio-focused product direction
- Planned AI pipeline with source separation, transcription, symbolic generation, rendering, and export workflows

## Product direction

Music Graciously is being shaped around three major AI music systems:

1. **Transcriptor** — audio to stems, notes, MIDI, MusicXML, and PDF.
2. **Composer** — user preferences to symbolic MIDI and MusicXML generation.
3. **Renderer** — MIDI to WAV, MP3, FLAC, or high-quality instrument playback.

## All-instrument learning exercises

The student and teacher dashboards share an instrument-aware practice studio for all
eight instruments exposed by the Play instrument selector:

- Guitar
- Piano
- Violin
- Bass
- Trumpet
- Saxophone
- Ukulele
- Double Bass

The shared exercise library covers technique, scales, arpeggiated chord tones, rhythm,
and ear-training reference sequences. Each instrument has its own practice guidance and
links to its existing instrument visualizer. Practice sessions record the selected
instrument, exercise type, note sequence, and tempo in the existing metrics field.

Teachers can publish assignments for any of the eight instruments. Assignment targets
carry a versioned metadata marker in the existing description field; student submissions
store instrument and exercise assessment metadata in existing practice-session JSONB.
No database migration is needed.

Audio pitch assessment uses concert-pitch note names for all instruments. It is most
reliable on isolated monophonic notes. Piano chord stacks, ensemble recordings, and
polyphonic passages are not automatically graded; piano exercises should be recorded
one note at a time for this assessment version. Trumpet and saxophone targets should be
entered as sounding (concert) pitches rather than written transposed notes.

## Guided instrument fingering practice

The shared instrument studio includes a step-by-step fingering coach for all eight
supported instruments. It labels each exercise note with its octave, tracks completed
steps, provides instrument-specific technique reminders, and links to the existing
instrument visualizer's fingering display for keyboard, fretboard, fingerboard, valve,
and saxophone-key views.

The walkthrough uses the exercise's semitone intervals to calculate octave labels,
including descending arpeggio notes. Saxophone defaults to D major when entering the
fingering workflow from the default C root because the current saxophone fingering
visualizer's mapped note set begins at D4. Wind-instrument exercise note names remain
in concert pitch; the UI reminds learners to account for written transposition.
