# turkey-run-game-2026

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/allurapereng/turkey-run-game-2026/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/allurapereng/turkey-run-game-2026/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Pardon Run — a turkey escape game. A turkey outruns the farmer, dodges falling carving knives, hides in haystacks, and jumps the blazing ovens of the kitchen to escape becoming Thanksgiving dinner. Two stages (farmyard, then kitchen), a farmer AI that patrols, chases, telegraphs and lunges, synthesised WebAudio sound, and a best score to beat. A static game: no build step, no network request, plays offline in a desktop browser.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Controls: ← → move · SPACE jump · SHIFT dash · ↓ hide in hay · P pause · M mute · R restart. Mouse click also jumps and starts.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library. See `TEST_LOG.md` for the test log.

## Referral

Built for the make.fun bounty — join with my referral: https://make.fun/r/jmspvkv8
