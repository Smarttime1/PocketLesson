# PocketLesson

**Cosmo Hacks 2026 · Middle/High School · Iraq**  |  [دليل الاستخدام بالعراقي](docs/AR.md)  |  [Build history and AI use](docs/BUILD.md)

[![PocketLesson home page with a physics lesson paused at nine seconds and a button to try the interactive classroom](docs/home.jpg)](demo/PocketLesson.html)

**What happens when a student misses class and has no internet at home?** A teacher hands over one file containing a recording, notes and homework. The student can pause at **00:09**, ask a question about that moment and bring the answer back on a QR code or in a file. The teacher checks the student's identity, reviews the work and can jump to the same second. The original absence stays on the register.

The class uses one printed invitation all year. The teacher can add lessons without printing a new code. A separate, single-use code brings an offline answer back to the right student and lesson.

## Try it

**[Open the shared classroom](https://pocetlesson.netlify.app/)** · [العربية](https://pocetlesson.netlify.app/?lang=ar) · [Service status](https://pocketlesson-api.bava600500.workers.dev/health)

For a live test, choose **For teachers**, register with fictional details, create a class and publish a sample lesson. On another device or in a private window, choose **For students**, register a different username, join with the eight-character code and submit an answer. Refresh the class on the teacher's screen to review it. The interactive tour on the home page runs separately and leaves no student records.

Use invented names, an invented school and unique test passwords. Information in this shared test persists. Keep real student data out of this prototype. Browser-only accounts from earlier versions stay on the original device. Register new test accounts for this site.

| Goal | Start here |
| --- | --- |
| Explore both roles | **[Download the interactive HTML](https://github.com/Smarttime1/PocketLesson/raw/refs/heads/main/demo/PocketLesson.html)**. Open it in a full browser and select **Try the interactive demo**. No account needed for the tour. |
| Check the physics | On the home page choose **Physics lesson**. Jump to the question at 00:09. Set the two carts to the same mass and compare their distances. |
| Run a shared class | Use **Node.js 24** and run `node server/start.mjs` from the repository root. [Create two accounts](#run-a-shared-classroom) in separate browser profiles. SQLite stores this classroom. |
| Test a disconnected handoff | [Issue a lesson file](#take-a-lesson-home-without-internet), disconnect and prepare a return. Scan the result twice. Only the first return should enter review. |
| Verify the implementation | Run `npm test`. [Inspect the source map](#source-and-verification), [demo timeline](docs/DEMO.md) and [field protocol](docs/TRIAL.md). |

The tour uses fictional records. The downloadable app stores data in one browser. The shared server supports separate sessions. Please use test data only. No classroom impact figures are claimed.

## Your workspace

- **Home** opens a role-specific dashboard. A teacher can prepare notes and preview physics templates before publishing. A student can join with a code or card image. Practice questions never change attendance, grades or class content.
- **Classes** switches sections. **Inbox** groups work awaiting review, open questions and missed lessons for the current section. **My work** shows a learner their own deadlines, replies, feedback and results.
- **Profile** lets you change your display name and login username with your current password. You can correct the account type until you create or join a class. Previous class cards remain valid. Teachers can change their default school without renaming existing classes.
- **More** opens the tour, guide and field trial. Notes and video markers are private to the account in the current browser. Clearing site storage removes them. Avoid sensitive details on shared devices.

The web client, public Worker, SQLite server and single-file demo are built separately. Deploy `hosted/cloudflare.js` to the existing Worker with its `DB` binding intact to enable profile editing. No schema change is needed. Verify `profileEdit` is true on `/health` and refresh the profile. An older Worker or the private preview keeps profiles read-only.

## How to read the report

If a student misses one class and sends back homework, the absence stays open while a revision is pending. Only teacher approval adds one recovered lesson. This tells a teacher who still needs follow-up. It cannot establish how much anyone learned.

## Explore PocketLesson

The home page has teacher, student and field-trial entrances. The interactive tour is built into the same client. Its example uses an isolated, in-memory classroom with the same permission, lesson, return and review functions. The tour never issues a real invitation. Open the platform from the tour to work with accounts. Append `?show=1&lang=ar` on a server to open the Arabic tour directly, or use `?show=1&lang=en` for English.

A teacher can open **Field trial** after signing in. Choose a section to see totals and use the lesson actions to prepare a file, check returns or review homework. The aggregate export has no names. Timing is optional. The Newton lesson also has the same interactive cart experiment as the tour.

## Try the complete cycle

**Use two separate PocketLesson accounts.** The isolated tour does not sign you in. Choose names and passwords just for testing. Pick an English username with 3 to 32 characters and a password of 8 to 128 characters. Use different usernames for the teacher and student.

Download [PocketLesson.html](demo/PocketLesson.html) and open the saved file in a current browser. Use **Download raw file** on GitHub. English and Arabic are available in the header. The file contains both sample clips, fonts and the QR reader. Keep the same file path and browser for both profiles. Some phone file viewers cannot run scripts. Use the shared server below to test a real database.

1. Choose **For teachers**. Enter a test school, choose public or private, then open **Classes → New class**. Try Grade 11, Section A, Physics. Save the reusable class card and write down the eight-character code.
2. Select **New lesson**. Use the included force clip and set the task “What happens to acceleration when mass doubles at the same net force?” Publish. The same card now points to the new lesson.
3. **Sign out**. Choose **For students**. Enter the code, or read the saved class card image. Choose **Join**. Compare the class card with **Create my ID**. The personal QR contains a membership reference only.
4. Sign back in as the teacher. Open the lesson, choose **Take attendance**, mark that learner absent and save. Check the report before the homework is approved.
5. Sign back in as the student. Use **Catch up**, pause the clip at about 9 seconds and ask why the heavier cart moved less. Submit a solution. The work awaits review.
6. As the teacher, jump to the question's timestamp and reply. Request a revision, have the student resubmit, then give feedback and select **Mark complete**. An optional whole-number grade ranges from 0 to 10.
7. Reopen **Progress report**. One absence with approved work counts as one recovered lesson. The original absence is preserved. The report measures a teacher decision, not time watched or proven learning. Export CSV or print the report.

Teachers can print class cards, individual IDs or the roster's IDs together. A student can print their own ID. Teachers can read an ID image from the attendance screen, check who is present and explicitly save the roll. A printed worksheet includes the task and space to work on paper. Paper results need to be recorded separately. No attendance is inferred from scanning the class invitation.

## Take a lesson home without internet

After enrollment, open a published lesson as the teacher. Select **Offline lesson**, choose a student and download their HTML file. Move it directly to the student's device. The included sample and uploaded clips travel in the file. Linked web videos stay online and only their notes and assignment travel. Test the file in a full browser.

The student can disconnect, watch, pause to ask a question, write an answer and select **Prepare return**. Save the QR image or the answer file before closing. Long answers need the file. Nothing is sent automatically. Back at school the teacher loads the QR photo or file in the same lesson, verifies the student in person, then accepts it for review. Approval is separate and preserves the original attendance.

Each issued code works once for that learner and lesson. The teacher can cancel it. Anyone with a copy can read the lesson or the answer and could write a response. These files are neither confidential nor proof of authorship. Avoid sensitive data and distribute only authorized materials. The illustration on the welcome screen is an example, use the generated class card to enroll.

**Trial results** supports voluntary timed first attempts and anonymous totals. Read the [field protocol and limitations](docs/TRIAL.md) before testing. No classroom results are claimed.

## Run a shared classroom

Use Node.js 24 with the built-in SQLite module. The app needs no npm package installation, API key, paid service or external account. From the project root run

```sh
node server/start.mjs
```

Open [the local classroom](http://127.0.0.1:3000/) in two **separate browser profiles**. A regular window and a private window also work. Two regular tabs usually share a session.

1. In the first profile create a **Teacher** account with a test name, school and school type. In **Classes → New class** choose grade, section and subject. Confirm the school or enter another one. Save the card and note its code.
2. In the other profile create a **Student** account. Enter the code, paste the invitation URL or load a saved PNG of the QR. Press **Join**.
3. Publish a lesson from the first profile. Choose **Refresh** in the second to see the new assignment. Repeat in reverse for submissions, questions and reviews.
4. Restart the server from the same directory to verify that registered accounts and the classroom persist in `.data/school.sqlite`.

For a second device on a **trusted private network**, bind the server to a reachable interface. A Unix shell can use `HOST=0.0.0.0 node server/start.mjs`. In PowerShell, set `$env:HOST="0.0.0.0"` before running the start command. Open the host computer's LAN address and port 3000 in the teacher browser **before** generating the QR. A loopback link points back to the scanning device. Keep the same server address for a printed link to continue working. Use only disposable test data over local HTTP, then stop the process with Ctrl+C.

## Hosted classroom

The Netlify page sends classroom actions to a Cloudflare Worker. Its D1 binding stores accounts, expiring sessions and versioned class records. A tab keeps its own session ticket. Opening a new browser session may require signing in again. The Worker checks permissions on each request. A student who knows the invitation code can enroll in that section.

Two built-in physics clips work in offline lesson packages. Direct HTTPS MP4 and WebM links require a connection. Direct video upload is hidden when the optional R2 binding is absent. The status endpoint checks the three expected table layouts without exposing records. It does not test writes.

To reproduce the deployment with your own test infrastructure, follow these steps.

1. Apply [the schema](drizzle/0000_pocketlesson.sql) to a new empty D1 database once. Bind it as `DB` to a module Worker.
2. Run `npm run build:worker` and deploy [hosted/cloudflare.js](hosted/cloudflare.js). Set `SITE_ORIGIN` to your exact HTTPS frontend origin without a final slash if it differs from the default. Keep credentials out of this repository.
3. Set the public Worker origin in [scripts/build.mjs](scripts/build.mjs) for your deployment. Run `npm run build:cloudflare` and publish only `dist`. Use the intended production origin for sign-in. Alternate preview domains are excluded from cross-origin access.
4. Verify `/health`, then test registration, lesson publication, student submission and review with two disposable accounts. The sign-in burst guard is best effort per Worker isolate unless the optional `AUTH_LIMIT` binding is configured.

The following table compares the two local alternatives.

## Local versions

| | Downloaded demo | Shared classroom |
|---|---|---|
| Classroom | Single browser and file location | One Node process with SQLite |
| Card | Encodes a class code for that local preview | Encodes a join link with the class code |
| Accounts | Test profiles in browser storage | Separate server sessions and registered accounts |
| Uploaded clips | IndexedDB, subject to browser policy and quota | Room-scoped SQLite recordings with range playback |
| Best use | One person exploring both sides | Multiple people or devices on the same server |

Teachers can manage multiple classes. A school, school type, grade, section and subject identify each class for its teacher. Its code stays the same after an edit or a new lesson. Students can join multiple classes. Each lesson has a video and a written task. Optional dates serve as reminders. A revision keeps the last feedback and increments the attempt number. The shared dashboard checks for changes every 30 seconds when idle. Open lessons can be refreshed manually. Save text before leaving a form. Videos can be included samples, a browser-playable MP4 or WebM upload up to 12 MiB, or a direct public HTTPS media link ending in .mp4 or .webm. External links need connectivity and may disclose a viewer's IP address to their host.

<details>
<summary>Optional private hosting adapter for development</summary>


The private preview opens in Arabic on first visit. English is available in the header. Only the owner's signed-in ChatGPT account can access this preview. Use fictional profiles with disposable passwords. Never type your ChatGPT password into PocketLesson.

The private Worker separates profiles within the signed-in visitor's space. Its D1 tables store profiles, sessions and versioned classroom records. R2 stores uploaded recordings. A tab holds a short-lived profile ticket. A fresh session can log back into a registered profile. To test a single device, register a teacher, create a class, copy its link and publish a lesson. Sign out of PocketLesson, create a student profile and enter the class code or link. Submit an answer. Sign out and return as the teacher to review it. The outer ChatGPT account restricts access. An outside judge needs their own copy of this project.

The local shared server and the standalone demo have their own data. The disposable Worker harness in `tests/preview.mjs` is for isolated development only. It simulates the identity header and storage. Never expose it as a service. For the hosted build the private checkout supplies a site-specific `.openai/hosting.json` with its assigned project ID and the D1 and R2 bindings `DB` and `BUCKET`. The portable edition omits that identity. Use the standalone or SQLite instructions above to run the project without a cloud account.

</details>

## Source and verification

| Path | Responsibility |
|---|---|
| `src/core.mjs` | Membership, visibility, submissions, decisions, timestamps and input checks shared by all modes |
| `src/app.mjs`, `src/ui.mjs`, `src/school-ui.mjs`, `src/base.css` | Events, playback, bilingual screens, card export, responsive and print styles |
| `src/campus.mjs`, `src/campus.css`, `src/pdf-card.mjs` | Attendance, recovery, student IDs, printable worksheets, PDF cards and progress exports |
| `src/handoff.mjs`, `src/campus.mjs` | Offline package generation, one-use returns, revision and voluntary measurements |
| `src/landing.mjs`, `src/studio.mjs`, `src/lab.mjs` | Bilingual landing page, isolated tour and interactive cart model |
| `src/local.mjs`, `src/media.mjs` | Local profiles, browser storage and media checks |
| `server/` | HTTP handlers, cookie sessions, SQLite transactions and protected recordings |
| `hosted/`, `drizzle/` | Public classroom Worker, separate private adapter, D1 schema and optional R2 media |
| `scripts/` | Standalone HTML build and optional reproduction of the two clips |
| `tests/` | Automated domain, storage, media, QR, API and interface checks |

```sh
npm test
npm run build
npm run demo
```

The default local build produces `dist/index.html`. The last command also refreshes `demo/PocketLesson.html`. After changing the client or its assets, run that command before testing. The suite compares the downloadable version byte for byte with a new build. The optional clip generator uses Python with Pycairo, DejaVu Sans and FFmpeg with libx264. Both clips are already included.

## Optional card round trip

The main test suite uses Node alone. An additional test renders the branded card through a software canvas, decodes the PNG at two sizes, checks the QR-only export and exercises two profiles against the in-memory Worker. It also verifies the student ID, classroom PDF structure, attendance and grade. It uses the bundled fonts. To run it on a development machine with npm access, use the commands below.

```sh
npm install --no-save --package-lock=false --ignore-scripts @napi-rs/canvas@0.1.80
node tests/card-roundtrip.mjs
```

The optional environment variable `PL_TEST_ORIGIN` only sets the origin encoded in the test card. All requests are handled in memory. No browser automation or live user records are involved.

## Scope of this prototype

- Netlify builds the public client. The downloaded demo is separate. The public API requires a connection, and offline homework travels back via the teacher.
- The standalone owner can inspect browser data. Storage-restricted viewers may keep changes only until the tab closes or prevent local registration and file uploads. Switch to a full browser or run the SQLite edition if storage or Web Crypto is unavailable.
- The local Node server checks room membership and role, stores salted scrypt verifiers and uses HttpOnly session cookies. Student responses contain that student's own work and questions. When enrollment is open, a code grants entry to any registered student who has it. Keep invitations private and close enrollment under **Student IDs** when the class is full. Existing members retain access. The visual identity card is a classroom reference, not a way to prove legal identity.
- This is a hackathon prototype. Real school use would need HTTPS with secure cookies, a stronger enrollment policy, account recovery, managed video storage, backups, retention controls and a privacy review. Limits include 40 classes per teacher, 120 members and 120 lessons per class. Storage limits can be reached sooner, especially on the hosted preview with its per-class record size cap. School deployment and learning outcomes have not been tested.

## Lesson collections

Teachers can put one lesson in Homework, Full material and Exam material. The class list filters one copy by tag and search term. Selecting the active tag clears it. Older lessons remain available in Homework and Full material. Each lesson keeps one practice task, recording, attendance record and submission history.

المدرس يحدد قسم واحد أو أكثر وقت نشر الحصة. الطالب يقدر يفلتر الدروس حسب الواجبات والمادة الكاملة ومادة الامتحان. الحصة المشتركة تحتفظ بتسليم واحد حتى إذا ظهرت بأكثر من قسم. كل حصة تتضمن تمرين.
