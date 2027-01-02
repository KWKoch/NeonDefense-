# Neon Defense: Keith's standing rules

Every session reads this before changing gameplay, balance, ads or the release flow. Quotes are Keith's own words; lines without quotes
are a short summary of what he decided, with the date. Add each new standing rule here, dated and in his words, in the same commit as the
change it governs. If a new request seems to conflict with a rule here, ask Keith which one wins before building.

## Balance
- **The mortar does one number to every mob it hits (Jan 1 2027, build 425).** "We need to nerf the mortar a bit, we are already at 94 damage with a
  few upgrades... this should be a low single target damage doer with higher group dps." Then: "Your approach to the aoe is crap. I want a base number
  that the mortar does, applied to each mob it hits. The higher dps comes from more mobs hit." Every mob in a shell's blast takes the same Heavy Shell
  number: no lone-target cut (build 340's third and build 423's quarter are gone for the mortar), no drop-off toward the blast edge, bosses the same.
  The hidden 1.6 hands-off bonus no longer applies to the mortar, so MORT_BASE (20) is the per-mob number at Heavy Shell 0 and the Arsenal line shows
  what each mob takes (about 59 at Heavy Shell 13; was 94). Type rules still apply on top (ethereal and armored a quarter). The cryo burst keeps its own
  lone-target third. No sims (Keith, Dec 31).
- **In-run card draws come from threat killed (Dec 31 2026, build 422).** Dec 30: draws come from "how many kills weighted by threat (fast movers count
  less than a heal or shield or tank)". Dec 31, after the level 30 boss gave no cards: "Cards draws are to be built on threat". No card is drawn at a wave
  start. Every mob the player kills fills a draw meter by its threat; each time the meter passes the level's threshold, the player draws a card. A mob's
  threat is its health divided by the seconds before it does harm: a mover's time to the ozone line, an egg sac's time until its first hatchlings land
  (his heavy egg rule, Dec 31: "Had to kill fast"), an invader formation's time to reach the line. A shield drone's dome counts as health; healers weigh
  more (THR.heal); hatchlings, pieces and Carrier drops count less (THR.child) so a spawner's threat isn't paid twice; what a boss launches counts in full;
  a boss feeds the meter per 10% of its health lost. The threshold is the level's planned threat divided by its draw count, and the draw count stays what
  the old wave rule gave (levels 1-5 one a wave from wave 2; later levels waves 2-7 then every other wave), with 2 of those planned for the boss on a boss
  level. The bonus ship and the Head start boost still give their extra pick. THR numbers are first guesses. Test: tests/thr422.test.mjs.
- **Level 30 Hive Mother (Dec 31 2026, builds 410-411).** "Level 30 boss is boring. It just sits there and very occasionally spawns egg sacs. It should move
  around very slowly and span them twice as fast." Then: "That's first phase, second phase is much to hard spawning so many at the same time." Then, after
  410: "Phase two did not change. Still get waves of five at a time. Phase one still has significant dead time between spawns." Phase 1: she glides
  slowly around the middle of her hover band (HIVE_DRIFT, about 25 px/s at most). Her spawns never come in groups: every stance releases one mob at a time
  on its own steady clock in real seconds (HIVE_PACE, not slowed by BOSS_PRESS). Phase 1 (build 421): one egg sac every 28 s (was a pair, a
  single 17 s later, then 51 s of nothing). Jelly phase (build 421): two every 15.7 s, jelly, sac, jelly, sac, jelly, sac, jelly. Egg wall stance:
  one sac every 1.84 s laid left to right across the field, a jelly every 37th slot (same totals; was five sacs at once every 9.3 s, 6.2 s in the final
  push, the first the moment the stance began). Elite x0.8 gap, final push 1.5x faster. Her sacs are spore sacs: they never hatch. She stays anchored
  in the later stances. Tests: tests/boss335.test.mjs.
- **No blanket self-healing (Dec 31 2026, build 422).** "Also, remove the self healing living trait. That's only for select mobs. I didn't agree to that."
  Bio mobs and bio bosses no longer regrow on their own (build 337 had given every bio mob 2.5% of its health per second after 1.2 s without a hit).
  Self-regrowth is only for mobs whose own design is healing: the hydra cell keeps its regen. Healing that is a mob's designed mechanic stays: hive
  tenders healing others, the Hive Mother's jellies, latchers healing by what they drain, the Leviathan's new skin, the elite Commander's escort
  shield, molting. Never give a whole class of mobs healing without his OK.
- **Boss spawns follow encounter health first (Dec 31 2026, build 417).** "The phasing should be a percent of encounter health first to ensure fast dps
  still gets spawns to deal with." Default for every boss that spawns mobs: spawns are owed by health lost (one per fixed slice of the encounter's
  health), released one at a time; a time clock is only the backup for a slow player. Phase changes stay on health. Hive Mother (HIVE_PACE), with
  Keith's clocks the same day: "Phase one should be one ever 14 seconds"; jelly phase "Make it two every 11 seconds"; then "The egg sacs spawn needs to
  slow down so that damage can be done to her. Double the spawn rate time in those oahses" (build 421: twice the time between sacs, jellies unchanged).
  Phase 1: one sac per 1/7.5 of her health (13.3%), backup clock one sac every 28 s. Jelly phase: one per 1/27 (3.7%), backup clock two every 15.7 s
  (0.6 s apart) in the order jelly, sac, jelly, sac, jelly, sac, jelly, so a jelly every 13.75 s as before and a sac every 18.3 s (was 9.2). Egg wall
  phase: one per 1/57 (1.75%), backup a sac every 3.68 s, a jelly every 19th slot (about every 70 s, as before). Every spawn at least HIVE_MIN 0.6 s
  after the last; a health spawn restarts the clock. Slice counts match those clocks over about 70 s a phase, from his "3 to 4 min" fight target (an
  assumption about real fight length, not measured).
  Elite clocks x0.8 and the final push 1.5x faster, as before. Other bosses not converted yet.
- **No sims without Keith's permission (Dec 31 2026).** "I want all Sim testing to cease, only make the changes. I will test." Then: "Turn it off,
  you may suggest but you require permission to sim." Make the change he asks for and stop; he tests it. No sim runs, level reports, curve checks or
  win-rate tuning, and no changing his numbers from sims, unless he says yes to that sim first. A session may suggest a sim in words and ask.
  The win-rate checks (tests/rules.test.mjs, tests/gaps330.test.mjs, the every-level curve job tests/curve404.test.mjs) were taken out of the
  Rules check on push, and the run log pull no longer replays runs in the sim unless asked. Rules below that cite sim win rates are history, not checks.
- **Neon has no level twists (Jan 1 2027, build 424).** "remove all 4, but we are going to utilize warp as a mob mechanic, and we may add that specific
  mechanic to types of waves or chapters." Also Jan 1: "How many fucking times do we have to say that there's no twist?" Warp storm, Swift, Armored and
  Dense are gone from normal and elite levels (build 406 had already removed Ionized, Hardened and Bunkered, Dec 31: "Our uniqueness will come from mob
  types, volume, and health pool"). MUTS, MUTX, MUTRES and MUTK are empty and nothing rolls a twist; no sheet, brief or plan uses a twist factor.
  Difficulty and uniqueness come from mob mechanics, mob health and mob density. The warp-in code (warpIn, warpMaxY, the elite Ambush doctrine,
  phantoms) stays for the warp mob mechanic he plans; adding it to waves or chapters waits on his word. The old twist roll still draws its random
  numbers so every level keeps the roster, name, doctrines and cargo it had. Checks: tests/rules-static.mjs (bump.sh) and tests/notwists424.test.mjs.
  The twist rules of Dec 20 2026 ("soften all the twists") and Dec 23 ("Twist effect and squad design come first") are history now.
- **Target band (Dec 21 2026, build 250).** Each level's own health value (LVBAL) aims for the average player winning with about half the base left.
  Exception: the breather levels 11 and 21 (build 279, see Loop and offers).
- **Level 19 is tuned to his real gear (Dec 23 2026).** "We are pretty maxed out on most weapons and still failing on 19", then he picked "Retune 19".
  Level 19's band value comes from the average player with his real level 19 gear (laser + rail), the same way level 18 was set (build 260). Levels 20 to 25 were left as they were.
  Build 273 scaled every level with the power curve (see "Levels follow the power curve"); level 18 was retuned to his real gear again (0.9).
  Superseded by the build 309 retune (Dec 26 2026): every band follows the turret-first average player now; his real level 18 and 19 gear stays as a check that it still wins.
- **Every level beatable on his real gear (Dec 23 2026).** "can we actually look at all levels to make sure they are beatable?", then he picked "Levels only".
  Healers stay directly behind brutes (his pick).
- **Levels 20 to 25 curve (Dec 23 2026).** "8 feels like a huge over correction. Let's go to 1.4 adjust the rest to match that curve". Level 20's band value is 1.4,
  and 21 to 25 keep the same shape scaled to it (build 262: 21 3.5, 22 2.8, 23 2.8, 24 1.4, 25 1.05). The Rules check plays a level only once his real gear for it is in
  tests/sim/players.json (18 and 19 for now).
  Superseded by the build 309 retune (Dec 26 2026).
- **Squad design comes first (Dec 23 2026; the twist part ended with build 424).** "Please make twist effect and squad design primary design considerations". Before a level's
  toughness is tuned, read its settings and measure what its twist and squads do in play (tests/sim/level-report.mjs). Fix a twist or squad that dominates;
  never lower toughness to hide it. Healing and self-repair may give back at most a fifth of the damage dealt (the Rules check fails above that).
- **Healers come in planned squads (Dec 23 2026).** "No keep 9pct, and keep the stacking. But test out planned squads with dedicated healers, and occasional
  solo healers that drift. We just need to be more intentional with how the waves are designed (still by percentage chance) but not so random and overpowering".
  Build 263: a healer is never a free pick. Each wave rolls an escort (a Brute with its healer behind) or a medic team (a healer leading two mobs), maybe a
  second squad, and maybe a solo healer that drifts across the field (HEAL_PLAN chances); at most three a wave. Mothership II keeps at most two dropped healers alive.
- **Test against real runs (Dec 23 2026).** "Sim or not your testing sucks and you miss the obvious." The sim's AI steers the turret, which Keith steers by
  hand, so compare a level's sim result with his real runs on it (Run log pull) before tuning from it. The run log records healing (hl), self-repair (rg) and healers (hn).
- **Power curve first (Dec 23 2026).** "It feels like we are trying to adjust the levels of mobs to the weapons.... That seems backwards", then "Start Phase 0".
  Balance follows the Neon Defense balance plan: one power curve from the economy, threat-priced squads and level budgets, counters and weapon budgets,
  then real runs to check it. Per-level toughness multipliers are retired, not added to.
- **Target power curve (Dec 24 2026).** "Start Phase 2". tests/sim/power-curve.json is the power an average player (first clears, income x1.7) and a careful
  player (x1.2 that) have when they first reach each level, from the economy model. Each level is built to be beaten at the average player's power with about half
  the base left. The curve is rewritten only on purpose, with the price or economy change that moves it (node tests/sim/power-curve.mjs --write).
- **Upgrade lines (Dec 23 2026).** His picks "A, C, A": the short upgrade lines get twice the steps at half the gain each; crystals can't be moved
  between weapons once spent; upgrade caps rise by world, the way Extra Barrels does. Built as build 264 (Phase 1): Rapid Fire, Ignite, Heat Build,
  Quick Chill, Cold Front, Long Freeze, Fast Capacitor, Armor Piercer, Fast Reload and the mortar's Wide Blast doubled; saved levels carried over at double, same power.
- **Barrels are cards (Dec 24 2026, build 273).** "Do the proposed card lines and weapon purchase and upgrade lines" (this replaces the Dec 22 "Keep the second barrel").
  Barrels come only from the Spread Shot card (+1 barrel, every round 15% weaker; Spread Shot+ removes the cost). World 1 still tops out at three barrels in all
  (his Dec 22 cap). The Extra Barrels upgrade left the menu; saved levels stay in the save, unread.
  Build 309 (Dec 26 2026, "Take turns") made Spread Shot barrels take turns; the same night Keith said "revert turret to synchronized shots instead of
  alternating", so from build 310 every barrel fires each shot again, with Spread Shot's 15% per-round cost per pick and Spread Shot+ removing it, as before 309.
- **Card lines (Dec 24 2026, build 273).** Same request. Every weapon has power and speed cards, a more-shots card, two three-card lines (an opener, a bigger
  version, a payoff) that can both be taken (no more either/or evolves), and linked cards that need a partner weapon (turret ammo types: Cryo, Ignite, Shred,
  Spotter Rounds). Ricochet is retired; the turret's explosive line is Blast Rounds, Mega Blast, Chain Blast. Bunker Buster is out (the rail is the armor
  breaker). Hot Barrel stays out (his build 215 pick). Permanent lines are damage, speed and one role stat per weapon: Long Freeze left the menu (freeze length
  grows with Permafrost cards) and Pierce is the turret's role line again, its third talent trunk and the level 2 guided purchase (was the second barrel).
- **Levels follow the power curve (Dec 24 2026, build 273).** "Redo the power curve of all levels so that it matches the power rating of the average player".
  With barrels in cards the average player's bought power fell, so each level's band (LVBAL) is its build 262 value times new power / old power at that
  level (tests/sim/power-curve.json, about 0.8 to 0.87). Level 18 stays tuned to his real gear (0.9, where it wins 10 of 10).
  Build 309 (Dec 26 2026): the curve and every band were refit after the economy and slot changes (see Build 309 below).
- **One world (Dec 15 2026).** Meteor Belt only for now. Superseded on testing by build 309 (Dec 26 2026): the Belt and the Rime Rings ship there.
- **Laser Ignite (Dec 23 2026).** "Quick lock for laser sucks". It became Ignite, "an additional burn dot": it burns "Not after, during, but it can stay for the
  duration of a few damage tics if the laser moves" (build 257). The lock time between targets is fixed.
- **No Snap Lock (Dec 23 2026).** "Remove snap lock in run". Its in-run slot is Residual Heat (his pick): the beam keeps part of its heat on a new target (build 258).
- **Railgun is the armor breaker (Dec 17 and Dec 23 2026).** "Rail gun should be an armor breaker this is the heavy hitter". On Dec 23 he called Wide Bore
  "a bad upgrade for the rail gun" and picked Armor Piercer: its upgrade line raises the bonus vs armored, elite and boss mobs (build 256).
- **No width for the railgun (Dec 23 2026).** "Get rid of all wide for rail". The slug is always its normal width; no upgrade, talent, card or ultimate widens it.
  The Wide Slug in-run card became Stun Slug: "Replace in run with an occasional stun proc".
- **Every weapon has a purpose: roles and counters (Dec 24 2026, build 265).** After the spend-build test showed mortar + cryo winning every level band, Keith said
  "Then we need to break that so the meta moves. There needs to be a purpose for each weapon" and picked "Roles and counters". The best weapon pair should change
  with each level's mob mix instead of one pair winning everywhere.
  - Turret: fast single targets the player aims at (darts, phantoms, leeches). Mortar: packs and rock (swarms, splitters, brood sacs, hive tenders), weak on fast mobs.
  - Cryo is control: it freezes fast mobs and packs so other weapons can hit them. Heavy mobs (brute, splitter, brood sac, boss, carrier) only chill in it (half speed,
    frozen damage, no shatter). Nothing under a shield dome is chilled or frozen until the dome pops. Frozen damage is 0.6x and the shatter hit 1x. Brittle stays.
  - Rail is the armor breaker: Armor Piercer 2x to 3.2x vs armored, elite and boss mobs, and the rail aims for lines with them first, so it takes the brute and the healer behind it.
    Second pass (build 266, Keith: "Second pass on rail"): slug 12 -> 18 damage, charge 3.8 -> 2.6 s, rest after a shot 1.2 -> 0.9 s, so rail wins brute level 17.
    Targeting (Dec 25 2026, build 306): "The rail gun targeting needs to highly prioritize heavy mobs over fast movers. Turret can take fast movers. Rg should place
    those on bottom of target list". Heavy mobs (armored, elite, boss, brute, splitter, brood sac, carrier) weigh 6x in its aim (was 2.5x); fast movers (dart,
    swarmer, swarmling, phantom, latcher, fragment) count a tenth of a plain mob with no near-the-city bonus, even on elite levels.
  - Laser is the priority killer: it goes for healers, shield drones with a dome up and hydra cells first, and Ignite stops a burning mob from being healed or regrowing.
  - Numbers are first pass; check them with tests/sim/spend-meta.mjs (no one pair should win every band).
- **Weapon talents are unique, not stat bumps (Dec 25 2026, build 306).** "Let's make sure the T2/T3 for base defense weapons have actual uniqueness like we did
  for the turret." and "Also make sure to minimize the tool tips". Laser, cryo, rail and mortar hybrids and capstones change how the weapon plays; none raises a stat.
  Tooltips stay a few words. Test: tests/talents306.test.mjs.
  - Laser (his picks): Conflagration "ignites mobs within x of beam even if no contact" (30 px, half the Ignite burn); Refraction "adds beam splits at mob impact"
    (2 nearest mobs within 140 px, 35% of the beam); Core Shot "procced kill shot for non tank mobs" (6% every 0.5 s on target, scaled by heat, never heavies,
    bosses or domed mobs). Capstone Death Ray: at full heat, a lance along the whole line every 6 s.
  - Cryo: Flash Freeze (each shatter takes 1 s off the recharge), Frost Field (frost for 3 s where a cloud was, slowing mobs in it), Absolute Zero (every 3rd cloud
    freezes heavies for 1 s: the one exception to "heavies only chill"). His Cold Front, "triples size of cloud adds 5 sec cold dot", is named Polar Front because
    Cold Front is already the cryo's burst size line.
  - Rail ("Rail gun is good"): Capacitor Surge (a kill starts the next charge 30% done), Heavy Slug (the first mob hit is knocked 40 px back, not bosses),
    Hunter Sight (aims at the toughest armored, elite or boss mob), Mass Driver (every 5th charged slug hits 3x; never wider).
  - Mortar charges: "*must choose charge at load out screen (from purchased rounds available)". The three hybrids are charges; the loadout screen shows the owned
    ones when the mortar is equipped and loads one per run (the first owned if none is picked). EM Rounds "add variable proc stun to mech targets" (35% chance,
    0.5 to 1.5 s); Nutcracker "plasma charge that melts armor and shields" (hits land at least 1x through armor, 3x on shield domes, and the mob's armor is
    melted for 4 s so every weapon lands at least 1x); Carpet Bomb "adds bomblets to each charge ... at 1/5 dmg" (6 bomblets). Capstone Siege Master: every 4th
    shell drops 2 more down the lane toward the city.


## Build 395: burning looks right on big mobs and bosses (Dec 30 2026)
Keith: "The burn graphics on larger targets looks wonky. Need to make it more realistic without changing the feel". Mobs up to r 20 keep the build 305
flames exactly. On bigger mobs the flames stand on the body's real top edge (read from the cartoon picture; an ellipse per type otherwise), so the
Mothership's fire sits on the saucer instead of floating in a dome above it. They grow much more slowly than the body (a boss's were nearly twice its
height), more of them line the top, small flames light up and die out across the body, the round hot ring becomes a ring (vector) or glow (classic)
that follows the outline, and embers lift off the top. Same colors and flicker, both looks, drawing only. Test: tests/burn395.test.mjs (Rules check), phone check step 395-burn-big.

## Build 392: the talent upgrade popup is small and says only what the upgrade does (Dec 30 2026)
Keith: "On talent upgrades, don't give the text that says notch how how many levels until ultimate or anything. Just what the upgrade does. And make the
flyover as small as possible while maintaining readability". The popup holds the line's name, what it does now and after the upgrade, the crystal cost
(have/need) and the Upgrade button on one row. No notch or "levels until" text. When the before and after would read the same at one decimal, the popup adds
a digit so the change shows. Test: ui386, phone check step 392-upgrade-panel.

## Build 388: the upgrade panel has no crystal picture (Dec 30 2026)
Keith: "Oversized crystal in the upgrade don't need the crystal image just need to upgrade explainer and cost and commit button". A talent line's upgrade
panel shows the explainer, have/need and the Upgrade button, nothing else (the cartoon crystal icon had no size there and filled the panel). Test: ui386,
phone check step 388-upgrade-panel.

## Build 387: card names, the review card, friend invites (Dec 30 2026)
Keith approved the proposals with "Build all three". Test: tests/invite387.test.mjs (in the Rules check).
- **Card names.** '"x + x" names suck. Find names that are intriguing and less Informatical.' Shop evolution pairs: Twin Suns (laser), Shatterpoint (cryo),
  Tin Opener (rail), Doomsday Payload (mortar). In-run cards: Bullet Storm, Hydra Beam, Thunder Twins, Tungsten Core, Needle Shot, Static Kiss, Boomers,
  Popcorn Shot, Kaboom, Domino Effect, Frostbite, Tracer Fire, Paint Stripper, Painted Target, Afterimage, Cold Front (cryo), Blast Radius (mortar),
  Focus Crystal, Heavy Metal, Big Bertha, Deep Freeze. No two live cards share a name and no name ends in "+".
- **Review card.** Google Play bans rewards for reviews ("Don't offer rewards or incentives for ratings or reviews"), so it pays nothing. Keith: "the review
  being tied to 3 star wins is a gate, we want it to happen. go with logins without a review". Only in the Android app (InAppReview plugin in the shell):
  Google's own card opens on the menu on login days 3, 7, 15 and 30, then every 30th (P.ld counts days opened, P.rva the last day asked). Google's rules:
  no question or overlay of ours before or around it, no button that opens it; Google limits how often it shows. It waits for the daily bonus screen and
  no pop-up offer opens within 6 s of it.
