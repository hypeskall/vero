# Mobile preview

The demo saves its activity in this browser without a banking connection or payment authorization. Hold the avatar for 0.9 seconds to edit demo data. Notifications are optional.

- In Profile → Local profile, choose a local JSON file and select Import on this device. The import is separate from the sample account. Switch back to the sample before removing an import. Only open trusted files on a device you control. The data stays on this browser origin and clearing site data removes it.
- In Profile → Security, opt into a device passkey check on startup. The operating system handles verification. This is a local demonstration with a skip option. It does not encrypt data or control access to the preview.

- Swipe across the Home balance to move between currencies, aggregate cash, savings and joint views. Vertical scrolling compacts the dock. Tabs retain their scroll positions.
- Tap the amount in Add money to show or hide the keypad. The demo picker uses Wallet cards and excludes disabled, archived and frozen cards. A reviewed top-up only updates local data.
- Activity distinguishes purchases from transfers. Excluding a movement changes analytics categories while retaining the complete balance reconciliation.
- Credit contains an offline AIR example and a repayment calculator. Invest and Crypto use static market examples. The Liforme partner page opens the external store only when the visit link is pressed.
- Motion uses an eight-second shared light cycle, spring gestures and reduced-motion fallbacks. Card artwork, maps, points offers and transition timings are illustrative.

## Verification

Run `npm run check:sandbox` and `npm run build`. Start with `npm run start -- --port 3001`. Run `node scripts/check-interactions.cjs` with Chrome and Playwright installed. Set `INTERACTION_TEST_URL` to test another local port. Tests use disposable browser contexts.

## Editorial photographs

Local copies from Unsplash for [mountains](https://images.unsplash.com/photo-1464822759023-fed622ff2c3b), [flight](https://images.unsplash.com/photo-1436491865332-7a61a109cc05), [city](https://images.unsplash.com/photo-1519501025264-65ba15a82390), [yoga](https://images.unsplash.com/photo-1544367567-0f2fcb009e0b), [interiors](https://images.unsplash.com/photo-1600210492486-724fe5c67fb0) and [shopping](https://images.unsplash.com/photo-1483985988355-763728e1935b).
