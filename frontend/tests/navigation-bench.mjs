import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";

// Semua request API browser ditangani lokal dengan data contoh.
const user = {
  name: "Pengguna FinTrack",
  email: "test@example.org",
  role: "user",
};
const name = "Dompet".repeat(16);
const amount = "99999999999999999.99";
const wallet = { id: "1", name, balance: amount };
const tx = {
  id: "2",
  description: "Transaksi".repeat(35),
  transactionDate: "2026-12-10",
  Wallet: wallet,
  amount,
  categoryType: "expense",
};
const summary = { income: amount, expense: amount, cashflow: "0" };
const dashboard = {
  summary,
  previous: summary,
  totalBalance: amount,
  period: { from: "2026-12-01", to: "2026-12-31" },
  daily: [{ date: tx.transactionDate, ...summary }],
  wallets: [wallet],
  recentTransactions: [tx],
  categories: [],
};

const server = await preview({ preview: { host: "127.0.0.1", port: 4185 } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(60000);
  const calls = [];
  await page.route("**/api/v1/**", (route) => {
    const path = new URL(route.request().url()).pathname.slice(8);
    const data =
      path === "auth/login"
        ? { user, accessToken: "test" }
        : path === "dashboard" || path === "reports"
          ? dashboard
          : {
              items: [
                path === "transactions"
                  ? tx
                  : path === "wallets"
                    ? wallet
                    : { id: "3", name, type: "expense" },
              ],
              pagination: { totalPages: 1 },
            };
    calls.push(path);
    return new Promise((r) => setTimeout(r, 120)).then(() =>
      route.fulfill({ json: { success: true, data } }),
    );
  });

  await page.goto(server.resolvedUrls.local[0]);
  await page.fill("[name=email]", user.email);
  await page.fill("[name=password]", "test-only");
  await page.click("button.primary");
  await page.waitForSelector(".bars");
  await page.evaluate(() => {
    window.mounts = 0;
    new MutationObserver((list) => {
      for (const m of list)
        for (const n of m.addedNodes)
          if (n.matches?.(".metrics") || n.querySelector?.(".metrics"))
            window.mounts++;
    }).observe(document.body, { childList: true, subtree: true });
  });
  for (const title of ["Kategori", "Ringkasan", "Kategori", "Ringkasan"]) {
    const t = Date.now();
    await page.locator("nav").getByText(title, { exact: true }).click();
    await page.waitForSelector(title === "Kategori" ? ".actions" : ".bars");
    console.log(title, Date.now() - t);
  }
  console.log(calls, await page.evaluate(() => window.mounts));
} finally {
  await browser.close();
  await server.close();
}
