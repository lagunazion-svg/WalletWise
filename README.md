# Wallet Wise

A mobile-first classroom finance prototype built with HTML, CSS and JavaScript modules. No third-party JavaScript packages, account, password or API key is required. All products, rates, balances, bills and prices are fictional.

- Repository: https://github.com/lagunazion-svg/WalletWise
- Published app: https://lagunazion-svg.github.io/WalletWise/
- Previous walkthrough: https://www.youtube.com/watch?v=PSNcaBd2T-Y

The DP6 changes are on `fix/dp6-heuristic-review`, based on main `f720df5`. The published app and previous video do not demonstrate this revision until it is merged/published and the video is refreshed.

## Run

Use Node.js 20 or newer. In this folder:

```sh
npm start
```

Open http://127.0.0.1:5173. If busy, use `npm start -- --port 5174`. Stop with Ctrl+C. There is no build step and no need to run `npm install`. Do not double-click index.html: browser JavaScript modules require an HTTP server. The published app needs only a modern browser and JavaScript enabled.

```sh
npm run check
npm test
```

December 7, 2026: source/import/asset checks passed for 22 JavaScript files, and all 21 tests passed. See TESTING.md for verification scope and docs/dp6-fixes.md for the refinement summary.

## Three main tasks

1. **Compare cards:** Explore → Credit cards. Add Campus Flex and Sprout Starter, then Compare (2). Read annual fee, APR and security deposit in aligned rows. Open Compare a balance scenario. At $500, Sprout's monthly interest is $10.38; Campus's interest is $9.54 plus a $25 annual fee. The combined monthly planning estimate is $11.63 for Campus, calculated from unrounded inputs. Fee/12 is an allocation, not a monthly charge.
2. **Review budget and pay bills:** Money shows three sample bank accounts, the November 2026 budget and six sample bills totaling $2,125. Choose individual whole bills or Select all unpaid, choose Everyday Checking, review the itemized confirmation and confirm simulated payments. Fresh checking changes from $3,200 to $1,075 when all six are paid. Each paid bill has its own Undo action.
3. **Compare five investments and practice investing $5,000:** Explore → Investing → Compare all 5 options → Compare (5). Scroll the table horizontally as needed. Open Broad Market Index Fund, choose Dollars and enter 5000 (or Use max). Review the product, units, cost and remaining cash; confirm. Fresh practice cash becomes $0 and holdings become $5,000 (about 38.461538 units at the fixed $130 sample price). Undo last purchase restores cash.

Use fresh demo data before rehearsing. Saved → Reset demo data clears all browser-local demo data after confirmation. Sample account settings can reset only bill payments; Practice settings can reset only practice investments.

## UI behavior

### Money

- Current bank balances are separate from unpaid bills and practice cash. The amount after all outstanding bills is shown explicitly.
- Sample accounts: Everyday Checking $3,200; Emergency Savings $5,000; Spending Account $180.
- Default budget: $4,200 income, $2,125 bills, $750 everyday spending, $600 savings and $725 left over. Edit income, spending and savings allocations; income must cover the listed allocations.
- Unpaid bills have checkboxes, due dates and urgency. November 2026 dates are fixed; status uses the current date in Central Time. Old sample bills therefore become overdue.
- Select any whole bills, inspect the total and balance after payment, then confirm. Insufficient accounts are disabled, and using emergency savings produces a warning.
- Undo an individual bill without clearing other payments. Recent payment history is expandable.
- Paid bills remain after unpaid bills for undo and accurate monthly budget totals; paying them does not remove their monthly cost or automatically move savings.

### Explore and Compare

- Eleven fictional products: three credit cards, three bank accounts and five investments.
- Search, category-specific no-fee filters and fee/APR sorting. Fee sorting is disabled under the no-fee filter because all remaining fees tie.
- Compact lists open full details, plain-language explanations, requirements and risks. Contextual financial definitions and Help are available.
- Add/remove comparison selection; category, selected names and count appear in a sticky tray. At least two same-category products are required. All five investments can be compared together.
- Comparison uses aligned criteria with a sticky first column and horizontally scrollable table. Details opened from Compare have a Back to Compare link.
- The credit-card scenario shows interest, annual fee, fee/12 and combined monthly planning cost. It does not model daily compounding, grace periods, new purchases or approval.
- Category, search/filter settings, selections and saved options persist in this browser.

### Practice investing

- A separate fictional $5,000 starting balance; unrelated to the bank Emergency Savings balance.
- Buy from investment details by dollars (up to two decimal places) or units (up to six). Live preview shows cost and remaining cash. Use max fills available dollars.
- Review/confirm before spending; cancel leaves cash unchanged. An all-cash purchase has an explicit warning.
- Portfolio shows holdings, units, fixed values and allocation bars on both Money and Investing.
- Undo the most recent purchase or sell one entire holding after confirmation. Recent trade history is available. Practice reset requires confirmation.
- Per-product entered amounts persist when leaving and returning before purchase.
- Charts have dollar labels and an expandable monthly data table; ranges 1M, 3M, 6M, 1Y and ALL use fixed November 2024-November 2026 samples.

### Decide, Saved and Help

- The ten-section decision planner is planning only: saving it does not buy investments or pay bills.
- Jump directly between sections; final save validates all required sections. Review edits return directly to review. Top Back and form Back move to the preceding planner section.
- Dollar fields reject excess precision; monthly commitment cannot exceed available money; reasoning requires 10-1,500 characters.
- Drafts save locally. A saved plan opens by default when there is no draft. Creating a new plan is explicit, and replacing an existing saved plan asks for confirmation.
- Saved manages products, drafts and the saved plan; destructive resets/discard require confirmation. Help contains the three-task quick start, glossary and recovery instructions.

## Limitations

No backend, login, real bank connection, live market data, actual payment, real investment transaction or cross-device synchronization. Storage is specific to the browser/device/origin; clearing it removes progress. If storage is unavailable, changes may not survive reload.

The six bills and three bank accounts are fixed. Partial bill amounts, splitting a single bill across accounts, custom bill creation/edit/delete, background reminders and longitudinal budget tracking are not implemented. Different whole bills can use different accounts in separate batches.

Sample prices remain fixed; holdings do not grow over time. No taxes or transaction fees are modeled. Selling is whole-holding only; undo applies only to the latest purchase. Practice buying permits $0.01 even where catalog descriptions give larger example minimums. History stores up to 50 entries and displays the latest 10. Card recommendations are factual fee/APR comparisons, not personalized suitability judgments.

## Dependencies and hosting

No runtime JavaScript framework or third-party package dependency. Native browser APIs include ES modules, localStorage, FormData, Intl and dialog. Node.js (https://nodejs.org/en/download) is used only for the local development server and checks. Its built-in test runner needs no additional package.

DM Sans is bundled locally under the SIL Open Font License: https://github.com/google/fonts/tree/main/ofl/dmsans . License: assets/FONT-LICENSE.txt. No network resources are needed after the static app loads.

Static hosting requires index.html, src/ and assets/. Existing GitHub Pages workflow publishes the configured branch; changes on a review branch do not update the live site automatically. Design reference: https://www.figma.com/design/FBFMQlTTAN4YRduwmabAxM .

## AI usage

AI assisted the original boilerplate and idea refinement, and the DP6 feedback synthesis, implementation, documentation and developer checks. Team members should review the final code and describe their actual contributions accurately.