- **Friend invites.** "a flyover for a share with a friend (with reward players will really want)". Share link ?wing=<uid> (native share sheet in the app,
  the browser's share or a copied link on the web). A player who opens it and signs in before clearing level 5 is linked; on their first level 5 clear they
  get 100 gems and write wings/{inviter}/f/{uid}. The inviter's first friend pays the Wingmate turret skin (invite-only, never sold, not in the skin pack)
  and 150 gems; each later friend 50 gems, up to 6 friends. The flyover opens once, after the player's own first level 5 clear; Shop > Daily keeps a
  Recruit a wingmate card and the Wingmate skin tile has an Invite button. Never on game portals. Needs the wings rule in firestore.rules published.

## Build 386: screen polish, Shop card rarity and weapon tabs, projectile wording (Dec 30 2026)
Test: tests/ui386.test.mjs (in the Rules check).
- **Battle screen.** "On the battle screen we are still showing the loadout with a change button, let's get rid of that." No loadout row on the Battle screen;
  the loadout screen before each level is where weapons are equipped.
- **Boost wheel.** "Boost wheel outline doesn't catch attention make it rainbow neon that travels (rotates with a glint)". While a spin waits, the button wears
  a rainbow neon ring that turns around it with a white glint and a color-shifting glow (class rb). Once a boost is won it goes back to its lime look.
- **Codex.** "Don't show mob pictures in codex until" / "Until first seen". A mob the player hasn't met in a fight is a "?" tile with no picture, on the grid and
  on its card (seen = P.seen, set when the mob first spawns in a fight).
- **Crystal counts.** "Nan is innappropriate it should be just x/x". Upgrade and bonus-skill costs read have/need (e.g. 12/40) with the crystal icon in its color.
  The NaN came from bonus skills priced in Olivine (line type rch): the price table had no rch, so those skills cost NaN and could never be bought. Fixed in
  typeClear (cryT).
- **Shop > Cards.** "color the cards to categorize by rarity and then separate them in columns or rows or even tabs by weapon". A tab per weapon (Base for the
  city cards); every card wears its rarity color: Common (base cards), Rare (weapon mods), Epic (evolution pairs), Legendary (ultimates). New cards must pick a
  price tier, which sets the rarity.
- **Card previews.** "Improve the cards animation to make sure it matches gameplay and the weapon". Every weapon card's preview fires from that weapon, drawn as
  in battle (cdW), and shows what the card really does. Turret and base cards keep the turret.
- **Projectile.** "'Round' becomes projectile in round skins and all other refs." Player-facing text says projectile(s), never round(s): skins, card names and
  card text. Code ids (kind 'round', rskin, SKR) are unchanged.

## WebGL is the only drawing path; quality levels for slow phones (Dec 29 2026, build 364)
Keith: make sure slow phones don't get reverted back to the old drawing, "so that all phones are drawn the same way"; then "Both" (approving the plan).
- Every device draws the battle through WebGL. There is no switch back to the old 2D drawing for slow phones (build 357's fallback is gone).
- A slow phone steps down a quality level instead, with the same art and gameplay: medium = 1.5x draw resolution and at most 300 sparks and debris;
  low = 1x resolution, at most 160, and no glow pass. It steps down after each 2 s of play under ~45 fps (high to low takes about 4 s), may step back up once a session after
  10 s over ~64 fps, and remembers its level (localStorage nd-q). The build tag reads "build N · WebGL", plus "medium" or "low" when lowered.
- A device with no WebGL 2 gets a "This device isn't supported" note when a battle starts. The old 2D code still sits in the file for it, but it is
  not maintained or tested.
- Tests: nd-q (0-2) with nd-qlock='1' pins a level. The phone check pins low (its server has no graphics chip); the perf bench pins high.

## No hit-stop (Dec 29 2026, build 359)
Keith: "Remove the freeze". Boss hits and big kills never freeze the fight (build 355's hit-stop is gone). The hit flashes, recoil, squash, debris and
power moments stay.

## Build 356: the battle draws through WebGL (Dec 29 2026)
Keith: "Which is why we are moving to wdbgl. Then make the move to web gl." (He picked WebGL in the current HTML5 game, not the Godot port.)
Drawing only: no damage, health, economy, progression or design changes, and every rule above still holds (no sliding along the bottom, ships glide, turret slides).
- Three layers in the play field: the field canvas (sky, ground and everything under the mobs), a WebGL canvas (mob bodies, sparks, debris, rings and
  flash blobs), and a top 2D canvas (everything over the mobs: health bars, burns, bullets, shells, beams, turret, defenses, numbers, boss bar).
  The motion trails (each frame keeps 58% of the last) and the glow pass cover all three layers.
- Mob pictures: each common mob picture is drawn once with its real glow (classic and vector looks) or taken from the cartoon art, and stamped with the
  mob's own rotation, bob, tilt, recoil, squash and fade. Rock shapes come in 8 variants, engine flames in 4 frames, the shield drone's ring in 12.
  Types not in SPR_TY (bosses, Brood, orbs, healers, eggs, cells) still draw the 2D way on the top canvas. A new mob type draws the 2D way until it is
  added to SPR_TY.
- Fallback: a phone without WebGL 2, one whose WebGL runs on the processor (no usable graphics chip), one that loses its GPU context, or one that
  averages slower than about 45 fps over its first 3 s on the GPU layer (build 357) draws the old way with the same stamped pictures. The build tag reads
  "build N · WebGL" when the GPU layer is on. ?gl=0 (or localStorage
  nd-gl=0) turns the GPU layer off for comparisons; nd-spr=0 also turns the stamps off (build 355 drawing).
- The Perf check workflow (tests/perf) measures frame cost by swarm size and renderer and prints pictures of one staged scene in each look.

## Build 355: combat polish (Dec 28 2026)
Keith: "How can we polish I HTML5 now", then "Actually I'd like you to do all of them now." Drawing, effect timing and sound only; no damage, health, economy or
progression number changes. Keeps the retro arcade / vector look (Galaxy Defense is a model for in-run power, not the look).
- Hits: the hit flash lasts 0.14 s (was 0.08 s) and is brighter on cartoon aliens; the mob recoils and squashes for a moment; a hit that takes a good bite
  of a mob (a fifth of its health, or 1.2% of a boss) shows a white damage number, at most one per mob every 0.3 s (crit numbers stay).
- Kills: a bright white core flash and more debris (line debris in the vector look); a few frames of hit-stop on big kills (boss, Brute, Splitter, big mobs)
  and on boss hits. Hit-stop holds the whole simulation, game time included, so fights play out the same.
- Power moments: picking a card that upgrades a weapon, brings a new weapon, an evolution or an ultimate shows a burst, rings, vector sparks and a label
  (UPGRADE / NEW WEAPON / EVOLUTION + card name) over the turret once the battle resumes, with its own sound.
- Motion: mobs bob and tilt slightly, bosses pulse; while a boss winds up (its BOSS_WIND pause) dashed rings close in on its hull; phase changes add rings,
  a core flash, line sparks and a light screen flash (still no boss text: boss tips stay off).
- Sound: punchier turret shot, a throttled hit tick, stronger sounds for strong hits and crits, a crack on kills and a deep tail on big kills, and new
  sounds for upgrades, evolutions and phase changes. All synthesized, and they follow the Sound FX switch.
- Glow caching: mob art drawn with shadowBlur is drawn once per distinct picture into a small offscreen canvas and stamped after that; biomass dots use
  cached glow sprites. The look is unchanged (checked pixel by pixel, cartoon and classic art).
- Reduced motion (prefers-reduced-motion): keeps flashes, numbers and labels, drops recoil, squash, idle motion and hit-stop.

## Build 342: chapter themes, the Camp Armstrong story, boss moves (Dec 27 2026)
Keith: "I want themes for each ten level chapter. It may be all mech, or all four, or two or three"; "The level and chapter titles have been so in your
face ... rather than a plot"; "I like the order"; "Camp Armstrong it is"; "Titles and swaps work". This replaces build 341's lock of every level to two types.
- **Chapters (CH_NAME, CH_THEME):** 1 Envoy Lost (mech), 2 Shattered Sky (mech + geo), 3 The Seeding (bio + mech), 4 Dark Side (geo + bio), 5 Ghost Signal
  (ethereal + mech), 6 Overgrowth (ethereal + bio), 7 The Ring (ethereal + geo + bio), 8 Sovereign (all four). Each level leads with one of its chapter's
  types (CH_LEAD, first guesses) and the chapter's other types fill it out; no mob from outside the chapter's theme. The lead's health aim depends on how many
  types the chapter has (LVT_TGT: 2 types 65%, 3 types 55%, 4 types 50%; first guesses). Levels 1-5 keep their teaching rosters (meteors and darts too).
  Level 15 leads with mech and 16 with geo (at a geo lead, level 15 could not be won at any health: swarms and formations got through).
- **Titles:** all 80 level titles from the approved list; level names carry no twist label any more. The loadout shows the chapter name with the level's
  kind and types in small print.
- **Story:** the moon base is Camp Armstrong (the first landing camp that grew into a city and kept the name); Halcyon is gone everywhere. Story lines follow
  the chapter beats: envoy taken (1), rocks at the dome (2), pods hatch living things (3), Earth goes quiet and the envoy's beacon pings from inside the Core
  Dreadnought, with Earth's resupply (the second slot) after 40 (4), energy beings and the envoy crew's voices in the static (5), the hive and the light fuse
  (6), the ring around the Moon (7), the Sovereign (8). The ending (envoy rescued or avenged) is open, Keith's call. "Defend the moon base" is now "Defend
  the city".
- **Bosses (BOSS_OF):** 10 Formation Commander, 20 Rock Hauler (moved from 5), 30 Hive Mother ("Mother"), 40 Core Dreadnought, 50 Prism Warden, 60 Ring
  Leviathan, 70 Overgrown Dreadnought, 80 Ring Sovereign. Level 5 is no longer a boss level and the Hive Carrier is set aside (kept in code). Titles 50 and
  60 were swapped so each finale names its boss ("The Prism", "Leviathan Rising"). Moved bosses take the health factor of the boss that held their level
  before (BOSS_HPX haul 6.5, hive 12, prism 15, lev 7; first guesses).
- **Retune:** all 75 normal levels (LVBAL_340) and all 80 elite levels (ELITE_TRIM) again, same aims. Elite boss health: Ring Leviathan 0.862, Prism Warden
  1.46 (ELITE_BOSS_XK). Elite 50 (Prism Warden) only reached about 1 in 4 first tries in the sim at any setting; it needs a closer look.
- **Opening waves:** an all-mech chapter packs more bodies per budget than meteors did, so on levels 6+ the first two waves stop at OPEN_BODIES (18, first
  guess) bodies; the build 225 rule (no level fills the screen in its first 30 s) holds. Level 21 (breather) set by the rules check itself (0.42).
- **Tests that named boss levels by number** now find a boss by kind (the Hive Carrier's tests place it on 30 for the test only); the Brute cap test finds
  the first level with Brutes; the power curve was rewritten (level 5 no longer pays as a boss level, about 2-4 points at levels 38-43).

## Build 340: five weapon lanes, nothing above 1.0 (Dec 27 2026)
Keith: "Ethereal mobs should be a weakness to mortar"; "mortar is an aoe specialist so should have single target damage limited. It shouldn't be an armor
breaker. Without mods."; "Mods should make it at most 1.0"; "The bonus IS the crowds"; "Physical aoe (mortar) elemental aoe (cryo) physical single target
(rail) energy single target (laser)"; "Turret stays generalist"; then "build and test it".
- **Lanes:** turret generalist, mortar physical AoE, cryo elemental AoE, rail physical single target, laser energy single target.
- **No weapon ever does more than 1.0 against a mob type.** Penalties (MT_X, first guesses): turret 0.5 on ethereal and never lower anywhere; mortar 0.25 on
  ethereal; cryo 0.25 on bio; rail 0.25 on ethereal; laser 0.25 on geo. Everything else 1.0. Bosses feel half of any penalty.
- **Mortar is not an armor breaker:** armored mobs (brute, shield drone, splitter chunk, carrier drop, crust beetle, a boss with plates) take 0.25 from plain
  shells, whatever their old blast weakness. The Nutcracker charge cancels it. Rail keeps the armor-breaker job.
- **AoE's edge is the crowd, not bigger numbers:** a mortar shell or a cryo burst that catches 2 mobs or fewer does a third to each (LONE_N 2, LONE_X 1/3; the mortar has no lone cut from build 425,
  first guesses). Bosses feel half of it. Levels 1-5 and endless are exempt.
- **Mods and versions only cancel a penalty, up to 1.0:** Ion Shells, or fire (Hot Shells or Firebed), bring the mortar to full on ethereal; Frostbite brings
  cryo to full on bio; Drill Beam brings the laser to full on geo; Phase Slug brings the rail to full on ethereal; Phase Rounds bring the turret to full on
  ethereal. The other type versions were dropped. Mixes (Frost Beam, Frost Shells, Burning Slug) keep their effect at full damage.
- **Removed:** the 1.35x versions (build 337), the crowd and heavy weapon factors (build 339 CRW_W), and the bio heat weakness (1.3x from lasers and burns).
  Fire still stops bio mobs from regrowing.
- **Kept:** crowd levels (more, lighter mobs) and heavy levels (fewer, tougher mobs) as head counts.
- **Chapter 2 (levels 11-20)** is now mech-led with ethereal second, so a turret-and-mortar player isn't walled before the laser opens.
- **Level rosters rebuilt (Keith: "Rebuild and update elite").** Measured on the first build 340 cut, the lead type was the biggest share of mob health on
  only 38 of 75 levels (ethereal-led levels about 16% ethereal). Now each level 6-80 rosters only its lead and second types: up to 3 lead mobs (the plan's
  own first) and 2 second-type mobs, lighter ones first (LVT_HV heavy: brute, splitter, egg, regenerator, shield drone). A creature and its host never split
  onto an off type. Each wave's squad leads are steered so its planned health is about 75% lead type (LVT_W.tgt; hatchlings, pieces and mites counted by
  LVT_KID); lead-type mobs may make up twice the usual share of a wave (fast movers, and formations in waves 1-2, keep the old cap, so the opening never
  fills the screen); a wave whose lead type is capped out ends rather than fill with the second type; meteors only fill gaps on levels that geo leads; elite
  Gunner formations only where mech is a level type. Result (one sim run per level, health of every mob that appears, bosses and shots left out): the lead
  type is at least half on all 75 levels (lowest 50%, medians mech 71%, bio 89%, geo 85%, ethereal 78%); the second type's median share is about 18%.
  All weights are first guesses.
- **Elite retuned (Keith: "update elite").** Every elite level's ELITE_TRIM was re-searched with the four paths on the gear of normal level 30+n (capped at
  80) to about half of first tries won, with at least two paths winning. Elite bosses 50 (Ring Leviathan), 70 (Overgrown Dreadnought) and 80 (Ring Sovereign) could not
  be won at any wave health, so they got their own elite health (ELITE_BOSS_XK lev 3.33, idr 1.85, sov 0.683; was 6).
- **Retune:** levels 6-80 again with all four paths (LVBAL_340), same aims, at least two paths winning from 32; level 15 set by the rules check itself (0.055). Elite keeps the build 337 ratio.

## Build 339: mortar in the balance check (Dec 27 2026)
Keith: "Your high-level winning weapon estimates don't take into account mortar at all. Why is that? And let's fix that."
- **Why it was missing:** the simulated average player (tests/sim/lib.mjs loadoutFor) buys the mortar at level 1, then saves for its path's weapon (laser,
  cryo or rail), puts every upgrade into that weapon and equips only one weapon. So from about level 32 the mortar was never in a checked loadout, there was
  no player who keeps the mortar, and the second slot (earned by beating level 40) was never used.
- **Fixed in the check:** the rules check and the tuner now play four paths: mortar (keeps upgrading the mortar), laser, cryo and rail. From level 41 a path
  that owns two weapons equips both, so the mortar rides beside the laser, cryo or rail.
- **Crowd or heavy, made explicit (CRW_W, first guesses):** on a crowd level the mortar and cryo do 1.15x and the laser and rail 0.85x; on a heavy level the
  mortar and cryo 0.7x and the laser and rail 1.2x. Boss levels and 1-5 are neither. The loadout screen says "Blasts and cold hit harder" or "Beams and slugs
  hit harder".
- **Retune:** levels 6-80 again (LVBAL_339), same aims, at least two paths winning from 32. Elite keeps the build 337 change. Rules check: level 45 mortar
  10/10, laser+mortar 0, cryo+mortar 10, rail+mortar 0; 55 mortar 10, cryo+mortar 5, laser+mortar 0, rail+mortar 0; 65 mortar 8, cryo+mortar 10, others 0.
- The power curve (tests/sim/power-curve.json) was rewritten for the two-weapon loadouts from 41 (level 41 average 62 -> 77).
- **Open for Keith:** a fully upgraded mortar on its own wins almost every level from 40, heavy and ethereal levels included. Its upgraded shell covers a wide
  area every few seconds, so even at a third of its damage on heavy levels it still wins (tested at 0.7, 0.5 and 0.35). How to fix that is his call.
- **Keith's real runs (levels 7-10, build 325-335, mortar with no mortar upgrades):** he won 7, 8 and 9 (base 100%, 100%, 82%). The sim with his exact gear
  wins 4/4, 2/4 and 2/4, and its mortar share (6-16% on 7, 19-34% on 9) is close to his (28% and 17%); on 8 the sim leans on the mortar more (52-74% vs 22%).

## Build 337: four mob types, a job for each weapon, no factions (Dec 27 2026)
Keith's core rule, in his words: "on low pop heavy health levels you need the single target heavy hitters, and on high pop low/med health levels you need
ape [AoE] and cc." "And there being versions of each for different types of mobs (mech - bio - geo) gives users a strategy point." "There can be mixes
too, lazer/cryo etc." "That's the whole point of all the diff mob types. To make the player think. Not jus damage focus." "Also, remove 'factions'. All mobs
are from the same place, and I want a good spread of focus/mix amongst the types of mobs (bio/mech/geo/etherial)." He also wants levels where some weapons
are near-useless. Then "Build it". Every number below is a first guess. This replaces the Brood, Reaver and infested split in the sections further down.
- **Four types** (CLSOF, MT_BRD, MT_BOSS; my sorting, for Keith to correct):
  - Mech: invaders, swarmers, shield drones, brutes, carriers, the Formation Commander and both Dreadnoughts.
  - Bio: latchers, healers (hive tenders), egg sacs, hydra cells, hatchlings, spore sacs, ring mites, wasps, centipedes, crust beetles, the Hive Carrier,
    the Ring Leviathan and the Hive Mother.
  - Geo (key 'mineral'): meteors, splitters and their pieces, ice shards and the Rock Hauler.
  - Ethereal: darts, phantoms, plasma orbs, glide rays, lantern jellies, the Prism Warden and the Ring Sovereign.
  Swarmers as mech, the Hive Carrier as bio and the Ring Sovereign as ethereal were my picks; the post Keith said "Build it" to didn't list them.
- **Weapon jobs (MT_X), damage on each type:**
  - Turret: mech 1, bio 1.15, geo 1, ethereal 0.5.
  - Mortar: mech 0.9, bio 1.1, geo 1.35, ethereal 0.6.
  - Laser: mech 1.25, bio 1 (plus the bio heat weakness, 1.3), geo 0.25, ethereal 1.25.
  - Cryo: mech 0.8, bio 0.25 (and it only slows bio), geo 1, ethereal 1.35.
  - Rail: mech 1.3, bio 1, geo 1.3, ethereal 0.25.
  A wrong matchup is near-useless (a quarter), never immune. Bosses feel half of it (MT_BOSS_K 0.5). Levels 1-5 have no matchups yet (no counter weapon is
  owned). The hit floats WEAK or RESIST from the matchup and the mob's own resistance together.
- **Bio traits for every bio mob** (were the Brood's): regrow unless burning, heat hurts them 1.3x, the cold only slows them. Hydra cells keep their own
  faster regrowth. Molting and the food chain work on bio mobs. There is no infested faction; the Infested Dreadnought is the Overgrown Dreadnought.
- **Creatures by type, not faction:** a spore sac, ring mite, wasp, centipede, glide ray, lantern jelly, ice shard or crust beetle replaces its engine mob
  by how well each fits the level's lead and second type (broShare; same type both ways: the level's own plan share). Debut levels are unchanged (32-48).
- **The level map (lvType):** levels 6-80 each have a lead and a second type. Chapter 1 mech + geo, 2 ethereal + mech, 3 bio + ethereal, 4 mech + bio,
  5 geo + bio, 6 ethereal + bio, 7 geo + mech, chapter 8 level by level (71 bio + geo, 72 geo + ethereal, 73 ethereal + bio, 74 mech + bio, 75 bio +
  ethereal, 76 geo + mech, 77 bio + geo, 78 ethereal + mech, 79 mech + bio, 80 ethereal + bio). Each roster gets at least two lead-type mobs and one
  second-type mob where they're out, five mobs at most. Odd levels are crowd levels (CRW: 1.4x the mobs at 0.72x health, 0.8x damage each), even levels
  heavy levels (0.65x the mobs at 1.5x health, 1.3x damage); boss levels and levels 1-5 are neither. The loadout screen shows it, for example "Crowd level
  · Bio + Ethereal".
- **Versions are off (Dec 29 2026, build 372).** Keith, Dec 28: "Those need to be earned or purchased and needs an explainer"; Dec 29: "I'm still seeing
  the weapon round types on the level select screen. Get rid of them". The Versions row is gone from the loadout screen and versions do nothing in play
  (VER_ON false), so a pick saved earlier has no hidden effect. The code, the mixes and P.ver stay for the earn-or-buy plan, which waits on Keith's OK.
  Don't show versions on the loadout screen or any other screen until that plan is approved. The mortar charge row (owned mortar talents) is unchanged.
- **Versions and mixes (VER, P.ver):** one per weapon, picked on the loadout screen (tap to cycle), free once the weapon is owned (a first guess until
  Keith sets prices). A type version hits its own type 1.35x (never less than 0.8 before that) and other types 0.85x. Mixes hit everything at 0.85x and add
  the other weapon's effect: Frost Beam (laser + cryo) chills what the beam holds, Frost Shells (mortar + cryo) chill everything in the blast for 2 s,
  Burning Slug (rail + laser) sets everything on the line burning (heat, so bio takes more, geo almost none). Names: Turret AP Rounds, Hollow Points,
  Shatter Rounds, Phase Rounds; Mortar EMP, Napalm, Seismic, Ion, Frost Shells; Laser Ion, Heat, Drill, Prism, Frost Beam; Cryo Shock Frost, Frostbite,
  Glacier, Void Frost; Rail EMP, Barbed, Dense, Phase, Burning Slug. EM Rounds (the mortar charge) stun mech by the new types.
