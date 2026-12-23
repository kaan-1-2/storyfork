# Design Review

A review of the integrated screens (23 December 2026). It compared the screens written by different members and walked through the full demonstration in Turkish and English.

| Finding                                                                             | Decision                                                                             | Status |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ------ |
| The brand mark was a letter Y without a meaning                                     | A logo: an open book from which paths grow. Used in the header, tab and empty covers | Done   |
| The "Connection" tab was a developer tool in the visitors' menu                     | Removed from the menu; the page stays at `/status`                                   | Done   |
| A Turkish search did not find Turkish titles                                        | The search matches both titles and ignores accents                                   | Done   |
| An empty story form looked like a dead button, because the errors were far above it | The first field with a mistake receives the focus, in every form                     | Done   |
| When time ran out, the story chose for the reader                                   | Hesitating costs a candle; the choice stays with the reader                          | Done   |
| Earlier choices were rarely mentioned again                                         | Twenty lines in sixteen chapters recall an earlier choice                            | Done   |
| The same picture moved behind every sentence                                        | Weather, light, camera and pulse follow the words of each sentence                   | Done   |
| Authors and administrators saw English titles in the Turkish interface              | Bundled titles are translated there too                                              | Done   |
| Turkish texts mixed formal and informal address; the password hint spoke of bytes   | One informal voice; "at least 8 characters"                                          | Done   |
| Opening the preview cancelled a passed validation                                   | The result is kept as long as the story is unchanged                                 | Done   |
| Authors could only pick a catalogue cover                                           | Authors can upload a photo of their own                                              | Done   |
| Some spoken button names differed from their visible text                           | Corrected and covered by a test                                                      | Done   |
| The first visit downloaded every page and all Turkish stories (1,569 kB)            | Loaded on demand: 457 kB                                                             | Done   |
| The author preview shows a still picture, not the moving scene                      | Accepted: the preview is for checking text and paths                                 | Open   |
