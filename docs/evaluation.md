# Costs and accuracy

## What a reading costs

| | About |
| --- | --- |
| A simple plan | 1 to 2 cents |
| Each floor of a detailed plan, such as construction drawings | 5 cents |
| Finding the floors in a document | under half a cent |

The worker prints the price of every reading, and [**People** in Admin](admin.md#managing-people) shows what each person cost. For a hard limit, set a [spend limit](https://platform.claude.com/spending/spend-limits) in the Claude Console. When it's reached, people read that readings are paused and that their Fables are safe. Plans that were read before still open.

## What a design costs

**This hasn't been measured yet.** A design asks Claude Sonnet 5.6 two questions, and up to two more if something didn't fit. It can't cost more than `DESIGN_MAX_USD`, which is $0.50 unless you change it. The worker's log prints the price of each one.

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

## How far to trust it

- **Real plans are harder.** These are clean drawings, so expect lower scores on scans and photos.
- **One run is a small sample.** Answers differ from run to run, so use `--trials` before you believe a small difference.
- **It doesn't test finding floors** in a document, stairs or roofs.
- **The prices at the top are rough.** The readings behind them weren't kept, so go by your own log.

When the models were compared in December 2026, Haiku missed a few openings without any warning. That's why it only finds floors.
