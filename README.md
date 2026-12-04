# USRBG for Valenced

A JS-only [Valenced](https://valenced.app) plugin that shows
[USRBG](https://usrbg.is-hardly.online/) profile banners on Discord mobile,
while keeping real Nitro banners first by default.

- Plugin ID: `fyrek1d.usrbg`
- Requires `valenced.api >=1.0.0 <2`
- Works with any Discord version your Valenced release supports
- Repository: <https://github.com/fyrek1d/valenced-usrbg>
- Plugin repository URL: <https://fyrek1d.github.io/valenced-usrbg>

## Install

### From the repository

In Valenced: **Settings > Valenced > Plugins** → settings gear → add
`https://fyrek1d.github.io/valenced-usrbg`, then install **USRBG** from
**Browse Plugins**.

### Sideload

1. Download `fyrek1d.usrbg@1.0.2.zip` from
   [`pool/`](https://github.com/fyrek1d/valenced-usrbg/tree/gh-pages/pool).
2. Open **Settings > Valenced > Plugins**.
3. Settings gear → **Advanced → Install from file**, and pick the ZIP.
4. Enable the plugin.

If tapping **Install from file** and picking the ZIP shows no dialog at all, the
file never reached Valenced: the picker only accepts `application/zip` files.
Download the ZIP with your phone's browser and pick it from **Downloads** in
the system file picker, or use the repository URL above instead.

Sideloaded plugins do not receive repository updates.

## Use

USRBG keeps Discord's real banner when one exists. For a user in the USRBG
database without a Nitro banner, the plugin returns the USRBG image from
`getBannerURL`; it does not upload or modify anything on the account. Turn off
**Prefer real Nitro banners** to let USRBG win even when a Nitro banner exists.

The database is fetched from `https://usrbg.is-hardly.online/users` (the endpoint
the old `Discord-Custom-Covers/usrbg` project moved to), validated, and cached in
the plugin's storage directory. It refreshes at most once every 24 hours. The
settings screen shows the user count and last update, and offers **Refresh now**.

The list is about 6 MB. **Update on metered connections** is off by default; the
refresh is skipped on a metered connection unless enabled. A failed refresh
leaves the cached copy and the previous banners in place.

### How it hooks Discord

It finds Discord's `DisplayProfile` by requiring both `getBannerURL` and
`getPreviewBanner` on the prototype, then falls back to
`withName("DisplayProfile")` and checks the same shape. It patches
`getBannerURL`, and `hasPremiumCustomization` when present.

If neither lookup finds the class, it logs the exact custom filter key and
`withName("DisplayProfile")` fallback in Debug Logs, reports an error in the
plugin UI, and applies **no** patches. It does not guess at unrelated modules.
On success it logs the patched module ID and whether the prototype or name lookup
matched.

## Build

Requirements: [Bun](https://bun.sh), plus `zip` and `jq` for packaging
(`pkg install zip jq` in Termux).

```sh
bun install
bun run lint:types
bun run lint
bun run test
bun run smoke
bun run package
```

`bun run package` writes installable ZIPs to `build/dist/`, copies them to
`pool/`, and regenerates `index.json` for the Pages URL above. The generated site
is committed/pushed to the `gh-pages` branch, which is what Pages serves.

For local repository testing:

```sh
bun run serve -- --dist pool --base-url http://127.0.0.1:8080
adb reverse tcp:8080 tcp:8080
```

Add `http://127.0.0.1:8080` as the repository.

## Layout

```text
plugins/usrbg/
  manifest.json
  js/index.ts              banner patch + lifecycle
  js/lib/cache.ts          fetch, cache, status store
  js/lib/usrbg.ts          database validation + URL builder
  js/lib/profile.ts        structural DisplayProfile finder
  js/lib/settings.ts       defaults
  js/settings.tsx          database status + controls
  tests/usrbg.test.ts
scripts/package.sh         build -> ZIPs -> pool/ + index.json
scripts/smoke.mjs          mock-runtime check of the built bundle
```

There is no native code.

## Verification notes

- `bun run build`, `bun run package`, and `bun run smoke` succeed in this
  checkout.
- Unit tests cover USRBG database validation and banner URL construction.
- `tsc` type-checks the plugin, including the settings screen.
- The live USRBG endpoint has been checked and returns the expected
  `{ endpoint, bucket, prefix, users }` shape; a generated banner URL returns
  HTTP 200.
- On-device installation was **not** performed from the build environment (no
  Android device was attached to `adb`). After sideloading, Debug Logs should
  show `patched DisplayProfile (module <id>, matched by prototype)`.
