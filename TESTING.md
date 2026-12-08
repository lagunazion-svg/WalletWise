# Verification notes

Checked December 7, 2026 against main f720df5 plus the DP6 refinement branch.

## Automated

- `npm run check`: passed for 22 JavaScript files, relative module imports and local assets.
- `npm test`: 21 tests passed. Core behavior includes rounded interest and annual-fee-aware monthly planning cost; category selection and persistence; saved-state normalization; selected-bill totals/funding validation and individual undo; purchase preview, precision, buy/undo/sell; Central Time urgency; plan choice/consent/reason validation and independent state copies.
- The previous startup-selection test was updated to require persistent comparison selections. The old near-term investment test used an outdated catalog assumption; it now checks that actual investments warn on near-term/uncertain horizons and deferred investing does not.

## Browser checks

- Select all five investment options and display them in one aligned comparison table.
- Open index-fund details, Use max, review $5,000 / 38.461538 units / $0 remaining, cancel, then confirm. Undo restores $5,000 cash.
- Pay only the $125 electric bill from Spending Account: $180 → $55. Undo restores $180 and preserves other bill states.
- Select all six bills from checking, inspect itemized $2,125 confirmation, confirm and reload: checking remains $1,075 and bills stay paid.
- Edit monthly income to $4,500 and save successfully.
- Compare Sprout Starter and Campus Flex; $500 scenario shows annual fee and Campus combined monthly estimate $11.63.
- Jump directly between planner sections; top Back moves to the preceding section. A one-character reason is rejected. Revise credit returns to review after Continue.
- Save a complete plan, leave and reopen Decide: saved plan remains visible. Complete a new draft, attempt replacement and cancel: the prior plan and reasoning remain intact.
- Open Help. Inspect 390×844 mobile comparison; document width matches viewport at 390px on comparison and Money, and 320px on planner. Five-option table intentionally scrolls horizontally within its region.
- Inspected browser console: no captured warnings/errors during the checked flows.
- Reset only the local test data through the confirmed reset UI; the revised app is left with fresh sample balances.

The captured screenshots are developer evidence, not a new participant study. No measured task-time or satisfaction improvement is claimed. No complete accessibility audit, browser/device matrix or real banking/payment integration testing has been conducted. Repeat smoke checks after merging with teammates' changes.
