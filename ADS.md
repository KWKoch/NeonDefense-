# Ads setup (H5 Games Ads via AdSense)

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

## `website` branch (public site, ads prepared)
Branch purpose: the public production website at `neon.squatchsquad.games`. `testing` stays the branch GitHub Pages serves for
Keith's own testing until Pages is switched (repo Settings -> Pages -> Branch -> `website`). `production` remains app-store only.
Ads on this branch use AdSense H5 Games Ads (`ads.js`, publisher `ca-pub-4954431316761739`, `ads.txt` and the
`google-adsense-account` meta tag already present). Test mode is off.

Before switching Pages to this branch:
1. AdSense approves `squatchsquad.games` and H5 Games Ads. Until then rewarded ads never become available, so keep `ADS_LIVE=false`
   in `index.html` (Free gems stays a plain daily claim). Interstitials simply never fire.
2. Turn on Google's consent message (AdSense -> Privacy & messaging) for EEA/UK/CH visitors. It is served by the AdSense script, no code needed.
3. Publish the privacy policy at a stable URL (the game links `https://kwkoch.github.io/privacy.html` today) and confirm the studio apex
   serves `ads.txt` with the line above.
4. Preview with `?adtest=on`, confirm interstitial and rewarded flows pause/resume audio, then set `ADS_LIVE=true` and run `./bump.sh`.
