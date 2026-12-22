# Prism Flux

A puzzle game about bringing coloured light to paper lanterns. 80 levels, a new puzzle every night, in English and Sinhala.
Built with Expo (SDK 58), React Native and TypeScript.

## Play it on your phone

```
npm install
npx expo start
```

Install **Expo Go** from the App Store or Play Store and scan the QR code. Press `w` for a browser instead.

Expo Go only opens projects on the SDK it ships with. When the stores move to a newer one, run `npx expo install expo@latest --fix`.

## Where things are

| | |
|---|---|
| `src/game/optics.ts` | The rules: how light moves, and the symbols used in level maps |
| `src/game/levels.ts` | The 80 levels, as text maps you can edit |
| `src/game/nights.ts` | 364 nightly puzzles, gentle on Mondays and hard on Sundays (generated) |
| `src/game/Mat.tsx` | The board, its light and its movement |
| `src/art/` | Every drawing, as code |
| `src/words.ts` | Everything the game says, in both languages |
| `src/store.ts` | The save, gems and streaks |
| `src/app/` | The screens |
| `scripts/` | The puzzle maker and its solver |

## Changing things

- **A level:** edit its map in `levels.ts`, then `npm test`. The tests check that all 80 levels and every night can be solved and need every piece.
- **The nightly puzzles:** `npm run nights` makes a new year of them, in about half an hour. They repeat after 364 nights.
- **Before you commit:** `npm test`, `npm run lint`, `npm run typecheck`.

## Releasing

```
npx eas-cli@latest build
```

The Android package is `com.irawanastudios.prismflux`, the same as the Flutter version. To update an existing Play Store listing,
give EAS your existing upload key when it asks. Players of the Flutter version start with a fresh save.

## Credits

Lettering: Stick No Bills and Yaldevi, by Mooniak (SIL Open Font License).
