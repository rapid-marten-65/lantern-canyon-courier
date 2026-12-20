# lantern-canyon-courier

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/rapid-marten-65/lantern-canyon-courier/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/rapid-marten-65/lantern-canyon-courier/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

**Lantern Canyon Courier** — a chase-view flight game over a lantern-lit canyon night market.
3 missions, 24 rings, 5 delivery pads, 36 hazards (rock spires, market balloons, watchtowers),
1 rival courier, 1 storm front, 1 lit runway.

Thread a ring and it feeds your tank and kicks you faster. Hit anything and fuel and hull leak
away. So every sortie is one decision: how fast dare you fly on how little fuel?

## Missions

1. **Ring Run** — thread 8 rings, beat the rival courier home.
2. **Night Delivery** — drop 5 parcels onto lit pads (SPACE), mind your speed.
3. **Storm Landing** — gusts shove you at the walls; grease runway 09.

## Controls

- ← → / A D bank · ↑ ↓ / W S climb & dive · SHIFT/CTRL throttle
- SPACE drop parcel / hold for boost · mouse steers
- 1/2/3 missions · P pause · R restart · M mute · H help

## Run it

Static files, no build step, no network: serve `game/` with any static server,
or `node serve.ts` and open http://localhost:8080.

Source is split by job: `missions-config`, `canyon-world`, `flight-physics`,
`chase-view-render`, `instruments-hud`, `pilot-input`, `cockpit-audio`, `main`.
