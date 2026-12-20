# lantern-canyon-courier

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/rapid-marten-65/lantern-canyon-courier/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/rapid-marten-65/lantern-canyon-courier/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

**Lantern Canyon Courier** is a chase-view flight game: you fly a lantern-lit courier plane
down a canyon night market, reading live ALT / SPD / HDG instruments, airspeed and altitude
gauges, a compass, and FUEL / HULL / THR bars while the terrain, river, market stalls and
runway 09 stream past. 3 missions, 24 fuel rings, 5 delivery pads, 36 hazards (rock spires,
market balloons, watchtowers), 1 rival courier racing you home, 1 storm front, 1 lit runway.

One causal chain drives every sortie: thread a ring and it refuels you, boosts your speed and
builds combo score; clip a hazard or scrape a canyon wall and fuel and hull leak away; run
dry and you glide, sink and stall. Throttle discipline is survival — full power burns the tank,
boost burns it faster, and the graded landing on runway 09 (centreline, height, speed, sink
rate, S–D rating) punishes arriving hot and heavy.

## Missions

1. **Ring Run** — thread 8 rings (6 to clear), outrun the rival courier, land clean.
2. **Night Delivery** — drop 5 parcels by parachute onto lit pads (4 to clear), judging
   release point against speed and drift; rings keep you fuelled between drops.
3. **Storm Landing** — crosswind gusts shove you at the walls through 9 rings (7 to clear),
   then grease runway 09 in the rain.

## Flight model & feedback

Bank, pitch, throttle, stall, gust drift, wall scrapes, bullseye/through/near-miss ring
verdicts, parcel ballistics, rival AI, combo scoring, local best scores, pause/help/debrief
screens, synthesized engine/wind/bell audio, keyboard + mouse + touch controls.

## Controls

- ← → / A D bank · ↑ ↓ / W S climb & dive · SHIFT/CTRL throttle
- SPACE drop parcel / hold for boost · mouse steers
- 1/2/3 missions · P pause · R restart · M mute · H help

## Run it

Static files, no build step, no network: serve `game/` with any static server,
or `node serve.ts` and open http://localhost:8080.

Source is split by job: `missions-config` (missions, tuning, grade bands), `canyon-world`
(seeded terrain, rings, hazards, pads, runway), `flight-physics` (throttle, stall, gusts,
collisions, landing grade), `chase-view-render` (canyon, market, plane, weather),
`instruments-hud` (gauges, bars, warnings, debrief), `pilot-input`, `cockpit-audio`, `main`
(state machine, rival, scoring).