- **Story:** no Reavers or Brood. One invading force, unnamed until Keith picks a name ("they", "the invaders"). Level titles that named factions changed:
  36 The push, 51 Everything falls, 61 Overgrown march, 64 Overgrown brutes, 68 Overgrown siege, 70 Overgrown Dreadnought. The Egg sac (was Brood sac).
  The class surveys are four now (Ghost Hunter for ethereal).
- **Rebalance:** levels 6-80 retuned in sims (LVBAL_337) to the same aims as before. Rules check passes (level 40: laser 5/10, cryo 2/10, rail 0/10; level
  65: cryo 10/10, laser 0/10, rail 2/10). Most bands came down, because each sim path carries one weapon and the wrong one now does little.
- **Walls:** levels 40, 60 and 70 are set where at least two of the three sim paths can win, so no wall needs one exact weapon. Elite level n takes the same
  toughness change as level n (ELITE_337K); sampled elite 5, 15, 25 and 45 win about as often as before. Hive Mother health 9.5 -> 7 (BOSS_HPX): with cryo
  near-useless on bio, the cryo path's fight on level 60 ran about 11 minutes; at 7 it is about 5.5. Sampled boss fights: 20 about 4.5 min, 40 about
  2.7, 50 about 2.8, 60 about 5.5, 70 about 2.5, 80 about 4.
- Checks: tests/types337.test.mjs. Tests changed for the new rules: achievements (four class surveys), brood313 (no infested chapter 7; a crust beetle
  molts, the lantern jelly is ethereal), brood314 (the jelly share counts the turret's matchup), talents306 (EM Rounds test on an invader).

## Build 336: cryo hurts bosses (Dec 27 2026)
Keith, picking "brittle hits" from three options: "Brittle yes, but cryo should have some base damage too. Never authed it to just be pure cc. Balance it
so it's not op, but needs some damage".
- **Why it did nothing:** cryo aimed at whatever was near the base and never picked a boss, and a chilled boss only took 0.6 s of cold burn per hit. In
  the sims cryo dealt 0 damage to bosses.
- **Aim:** cryo goes for the boss whenever nothing is near the base, and every second hit otherwise (CY_BOSS.every).
- **Damage:** a cryo hit on a boss lands 14 seconds' worth of cryo's cold damage at once (CY_BOSS.hit), then burns 3 times that rate for the whole freeze
  time (CY_BOSS.dot; a boss is chilled the full freeze time, no longer 30% of it). It still never freezes or shatters a boss.
- **Brittle:** while a boss is chilled, every other weapon does 1.4x damage to it (CY_BOSS.brit). The Cryo Brittle card still stacks on top.
- **Result in sims** (average player, cryo gear): cryo deals about a quarter of the boss's damage on level 40 and about a third on level 60; level 40's
  fight went from about 10 to about 6 minutes (laser: about 3). Level 40 stays a hard wall (14/30). The average player's sim gear has no cryo yet on
  levels 10 and 20, so those are unchanged. Keith's own runs use mortar, so his run data can't check this yet.
- **Retuned:** Ring Leviathan health 13 -> 15 and Hive Mother 7.9 -> 9.5 (BOSS_HPX), because cryo players now beat them. Level 50 wins 6/9 with fights
  about 4 minutes (was 3/6, under 3 minutes); level 60 still wins 6/6, even at higher health (it was 4/6), so it stays easier than its band.
- Checks: tests/cryo336.test.mjs.

## Build 335: the parts build 334 left shared (Dec 27 2026)
Same ask as build 334 ("Need unique mechanics for each boss", "make it happen"). Build 334's own report listed three shared parts; this build finishes them.
- **Hive Mother (60):** no more side sacs (those are the Carrier's). She stays anchored in the middle, breathing in place, and her lantern jellies are
  her nurses: each one alive heals her 0.4% of her health a second (HIVE_NURSE, up to 3 at once; elite 0.6% and one more jelly). Kill the jellies to stop
  the healing.
- **Infested Dreadnought (70):** no flak, no shield core, and its core never opens (all three stay the Core Dreadnought's). Its plates still regrow unless
  it is burning, and every 8 s it bursts a ring of eight mites out all round it (IDR_BURST). It lurches in uneven jumps across the field (IDR_LURCH).
- **Movement:** the Prism Warden blinks between three spots every 5 s (PRISM_BLINK; it still holds the middle while its shards stand); the Core
  Dreadnought patrols at an even speed with hard turns; the Hive Mother is anchored; the Infested Dreadnought lurches. The Hauler and the Carrier keep
  their slow sway; the Commander, Leviathan and Sovereign keep their own flights.
- **Win rates** (sims, 2 seeds a gear): level 20 4/6, 40 3/6, 60 4/6, 70 2/6, the same as build 334 within a run. No health changed.
- Checks: tests/boss335.test.mjs; bosses309's Hive Mother check now asserts no sacs and jelly healing.

## Build 334: every boss has its own mobs, and the Formation Commander flies its own pattern (Dec 27 2026)
Keith, after playing level 10: "Formation commander is lame. It only works side to side at the ozone layer. And drops the same mobs as the previous boss.
Need unique mechanics for each boss. Like I said before", then "I'm going to bed, make it happen".
- **No shared drops.** Before, seven bosses fired the same orbs, six dropped darts and six dropped swarms. Each boss now fields only its own kinds of mob,
  and no kind belongs to two bosses (Brood versions count as their own creature):
  - Rock Hauler (5): its meteor only: fragments, rocks and the giant rock. Its dart shots became flung gravel.
  - Formation Commander (10): its own marching rows (deployed from its hull) and zigzag slag shots. Invader rows anywhere now fire zigzag bolts.
  - Prism Warden (20): light darts only (a six-dart fan in place of its formations, a wide four-dart spray in place of orbs).
  - Hive Carrier (30): shield drones (at most 3 of its own alive), hydra cells and menders, lowered by tractor beam. No formations, darts, swarms or orbs.
  - Core Dreadnought (40): phantom wings; its broadside is a row of six phantoms.
  - Ring Leviathan (50): eels (Latchers) only; no swarms or orbs.
  - Hive Mother (60): spore sacs and lantern jellies; no swarms or orbs.
  - Infested Dreadnought (70): ring mites and crust beetles (its broadside is a row of mites).
  - Ring Sovereign (80): swarmers and wasps.
- **The Commander's flight.** Escort march: it steps across the sky on the march beat like an invader row, a step down at each edge, back to the top
  (CMD_Y 190) after passing CMD_Y_LO 350, with its rows deploying below it. Bombing run: it flies a box over the middle of the field (CMD_BOX, y 190-360),
  dropping a zigzag shot every 1.6 s and a row every 11 s. Dive sweep: unchanged (down to the line, across, back up), now dropping zigzag shots.
  Choice made for Keith: it still dips within reach of the base defenses each lap, because from the top of the field cryo and rail builds can hardly
  touch it.
- **Behaviour:** the Leviathan's lunge now strikes toward the turret; the Hauler's ram still runs straight down.
- **Tuning:** Core Dreadnought health 16 -> 22 (BOSS_HPX) so level 40 stays a hard wall (12/30 for the turret-first average player; phantoms alone were
  easier than orbs plus swarms). Other bosses unchanged.
- **Still shared, not changed tonight:** the Carrier and the Hive Mother both have two side pods that halve damage until broken; the two Dreadnoughts share
  plates, flak and core (one is the infested copy of the other); most bosses still sway side to side at about 40% down.
- Checks: tests/boss334.test.mjs; boss321 measures the Dreadnought broadside as phantoms and leaves the Commander out of the 40% hold.

## Build 331: a fuller level 10 run-up to the Formation Commander (Dec 27 2026)
Keith: "Level ten is extremely sparse and boring through 16/17 waves. This is a boss level and should be much more." His run (build 327): 446 damage dealt
in 281 s before he quit at wave 16 of 17; level 9 took 3,930 in 223 s. Cause: build 327 set level 10's head count to 0.12 (levels 8-9 are 0.5).
Plan approved with "Build it":
- **Shorter:** 11 waves before the Commander instead of 16 (L10_NW=12 waves in all), and waves come 20% closer together (L10_SPAN 0.8). The Commander
  arrives at about 2 min 45 s in the sims (it was about 3 min 20 s before build 330's gap fix).
- **Fuller:** head count 0.12 -> 0.6 (LVCNT), about 44 mobs a wave against level 9's 48.
- **Builds to the boss:** the Commander's own marching rows lead every wave (L10_RUNUP): one row on waves 1-3, two on 4-7, three on 8-11, a little
  faster each wave. Waves 5 and 10 bring a formation that holds in orbit and shoots the shield every 2 s (the Gunner behaviour, now on normal level 10
  too). Wave 11 brings two formations together. These rows are paid from the wave's budget and count triple toward the share caps (L10_SHARE), so the
  rest of the budget buys their dart, swarm and drone screen. No random formations on level 10.
- **Difficulty:** the average player wins about half (sims 4-5 of 9 across laser, cryo and rail gear; it was 6 of 6), inside the boss-wall band, so the
  Commander itself is unchanged. Elite level 10 and endless keep their own waves.
- Checks: tests/level10_331.test.mjs.

## Build 330: no long waits for the next mob (Dec 27 2026)
Keith: "There are too many instances where a level initiates, or a wave finishes and then there is an abnormally long waiting period for the next mob."
- **What was wrong:** a wave's mob groups are placed at random times across its 16 to 20 s, so a wave with few groups could leave the screen empty for up to
  15 s (level 10, wave 2's only group came at 12.6 s; wave 6's first at 9.9 s). And the marching rows started 70 px above the screen and crept down at 7 px/s,
  so level 1's opening row stayed out of sight for about 9 s on a normal-height phone.
- **Now:** whenever nothing is alive on the field (no mob, no warp-in), the wave clock jumps ahead so the next group launches 0.8 s (wave time) later
  (GAP_SKIP). The groups' order and their spacing while mobs are on screen are unchanged. A mob still wholly above the screen falls in 3x faster until it
  shows (ENTRY_K; bosses and marching rows keep their own entry), and a marching formation whose front row is still above the screen glides down at
  60 px/s (FORM_ENTRY) until that row shows, then marches as before. Taller phones that already show more sky above y=0 see no change in entry.
- Level 25's head count moved 0.8169 -> 0.835 so its soft-wall band holds (the turret-first average player won 25/30 with the shorter level, band 30-80%).
- Checks: tests/gaps330.test.mjs (levels 1, 10, 22, 44: no empty screen over 4 s, first mob on screen within 2.5 s).

## Build 328: a one-time skin pack (Dec 27 2026)
Keith: "Send a one time reward pack to players (me) with all the skins".
- A free Skin pack card in Shop > Daily (the Daily tab gets its dot) and at the top of the Battle screen, with one Claim button. It unlocks every turret skin
  (13) and every round skin (14), the season pass, winter and earned ones included. Claimed once per account (P.rdm.allsk1, kept in the save vault), then
  the card is gone. Skins are equipped in Shop > Skins as usual. Owned skins from a later season show there once the pack is claimed.
- Testing only: ALLSKIN_PACK must be false in any store build, since it gives away paid skins.
- Build 329: the card shows only once the player has cleared a level, so a brand-new player's home tour and first Battle tap stay clear.
- Build 333 (Keith: "I get the skin pack reward but the button doesnt work"): the Claim tap never reached the game's button handler (the button
  was missing from its list). Fixed. Once the claim mark is in the save vault, every skin is owned again whenever the save loads, even from a synced copy
  that lost them.
- Checks: tests/skinpack328.test.mjs.

## Build 327: levels 6 to 80 are built by the threat and power matrix (Dec 26 2026)
Keith, after level 8's shield drones died in two shots: "I want you to do your job and build levels by the threat and power level matrix. I shouldn't need to
point out such horrible gaps in logic."
- **Power sets toughness.** A meteor takes 3.5 turret rounds at level 6, rising evenly to 8 at level 80, at the average player's damage going into the level.
  Every other mob keeps its proportion to a meteor, so a dome is always a real dome.
- **Threat budget sets the head count** (LVCNT), then the sims move the head count until the average player wins at the chapter's aim.
  Never balance a level by shrinking health until mobs die in a shot or two. Health moves only when the head count has reached its limit.
- **No hidden health moves.** The wave builder no longer makes mobs tougher in a wave that has fewer of them (matrix levels only).
- Levels 1-5, elite levels, endless and boss health are unchanged. LVBAL_FIT and LVBAL_SIM now only feed elite (ELITE_REF).
- Tools: `tests/sim/matrix.cjs` (build), `matrix-tune.cjs` (sim the head counts), `matrix-play.cjs` (check levels).

## Build 326: updates never interrupt a run (Dec 27 2026)
Keith: "we're getting close to having players, so we need to make sure that updates happen, but they only get pushed on load, and that players don't lose
progress in the middle of runs. We can go ahead and force them to update after a level run, but not in between. So updates only get pushed on load, or require
a forced accept update in between runs. So only when they're on the menu screens."
- **On load:** the page is fetched fresh (network first). If the first build check still finds a newer build and no run is going, the game saves, clears its
  caches and reloads at once.
- **Found later (checked every 45 s and when the app comes back to the front):** nothing happens during a run, its level-up picks, pause, the win or loss
  screens, an ad or the opening film. When the player is back on a menu screen, a full-screen "Update ready" card appears with one button, Update now, which
  saves and reloads. It can't be skipped, so a run can't start on an old build once a new one is known.
- **Service worker:** a new one still installs and takes over, but it no longer reloads the page.
- **Fixed:** the old check read the game state from a variable it could not see, so it always thought no run was going and could reload mid-run; it reads
  window.__rr.G now. The mid-run "Update ready. Tap to reload." banner is gone.
- **Android app:** it opens the website, so the game inside it follows the same rules. Its own shell check ("Update required" for a too-old app) runs only
  at load, as before.
- Checks: tests/update326.test.mjs.

## Build 325: the level intro is just the title (Dec 26 2026)
Keith: "The pre level tool tips at the after clicking start are too much. Just give the title".
- The intro panel at level start shows the level number and the level's name. No story line, wave count or twist note. Endless shows "Endless".

## Build 323: no boss tips; the win before any ad (Dec 26 2026)
Keith: "Rock hauler was great. The tool tips on the boss suck. Delete them and let them figure it out as they go. Also, make sure on boss levels there's at
least a victory screen before the interstitial. It just ended with the last shot and then boom interstitial. It was jarring. We still need separation between
the rewarded ad...so figure that out".
- **Rock Hauler:** unchanged.
- **No boss tips (BOSS_TIPS off):** named bosses show no narration (the arrival line, phase lines, the final push and the Hauler's drop line), no callouts on
  the field (stance names, dive, beam, flak, shards, plates, rocks and the rest), no stance name on the boss health bar (the name stays), and no new-enemy card
  for the boss. Phase changes keep their flash, rings, shake and 1.5 s pause. Generic hit feedback that every mob shows (ARMOR CRACKED, RESIST) stays.
- **Victory moment:** the last kill no longer ends the run on the spot. The field plays on for 1.8 s (3 s on a boss level) with a LEVEL CLEAR or BOSS DOWN
  banner while the explosions finish; enemy shots are cleared and no level-up cards open. Then the win.
- **Ad order on every fifth win:** 1) the victory moment on the field; 2) a victory card (title, story line, base health left) with one button, Continue (no line
  about the ad: Keith, Dec 28 2026, build 354, "The ad message isn't necessary"); 3) the full-screen ad; 4) the results with drops, stars and the rewarded Double button. The two ads never share a screen
  and a tap separates them. On other wins the results open straight after the victory moment. Kept: every fifth win, never on a loss, never for pass holders,
  never when leaving the results, simulated on testing.
- Checks: tests/inter252.test.mjs (victory card, then the ad, then the results; the victory moment); tests/boss321.test.mjs (no boss tips).

## Build 322: short upgrade lines priced like the damage line; the Rock Hauler drops its rock (Dec 26 2026)
Keith: "Cost of low step upgrades needs to match the commiserate steps cost in other lines so pierce level two needs to be in the fourities or fifties? Third
step should be hundred or multi hundred?" He picked option 2 ("Build option 2"): one rule for every weapon. Then: "Does the rock hauler actually drop the rock?
... It should drop a huge meteor rock that needs to be broken up at least a few times as part of the sequence".
- **Short lines (8 steps or fewer, beside a damage line):** step k of m costs what the weapon's damage line costs at step round(D x k/m), D = its length.
  Turret Pierce 37, 89, 234, 569 (was 15, 20, 27, 37); Extra Barrels 89, 569; mortar Charges 50, 123, 321; 6-step lines 28, 44, 78, 123, 193, 304;
  8-step lines 25 to 304. Past the base length (later chapters lengthen lines) a step keeps climbing with the damage line. Still paid in the line's own
  crystal type. The base Ozone shield (no damage line) and the long lines keep their prices.
- **Balance:** the power curve barely moves (tests/sim/power-curve.json rewritten, within 7% at every level), but the sim player now buys Pierce much later
  (none by level 15, 2 steps by level 45, was 6), and real fights got harder where it mattered: 437 of 618 sim runs won before, 399 after. Levels whose win
  rate fell by a third or more were refit to their old win rate (LVBAL_SIM): 7 0.239 (was 0.273), 12 0.157 (0.176), 13 0.0366 (0.0514), 14 0.04 (0.0552),
  30 0.215 (0.244), 42 0.63 (0.816), 75 0.0306 (0.0358); and the level 15 soft wall, which the rules check put at 5 of 20, to 0.15 (0.2; 10 of 20). Elite 12 and elite 45 read levels 42 and 75, so their trims rise to match (ELITE_TRIM 0.505 to
  0.6541, 1.25 to 1.4624) and they play as before. The toughness lock is rewritten for levels 7, 12, 13, 14 and 15 (the refit above). Levels 16, 28, 47 and 65
  looked off once but fit their old bands on a second look (noise), so they stay.
