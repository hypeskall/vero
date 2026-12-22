# Mobile preview

The demo records changes in browser storage. There is no banking connection, payment authorization or biometric check. Browser notifications are optional. Manage sample data from Profile → Presentation settings.

- Swipe across the Home balance to move between currencies, aggregate cash, savings and joint views. Vertical scrolling compacts the dock. Tabs retain their scroll positions.
- Tap the amount in Add money to show or hide the keypad. The demo picker uses Wallet cards and excludes disabled, archived and frozen cards. A reviewed top-up only updates local data.
- Activity distinguishes purchases from transfers. Excluding a movement changes analytics categories while retaining the complete balance reconciliation.
- Credit contains an offline AIR example and a repayment calculator. Invest and Crypto use static market examples. The Liforme partner page opens the external store only when the visit link is pressed.
- Motion uses an eight-second shared light cycle, spring gestures and reduced-motion fallbacks. Card artwork, maps, points offers and transition timings are illustrative.

## Verification

Run `npm run check:sandbox` and `npm run build`. Start with `npm run start -- --port 3001`. Run `node scripts/check-interactions.cjs` with Chrome and Playwright installed. Set `INTERACTION_TEST_URL` to test another local port. Tests use disposable browser contexts.

## Editorial photographs

Local copies from Unsplash for [mountains](https://images.unsplash.com/photo-1464822759023-fed622ff2c3b), [flight](https://images.unsplash.com/photo-1436491865332-7a61a109cc05), [city](https://images.unsplash.com/photo-1519501025264-65ba15a82390), [yoga](https://images.unsplash.com/photo-1544367567-0f2fcb009e0b), [interiors](https://images.unsplash.com/photo-1600210492486-724fe5c67fb0) and [shopping](https://images.unsplash.com/photo-1483985988355-763728e1935b).
