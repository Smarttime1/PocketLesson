# Build notes and disclosure

## Contributions

The student selected PocketLesson, proposed a reusable printed QR linked to the teacher’s page, defined the recorded-lesson and homework flow, requested two account roles and chose the name, palette and logo option 08 from design alternatives. The brand files come from the earlier December design session for this project.

OpenAI ChatGPT and Codex were used extensively. The assistant proposed refinements such as timestamped questions, generated the implementation, tests, interface copy, graphics and animation code, prepared documentation, and ran technical checks. The local Git commits label this assistance. The student should review the code, test the flow personally and describe their actual contributions and AI use accurately to the organizers.

The two silent physics clips are generated for this demo from the formulas in `scripts/record-lessons.py`. The replay of the force experiment uses a simulation clock. The heavier cart has half the acceleration for the same force. The other clip covers 12 metres in 4 seconds. No recording of a real class, external music or private student data is included.

## External material

- [qrcode-generator 1.4.4](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase, MIT
- [jsQR 1.4.0](https://github.com/cozmo/jsQR), Apache-2.0
- [Manrope](https://fontsource.org/fonts/manrope) and [Noto Sans Arabic](https://fontsource.org/fonts/noto-sans-arabic) via Fontsource, SIL OFL. The PocketLesson lettering uses outlined Manrope.
- The teacher and student mark was prepared with AI-assisted concept art and vector construction. The selected colors are #005953 and #CEF478.

License texts are in [licenses](../licenses/). The offline build includes the QR libraries, fonts and their notices.

## What was checked

The test suite covers both storage adapters, a fresh SQLite reopen, access to submissions and recordings, input errors, revision attempts, long-recording timestamps, QR decoding and the standalone build. An internal Chrome run exercised publishing a new class item, switching to the student, asking at 00:09, handing in work, answering, approving and seeing the response from the student's side. The standalone layout was also inspected at 320, 370 and 410 CSS pixels.

These are functional checks. Physical printers, scanning between two real phones, and learning outcomes with a class have not been verified. A useful next test would ask a volunteer with a synthetic profile to find a missed lesson, send a timed question and submit work without coaching. Record completion, time and points of confusion only with their agreement.