- **Rock Hauler (level 5):** its rock cracks at 75% (a few meteors fall), then at half health it lets go: a giant meteor (radius 46, health 9% of the
  Hauler's) falls slowly toward the city. It breaks into 3 big rocks, each of those into 2 medium, each medium into 2 small fragments: three breaks before
  dust. An elite Hauler hooks a fresh rock at 40% and drops it (a big rock, two breaks left) at 25%. Sims: level 5 now 7 of 9 first tries (was 9 of 9), boss
  fight about 3.4 minutes.
- Checks: tests/prices322.test.mjs; tests/bosses309.test.mjs and tests/boss321.test.mjs cover the drop.

## Build 321: boss fights in phases (Dec 26 2026)
Keith: "Bosses need to get progressively harder during the encounter and there needs to be multiple phases of different strategy attack types. They also see
to anchor around half screen height. Use the full screen (not all the time or every boss) and make it unique and challenging and worth playing. If it's going
to be a long fight (2-3min) it needs to be worth it." He approved the plan ("Build it").
- **Phases:** every chapter boss has three phases, one stance each, in order (BOSS_ST). They change at two thirds and one third of its health (the Rock Hauler
  has two, at half). A new phase flashes, pauses the boss for BOSS_WIND (1.5 s) and names the new attack. No timer rotation any more.
- **Getting harder:** each phase attacks 25% faster than the one before (BOSS_PH_X); below 10% health (BOSS_FP) the boss makes a final push at 1.5x (BOSS_FP_X).
  Signature moves (dive, beam, flak, egg wall, lunge, ram, eels) run on their own timer that BOSS_PRESS does not slow.
- **Where they sit:** about 40% down the field (BOSS_HOME = 320 of 800). Halfway is the defense line, so the mobs a boss drops would have no room. Lunges and
  rams stop at the line. What a boss drops falls at BOSS_DROP_VY (0.77) of its speed, so it takes as long to reach the city as from the old, higher spot.
- **The bosses** (numbers are first guesses):
  - Formation Commander (10): escort march (escorts shield it), 5-dart volleys, then a dive sweep: it drops to the line and crosses the whole screen, taking
    1.5x damage while diving.
  - Prism Warden (20): its resistance turns every 20 s all fight (10 s elite). Phase 2: three shards across the field, only the lit one (left to right) takes
    full damage (3% of the Warden's health each), and the Warden takes 25% while any stand. Phase 3: a prism beam sweeps the whole width; turret rounds that cross it below the Warden glance off.
  - Hive Carrier (30): squads from two bays; flung meteors; then its bays regrow and it creeps up to 45 px toward the line.
  - Core Dreadnought (40): shield core, and its three plates come off at 90, 80 and 70% health (or to the rail); swarms plus flak that slows the turret's
    turning (0.55x for 3 s, every 8 s); then its core opens (takes 1.15x) and it fires a broadside: a row of 6 drones across the whole width (darts in a row
    were too deadly in the sims).
  - Ring Leviathan (50): loops a figure eight over the whole field all fight. Mites; head lunges (the rail still cracks its head); then every 20 s it
    splits off 3 eels and sheds for 4 s (takes 30%, then regrows 1%).
  - Hive Mother (60): spore pods; healing medusas with more pods; then a mite flood and a 5-egg wall across the field. A burst egg sac no longer changes phase.
  - Infested Dreadnought (70): the Dreadnought fight, plates regrow unless burning; phase 3 the Brood burst out of the hull.
  - Ring Sovereign (80): molting; food chain and biomass by turns (every 20 s, 10 s elite); then a ring eclipse while it drifts over the field.
  - Rock Hauler (5): two phases, hauling, then flinging and ramming; its rock still breaks each quarter.
- **Fight length and balance (sims, the average player, 3 runs per weapon):** boss health and attack rate were refit so each boss fight runs about 2 to 4
  minutes and each boss level keeps about its old win rate: BOSS_HPX car 12 (was 16.2), dread 16 (24.7), idr 4.5 (5.9), lev 13 (16.4), prism 6.5 (10.2);
  BOSS_PRESS cmd 3 (1), car 7 (5), dread 14 (8), idr 11 (8), lev 10 (8). Level 40's threat budget is trimmed to 0.2 (LVBAL_SIM; was 0.249 from the fit). Elite 10 reads level 40's band, so its trim
  is raised to match (ELITE_TRIM[9] 1.56 to 1.9422) and elite 10 stays as it was (toughness lock unchanged).
  Elite boss levels were not refit: the elite sim setup loses before the boss on most of them, on the old build too.
- Checks: tests/boss321.test.mjs; tests/bosses309.test.mjs updated to the phase rules.

## Build 318: the 2099 moon base story, invaders first, a hands-on walkthrough (Dec 26 2026)
Keith: "This is earth year 2099, our recent moon base and subsequent inter galaxy exploration has seemingly caught the attention of alien civilizations. We
soon realize that after they capture our envoy ship, that their intentions are not peaceful. Defend the moonbase. (also why are first mobs asteroids again? We
changed that to the green marching mobs) fix that, also fix the plot and cinematics. Including an intuitive walk through (touch vs mouse auto detected)".
- **Level 1:** its first wave is one row of five green marching invaders (it was still the old five-meteor opener, kept from before build 309's roster change).
  Level 1 has no meteors; they arrive from level 2.
- **Story (STORY):** Earth, 2099. Halcyon, our first moon base, opened the way to the stars; we sent an envoy ship, the Reavers took it, and their fleet turned
  on the Moon. You are RAVE, the base's defense. The Brood are a second, living civilization that follows the Reavers. Kept from before: the names Halcyon and
  RAVE, the Reavers and the Brood. Added: the envoy ship's beacon behind the Reaver gate (39) and the Dreadnought as the ship that took it (40).
- **Cinematic (CINE, 33 s):** Earth over the Moon and the base (0 s); our envoy ship lifts off (6.5 s); the Mothership arrives and pulls it aboard in a beam
  (13.5 s); rocks rain on the base (17.5 s); RAVE wakes and fires (21.5 s); title and "Defend the moon base." (29 s). Replay: Settings > Opening story.
- **Walkthrough (COACH.run):** the first run teaches by doing. Card 1 shows the controls for the device in use (touch: drag or tap; mouse: move; read from the
  last press, AIM). Then two live "Try it" prompts let the run go on: slide the turret (160 px of travel) and take down three invaders (each has a 15 s / 25 s
  fallback). The last card shows the line to hold. The live prompt's words switch if the player changes device. Replay: Settings > Tutorials.
- Checks: tests/story318.test.mjs; the phone check screenshots each cinematic beat and the walkthrough on touch and on a PC.

## Build 317: level goals on the loadout screen (Dec 26 2026)
Keith: "Move the level goals to the load out screen". A normal level's three star goals (clear, hold the ozone share, the featured-mob goal) show on the
loadout screen that opens before the level, with earned stars lit; they no longer sit on the Battle screen under the briefing. Elite and endless have no star
goals. The loadout screen is skipped when no base defense is owned yet or energy is short, so on those starts the goals aren't shown before the level
(they still show on the win screen). Checks: tests/goals317.test.mjs.

## Build 316: no Worlds tab (Dec 26 2026)
Keith: "Remove the world's tab since we aren't doing that anymore". The menu has four tabs (Arsenal, Codex, Battle, Shop); the Worlds screen is gone. The
world's name at the top of the menu stays as a plain label (it used to open the Worlds tab). Checks: tests/one_world.test.mjs.

## Build 315: beetles and wasps land and attack (Dec 26 2026)
Keith: "With them being biological I like that change (them diving at the city), but let's make some of them actually attack the city instead of committing
suicide", then "Build it". A Brood crust beetle or wasp that reaches the city lands on a rooftop just above the turret's barrels (BM.perchUp 40 px above the
turret line) and bites: a beetle every 2 s for 0.2x its dive damage, a wasp every 1 s for 0.1x. At most 3 sit on the city at once; extras dive as before.
The turret, mortar, laser and rail reach them; cryo slows the bites. A landed mob holds the level open until it's killed. Numbers are first guesses.
The sims replayed levels 32-80 and every level stayed in its band, so no level was refit. Checks: tests/brood314.test.mjs (build 315 test).

## Build 314: the Brood get mechanics of their own (Dec 26 2026)
Keith: "Don't make a one to one of each faction (shield drones/phantoms) find a new mechanic for the new faction. Centipedes can actually impact the turrets
speed of slew and it's fire rate", then "build them". Each Brood creature still rides an engine mob for movement and health, but its host's job is replaced
(index.html BM). Only the ice shard's numbers are Keith's; the rest are first guesses.
- **Centipede:** crawls past the ozone line onto the turret and holds on 8 s. Each one on it (two count) cuts the turret's slide speed to 0.6x and its fire
  rate to 0.75x. It never drains the city, and the turret can't shoot it. Mortar damage or heat (laser, burning) knocks it off.
- **Spore sac:** drifts down and bursts (killed, or by itself at y 360) into a spore cloud for 6 s; turret rounds inside it fly at half speed. Heat on a mob in
  the cloud burns it away. It never hatches anything.
- **Ring mite:** one that reaches the city does no damage and clings to the base defense for 15 s; each (up to 5) makes every base defense recharge 10% slower.
  Heat damage burns one off each second.
- **Wasp:** dodges sideways 60-90 px when the turret lines up under it, then not for 3 s.
- **Glide ray:** in a row, a front ray under half health swaps with the healthiest ray behind it in its column (once per 1.5 s per row).
- **Lantern jelly:** links up to 3 Brood within 140 px; a hit on any of them is split evenly across the jelly and its links. It doesn't heal.
- **Ice shard (Keith):** once hit, grows 1.5% of its starting health every 4 s, up to 125%; its pieces carry the extra health.
- **Crust beetle:** spills 3 ring mites when its crust cracks at half health.
- **No Reaver ship jobs:** Brood mites, wasps and beetles no longer park above the ozone and shoot, and Brood ray rows don't park and fire; they come on into
  the city. Infested Reavers keep their Reaver jobs.
- **Refit (sims, Dec 26).** The sims replayed levels 32-80 with the new mechanics; 39 stayed in band. Ten levels moved (LVBAL_SIM, health band):
  32 0.574 -> 1.5, 36 0.469 -> 0.53, 37 0.42 -> 0.55, 43 0.798 -> 1.3, 45 0.466 -> 0.93, 52 0.115 -> 0.25, 53 0.365 -> 0.47, 65 0.287 -> 0.27, 67 0.0878 -> 0.17,
  76 0.0875 -> 0.15 (most got easier: sacs no longer hatch and Brood ships no longer shoot). Elite levels that borrow those levels' health (elite 2, 6, 7, 13, 15,
  22, 23, 35, 37, 46) had ELITE_TRIM scaled back so their toughness is unchanged; elite spot checks 34, 45, 57 still win about a third to a half of first tries.
  The Leviathan fight had dropped to about 2 minutes, so BOSS_HPX went lev 10.9 -> 16.4, hive 6.9 -> 7.9, sov 2 -> 2.3 (fights 202, 207 and 256 s).
  Levels 50, 60 and 80 are won 10 of 15 times in the sims, decided by weapon (one of the three loadouts loses the boss every time); boss health alone can't
  move that without making the fight longer than 4 minutes.
- Checks: tests/brood314.test.mjs.

## Build 313: one world of 80 levels (Dec 26 2026)
Keith, Dec 25-26 2026: world 2 "just feels like a reskin", "I'm almost leaning towards using some of the mob art and adding levels and factions to the original
world", then "Make it 80 levels, with a slower progression and a better mix of all mobs we like so far", then "Elite opens one chapter at a time from 30, and
endless opens at 25. Plan the economy and then execute the whole thing", and "Make sure we are balancing by power rating and level threat budget". The plan
is the Doc "Neon Defense: one world, 80 levels (plan)". Testing branch only (APK and site); production only by pull request. This section replaces the build 309
items it names below; everything else in build 309 stands.
- **One world, eight chapters of 10.** The Belt has 80 levels (LEVELS 80); world 2 (the Rime Rings) is gone as a world, along with its sky and stem city, its
  health bands and the temporary level 20 gate. Each chapter ends on a boss level, its x5 level is a soft wall and its x1 level a breather (11, 21 ... 71).
  Chapters 1-3 are the Reavers (the old roster spread over levels 1-25: phantom 11, splitter 13, leech 16, brute 18, egg 21, healer 23, regenerator 25);
  chapter 4 brings the first Brood scouts (about 20%), chapter 5 is mostly Brood, chapter 6 both (they feed on each other), chapter 7 infested Reavers with Brood
  traits, chapter 8 themed levels with everything. Level titles, rosters and the Brood shares per level are in BELT_PLAN (b: Brood share of an engine mob's
  waves, i: infested share, picked per wave so a formation is one faction).
- **The Brood.** Keith's four picks (spore sac set A, wasp and centipede set B, lantern jelly set C) plus a ring mite, glide ray, ice shard and crust beetle drawn
  to match. Each rides the engine mob whose job it mirrors (BRD): sac = egg (bursts into mites), wasp = dart, mite = swarm and hatchling, centipede = leech,
  glide ray = Invader (formations), lantern jelly = healer, ice shard = meteor (splits), crust beetle = brute (ice crust cracks at half health). Debuts: sac and
  mite 32, wasp 34, centipede 38, ray 42, jelly 44, shard 46, beetle 48. Traits (from build 309's world 2): regrowth unless burning, heat weakness (laser and
  burning shells x1.3), cold-adapted (cryo only slows them), burns spread through packs. Mechanics by level (BMECH): molting 42-50 and 62-69 (and 75), the food
  chain from 52 (in chapter 6 beetles and centipedes also eat Reaver swarms and meteors), biomass from 55, ring shadows as chapter 8's twist (never with
  molting), the twin-sun cycle from 51; breathers run none. The living city is off until Keith decides (default).
- **Bosses.** 5 Rock Hauler, 10 Formation Commander, 20 Prism Warden, 30 Hive Carrier, 40 Core Dreadnought, 50 Ring Leviathan, 60 Hive Mother, 70 Infested
  Dreadnought (new), 80 Ring Sovereign (the final boss). The Brood bosses launch Brood creatures and are redrawn in the Brood style (centipede Leviathan, spore-sac
  Hive Mother, lantern-jelly Sovereign). The Infested Dreadnought fights as the Dreadnought, and a lost plate regrows after 20 s unless its hull is burning,
  up to 3 times (elite: 12 s, up to 6). First guesses (defaults). Boss health over the old Mothership (BOSS_HPX), refit so a fight lasts about three to four
  minutes at the average player's power on each boss level: Hauler 6.3, Commander 6.7, Warden 10.2, Carrier 16.2, Dreadnought 24.7, Leviathan 10.9, Hive
  Mother 6.9, Infested Dreadnought 5.9, Sovereign 2 (it is the mega boss, x2.5). Measured fights on wins: 173, 240, 245, 202, 189, 180, 252, 271 and 177 s.
  Elite boss health multipliers are unchanged from build 309 and not re-timed for the new levels yet.
- **The stretched scale.** DL: levels 6-40 climb 9/7 of an old step each (level 40 = old level 25 = step 50), levels 41-80 one step each (level 80 = step 90).
  DS (income per level) follows the step: 9/7 in 6-40, 1 in 41-80. DX caps the scale at 50 for wave count, speed, late pace and wave size, so the Brood arc gets
  tougher mobs, not faster or longer waves.
- **Economy.** First-clear pay follows the step (as before) times the chapter factor 0.92^(chapter-1) (0.56 in chapter 8). Replays and elite pay as in build 309.
  Upgrade lines: base length to level 30, 1.5x from 31, 2x from 51, 2.5x from 71, by the best level reached. Talent prices stay where they were (priced at
  levels 36 and 40, old 23 and 25). Weapons by account level: mortar 1, laser 8, cryo 15, rail 24.
- **Gates.** Endless and the weekly league open after beating 25; the second-slot buy opens at 25; the second slot is earned by the first elite clear or by
  beating 40 (default). Tier 2 talents at 31, the tier 3 capstone at 61. Elite opens one chapter at a time from 30: elite chapter 1 once 30 is beaten, each later
  elite chapter c once normal 10c is beaten and elite 10(c-1) is cleared; each elite level still needs a perfect clear of its normal level.
  (Replaced Dec 31 2026, build 404: a 3-star clear of a level alone opens its elite.)
- **Balance by power rating and threat budget (Keith: "Make sure we are balancing by power rating and level threat budget").** The average player's power
  rating by level comes from the economy model (tests/sim/power-curve.json: about 56 at level 40, 514 at 80). Each level's threat is every mob its waves plan,
  priced by the measured effort to break it (threat-prices.json), times the measured Brood and infested multipliers (brood-prices.json, 0.82 to 1.1) and a
  factor per Brood mechanic (molting 1.12, food 1.06, biomass 0.95, shadows 1.05; first guesses). Budget = K x CHK x power x sawtooth: K 69 (the median of four
  sim anchors), CHK 1 in chapters 1-3 (about 3 first-try wins in 4) and 1.35 from chapter 4 (the plan's "about two tries a level"), sawtooth 0.86 breather,
  1.12 soft wall, 1.1 boss level. Each level's health band (LVBAL_FIT) puts its threat on its budget. The sims then play every level; levels where they show the
  budget misses (the model underprices shield domes and phantoms in a mix) get a sim trim (LVBAL_SIM), listed in the Doc's balance report.
  The sims played all 74 non-boss levels: 44 landed on budget; 30 broke the curve and carry a sim trim (LVBAL_SIM). Health cut (harder than priced, mostly
  shield-drone and phantom mixes): 8, 9, 11, 12, 17, 18, 23, 29, 34, 35, 62, 64, 65, 68, 73, 75. Health raised (easier than priced, mostly meteor and Brood sac
  mixes): 15, 25, 32, 33, 36, 37, 38, 42, 43, 46, 47, 56, 66, 74. Boss levels are set by the sims against their wall aims. Keith's rule says fix a dominating
  squad rather than lower toughness: re-measuring shield drones and phantoms in real waves was offered (Dec 26 2026) so the budget can set those levels itself.
- **Elite (build 313).** Elite n is built for the power of about normal level 30+n (elite chapter c opens at about normal 30+10(c-1)); past elite 50 the elite
  player's power keeps growing 4% a level on elite pay (an assumption). Its base health is normal 30+n's (capped at 80) and ELITE_TRIM puts each elite level on
  its budget, Ke 66 (sim anchors elite 14, 34 and 57 at about half of first tries won); elite 1-5 sit 2.19x over budget (anchor elite 4). Replaces build 309's
  elite trims.
- **Power curve: the stronger weapon stays equipped (build 313).** The average player who has just bought a weapon keeps the stronger one equipped until
  the new one's lines catch up (tests/sim/lib.mjs loadoutFor). Before this the curve dipped at level 19, where a fresh cryo replaced a levelled mortar;
  power at 19 to 37 rose 2-20%, so LVBAL_FIT for 19-37 was refit from the new budgets and the sims re-played 19-37 (level 37's trim 0.501 -> 0.42).
  Elite 1 and 7 borrow normal 31's and 37's health, so their ELITE_TRIM was scaled back by the same ratio and their toughness is unchanged.
  The curve never drops (tests/powercurve.test.mjs).
- **Crowd scale.** An elite level counts bodies like the level ELITE_CNT 17 later (was 10; 17 levels on the stretched scale are the old 10).
- **Second slot text.** The locked slot reads "Elite clear or level 40", which keeps that panel within 20 words.

## Build 309: tonight's design (Dec 26 2026)
Build 313 (above) replaces these items: world 2, the per-world caps, endless at 20, the slot buy at 20, weapons by account level 6/9/12, talents in world 2, the boss levels, and the elite trims.
Keith, Dec 25-26 2026, after a long design talk: "Build all of tonight's updates". Testing branch only (APK and site); production only by pull request.
Numbers Keith left open use the defaults below; each is marked "default" and can be changed.
- **Difficulty for the turret-first player.** "the ease of it" vs challenge: levels are tuned for a turret-first average player (tests/sim/players.json bias:
  the turret's Damage and Rapid Fire lines look 3x as cheap, from his runs where the turret did 51-99% of the damage). Levels 1-5 stay easy (wins 19 of 20,
  80%+ base left); levels 6-9, 12-14, 16-19 and 22-24 about 3 in 4 first-try wins with half the base or more left; breathers 11 and 21 about 9 in 10 with 75%+;
  soft walls 10, 15 and 20 about half on a first try, beatable with play, the counter weapon, cards or a boost and never needing a revive; the hard wall 25 about
  1 in 4 on a first try, needing upgrades from a few replays. Hard elite walls should take a free player about 5 replays (30-40 min) ("About 5"); crates are
  sized to skip that. Checked by tests/rules.test.mjs.
- **One base defense until elite.** "we cap base defense slots to one until elite". The second slot is earned with the first elite clear; "Early buy for second
  slot opens at 20" (gems or money, from beating level 19 any world). "the one slot open makes choosing the right support weapon more important" and "Cards can
  help with bad load out choices".
- **Weapon access by account level and crystals.** "align somewhat with the account level for weapon access along with crystals". The account level comes from
  lifetime Rampart XP (first clears, elite clears, stars, replays, daily chest; never resets). Defaults: level L needs 18(L-1)(1+0.03(L-1)) XP; mortar 1,
  laser 6, cryo 9, rail 12 (rail opens before the brute levels).
- **Longer lines, less income.** "we again double the weapons progression steps and reduce income per level". Every smooth upgrade line has twice the steps
  again at half the gain each (lines counting whole things, like Pierce, keep theirs); saves carry over at double, same power (P.lvx 3). Defaults: income per
  level x0.85; per-step price follows level/steps (same top power costs twice the crystals). World 1 lines max out during elite ("lvl 1 lines get maxed in elite").
- **Elite levels refit (default, first pass).** Every elite level is fit to the turret-first player with two base defenses after the first elite clear:
  about half of first tries win, and the boss walls 5, 10, 15, 20 and 25 are hard walls won about half the time after 5 replays' upgrades ("about 5").
  Elite 1 is set by hand under elite 2 (the model plays it with two base defenses, the real one has one). Trims for elite 1 to 25: 2.5 / 5.4 / 2.5 / 1.16 /
  0.712 / 0.39 / 0.28 / 0.17 / 0.19 / 0.098 / 0.186 / 0.138 / 0.208 / 0.2 / 0.208 / 0.422 / 0.25 / 0.407 / 0.26 / 0.25 / 0.548 / 0.364 / 0.891 / 0.392 / 0.351.
- **Turret round size (Dec 26 2026).** Keith: the massive rounds coming from the turret look bad. Round size, muzzle flash and hit splash scale with the damage
  line's level in old steps (L0), so the doubled steps of build 309 no longer draw rounds up to twice as big; they match their pre-309 size.
- **Elite counts.** "Just crystals, but make the economy respect the walls. We want some grinding or buying to happen." Default: elite clears pay 2.2x a normal
  clear (was 1.6x). Replays of one level and mode pay in full 3 times a day, then half, a quarter, never under a quarter (default); the featured level is exempt.
- **Crates sized to the walls.** Default: a crate holds at least its fixed amount, or 0.4 / 1.6 / 5 replays of the player's frontier (highest open elite level,
  else the next normal level), so the Heavy crate skips about one hard wall. Season pass crates follow the same size.
- **Talent tiers 2 and 3 move to world 2.** "Maybe we leave T2 and T3 for the second world". Tier 1 trunks carry world 1; hybrids and capstones open once a second
  world is unlocked. Owned skills keep working.
- **Shop cards locked behind elite or endless.** "Make the shop cards have some locked to endless or elite level clears in addition to gems." Defaults: the four
  Ultimates need 5 elite clears, the four Evolutions need wave 15 in endless, then their gems. League rank never locks power.
- **Endless and the weekly league.** "endless opens at 20", "endless doesn't reward crystals, it's a week end reward of gems boosts or boxes", "reward based on
  percentile of finish. Have to finish in top 65 pct", "Rewards can grow based on amount of players too", "Promotion tiers", "make the league look busy with AI
  players", "Keep bots, but make them very beatable". Endless opens after beating level 20 (level 24's mix) and pays no crystals or gems per run (Season XP and
  endless skins stay). The week runs Monday to Monday UTC. Defaults: tiers Bronze, Silver, Gold, Platinum, Diamond (marks 12 / 20 / 30 / 42 / 58 waves); top 65%
  of real players earn gems growing with rank (top place 60 / 90 / 130 / 180 / 250 gems by tier at a full pool), the top 10% add a damage boost, the top 3 a crate;
  the pool is full at 30 real players and 30% of full with one; top 20% of real players who reach the tier's mark move up, a week with no runs moves down.
  AI pilots fill the group to 30, sit under the tier's mark, and never count toward percentiles or reward places. Build 407 (Dec 31 2026) replaces the AI
  marking: they carry player-style names and show no AI tag (see Endless mode and leaderboard). Settlement is simulated on the device on testing; real weekly payouts need a server-side
  settlement (Cloud Function) and Keith's go-ahead.
- **A boss per boss level.** "we need different bosses for each boss level", "boss hp much higher so it takes longer to defeat", "Elite bosses are same but with
  added capabilities", "the boss strat rotates not the loadout", "3 to 4 min", then "We agreed on all build items. Ensure they are completed as agreed" (all five
  world 1 ideas). World 1: level 5 Rock Hauler (a tug towing a huge meteor; the rock breaks big, medium, small, one size each quarter, dropping real rocks),
  level 10 Formation Commander (escorts shield it, it speeds up as they fall), level 15 Prism Warden (resists bullets, blasts or energy one at a time, shown by
  its colour, rotating mid-fight: "Rotate mid-fight"), level 20 Hive Carrier (two bays halve the damage it takes until they fall; tractor beams lower its squads),
  level 25 Core Dreadnought (armor plates crack off each quarter and under rail hits, a shield core the laser hunts, swarm launches). The Hauler and the Warden
  had no level agreed (defaults): the Hauler sits on 5, whose story already says someone is aiming the rocks, and the Warden on the level 15 wall, where its
  rotation tests the single support slot. World 2: level 10 Ring Leviathan (sheds mite clouds that molt, dives in phases, an armored head the rail cracks),
  level 20 Hive Mother (births spore pods; her egg sacs are weak points and the fight changes as each bursts), level 25 Ring Sovereign (working name), the world
  boss that brings every world 2 mechanic in phases, one season at a time (molting, food chain, biomass harvest, ring shadows; never molting with shadows).
  Each boss rotates among its tactics every 38 s and at each quarter of its health, with a callout and a short wind-up. Its health leaves out the level's band
  (BOSS_HPX) and its attack rate is calmed for the long fight (BOSS_PRESS), tuned so a fight lasts about three to four minutes at the average player's power
  (defaults, refit with barrels firing together: health x7.5 / 4 / 9 / 22 / 24 world 1, x95 / 100 / 62 world 2 over the old Mothership; attacks 1 / 1 / 9 / 5 / 8 and 8 / 17 / 16 times
  slower). An elite boss is the same fight with 6x the health (9x for the Hauler, 5x for the Carrier, 4x for the Dreadnought, set from measured fight lengths), default, since elite players bring two base
  defenses. Elite abilities: Hauler hooks a fresh rock once; Commander's escort shield repairs its hull; Warden turns twice as often; Carrier's bays rebuild
  once; Dreadnought's plates regrow once at half health; Leviathan looses two eels a lunge and sheds faster; Hive Mother's sacs regrow once; Sovereign changes
  season twice as often. Boss levels 5 and 15 now count as boss levels everywhere (final boss wave, boss music, no mutators, boss pay).
