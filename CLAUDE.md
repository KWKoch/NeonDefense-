# Neon Defense repo

Before any change to gameplay, balance, ads or the release flow, read GAME-RULES.md. Those are Keith's standing rules; they win over
any older note, memory or task brief. When Keith gives a new standing rule, add it to GAME-RULES.md (dated, in his words) in the same commit.

- Build: run `sh bump.sh` before every push to testing. It runs tests/rules-static.mjs first and stops if a rule is broken.
- Balance changes: run `node tests/rules.test.mjs` (npm i jsdom) and the tests next to the code you changed. Never weaken a rules test to pass.
- Sims: tests/sim/lib.mjs (jsdom game, economy model, play), tests/sim/players.json (the average player, tuned from real runs),
  tests/sim/human-sim.mjs (replays real runs). Real runs: the Run log pull workflow.
