# Ads setup (H5 Games Ads via AdSense)

## The test-ad switch (build 249)
`ADS_SIMULATED` at the top of `ads.js` is the one switch. While it is `true`, the testing website and the testing APK show **simulated ads** with real-ad timing:
- Banners (the box above the battle field and the menu banner) keep each test ad up at least `SIM_BANNER_S` = 60 s; a level start or a menu tab change never replaces an ad younger than that (build 252). The real menu banner also waits 60 s (`BANNER_GAP` in index.html).
- Interstitials (build 252): one full-screen test ad after every fifth win (`IST_EVERY` in index.html, count saved as `adw`), shown when the player leaves the win screen, never after a loss, never for pass holders. Close shows after `SIM_INTER_S` = 5 s. The real path asks Google's `next` ad break at the same moment. Tapping one pauses the run, as a real tap would when it opens the advertiser's page.
- Rewarded ads (revive, pre-run boost, card reroll, double rewards, daily chest, energy) "load" for `SIM_LOAD_MS` = 1.2 s, then play a `SIM_REWARD_S` = 15 s full-screen ad. Close shows after `SIM_SKIP_S` = 5 s; closing early asks first and gives no reward. Season pass holders skip ads, as before. Build 277: one ad reroll per card pick (pass holders too) and Double once a day per level, for everyone.
- Nothing is loaded from any ad network and nothing is earned.

Going live: set `ADS_SIMULATED=false` (the real AdSense path below takes over), and set `BANNER_SLOT` in `index.html` to the real banner unit. Simulated ads only run on `neon.squatchsquad.games` and localhost even if the switch is left on, and the store builds never include `ads.js` (build.mjs swaps in `portal/<target>.js` and refuses to build if simulated ads would get in).

Ads are **off** until `ADS_CLIENT_ID` in `ads.js` is set. With it empty, nothing is loaded and the game is unchanged
(the "Watch ad" button grants energy directly, as before).

## Go-live steps
1. Create an AdSense account: https://adsense.google.com/start/ (must be 18+; payment/tax info; Google may ask for ID verification).
   Before applying, add a privacy policy page (ad cookie disclosure) and, for EEA/UK/CH traffic, a Google-certified consent banner (CMP).
2. Add your site in AdSense: `squatchsquad.games` (the studio site on the apex). The game runs on the subdomain `neon.squatchsquad.games`,
   which `ads.txt` at the root domain covers. Review typically takes days to a few weeks. https://support.google.com/adsense/answer/12131223
3. Apply for H5 Games Ads (by-application): https://support.google.com/adsense/answer/1705831
4. Put your publisher ID in `ads.js`: `ADS_CLIENT_ID='ca-pub-XXXXXXXXXXXXXXXX'`. To preview with fake ads set
   `ADS_TEST_MODE=true` (adds `data-adbreak-test="on"`) or open the game with `?adtest=on`; set it back to `false` before release.
5. ads.txt lives at the root of `squatchsquad.games` (see the studio site repo, `ads.txt`):
   `google.com, pub-4954431316761739, DIRECT, f08c47fec0942fa0` (confirm the exact line in AdSense -> Sites -> ads.txt).
   https://support.google.com/adsense/answer/12171612

## Hosting
- Game: this repo, GitHub Pages custom domain `neon.squatchsquad.games` (DNS: CNAME `neon` -> `kwkoch.github.io`). Add the domain to Firebase Authentication -> Authorized domains.
- Studio site (About, privacy policy, ads.txt): separate repo on the apex `squatchsquad.games`.

## Placements
- `reward` (`energy_refill`): button only appears after the API calls `beforeReward`; +5 energy only on `adViewed`.
- `next` interstitial when leaving a finished level (Next / Retry / Home), at most every 2nd level end, `data-ad-frequency-hint="120s"`.
- Game loop and audio pause in `beforeAd`, resume in `afterAd`. If the ad script fails to load, the game is unaffected.

API docs: https://developers.google.com/ad-placement/apis · tag params: https://support.google.com/adsense/answer/9955214
