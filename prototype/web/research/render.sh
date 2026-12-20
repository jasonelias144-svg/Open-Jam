#!/usr/bin/env bash
set -euo pipefail
out="$1"
mkdir -p "$out"
# Both phone audition mixes are generated from the current player code.
node research/studio.cjs score 4 "$out/Empty-Chair.mid"
node research/voices.cjs score "$out"
node research/voices.cjs marks
pack_jam_audio() {
  ffmpeg -nostdin -loglevel error -f f32le -ar 24000 -ac 2 -i pipe:0 -af "loudnorm=I=-18:TP=-2:LRA=10" -ar 48000 -c:a libmp3lame -b:a 160k -metadata title="$1" -metadata artist="School of Melopoetics" -metadata album="Open Jam" -y "$out/$2.mp3"
}
node research/studio.cjs sound 4 | pack_jam_audio 'The Empty Chair' 'Empty-Chair'
node research/voices.cjs sound | pack_jam_audio 'One Loose Screw / Across the Glass' 'Two-Voices'
node research/answer.cjs score "$out"
node research/answer.cjs sound | pack_jam_audio 'Eight Invitations' 'Eight-Invitations'