- **Armor breaks animate and leave debris.** "Make all armor breaks visible animations and leave debris", "Visual only". An armor-break effect starting on an
  armored mob (Armor Shred, Shred Rounds, Rubble Shells, Nutcracker), boss plates and armored hulls dying throw plates that land and fade over 7 s (at most 40).
- **Readability.** "Reduce level tool tips so we aren't just telling them what to use": mob notes, briefs, the level tip and the new-enemy card describe, never
  prescribe; the Codex keeps the numbers. The background dims during waves. "We could simply nerf rate a ton so that upgrades don't end up being a laser line",
  "Cards too": Rapid Fire's step is 0.96 (was 0.9) a full step and the Rapid Fire card 1.08 a stack (defaults). Level 1 opens with green Invaders in formation
  ("lvl one mobs are the green guys in formation just like space Invaders, then add meteors").
- **World 2.** "Frozen water world with gas rings (like Saturn) with visible twin suns", "stems with bulbous living areas and flying cars", "biological heavy mob
  set", "diff universe", "All six". Working name Rime Rings until Keith names it. Indigo sky, thin ring arc, two small suns, an ice haze band, a frozen sea and a
  stem city with pods; flying cars only between waves. Mobs (skins of the engine): Ring mites, Glide rays, Spore pods and their larvae, Lantern medusas, Crust
  beetles (ice crust cracks off at half health), Tether eels. Cold-adapted (the cryo gun only slows them), weak to heat (laser and burns x1.3), burns spread
  through packs, regrow unless burning. Mechanics: twin-sun warm/cold cycle (30 s each) and the living city (a clean wave grows a pod, +3% turret damage each, up
  to 5) always on; molting from level 5 (a mob alive 10 s cocoons and comes out 1.6x); the food chain from 8 (beetles and eels eat mites, larvae and shards and
  grow); biomass harvest from 12 (every 4th kill drops a blob, a turret round catches it, 5 release a heat bloom); ring shadows as a twist from 16. At most two
  mechanics besides the always-on pair, breathers only the pair, ring shadows never with molting (W2MECH). World 2 continues world 1's curve: its waves are as
  crowded as world 1's level n+12 and as long as level n+8 (defaults), and its health bands (W2BAL) are a first pass from the sims for a player who finished
  world 1 and 10 elite levels with two base defenses (that player is far stronger than world 1's level 25 asks, so world 2's early levels carry high bands;
  levels 1-4 are capped to stay easy as the world's opening). World 2 ships on testing (SHIP_WORLDS 2). TEMPORARY, testing only (Keith, Dec 26 2026:
  "For now unlock world two at lvl 20 so I can test"): world 2 opens once world 1's level 20 is cleared (W2_TEST_OPEN 20); set it to 0 before production,
  where the real gate is level 25 plus 50 gate stars. World 2 is balanced for a player past 10 elite levels, so it plays much harder at level 20 gear. Production stays at one world until
  Keith says.

## Retro arcade feel
- **Our own feel, retro arcade (Dec 24 2026).** "keep our feel, and not look like a Galaxy D knockoff. It's just part of the inspiration, we also want to have
  an "Asteroid" "Space Invaders" vibe mixed in to target the retro feel and nostalgia". Galaxy Defense is a model for in-run power, not for the look.
  Take the feel of the old arcade games, never their art, sprites, sounds or names.
- **The five retro touches (Dec 24 2026, build 271).** He said "All of these", then "Do all, but be able to revert the vector if I don't like it".
  - Formation rush: a formation moves sideways faster as it loses ships, up to 1.5x with one ship left (FORM.rush 0.5; Keith picked "Gentler speed-up" over 1.9x after level 18 fell under 8 in 10). It reaches the ozone line no sooner:
    descent per second stays the same and the drop at each edge shrinks by the same factor (26 / rush). A march beat of our own (two low square notes) quickens with it.
  - Rock break: a Splitter breaks twice, big to medium to small: two medium rocks, then two small, faster rocks from each. Pieces fly out sideways.
    Total piece health is the same as the old three pieces, and the +2 flat (build 207) stays inside the medium rocks' share.
  - Bonus courier: a rare supply ship (about 2 levels in 5, from level 3) crosses the very top once. It isn't a mob: it never attacks or leaks, no weapon
    targets it and it doesn't hold up a wave. Only turret rounds you aim hit it (not ricochets or fragments). A hit pays a free card pick in that run,
    never gems or crystals, so the power curve and gem limits don't move. It waits while a boss is out. The run log counts hits (bs).
  - Battle vector look: dark hulls with bright outlines, kills that break into line debris, square-wave sound effects. It rides the one vector switch
    (VEC.on, Settings > Vector art, build 269), so the menus and the battle turn on and off together; off brings back the old battle look and sounds exactly.
  - Retro card names: done with the new card lines (the card lines task), not here.
  - Level 18 check (Dec 24 2026): with the speed-up at 1.5x, level 18 won 83% of 100 runs against 82% before. Level 18 sits on the 80% line, so its
    10-run Rules check passes about 3 times in 4 even on unchanged code. Keith: "Ship". The power-curve rework retunes level 18.

## Economy
- **Three crystals (Dec 23 2026).** "Let's merge aurum and verdant and go with only three crystals", then "rename all crystals to real crystals(or elements)
  you can find in the milky way". Build 259: Ruby (power), Diamond (speed), Olivine (range, size and capacity; the old Verdant and Aurum). Saved unspent Verdant
  moved into Olivine once. Internal ids stay pow, tmp, cap ('rch' reads as cap).

## Gem prices are 3x (Dec 25 2026, build 303)
"Or we could increase the cost of gem purchases to fit?" and "Just adjust the price per gem to fit, this way we can give out easy rewards still without
jacking the economy up". Gem earn is unchanged (levels, stars, achievements, chest, ad gems). Every gem price is GEMX = 3 times what it was, and every
real-money gem pack gives 3 times the gems for the same dollars (100/550/1200 became 300/1650/3600; the starter pack's 150 became 450), so a dollar still
buys the same items. Set from the Dec 25 gem audit (Gem audit workflow): the first 14 levels paid about 250 gems in about an hour of battle, a full 250-gem
skin. New prices: turret skins 360 / 750 / 1200 (Krampus 1500), round skins 180 / 360 / 600 (Coal 750), second slot 2400, crates 120 / 450 / 1350,
card unlocks 120 / 240 / 360 / 600, card odds 90 / 180, full energy 60, wheel spins 45 for 1 and 180 for 5. Keep new gem prices on the same scale.
Save rules: free gem rises are unchanged, so the 300-per-save and 1-per-second caps still hold for them. A paid pack over 300 gems (as the old 550 and
1200 packs already were) can't pass the 300-per-save rule from the device, so real purchases need a server grant or a higher cap when billing goes in.

## Economy model (Dec 24 2026, build 277)
Keith asked to "Evaluate weakness, especially in game loop and monetization", then answered the design review with
"1 drop the 15 a day, 2 agreed, 3 agree ld, 4 agree, 5agree, 6 tell me more, 7 tell me more". Test: tests/model277.test.mjs.
- **The pass pays no daily gems.** The season pass's 15 gems a day are gone, so a pass can't pay for the next one by itself. Premium is still
  no ads, free rewarded extras, double chest crystals (and double daily bonus crystals from build 360) and the premium track.
- **One ad reroll per card pick.** After the run's free reroll is used, each card pick allows one more reroll by ad (pass holders get it free,
  but still one). A new pick gets its own.
- **Bonus crystals after every win (Dec 24 2026, build 291; replaces Double).** "We are still getting the double reward ad option after every level.
  Wasn't that found to be overkill? Maybe instead of double its additional crystals?", "I like the constant ad opportunities... It's their choice to take
  it", then "Build it". The win screen's rewarded ad pays 15% of the win's crystals (each type rounded up), after
  every win with no daily cap. No gems. Pass holders get it without the ad. Levels stay tuned for a player who doesn't watch ads: in the economy model a
  player who takes it on every win has about 20% more power from level 13 on (15% more income), against about +69% income for build 277's Double on every
  first clear. The run log marks a bonus win (bc; older runs used db for Double).
  Build 292: "Don't show the exact crystal bonus, just say bonus crystals". The button reads Bonus crystals with no amount.
- **Crates: pick a crate, then a type (Dec 24 2026, build 294).** "When I have enough gems it should color in available packs and then you choose the
  crystal type". Crates the player can afford are lit; the rest are dimmed and show the price plus how many more gems are needed, and a tap says so. Tapping
  a lit crate opens a short sheet with the three crystal types; that tap buys it.
- **Crates pay the type you pick.** A Shop crate pays all of its crystals as the type the player picks (Ruby, Diamond or Olivine); counts and
  prices unchanged. Season pass reward crates still pay a mix.
- **Shop cards can leave the pool.** A card bought in the Shop can be taken out of runs and put back at any time, so unlocks never thin out the
  cards a player wants. Base cards and the pass's elite cards always stay in.

## Loop and offers (Dec 24 2026, build 279)
Keith picked "All but 5" from the design review's options (5 was dropping energy, so energy stays). Test: tests/loop279.test.mjs.
- **Daily featured level.** Each day one level the player has already cleared in the world is featured (fixed for the day). The first win on it that day pays a
  first clear's crystals and Season XP instead of a replay's. Level select tags it and offers a jump to it.
- **Breather levels.** Levels 11 and 21, right after the two Motherships, are breathers: the one exception to "about half the base left". They aim for about three
  quarters of the base left (21: 16 of 18 wins with 77% left; 11: nearly every run with 85 to 95% left).
- **Season skins on the pass.** Every season has its own pass-only round skin (premium tier 12) and turret skin (premium tier 24), next to the elite cards. Never sold.
  Season 2: Frost Shard and Aurora. Season 3: Ion Spark and Pulsar. Each new season needs its pair (vector art) added to SEASON_SK before it starts.
- **Gems refill energy.** A full energy bar costs 20 gems (60 from build 303), offered when there isn't enough energy to start. The rewarded-ad refill stays.
- **The second base defense slot (Dec 24 2026, build 286).** "Don't advertise the second slot at 10, and don't put it on the market. Allow clicks on the armory
  and show the two options there. The primary is beating lvl 15, or purchase. Minimize the tool tip" (replaces build 279's level 10 + Beachhead + 200 XP unlock).
  Until it opens a run takes the turret and one base defense (the mortar from level 2). It opens on beating level 15 in any world, with no announcement and no
  milestone on the win screen. It is not sold in the Shop: tapping the locked slot in the Arsenal opens a short sheet with the two ways in, beat level 15 (with
  progress) or buy it for 800 gems (2400 from build 303) or $6.99 (store billing; test account only until then).
  The economy model (tests/sim/lib.mjs) buys the second weapon after level 15, and the power curve was rewritten with it. With one weapon the average player
  model wins levels 10 to 15 as often as or more often than it did with two (the second weapon's price left less for upgrades), so no level was retuned.
  Superseded by build 309 (Dec 26 2026): one slot until the first elite clear; the early buy opens at level 20 (see Build 309 below).
- **The loadout screen before each level (Dec 24 2026, build 288).** "The visual says lvl 15 on the second slot, which would stop players from clicking it.
  What if we did the whole load out prior to lvl load." and "Build it". Battle, Next, Retry and Endless open a loadout screen once the player owns a base
  defense weapon (before that there is nothing to pick and levels start straight away; with too little energy the refill shows as before). It keeps the last
  loadout and has one big Start button, so a retry is one tap. The locked second slot, here and in the Arsenal, is an empty slot with a plus and no level label;
  tapping it shows beat level 15 with progress and, where the store is on, the gem and money prices. Test: tests/pre288.test.mjs.
  Build 289 ("This visuals for the slot purchase sucks. Same with the alignment and prominence of the add plus sign"): the empty slot is a bright "+ Add"
  chip the same size as a weapon chip, and the second slot opens a centred neon card (clear of the nav bar) with a slot picture and two choices side by side:
  Earn (beat level 15, progress bar, Play goes to the next level to beat) and Buy (800 gems, 2400 from build 303, or $6.99). Kept to a few words.

## Boost wheel (Dec 24 2026, build 293)
"Make the turret boost ad trap a wheel spin that you watch an ad or purchase spins for in game boost." and "It should be a tap, then fly over".
Test: tests/wheel293.test.mjs.
- The Battle screen's Boost wheel button opens the wheel over the screen. One spin per level: free for a rewarded ad (pass holders without the ad), or a
  bought spin (1 for 15 gems, 5 for 60; 45 and 180 from build 303). The result is one boost for the next run, saved the moment the wheel is spun.
- Slices and odds: Rapid fire, +20% turret fire rate, 30%. Heavy rounds, +20% turret damage, 25%. Thick hull, +25% base health, 20%. Head start, a card
  pick at the start, 15%. Crystal haul, +25% crystals if you win, 8%. Revive token, paid at once, 2%. No slice is stronger than the old +20% boost it replaces.
- Slices are drawn sized by their odds and the odds are listed under the wheel, so the odds are shown before any paid spin (randomized paid item).
  Paid spins never show on portals (loot box rules); the ad spin stays.
- Every run keeps the +20% turret fire rate it has had since build 184 (BASE_HASTE). The old boost never added anything (a coding slip left it on for every
  run), and the levels are tuned with it, so it stays built in. The run log records the wheel boost (wb).

## Portal builds: no money items without a store (Dec 24 2026, build 287)
"Build it" (a CrazyGames portal mode). `node build.mjs crazygames` (also y8, gamepix, kongregate) makes the portal bundle with PORTAL_STORE set. On a portal,
when the portal's store is not available, every money item is gone and nothing leads to a dead end: no Gems tab or gem bundles, no premium pass tiers or pass
buttons (the free track still fills), no pass-only skins unless owned, and the second slot opens only by beating level 15. Gem items (crates, gem skins, gem
refills) stay. The portal's own ad calls replace the simulated ads, so revive, bonus crystals, rerolls and boosts work the same. When the portal says its store is
on (Ads.storeAvailable), the one-season pass, gem bundles and the slot's money price appear with no change to the game; monthly and yearly passes stay off on
portals. CrazyGames purchases are invite-only through Xsolla and signed-in players only: portal/crazygames.js keeps the store off until its Xsolla project
and item IDs and a buy call are filled in after the invite. The site and APK are unchanged. Test: tests/portal287.test.mjs.

## Quick patrol (Dec 30 2026, build 384)
"The capability to quick patrol levels that have been beaten at 3 stars. Which means that players can get clear rewards for old levels", then on the plan
"No bonus opp after a patrol otherwise build it". Test: tests/patrol384.test.mjs.
- **Where:** a Patrol button beside Battle on any normal level the player has beaten with all three stars. Elite and endless have no patrol.
- **Cost:** a level's energy (5). No other daily cap; energy and the replay drop-off limit it.
- **Pay:** what a replay win of that level pays: its crystals with the same daily drop-off as real replays (one shared count: full 3 times a day, then
  half, then a quarter), 1 gem, a replay's Season XP and account XP. A short flyover plays, then the results with Patrol again and Done.
- **Never:** no Bonus crystals offer after a patrol (no ad and no free VIP bonus, Keith's word), no new stars, no award progress, no featured-level bonus,
  no wheel boost used, no run log entry, and no count toward the full-screen ad on every fifth win.

## Endless mode and leaderboard (Dec 24 2026, build 280)
"Also probably add in a world endless mode, and that's where the leaderboard can come from." Test: tests/endless280.test.mjs.
- **Endless per world.** A third mode beside Normal and Elite, open once the world's last level is cleared (the owner's test account can always enter on the testing
  site). Waves use level 24's mix, are the same for every player, and never stop. Past level 24's own wave count each wave adds 10% health on top of the usual growth,
  so an average player who just cleared level 25 lasts about 35 to 45 waves (sim). No revive, no bonus crystals, no full-screen ad. Costs a level's energy.
- **Endless pay stays small.** A replay's crystals for each level's worth of waves (at most three levels' worth), 1 gem per 5 waves (at most 10), and a replay's Season XP
  per 5 waves (at most 30). Endless is past level 25, so it doesn't move the power curve.
  Superseded by build 309 (Dec 26 2026): endless opens after beating level 20 and pays no crystals or gems; the weekly league pays (see Build 309 below).
- **Leaderboard.** Each world's endless best waves, top 10, with each pilot's equipped turret skin beside the name (first name and last initial from the account).
  A run posts only when it beats the player's own best. The Firestore rule change that allows the skin (field sk) was published on Dec 24 2026
  (Keith: "Publish the rule"); the console's live rules match firestore.rules. If a write with sk is ever refused, the game sends it again without the skin.
- **League fillers look like players (Dec 31 2026, build 407).** Keith: "The endless Ai players need to have names that seem like players, and don't show the Ai tag".
  The weekly league's AI pilots take player-style handles from LG_NAMES (gamer tags plus a few first-name-and-initial names, no repeats on one board, the same
  all week) and the board shows no AI tag and no note about AI pilots. They still sit under the tier's mark and never count toward percentiles or reward
  places, so they never cost a real player a reward. tests/league309.test.mjs checks it.

## Season pass is money only (Dec 24 2026, build 281)
"Let's make the pass money only. And offer a one time month, monthly, and annual". Test: tests/pass281.test.mjs.
- The pass is no longer sold for gems (the 600-gem price is gone).
- Three ways to buy: one season $4.99 (one time), monthly $3.99 (a subscription, 20% under buying each season), yearly $29.99 (a subscription, half of twelve
  single seasons; tagged Best value). A running subscription turns premium on for as long as it runs, across seasons. Store billing renews it once Play billing is in;
  until then only the owner's test account can buy, and nothing is charged.

## Seasonal skins: purchase, pass and achievement (Dec 24 2026, build 284)
"We can also do seasonal adds that are purchase / pass /achievement based (think endless mode)", then "Build the winter set". Test: tests/winter284.test.mjs.
- Each season has three skin sources: a shop pair sold for gems only that season, the pass pair (premium tiers 12 and 24), and an achievement pair earned by
  reaching an endless wave that season. A skin's `sw` is its season; `ea` is the endless wave that earns it (never sold).
- Shop and endless skins show and can be bought or earned only in their season. After it they leave the Shop, and anyone who owns them keeps and can equip them.
- Winter (season 2, through Jan 2 2027 Pacific): Krampus turret 500 gems and Coal rounds 250 gems in the Shop (1500 and 750 from build 303); Aurora and Frost Shard on the pass;
  Snowman turret and Snowball rounds for reaching wave 40 in endless (any world). The endless screen shows the goal until it is earned.
- Folklore and generic looks only, never a trademarked character. Vector art on the VEC switch, inside the same turret and round footprint as every skin.

## VIP and pop-up offers (Dec 29 2026, build 365)
Keith shared Galaxy Defense's ad-removal card: "This is their ad removal plan. I like it." / "Plan it for Neon". Then on price: "let's make it $34.99", "pull the
yearly out", and "Both" (build VIP and the offer cadence). Test: tests/vip365.test.mjs (portal side in tests/portal287.test.mjs).
- **VIP:** $4.99 for 30 days (buying again adds 30 days) or $34.99 for life. No yearly option of anything: the $29.99 yearly pass is gone too.
- **VIP is the ad removal:** no banners, no full-screen ads, and rewarded ads (revive, bonus crystals, wheel spin, free gems, rerolls) pay without playing.
  Ad-free moved off the Season pass; the pass keeps its premium track and double daily bonus crystals.
- **VIP perks:** +20 max energy (50 becomes 70 while it runs); 25 gems and 5 crystals of the player's pick once a day, on top of the 7-day daily bonus; a silver
  name on the Endless leaderboard (gold for lifetime). Lifetime adds the Gold Commander turret skin, cosmetic only and never sold.
- **Portals:** no VIP, no VIP skin and no pop-up offers on portal builds.
- **Pop-up offers:** one when the app opens each day; a small gem pack beside Revive on every 3rd loss; one on the menu every 6 levels played (wins and losses).
  The Season pass is offered first; once it is owned, gems. At least 10 minutes apart, 3 a day at most, never while an ad is due or playing (the banner hides
  while an offer is up), never mid-battle, and only where purchases work. Payments stay simulated: only the test account can buy, and nothing is charged.
- **Offers show what you get (Dec 29 2026, build 366).** "The sales offering flyovers need to show visuals of what you can get from it". The pass offer shows its
  premium-track skins as live turret previews and the track's crates, crystals, elite cards, boosts, revives, round skin and double daily crystals as reward art
  with totals. The gem offer shows the gem amount and what gems buy (crates, skins, energy, wheel spins). The VIP card shows its perks as art, with the Gold
  Commander drawn live. All of it uses the game's own reward art in both looks and fits one phone screen (phone check).
- **Leaderboard rule:** the `vip` field ('s' or 'g') is allowed by the Firestore leaderboard rule, published Dec 29 2026 (Keith: "Publish it").

## How to work with Keith
- **Options are words (Dec 15 2026).** "I wanted options. Not tests." and "Stop taking liberties I didn't approve". When he asks for options,
  describe them in words. Don't sim-test or build an idea he hasn't approved. Diagnosis sims of what's already shipped are fine.
- **Honest pushback (Dec 10 2026).** Don't just agree with him.
- **Saves (Dec 15 2026).** "I'm the only player it's not an issue yet. Stop asking this type of question." Leave saves as they are; don't ask about migration.

## Release flow
- **Both targets (Dec 10 2026).** "all changes for now should be apk and site". Pushing testing reaches both (the APK is a shell over the site).
- **Branches (Nov 5 2026).** testing builds the website; production only goes to the app stores, through a pull request.
- **Sign-in (Nov 4 2026).** No play without sign-in.

## Ads
- **Rewarded ads (Dec 10 2026).** Only for a revive after a loss or an optional one-time boost before a level; never required to beat a level.
  Build 277 limits: one ad reroll per card pick, bonus crystals after every win (build 291, see Economy model).
- **Simulated ads on testing (Dec 20 2026).** "Make sure it gets changed for the prod versions when we are ready."
- **Timing (Dec 21 2026).** Each banner stays up at least 60 s. Interstitial every fifth win, after the win screen only, never after a loss,
  never for pass holders. The in-run banner shows from level 1 (Dec 20).
- **Interstitial before the win screen (Dec 24 2026, build 276; replaces "after the win screen only" above).** "When the interstitial hits every five levels,
  it needs to trigger before the end of level summary where the reward ad is, right now it triggers after closing the eols which if they do the rewarded ad,
  is where the interstitial comes and it's weird." The fifth win's full-screen ad plays first and the win screen (with the rewarded bonus crystals) opens when it
  closes; leaving the win screen never shows one. Still every fifth win only, never after a loss, never for pass holders, simulated on testing.
  Test: tests/inter252.test.mjs.
- **VIP is the ad removal (Dec 29 2026, build 365; replaces "never for pass holders" above).** Season pass holders now see ads; VIP holders see none and
  get rewarded-ad rewards without playing. See VIP and pop-up offers.

## Screens
- **Level intro stays readable (Dec 18 and Dec 23 2026).** "make sure that the level info doesn't cover up the lvl number when introducing the level",
  then "Still covering up the level name". The intro sits on its own dark panel above shots and beams, and the canvas WAVE line is not drawn under it
  (build 255; checked on the Pixel 7 phone check at level 18).
- **Aiming tip matches the game (Dec 24 2026, build 278).** "turret shouldn't turn, the turret should slide ... please make it resemble the actual gameplay", and
  label "touch and drag or simply a touch to the spot" on phones, "mouse drag or mouse click" on the web. The trainer shows the turret sliding sideways to the
  press and firing straight up, never turning. Phones and the Android app: DRAG, then TAP ("Drag, or tap a spot."). Mouse: CLICK
  ("Click where to slide.", kept to a few words by the tips rule), since one click moves the turret and it stays put with nothing to hold; dragging still works. Test: tests/aim278.test.mjs.

- **Mouse players get mouse tips; the start click stays out of the battle (Dec 25 2026, build 297).** "on pc the click to start the level seems to run from the
  click. Also we need to determine if browser is being played on a pc, and if so give mouse control tutorial". The pointer the player actually presses with
  decides the tips (a mouse reads "Click", touch reads "Tap"); before any press the Android app and coarse pointers count as touch. For a quarter second after
  play starts or resumes the field ignores presses. Tests: tests/pc297.test.mjs and the phone check's desktop PC run.

- **A mouse steers by moving (Dec 25 2026, build 298; replaces the click-to-aim mouse tip above).** "When the game starts movement should be tied to mouse
  movement without a click". On a PC the turret follows the mouse as it moves over the field, no click needed; a click still works. The mouse aiming tip
  reads "Move the mouse to slide." and its trainer shows MOVE. Phones keep drag or tap. Checked by the phone check's desktop PC run.

- **Turret skins are clean with theme hints (Dec 25 2026, build 304; replaces the build 274 vector skins and the build 216 classic skin painters).** "Also take a
  look at turret skin designs. The lines are beyond basic and distract from the theme. If you can't give better art, then use minimalist hints at the themes".
  Each turret skin is one solid turret with a few strong hints of its theme (a silhouette, one signature shape, the theme colour), with no busy line work:
  e.g. Dracula's tall red-lined collar and medallion, Frankenstein's flat head and neck bolts, Krampus's horns, the Snowman's carrot nose and scarf.
  Classic art: shaded solid parts. Vector art: the same shapes as a dark body with one clean neon edge. Same footprint, barrels and hits; the old painters
  stay in code. Test: tests/skins304.test.mjs.

- **Glacier is the Cryo Core (Dec 29 2026).** Keith picked "2" (Cryo Core) from the new Glacier concepts: a steel cooling unit with a glowing cryo
  cylinder and frost vents breathing mist, in cartoon, classic and vector looks. Same size, barrels and hits.

- **The Shop is drawn in the game's own art (Dec 29 2026, build 367).** "Also let's improve the market visuals to match the art of the rest of the game".
  With the cartoon look on, the Shop tabs, crystals, crates, gems, chests, daily rows, boosts, revives, cards and skins are inked cartoon pictures (thick dark
  outline, flat bold colours, shine, soft glow), like the aliens and weapons; card tiles show the weapon each card belongs to. Classic and vector art stay
  when the cartoon look is off. Prices, contents, layout and buttons unchanged; every Shop tab fits one screen (phone check).

- **Turret skins from Keith's concept picks (Dec 25 2026, build 308).** "Ember C, Glacier none redo, Volt V, Phantom A, Bastion C, Reaper B, Nova B, Aurora A,
  kill pulsar, Dracula C, Frankenstein C, Mummy A, kill Krampus, Snowman B", then "Volt C". Ember is a Phoenix, Volt a Plasma Globe, Bastion a Tower Shield,
  Reaper a Skull, Nova a Supernova, Dracula has Bat Wings, Frankenstein is Patchwork, the Snowman wears a Top Hat; Phantom, Aurora, Mummy and Solar keep
  their build 304/307 art. Pulsar (Season 3 pass skin) and Krampus (winter shop skin) are removed; Season 3 tier 24 gives its usual reward and the Coal round
  stays in the winter shop. Glacier waits on new concepts. Concept sheets: neon-defense/shots/skin-concepts-*.jpg.

- **Skin hints must read at card size (Dec 25 2026, build 307).** Keith on the Aurora skin: "What is this supposed to be?" Aurora is now a rippling curtain
  of light (green into teal and violet) above the turret; Dracula wears a bat with fangs, Frankenstein a jagged hair fringe, the Mummy clear wrap bands and two
  eyes, and the Vector Snowman shows its eyes. Shop previews show one barrel so the theme reads at card size; battle draws the real barrel count.

- **Weapons in menus are artwork (Dec 25 2026, build 302).** "Also let's replace the icons for the weapons in the menu with actual artwork". The Arsenal weapon
  tabs, the Battle screen's base defense line, the loadout chips and the loadout screen before a level draw each weapon the way the battle draws it (the turret
  with its equipped skin), live, instead of the old line icons. Classic art matches battle exactly; Vector art on draws the same shapes as outlines with no fills.
  Every menu still fits one screen. Tests: tests/wart301.test.mjs and the phone check (wart-* shots, both looks).

