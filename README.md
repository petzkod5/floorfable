# Floorfable

Turn a floor plan into a 3D home you can walk through, paint and furnish.

![A floor plan with furniture, and the view from where you stand](docs/live-plan.webp)

## Join the Alpha

Floorfable is an invite-only Alpha. Open the link in your invitation to join. It works once, within 24 hours. Then explore the sample house: walk around, paint a wall or move a sofa. When you're ready, choose **Upload a floor plan** at the top left. You can close the page while a plan is read, and open the home later. The [studio guide](docs/studio.md) explains the rest.

Something wrong, or a question? Write to support@floorfable.app.

<a id="how-it-works"></a>

## What happens with your plan

- **A PDF stays on your device.** Your browser turns its first 20 pages into pictures and uploads only those. A picture is uploaded as it is.
- **Claude, an AI made by Anthropic, reads the pictures.** It sees whatever is printed on them, such as a name or a street.
- **Floorfable keeps the picture of each floor it read,** without the place and the camera that a phone adds to photos, along with Claude's answer and the home you make.
- **In the app, only you can open your homes.** Admins see how many you have, not what's in them. Whoever runs the server can reach what's stored on it.
- **Deleting a Fable, as a saved home is called, removes the home at once.** Its pictures stay for 7 days in case you want them back, and their files for a day more. Claude's answers go 30 days after they were given.
- <a id="the-privacy-page"></a>**To have your account deleted,** write to support@floorfable.app. An admin removes it with your Fables, readings and answers. The files follow about a day later.

The app's **Privacy** page, linked below its sign-in form, says what else is kept, and which companies are involved. The worker deletes what has run out, once an hour.

## Let AI furnish it

**Design with AI**, the star in the dock, asks what you like: styles, colors, materials, who lives there, what each room is for, a budget and what to avoid. You can skip every question. Then Claude furnishes a room or the whole home with products that stores have in stock, within your budget. You see a preview with the total and a reason for each piece, and nothing changes until you keep it. The [studio guide](docs/studio.md#design-with-ai) says more.

Claude gets your answers, the names and shapes of your rooms, and the names of furniture that stays. It doesn't get the picture of the plan for this.

A design may cost at most $0.50, and each person can have 10 in 24 hours. [Both can be changed](docs/self-hosting.md#designs). What a design usually costs hasn't been measured yet.

## Connect Claude or another app

Claude and other apps that speak [MCP](https://modelcontextprotocol.io) can work on your Fables: look at a home, furnish it, paint it or rename it.

1. Add `https://floorfable.app/api/mcp` in the app as a connector. On your own server, use its address with `/api/mcp`. **Settings** in the studio shows it too.
2. The app opens Floorfable. Sign in, and choose whether it may **only look** or **look and change**.
3. Ask it something, such as "Furnish the bedroom of my Fable".

In Claude Code, step 1 is `claude mcp add --transport http floorfable https://floorfable.app/api/mcp`, and `/mcp` starts step 2.

A connected app sees all your homes, and whoever makes it gets what it reads. **Disconnect** in **Settings** ends that at once. The [studio guide](docs/studio.md#connected-apps) says more.

## Run it

You need [Node](https://nodejs.org) 22.18 or later, but not 26.0 to 26.5.0, and [Docker](https://docs.docker.com/get-started/get-docker/).

```bash
git clone --config core.autocrlf=false https://github.com/petzkod5/floorfable.git
cd floorfable
npm ci
npm run dev
```

Open http://localhost:3000 and sign in as `dev` with the password `dev`. The sample house works right away.

To read your own plans, copy `.env.example` to `.env.local`, add an [Anthropic key](https://platform.claude.com/keys/api-keys) and restart. Never commit that file. Your Anthropic account pays for each reading: [about 3 to 7 cents a floor](docs/evaluation.md).

**Only invite people you trust with your Anthropic credit.** Floorfable reads one home at a time for each person, but only designs have a limit for a day, so one person could use it all up. A [spend limit](https://platform.claude.com/spending/spend-limits) in the Claude Console is the hard stop. [Self-hosting](docs/self-hosting.md) says what else has to be in place before you put it online, and how one Compose file starts everything.

## Read more

- <a id="the-home-menu"></a><a id="the-dock"></a><a id="switching-off-the-single-keys"></a><a id="the-live-plan"></a><a id="changing-the-furniture"></a><a id="adding-furniture"></a><a id="furniture-from-stores"></a><a id="using-the-plan-with-the-keyboard"></a><a id="undo-and-redo"></a><a id="painting"></a><a id="painting-and-turning-with-the-keyboard"></a><a id="homes-with-several-floors"></a><a id="furniture"></a><a id="accounts-and-fables"></a><a id="opening-a-home"></a><a id="walking-through"></a><a id="sunlight"></a><a id="daylight-in-the-rooms"></a><a id="taking-a-photo"></a><a id="graphics-quality"></a><a id="while-the-home-loads"></a><a id="without-3d"></a>[Using the studio](docs/studio.md): walking, painting, furniture, light, photos and all the keys
- <a id="run-it-with-docker"></a><a id="signing-in"></a><a id="sending-email"></a><a id="before-putting-it-online"></a><a id="shared-links-search-engines-and-missing-pages"></a>[Self-hosting](docs/self-hosting.md): Docker Compose, settings, email, sign-in services, [backing up and restoring](docs/self-hosting.md#backups), updates, and [growing](docs/self-hosting.md#growing): what it can take, how to choose `CLAUDE_CALLS_AT_ONCE`, and when to add a worker or more
- <a id="who-can-create-an-account"></a><a id="inviting-someone"></a><a id="admins"></a><a id="managing-people"></a><a id="turning-sign-in-off"></a>[Admin](docs/admin.md): invites, roles, people, turning sign-in off and the last good backup
- <a id="what-a-reading-costs"></a>[Costs and accuracy](docs/evaluation.md) of readings, and how to measure them
- <a id="check-it"></a><a id="releases"></a>[Contributing](CONTRIBUTING.md): setup, checks and releases
- <a id="materials"></a>[Design notes](docs/design-notes.md): the reasons behind surprising code
- <a id="furniture-catalog"></a>[Furniture catalog](services/catalog/README.md): the service that reads furniture stores
- <a id="whats-next"></a>[Open issues](https://github.com/petzkod5/floorfable/issues): what's next
- [Security](SECURITY.md): how to report a problem in private

## Licence

[MIT](LICENSE.md). The furniture, room light, sky data and photo denoiser come from others: see `SOURCES.md` in each folder of `public`.
