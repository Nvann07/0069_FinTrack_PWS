import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";

// Semua request API browser ditangani lokal dengan data contoh.
const user = {
  id: "account",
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

async function check(page) {
  const overflow = await page.evaluate(() =>
    [
      ...document.querySelectorAll(
        "html,body,.workspace,.line,.metrics,article,.modal,.login,.access,aside,.input,.bars",
      ),
    ]
      .filter((el) => el.scrollWidth > el.clientWidth + 1)
      .map((el) => el.className || el.tagName),
  );
  assert.deepEqual(
    overflow,
    [],
    JSON.stringify(page.viewportSize()) + " meluap: " + overflow,
  );
}
async function navigate(page, title) {
  if (page.viewportSize().width <= 1000)
    await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.getByRole("button", { name: title, exact: true }).click();
}
async function test(browser, url, width, height) {
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: width <= 1024,
  });
  page.setDefaultTimeout(25000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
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
    return route.fulfill({ json: { success: true, data } });
  });
  try {
    await page.goto(url);
    await page.locator("[name=email]").fill(user.email);
    await page.locator("[name=password]").fill("test-only");
    await check(page);
    await page.getByRole("button", { name: "Masuk", exact: true }).click();
    await page.locator(".bars").waitFor();
    await check(page);
    assert.equal(await page.locator(".bars > div").count(), 31);
    await navigate(page, "Transaksi");
    await page.locator(".actions").waitFor();
    await check(page);
    await page.getByRole("button", { name: "Tambah", exact: true }).click();
    await page.locator("select[name=walletId]").waitFor();
    await check(page);
    const save = page.getByRole("button", { name: "Simpan", exact: true });
    await save.scrollIntoViewIfNeeded();
    const box = await save.boundingBox();
    assert.ok(box.y >= 0 && box.y + box.height <= height + 1);
    await page.getByRole("button", { name: "Tutup" }).click();
    if (width === 390)
      await page.setViewportSize({ width: height, height: width });
    await navigate(page, "Laporan");
    await page.locator(".bars").waitFor();
    await check(page);
    assert.deepEqual(errors, []);
    console.log("OK", width, height);
  } finally {
    await page.close();
  }
}
const server = process.env.TEST_URL
  ? null
  : await preview({ preview: { host: "127.0.0.1", port: 4180 } });
try {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const [w, h] of [
      [320, 568],
      [360, 740],
      [390, 844],
      [430, 932],
      [568, 320],
      [844, 390],
      [768, 1024],
      [1024, 768],
      [1366, 768],
      [1920, 1080],
    ])
      await test(
        browser,
        process.env.TEST_URL || server.resolvedUrls.local[0],
        w,
        h,
      );
  } finally {
    await browser.close();
  }
} finally {
  await server?.close();
}
