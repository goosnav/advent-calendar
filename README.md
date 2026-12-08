# Goosnav Advent Hotel

A $0.99 Shopify pass opens 24 hotel rooms during December 2026. The 3D goose walks to the next available room, opens the door and marks its clipboard. Customers can inspect, rotate and save real GLB files with signed edition certificates. Missed days stay available. The store uses America/Denver.

**Live:** [Advent Hotel](https://advent.goosnav.shop/) · [Shopify pass](https://www.goosnav.shop/products/goosnav-advent-calendar-2026) · [Sign in](https://advent.goosnav.shop/auth/login) · [Certificate desk](https://advent.goosnav.shop/verify). The advent-calendar.goosnav.shop alias redirects to the primary hostname so both use one session.

## Run

Use Node 24, Git LFS and npm. Run `npm ci`, `npm test`, then `npm run dev`. The public hotel and locked state run without merchant credentials. `npm run build` checks the Worker bundle. Deploy the committed client bundle and encrypted rewards with `npm run deploy` from the authorized Cloudflare account. To change the client, initialize the private asset submodule with `GIT_LFS_SKIP_SMUDGE=1 git submodule update --init --depth 1`, edit the client and run `npm run bundle`.

The original goose is the procedural Three.js rig in [Goosnav 3D Comic Engine](https://github.com/goosnav/3D-comic-engine/blob/4a688a8b3248dc89de9a5375412343d561402bee/src/goose.mjs). The private 3D asset library includes that source and a portable animated GLB. The hotel uses its bellhop variant with a smoothly skinned neck, folded wings and a fitted cap. The scene adds a clipboard and pencil. Both goose models remain available as animated GLBs in the asset library. The pixel fonts and shop mark come from goosnav-shopify-theme. The fallback artwork is rendered from the hotel itself.

## Merchant setup

The shop sells only the calendar product. No theme template, store menu link or separate Shopify page is required. The Shopify Headless client named Advent Hotel registers the public PKCE callback at `https://advent.goosnav.shop/auth/callback`. The Worker uses the store's official authorization and Customer Account API endpoints from Shopify discovery, exchanges the code, and checks the signed-in customer's paid orders for variant 68326512787609. Refunded or cancelled purchases do not qualify. The access token is discarded after checking. The Worker keeps a 30-minute host-only session. Cloudflare stores opened room numbers and their issue dates for the customer.

Four Worker secrets are required for the paid flow. Keep backups of the originals in an owner-controlled secret store.

- `HANDOFF_KEY` signs the short-lived hotel session and stays on the Worker.
- `EDITION_KEY` fixes the season's assignments, pseudonymous collector IDs and edition IDs. Preserve it for the entire life of this edition.
- `REWARD_KEY` is the AES-256-GCM key for the published encrypted GLBs.
- `CERT_KEY` is the private Ed25519 JWK. The public key is published at `/issuer.json`. Keep a trusted copy for independent verification.

The GitHub repository is public. Only encrypted GLBs are committed in `public/vault/`. The Worker also denies direct vault requests. To rebuild the reward pack, retrieve the Git LFS sources listed in `scripts/collection.json` and run `node scripts/pack.js` with the matching key in `.private/REWARD_KEY`. Preserve the original models, manifest order and algorithm after issuing editions. The application serves the public assets without needing Git LFS at deploy time.

## Collectible format

Each account receives 24 distinct models from 48 possibilities. A six-round keyed Feistel permutation of the unsigned 64-bit Shopify customer ID maps injectively into 24! calendar orders. A separate keyed bit chooses one of two models for each slot. Returning customers get the same calendar. Accounts can receive some of the same base artwork. Each awarded edition has its own ID and collector binding in `asset.extras.goosnav` in the GLB.

Download both the GLB and its certificate. The certificate contains a UTF-8 payload string and a hexadecimal Ed25519 signature over its exact bytes. It signs the collector pseudonym, edition ID, day, season, issue date and SHA-256 of the personalized file. The [verifier](https://advent.goosnav.shop/verify) runs locally in the visitor's browser. This records issuance to an account. Files can be copied. There is no blockchain, resale system, or copyright transfer.

A future app can verify current account control separately from a saved certificate. Its server generates a single-use random challenge, associates it with the intended session and sends it to a consent screen on the hotel origin. The same-origin signed-in client can POST `{audience, nonce}` to `/api/doors/{day}/proof` for a collected room. The receiving app must verify the issuer signature, require format `goosnav.holder.v1`, match the collector and collectible ID, match its own HTTPS origin and unused nonce, enforce the 120-second expiry, and consume the challenge. No third-party account-linking UI is enabled in this release.

## Verification

`npm test` checks time boundaries, signing, distinct account permutations, model metadata and encrypted inventory. Maintainers can run `node scripts/smoke.mjs` with a local Worker at localhost:8795, Chrome installed, and separate local session, edition and signing keys in an ignored .dev.vars. Use the pack's reward key locally to preview the actual models. The smoke test operates only on loopback with a synthetic customer. It covers the authenticated local session, collection persistence, 3D viewer, downloads, signature and hash match, holder proof, and narrow-screen layout. This simulation does not place an order on Shopify.

After deployment, run `npm run check:live` from the released revision. It verifies both domains, the live digital product and price, published graphics, guest access controls, certificate issuer, and Shopify sign-in redirect. A real paid order and customer sign-in are a separate end-to-end check.
