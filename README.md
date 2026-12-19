# Portfolio Studio

[Walk through the live studio](https://jam-ownstudio.vercel.app/) · [Read the portfolio without 3D](https://jam-ownstudio.vercel.app/?read) · [Make your own](#make-it-yours)

I’m James Tercenio, a product builder from the Philippines. I turned my portfolio into a studio you can walk through. Each project has a desk. Walk up to a screen to explore the work, sit down with other visitors or head through the left door for a dance break.

![The procedural Studio entrance with five project desks and the visitor avatar](docs/screenshots/01-studio.jpg)

**This is the procedural edition.** Three.js builds the rooms, props and characters in code. The project uses TypeScript and Vite. No Blender install, paid assets or database required.

The live studio also shows my Blender models, including the modular avatar, furniture and ceramics. I’ll offer the editable **Blender model kits** separately. They aren’t listed in a store yet.

## Screenshots

These scenes come from the procedural edition in this repository. Open any screenshot for the full 1920 × 1080 view.

| Explore a project after dark | Step onto the terrace |
| --- | --- |
| [![KEYSMASH desk with the city lights outside](docs/screenshots/04-evening.jpg)](docs/screenshots/04-evening.jpg) | [![Island Coast seen from the terrace](docs/screenshots/03-terrace.jpg)](docs/screenshots/03-terrace.jpg) |
| **Customize your avatar** | **Dance in the Party Room** |
| [![Avatar appearance options and preview](docs/screenshots/02-avatar.jpg)](docs/screenshots/02-avatar.jpg) | [![A visitor dancing by the turntables](docs/screenshots/06-party.jpg)](docs/screenshots/06-party.jpg) |

[See the dance wheel](docs/screenshots/05-dances.jpg) · [Browse all screenshots](docs/screenshots)

## Visit the Trophy Room

Choose **Stations → Trophy Room** or walk through the west gate in Mini Golf Garden. Approach a case and press **E** or tap the prompt.

- **Hall of Fame** shows the top 20 for each arcade game, bowling and mini golf when live sessions are enabled. In golf, fewer strokes wins. Local play puts your own results on the plaques.
- **Your achievements** shows six personal bests saved in this browser, including your basketball streak.
- **Studio stats** shows total visits and portfolio heart clicks. One visitor can leave several hearts.

![The Trophy Room with a gold cup, five miniature game trophies and an open journal](docs/screenshots/14-trophy.jpg)

## Play the Mini Golf Garden

Choose **Stations → Mini Golf Garden** or walk through the left door in Bowling Alley. The numbered greens form a loop around two rows of garden paths. Start at any tee with **E** or **Play golf**.

Tap or drag on the green to aim. Fine-tune with **Aim**, set **Power**, then press **Putt**. On a keyboard, use **← →** to aim, **↑ ↓** to change power and **Space** to putt. Bank shots off the rails and watch the timing of the moving gates. Reduced motion keeps the gates still.

The six holes have a combined par of 17 and a limit of ten strokes per hole. The lowest total wins. Your best stays in this browser. Live sessions show the top 20 under studio display names. Each visitor plays independently.

![Six numbered greens surrounded by flowering trees and a windmill](docs/screenshots/13-golf.jpg)

## Bowl ten frames

Choose **Stations → Bowling Alley** or take the left door in the Cinema Room. Approach the lane and press **E** or tap **Bowl**. Tap or drag on the lane to aim the dotted line. Adjust **Aim** and **Power**, then press **Roll**. On a keyboard, use ← and → to aim, ↑ and ↓ for power, and **Space** or **Enter** to roll.

Everyone gets their own game, so you can play at the same time. A strike or spare in frame ten earns bonus throws. Your best stays in this browser. With live sessions enabled, other visitors see when you’re bowling and the top 20 show studio names. The browser scores each throw. The server checks proximity at the start, elapsed time and the final score range.

![Ten pins below the retro Bowling sign, with ball racks on both sides](docs/screenshots/12-bowling.jpg)

## Watch Night Flight

Walk through the left door of the Arcade Room or choose **Cinema Room** in Stations. A golden paper plane flies over the coast in *Night Flight*, an original 48-second silent loop drawn in the browser.

Approach one of four chairs and press **E** or tap **Sit**. Choose **Watch film** for a clear view, even if every seat is taken. Pause just your view and use **Back to room** or **Escape** to rejoin the screening. With reduced motion enabled, choose **Play** to start from the lighthouse scene.

![A paper plane flies past the lighthouse on the cinema screen](docs/screenshots/11-cinema.jpg)

## Play in the Arcade Room

Choose **Arcade Room** in Stations or walk through the left door of the Creative Workshop. Approach a cabinet, press **E** or tap **Play**, then choose **Start game**.

| Cabinet | Controls | Goal |
| --- | --- | --- |
| Pixel Rush | A / D, arrow keys or tap either side | Dodge blocks for 10 points per second. |
| Stack Attack | Space or tap | Drop each layer onto the last. Only the overlap stays. |
| Memory Match | Tap a card or use arrows and Enter | Find six pairs in 60 seconds. Finish early for a bonus. |

**Esc** or **×** exits a round. Your browser remembers personal bests. In live mode, other visitors see your current game. Each cabinet shows up to 20 public scores under studio display names, with one best per session. Rankings refresh when you open a cabinet or finish a game. Scores come from the browser and receive basic server checks, so these are friendly competitions.

![Three playable procedural arcade cabinets in the studio](docs/screenshots/10-arcade.jpg)

## Leave a sketch in the Creative Workshop

Choose **Creative Workshop** in Stations or take the left door from the Rooftop Café. Look for the miniature projects on the workbenches. Walk up to the corkboard and press **E** or tap **Open board**.

Choose your paper and ink, then draw on the 16 × 10 grid or leave a note of up to 100 characters. You can do both. With the keyboard, focus the grid, move with the arrow keys and press **Space** to paint. Choose **Pin note** to post.

The live board is public. It shows your studio name with each pin, limits each session to one post every 30 seconds and expires pins after 24 hours. The six newest pins appear in the room. Open the board for up to 24 recent notes. Standalone builds keep pins on this device.

![The procedural workshop with a large corkboard, project miniatures and tool racks](docs/screenshots/09-workshop.jpg)

## Meet at the Rooftop Café

Choose **Rooftop Café** in Stations or walk through the left door of Half Court. Walk up to the striped coffee bar and press **E** or tap **Take a coffee**. Pick one of four chairs to sit and sip. Return your cup at the counter or leave through the right door to head back to the court.

Visitors in a live session share the chairs. Your cup stays on your device. Choose a different landscape in Help or switch to night for a view under the string lights.

![Procedural Rooftop Café with a coffee bar and four chairs](docs/screenshots/08-cafe.jpg)

## Play on Half Court

Choose **Half Court** in Stations or walk through the left door of the Party Room. The right door takes you back.

Stand on one of three shooting circles. Press **E** or tap **Aim**, then press **E** again or tap **Shoot** when the marker reaches the green band. After two baskets the band gets narrower, then moves in each direction before returning to a stationary center shot. The pattern repeats. With reduced motion, moving targets stay at fixed offsets. Move to cancel. A miss resets your streak. Your best streak stays on this device.

In a live session you can see other visitors on the court. Each player practices with their own ball and score.

![A shot in the procedural basketball room](docs/screenshots/07-court.jpg)

## Run locally

Use Node.js 22.18 or newer with npm. Clone the repo and start the development server.

```sh
git clone https://github.com/jamUpstream/portfolio-studio.git
cd portfolio-studio
npm ci
npm run dev
```

Open the local URL printed by Vite. Leave the Supabase variables unset to see five example projects. Try `/?preview=12` during development to see how twelve desks fit across three studios. Open `/?read` for the HTML reader, which also works without WebGL 2.

## Make it yours

1. **Introduce yourself.** In [content.ts](src/data/content.ts), edit `welcome`, `projectCopy.email`, `fallbackProfile` and `previewProfile` for your name, headline, contact links, skills and experience.
2. **Replace the desks.** Edit the `projects` array in the same file. Each entry gets a unique ID. Choose `phone`, `browser` or `window` for the display. Put screenshots under `public/` and reference them from the site root. For example, replace a sample entry with this object.

   ```ts
   {
     id: 'my-project', name: 'My project', device: 'browser',
     year: '2026', tag: 'Web app', pitch: 'A short summary of what I built.',
     overview: ['Who it helps and how it works.'],
     screens: [{ url: '/dashboard.jpg', alt: 'Dashboard showing weekly activity' }],
     link: 'https://example.com/'
   }
   ```

   Use `screens: []` and omit `link` until they’re ready. [Room layout](src/world/layout.ts) follows array order. Studios 01 and 02 stay open, and project 11 opens Studio 03. Each room holds five desks.
3. **Check your name and links.** Update `siteMeta`, the labels in [index.html](index.html), the author in [vite.config.ts](vite.config.ts) and the 1200 × 630 [social preview](public/studio.jpg). Set `VITE_CLASSIC_URL` to your portfolio or your deployed studio’s absolute `/?read` URL. Otherwise Classic view opens [my main portfolio](https://jam-isdev.vercel.app/).

## Take a tour

| Action | Desktop | Touch |
| --- | --- | --- |
| Walk and look around | WASD or arrows, drag to turn | Joystick, drag to turn |
| Open a project, sit or use the DJ booth | E nearby | Tap the action |
| Jump to a room or desk | M | Stations |
| Pick one of eight dance moves | Q, arrows, Enter | Dance, then tap a move |
| Change outfit, lighting or quality | Shirt, sun/moon or ? | Same controls |

Walk or choose **Stop** to finish dancing. Reduced motion turns each dance into a pose. Visit **Studio 02** for benches, the visits counter and portfolio heart. Each project has a separate heart.

### Step onto the terrace

Turn around at the Studio 01 entrance and walk up to the green double doors. Press **E** or tap **Open terrace doors**. Walk through to the railing, then use the same control to close the doors. If you’re in the swing path, step back toward the railing first.

The desktop minimap includes the deck. In live mode visitors can see one another on the terrace. Each person controls their own doors, so nobody can lock another player out.

### Change the view

Open **? → Window view** and pick a landscape. Your browser remembers it across rooms and visits. Use the sun or moon button to change the lighting independently. All three views are [generated in code](src/world/outlook.ts). You can customize the shapes, colors and landmarks directly in Three.js.

| Sage Hills | Island Coast | City Lights |
| --- | --- | --- |
| ![Windmill and pines](docs/hills.jpg) | ![Lighthouse and sailboat](docs/coast.jpg) | ![Moonlit skyline](docs/city.jpg) |

The desktop minimap shows your heading, desk numbers and exits. Click it or press **M** to open Stations. On touch devices, use the Stations button.

### Play music in the Party Room

Take the left door in Studio 01 or choose **Party Room** in Stations. Sound starts muted. Tap the speaker to listen. Open **?** to set music and effects separately. Walk up to the turntables, press **E** or tap **DJ booth**, then pick a track or try an MP3 you have permission to play (up to 5 MiB and six minutes).

The five original tracks range from **Studio hours** (80 BPM) to **Pixel rush** (136 BPM), with **Mango sunset**, **After hours** and **Neon tide** in between. [Web Audio](src/core/audio.ts) plays the [scores](src/core/partyTracks.ts) and synthesizes the effects locally. No stock audio files are bundled in this edition.

In solo mode, only you hear the selection. In live mode, everyone in the room who enables music hears the same track. The booth keeps one temporary upload. A nearby visitor can replace or remove it, and expired uploads are cleaned up automatically. Listeners with music muted skip the download.

## Check and publish

```sh
npm run typecheck
npm test
npm run build
npm run preview
```

Open the preview URL and check a project, your contact details, the DJ booth and `/?read`. Deploy `dist/` to a static host. On Vercel, import your repository, select **Vite**, use root `.`, build command `npm run build` and output `dist`. The solo version works on its own.

## Optional setup

<details>
<summary>Environment variables and published content</summary>

Copy [.env.example](.env.example) to `.env.local` for development. Restart Vite after edits and rebuild for deployment. Browser code exposes `VITE_*` values. Keep secrets, service-role keys, payments and private downloads out of those variables.

| Variable | Purpose |
| --- | --- |
| `VITE_CLASSIC_URL` | Destination of the Classic view button |
| `VITE_SITE_URL` | Canonical origin for sharing. Defaults to the Vercel production host when available |
| `VITE_ASSET_STORE_URL` | Public HTTPS product page. Blank hides **Buy Blender assets** in Stations |
| `VITE_SUPABASE_URL` | URL of your compatible Supabase project |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Public browser key for that project |
| `VITE_STUDIO_LIVE` | `true` opts into multiplayer with the required backend. Defaults off outside my live studio |

The [CMS adapter](src/data/cms.ts) expects published rows from the companion portfolio schema. The CMS, admin editor and database migrations live outside this repository. An empty Supabase project won’t supply those tables. To connect your own source, adapt the queries and case study URL in the adapter. Configured reads show a retry option on failure. Published changes appear on reload.

</details>

<details>
<summary>What the live demo adds and what a compatible backend needs</summary>

- **Presence and dance.** Up to 24 guests can join the owner. Each browser sends a random session token, outfit, room, position, facing, seat and dance state. Guests see generated names. Inactive players disappear after 30 seconds. When full or disconnected, the client retries while you explore solo. The owner joins through a single-use CMS ticket.
- **Chat.** The right-hand chat shows unread messages and a shortcut to the latest post. Messages are public across rooms for 24 hours. Mute hides a sender’s posts and bubbles for this visit. The server limits each player to 200 characters per message and one send every two seconds. Row policies hide expired messages and a minute job deletes them and their retry receipts.
- **Jam's Guide.** When I’m away, my saved avatar greets visitors, switches between interested visitors every 15 seconds and occasionally posts an automated tip. Click the character, name or speech bubble, or press **E** nearby to pause following. Repeat to rejoin the rotation. The guide wanders when everyone opts out. On a solo visit, he takes short breaks in your room and comes back to you. Watch him shoot hoops, play an arcade game, sip coffee, watch the film or dance. His animations leave seats, cabinets and scores available to visitors.
- **Visits and hearts.** An eligible page load counts at most once per browser per 30 minutes. Each tap on a heart button adds one heart. Ten taps give ten hearts. Projects and the portfolio keep independent totals. Rapid clicks save together, with temporary receipts to prevent duplicate retries. With Supabase unset, you’ll see an unavailable visit count and local hearts that reset on reload.

For a matching deployment, install the companion CMS migrations in order, including presence, chat, guide, visits, hearts, cooldown, guide preferences, dances, party seating, DJ playback, terrace bounds, repeated hearts, Half Court, café seats, workshop notes, arcade rankings, cinema seats, bowling, mini golf and the Trophy Room through `20261219200000_studio_trophy.sql`. Check Realtime, access policies and scheduled cleanup jobs. Update the domain checks in [visits](src/core/visits.ts), [hearts](src/core/hearts.ts), [live sessions](src/core/live.ts) and the corresponding database functions. Review the owner labels in `liveCopy` and `guideCopy` before enabling shared sessions.

</details>

The bundled Schibsted Grotesk font includes its [OFL license](public/fonts/OFL.txt).
