import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";
const server = await preview({ preview: { host: "127.0.0.1", port: 4186 } });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(60000);
  const gate = Promise.withResolvers();
  const calls = [],
    errors = [];
  let refresh = 0,
    fail = true;
  p.on("pageerror", (e) => errors.push(e.message) && console.error(e.message));
  await p.route("**/api/v1/**", async (route) => {
    const url = new URL(route.request().url()),
      key = url.pathname.slice(8);
    const send = (data, status = 200) =>
      route.fulfill({
        status,
        json: { success: status === 200, message: "Kesalahan uji", data },
      });
    if (key === "auth/refresh") {
      refresh++;
      return send({
        user: { id: "1", name: "Tes", role: "user" },
        accessToken: "test" + refresh,
      });
    }
    if (key === "dashboard") {
      const month = url.searchParams.get("month");
      calls.push(month);
      if (month === "2") await gate.promise;
      if (month === "4" && fail) {
        fail = false;
        return send(null, 500);
      }
      if (month === "5" && refresh === 1) return send(null, 401);
      return send({
        totalBalance: month,
        summary: {},
        daily: [],
        period: { from: "2026-01-01", to: "2026-01-31" },
        wallets: [],
        recentTransactions: [],
      });
    }
    return send(null, 404);
  });
  await p.addInitScript(() => localStorage.setItem("ft-session", "1"));
  await p.goto(
    server.resolvedUrls.local[0] + "dashboard?month=1&year=2026&token=remove",
  );
  const select = (m) =>
    p.locator("[aria-label=Bulan]").evaluate((el, value) => {
      el.value = value;
      el.dispatchEvent(new Event("change", { bubbles: true }));
    }, String(m));
  const amount = (m) =>
    p
      .getByText("Rp " + m, { exact: true })
      .first()
      .waitFor();
  await amount(1);
  assert.ok(!p.url().includes("token"));
  await p.evaluate(() => {
    window.shell = document.querySelector("aside");
  });
  await select(2);
  await p.waitForSelector(".skeleton");
  await select(3);
  await amount(3);
  gate.resolve();
  await p.waitForTimeout(100);
  await amount(3);
  await select(1);
  await amount(1);
  assert.equal(calls.filter((x) => x === "1").length, 1);
  await select(4);
  await p.getByText("Coba lagi").press("Enter");
  console.log("Retry dipilih");
  await amount(4);
  await select(5);
  await amount(5);
  assert.equal(refresh, 2);
  await p.locator("[aria-label=Tahun]").fill("2025");
  await p.locator("[aria-label=Tahun]").press("Enter");
  await p.waitForURL(/year=2025/);
  assert.equal(
    await p.evaluate(() => document.querySelector("aside") === window.shell),
    true,
  );
  assert.deepEqual(errors, []);
  console.log("Period, race, cache, retry, session and layout OK", calls);
} finally {
  await browser.close();
  await server.close();
}
