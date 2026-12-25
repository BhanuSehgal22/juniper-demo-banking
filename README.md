# Juniper Demo Banking

A small banking demo that runs entirely in the browser. It uses made-up money and fictional sample customers. **It is not a real bank** and cannot move real money.

**Live demo:** https://bhanusehgal22.github.io/juniper-demo-banking/

![Overview page on a desktop screen, showing the demo banner, account cards and recent activity](docs/overview-desktop.png)

## What it does

- Switches between three fictional sample customers. There is no login, and the app never asks for passwords, card numbers or personal details.
- Shows a checking account and a savings account for each customer, with balances.
- Deposits, withdrawals, and transfers between a customer's own accounts.
- Blocks withdrawals and transfers that would overdraw an account, and explains why.
- Rejects invalid amounts, such as zero, negative numbers, more than two decimal places, or more than $1,000,000.00.
- Lists transaction history with search, and filters by account, type, category and date range. Choosing one account also shows the balance after each transaction.
- Shows a chart of money in and money out for the last six months, and spending by category for a chosen month.
- Downloads the transactions currently shown as a CSV file.
- Resets everything back to the starting sample data.
- Remembers changes in the browser, so they are still there after a reload.

## Screenshots

| Move money (desktop) | Insights (desktop) |
| --- | --- |
| ![Transfer form with a confirmation message](docs/transfer-desktop.png) | ![Monthly money in and out chart and spending by category](docs/insights-desktop.png) |

| Overview (phone) | Blocked overdraft (phone) | Activity filter (phone) |
| --- | --- | --- |
| ![Overview on a phone](docs/overview-phone.png) | ![Withdrawal blocked because there is not enough money](docs/blocked-overdraft-phone.png) | ![Activity filtered to groceries](docs/activity-filter-phone.png) |

## Design choices

**Money is stored as whole cents.** Computers store decimal numbers like 0.10 in a way that can produce tiny rounding errors (for example, 0.1 + 0.2 is not exactly 0.3). Storing $12.34 as the whole number 1234 avoids that. Amounts are only turned into dollars when they are shown on screen or typed in, and typed amounts are read digit by digit instead of being converted with decimals.

**The transaction ledger is the source of truth.** The app does not store balances. A balance is always worked out by adding up every transaction for that account, so a balance cannot drift away from its history. Each transaction is a signed amount: positive for money in, negative for money out.

**Transfers change both sides together.** A transfer creates two ledger entries at once, one negative and one positive, linked by a shared transfer ID. If the transfer is not allowed, neither entry is added. A built-in check can confirm that every transfer has two matching sides and that no account ever went below zero.

**Overdrafts are blocked, including back-dated ones.** A withdrawal or transfer is refused if it would make the balance negative. If the date is in the past, the app also checks that the account would not have gone negative on any later day.

**Sample dates are relative to today.** The sample history is generated from the day the demo is first opened, so it always looks recent.

**CSV export is guarded against spreadsheet formulas.** If a description starts with `=`, `+`, `-`, `@`, a tab or a carriage return, the export puts an apostrophe in front of it so spreadsheet programs treat it as text instead of running it as a formula.

**Works on GitHub Pages.** The site is fully static. Asset paths are relative, and pages use hash addresses such as `#/activity`, so refreshing a page does not ask the server for a file that does not exist. Data is saved in the browser with `localStorage` and is never sent anywhere.

**Accessible and responsive.** Forms have labels, errors are announced and linked to their fields, status messages use a live region, there is a "skip to main content" link, and everything can be used with the keyboard. The layout adapts from desktop to phone widths, and transaction tables turn into cards on small screens.

## Run it locally

You need Node.js 20.19 or newer (or 22.12+).

```bash
npm install
npm run dev
```

Then open the address shown in the terminal.

## Tests

```bash
npm test
```

The unit tests cover reading and formatting amounts, deposits, withdrawals, blocked overdrafts, transfers, the ledger consistency check, filtering, monthly summaries and the CSV formula guard.

To make a production build:

```bash
npm run build
npm run preview
```

## Publishing on GitHub Pages

The workflow in `.github/workflows/pages.yml` builds the site, runs the tests and publishes it. It does nothing until the code is in a GitHub repository and Pages is set to **GitHub Actions** under **Settings > Pages**.

## Limitations

- Front end only. There is no server and no database.
- No real security. There are no accounts or logins, and anyone using the same browser can see or change the saved demo data.
- Data stays in one browser on one device. It does not sync, and clearing browser data removes it.
- Sample customers, merchants and amounts are fictional.
- Transfers are only between the selected sample customer's own accounts.

## Built with

React, Vite, plain CSS, and Vitest for tests.

## License

[MIT](LICENSE) © 2026 Bhanu Sehgal
