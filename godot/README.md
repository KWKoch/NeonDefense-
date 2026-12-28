# Neon Defense - Godot trial

A playable Godot 4.8 trial of Neon Defense, rebuilt from build 355 (`testing` at 7da3991) to see whether Godot runs the same playstyle without the lag Keith saw in the HTML5 build.

This is a trial, not a full port. It is a local game: **no Google sign-in and no cloud saves**. Progress is saved only on the device (`user://nd_godot_trial.json`). The live game's sign-in is unchanged.

The app label is "Neon Defense Godot" and the application id is `games.squatchsquad.neondefense.godot`, so it installs beside the current Neon Defense app. No rename has been chosen or applied.

## Second base defense slot

Keith, Dec 28 2026: "Unlock second slot when first opens."

In this trial the second base defense slot opens as soon as the first one does, which is when the Mortar is unlocked (the Mortar is needed to play level 2). The HTML5 game on `testing` is not changed: there the second slot is still earned by the first elite clear or by beating level 40, or bought after level 25.

## What is in the trial

- Portrait neon field: stars, curved ozone line, ground and city, turret that the player drags (it slides and fires by itself when idle).
- Turret shots straight up, with Spread Shot barrels, pierce and crits.
- Base defenses: Mortar, Laser, Cryo gun, Railgun, fired by the AI. Up to two equipped.
- Mobs: Meteor, Fragment, Dart, Invader, Splitter, Swarmer, Plasma orb, Shield drone, Brute, Phantom, Latcher, Hive tender, Egg sac, Hydra cell, Swarmling.
- 80 levels on the level select, with boss levels 10, 20, 30, 40, 50, 60, 70 and 80. Bosses share one hull design with different colors and attacks; they are not the eight distinct bosses of build 355.
- Waves, card picks between waves (a subset of the build 355 cards, including a few evolutions), win and loss screens, local crystals, Arsenal with weapon purchases and upgrades.
- Build 355 polish: longer hit flash, recoil and squash, damage numbers on big hits, white kill flash and line debris, hit-stop on big kills and boss hits, power-moment burst and label after a card, idle bob and tilt, boss pulse, dashed wind-up rings, phase-change rings and flash, synthesized sounds.

## Not in the trial

Google sign-in, cloud save, ads, shop, gems, seasons, league, endless, elite levels, story, skins, talents, achievements, daily rewards, the shelved weapons (mines, field, chain, saw), manual aiming of defenses, and the exact wave scripts and balance tables of build 355. Wave generation and balance are simplified approximations.

## Build the APK

Needs Godot 4.8, JDK 17, Android SDK build-tools 36.1.0 and platform 36.

    godot --headless --path godot --export-debug Android ../godot-apk/neon-defense-godot.apk