- **Shop layout (Dec 24 2026, build 267).** "The crystals purchase is off the screen and needs scrolled to. Please evaluate standard shop designs and make sure
  that we utilize click psychology to make it useable". Every Shop tab fits on one row with nothing scrolling sideways, Crystals is the second tab (after the free
  Daily items), the tabs and crystal balances stay pinned at the top, and all three crystal crates show without scrolling on the Pixel 7 (phone check step 06e).
  Bundles carry value tags worked out from what they give per gem, free items are flagged, and a crate you can't afford says how many gems are missing.
- **Tips are a few words (Dec 24 2026, build 267).** "let's make our descriptions of all tool tips as minimal as possible. It could simply be turret damage boost,
  players don't need to know all the numbers". Coach tips, new weapon and enemy cards, mob tips and the level select ad buttons use a few words and no numbers
  (tests/shop267.test.mjs checks the coach tips and Meteor Belt mob notes).

- **Modern retro art (Dec 24 2026, build 268).** "keep our feel, and not look like a Galaxy D knockoff ... we also want to have an "Asteroid" "Space Invaders" vibe
  mixed in to target the retro feel and nostalgia", then "the crystal visual in the shop and season pass suck. Keep the retro feel but make it feel modern retro".
  Crystals and crates are glowing vector line art (bright outline, faint glass fill, white facet lines, dashed vector ground), in the three crystal colors.

- **One vector switch (Dec 24 2026, build 269).** "Do all, but be able to revert the vector if I don't like it", then "Update all menu items to have the
  same vector style artwork feel". Every menu screen uses the vector skin (dark glass, neon outlines, glow, corner brackets, outlined titles, glowing icons) and the
  vector crystal and reward art. It all hangs on one switch, VEC.on (body class 'vec'), with a Vector art On/Off button in Settings. The old art stays in the code
  and comes back when it is off. Any new vector art, the battle's included, goes behind the same switch.

- **Account controls live in Settings (Dec 24 2026, build 270).** "Move account controls to the settings button". The gear holds the signed-in email,
  Sign out, Delete account, the Privacy Policy and (test builds and test accounts only) Reset progress, under Sound, Display and Help. The Arsenal doesn't show them.

- **Every menu fits one screen (Dec 24 2026, build 271).** "Redesign arsenal so it fits on screen without a scroll", "Move skins to the shop", then "Do your best so
  that all menu screens fit without scroll". On the Pixel 7 no menu screen or tab scrolls (phone check "menu fits without scrolling", one step per screen). The Arsenal
  is one row of weapons, a one-line loadout, crystal pills and the upgrade tree filling the rest. Skins live in the Shop's Skins tab. Long lists (Bestiary, Record by
  mob, Shop cards, Skins) are tile grids; a tile opens its full card in a sheet. The Battle preview shrinks to fit. New menu content must keep this.

- **Skins are their own vector art (Dec 24 2026, build 274).** "Let's find a way to improve the visuals of the skins. Make each unique and entailed in the style
  we are working with, and the round skins can be more than just colors. Think fun shapes that still pass as rounds." Each turret skin has its own neon line-art
  turret with its own theme and motion (Ember forge, Glacier ice gem, Volt Tesla dome, Phantom ghost spire, Bastion fortress, Solar Crown sunburst, Reaper
  scythes, Nova star crown). Each round skin but Standard has its own shape (Crimson twin chevrons, Toxic wriggling drop, Violet spinning diamond, Plasma ring,
  Comet streaks, Starlight star, Prism triangles). Rounds stay inside the old bolt's size so mobs stay easy to see, and the shape is drawing only: hits,
  prices, names and owned skins don't change. Crit, heat and Steady Aim show in the round's color, not by swapping its shape. All of it is on the Vector art
  switch; with it off the old skin art draws.

- **Classic monster skins (Dec 24 2026, build 283).** "Classic for now, and make their ammo themed too." Dracula (bat wings, high collar, fangs; Vampire Bat
  rounds), Frankenstein (stitched hull between galvanic coils; Galvanic Arc rounds) and Mummy (bandaged hull between obelisks; Scarab rounds), drawn from the
  books and folklore, never from a film's designs. 250 gems a turret and 120 a round (750 and 360 from build 303), like the other Epic turrets and mid rounds. Same size and hits as every
  skin, on the Vector art switch. The Skins tab shows six to a row so it still fits one screen.

- **Settings is a centred panel that fits the screen (Dec 24 2026, build 275).** "The settings opens up too big and the phones bottom controls interfere with its
  function. Make sure it's centered and fits the screen". Settings opens centred in the visible screen, inside the safe areas, with room for the Android app's
  navigation buttons, and every control is reachable without scrolling (phone check: "Settings is centred and every button sits inside the safe area").
  Any new pop-up panel follows the same rule.

- **Pieces keep physics (Dec 25 2026, build 299).** "make sure that splitter asteroids spawn from the point of the mob, they seem to port in above at the top
  of the screen, or some of them do. Just make sure physics is being respected". Splitter pieces, elite Magma fragments and Carrier cargo appear exactly where
  their parent broke (never shifted into the taller field above the screen) and keep the parent's velocity, with the break's push added on top.
- **Slow Splitters (Dec 25 2026, build 299).** "Also slow splitters and their asteroids down a ton." Splitter 26 -> 14 px/s. Medium rocks fall 20-28 px/s
  (was 40-60) and spread 24 sideways (was 48); small rocks fall 30-46 (was 66-102) and spread 36 (was 78), before each level's speed scaling.
- **Burning mobs are easy to see (Dec 25 2026, build 305).** "Make the artwork for mobs that have ignite or burn, more pronounced so you can see it". Any mob
  that is burning (Hot Shells, Incendiary rounds, laser Ignite, Wildfire) wears tall flickering flames over its top, a hot ring and rising embers, in both looks
  (classic: filled flames; Vector art: flame outlines). Drawing only; burn damage is unchanged. The phone check shoots both looks.
- **Tractor beams (Dec 25 2026, build 300).** "It's OK that shield drones change the movement pattern of a mob they are protecting, but let's show it as having a
  tractor beam pulling it". Any mob a shield drone moves (riding behind it, or its escorted mob while the drone pushes it clear of another drone) shows a beam from
  the drone's emitter, with bands travelling toward the drone. Classic look: a glowing cone; Vector art: outline edges and line bands. Movement is unchanged.
- **New-enemy art fits its frame (Dec 25 2026, build 299).** "Make sure that new enemy announcement artwork fits inside the space provided. The splitter is too
  zoomed to fit". Each new-enemy card sizes the mob by what it really draws (teachExt measures it off screen), never by its hit radius alone. The phone check
  opens every new-enemy card on the Pixel 7 and on PC and fails if any art touches the frame.

- **Cartoon aliens, with a way back (Dec 28 2026, build 344).** On concept sheet 2: "I want to be able to revert, but let's give that a try"; "let's keep geo
  as is"; "The hauler of the rock isn't geo, that's a ship. The rock is geo". Mobs and bosses draw in the cutscene cartoon style: thick dark outlines, flat bold
  colours and a neon glow, with faces on bio only (mech: visors, lights, rivets; ethereal: see-through light shapes with rings and symbols). Geo mobs (meteor,
  fragment, splitter, ice shard) and the Rock Hauler's towed rock keep the classic art; the Rock Hauler ship is drawn as a mech ship. The classic art stays in
  the code behind one switch, Settings "Aliens: Cartoon / Classic" (saved on the device, Cartoon by default); a piece with no cartoon art draws classic.
  Drawing only: sizes, hitboxes, types and damage are unchanged. State the player needs still shows on top (Commander shield ring, Leviathan ice helm,
  Dreadnought plates, the Prism Warden's colour, crusted beetles). `tests/toon344.test.mjs` checks it.

- **Rock Hauler: three massive rocks, then the ship (Dec 28 2026, build 344).** "Let's make that boss actually bring in several massive asteroids that break
  into smaller pieces and that's the core of its phases. Say three then the final phase is killing the hauler"; "Those will have to start being dripped near
  the top for time to break them up completely"; "They are five times the size of our biggest asteroid and physics makes them move proportionally slower".
  The Hauler holds near the top (HAUL_TOP) and tows in one massive rock per phase, three in all. Each is five times the Splitter (r 140) and falls at a speed
  inversely proportional to its size (HAUL_VK / r); it breaks into 3 halves, each half into 2 quarters, each quarter into 2 fragments, and each smaller piece
  falls faster in the same proportion. The ship takes no damage while it tows or while any piece of its rock is still in the air; after the third rock it
  is exposed, flings rocks and rams, and killing it ends the fight. Elite: once exposed, at 40% health it hooks one more massive rock and shields itself
  again until that rock is gone. First guesses: rock health 9% of the ship's, a 3 s tow, 2.5 s to hook the next. Build 345: the Hauler ship counts as
  mech for weapon matchups ("The hauler of the rock isn't geo, that's a ship. The rock is geo"); its rocks and their pieces stay geo. Retuned: level 20 band
  0.36 -> 0.18, elite 20 trim 0.74 -> 0.57. `tests/bosses309.test.mjs` and `tests/boss321.test.mjs` check it.

- **No sliding along the bottom (Dec 28 2026, build 346).** "the side to side slide at the bottom of the screen has been stated as something we don't want as
  a baseline mechanic. Can we please save that so I don't have to babysit?" No mob or boss gets a move whose pattern is sliding side to side along the bottom
  of the screen (the ozone line, the city or the turret's row). The Formation Commander's dive sweep (down to the line, across the whole screen, back up) is
  gone; its phase 3 is a Final assault that keeps to its march route with more zigzag shots and escorts. A strike that dives at one spot and comes back (the
  Leviathan's lunge, the Hauler's ram) is not a slide. `tests/boss321.test.mjs` checks the Commander. Retuned: level 10 band 0.266 -> 0.29,
  elite 10 trim 1.5 -> 1.63.
- **Bosses glide like ships (Dec 28 2026, build 346).** "the faction commander seems to be jumpy vice gliding like a real spaceship. Hurts they eyes". The
  Commander's stances move a target point along its route and the hull follows it with capped acceleration and speed (CMD_GLIDE), so it never jumps or
  turns on the spot. `tests/boss321.test.mjs` fails a Commander that moves more than 9 px in a frame or changes speed sharply.

- **The Commander uses the upper field, with no circle (Dec 28 2026, build 347).** "It still never leaves the bottom half of play area above the ozone. Also get
  rid of the dotted circle around it". Its routes are fractions of the play area it can see, from the top of the screen to the ozone line (CMD_SPAN): march rows
  from 14% to 58% of the way down, the bombing box from 14% to 55%, so it flies high on tall phones too. No dotted shield circle is drawn around it in either
  art style (the escort shield still works). Level 10 stays at 0.29 (10 of 20); elite 10 trim 1.63 -> 1.94 (4 of 8). `tests/boss321.test.mjs` checks it
  reaches the upper field.

- **No landing marker for mortar shells (Dec 28 2026, build 348).** On the yellow dashed ring and crosshair around the Commander: "Remove that ring too". It was
  the mortar shell's landing marker. A shell now shows only itself in flight and then its blast: no dashed ring, crosshair or target flash where it will land.
  The aim reticle you see while dragging a weapon icon is unchanged. `tests/toon344.test.mjs` checks it.

- **Bosses launch what they bring in (Dec 28 2026, build 349).** "The mobs the boss drops need to actually come from the boss, like they were being launched.
  Give them some sort of exit pattern and almost like a tractor beam or runway light coming from the boss that protects them until they are in formation and
  in play. Also the projectiles need to actually come from the boss. They sort of just appeared. There should be a shot animation as they launch too."
  Every mob a boss brings in while it acts (escort rows, creatures, gravel) starts inside its hull and leaves one by one (0.12 s apart) on a curving exit
  path that swings out to its side, to its formation slot or the spot it was dropped at, in 0.45-1.1 s by distance (1.1 s for a formation slot). A beam
  of light with runway lights runs from the boss to it, and it takes no damage until it is in place. Every boss shot leaves the hull with a muzzle flash and
  reaches its launch point in 0.14 s. The Hauler's massive rocks and boss parts are not launched this way. All timings are first guesses (LCH). Sims after
  the change: every boss level stays in its band (level 10 9 of 20, 20 15 of 30, 30-80 between 30% and 57%), so nothing was retuned.
  `tests/launch349.test.mjs` checks it.

- **Boss shots leave the boss on every screen (Dec 28 2026, build 350).** "Still getting mothership projectiles that are coming from the sky not the shi[p]"
  (level 10 screenshot on a tall phone). On a tall phone the field grows upward; anything spawned above y=0 used to be lifted to the top of the sky, so a boss
  in the upper field threw its shots and drops from the top edge. What a boss brings in is never lifted: every boss's shots leave its hull with the muzzle
  flash and its drops start inside it, on any screen height. The classic Mothership's darts, drops and orb volleys launch from its hull the same way.
  `tests/bossfire350.test.mjs` runs every boss level on a 3:4 screen and a tall phone and fails if a shot or drop starts away from its boss.
- **Boss health bar on the right (Dec 28 2026, build 350).** "Let's make boss health bar a vertical on the right hand side and not avoid the middle for boss
  mechanics." The boss bar is a tall bar down the right edge, from below the base meter to just above the ozone, draining from the top, with the three phase
  marks across it, the boss's name along its left side and the cyan outline while its shield holds. Nothing is drawn across the middle of the field for a boss.

- **Cartoon turret, weapons and skins (Dec 28 2026, build 351).** "Let's go ahead and give the weapons turret and skins the artwork makeover that the mobs
  have. Let's just go full in with the design style." With the Aliens: Cartoon switch on (the same switch as the mobs, so Classic reverts all of it), the
  stock turret, every turret skin, the base weapons in battle and in the menus, the rounds and the mortar shell are drawn in the mobs' style: a thick dark ink
  outline (only outside each shape, so thin parts keep their colour), shaded metal flattened into two hard cel bands, and the neon kept on top with an ink
  line under it. The weapons' dark metal bodies become a light steel tinted with the weapon's colour. Round skins keep their own themed shapes, inked. The
  classic painters are unchanged, and the cartoon look wins over vector art, as it does for the mobs. Geo mobs and the Hauler's rocks keep their art:
  "Actually the geo mobs fit the vibe. Leave em." `tests/toon351.test.mjs` checks it.
- **Toxic round (Dec 28 2026, build 351).** "The toxic round skin looks like sperm. Fix it." The Toxic round is a capsule of bubbling acid with bubbles
  rising inside and two drops falling off behind, with no wriggling tail, the same size as a bolt and the same hits. `tests/toon351.test.mjs` checks it.

- **No Slow Bubble, no Ammo Rack (Dec 28 2026, build 352).** "Get rid of slow bubble", then "Same for mortar ammo rack." The Slow Bubble card and the
  mortar's Ammo Rack card (+1 shell a level) are never offered, and the Slow Bubble talent of the (switched-off) commanders is off too. The mortar keeps its
  base 2 shells; its Arsenal charges line was already hidden. Their code stays in place. `tests/cards203.test.mjs` checks it.

- **Cartoon Cryo and Railgun (Dec 28 2026, build 352).** "The loadout bar looks like crap for rail and cryo." In the cartoon look the railgun is a heavy
  steel breech with two thick blue rails, a slug charging between them, four coil rings that light as it charges and sparks between the rails (it shows
  charged in the menus). The cryo station stays the VTOL jet on its pad (build 224, "it should be the jet on the ground with vtol"), now a chunky ice-blue
  cartoon jet with spinning lift fans, a glass canopy and a frost tank with a snowflake, and ice crystals on the deck. The flying cryo jet matches it.
- **New weapon alerts (Dec 28 2026, build 352).** "We need teach bubbles or notification icons when new weapons become available." Once the account level
  opens a weapon (laser 8, cryo 15, railgun 24) and it isn't owned yet, a dot shows on the Arsenal button and on its tab. Opening the tab clears it and
  shows a one-time bubble on what the weapon is for, in its lane: laser energy single target, cryo elemental area that also damages, railgun physical
  single target and armor breaker. No weakness hints and no boss tips. `tests/wnew352.test.mjs` checks it.
- Level 10's band moved 0.29 -> 0.31 after the Slow Bubble and Ammo Rack cards were pulled (the average player won 15 of 20 without them; 10 of 20 at 0.31).
- **Weapons carry the load: turret tune and the mortar wall (Dec 28 2026, build 353).** Keith's real runs at levels 10-15 had the mortar at upgrade level
  0 and the turret doing 90-97% of the damage. "Yeah remove that" (the hidden +20% turret fire rate, BASE_HASTE, now 1). "We need the defense weapons to
  carry more of the load so they matter more to the build and in run cards." "Raise the turret upgrade costs and nerf it too so that mortar has to do more
  damage." So every two Hard Hitter steps add 12% turret damage (TURRET_DMG_STEP, was 18%; about 29% less turret damage at step 13), the mortar's shells start 40% stronger (MORT_BASE 20, was 14), and
  every turret upgrade costs 1.5x the crystals (TURRET_PRICE). The turret stays the generalist; it just stops being the only place crystals pay off.
  Levels 15-20 are the mortar wall after rail opens: they are tuned for a mixed build (the average player buying the cheapest line, no turret bias) to
  win about half on first tries, and a turret-only build (weapon lines at 0) must lose there. Every other level keeps the turret-first aims, refit for
  the tune. The Rules check plays level 15 with the mixed build and checks that turret-only wins at most 2 in 10 at levels 15 and 18.

- **Both base defense slots open together (Dec 29 2026, build 358).** Keith: "We need a second weapon slot opened when the first one opens." Both slots are
  open from the start (slotMax is always 2), so the guided mortar buy after level 1 goes in the first slot and the second weapon (laser at account level 8,
  cryo 15, railgun 24) can sit beside it instead of replacing it. Replaces build 309/313's "one base defense until elite" (earned by an elite clear or
  level 40, bought from 25): the locked "+ Add" slot, its sheet and the gem/money buy are gone; the code and P.slot2 stay for old saves and receipts.
  Measured effect (turret-first average player model, 10 runs each, one slot -> two): levels 1-8 unchanged (only the mortar is owned until the laser opens);
  a player who buys the laser and keeps the mortar: level 10 boss 4 -> 10 wins, 12: 6 -> 10, 13: 6 -> 8, 14: 7 -> 10, 15: 3 -> 9, 17: 0 -> 8, 18: 0 -> 7;
  the cryo buyer at 19: 3-4 -> 10. A player who keeps only the mortar is unchanged. Levels were not retuned (the sim model in tests/sim/lib.mjs still
  equips one weapon until 41, so the Rules check bands are as before); a retune for two slots waits on Keith.

- **7-day daily bonus, beside the ad daily chest (Dec 29 2026, builds 360-361).** Keith: "Also let's add a daily login bonus", then "Build it" on the 7-day
  plan; then (build 361) "Keep the watch to claim chest in addition to the logon reward chest. And day seven should just be gems. No card" and "Make the Gem
  reward 30 for day 7". The first menu visit of each day opens a claim screen with the week's calendar (not over the intro, a tip or the sign-in gate, and
  only after a first clear); Shop > Daily shows the same bonus as one compact row and the Daily chest is one too (build 363, so the tab still fits one screen). Rewards: day 1 10 gems, day 2 15 gems, day 3 10 crystals, day 4 20 gems, day 5 15 crystals,
  day 6 25 gems + 15 crystals, day 7 30 gems. No day pays a card. Missing a day starts the week over at day 1; after day 7 the next day is day 1 again.
  Free, no ad. Crystals are a random mix, the pass doubles them, and each claim pays 10 Season XP (SP.chest).
  The Daily chest stays as it was, a separate daily claim in Shop > Daily: 8 gems + 3 crystal drops behind a rewarded ad (pass: no ad, double crystals).
  Saved as lgn {d, n}; the cloud merge keeps the newer claim day. No Firestore rule change: every claim fits the gem and crystal rate caps, and one that
  lands right after a big win is held and retried like any other reward. VIP's own daily is a separate plan. Test: tests/login360.test.mjs.

