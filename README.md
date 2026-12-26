<p align="center"><img src="public/assets/logo.svg" width="270" alt="PocketLesson"></p>

# One class card for every lesson

A student misses a physics lesson. The link to the recording has disappeared into a busy group chat. The teacher posted the assignment somewhere else. Even after finding both, the student still needs to explain which part of the recording was confusing.

PocketLesson gives the teacher one printable QR card. Every new lesson and its assignment appear behind that same card. A student can pause at a particular second, ask a private question and submit an answer. The teacher can jump straight to that moment, reply and request a revision.

[Arabic instructions • دليل بالعراقي](docs/AR.md) · [Build notes and AI disclosure](docs/BUILD.md)

## Try it without setup

Download [PocketLesson.html](demo/PocketLesson.html) and open the saved file in a current browser with JavaScript enabled. On GitHub, use **Download raw file** on that page. A file viewer may only show the source. English and Arabic are available in the header. The sample videos and fonts work offline.

1. Choose **Try as teacher**, then **Class card**. Take note of the eight-character code.
2. Select **New lesson**. Keep the included force clip and set a task such as “What happens to acceleration when mass doubles at the same net force?” Publish and check the same code under **All lessons**.
3. Choose **Switch to student**. Open the new lesson and play it. At about 9 seconds, pause and ask why the heavier cart moved less. Enter an answer and submit it.
4. Switch back to the teacher. Click the timestamp to replay the question in context. Reply, then return the submission for a revision with a hint.
5. Switch to the student. The class shows the work that still needs attention. Read the hint, submit the revision and approve it as teacher. Check the reviewed status as student.

The demo uses fictional people and two silent, 14-second physics clips. A fresh demo has no invented submissions or grades. The role switch belongs to the demo pair. Separate registered accounts keep their roles.

## Run a shared classroom

Use Node.js 24 with the built-in SQLite module. The app needs no npm package installation, API key, paid service or external account. From the project root run

```sh
node server/start.mjs
```

Open [the local classroom](http://127.0.0.1:3000/) in two **separate browser profiles**. A regular window and a private window also work. Two regular tabs usually share a session.

1. In the first profile create a **Teacher** account with a test name, a subject and a class. Open the card and copy the code.
2. In the other profile create a **Student** account. Enter the code, paste the invitation URL or load a saved PNG of the QR. Press **Join**.
3. Publish a lesson from the first profile. Choose **Refresh** in the second to see the new assignment. Repeat in reverse for submissions, questions and reviews.
4. Restart the server from the same directory to verify that registered accounts and the classroom persist in `.data/school.sqlite`. A server demo pair belongs to its session. Sign out of a demo to start fresh on the server.

For a second device on a **trusted private network**, bind the server to a reachable interface. A Unix shell can use `HOST=0.0.0.0 node server/start.mjs`. In PowerShell, set `$env:HOST="0.0.0.0"` before running the start command. Open the host computer's LAN address and port 3000 in the teacher browser **before** generating the QR. A loopback link points back to the scanning device. Keep the same server address for a printed link to continue working. Use only disposable test data over local HTTP, then stop the process with Ctrl+C.

## What each version stores

| | Downloaded demo | Shared classroom |
|---|---|---|
| Classroom | Single browser and file location | One Node process with SQLite |
| Card | Encodes a class code for that local preview | Encodes a join link with the class code |
| Accounts | Test profiles in browser storage | Separate server sessions and registered accounts |
| Uploaded clips | IndexedDB, subject to browser policy and quota | Room-scoped SQLite recordings with range playback |
| Best use | One person exploring both sides | Multiple people or devices on the same server |

A teacher has one room. Students can join several. Each lesson has a video and a written task. Optional dates serve as reminders. A revision keeps the last feedback and increments the attempt number. The list updates on actions and manual refresh. Videos can be included samples, a browser-playable MP4 or WebM upload up to 12 MiB, or a direct public HTTPS media link ending in .mp4 or .webm. External links need connectivity and may disclose a viewer's IP address to their host.

## Source and verification

| Path | Responsibility |
|---|---|
| `src/core.mjs` | Membership, visibility, submissions, decisions, timestamps and input checks shared by both modes |
| `src/app.mjs`, `src/ui.mjs`, `src/base.css` | Events, playback, bilingual screens, card export, responsive and print styles |
| `src/local.mjs`, `src/media.mjs` | Local profiles, browser storage and media checks |
| `server/` | HTTP handlers, cookie sessions, SQLite transactions and protected recordings |
| `scripts/` | Standalone HTML build and optional reproduction of the two clips |
| `tests/` | Automated domain, storage, media, QR, API and interface checks |

```sh
npm test
npm run build
npm run demo
```

The build produces `dist/index.html`. The last command also refreshes `demo/PocketLesson.html`. After changing the client or its assets, run that command before testing. The suite compares the downloadable version byte for byte with a new build. The optional clip generator uses Python with Pycairo, DejaVu Sans and FFmpeg with libx264. Both clips are already included.

## Scope of this prototype

- The static configuration in `netlify.toml` builds the single-browser experience. A shared classroom requires the server and persistent storage.
- The standalone owner can inspect browser data. Storage-restricted viewers may keep changes only until the tab closes or prevent local registration and file uploads. Use the included clips and role switch for this case.
- The server checks room membership and role, stores salted scrypt verifiers and uses HttpOnly session cookies. Student responses contain that student's own work and questions. A class code grants enrollment to anyone with a student account, so use fictional details and keep invitations private.
- This is a local hackathon prototype. Public school use would need HTTPS with secure cookies, a stronger enrollment policy, account recovery, managed video storage, backups, retention controls and a privacy review. It has no production hosting or measured learning outcomes.
