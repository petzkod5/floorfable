# Costs and accuracy

## What a reading costs

| | About |
| --- | --- |
| A simple plan | 3 cents |
| Each floor of a detailed plan, such as construction drawings | 4 to 7 cents |
| Finding the floors in a document | under half a cent |

A message to the assistant is one call to Claude Sonnet 5.6, or several if it has to look and change things, and at most 20 before it asks whether to go on. What a usual message costs hasn't been measured yet.

The log prints the price of every reading and every call of the assistant, and [**People** in Admin](admin.md#managing-people) shows what each person cost. For a hard limit, set a [spend limit](https://platform.claude.com/spending/spend-limits) in the Claude Console. When it's reached, people read that readings are paused and that their Fables are safe. Plans that were read before still open.

## What a design costs

**This hasn't been measured yet.** A design asks Claude Sonnet 5.6 two questions, and up to two more if something didn't fit. It can't cost more than `DESIGN_MAX_USD`, which is $0.50 unless you change it. The worker's log prints the price of each one.

## How long it takes

In December 2026 we uploaded eight plans with 12 floors in the running app. Most were old drawings from public archives, with measurements and notes:

| | Floors | Seconds for each floor | Price of each floor |
| --- | --- | --- | --- |
| A clean, simple drawing | 1 | 11 | 3 cents |
| A photo of a small plan on paper | 1 | 18 | 4 cents |
| Scans, a blueprint and construction drawings | 7 | 24 to 40 | 4 to 7 cents |
| A PDF of 16 detailed sheets | 3 | 30 to 42 | 5 to 7 cents |

- **Finding the floors** took 4 to 9 seconds, and 14 for the 16 sheets. A home of one floor was there 21 to 48 seconds after the upload.
- **Every home was usable.** Mistakes were small, mostly in stairs, porches and tiny closets.
- **No answer came near a limit.** The longest took 52 seconds, and the worker gives up after 10 minutes. It had 6,300 tokens, and 32,000 are allowed.
- **Claude Opus 5.6 was never needed by itself.** Reading two of the floors again with it took 11 and 52 seconds, and cost 4 and 16 cents.

It's a small sample: each floor was read once, and only those two a second time.

## What keeps it low

- **Claude Sonnet 5.6 reads each plan first.** Claude Opus 5.6 costs about twice as much. It steps in when more than a tenth of the doors and windows match no wall, when no home can be built, or when someone presses **Read this plan again**.
- **Claude Haiku 5.5 finds the floors.** Only the floors you pick are read in detail.
- **Answers are bare lists of numbers,** because the length of an answer is a large part of its price.
- **Answers are kept.** The same picture usually costs nothing the next time. It's paid for again after a new version changes the instructions or the model, if the kept answers were deleted, or if the answer looked wrong.

## Measuring it

```bash
npm run eval                # Claude reads five plans; billed, about 7 to 10 cents
npm run eval -- --draw      # saves the plans without calling Claude
npm run eval -- --models claude-opus-5-6,claude-sonnet-5-6 --efforts low,medium --trials 2
npm run eval -- --cases photo,office --tiles 2400
```

It uses the key in `.env.local`, and stops starting new readings at 50 cents unless you pass `--max-usd`. Run it after changing the instructions, the model or the format of the answers.

The five plans are drawn by the computer from homes whose walls, rooms, doors, windows and passages are known, 92 openings in all. One is made to look like a worn photo. For each plan it prints the price, the seconds, the tokens, and how well the size, walls, openings and rooms match.

### Designs

```bash
npm run eval:designs        # nine designs; billed, stops at $2
npm run eval:designs -- --homes studio --profiles family,calm --trials 2 --max-usd 0.50
```

It also needs a running [furniture catalog](../services/catalog/README.md). Three homes are furnished for three sets of answers. For each design it prints the share of pieces that fit on the first try, the share of rooms with new furniture, how much of the budget was used, the number of pieces, the price and the seconds. The designs are saved in `.cache/eval`.

### Homes drawn by the assistant

```bash
npm run eval:homes          # ten wishes; billed, starts no more calls after $5
npm run eval:homes -- --wishes studio,wheelchair --max-usd 1
```

**This hasn't been run with real Claude yet.** Each wish is a conversation with the instructions, tools and model of the running app, but without a browser, stores or a list of Fables. The answers of the person are fixed: "You decide the rest", then "Draw it". Four wishes ask for a change afterwards.

For each home it prints whether it passes `check-home`, whether it has the floors, bedrooms, size and kinds of rooms that were asked for, the messages, calls and refusals, the price and the seconds. After a later change it names the rooms whose outline changed. The plans, the conversations and every refusal are saved in `.cache/eval/homes`. Read the conversations too: whether the assistant explains a wish it couldn't meet is for a person to judge.

## How far to trust it

- **Real plans are harder.** These are clean drawings, so expect lower scores on scans and photos.
- **One run is a small sample.** Answers differ from run to run, so use `--trials` before you believe a small difference.
- **It doesn't test finding floors** in a document, stairs or roofs.
- **The prices at the top come from eight plans.** Yours may differ, so go by your own log.

When the models were compared in December 2026, Haiku missed a few openings without any warning. That's why it only finds floors.
