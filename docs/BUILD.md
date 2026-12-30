# Build notes and disclosure

## Development history

The original project history runs from [December 26](https://github.com/Smarttime1/PocketLesson/commit/e370cf0938734f23bf82d3c5264d0320d3df2ec8) through [December 30, 2026](https://github.com/Smarttime1/PocketLesson/commit/bbee255fb70ffdf116bd4ed5aba12b76b1614d2d). The 20 development commits cover the class model, media, role permissions, attendance, offline returns and bilingual interface. The GitHub review guide and screenshot were prepared after the application build. The demo and application source are unchanged by this documentation update.

## Contributions

The student selected PocketLesson, proposed a reusable printed QR linked to the teacher’s page, defined the recorded-lesson and homework flow, specified school type at registration, separate class creation, section-specific cards and two account roles and chose the name, palette and logo option 08 from design alternatives. The brand files come from the earlier December design session for this project.

OpenAI ChatGPT and Codex were used extensively. The assistant proposed refinements such as timestamped questions, generated the implementation, tests, interface copy, graphics and animation code, prepared documentation, and ran technical checks. The local Git commits label this assistance. The source records these changes from the first working files through the bilingual home page.

The two silent physics clips are generated for this demo from the formulas in `scripts/record-lessons.py`. The replay of the force experiment uses a simulation clock. The heavier cart has half the acceleration for the same force. The other clip covers 12 metres in 4 seconds. No recording of a real class, external music or private student data is included.

## External material

- [qrcode-generator 1.4.4](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase, MIT
- [jsQR 1.4.0](https://github.com/cozmo/jsQR), Apache-2.0
- [Manrope](https://fontsource.org/fonts/manrope) and [Noto Sans Arabic](https://fontsource.org/fonts/noto-sans-arabic) via Fontsource, SIL OFL. The PocketLesson lettering uses outlined Manrope.
- The teacher and student mark was prepared with AI-assisted concept art and vector construction. The selected colors are #005953 and #CEF478.

License texts are in [licenses](../licenses/). The offline build includes the QR libraries, fonts and their notices.

## What was checked in v3

The main suite exercises local profiles, a real SQLite database, HTTP routes, the compiled private Worker with simulated D1 and R2, clip permissions, QR decoding, grade review and resubmission, enrollment controls, simultaneous sessions, printable sheets and report export. It also checks the single-file build byte for byte. Test identities are fictional.

A separate software-canvas check renders a class PNG at full resolution and decodes it again at half size. It also generates a PDF, reads the personal QR, joins with a separate account, asks a question at 00:09, saves an absence and reopens the graded work. All requests in this check run in memory.

An earlier Chrome check used the standalone build at widths of 320, 370 and 410 CSS pixels. It exercised Arabic teacher registration, school selection, creating a section and card, publishing the included clip and homework, signing out, registering a student, joining with the displayed code, opening the student ID and submitting the answer. The English signup form and language controls were also checked.

These are functional checks. No pupil data, external judge access, physical printer, two physical phones or school learning outcomes were tested. A future school pilot should use approved test profiles and voluntary participation. Record whether each participant can find a missed lesson, send a timed question and submit an answer without coaching. Separate technical failures from learning outcomes and report the sample size.

## What changed in v4

The offline handoff, optional first-attempt timer, classroom pilot totals, sample-lesson shortcut, rendered class art, bilingual presentation and new checks were built with substantial ChatGPT and Codex assistance. The presentation uses original Blender scenes and a Three.js cart experiment. The presentation examples are fictional. The separate code kit includes the slide source and third-party notices.

The main test suite now covers issuance, duplicate, cancelled and wrong-lesson responses, student access restrictions, Unicode questions, optional timing and subsequent approval in SQLite, the browser model and the simulated Worker. An additional test evaluates the generated offline client's script in a network-free JavaScript context and reads the pixels of the actual QR. These checks do not substitute for a physical classroom trial. See [the field protocol](TRIAL.md).


## Version 6

The interactive presentation and application use the same local build. The presentation flag only chooses the initial screen. Real sign-in, cross-account actions and the on-device lesson are separate from practice memory. The app includes a shared 3D cart experiment, an explicit field-trial entry, per-lesson controls and an anonymous totals export. The experiment is a constant-force model with adjustable mass and time. The standalone classroom uses local browser storage. In the hosted classroom, the server supplies the teacher view. Practice records are never sent there.

The companion film uses views rendered from a disposable SQLite classroom, motion graphics, original instrumental music generated with OpenAI Sound and an embedded physics simulation. There is no spoken narration. Edited views are illustrative. No live pupil measurements or public access are implied. OpenAI ChatGPT and Codex assisted with design, code, testing and visuals.

## Version 7

The rebuilt Arabic and English landing page uses the classroom physics clip and cart model. The two example grading decisions use the classroom follow-up calculation. The voluntary field trial continues to record only real classroom actions. Its synthetic walkthrough supplies no evidence of student outcomes. The example student on the home page is a new, fictional OpenAI-generated illustration.

Read [the demo audit](DEMO.md) for source references, timeline and limitations. The independent classroom edition and its planned assistants are separate work. There is no assistant or bot in this entry.
