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
  totalBalance: "75000",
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
        "html,body,header,.heading,.workspace,.line,.metrics,article,.modal,.login,.access,aside,.input,.bars",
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
  if (process.env.TEST_URL) page.setDefaultNavigationTimeout(60000);
  const errors = [];
  let writes = 0;
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/api/v1/**", (route) => {
    const path = new URL(route.request().url()).pathname.slice(8);
    if (path === "chat" && route.request().postDataJSON().message.startsWith("Simulasi"))
      return route.fulfill({ json: { success: true, data: {
        reply: "Target Rp 1.000.000.000",
        scenarios: [{ monthly: "Rp 50.000.000", share: "50%", duration: "20 bulan" }],
      } } });
    if (path === "chat")
      return route.fulfill({
        json: {
          success: true,
          data: {
            reply: "Draf pengeluaran Rp 15.000",
            draft: {
              amount: "15000",
              type: "expense",
              description: "Makan siang",
            },
          },
        },
      });
    if (path === "transactions" && route.request().method() === "POST")
      writes++;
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
    await page.locator(".today time").waitFor();
    if ([320, 1366].includes(width)) {
      await page.getByRole("button", { name: "Buka FinTrack AI" }).click();
      const panel = page.getByRole("dialog", { name: "FinTrack AI" });
      await panel.getByText(/Pesan dikirim ke Google Gemini/).waitFor();
      assert.equal(await panel.getByRole("checkbox").count(), 0);
      const input = page.getByRole("textbox", { name: "Pesan" });
      await input.fill("Simulasi tabungan 1m dengan gaji 100 juta");
      await input.press("Enter");
      await panel.getByRole("cell", { name: "20 bulan" }).waitFor();
      assert.ok(await panel.locator(".ai-log").evaluate(el => el.scrollWidth <= el.clientWidth));
      await input.fill("Catat makan siang 15 ribu");
      await input.press("Enter");
      await page.getByText("Tinjau transaksi").click();
      assert.equal(await page.locator("[name=amount]").inputValue(), "15000");
      assert.equal(writes, 0);
      await page.locator("[name=walletId]").selectOption("1");
      await page.locator("[name=categoryId]").selectOption("3");
      await page.getByRole("button", { name: "Simpan", exact: true }).click();
      await page.getByText("Transaksi berhasil disimpan.").waitFor();
      assert.equal(writes, 1);
      await page.getByRole("button", { name: "Tutup asisten" }).click();
    }
    if (width === 1366) {
      const balance = page.locator(".metrics article:first-child h3");
      await page.getByRole("button", { name: "Sembunyikan saldo" }).click();
      await page.waitForTimeout(500);
      assert.equal(await balance.textContent(), "••••••");
      assert.equal(await balance.getAttribute("aria-label"), null);
      await page.getByRole("button", { name: "Tampilkan saldo" }).click();
      await balance.getByText("Rp 75.000", { exact: true }).waitFor();
    }
    if (width === 1366) {
      assert.ok((await page.locator(".heading").boundingBox()).y <= 20);
      await page.waitForSelector("html.lenis");
      await page.mouse.move(600, 350);
      await page.mouse.wheel(0, 240);
      await page.waitForFunction(() => window.scrollY > 0);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.waitForSelector("html.lenis", { state: "detached" });
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.waitForSelector("html.lenis");
    }
    const trigger = page.getByRole("button", {
      name: "Menu akun " + user.name,
    });
    await trigger.click();
    const profile = page.getByRole("link", { name: "Profil saya" });
    assert.equal(await profile.count(), 1);
    const logo = page.locator(".logo img:visible");
    assert.ok(await logo.evaluate((img) => img.naturalWidth > 0));
    assert.equal(await page.locator("aside .account b").count(), 0);
    assert.equal(await profile.getAttribute("href"), "/profile");
    await check(page);
    await page.keyboard.press("Escape");
    assert.equal(await trigger.getAttribute("aria-expanded"), "false");
    if (width > 1000) {
      await page.getByRole("button", { name: "Ciutkan sidebar" }).click();
      await page.waitForFunction(
        () => document.querySelector("aside").offsetWidth === 80,
      );
      await check(page);
      await page.getByRole("button", { name: "Perluas sidebar" }).click();
      await page.waitForFunction(
        () => document.querySelector("aside").offsetWidth === 246,
      );
    } else {
      await page.getByRole("button", { name: "Menu", exact: true }).click();
    }
    const theme = page.getByRole("button", { name: "Mode gelap" });
    await theme.click();
    assert.equal(await theme.getAttribute("aria-pressed"), "true");
    if (width <= 1000)
      await page.getByRole("button", { name: "Menu", exact: true }).click();
    await check(page);
    assert.equal(await page.locator(".bars > div").count(), 31);
    await navigate(page, "Transaksi");
    await page.locator(".actions").waitFor();
    if (width === 1366) await page.waitForFunction(() => window.scrollY === 0);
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
    ].filter(([width]) => width >= Number(process.env.MIN_VIEWPORT || 0)))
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