- **The laser opens with the mortar (Dec 29 2026, build 362).** Build 358 opened the second slot, but the laser waited for account level 8, so a new
  player had nothing to put in it ("Update didn't fix the second weapon slot"). Keith picked "Laser with mortar": the laser opens at account level 1
  (WACCT laser 1; still 50 crystals; cryo 15 and railgun 24 unchanged). Its new-weapon dot waits until the mortar is owned, so the level 1 guide stays on the
  mortar. The sim model (tests/sim/lib.mjs) now equips both owned weapons on every level (was only from 41) and the power curve was rewritten. Measured on
  the Rules check's levels, all in band: 4 18/20, 7 18/20, 11 20/20, 15 13/20, 21 29/30, 25 13/30, 35 18/30, 40 12/40, 45 19/40, 55 15/40, 65 16/40.
  Known red: the level 15 turret-only check (weapons owned at upgrade 0) now wins 7/20 (needs at most 2 in 10), because a turret-first player can hold the
  mortar and the laser unupgraded; level 18 stays at 3/20. A plain turret with no base defense at all also wins level 15 8 of 10 (this was true before; the
  check never tried it). Levels were not retuned ("Not yet", Dec 29 2026); the fix waits on Keith.
- **Laser overheat (Dec 29 2026, build 369).** Keith: "let's nerf the laser a bit. It never shuts off. Give it a finite amount of time it can run before
  overheating. And a cooling period." The laser has a heat meter: it fills after 10 s of firing (LAS_OH_RUN) and then the laser overheats, drops both beams
  (Split Beam too) and can't fire, by the AI or by hand, until it has cooled for 2.5 s (LAS_OH_COOL; ring mites slow it like any recharge). Idle time with
  nothing to shoot cools it at the same rate; the short lock between targets doesn't. The beam's damage heat (Heat Build, Hotter Beam) starts over after an
  overheat, Residual Heat keeps its share as on any switch, and Ignite keeps its linger ticks. Death Ray, Core Shot, Refraction and Conflagration only work
  while a beam is on, so they pause too. Shown as a gauge beside the emitter (pink, orange, red; blinks red with steam while cooling, both art looks) and on
  the laser button (red, "HOT" and the seconds left). Numbers are first guesses for "a bit". Measured (laser-path average player, 40 runs each, before ->
  after): levels 8, 10, 12 and 25 40/40 -> 40/40; 15 34 -> 25; 18 24 -> 16; laser damage per run 7-14% lower. Rules check before -> after: every band the
  same except level 15 (19/20 -> 18/20, red before and after: band 30-80%); turret-only 15 4-6/20 -> 5/20 and 18 5/20 -> 6/20 (red before and after, noise).
- **Both burning-ammo cards stay (Dec 29 2026, build 371).** Build 369 hid Ignite Rounds (turret) because Keith asked for "only one" hot round card;
  then he said "No that was my mistake put the turret burn back in". Ignite Rounds (turret) and Hot Shells (mortar) are both offered with the laser.
- **Shield domes grow with level (Dec 29 2026, build 375).** Keith: "Let's give shield mobs shield a it more health (progressed with level etc) they are a
  bit weak rn." Found while doing it: the build 179 ease-in compared the level with the arrival level in LV/LVN's 20-steps-a-level units (shield 8 -> 141),
  so since build 313 every dome on every level held a quarter of its full strength (BUB_HP 4 x the drone's health x 0.25). Now (bubUp): 0.30 of full on the
  level drones arrive (8; +20% on before), +0.01 a level after (level 20 0.42, +68%; level 40 0.62, +148%), full strength from level 78. The level planner
  still prices domes at BUB_HP, so waves are unchanged apart from the domes. Sims (average player, 20 runs, before -> after, both changes in): within sim
  noise; level 17 laser+mortar 1 -> 0, mortar 6 -> 11; level 22 mortar 11 -> 10.
- **Mortar shells groups (Dec 29 2026, build 375).** Keith: "make sure that mortar only hits single targets at or below ozone unless no groups are avail".
  A group is 3 or more mobs inside one shell's blast (MORT_GRP = LONE_N + 1, the same line where a shell stops being cut down as a lone-target hit). While
  any group is in reach the AI mortar shells a group, or a lone mob only if it is at or below the ozone line (touching it or past it). With no group
  anywhere it may shell a lone mob as before. Hand-aimed shells are the player's call. Sims (mortar-only change, 20 runs): the mortar player wins more,
  level 8 10 -> 14, level 9 16 -> 19, level 15 13 -> 16.
  Rules check with both changes (build 372 -> 375): level 15 band 18-19/20 -> 16/20 (80%, the top of its band, so it passes), level 18 turret-only 5-6/20 -> 1/20
  (now passes), level 15 turret-only still red (6/20); every other band still passes.

- **Award rewards are claimed, never paid on unlock (Dec 29 2026, build 377).** Keith: "Make sure that players have to go to the awards and
  achievements screen to click and get their rewards". Unlocking an award pays nothing (its toast says to claim it in Codex › Awards). Its gems and
  crystals wait on its tile until the player taps Claim; "Claim all" shows when two or more wait. A pink dot sits on the Codex menu button, the Awards
  tab, the world, the category and the group that hold a reward to claim. Claims are saved as st.acc (the cloud merge keeps the union, the save vault
  keeps each claim). Awards unlocked before build 377 were already paid on unlock, so they count as claimed and never pay twice. Command Points from
  awards still come with the unlock. Reward sizes are unchanged; one claim stays far under the 300-gem save cap, and a big Claim all that goes over the
  gem rate cap is held back and retried like any big reward.
- **More mobs on levels 4-14 (Dec 29 2026, build 378).** Keith: "power check the early levels I think we can afford to up the threat and add more mobs",
  "After level three", "Build it" to the proposal, then "As approved" when told it turns level 4's easy check red. Why: his runs on 7-12 (builds 365-372) all
  ended at 100% base, and the laser+mortar average player ended 4-12 at 91-100%. LVUP [count, health per mob]: 4 and 5 +30% mobs; crowd levels 7, 9, 11 +50%
  mobs; heavy levels 8, 12, 14 +25% mobs and +15% health; level 10 +30% mobs and about 30% more Formation Commander escorts per deploy (boss unchanged).
  Levels 1-3, 6, 13, 15 and 16+ unchanged, elite and endless unchanged. Each mob's crystal value is divided by the count factor so a level pays about what it
  did. Sims (10 runs, before -> after, wins and base left), mortar+laser: 4 100% -> 94%, 5 100 -> 88, 7 100 -> 9/10 73, 8 100 -> 99, 9 100 -> 80,
  10 91 -> 8/10 68, 11 99 -> 9/10 74, 12 98 -> 59, 14 67 -> 8/10 18. Mortar only: 4 10/10 -> 6/10, 5 10 -> 7, 7 10 -> 2, 8 8 -> 2, 9 9 -> 0, 10 6 -> 3,
  11 10 -> 9, 12 10 -> 8, 14 10 -> 10. Known red that Keith accepted: level 4's easy band in the Rules check (16/20, needs 18; the mortar-only player
  wins 6/10). Don't loosen the check; retune level 4 only if Keith asks.
- **Cards show no required weapon (Dec 30 2026, build 380).** Build 379 put a "Needs Mortar + Laser" line on every weapon card. Keith: "This is the
  opposite of what I asked for. I don't want the required weapon shown". No in-run card names the weapons it needs: no needs line, and the "Needs the X."
  opening some card texts carry is cut when the card is drawn. The pool already offers a weapon's cards only when that weapon is in the run's loadout
  (eligible checks hasTool), and an ammo or combo card only when its partner is in too; Keith, Dec 30 2026: "they those cards should only be part of the card pack if the reqs are met". Test: tests/cards380.test.mjs checks both.
- **Bonus ship teaching card (Dec 29 2026, build 379).** Keith: "The first time the bonus ship shows up it needs a teacher card to explain what it is".
  The first bonus courier a player sees pauses the battle with a card like the new-enemy card: BONUS SHIP, Supply courier, the ship drawn as in battle, and
  "Hit it with your turret for a free card. It never attacks, and it flies off if you miss." Once per device (P.seen.bonusShip).
- **Laser time to target (Dec 29 2026, build 379).** Keith: "Let's also add a time to target lag for the laser". On every new target the emitter swings at
  3 radians a second (LAS_TURN) and holds 0.15 s (LAS_SETTLE) before the beam fires; a lock ring closes on the target meanwhile. After a kill the lock takes
  at least the old pause after a kill (lasRet, about 0.5 s), and the swing now happens inside it; a switch to a mob closing on the ozone takes only the swing
  and settle (it was instant). Nothing burns, heats or fills the overheat meter while it swings, and it doesn't switch again until it has locked.
  Sims (laser path, 20 runs, build 378 -> 379): level 10 wins 15 -> 14, laser damage per run -11%; level 15 13 -> 8, -19%; level 18 13 -> 4, -26%.
  Levels 15-18 are very sensitive to any delay on those switches (even 0.1 s cut level 18 to 3-5 wins); first guesses for Keith to judge in play.
  Dec 30 2026, build 391: Keith: "Laser is still retargetting too quick"; asked how long the wait should be: "0.5 s". LAS_SETTLE is 0.5 s, on every new
  target (he said to keep the wait on every target, not only after kills). Nothing else was retuned. Test: tests/overheat369.test.mjs.
  Sims (laser path, 20 runs, 0.15 s -> 0.5 s): level 10 wins 14 -> 11, laser damage per run -23%; level 15 8 -> 3, -27%; level 18 4 -> 3, -23%.
  Dec 30 2026, build 394: Keith: "Laser is still retargetting inside .5sec". Every main-beam retarget already waited at least 0.5 s of game time
  (a level 20 sim: 164 retargets, none under 0.5 s). The Split Beam card's second beam jumped to each new target instantly; it now waits LAS_SETTLE too.
  The wait counts game time, so at the 2x and 3x speed button it lasts 0.25 s and about 0.17 s on screen.
  Dec 30 2026, build 398: asked whether the wait should count real time, the emitter should hold still first, or both, Keith picked "Emitter holds
  still". On every new target the emitter now holds still for LAS_SETTLE (0.5 s, game time) with no lock ring, then swings and fires as soon as it lines
  up. If that mob dies or leaves before the beam fires, the next pick keeps the hold already served, so the emitter never stands still longer than the
  wait. Keith plays at 1x. Sims (laser path, build 395 -> 396): level 10 wins 23 -> 14 of 40, laser damage per run -24%; level 15 3 -> 5 of 20; level 18
  3 -> 0 of 20. Not retuned (Keith's call).

- **No award is a percentage (Dec 30 2026, build 381).** Keith: "Change the win rate achievements percents aren't a good metric for any achievement.
  Let's make them win totals". The four Underdog win-rate awards are now win totals: win 1,000 (Bronze), 8,000 (Silver), 30,000 (Gold) and 75,000
  (Platinum) fights where your weapon is resisted by the mob, in that world. Losses don't count. Group renamed Wins. New ids (nw0-nw3), so an old rate
  unlock does not carry over. Every award goal is a count; tests/achievements.test.mjs fails if any award description has a percent.

- **Awards name no world; surveys need a kill (Dec 30 2026, build 382).** Keith: "remove any world related references, as we've removed alternate
  worlds" and, on the survey, "We'll still do the survey, but just make it an achievement" with "the survey requirement to kill each of them to have
  acquired them for the achievement". No award name, description, toast or star tile names a world, and the Awards screen has no world row while one
  campaign ships. Meteor Belt Survey is now Full Survey and Meteor Belt Perfected is Perfectionist. The Full Survey and the four class surveys count a mob
  type once the player has killed one (meeting it is not enough). Award ids are unchanged, so unlocks stay. tests/claim377.test.mjs checks no world name shows.

- **No Meteor Belt anywhere (Dec 30 2026, build 383).** Keith: "All meteor belt refs gone". No menu has the world label and planet chip at the top
  (Codex, Battle, Shop), the Endless screen and its end card name no world, level 80's banner says "Final boss level 80", and the rock's brief says
  meteors fall toward the city. The internal world id stays 'belt' so saves and award ids keep working; its display name is now Camp Armstrong, so any
  label that still reads it shows the city, never a world.
- **Weapon match kill goals (Dec 30 2026, build 383).** Keith: "reevaluate the weapons kill totals in a match", then "Build the kill targets". Kills
  with one weapon in a single match, Bronze / Silver / Gold: turret 500 / 1,000 / 1,500; mortar and cryo 300 / 800 / 1,500; laser 200 / 500 / 900;
  railgun 200 / 450 / 800. Set from sims of the average player on build 381 (biggest levels spawn 2,500 to 3,800 mobs; best one-weapon match seen:
  turret 1,267, mortar 1,694, cryo 1,598, laser 936, railgun 712). Single-target weapons get lower goals than crowd weapons. Lifetime one-type kill
  goals unchanged.

- **No award pop-ups during a match (Dec 30 2026, build 390).** Keith: "Achievements should not be shown during a match show them in post match
  screen". An award unlocked while a match runs shows nothing; the win, loss and endless results list it (up to four, highest tier first, then "and N
  more") with "Claim the rewards in Codex › Awards". Pop-ups only show on the menus, for example after a quit match. Rewards are still claimed on the
  Awards screen (build 377). Checks: tests/achres389.test.mjs (Rules check) and the phone check's 17-results-award picture.

## Checks that enforce this
- `node tests/rules-static.mjs`: no level twists (build 424), no packages needed. bump.sh runs it and refuses to make a build that breaks it.
- `node tests/splitter202.test.mjs`, `node tests/retro271.test.mjs` and `node tests/pieces_at_parent.test.mjs` (need jsdom): the rock break, formation rush, bonus courier and the battle look on the Vector art switch.
  The Rules check workflow runs both too.
- `node tests/rules.test.mjs` (needs jsdom, out of the Rules check since Dec 31): the old twist limits on every level of the real game, and the average player must win
  at least 8 of 10 runs on every level it has real gear for. The Rules check workflow runs it on every push to testing.
  Build 309: it also plays checked levels on the turret-first average player's model gear and fails a level outside its band (easy, normal, breather,
  soft wall, hard wall; see Build 309 above).
- Build 309 tests (need jsdom): `tests/econ309.test.mjs` (steps, income, elite pay, replay drop-off, endless at 20, account level, talents in world 2, card
  locks, crates), `tests/league309.test.mjs` (weekly league), `tests/bosses309.test.mjs` (bosses, tactics, elite abilities, armor debris) and
  `tests/world2_309.test.mjs` (world 2 rules and mechanics; replaced in build 313).
- Build 380 (needs jsdom): `tests/cards380.test.mjs` (no card shows a required weapon; weapon cards only with their weapon). The Rules check runs it; the phone check pictures a fixed offer.
- Build 378 (needs jsdom): `tests/early378.test.mjs` (the levels 4-14 mob raise). The Rules check runs it.
- Build 375 (needs jsdom): `tests/mortar375.test.mjs` (dome strength by level, the mortar shells groups). The Rules check runs it.
- Build 377 (needs jsdom): `tests/claim377.test.mjs` (nothing paid on unlock, dots, Claim and Claim all, claims saved) and `tests/achievements.test.mjs`. The Rules check runs both.
- Build 369 (needs jsdom): `tests/overheat369.test.mjs` (laser overheat and cooling, the meter, both burning-ammo cards offered). The Rules check runs it.
- Build 313 (needs jsdom): `tests/brood313.test.mjs` (80 levels and chapters, the stretched scale and chapter pay, Brood creatures and infested Reavers, their
  mechanics by level, the Infested Dreadnought, the gates at 25, 31, 40 and 61, weapons by account level, elite by chapter). The Rules check plays levels
  4, 7, 11, 15, 21, 25, 35, 40, 45, 55 and 65 against the 80-level aims. Balance tools: `tests/sim/power-curve.mjs`, `tests/sim/threat-price.mjs`,
  `tests/sim/brood-price.mjs`, `tests/sim/level-budget.mjs` (normal and `--elite`).

