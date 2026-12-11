# The Legend of Our Family — Dharmesh Birthday Website

A responsive React + Vite birthday website with a luxury black-and-gold design and a Supabase backend.

## Included
- Grand welcome: **THE LEGEND OF OUR FAMILY**
- Responsive 8-photo memory gallery with full-screen lightbox and previous/next controls
- Tap-to-reveal golden wish cards (scratch-card-inspired reveal)
- Birthday wish form (name + message) connected to Supabase
- Private family admin login at `/?admin=1`
- Admin can read wishes and reply to each person
- The sender sees Dharmesh's reply on the same browser/device; the page checks for replies every 12 seconds
- Browser notification permission prompt; notifications can appear while the website is open
- Animated cake with flickering candle flames and floating decorations

## 1. Install and run
Use Node.js LTS. In PowerShell, open the folder that contains `package.json`, then run:

```powershell
npm install
npm run dev
```

Open the URL Vite prints (normally `http://localhost:5173`).

## 2. Create the Supabase backend
1. Visit https://supabase.com and create a project.
2. In the project dashboard, open **SQL Editor -> New query**.
3. Copy all contents of `supabase-setup.sql`, paste it into the editor, and click **Run**. This creates the wishes table, access rules, and the sender-only reply lookup function.
4. Open **Project Settings -> API** (sometimes shown as Project Settings -> Data API). Copy the **Project URL** and the **anon/public key**. Never use a `service_role` key in this frontend project.
5. In the project root, create a file named `.env` (same folder as `package.json`) with:

```env
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

6. Save `.env`, stop Vite with `Ctrl + C`, then run `npm run dev` again.

## 3. Create Papa's private admin login
1. In Supabase, open **Authentication -> Users -> Add user**.
2. Create an email/password account for your father (or an email you control for his admin access).
3. In **Authentication -> Providers -> Email**, turn off/disable public sign-ups if that option is enabled. Do not add a sign-up page to this website.
4. Open the website and visit `http://localhost:5173/?admin=1`.
5. Sign in using that admin email and password. He can read all submitted wishes and send replies.

The SQL policies allow authenticated accounts to manage wishes. Therefore, keep public sign-ups disabled and only create trusted admin accounts.

## 4. Add your 8 real family photos
Put eight images in `public/images/` named exactly:

- `memory-1.jpg`
- `memory-2.jpg`
- `memory-3.jpg`
- `memory-4.jpg`
- `memory-5.jpg`
- `memory-6.jpg`
- `memory-7.jpg`
- `memory-8.jpg`

Use JPG or WebP photos, preferably portrait or square. The included SVGs are just sample placeholders; replace them with your own photos. If using WebP, update the `.jpg` paths in `src/App.jsx` to `.webp`.

## 5. Notifications: what is and is not included
- Replies are saved in Supabase and appear in the sender's **Replies from Dharmesh** section on the same browser/device that sent the wish.
- The site checks for new replies while the page is open. If the visitor grants browser notification permission, it can show a browser notification while the page is open.
- **Background push notifications while the browser is closed are not configured.** Those require a service worker, push subscription storage, VAPID keys, and a trusted server/edge function. They do not require phone numbers, but visitors must opt in. This project deliberately skips that extra push infrastructure for a simpler, safer first version.
- The sender's private token is stored in that browser's local storage. Clearing browser data or using another device means the same visitor won't see their old replies there. They can still send a new wish.

## 6. Build and publish
```powershell
npm run build
```
Upload the generated `dist/` folder to Vercel or Netlify. Add the same `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` environment variables in the hosting dashboard, then redeploy. In Supabase Authentication URL settings, add your deployed website URL to the allowed Site URL / Redirect URLs if needed.

## Notes
- No phone numbers are collected.
- No quiz is included.
- The wish cards reveal a message when tapped (a touch-friendly scratch-card-style interaction).
- The site does not upload photos; the 8 gallery images are static files bundled with the frontend.
