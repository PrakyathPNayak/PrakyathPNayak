# The Four Walls: story and puzzle graph

## Story

**Monsoon, 1986.** A house with four rooms is also a small relay station. Its
night operator, **V.**, runs a late show called _A Shiny Cube_. Listeners phone
in and ask the house to play back something they have lost.

V. went blind the winter before. V. read the station's slates with the fingers,
keyed Morse by feel, and kept the lamp in the study lit with one match a night.
V. was teaching a successor the Braille alphabet and the Morse code, because
nobody can be sure the power will stay on.

**14 July 1986, 3:15 a.m.** The monsoon takes the power during the last
broadcast. V. had set the camera on the desk to shoot the room at the minute
the lights went out, from behind whoever was typing. The photograph is in the
typewriter's roller, and it shows a chair that was not there before.

V. keeps the signal alive. The fuse of the radio, the telegraph key and the
lamp are all that is left. V. sends a last message in Morse: _count the house_,
in an order the successor has to find. V. types a last page, enciphered with
the word the operator used for the lamp, and hides the reel in two halves so no
one can finish the tape by accident. The reel's label says DO NOT PLAY TO THE END.

The chair is the listener. It turns up whenever the tape is replayed, and it
never leaves a room unless someone is sitting in it. It is waiting for the
successor to finish the broadcast.

**Now.** You are the successor. You come in out of the rain. To hear the end
of the tape, you have to read the house the way V. did: by touch, by dots, by
short and long, and by what is in the picture.

### Themes

- **Reading without seeing.** Braille, and the people who learned it in the dark.
- **Signals.** Morse on a telegraph key, and a radio that is talking all the time.
- **Counting.** The house has numbers in it. The order comes from a radio.
- **Being watched.** Photographs keep what happened. The chair keeps who sat down.

### Ending

The tape runs, and the rain on it is tonight's rain. The operator says good night
to the lens. The chair scrapes back. Somebody gets up and goes home. The
ending's message is the portfolio's own: who made the house, and what they build.

## Puzzle graph

Each row is one step. "Where" is the room (wall number in brackets). "Input"
is how the player gives the answer. "Unlocks" is what the step gives.

| #   | Step                                                                                    | Where        | Input                                                                              | Clue lives in                                             | Unlocks                                                                   |
| --- | --------------------------------------------------------------------------------------- | ------------ | ---------------------------------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------- |
| 1   | Crooked frame swings open                                                               | Workshop [1] | Click the picture                                                                  | the frame itself                                          | The primer (a–j in Braille, plus the rule for the rest) and the brass key |
| 2   | Four jars put in the order of the word they spell                                       | Workshop [1] | Drag jars, or arrows on a focused jar                                              | jar labels (Braille cells) + primer                       | **LAMP** (jar word), the matchbox                                         |
| 3   | Oil lamp lit with the match                                                             | Study [3]    | Click the lamp                                                                     | matchbox (inventory)                                      | Light in the study, the chair starts to move                              |
| 4   | Typewriter page deciphered                                                              | Study [3]    | Type the word (Vigenère, key **LAMP**)                                             | cipher line on the page                                   | The photograph, out of the roller                                         |
| 5   | Photograph put on the easel, observed                                                   | Gallery [2]  | Select the picture in pockets, click the easel. Click the photo to look            | the picture itself                                        | The minute: 3:15, the chair in the photo                                  |
| 6   | Wall clock set to the photograph                                                        | Study [3]    | Drag the hands                                                                     | photograph                                                | Stopped clock solved                                                      |
| 7   | Mirror, late, gives up a glass fuse                                                     | Study [3]    | Click the mirror, then the fuse                                                    | mirror (after step 6)                                     | Glass fuse                                                                |
| 8   | Fuse into the radio; Morse transmitted                                                  | Workshop [1] | Select the fuse, click the radio                                                   | radio's signal lamp (visual) and tones (audio)            | Morse message is heard                                                    |
| 9   | Morse keyed back using the torn card                                                    | Workshop [1] | Telegraph key (press = dot, hold = dash), Enter, `/`, Backspace; touch buttons too | torn Morse card on the pad, five letters missing          | Message decoded: COUNT DOORS JARS FRAMES LANTERNS                         |
| 10  | Brass key opens the drawer                                                              | Study [3]    | Use the key on the drawer                                                          | key from step 1                                           | Half the reel                                                             |
| 11  | Safe code: count doors (3), jars (4), frames (9), lanterns (2) in the order from step 9 | Study [3]    | Four wheels                                                                        | Poster (what to count), house (the counts), radio (order) | Other half of the reel                                                    |
| 12  | Reel loaded into the chest, played to the end                                           | Study [3]    | Click both halves, then the chest                                                  | the chest                                                 | Ending                                                                    |

### Cross-room links

- Step 2 (workshop) gives the key for step 4 (study): the cipher word is the jar word.
- Step 1 (workshop) gives the key for step 10 (study).
- Step 9 (workshop) and the house counts (doors on wall 0, jars on wall 1,
  frames on wall 2, lanterns on wall 0) give the safe code in step 11 (study).

### Checks

- Every key is findable before it is needed. The primer and the key come from
  the frame, which is the first thing to open in the workshop. The photograph
  comes after the cipher and before the clock. The radio's order is in the
  workshop, and the counts are everywhere.
- No object is used up in a way that strands the player. The matchbox lights the
  lamp once, and the lamp stays lit. The fuse goes into the radio once, and the
  radio stays on. The photograph can be lifted back off the easel.
- Morse is entered by key, not by typing a letter, so a sound-off player has the
  visual signal lamp as well.
- The portfolio stays reachable. The doors, the project dossiers, the résumé and
  the journal are never behind a puzzle.