- Dec 29 2026 (Keith: "Check all screens for art mismatch and fix"): with the cartoon look on, every small menu icon is cartoon too (ink outline, flat fill, shine): gems, crystals, energy, hearts, stars, crates, cards, shields, locks and planets have their own; other line icons get the ink outline. Weapon icons on level-up cards, Codex awards and the Record show the weapon's own picture. Drawing only; classic and vector icons unchanged when the cartoon look is off.
- Dec 29 2026 (Keith: "Remove the world indicator from the arsenal screen", "Remove the record tab", "And remove the load out bar from the arsenal we have aloadout screen"): the Arsenal shows no world label and no loadout bar (equipping is on the loadout screen before each level; a weapon's Unlock button stays). The Codex has Bestiary and Awards only; Record stats stay in the save.
- Dec 30 2026, build 389 (Keith: "Still have level text that explains the mobs instead of the plot. Review all levels and fix."): every level's line under
  Battle tells the Camp Armstrong story (STORY.belt, one line for each of the 80 levels, elite included). No level line explains mobs, twists or bosses;
  players learn those by playing. A new level gets a story line, never a mob brief. tests/story318.test.mjs checks all 80, normal and elite.
- Dec 30 2026, build 393 (Keith: "Lv 20 boss needs to drop rocks from top of screen if players are to have a chance to break them up. Also, breaking them up
  should count towards the boss encounter health"): the Rock Hauler tows, hooks and drops every massive rock from the top of the screen the player sees
  (HAUL_TOP is measured from the screen top, -TOPX), on any phone height, and the tow time only runs once it is up there. On a tall phone it used to drop
  them from below the extra sky, about halfway to the ozone. It glides up and down with capped speed and acceleration (HAUL_GLIDE), never jumping, and never
  slides along the bottom. Its boss bar is the whole encounter: the ship plus every massive rock and all the pieces each breaks into, so every hit on a rock
  or piece drains the bar; a mark shows where each rock ends (elite: also the 40% hook and the fourth rock). A piece that reaches the city leaves the bar.
  While an elite Hauler hauls its fourth rock it only flings gravel (no rams or flung rocks), as in its other rock phases. Ship and rock health are
  unchanged. tests/haul393.test.mjs and the phone check's 18-hauler-rock-top step check it.
- Dec 30 2026, build 397 (Keith: "Look at the recent boss run. It was tedious. Make it two massive rocks and push the pace a bit"; on the plan: "Add more
  debris during rock fight to make it harder but keep the shortened time. Also the last phase make him hover higher but push the debris volume so that it's
  a fight to balance burning down the boss with protecting against debris"). His build 393 level 20 run took 22.8 minutes; a sim replay of his setup put
  the boss at 16-18 of them. The Rock Hauler now brings two massive rocks, then the ship (elite: one spare rock at 40%). The next rock is hooked once the
  current rock's big pieces are broken (HAUL_NEXT_GR), so its last fragments overlap the new rock; the ship is exposed only when every piece is gone.
  Tow and hook 1.5 s each. Health: ship BOSS_HPX.haul 6.5 -> 1.9, rock HAUL_MASS_HP 0.09 -> 0.14 of the ship's (each rock about 45% of its old health).
  Debris (HAUL_DEB): rock phases throw 3 gravel every 3 s (was 2 every 6 s); exposed, the ship hovers HAUL_SHIP_Y (150) below the screen top on any
  phone and throws 2 slower gravel every 3 s plus a rock every 4.5 s, and still rams. Sims: his setup (aim 1.2) boss fight 5.0-9.1 min, median 6.7, 7/7
  wins; the average player's level 20 17/30 (was 12/30). Elite 20 was not retuned. tests/haul393.test.mjs checks it.
- Dec 30 2026, build 399 (Keith: "check the egg sac hatch timing or the health. Last partial run none lived to hatch"; "Build it and sweep"): a mob that
  comes in from the top and stops in the upper field stops at a height measured from the top of the screen the player sees (-TOPX), never from y=0, so a
  tall phone's extra sky doesn't make it fall hundreds of pixels under fire first. Egg sac: stops EGG_STOP (170) below the screen top, first pair hatches
  EGG_FIRST (0.3 s) after it stops (was 1.5 s), hatchlings start at the sac; health unchanged. Same fix for the Carrier drop ship's high orbit
  (DROP_STOP 130) and the classic Mothership's slide-in (150 / 290). Heights tied to the ozone or the city (ships parking, cargo release, spore sac
  pop, warp-ins) stay as they are. Sims, level 21 waves 1-7 with his setup: 5 of 60 sacs hatched on a tall phone, 54 of 60 after. Average player
  level 21: standard screen 29/30 -> 27/30. tests/egg399.test.mjs checks it.
- Dec 30 2026, build 400 (Keith, on bosses sitting about 60% down a tall phone's screen, near the ozone: "Move them up"): a named boss holds BOSS_HOME_K
  (40%) down the screen the player sees, from its top (-TOPX) to the bottom of the field (bossHomeY), not 40% of the base field. The Leviathan's loops, the
  Hive Mother's breathing, the Sovereign's drift and the Carrier's creep move with it; the Commander keeps its own screen-span routes and the Hauler its
  screen-top spots. A standard screen is unchanged. tests/bosshome400.test.mjs checks it.
- Dec 30 2026, build 401 (Keith, on the turret against egg sacs: "reduce turret resistance I would suggest"; "Turret targets where the human is. Further
  reduce mortar single target priority and raise priority for such mobs as the egg sac"). Egg sac kinetic resistance 0.6 -> 0.75 (about 70% of turret
  damage at levels 21-24, was about 53%): a lone sac takes the turret about 35 s at level 24 with his upgrades (was 46). The mortar's auto-aim scores
  spawners MORT_SPAWN times higher (egg sacs, Brood sacs included, x2.5; Carrier drop ships x2), scores a shell that catches one as a group of MORT_GRP
  and lets it count as a group shot, and scores a shell on one mob that spawns nothing at MORT_LONE_K (0.8; 0.6 let the turret-only build win level 15 6 of 20). The turret is aimed by the player, so its
  targeting is unchanged. tests/mortar401.test.mjs checks it.
- Dec 31 2026, build 403 (Keith, on the turret at level 24: "The turret Seems in effective against all mobs on 24", then picked "Smooth level 24"): level
  24's band 0.477 halved. Superseded by build 405.
- Dec 31 2026, build 405 (Keith: "Ensure that no level ever spikes like that. I was assured you did a power rating chwck to ensure this wasn't an issue. We
  want a progressive difficulty curve that is winnable"): every level 6-80 refit in the sims (LVBAL_405) so the average player (mortar, laser, cryo and
  rail paths, 10 runs each; levels 15-20 the mixed build) wins inside its band: chapters 1-3 normal 60-100% (aim 75%), breathers 80-100%, soft walls and
  boss levels 30-80%; chapters 4-8 normal 30-80% (aim 55%), breathers 60-100%, soft walls 20-60%, boss walls 10-50%. Levels 9 and 19 lose to leaks
  whatever their health, so their head count moved (9 x0.79, 19 x0.54; level 18 is the mortar wall and plays in the wall band 30-80%); level 30 is decided by its boss, so the normal Hive Mother has 0.275 of her health
  (BOSS_NX, elite unchanged). Why 24, 26 and 28 got through: build 313 set every band from the threat budget, then builds 326, 337, 339, 340 and 353
  refit levels one at a time to win rates, nothing compared a level with its neighbours, and the old Rules check played only 11 sample levels.
  tests/curve404.test.mjs now plays every level 6-80 on each push and fails any level outside its band. A change that moves a level's toughness
  must keep it in its band.
- Dec 31 2026, build 404 (Keith: "Elite should open with a perfect clear of a level"; then "no damage was not the requirement I sent it, further you
  were told to comply with the 3 star clear for elite"): all three stars on a normal level (clear it, hold the ozone line, its third goal) open that
  level's elite. Build 403 wrongly used a no-damage clear. The level-30 lock and the chapter lock (beat elite 10(c-1) first) from build 313 are gone.
  tests/brood313.test.mjs checks it.
- Dec 31 2026, build 405 (Keith: "I'm getting resist from biologicals on the turret that shouldn't be"; Dec 27: "Turret stays generalist"): every
  biological mob and boss takes the turret's full kinetic damage (turK). Kinetic values raised to 1: Latcher 0.8, Hive tender 0.7, Egg sac 0.75, Hydra
  cell 0.6, Spore sac 0.7, Centipede 0.8, Crust beetle 0.5 (the bio bosses Carrier, Leviathan and Hive Mother had about 0.7 from level scaling). A turret
  hit on a biological ignores level scaling, an elite veteran's kinetic halving and a beetle's crust. Mech, mineral and ethereal mobs keep their values.
  The level curve check still passes on all 75 levels after it. tests/biok405.test.mjs checks it.
- Dec 31 2026, build 408 (Keith: "Hot ignite is redundant give me a replacement", then picked "Searing beam"): the laser's in-run card Hot Ignite
  ('lign', more Ignite on top of the Ignite upgrade line) is gone. Searing Beam ('lsear', one pick) takes its place: the laser beam does +40% damage
  (SEAR_X) to mobs below 30% of their health (SEAR_HP); the Ignite burn it leaves gets no bonus. Searing Beam now unlocks Long Burn, which still unlocks
  Wildfire. The Ignite upgrade line is unchanged. Numbers are first guesses, not sim-tuned.
- Dec 31 2026, build 408 (Keith: the in-run pierce cards "are redundant for turret", then picked "Momentum"): Needle Shot ('pierce') and Deep Pierce
  ('deep') are gone; the turret's Pierce upgrade line is unchanged. Momentum ('mom', one pick) takes their place: each turret kill adds +5% turret fire
  rate (MOM_X) for 3 s (MOM_T), up to 6 stacks (MOM_N, +30%); each stack keeps its own timer. Sharpshooter now unlocks off Momentum. In the sims the
  average player's old Needle Shot preference moved to Momentum (tests/sim/players.json). Numbers are first guesses, not sim-tuned.
- Dec 31 2026, build 408 (Keith: "Also remove the per wave cap for vampire"): Vampire Shot (turret talent) heals the city 5% of each turret killing
  blow's damage with no cap a wave (was 2 health a wave). The 5% is unchanged.
- Jan 1 2027, build 426 (Keith, on the sheet "Neon Defense weapon damage and level DPS": "Lower the base and adjust the upgrade curve", "Smooth per mob type",
  "Yes, do both", then the level plan "Proceed with that exact plan", then "Slow the upgrade costs. Make all changes to date in code and update apk"):
  - **Mob health per type and per level.** Each mob type follows its own steady, raise-only health curve across the chapters (never weaker in a later
    chapter), and each normal level 1-80 gets one health multiplier on top so the level's peak DPS needed sits 5% above the best loadout's first-run DPS
    (crystals from first clears only, no cards, revives or boosts). Table HPX_L (level multiplier, factor per type), read in spawn() and by invader
    formations; Splitter pieces follow their Splitter. Mob counts, mix, spacing and density are unchanged. Bosses, elite and endless are unchanged.
  - **Heavy Shell.** 1.05 per mob at level 0 (HS_HIT), 161 levels with no cap, 20 a chapter, costs HS_COST; at each chapter's end the full stack on an
    average run does 0.75 of the reference mob's (Meteor) health. The mortar stays one flat number on every mob it hits (build 425).
  - **Upgrade prices slow from chapter 5.** Every upgrade costs PRICE_CH times as many crystals, by the player's furthest level: chapters 1-4 x1,
    chapter 5 x2, 6 x4, 7 x8, 8 x16. No hard caps.
  - Numbers come from the sheet, not from sims (Keith, Dec 31: no sims; he tests).
- Jan 1 2027, build 427 (Keith: "Review last run of lvl one. Hard fail, this would discourage a new player", then "Ramp + hit rate"):
  - **Level health reference counts a 0.70 hit rate** on the turret and railgun (shot weapons). The laser's beam and the mortar's and cryo's real
    crowd size count as before. Every level 1-80's multiplier is re-fit against that reference at the same 5% margin.
  - **Chapter 1 ramps in.** Level 1 asks 40% of the reference, rising evenly to 105% at level 10, and no chapter 1 mob ever has less health than
    it had on build 425 (hpxK floors levels 1-10 at 1x per mob type). Prices, type curves, Heavy Shell, mob counts, mix and spacing unchanged.
- Jan 1 2027, build 428 (Keith: "add a draw meter to show the progress to next draw. Make it as least obsteusive as possible but easy to track"):
  a thin 3 px line along the bottom of the battle header (under Level, Wave and Base) fills as kills fill the in-run card draw meter (G.thr.m of
  G.thr.t) and flashes once each time a draw is earned. No numbers or text, nothing to tap, same in every art look. Draw rules unchanged.
  Test tests/drawbar428 in the Rules check.
- Jan 1 2027, build 429 (Keith: "Update the early levels and make sure that we are tuning all aspects for current data"):
  - Levels 1-20 re-fit with health only (mob counts, mix and spacing unchanged) against current data: each level's need is measured across the
    whole level with waves overlapping (the next wave starts once the last one has finished arriving, so survivors carry over), effective health
    and real crowd size; the reference player is a new account on first clears only, spending with no look-ahead, no cards, 70% of turret and
    railgun shots landing. Chapter 1 ramp kept (40% at level 1 to 105% at level 10), 1.05 from level 11. The build 427 floor at build 425 health is
    removed. Levels 21-80 unchanged. Levels 2, 4 and 5 sit at 1 health per mob and still ask more than the ramp; flagged to Keith, counts unchanged.
- Jan 1 2027, build 431 (Keith: "Build it", to cutting mob counts on the early levels so health can come back up, and fixing Heavy Shell's first upgrade):
  - **Fewer mobs on levels 2, 3, 4, 5 and 7** (CNT_EARLY: x0.16, 0.16, 0.2, 0.37, 0.54 on each wave's head count and formation count). Same mix, spacing
    rules and waves. Each mob's crystal value is divided by the same factor, so a level pays what it paid before. Levels 1, 6, 8, 9 and 10 keep their counts.
    Not elite or endless.
  - **Levels 1-10 health re-fit** on the build 429 model (overlapping waves, new player, 70% hits, ramp 40% to 105%), so mobs take a few turret hits again.
  - **Heavy Shell level 1 hits 1.11** (was 1.05, the same as level 0). The rest of the curve and all prices unchanged.
- Jan 1 2027, build 432 (Keith: "remove the wave and estimated gem reward from the level select screen. And let's go ahead and give a little bit bigger
  and better tooltip to the highlighted level", "featured bubble"): the level select screen shows no wave count and no crystals-per-clear estimate. Today's
  featured level shows a bubble in the preview's corner (gold title "Featured today", and "Win for a first clear's crystals and Season XP"; once
  claimed, "Featured ✓" and "Today's bonus is claimed"), in both the classic and vector looks.
- Jan 1 2027, build 433 (Keith: "The laser's still not being shut off for a full half second in between targets"): between any two targets the laser's
  main beam is fully off (no damage, nothing drawn) for at least 0.5 real seconds since it last fired, whatever picked the new target (a kill, a lost
  target, a switch to a closer or focus mob, a manual aim, a card). The wait counts real time, so 2x and 3x game speed don't shorten it (at 2x it was
  0.35 s, at 3x 0.23 s). Split Beam's second beam waits the same real 0.5 s on each new target. Tests: tests/laser433 (Rules check) and the phone
  check's laser step, which now reads game time from G.time (G.waveT resets at each new wave and read negative).
- Jan 1 2027, build 435 (Keith: "Level nine introduces a new spawn mechanic for Invaders and it sucks. Either warp or top down for now", then "We can use
  warp for Invaders actually I like that"): every invader formation used to appear at the top centre of the field, so from level 9, with about eleven
  small formations a wave, rows kept popping out of one spot like a spawner. From level 9 (normal and elite, not endless) a wave's invader formations
  warp in instead: each ship shows the warp-in effect at a random place across the top of the visible field, and the formation marches once it arrives.
  Same ships, health, speed and wave timing. Levels 1-8, level 10's Commander approach and boss escorts keep the old top-centre entry (FORM_CENTER,
  kept in code). Warp is a mob mechanic here, not a level twist.
- Jan 1 2027, build 436 (Keith: "No Invaders are a warp class period"): invaders are a warp class. Every invader formation, on every level, in normal,
  elite and endless, warps in ship by ship with the warp-in effect, then marches once it has arrived. Wave rows warp in across the top of the visible
  field (level 1's first row in the middle); boss escort rows warp in at their slot (the Commander's under its hull), no longer launching out of it. Same
  ships, health, speed and wave timing. The old top-centre slide-in stays in code behind INV_WARP. Warp is a mob mechanic, not a level twist. Any new
  invader spawn must warp in too.
- Jan 1 2027, build 438 (Keith: "There is still a weird flip mechanic on spawn for defenders. Get rid of it. I want them to warp in, in final march
  position"): an invader's warp used to be a tilted tear that opened like an eye with the ship squeezed inside, so each ship seemed to flip over as it
  came in. Now every invader shows upright, full size, in its own march slot from the first frame of its warp (faint, then solid), inside a level warp
  glow, and its row marches from that exact spot. No tilt, squeeze or slide. Other mobs' warps are unchanged.
- Jan 1 2027, build 440 (Keith: "Invaders still are flipping as they appear"): since invaders warp in across the top (build 435), a row could arrive
  near an edge already heading into it, so it turned round and stepped down within a second of appearing. A new invader row now always starts marching
  toward the side with more room (both sides about equal: either way), so no row turns round right after it appears. Art never mirrors or rotates.
- Jan 1 2027, build 441 (same ask): an invader's arrival no longer covers the ship with a white flash and a spray of sparks; it settles into its slot
  with one faint ring. Other mobs' warp arrivals are unchanged.
- Jan 1 2027, build 442 (Keith: "I checked the codex it's the green ship. Remove all animations from it. And rebuild it with the redesigned warp
  animation"): the green invader ship has no animation at all, in every look (cartoon, classic, vector), in play, in its warp and in the Codex. No bob,
  no 4-frame picture cycle, no wing flap, no engine flicker, no banking or vapor when its row turns, no tall-phone fade after it arrives. It shows as one
  still picture. It comes in with the build 441 warp: upright, full size in its march slot, faint then solid, one faint ring as it lands.
- Jan 2 2027, build 443 (Keith: "isolate where the flip animation is and destroy it"): found it. Build 426 stored each mob's level health factor in
  e.hk, which is the build 355 hit-recoil timer. The drawing squashes a mob by hk^2 (scale 1+0.13h, 1-0.15h), so every new mob was squashed on its first
  frames, and with a factor past about 2.6 (green invaders 6.75 on level 9, 2.9 on levels 7 and 10) it was drawn upside down and flipped back over
  about a second. The health factor now lives in e.hxk (splitter pieces read it there), e.hk is only the hit recoil, and the squash is capped at a
  normal hit. The green invader ship also skips the build 355 idle bob and tilt and the hit squash (Keith: no animations on it).
- Jan 2 2027, build 444 (Keith: "Now add some travel animation to make the mob interesting as it advances, and yes check the splitter"): the green
  invader ship stays still, and a travel look is drawn over it once it has landed (fades in from 0.35 s after landing): a pulsing engine glow at its back,
  running lights that blink in turn (red left, green right) and a faint scan line sweeping down the hull. Never a turn, tilt, squash, flip or slide. In
  every look and in the Codex. Splitter: the test still expected the pre-426 piece health; it now checks the build 426 rule (pieces follow the Splitter's
  health factor) and that a new Splitter is not drawn squashed. In play, before 443, pieces had read the hit-recoil value instead of the factor.
- Jan 2 2027, build 445 (Keith: "Reduce invader count by 40 pct on level nine starting at wave five"): normal level 9, waves 5 to 13, leaves out two of
  every five invader formations (INV_CUT): 52 invaders a wave become 32 (13 formations of 4 become 8), 580 to 400 for the level. Other mobs, health,
  timing and waves 1 to 4 are unchanged (the left-out formations' budget stays spent). Elite and endless level 9 are unchanged.
- Jan 2 2027, build 446 (Keith: "Reduce swarmers by 50 pct", playing level 9): on normal level 9 every swarmer pack is half size (SWARM_CUT), every
  wave: 432 swarmers to 216 for the level. Other mobs, invaders (build 445), health and timing unchanged. Elite and endless level 9 unchanged.
- Jan 2 2027, build 447 (Keith: "Reduce the lasers range to bottom 75pct of screen"): the laser reaches only the bottom 75% of the visible screen
  (LAS_REACH). The line sits a quarter of the way down from the top of the visible screen: y 200 on a standard screen, lower in field units on a taller
  phone but always 25% of what the player sees. Mobs above it can't be picked by the AI, a tap, the focus pick or Split Beam, and a beam lets go of a
  target that is above it. Everywhere: all levels, elite, endless.
- Jan 2 2027, build 448 (Keith: "Reduce invader volume on nine starting level five by another 50 pct"): normal level 9, waves 5 to 13, now keeps 4 of
  its 13 invader formations (INV_CUT k 0.7): 32 invaders a wave become 16 (52 before build 445), 400 to 256 for the level. All else unchanged.
- Jan 2 2027, build 449 (Keith: "Build the estimate, also 3 with 2 and 4, scaling with levels and capability. Fine tuned by health"):
  1. On-screen cap (normal levels only): the next spawn waits, with the wave clock standing still, while the mobs on the field (warps on their way
     included) plus the ones it brings would pass the level's cap (ONS_CAP). It rises with the level from the first-run capability curve: 31 on level 1,
     34 on level 9 (Keith's level 9 play), 38 on 20, 42 on 30, 47 on 40, 52 on 50, 57 on 60, 63 on 70, 70 on 80. Invaders and swarmers have their own
     limit inside it, half the cap (ONS_CHEAP), so cheap mobs can't fill the field. An empty field (or an empty cheap share) always takes the next event.
     Elite, endless and boss fights are not capped. No mob is removed: the same mobs come, paced by the field. The numbers are placeholders (my pick).
  2. Damage estimate: counts only damage that lowers a living mob's health. Turret: shots to kill at the 70% hit rate plus slide to the next mob beyond
     the reload. Laser: turn to each mob (3 rad/s) + the 0.5 s lock + burn time with ramp and Ignite, x1.25 for overheat, only while a mob is in its
     bottom 75%. Rail: every mob on its best line, each hit capped. Mortar and cryo: mobs caught per shell from a replay of the field with the cap,
     group shots and lone saves near the ozone (lone cut 1/3), each hit capped at the mob's remaining share. Level 9 keeps Keith's cuts.
  3. Health: each normal level's multiplier (HPX_L) is refitted so the level's need with the cap sits at the margin above that estimate (chapter 1 ramp
     40% to 105%, then 105%). No level's health is cut more than 75% in this build; where that floor binds, the level needs fewer mobs (Keith's call).
- Jan 2 2027, build 450 (Keith: "So then we cap the game at 70, then we use hp and mob mechanics to control difficulty", then "Refit with health"):
  70 on screen is the whole-game ceiling (the build 449 cap already rises 31 to 70 and never passes 70). Difficulty is set by health and mob mechanics,
  never by cutting mob counts. The 75% health-cut limit from build 449 (my own, not Keith's) is gone: the 38 levels it held (23, 25, 29-45 but 46, 47,
  49, 50, 52, 53, 55, 57, 59, 60, 62-65, 67-70, 74, 75, 77-80) are refitted by health alone against the tuned estimate, counting that no mob goes below
  1 health. On 12 of them (32, 37, 39, 40, 45, 59, 65, 67, 75, 77, 79, 80) every mob is now 1 health. Other levels, the cap and level 9's cuts unchanged.
