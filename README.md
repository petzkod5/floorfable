# Floorfable

Turn a floor plan into a 3D home you can walk through, paint and furnish.

Floorfable is an invite-only Alpha. Open the link in your invitation to join, and explore the sample house before you upload your own plan.

## Run it

You need Node 22.18 or later and [Docker](https://docs.docker.com/get-started/get-docker/). On Windows, clone the repository with `git clone --config core.autocrlf=false`, or `npm run lint` finds fault with the line endings of every file.

```bash
npm ci
npm run dev
```

Open http://localhost:3000. You start at the sign-in page. Sign in as `dev` with the password `dev`. To try creating an account, [send an invite](#inviting-someone) from **Admin** in the home menu, and open its link in a private window. The emails, with their links, show in the terminal. To read your own floor plans, give the app access to Claude and restart it:

```bash
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
```

To use a key, copy `.env.example` to `.env.local` and paste the key there. Never commit `.env.local`. Each reading is billed to your Anthropic account.

`npm run dev` also starts Postgres, which keeps accounts and Fables, and RustFS, which keeps the pictures of floor plans, in two Docker containers. All checkouts on your computer share the containers, and each has its own database and bucket in them. They only accept connections from your own computer, on ports 15432 and 15433, and keep running when you stop the app. To remove them, for example after `docker-compose.dev.yml` changed, run `docker compose --file docker-compose.dev.yml down`. With `--volumes` that also deletes everything in them, for every checkout.

It also starts the [worker](#the-worker), which reads the plans, and starts it anew when you change something in `src/lib` or `src/server`. Ctrl+C lets the worker finish the plan it's reading, because that's already paid for. Press it again to stop at once.

`npm run dev` brings the tables in its database up to date. For any other database, set `DATABASE_URL` and the `S3_` settings and run `npm run migrate`, which also makes the bucket. The app doesn't start on a database that is older or newer than itself, and says which. After switching to an older branch, `npm run dev` may say that the database is newer. To start over, delete it with the name from the message: `docker exec floorfable-dev-postgres-1 dropdb --username floorfable --force <name>`.

**Fables in a database from before pictures moved to RustFS are deleted** when it's brought up to date, because their pictures were in the database. Accounts, invites and settings stay, and there is nothing else to do.

**Don't put this version on the internet.** Reading a plan needs an account, and you decide [who can create one](#who-can-create-an-account), but there's no limit per person yet, so anyone you let in could spend all your Anthropic credit. For that reason it only accepts connections from your own computer.

### Run it with Docker

Each release has an image for Intel and ARM. It needs a database of Postgres 18 and storage with an S3 interface, such as RustFS. Copy `.env.example` to `.env.docker` and fill in `DATABASE_URL` (`postgres://floorfable:<password>@floorfable-postgres:5432/floorfable` for the database below), `S3_ENDPOINT` (`http://floorfable-rustfs:9000`), `S3_BUCKET` (`floorfable`), a key of your own choice in `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY`, `BETTER_AUTH_URL` (`http://localhost:3000` on your own computer), `BETTER_AUTH_SECRET`, your own address in `ADMIN_EMAILS`, and an [email service](#sending-email). Without an email service, set up [another way to sign in](#signing-in) instead, or nobody can create an account.

These steps need a version after 0.2.0. Until it's released, build the image yourself with `docker build --tag floorfable .` and write `floorfable` in place of `ghcr.io/petzkod5/floorfable:latest`. Start the database and the storage, prepare them and start the app:

```bash
docker network create floorfable
docker run --detach --name floorfable-postgres --network floorfable \
  --env POSTGRES_USER=floorfable --env POSTGRES_PASSWORD=<password> \
  --volume floorfable-postgres:/var/lib/postgresql postgres:18
docker run --detach --name floorfable-rustfs --network floorfable \
  --env RUSTFS_VOLUMES=/data --env RUSTFS_ADDRESS=0.0.0.0:9000 --env RUSTFS_CONSOLE_ENABLE=false \
  --env RUSTFS_ACCESS_KEY=<key id> --env RUSTFS_SECRET_KEY=<secret key> \
  --volume floorfable-rustfs:/data rustfs/rustfs:1.1.0
until docker exec floorfable-postgres pg_isready --host 127.0.0.1 --username floorfable; do sleep 1; done
docker run --rm --network floorfable --env-file .env.docker \
  ghcr.io/petzkod5/floorfable:latest scripts/migrate.ts
docker run --detach --name floorfable --network floorfable --publish 127.0.0.1:3000:3000 \
  --env-file .env.docker ghcr.io/petzkod5/floorfable:latest
docker run --detach --name floorfable-worker --network floorfable --no-healthcheck --stop-timeout 960 \
  --env-file .env.docker --env ANTHROPIC_API_KEY=<key> ghcr.io/petzkod5/floorfable:latest scripts/worker.ts
```

The last container is the [worker](#the-worker), which reads the plans. Only it needs the key for Claude, so leave that out of `.env.docker`.

**To create the first account,** open http://localhost:3000, choose **Forgot password?** and type your address from `ADMIN_EMAILS`. The email has a link to choose a password. Without an email service, use the button of the other service, with an account that has this address. Then sign in and [invite people](#inviting-someone) from **Admin** in the home menu.

Accounts and Fables are kept in the database and their pictures in RustFS, so back both up, the database first. The bucket has to stay private: only the app needs the key, and it asks who may see a picture. The app and the worker keep nothing in their containers. To update, run `docker stop floorfable-worker`, which lets it finish what it's reading, remove both containers with `docker rm --force floorfable floorfable-worker`, and run the last three commands with the new version. The app checks its settings when it starts. If one is damaged or only partly set up, it stops, and `docker logs floorfable` names the setting. `/api/health` says whether the app can use its database.

**Accounts and Fables from 0.1.0 and 0.2.0 aren't taken over.** Those versions kept everything in SQLite, so this one starts with an empty database.

The image runs as if it were online, so the list under [Before putting it online](#before-putting-it-online) applies. Without an [email service](#sending-email), signing up with an email is refused, and people need Google, GitHub, Apple or Pocket ID to sign in.

To check that an image was built by this repo, run `gh attestation verify oci://ghcr.io/petzkod5/floorfable:latest --repo petzkod5/floorfable`. To build your own, run `docker build --tag floorfable .`.

## How it works

1. `src/components/studio/document.ts` opens the file in the browser and draws its pages. A PDF itself never leaves the browser, only pictures of its first 20 pages.
2. The browser uploads the pictures and starts a reading, which waits in a queue in the database. The [worker](#the-worker) takes it from there, and the browser asks every few seconds how it stands.
3. `src/server/find-floors.ts` asks Claude where each complete floor is, leaving out photos, optional extras and engineers' drawings such as framing and wall bracing. It also looks up the roof's shape. With more than one floor, you build the whole home or pick one.
4. `src/server/take-upload.ts` passes each picture on to the storage in small pieces, without ever holding it whole. `src/server/image.ts` then turns the picture of a floor the right way up, cuts off blank borders and resizes it, so the positions Claude reports match its pixels. It takes JPG, PNG, WebP and GIF pictures of up to 20 MB and 50 megapixels, one at a time to save memory. This prepared picture is the one that is kept, without the place and the camera that a phone writes into a photo. The upload is deleted.
5. `src/server/read-plan.ts` sends it to Claude, which returns walls, doors, windows, rooms, stairs and printed measurements in the compact format set by `src/server/reply.ts`.
6. `src/lib/plan/build.ts` works out the real-world scale, squares up the walls, closes the corners and cuts the openings.
7. `src/lib/plan/furniture/furnish.ts` chooses furniture for each room, unless the Fable has an arrangement of its own.
8. `src/components/stage/Stage.tsx` draws the result. `src/lib/plan/walk.ts` stops you walking through walls and furniture.

Claude's answer is kept for the person who asked, so the same picture costs them nothing the next time, until a new version of the app changes the instructions or the model. An answer that looked wrong, or that no home can be built from, isn't used again: upload the file again and Claude is asked again.

## The worker

The web app never asks Claude and never opens a picture. A second process does both: `npm run worker`, or `scripts/worker.ts` in the Docker image. `npm run dev` starts one by itself. Without a worker everything else works, and the studio says that readings are paused.

- **It needs** `DATABASE_URL`, the `S3_` settings, `ADMIN_EMAILS` and the key for Claude. It doesn't start on a database that is older or newer than itself.
- **`CLAUDE_CALLS_AT_ONCE`** is how many questions Claude is asked at once, by all workers together. It's 20 if not set. Above the [rate limits](https://platform.claude.com/docs/en/api/rate-limits) of your Anthropic account, readings fail and people read that Claude is busy. The Claude Console shows your limits. If that happens, use a smaller number.
- **For each person,** one home and one search run at a time. The next home waits, and more than three unfinished ones are refused.
- **You can start several.** They share the work and never take the same plan.
- **To stop it,** send SIGTERM or press Ctrl+C. It finishes what it's reading, which can take up to 16 minutes, and leaves the rest to the next worker. If it's killed, its readings show as interrupted after a minute. Nothing is asked again by itself.
- **It prints a line for every floor and every search:** how long it waited, how long Claude took and what it cost. Names, addresses and anything from a plan are left out.

## The home menu

The home fills the window. The button at the top left, with the name of the home, opens a menu:

| In the menu | What it does |
| --- | --- |
| **Name** | Changes the name. The size of the home is below it |
| **Saved** and **Duplicate** | Whether your work is saved, and a second Fable to try something else in. See [Accounts and Fables](#accounts-and-fables) |
| **Choose floors** | Shows after you upload a document with several floors. Pick a floor, or **Build the whole home** |
| **Upload a floor plan** | Opens a PDF or a picture. You can also drop a file anywhere on the page. One plan is read at a time: until it's done or you cancel it, another file is turned away |
| **Your Fables** | Lists what you saved, to open or delete |
| **Plan picture** | The picture of the floor on show, with the walls, doors, windows and stairs that were found, each drawn in its own way, how many doors and windows there are, and anything worth checking. **Enlarge**, or a click on the picture, shows it across the whole window. **Read this plan again** is here too, also for the sample home. You stay in the view and at the place you're in. If that fails, your home stays as it was |
| **Roof** | The shape, the ridge and the pitch of the roof, from 3:12 to 12:12, or as steep as the document says. A change shows the house from outside. When you leave the page, you're back on your floor, or at your place on a walk |
| **Admin** | Shows for admins only. Opens the page to see and manage [people](#managing-people), to choose [who can create an account](#who-can-create-an-account), to [invite people](#inviting-someone) and to read what admins did, in a new tab |
| **Sign out** | Below your email |

What Claude is doing shows under the button in every mode, also while the menu is closed, with **Cancel**. If a plan has to wait, it says so, and how many homes are ahead. Problems show in the same place, and a red dot on the button means that your last changes aren't saved. When a document has several floors, the list of floors opens by itself. If you close it, a note keeps offering it until you pick one.

The menu counts as one of the panels of the dock: opening one closes the other, and Esc closes it. The code is in `src/components/studio/menu`. `use-home-menu.ts` knows which page of the menu is open, and `SaveLine.tsx` is everything about saving on the first page.

![The home menu](docs/home-menu.png)

## The dock

Everything for the 3D view is in one small dock at the bottom. Point at a tool, or move the focus to it, to see its name and key:

| Tool | Key | What it does |
| --- | --- | --- |
| **Plan** | 1 | Shows a live floor plan, with a small window on the view from your place |
| **Model** | 2 | Shows the home from above. Press it again to see the whole home from the start, after you turned, moved or zoomed it |
| **Walk** | 3 | Takes you inside, at eye level |
| **Undo** | Ctrl+Z | Takes back your last change |
| **Redo** | Ctrl+Shift+Z | Puts it back again. Ctrl+Y works too |
| **Furniture** | F | Shows or hides the furniture. The browser remembers it |
| **Add furniture** | | In **Plan**, opens the panel with furniture to [add](#adding-furniture). A finger alone can't use it, so touchscreens don't show it |
| **Paint** | hold E, on a walk | Lets you paint walls, ceilings and frames |
| **Rooms** | R | Lists the rooms of the floor on show, with its size. Click one to go there |
| **Time of day** | | Shows once real sunlight is on. Sets the time, city, date and direction |
| **Settings** | | Daylight, units, [buttons to turn the view](#painting-and-turning-with-the-keyboard), [single-key shortcuts](#switching-off-the-single-keys) and graphics, and the [licences](#licence) of the software inside |
| **Take a photo** | P | Turns the view into a picture |
| **Saved photos** | | Opens the pictures you took in this browser |

Panels open above the dock, one at a time, and Esc closes them. If a tip shows, Esc hides that first. In a very small window, or a page enlarged to 400%, a panel fills the window, and the tool that opened it stays in the corner to close it. The one for adding furniture stands beside the plan, so it can stay open. Letters and numbers do nothing while a field, a list or a slider has the focus. On a Mac, use Cmd in place of Ctrl. **M** goes back and forth between **Plan** and **Walk**, and opens **Plan** from **Model**.

A short line above the dock says what you can do in the view. It goes away once you've done both things it names, such as looking around and walking. This browser remembers that for everyone who uses it. The lines for the keyboard and for painting stay. The ones for the keyboard show once you move the focus with Tab. `src/components/studio/view-hints.ts` has the words, and `src/components/used-hints.ts` remembers what was done.

You can also click a room's name on the home from above, or on the compass while you walk. From above, names never cover each other: where they'd meet, their sizes go first, and then the names of the smaller rooms. Zoom in to see them all, or find any room under **Rooms**. However you pick a room, a short fade puts you on free floor in it, looking along its longest clear line, without the flight in. In **Plan**, picking a room moves you there on the plan. If your system asks for reduced motion, there is no fade. While you paint from above, the names can't be clicked, so you can paint next to them. `src/lib/house/place-in-room.ts` finds the spot, and furniture and stairwells count as taken even while the furniture is hidden.

### Switching off the single keys

If you speak to your computer, or often press keys by accident, switch off **Single-key shortcuts** in **Settings**. Then 1, 2, 3, F, M, P and R, holding E, and the keys that turn the home from above (J, L, I, K, + and −) do nothing, and no tip or line names them. This browser remembers that.

These always work: W A S D and J L I K on a walk, comma and period on a piece of furniture you've chosen, the arrow keys, Page Up and Page Down, Tab, Enter, Esc, Delete, and everything with Ctrl. Without **E**, press **Paint** in the dock on a walk. To change the color there, press Esc to free the mouse and then the color above the dock.

`src/components/studio/dock/studio-tools.ts` is the one list of tools and their keys, and `floor-tools.ts` beside it lists the floors and the keys that change them. `use-open-panel.ts` knows which panel is open, and `goToRoom` in `use-view-mode.ts` is the one way to send someone to a room.

## The live plan

![The live plan](docs/live-plan.webp)

**Plan** draws the floor you're on from the built model, not from your picture: walls, doors, windows, stairs, furniture, the paint on the walls, and the name and size of each room. The blue dot is you, and a small window shows the view from there.

- **Move:** drag yourself, or press anywhere on the floor and drag. Pressing puts you on the nearest free spot of that room. While you drag, walls and furniture stop you as they do on a walk. Hidden furniture doesn't.
- **Turn:** drag the white dot, or drag inside the window.
- **Keys:** the keys for walking work here too. See [Using the plan with the keyboard](#using-the-plan-with-the-keyboard).
- **Stairs:** a click takes you to the other end. Dragging and walking never change the floor: on the stairs you stop partway.
- **The light area** is what the window shows. It ends at the walls and at the edge of the home.
- **The button on the window,** or **M**, makes the view large, so you walk on from the same place in the same direction. **M** brings you back.

The first time, you start in the largest room of the floor, or on the main floor if you come from **Outside**. A garage only counts if there's no other room. After that you're where you were last. If you change to another floor from above, you start in its largest room again.

You can't paint here, so **Paint** is off. A photo shows what's in the window, at the size of the whole view. Names that don't fit in a small room are left out, but the window always says which room you're in. On a touchscreen a note says that changing furniture needs a computer.

`src/components/stage/plan` draws the plan and follows the pointer. `src/lib/house/sight.ts` works out the area in view, and `walk` in `src/lib/house/walk-house.ts` moves you, as on a walk.

### Changing the furniture

![Moving an armchair on the plan](docs/plan-furniture.webp)

In **Plan**, with the furniture shown, you can make the home agree with your own.

- **Move:** drag a piece. The window follows.
- **Turn:** click a piece and press **,** or **.** to turn it by 45 degrees, or drag its round handle to any angle. The keys work while you drag too.
- **Line up with a wall:** hold **Alt** while you drag. A wall within half a meter takes the piece, with its back to the wall. Nothing else pulls at it.
- **Remove:** press **Delete**, or the button beside the piece.
- **Duplicate:** press the button beside the piece. The copy is in your hand, turned the same way.
- **Swap:** press the button beside the piece to put [something from a store](#furniture-from-stores) in its place.
- **Let go:** click an empty place, or press Esc. Esc during a drag puts the piece back.

A piece you hold is green where it can stand. Where it can't, it's red, with a dashed edge and a cross. It can't stand in a wall, in another piece, on the stairs, over their opening, or off the floor. Rugs may lie under other furniture, but not on another rug. Everything else is up to you: doorways, windows, and ways you can't walk any more. Porches, patios and balconies on the plan are floor too, and in an outer door up to half of a piece may stick out. If you let go where it's red, the piece goes back to where it was, and a message says why. In the window, it waits at its last good place. If you put a piece on yourself, you step aside.

A piece can be in a bad place already, for example after a new reading of the plan. It stays there in red, with a dashed edge, until you move or remove it, and you can change everything else meanwhile.

**Reset furniture on this floor**, below the window, brings back the automatic layout of that floor. It only shows once you've changed something. Each change can be undone.

A finger can't do this: on a piece it moves you, not the piece.

`src/lib/plan/furniture/arrange.ts` holds the rules: a floor and one edit go in, and a new arrangement or a refusal comes out. `src/lib/house/floor-to-arrange.ts` finds the walls, stairs and floor for it.

### Adding furniture

![Adding an armchair on the plan](docs/plan-add.webp)

**Add furniture** in the dock opens a panel below the window, with 27 simple types under **Simple**, and [products](#furniture-from-stores) under **From stores**. **By room** starts with what suits the room you're in and follows you, until you pick another room in the list. **By type** sorts by kind. The search knows other common names too, such as "couch" or "TV", and finds the same for one and for many.

- **Place:** drag a type onto the plan, or click it and then the plan. The piece follows the pointer, green or red by the same rules, and the window shows it at its last good place. If you drop it or click where it's red, a message says why and you keep the piece.
- **Turn and line up:** **,** and **.** and **Alt** work as they do when you move a piece.
- **Place more:** hold **Shift** while you click. The next one is turned the same way.
- **Put it away:** press Esc. Changing the mode or the floor, hiding the furniture, taking a photo or opening another home does it too.

The panel stays open while you work, and a second Esc closes it. Picking a type shows hidden furniture again. A floor holds up to 500 pieces, and the app tells you so before you carry one around.

`src/lib/plan/furniture/shelves.ts` lists what each room and each type offers, and the other names. `use-arranging.ts` in `src/components/studio/plan` knows which new piece you hold. If the furniture can't be downloaded, the studio says so and offers **Try again**.

`src/lib/house/nearest-place.ts` finds the free place for a piece that is added with the keyboard.

### Furniture from stores

**From stores** in the same panel shows real products, 24 at a time. Search by name, or use **Filters** for the room, the kind, the price, the width and depth, and what's in stock. Widths and depths are in centimeters or inches, as the Fable is.

Pick a product to see its pictures, options, size, price and stock, and a link to the store. **Place it** puts the chosen option in your hand, and it then works like any other piece, at its true size.

To replace something you have, choose it and press **Swap**. The panel then starts with similar products. The new piece keeps its back where the old one had it and faces the same way. If it doesn't fit, a message says why and nothing changes. **Keep it** stops the swap.

Choosing a product on the plan shows what it is, its price today and the link. If the store has stopped selling it, it stays in your home and says **No longer sold**.

Only things that stand on the floor are listed, so no pendants, wall lamps or wall mirrors. If the stores can't be reached, the panel says so, and everything else keeps working. You can't buy anything in the app.

The panel is in `src/components/stores`. It asks the app's own routes in `src/app/api/furniture`, which need you to be signed in and ask the [catalog](#furniture-catalog).

### Using the plan with the keyboard

![An armchair chosen with the keyboard](docs/plan-keyboard.webp)

Tab goes to the stairs, then to you, then from piece to piece, room by room, starting in your room. The one with the bright ring is the one that the arrow keys move. The line above the dock shows its keys.

| Key | On you | On a piece |
| --- | --- | --- |
| **Arrow keys** | Up and Down walk, Left and Right turn, as on a walk | Move it 10 cm up, down, left or right on the plan |
| **W A S D** | Walk and step aside. Hold Shift to run | Still walk you, so you can look at the piece from another side |
| **Tab**, **Shift+Tab** | To the first piece, or back to the stairs | To the next piece, or the one before |
| **,** and **.** | | Turn it by 45 degrees |
| **Delete** | | Removes it |
| **Enter** | | Goes to its buttons: turn, duplicate and remove. On the stairs, Enter takes you to the other floor |
| **Esc** | | Lets it go, so the arrow keys move you again |

**To leave the plan,** press Esc and then Tab, however much furniture there is.

Hold an arrow key to keep moving. All the steps up to a short pause are one change to undo. A step that isn't allowed leaves the piece where it is, and a message says why. A piece that is already in a bad place can cross others, but has to end in a good one.

**To add a piece,** press Enter on a type in **Add furniture**. It goes to the nearest free place in your room, facing you, and the arrow keys move it at once. Esc then takes you back to the panel. **Duplicate** works the same way, but the copy keeps its direction. If there's no free place, a message says so.

**With a screen reader** you hear the name of a piece, its room and the part of the room it's in, such as "sofa, Living room, left". The messages above the dock are read out: what moved and how far, which way a piece or you now face, what was added, removed or undone, and why something can't be done. You also hear the name of each room you walk into. Left, right, up and down always mean the plan as it's drawn.

`use-plan-keys.ts` in `src/components/stage/plan` knows where Tab goes, and `use-nudge.ts` moves a piece. `src/lib/house/tour.ts` puts the pieces in order and says where they are.

## Undo and redo

One list holds your changes to the paint, the furniture and the roof, and what a new reading of the plan changed. One coat of paint is one step, and so is one piece added, moved, turned, swapped or removed. So is one reading, however much it changed: undo **Read this plan again** and the old walls, rooms, furniture and paint are back together. The same goes for a floor you added and for **Build the whole home**.

A short message above the dock says what was undone, and on which floor if you're on another one. You stay where you are. If you stand where a wall comes back, you move just beside it. If the floor you're on goes away, you see the ground floor. Undo never reads a plan, so it costs nothing, and it doesn't stop a reading that is under way.

The list keeps your last 100 changes and empties when you open another home. The name, the light, the units, the floor and your place aren't in it. While you type, Ctrl+Z belongs to the field you type in.

`src/components/studio/home-history.ts` holds the list. `edit` in `use-home-history.ts` is the one way to make a change that can be undone, and `adjust` beside it the one way to make a change that can't. `dock/use-notice.ts` shows the message.

## Painting

Press **Paint** in the dock and choose a color. You can paint inside walls, ceilings, the frames of doors, windows and passages, and the front door and the garage door.

- **From above:** a click paints a wall, or its top edge. To see a color on the wall first, right-click the wall, choose **Paint** and point at the colors. The one you choose goes on that wall.
- **On a walk:** you don't need the button. Hold **E**, push the mouse toward **Paint** and let go. Choose a color, and a click paints whatever you're looking at. Hold **E** again for another color. Ceilings can only be pointed at here, because they're hidden from above.
- **On a touchscreen:** press **Paint**, choose a color and tap a wall.
- **From a list:** the list button beside the color names everything you can paint in a room. See [Painting and turning with the keyboard](#painting-and-turning-with-the-keyboard).

You paint the floor you're on, so in a house with several floors, switch to a floor or walk there first. You paint one side of a wall up to the next corner, so each room keeps its own colors. **Done** or Esc puts the paint away and switches **Paint** off, also before you've chosen a color. **Read this plan again** starts with bare walls, because the walls may move. **Undo** brings the paint back.

### Painting and turning with the keyboard

Press **Paint** in the dock and choose a color. A list then opens with the walls, the ceiling, the frames and the outside door of one room, each with a name such as "Wall to the kitchen" or "Door frame to the hall". Where two would have the same name, the way they lie is added, by the same compass as on a walk.

- **From above,** choose the room at the top of the list. This is also how you paint a ceiling from there, though you only see it on a walk.
- **On a walk,** the list shows the room you stand in, and changes as you walk into another.
- **Tab** goes from one to the next. The one with the focus gets a bright frame in the 3D view, also behind other walls, and on a walk you turn to face it.
- **Enter** paints it. A message says what was painted. To take paint off, choose **Remove paint** as the color.
- **Esc** closes the list, and once more puts the paint away.

These keys turn the view:

| Key | From above | On a walk |
| --- | --- | --- |
| **J** and **L** | Go around the home to the left or the right | Look left or right |
| **I** and **K** | Look from higher up or lower down | Look up or down |
| **+** and **−** | Closer, or farther away | |
| **Arrow keys** | The same as J, L, I and K, while no button or list has the focus | Up and Down walk, Left and Right turn |

Hold a key to keep turning. J, L, I and K go by their place on the keyboard, like W A S D. With **E** held on a walk, an arrow key pushes toward an action in place of the mouse.

**Without dragging:** press **Use buttons instead** in the line above the dock, which a walk on a touchscreen leaves out, or switch on **Buttons to turn the view** in **Settings**. Small buttons at the left then turn, tilt and zoom with single taps, or look around on a walk. This browser remembers that.

`src/lib/plan/paint/paintable-rooms.ts` makes the list and `src/components/studio/paint` shows it. `src/components/studio/view-pad/view-moves.ts` has the keys and buttons that turn the view.

## Homes with several floors

**Build the whole home** reads every floor and joins them into one house. If one can't be read, a message says why. The others stay in the list, and pressing the button again only reads what's missing. You can also pick floors one at a time; each one you read is added. Add every floor you want before you leave the page, open another Fable or upload another plan: after that, this home can't get more floors. If a document shows two versions of the same floor, the house uses the one you picked last. The other one stays in the list as you left it, with its furniture but without its paint.

A floor that is already in the house stays as it is, with its furniture and paint. That is also true for a floor you read again: **Build the whole home** only adds the missing floors, and picking the floor in the list shows it.

The thin stack at the right edge changes the floor. It has one bar for each floor, basements too, and the bar of the floor you're on is bright. Point at a bar, or move the focus to it, to see its name. On a touchscreen, hold a bar to see its name, or tap it to go there. The name also shows for a moment whenever you change floors.

The arrows at the ends, or Page Up and Page Down, go one floor up or down. In **Model**, the top bar is **Outside**, which shows the whole house with its roof. A home with one floor has **Outside** and **Inside** there, and no stack on a walk or on the plan.

While you walk, every floor is there: take the stairs, or use the stack to go straight to a floor. It follows you as you climb.

`src/lib/house` puts the house together:

- `align.ts` finds how the floors sit on top of each other, by matching outside walls and stairs.
- `join-stairs.ts` joins the two halves of each staircase, because a plan only shows its own side of it. If no stairs are found between two floors, you're told, and the floor stack still gets you there.
- `roofs.ts` builds the roof over the top floor, and lower roofs over whatever sticks out below it, such as a garage or a porch. The shape, the pitch and the way the ridge runs come from the outside views. Without those it's a guess. You can change all three under **Roof** in the home menu.
- `wells.ts` digs out window wells, outside steps and a pit as wide as its door for a basement.
- `standing-doors.ts` opens the front door and rolls up the garage door. `open-leaf.ts` finds a place for the front door against a wall inside, clear of stairs, windows and furniture. If there's none, it isn't drawn.
- `walk-house.ts` decides where you can stand, so you can climb stairs but never fall into a stairwell.

Every floor is 2.5 m high with 30 cm between floors, whatever the drawings say. Dormers and decorative gables aren't built, and the ground is flat.

## Furniture

Living rooms, dining rooms, kitchens, bedrooms, bathrooms, laundries and offices get simple furniture at real sizes. Other rooms stay empty. A small room gets what it needs most and nothing else: a bathroom a toilet and a washbasin before a shower, a dining room a table, a study a desk. A room called powder room, half bath, WC, toilet or lavatory never gets a shower. **Furniture** in the dock hides it, and then you can walk where it stood. You can [change it on the plan](#changing-the-furniture).

Fixed rules in the browser place it, so it costs nothing and the same plan always looks the same. Large pieces stand against walls, 80 cm stays clear on both sides of every door and passage, and nothing taller than 1 m stands in front of a window. `src/lib/plan/furniture/ground.ts` checks that every room can still be reached on foot. Whatever doesn't fit is left out, so a small or oddly shaped room may stay nearly empty. These are ordinary pieces for judging space. You can swap them for [real products](#furniture-from-stores).

The models are Kenney's Furniture Kit, which is in the public domain (CC0). `public/furniture/SOURCES.md` lists where each came from. To change a size, edit `src/lib/plan/furniture/catalog.ts` and run `node scripts/make-furniture.ts <folder>` with the `Models` folder of the kit, which isn't in this repo. `SOURCES.md` says where to download it.

## Accounts and Fables

The app opens at the sign-in page, `/login`, and the studio at `/` needs an account. Your work there is kept as a **Fable**: the picture of every floor, what Claude read from it, the roof, the furniture, the paint, its name, the units and the sun settings. Open it from **Your Fables** in the home menu, on any device you sign in on.

There's no save button. A floor plan becomes a Fable as soon as it's read, and the sample home once you paint it, rename it or change its roof. Looking around, the units and the light don't count. After that, each change is saved about a second later, undo and redo too. The menu says **Saved**, **Saving** or **Not saved, trying again**.

- **If the app can't be reached,** your work stays on screen and is tried again, with growing pauses and as soon as the network is back. Opening another home, signing out or closing the tab asks first.
- **If the Fable was changed in another tab or on another device,** nothing is written over. Saving stops, and you choose: load the newer version, or keep yours as a duplicate.
- **If it was deleted somewhere else,** you can save what you see as a new Fable.
- **If your session ends,** sign in again in another tab. Saving then goes on by itself, but only for the same person.
- **Duplicate** saves your last changes, makes a second Fable with its own furniture, paint and roof, and goes on in that one. Its name ends in "copy" until you type another. What you change after pressing it belongs to the duplicate only.
- **Deleting the Fable on show** leaves the home on screen. It becomes a new Fable if you change it again.

You can keep 50. At 50, a new floor plan is refused before anything is sent to Claude, even if it was read before, because there'd be no place to keep it. Reading a floor of a Fable you already have still works.

A Fable has room for 8 floors. If a document has more, pick up to 8 of them, one at a time.

The furniture is kept as an arrangement (`src/lib/arrangement.ts`): up to 500 pieces, each with its place, its angle and who put it there. A Fable whose furniture nobody has changed keeps none, and the usual rules furnish it each time it opens. The 3D model isn't stored either; it is built again from the plan.

The pictures of all your Fables may take up 1 GB, which is enough for hundreds of floors: a prepared picture is at most about 4 MB, and usually far less. Duplicates share theirs. When that's full, a new floor plan is refused and a message says what helps: usually deleting a Fable. What you have can still be changed and saved. Pictures that no Fable uses any more are kept too, so that **Undo** and **Save it as a new Fable** still work. With them it's 2 GB.

If the storage for pictures can't be reached, your Fables still open and are saved. Only the plan picture and new uploads have to wait, and a message says so.

Fables are kept in Postgres, and their pictures in RustFS or any other storage with an S3 interface. `npm run dev` has [both of its own](#run-it), and everything else uses those in `DATABASE_URL` and the `S3_` settings. Back both up, because they are the only copy. Answers from Claude are files in `.cache/readings`, or in the folder that `FLOORFABLE_CACHE_DIR` names. Without them, a plan that is uploaded again is paid for again. If 0.1.0 or 0.2.0 left a `.data/` folder, it holds the accounts and Fables from then. This version doesn't read it.

### Signing in

[Better Auth](https://better-auth.com) handles sign-in. Signing up with an email and password sends a link to confirm the address, and you can't sign in until you've opened it. Open it in the browser you signed up in, or try to sign in first; anywhere else you're asked to choose a new password, in case someone else used your address. The new one replaces the first. **Forgot password?** sends a link to choose a new one, which also signs you out everywhere. Until you set up an [email service](#sending-email), `npm run dev` prints these emails, links included, in the terminal.

`npm run dev` also comes with a test account: type `dev` as the email and `dev` as the password. It only works in development, never with `npm start` or the Docker image. To do without it there too, put `FLOORFABLE_TEST_ACCOUNT=off` in `.env.local` and restart.

You can also offer Google, GitHub, Apple and [Pocket ID](https://pocket-id.org). Each button appears once its keys are in `.env.local`; `.env.example` lists them. Tell each service to send people back to `http://localhost:3000/api/auth/callback/google`, ending in `github`, `apple` or `pocket-id` for the others. Apple only accepts a public https address, so it can't be tried on your own computer.

- Someone who signs in two ways with the same email gets one account, but only if the email is confirmed both here and by the other service.
- A service that hasn't confirmed someone's email can't be used to sign in. In Pocket ID, an administrator marks emails as verified.
- Passwords are stored as salted scrypt hashes, never as text. Signing in sets a cookie that scripts can't read, good for 30 days, and signing out ends it on the server too.
- Ten wrong passwords for one email locks it for 15 minutes from the last one, even if they arrive all at once or the app restarts. That also stops its owner for a while, unless they reset the password.
- If very many people sign in at the same moment, they wait in line, and everyone else can go on working. If the line is full or the wait takes longer than 10 seconds, you're told that Floorfable is busy, which doesn't count as a wrong password. Choosing a new password through a link and signing up with an invite don't wait behind the others.
- One address gets at most five emails an hour about signing up or a forgotten password, however many people ask. After that, the app answers as always but sends nothing. The last link still works, so nobody can keep you out by asking again and again. Choosing a new password starts the count again.
- Signing up with an email that's taken looks the same as any other sign-up: the page says to check the email for the next step. The owner gets a message about it. If the address was never confirmed, the message has a link to choose the password, and any password chosen before stops working.
- Requests that another website makes through your browser are refused, and other websites can't show Floorfable inside a frame.
- If one service's keys are wrong, only its button stops working.
- You can't delete your own account yet. An [admin](#managing-people) can do it for you.

Signing out goes back to the sign-in page and empties any open Admin tab. If your session ends while you work, the home stays on screen with a note. Its link opens the sign-in page in a new tab, so nothing is lost.

| Sign in | Create an account | On a phone |
| --- | --- | --- |
| ![The sign-in page](docs/sign-in.webp) | ![The page to create an account](docs/create-account.webp) | ![The sign-in page on a phone](docs/sign-in-phone.webp) |
| ![The sign-in page after a wrong password](docs/sign-in-wrong-password.webp) | ![The page that says to check your email](docs/check-email.webp) | |

All account pages show the same room behind one pane. The room is a still picture first, and then a film of 10 seconds that repeats. The film loads after the page, so the form never waits for it, and it plays on while you go from one account page to another. The small button at the bottom right pauses it. If you prefer less motion or save data, the film isn't downloaded and the picture stays. Where the films come from is in [public/sign-in/SOURCES.md](public/sign-in/SOURCES.md).

`src/server/auth.ts` and `src/server/auth-options.ts` set up Better Auth, and `src/server/providers.ts` the other services. `src/server/email.ts` sends the emails and `src/server/smtp-settings.ts` checks the settings for it. `requireSignedIn` in `src/server/signed-in-user.ts` guards pages, and `requireUser` in `src/server/requests.ts` guards the API. `src/server/capped-body.ts` stops reading a request that is over its limit. `src/server/fables.ts` reads Fables, `src/server/save-fable.ts` saves them, and `src/server/pictures.ts` knows whose pictures there are. Every query includes who owns them, so nobody can open, change or delete another person's. In the browser, `src/components/studio/saving/autosave.ts` decides when to save. The cases it covers are in [docs/design-notes.md](docs/design-notes.md#saving-by-itself).

### Who can create an account

Floorfable is invite-only from the first start, in development too. To change it, open **Admin** from the home menu, or go to `/admin`, and choose under **New accounts**. Only a [super admin](#admins) can change it:

| New accounts | Who can create an account |
| --- | --- |
| **Open** | Anyone |
| **Invite only** | People with an [invite](#inviting-someone) |
| **Closed** | Nobody, not even with an invite |

The rule is the same for an email, Google, GitHub, Apple and Pocket ID. It's checked when an account is created and again when its email is confirmed, so an account that someone started earlier doesn't get them in later. People who have an account sign in as before. While [sign-in is off](#turning-sign-in-off), nobody can join, whatever is chosen here.

`ADMIN_EMAILS` lists the super admins, separated by commas. They can always join, whatever the settings say: with another service, or with **Forgot password?**, which sends a link to choose a password. The address has to be confirmed before it counts, so typing yours doesn't make anyone an admin. After changing the list, restart the app. If one of the addresses is damaged, the app doesn't start and the terminal says which. If the list is empty, `npm start` prints a warning. In development, the test account is a super admin too.

- When signing up isn't allowed, every email gets the same answer, so nobody can find out who has an account or who the admins are. Only someone with a real invite link is told what's wrong with it. **Forgot password?** also says the same for everyone, and takes just as long.
- For everyone else, `/admin` and its API look like addresses that don't exist.
- Each change is saved together with who made it, when, and the value before and after. So is everyone who joins, with the invite they used. **Audit log** in the panel shows this to every admin, the newest first and 50 at a time, for everything or only for access, invites or people. Times are in your own time zone. Entries hold the addresses themselves, so they stay readable after an account is deleted. The app can't change or delete an entry.

The rules are in `src/lib/access-rules.ts`, which the server and the browser share. `src/server/joining.ts` applies them to people who join. `adminRoute` in `src/server/admin.ts` guards the API of the panel, and every change goes through `changeAsAdmin` in `src/server/admin-change.ts`. To add a section to the panel, add it to `src/components/admin/sections.ts`. To record a new kind of change, add it to `ACTIONS` in `src/lib/audit.ts` with its group and its sentence.

### Inviting someone

Under **Admin**, open **Invites**, type an email address and choose **Send invite**. Floorfable emails a link that works once, within 24 hours. Whoever opens it can create an account with any email address, or with one of the other services.

The list shows every invite, who sent it, when, and whether it's waiting, expired, used or cancelled. If someone joined with another address than the one it was sent to, the list and **People** show both. A waiting one turns to expired by itself. If the email can't be sent, the invite still works, and you're told to copy the link.

| Button | What it does | Shows for |
| --- | --- | --- |
| **Copy link** | Gives you the link, to send it yourself | Waiting invites |
| **Send again** | Emails a new link that works for another 24 hours. The old link stops working | Waiting, expired and cancelled invites, unless the address has an account by now |
| **Cancel** | Ends the invite right away | Waiting invites |

- **The invite is used up when the person has joined:** with an email address, once it's confirmed. Until then the same link works again, so a mistyped address costs nothing. Only the address that was typed last counts.
- **The invite must still work when the address is confirmed.** Someone who's too late needs a new one.
- **Whoever signed up but hasn't confirmed their email yet** can't join any more once the invite is cancelled or sent again. With the new link they can sign up again, with the same address too.
- **Inviting the same address again** is the same as **Send again**, so an address never has two links that work. An address that already has an account can't be invited.
- **While new accounts are Closed or sign-in is off,** invites don't work, and none is used up or cancelled. They work again if you change it back within their 24 hours.
- **An expired, used, cancelled or replaced link** says which of these it is. Someone who's signed in goes straight to the studio, and the invite stays unused.
- The database doesn't hold the links, only what's needed to check them together with `BETTER_AUTH_SECRET`. Changing that secret ends every invite.

`src/server/invites.ts` stores invites, `src/server/invite-changes.ts` sends and cancels them, and `src/server/invite-link.ts` makes and checks the links.

### Admins

There are three roles. A **super admin** is set on the server, with `ADMIN_EMAILS`. A super admin can make any other person an **admin**: under **Admin**, open **People**, choose the person, then **Make admin** or **Remove as admin**. Everyone else is a **user**. A new role counts from the person's next request, without signing in again.

| | User | Admin | Super admin |
| --- | --- | --- | --- |
| Invite people, send invites again, cancel them and copy links | | yes | yes |
| Block, unblock and delete | | users | users and admins |
| Make or remove an admin | | | yes |
| Choose [emergency exceptions](#turning-sign-in-off) | | sees them | yes |
| Change **New accounts** and **Sign-in** | | sees them | yes |
| Read the audit log | | yes | yes |

- **You can only act on someone with a lower role,** so nobody can act on a super admin or on themselves. The panel leaves out the buttons you can't use, and the server refuses the same things.
- **Take an address out of `ADMIN_EMAILS`** and restart, and that person has the role they had before: admin if someone made them one, otherwise user.
- **A blocked admin can do nothing.** They're an admin again once a super admin unblocks them. If an admin is deleted and joins again, they're a user.
- **The invites of an admin who is removed, blocked or deleted** keep working until they expire.

### Managing people

Under **Admin**, **People** lists everyone with a confirmed account: their address, role, status and number of Fables. Search by email, or show only admins, blocked people or emergency exceptions. Choose someone to see when they joined and were last seen, how they sign in, who invited them and what admins did about their address. Admins see how many Fables someone has, never the Fables themselves.

- **Block** signs someone out everywhere at once. They can't sign in until you choose **Unblock**, and a new password doesn't change that. Their Fables are kept. They read that the account is blocked only after the right password, or after signing in with another service, so strangers can't find out. The page to choose a new password says it too, to whoever has the link from their email.
- **Delete account** asks you to type the address. The account, its sessions, its ways to sign in and its Fables are removed at once, and this can't be undone. The invite they used and the audit log keep the address. They can join again if new accounts allow it, with a fresh account.
- **`ADMIN_EMAILS` wins over a block.** If you add a blocked person's address to `ADMIN_EMAILS`, they can sign in again.
- **One change at a time.** The panel names the person a change is about until it's done, and says if it isn't certain that it worked.
- **Last seen** is saved at most once an hour, when the studio or the panel asks the app for something.

`letIn` in `src/server/people.ts` is the one place that decides whether someone may be signed in. It's asked when a session starts and on every request. `changePerson` in `src/server/managed-people.ts` applies the rules for who may act on whom. To add an action to the panel, add it to `src/components/admin/person-actions.ts`.

### Turning sign-in off

**Sign-in** in the panel is an emergency switch. Turning it off asks first, and says how many people are signed out and who stays. Turning it on again doesn't ask.

| While sign-in is off | Signed out at once? | Can sign in? |
| --- | --- | --- |
| Super admins and emergency exceptions | no | yes |
| Admins | yes | yes |
| Users | yes | no |
| Blocked people | they already are | no |

- **To choose an exception,** open **People**, choose the person, then **Keep signed in during an emergency**. This works before and during an emergency. **Sign out in an emergency** undoes it, and signs them out at once if sign-in is off. An admin can be an exception too. A blocked person stays blocked.
- **Nobody can join or confirm an address,** with or without an invite, except people in `ADMIN_EMAILS`.
- **The sign-in page says that sign-in is paused** and to try again later. A small link opens the form for the people who can use it. Others read the same message after the right password. **Forgot password?** still changes a password, but doesn't let anyone in.
- **A plan that Claude is reading is finished,** and no new reading starts. If the first answer looks wrong, it's used without a second look.
- **Whoever was working** keeps their home on screen, with the note that they were signed out. Once they sign in again, their changes are saved.
- When it's on again, everyone signs in as before, with all their Fables. Sessions that were ended stay ended.
- The audit log says who turned it off and on, and how many people were signed out. People are counted once, however many devices they use.

The rules are `answerSignIn` and `staysSignedIn` in `src/lib/access-rules.ts`, and `src/server/emergency.ts` turns the switch.

### Sending email

Emails go out through any SMTP service once `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD` and `EMAIL_FROM` are set, in development too. `SMTP_PORT` is 587 if left empty. `EMAIL_FROM` is an address, or a name and an address: `Floorfable <no-reply@example.com>`. If only some of them are set, or one can't be right, nobody can sign in and the terminal says which.

- The connection is always encrypted, and the service has to prove who it is with a valid certificate. Port 465 is encrypted from the start. On any other port the service has to offer STARTTLS. If it doesn't, nothing is sent, not even the password.
- A service that doesn't answer is given up on within 15 seconds. The app doesn't wait for it, so pages stay as quick as ever.
- If the service refuses an email for the moment, or can't be reached, the app tries again after 5 seconds, 20 seconds and a minute. An invite is tried again once, after 2 seconds, because the admin waits for the answer. If the service may have taken the email, it isn't tried again, so nobody gets it twice. Restarting the app drops the tries that are waiting; people can ask for another email.
- The terminal says why an email wasn't sent, without the password, the person's address or the text of the email.

Without these settings, `npm run dev` prints emails in the terminal, and `npm start` and the Docker image refuse whatever needs one: signing up and resetting a password.

### Before putting it online

`npm start` needs `DATABASE_URL`, a database of Postgres 18, and the storage for pictures in the settings that start with `S3_`. `npm run migrate` prepares both. If a setting is missing or the database isn't ready, the app stops at once and says why. It also needs `BETTER_AUTH_URL`, which must be https unless it's your own computer, and a `BETTER_AUTH_SECRET` of at least 32 characters. Nobody can sign in until both are right; the terminal says what's wrong.

Sign-in has a limit on requests for each visitor's address. Behind a proxy, tell the app how to find that address, or everyone may share one limit and one person can lock out the rest:

- **Behind Cloudflare,** or another proxy that puts the visitor's address in a header of its own, set `VISITOR_ADDRESS_HEADER` to the header's name: `cf-connecting-ip` for Cloudflare. Only that header counts then, and `TRUSTED_PROXIES` isn't used.
- **Behind a proxy that adds to `X-Forwarded-For`,** set `TRUSTED_PROXIES` to the proxy's address. It takes IP addresses and ranges, separated by commas.

**Anyone who can reach the app without the proxy can fake these headers** and get a new limit with every request. Make sure only the proxy can reach the app, for example with a Cloudflare Tunnel or a firewall.

The header named in `VISITOR_ADDRESS_HEADER` has to hold exactly one address. Requests without it, or with a list or anything else in it, share one limit between them, so leaving it out gains nothing. IPv6 addresses that start with the same 64 bits count as one visitor, because one home usually has them all. If either setting is damaged, the app doesn't start and the terminal says why.

Set `ADMIN_EMAILS` to your own address, or nobody can open **Admin** or join. Set up an [email service](#sending-email) too, or nobody can sign up or reset a password with an email.

Pages may only load and run what comes from Floorfable itself (`src/server/content-policy.ts`). A proxy that adds scripts of its own to pages has them blocked, so switch such features off. At Cloudflare these are Web Analytics and Rocket Loader. Pictures of store products are the one thing from elsewhere: set `CATALOG_PICTURES_URL` to the `S3_PUBLIC_URL` of the [catalog](#furniture-catalog), or they stay empty.

A limit on how many plans each person can have read is still missing.

### Shared links, search engines and missing pages

A link to any page shows the same title, sentence and picture in a chat, whoever sends it. Links from emails do too, so an invite or a password link gives nothing away there. The address of the picture starts with `BETTER_AUTH_URL`.

While Floorfable is only for people who are invited, search engines are asked to list none of it (`NOT_IN_SEARCH_ENGINES` in `next.config.ts`). An address that doesn't exist shows **Page not found** with a link to the start. `src/components/PlainPage.tsx` is the look of such a page.

If the app crashes, **Something went wrong** shows instead of the page, with a button to reload (`src/app/error.tsx`, and `src/app/global-error.tsx` if the main layout fails). If only the home or one of its panels fails, the home menu stays, so other Fables can still be opened. Both ask people to write to `support@floorfable.app` and quote a line. For an error on the server, it starts with the `digest` in the server's log. For an error in the browser, which the log doesn't have, it starts with the place in the built code. The time follows, and nothing about the person or their home.

The picture is a photo of the sample house, taken in the app. To make it again:

1. Open the sample in a window of 1800 by 630 pixels, for example with the browser's device toolbar at a pixel ratio of 1. Set **Graphics** to **High**.
2. Press Page Up once, to go upstairs.
3. In **Settings**, switch on **Real sunlight**. Set it to New York, June 21, 2026, 6:00 PM, with the top of the plan facing north.
4. Zoom in two steps with the mouse wheel over the middle of the home.
5. Press P, wait until the photo is done, and download it.
6. Run `node scripts/make-link-pictures.ts floorfable-photo.png` with the name of your file.

Without a photo, the script only makes the icons for phones' home screens. The logo and the name are in `scripts/shared-link`.

## Materials

`src/lib/materials.ts` picks a floor for each kind of room: tile in kitchens, bathrooms and laundries, concrete in garages, paving outdoors, and oak-look boards everywhere else. Walls and ceilings are light plaster. Everything is true to scale, so a board is the same width in every room.

The app paints the materials itself, with nothing to download: wood grain that follows a log's rings, clouded tiles with recessed grout, worn paving, pitted concrete and stippled plaster. `src/lib/textures` holds one recipe for each. A recipe gives the colour and height of any spot, and the heights become the bumps that catch the light. Each picture takes under a second, off the main thread. Plain colours show until then, and stay if a picture can't be painted. A picture of a real room adds soft light that brings out the texture, and dims with the daylight.

To change a material, edit its recipe. Its overall colour is `plain` in `src/lib/materials.ts`, whatever colours the recipe mixes. Sizes are in metres, and the seeds decide where the grain, veins and pits fall.

## Opening a home

A new home opens in **Model**. A Fable opens where you stopped: in the same mode, on the same floor or **Outside**, and in **Plan** and **Walk** at the same place, looking the same way. There's no flight then. If something stands there now, you're put just beside it. If that floor is gone, the Fable opens in **Model** on its main floor.

Only this browser remembers the view, for the last 100 Fables you looked at. It isn't part of the Fable, so on another device or in a browser that keeps nothing, Fables open in **Model**. Deleting a Fable deletes its last view too. A duplicate starts with the view you made it in, and the sample has none until it becomes a Fable. `src/components/fables/last-views.ts` keeps the views, and `src/components/studio/use-last-view.ts` decides when.

From above, a home opens as a flat plan, and its walls rise in a wave from left to right over two seconds. This plays for the sample, for each new reading and whenever you switch floors. You can turn and zoom throughout, and **Walk** finishes it at once. If your system asks for reduced motion, the finished home shows straight away.

`src/lib/plan/rise.ts` sets the timing. Only the drawing changes: the plan always has full-height walls, so walking and sunlight are worked out as usual.

## Walking through

From **Model**, **Walk** flies you down from above and in through the front door, which takes about three seconds. A drag, a tap or any walking key skips to the end, and Esc takes you back above. If your system asks for reduced motion, you start at eye level straight away.

Click the view to look around with the mouse, as in a first-person game; the first Esc gives the mouse back and the second leaves. Dragging works too, and is how you look around on a touch screen. Move with W A S D or the arrow keys, look around with J, L, I and K, and hold Shift to run. The garden reaches 15 m from the home. The last 5 m slow you down until you stop.

The compass at the top shows north, east, south and west, and the rooms in front of you on the same floor, with the distance to the middle of each. Click one to go there. If names would overlap, the nearer room shows. North follows **Top of the plan faces** in the time panel, even while the sunlight is off, and is the top of the plan until you set it. The name and size of the room you're in are at the bottom left, or at the top on a touch screen or in a small window. That keeps the lower corners free for your thumbs. The compass isn't in the Tab order: with the keyboard, press **R** for the list of rooms.

`src/components/stage/pose-store.ts` holds where you are, which way you look, and the floor and room you're in. The compass, the live plan and the room's name follow it, so the rest of the studio isn't drawn again while you move. It works the other way too: whatever writes a place there moves you.

While you move, in either view, large and very sharp screens get a slightly softer picture that is quicker to draw. If frames still come slower than 60 a second, the moving picture also gives up ambient occlusion, reflections and glow, and then as much sharpness as it takes. This holds at both quality levels, until the page is reloaded. A fifth of a second after the view comes to rest, the full picture is back. `src/lib/pixel-budget.ts` lists the steps and `src/lib/pace.ts` picks one.

Plans don't say which door is the front one, so `src/lib/plan/front-doors.ts` works it out: a door from outside into a hallway if there is one, then a living room, then any other room. It never picks a garage door, and uses a door off a patio or balcony only if there's no other. A front porch doesn't count against a door. If no door will do, or the way in is blocked, you come down from above into the largest room. On the way in you see the main floor from above; the floors over it and the roof appear as you reach the door. `src/lib/plan/flight.ts` plans a path that stays clear of the walls and the furniture.

## Sunlight

The light is even by default. Open **Settings** and switch on **Real sunlight** to see where the sun falls for any date, time and city. A sun with the time appears in the dock; click it to set them, and press **Play the day** to watch the light move. Set which way the top of the plan faces, or the sun will come in on the wrong side.

The first city comes from your computer's time zone: the city of that zone, or else one on the same continent and the same side of the equator whose clock agrees with yours all year. If there's none in the list, **Settings** asks for the nearest city, and the light stays even until you pick one. **Use my location** works too. Your browser looks for up to 15 seconds, and you can stop it or pick a city meanwhile. The date can be typed, picked or pasted, from 1950 to 2050.

`src/lib/sun.ts` works out the sun's position, and `src/lib/plan/roof.ts` adds an unseen roof so the sun only gets in through windows and open doors. Every door stands open, including the garage's. Only the front door and the garage door are drawn. Between rooms you see the frame, and you walk past the front door as if it weren't there. Direct sun is accurate. From above, and on Low, light bouncing around a room is only approximated, so rooms without windows look brighter than they would be. From outside and while you walk, the real roof casts the shadows, overhangs included. Neighbouring buildings and trees aren't included. All of this runs in the browser and costs nothing.

While you walk, and through the windows, you see a sky worked out from how air scatters sunlight at that hour, with the sun where the shadows say it is. The light in the home takes its colours from it. From above, the background stays graphite. Clouds, weather and stars aren't included, and night is a plain dark blue, bright enough indoors to find your way around.

The sky needs the High quality level. It loads only once you switch sunlight on: about 160 KB, all from this app. On Low, or if it can't load, the sky is one plain colour that changes with the hour.

`src/components/stage/sky/sky-light.ts` works out the sky's colours and `sky.ts` beside it draws it, using [`@takram/three-atmosphere`](https://github.com/takram-design-engineering/three-geospatial/tree/main/packages/atmosphere). Its data is cut from 33 MB to 130 KB by keeping only the view from the ground; `public/sky/SOURCES.md` lists its source and licence. After updating the package, run `node scripts/make-sky.ts` to cut the data again, and copy the checksums it prints to `src/lib/sky-data.ts`.

## Daylight in the rooms

On a walk at the High quality level, each room is lit by its own windows. Rooms with large windows are brighter, light fades with distance from them, and sun on a wooden floor or a painted wall colours what's around it. By day, white walls are about as bright as on Low. A room without windows stays dimmer, but bright enough to judge its paint.

![A living room, a kitchen, a bedroom and a room without a window at noon, on Low and on High](docs/indoor-light-low-high.webp)

![A living room at dusk and at night, lit by its ceiling lamp](docs/lamps.webp)

The light is worked out on your device when you set off, in a few seconds and without holding up the view, and fades in when it's ready. Moving the sun or painting updates it within half a second; new furniture takes as long as setting off. From sunset, a plain lamp on the ceiling of every indoor room lights it, and so do floor and bedside lamps, all with shadows. Ceiling lamps are part of the house and not furniture: nothing is saved for them, and they can't be moved. From above, they're gone with the ceilings. On Low the same lamps light all rooms evenly and without shadows, as long as you're indoors. The code is in `src/components/stage/indoor-light`.

## Taking a photo

**Take a photo** turns the current view into a near-photographic picture, with light that really bounces from walls and floors. It keeps the camera, furniture and time of day as they are on screen. The picture sharpens as you watch, and the last of the grain is then taken out. **Finish now** does that early, **Cancel** goes back to the 3D view, and a finished photo can be downloaded as a PNG the size of the view.

**Background blur**, below the photo, can be **Off**, **Soft** or **Strong**. It keeps what's in the middle of the view sharp and blurs what's nearer or further. If a window is in the middle, the view outside is sharp. Picking another setting takes the photo again. It starts at **Off** and lasts until the page is closed.

![The same photo with background blur off, soft and strong](docs/background-blur.webp)

Finished photos are also saved in the browser, and **Saved photos** shows them with their home, room, date and time. Click one to see it large. **Delete** asks first. A download is named the same way, such as `Sample house, Kitchen, 2026-12-25 22.05.32.png`. A photo taken from above has no room.

The album keeps your last 20 photos and drops the oldest first. If several people use one browser, everyone has 20 places of their own and sees only their own photos, also after signing out and in again. If the browser has no space left, a new photo isn't saved, and nobody loses one for it. Photos stay on that device and browser, and go if its site data is cleared. This keeps people apart, but it isn't a lock: someone who knows their way around the files of that browser can still find the photos.

Everything is drawn on your own device and nothing is uploaded. It needs a browser with WebGPU and a graphics card it can use; otherwise the button says so. The renderer, [`three-gpu-pathtracer`](https://github.com/gkjohnson/three-gpu-pathtracer), loads with the first photo. So does Intel's [Open Image Denoise](https://www.openimagedenoise.org), a small neural network of about 1.8 MB, all from this app. The code is in `src/components/stage/photo`, and `public/denoiser/SOURCES.md` lists the network's source and licence. Without it, photos still work but take minutes.

## Graphics quality

The view has two quality levels, set under **Quality** in **Settings**:

| | Ambient occlusion | Film-style colour | Reflections in floors, mirrors and dark windows | Glow around the sky and lit lamps | Distance blur, from above only | Real sky, in sunlight | Sun shadows | Light from windows and lamps, on a walk only |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **High** | High | yes | yes | yes | yes | yes | softer with distance | yes |
| **Low** | Low | yes | no | no | no | no | equally soft everywhere | lamps only, evenly |

**Auto**, which is on until you pick a level, starts on High, or on Low for touch screens and devices with two cores or 2 GB of memory. If frames then prove slow, below about 40 a second while the view stands still or well below 60 while it moves, it drops to Low until the page is reloaded. A level you pick yourself is remembered in the browser and never overruled; pick **Auto** to undo that.

**Ambient occlusion** darkens corners and the places where things touch, and can be set by itself to **Off**, **Low** or **High**. Low takes fewer samples and reaches less far. On an integrated Radeon 780M at 2560 by 1440, a still frame indoors takes about 11 ms without it, 13 ms on Low and 14 ms on High. It follows the quality level until you set it, and picking a quality level puts it back. Photos always trace real light, so this doesn't change them.

**Depth of field** blurs what's nearer or further than what you look at on a walk, or point at while painting. It's off until you turn it on, is remembered in the browser, and only works on High. On an integrated Radeon at 1280 by 720 it adds 1 to 2 ms to a frame. Photos have their own setting.

Tile reflects windows and walls more clearly than oak, concrete barely does, and paving not at all; `reflects` in `src/lib/materials.ts` sets how much. All floors share one extra drawing of the home per frame, however many rooms there are (`src/components/stage/reflections/room-reflection.ts`). From above, floors only reflect the walls, a little more strongly than real ones would. The sky counts as brighter in a floor than it's drawn, or windows would hardly stand out from white walls.

A mirror hangs above every washbasin that stands against a wall, unless a door or window is in the way (`src/lib/plan/mirrors.ts`). It's only drawn, never saved, and you can walk as if it weren't there. While you walk, mirrors show the room, and so do windows, faintly, once it's darker outside than in. The home is drawn once more for the one wall that fills most of your view (`src/components/stage/reflections/wall-reflection.ts`). Everything else, and every mirror on Low or seen from above, shows a general picture of a room.

![A bathroom mirror at noon, and a bedroom that shows faintly in its windows at night](docs/mirror-and-night-windows.webp)

`src/lib/quality.ts` holds these rules, `src/components/quality/use-quality.ts` the level in use, and `use-ambient-occlusion.ts` and `use-depth-of-field.ts` beside it the two that are set by themselves; anything that should differ between levels calls `useQuality()`. `src/components/stage/effects/Effects.tsx` sets up the effects, which draw only when the view does. `three` stays below 0.188 because `postprocessing`, which the sky's package asks for, needs it to.

The 3D view draws with WebGPU, and with WebGL 2 in browsers or on graphics cards without it. Both look the same. `src/components/stage/create-renderer.ts` picks one, and the shaders are written once for both, in three.js's shading language.

### While the home loads

The dock is dimmed until it works. From then on you can use it, even though the home isn't there yet: press **Walk** or pick a room, and that's where you are once it is. Only **Take a photo** has to wait. If the home takes longer than about 0.6 seconds, **Loading your home** fades in where it will be. After 20 seconds, a second line suggests reloading the page. If a file it needs can't be loaded at all, **This home can't be shown** takes its place, with a **Try again**.

### Without 3D

If the 3D view can't start, a message takes its place and says what to try. The home menu, your Fables, uploading a plan and **Plan** still work: you can walk on the plan and move furniture. **Model**, **Walk**, **Paint**, **Time of day** and **Take a photo** are off until the view is back.

| The message | When |
| --- | --- |
| **This browser can't show 3D** | The browser has neither WebGPU nor WebGL 2 |
| **3D can't start right now** | The browser has them, but they're switched off, or it blocks them for a while |
| **The 3D view stopped** | Anything else went wrong while starting or drawing |

The last two have a **Try again**, which keeps everything you changed. If the graphics card goes away in the middle, for example during sleep, the view starts again by itself. The message only comes if that fails, or if it happens again within half a minute.

Reloading the page goes back to the sample. A plan that was being read is still read, and Claude's answer is kept, so uploading the same picture again costs nothing while the instructions and the model stay the same.

## What a reading costs

About 1 to 2 cents for a simple plan and about 5 for each floor of a detailed one, such as a set of construction drawings. These choices keep it there:

- **Claude Sonnet 5.6 reads every plan.** Claude Opus 5.6 costs about twice as much, so it steps in only when more than a tenth of the doors and windows match no wall, when no model can be built, or when someone presses "Read this plan again".
- **Claude Haiku 5.5 finds the floors,** for less than a tenth of a cent on a two-page brochure and under half a cent on 18 pages of construction drawings. Only the floors you pick are read in detail.
- **Replies are bare lists of numbers.** The length of the reply is a large part of the price.
- **The instructions are cached,** which makes plans read within five minutes of each other cheaper.
- **Answers are kept,** so the same person only pays for a picture again if they ask for a new reading, if the answer looked wrong, or if a new version changes the instructions or the model. Two tabs that read the same picture at once share one answer.

The [worker](#the-worker) prints the price of every reading, and the database keeps it in `claude_calls`. For a hard limit, set a monthly [spend limit](https://platform.claude.com/spending/spend-limits) in the Claude Console. When it's reached, or the credit runs out, people read that readings are paused and that their Fables are safe. Plans that were read before still open.

People never see what went wrong with a key, a limit or the connection to Claude. The worker prints that, with what to change and the id of the request.

To measure price and accuracy yourself, run [`npm run eval`](#check-it). Its five test plans have 92 doors, windows and passages between them, and for each plan it prints the price and how well the size, walls, openings and rooms match. When the models were compared in December 2026, Haiku missed a few openings without any warning, which is why it isn't the default. The test plans are computer-drawn, so expect real ones to be harder.

## Furniture catalog

A separate service, in `services/catalog`, reads furniture stores in the background and publishes the products that can be placed in a room: a picture of our own, a description, a category and a full width, depth and height for each option. The app asks it over HTTP through `src/server/catalog/client.ts`, so shoppers never wait on a store. [Furniture from stores](#furniture-from-stores) shows what it holds.

It has its own dependencies, database and containers. How to run it, the API and how to add a store are in [`services/catalog/README.md`](services/catalog/README.md).

## Check it

`npm run lint` checks the furniture catalog too, so its packages have to be installed first.

```bash
npm ci --prefix services/catalog --ignore-scripts   # once
npm test                # needs no key and no Docker, and costs nothing
npm run lint            # code rules, the ban on comments, and formatting
npm run lint:fix        # fixes what can be fixed automatically
npm run typecheck
npm run eval            # Claude reads five plans with known answers; billed, about 7 to 10 cents
```

Run `eval` after changing the prompt, the model or the format. It stops starting new readings at 50 cents unless you pass `--max-usd`:

```bash
npm run eval -- --models claude-opus-5-6,claude-sonnet-5-6 --efforts low,medium --trials 2
npm run eval -- --cases photo,office --tiles 2400
npm run eval -- --draw   # saves the test pictures without calling Claude
```

All of these except `eval` also run on every pull request, which has to pass them before it can be merged. CI builds the app and starts the Docker image too. The rules are in `.oxlintrc.json` and summed up in [AGENTS.md](AGENTS.md). Code comments aren't allowed, so the reasons behind surprising code are in [docs/design-notes.md](docs/design-notes.md).

## Releases

Pull requests are squashed into one commit with the pull request's title, so the title has to be a [conventional commit](https://www.conventionalcommits.org), such as `feat: join floors with stairs`. [release-please](https://github.com/googleapis/release-please) reads those commits and keeps a pull request open with the next version and its changelog. GitHub holds back that pull request's checks because a bot opened it, so choose **Approve workflows to run** on it first. Merging it tags the release and publishes the image.

Until 1.0, `feat` and breaking changes raise the middle number, and `fix` and `perf` the last one. The other types don't make a release by themselves.

If publishing the image fails, open the run under **Actions** and choose **Re-run failed jobs**.

## What's next

- [x] Floor plan to 3D model
- [x] PDFs and documents with several floors
- [x] Real sunlight by place, date and time
- [x] Near-photographic pictures of any view
- [x] Floors joined into one house, with stairs and a roof
- [x] Accounts and saved Fables
- [ ] Room photos, to give the AI more context
- [ ] Style questionnaire and budget
- [x] A saved catalog of furniture from real stores, kept fresh in the background
- [ ] Furniture from that catalog that fits the style, the space and the budget

## Licence

[MIT](LICENSE.md). `npm run build` collects the licences of the packages Floorfable is made with in `public/licences.txt`. **Licences** on the sign-in pages and in **Settings** opens that file, also for people who aren't signed in. The furniture, room light, sky data and photo denoiser come from others; each folder's `SOURCES.md` in `public/` says where from and on what terms.
