# Where the scores come from

The eight MIDI files in `scores/` are J. S. Bach's Partita No. 1 for solo
violin, BWV 1002, as typeset for the Mutopia Project from a reproduction of
Bach's autograph.

- **Mutopia piece:** Mutopia-2013/01/12-180, "Partita I for Solo Violin"
- **Page:** https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=180
- **Licence:** Public Domain, as the files themselves state (the LilyPond
  source's `copyright` field). The typesetter is credited on the Mutopia page.
- **Made with:** GNU LilyPond 2.16.1, which wrote the MIDI files.
- **What we changed:** nothing but the file names. Each file is byte for byte
  as it came in Mutopia's `partita-1-mids.zip`; `cases.json` pins each one's
  SHA-256, and the bench refuses a file that does not match.

| File here | File in Mutopia's zip | Movement | SHA-256 |
|---|---|---|---|
| `1-allemanda.mid` | `violin.mid` | Allemanda | `76a876f07a142a7b263bbc373510c65b69281491ef52356c6b298f2140b440eb` |
| `2-double.mid` | `violin-1.mid` | Double | `51a807104a9b04e568f2658f352b8976fea4a0c9700ff245ec98367b2439ab05` |
| `3-corrente.mid` | `violin-2.mid` | Corrente | `60f879c7cbdc95a9a25e60e633bd7cbcfa2c2ba3120547d277eefc5e45e019ed` |
| `4-double-presto.mid` | `violin-3.mid` | Double (Presto) | `58aa23dad7494dbd8f9df52af291dbdc18c72b3515873e40a40b8969a64927b7` |
| `5-sarabande.mid` | `violin-4.mid` | Sarabande | `e9f42d5799c260bd2d1937d5d1fdf78a5b002ae823767e5f2540570f12b26f2f` |
| `6-double.mid` | `violin-5.mid` | Double | `35a1567aec07000122d5301488e3a2cd141da57047de524c07c0ca663131a0b4` |
| `7-tempo-di-borea.mid` | `violin-6.mid` | Tempo di Borea | `67924849d4045f8f63b4bca3fc6051d01c3d55e2a9be715f8b149bac5d4abbd4` |
| `8-double.mid` | `violin-7.mid` | Double | `a873edff6f591b0da147650bcc60bc029f1283d35b2a0a14a2f2d7f33d8481ef` |

Downloaded on 2026-12-21 from
https://www.mutopiaproject.org/ftp/BachJS/BWV1002/partita-1/ :

| Zip | SHA-256 |
|---|---|
| `partita-1-mids.zip` (the MIDI files) | `cc18258061accad9c3fab474d7fab0b3c3e7cbb56958eb365b3b6c1c359a505c` |
| `partita-1-lys.zip` (the LilyPond source, read but not included) | `fe188ad8bce8c6935ad3c2f92c1657b55a9891a1cbda4c0867522683288107cc` |

## What the bench reads from the LilyPond source

The MIDI files do not mark bar lines. The bench takes three facts per movement
from Mutopia's LilyPond source (`partita-1-lys.zip`), recorded in
`cases.json`:

- **the time signature** (also in each MIDI file, and checked against it);
- **the tempo** LilyPond wrote into the MIDI (also checked against it);
- **the opening upbeat** (`\partial`), which sets where the bar lines fall:
  a sixteenth in the Allemanda, its Double and the Presto; an eighth in the
  Corrente; a quarter in the Tempo di Borea; a dotted quarter in its Double;
  none in the Sarabande and its Double.

Each section of every movement is a whole number of bars counted from its
upbeat, and the MIDI files play each section once, so the bar lines stay on
one grid from the first note to the last. The tests check the note counts and
lengths against a second, independent MIDI reader (Python's mido 1.3.3).
