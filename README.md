# Herbarium 🌸

**Live:** [https://herbarium-1.netlify.app/](https://herbarium-1.netlify.app/)

So this started as a little WebGL flower experiment I was messing around with, and I ended up turning it into a full-stack app where you can actually pick a 3D flower (or build a hand-tied bouquet), write a personal letter to someone, seal it, and send them a private link.

Instead of sending a boring text or a generic e-card, whoever you send the link to gets a full-screen 3D point-cloud flower that reacts to their mouse/touch, plus an envelope with a wax seal they have to break open to read your note.

## What's inside

- **7 procedural 3D flowers in native WebGL** (no Three.js here — built with raw WebGL shaders, parametric petal surfaces, edge hairs, and gossamer threads):
  1. White Lilies (*Lilium candidum*)
  2. Red Spider Lily (*Lycoris radiata*)
  3. Blue Spider Lily (*Lycoris caerulea*)
  4. Wisteria (*Wisteria sinensis*)
  5. Velvet Roses (*Rosa damascena*)
  6. Sakura (*Prunus serrulata*)
  7. Moon Lotus (*Nelumbo nucifera*)
- **Write & gift a letter**: Pick a flower, put in their name, who they are to you, the occasion, your letter, a closing signature, wax seal color, and stationery paper (*Warm Vellum*, *Midnight Glass*, or *Moonlit Silk*).
- **Optional secret word lock**: You can lock the wax seal with a question/hint so only they can open it.
- **Sender vs. Receiver view**: Uses a private `senderToken` saved in your browser so when you open your own link you see live read receipts ("Sealed" vs "Opened") and any reply note they send back, without accidentally triggering an open yourself.

## Tech Stack

- **Next.js 15** (App Router, React 19, TypeScript)
- **Native WebGL** (custom GLSL vertex/fragment shaders + deterministic LCG geometry builders)
- **Convex** (database + real-time queries/mutations for letters, read counts, and replies)
- **Tailwind CSS**

## Running it locally

1. Clone the repo and install dependencies:
   ```bash
   git clone https://github.com/SaifanX/herbarium.git
   cd herbarium
   npm install
   ```

2. Connect Convex (this creates `.env.local` with `NEXT_PUBLIC_CONVEX_URL`):
   ```bash
   npx convex dev
   ```

3. Start the Next.js dev server in another terminal:
   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Notes

- Cursor movement creates a subtle breeze across the petals; drag to orbit and scroll to zoom.
- Keyboard shortcuts on the main page: `Space` (pause), `H` (hide UI), `1`–`7` or `ArrowLeft` / `ArrowRight` (switch flowers).

## More by Saifan

- Portfolio: [saifan.dev](https://saifan.dev)
- GitHub: [github.com/SaifanX](https://github.com/SaifanX)
- Other projects: [AirGuard](https://airguard-1.netlify.app) · [Strategos](https://strategos1.netlify.app) · [BBIE](https://bbie-ai4bharat.netlify.app) · [WhiteCell](https://whitecellprotocol.vly.site)
