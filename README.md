# Portfolio Studio

Walk through James Tercenio’s studio, visit project desks and switch between daylight and night. The room, character, furniture, sun and moon are generated in Three.js. The portfolio runs as a static Vite site.

![The studio with five project desks and a visitor](public/studio.jpg)

## Blender asset pack

[Explore the live studio](https://jam-ownstudio.vercel.app/) to see the 23 Blender models, including the modular visitor, furniture and ceramic planters. The [procedural edition](https://github.com/jamUpstream/portfolio-studio) works without Blender, a purchase or CMS credentials.

The editable pack has no public product link yet. **Buy Blender assets** appears in Stations only when a public HTTPS product page is configured. The link opens in a separate tab, keeping your place in the room. Shopping and file delivery happen on the storefront.

To enable the link, set `VITE_ASSET_STORE_URL` to the public product page in your build environment and rebuild. Use `.env.local` and restart Vite for local development. Leave the variable empty to hide the button. Never use a private download URL, checkout token or payment key.

## Run locally

Use Node.js 22.18 or newer and npm.

```sh
npm ci
npm run dev
```

With no Supabase variables, the studio uses five sample projects and the profile in [content.ts](src/data/content.ts). The development URL `/?preview=12` shows three rooms. The first two rooms are permanent. Each additional group of five projects opens another room.

Walk with WASD or the arrow keys, drag to turn, and use **E** to interact. **M** opens Stations. On a phone, drag the joystick to walk and tap a station to visit it. The question mark opens controls and graphics quality. Switch to `/?read` to browse without the 3D renderer.

### Dancing

While standing, press **Q** or tap the dancer icon. Select one of eight moves by clicking, tapping or using the arrow keys and Enter. Escape dismisses the wheel without changing the current move. Select **Stop** in the center, walk, sit or travel to finish. With reduced motion enabled each move holds a pose.

Dances work in solo mode. To share them in live mode, apply `20261219070000_studio_dances.sql` in the companion CMS after the presence migrations and before deploying the updated client. It keeps a move number on each live player. Earlier clients can still join. Each viewer plays the move locally.

## Configure published content

Copy [.env.example](.env.example) to `.env.local` for local development. The optional data adapter expects the [main portfolio’s schema](https://github.com/jamUpstream/portfolio/tree/main/supabase/migrations) and read access to published rows. The studio has no admin session or content editor.

| Variable | Purpose |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase project URL, paired with the publishable key |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Public browser key for the same project |
| `VITE_STUDIO_LIVE` | Optional shared visits. Use `true` with the presence and chat migrations or `false` for solo mode |
| `VITE_CLASSIC_URL` | Optional destination for Classic view. Defaults to [James’s portfolio](https://jam-isdev.vercel.app/) |
| `VITE_ASSET_STORE_URL` | Optional public HTTPS product page for the [Blender asset pack](#blender-asset-pack) |
| `VITE_SITE_URL` | Optional canonical studio origin for social sharing. Defaults to the Vercel production hostname when available |

Vite embeds public variables in browser code. Keep service-role keys, secret keys, passwords and local environment files out of the build and Git. Restart the dev server after changing a variable. A failed CMS read shows a retry option and never substitutes sample records.

## Live visits

Shared visits default to off outside James’s production Studio. Enable only after installing the main portfolio schema including `20261219001500_studio_presence.sql` followed by `20261219010000_studio_chat.sql` and configuring both Supabase variables. The CMS owner enters through **Site content → Join as James** with a single-use ticket. Guest browsers never receive admin credentials.

In live mode, the interactive view sends a random session token and your outfit, room, position, facing, dance and seat to Supabase. Other visitors see a generated name and the current avatar state. Leaving releases the session. Inactive players disappear after 30 seconds and the server allows a short reconnect window. Up to 24 guests can share the Studio with James. When full or disconnected, visitors can explore solo while the client retries.

Live visitors pick a free arrival point before joining when the roster is available. Visitors can walk through other avatars. They still choose nearby spots at occupied destinations, and walls and furniture stay solid.

### Studio chat

Open the speech icon on the right to read the conversation. Its badge counts new messages from other unmuted visitors while chat is closed. It shows up to 99+ and clears when you open chat. While reading older messages, select **Back to latest** to return to the newest one. Use a visitor’s name button to offer a public greeting. Press Escape to return to the Studio. The mute button hides that sender’s messages and speech bubbles for this visit. Chat is optional and requires live mode.

Messages are public to every room for 24 hours, even after the sender leaves. Each message contains the sender’s public player ID, name and owner status along with plain text and server timestamps. The server accepts up to 200 characters and one message every two seconds per active player. It validates the session and stores a private retry receipt to prevent duplicate sends. The latest 40 messages load first.

The chat migration adds the message table to Supabase Realtime and enables pg_cron. Row-level security excludes expired posts immediately. The `studio-chat-expiry` job runs every minute and removes expired rows and their retry receipts. If hosting your own copy, verify the job is active and that anonymous clients have read-only table access. The public build uses procedural art and supports solo play without Supabase.

### Offline guide

With live mode enabled and James away, his saved avatar greets each visitor at the Studio 01 entrance. The automatic greeting stays out of chat. The guide follows one visitor across rooms and changes guests every 15 seconds when several are present. Click or tap his body, name or speech bubble, or press **E** nearby to stop being followed for this session. He keeps following other interested visitors and wanders between rooms when everyone opts out. Signing in as James retires the guide. Reduced motion keeps the greeting and skips the wave.

The guide uses the existing live session and the `studio_guide` RPC. For a separate Supabase project, install the Studio presence schema first and then the guide turn and reset migrations from the companion CMS. Install the chat schema and `20261219060000_studio_guide_preferences.sql` for opt-outs. On James’s deployed Studio, the guide can post an automated tip or joke at most once every five minutes while following visitors. Guide posts use the normal mute control and 24-hour chat expiry. Without the RPC, the guide stays hidden and the rest of the Studio remains usable.

### Studio lounge and visits

Studio 02 always opens, even without projects. It keeps the benches and hosts projects 6–10. The two counters flank the window when the second room has at most one desk. With more desks the counters move between the benches. Choose **Visits & hearts** in Stations to face them. The portfolio and individual desk hearts remain independent.

A visit counts on the first eligible interactive load in a browser, then on a new load at least 30 minutes later. Refreshes, other tabs, room changes and retries during that window do not add visits. Staying on the page does not start another visit. Classic view, the editor and previews never count.

The migration `20261219030000_studio_visits.sql` defines the total, RPC and cleanup job. Apply `20261219050000_studio_visit_cooldown.sql` after it for the fixed server window. A private receipt stores a hash of a random browser key and an expiry. The browser skips repeat writes after acknowledgement. Browsers blocking site storage only read the total. Clearing site data or changing browsers can create a new visit. This is not a unique-person count.

For a separate deployment, set the allowed origin in `src/core/visits.ts` and the SQL functions to your own domain. Without Supabase the Studio still runs and displays an unavailable total.

### Portfolio and project hearts

Select the portfolio heart in Studio 02, or open Stations. Each desk has a miniature heart and the same action in its project panel. Only confirming the action changes the count. Select it again to undo. A failed save can be retried safely.

The owner deployment uses the companion migration `20261219040000_studio_hearts.sql`. The portfolio and each published project UUID have independent live totals. A random key in browser storage lets the same browser undo its choices. Clearing site data loses access to those choices. This is a lightweight appreciation counter, not a count of unique people.

Other origins use a **Local preview** that resets on reload and never writes to the owner's counters. To host your own live counters, configure your database and match the production origin in both the migration and `src/core/hearts.ts`.

## Check and deploy

```sh
npm run typecheck
npm test
npm run build
npm run preview
```

Import the repository into Vercel with the **Vite** preset, project root `.`, build command `npm run build` and output directory `dist`. Add the two public Supabase variables before deploying for live content. Changing build variables requires another build. Publishing or rearranging CMS projects takes effect when visitors reload.

The local Schibsted Grotesk font includes its [OFL license](public/fonts/OFL.txt).
