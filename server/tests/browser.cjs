const { chromium } = require("../../client/node_modules/playwright-core");
const { once } = require("node:events");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const express = require("express");
const path = require("node:path");
async function run() {
  assert.equal(process.env.NODE_ENV, "test");
  assert.equal(process.env.DB_HOST, "127.0.0.1");
  assert.equal(process.env.DB_NAME, "fintrack_test");
  require("./mock-gemini.cjs")();
  const host = express();
  const server = host.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port;
  process.env.CORS_ORIGINS = base;
  process.env.JWT_SECRET = randomUUID();
  const dist = path.resolve(__dirname, "../../client/dist");
  const api = require("../src/app");
  host.use((req, res, next) =>
    req.path.startsWith("/api/") ? api(req, res, next) : next(),
  );
  host.use(express.static(dist));
  host.get("/{*path}", (req, res) =>
    res.sendFile(path.join(dist, "index.html")),
  );
  const browser = await chromium.launch({ channel: "chrome" });
  const p = await browser.newPage();
  p.setDefaultTimeout(45000);
  const failures = [];
  p.on("pageerror", (e) => failures.push(e.message));
  const button = (name) => p.getByRole("button", { name, exact: true }).click();
  const field = (k, v) => p.locator("[name=" + k + "]").fill(v);
  const nav = (name) =>
    p.locator("nav").getByText(name, { exact: true }).click();
  const visible = (t) => p.getByText(t, { exact: true }).first().waitFor();
  const secret = randomUUID();
  async function account(n) {
    await button("Daftar sekarang");
    await field("name", "Account " + n);
    await field("email", n + "@example.org");
    await field("password", secret);
    await field("confirmation", secret + "x");
    await button("Buat akun");
    await visible("Konfirmasi kata sandi tidak cocok.");
    await field("confirmation", secret);
    await button("Buat akun");
    await p.waitForURL(base + "/login");
    await visible("Akun berhasil dibuat. Silakan masuk.");
    assert.equal(
      (await p.context().cookies()).some((c) => c.name === "ft_refresh"),
      false,
    );
    await field("email", n + "@example.org");
    await field("password", secret);
    await button("Masuk");
    await p.waitForSelector(".metrics");
  }
  async function edit(values, add) {
    await button(add ? "Tambah" : "Ubah");
    for (const [k, v] of Object.entries(values)) {
      const input = p.locator("form.modal [name=" + k + "]");
      if (typeof v === "number") await input.selectOption({ index: v });
      else await input.fill(v);
    }
    const saved = p.waitForResponse(
      (r) =>
        r.request().method() === (add ? "POST" : "PATCH") &&
        r.url().includes("/api/v1/"),
    );
    await button("Simpan");
    assert.ok((await saved).ok());
    await p.locator(".modal").waitFor({ state: "detached" });
    await p.locator(".actions").first().waitFor();
  }
  try {
    await p.goto(base + "/wallets");
    await p.waitForURL(base + "/login");
    await account("alpha");
    console.log("Auth OK");
    await p.goto(base + "/register");
    await p.waitForSelector(".metrics");
    assert.equal(new URL(p.url()).pathname, "/dashboard");
    await button("Bulan sebelumnya");
    await p.waitForSelector(".metrics");
    await button("Bulan berikutnya");
    await nav("Dompet");
    await edit({ name: "Tunai", type: 1, balance: "100000" }, true);
    await edit({ name: "Dana" }, false);
    await visible("Dana");
    await nav("Kategori");
    await edit({ name: "Makan", type: 2 }, true);
    await edit({ name: "Konsumsi" }, false);
    await visible("Konsumsi");
    await nav("Transaksi");
    await edit(
      { walletId: 1, categoryId: 1, amount: "20000", description: "Siang" },
      true,
    );
    await edit({ amount: "25000" }, false);
    await p.locator("input[type=search]").fill("Siang");
    await p.waitForURL(/search=Siang/);
    await p.selectOption('[aria-label="Urutkan tanggal"]', "asc");
    await p.waitForURL(/sort=asc/);
    await p.reload();
    await visible("Siang");
    await nav("Anggaran");
    await edit({ categoryId: 1, amount: "50000" }, true);
    await edit({ amount: "60000" }, false);
    await nav("Target tabungan");
    await edit(
      { name: "Laptop", targetAmount: "7000000", deadline: "2028-12-01" },
      true,
    );
    await edit({ savedAmount: "10000" }, false);
    console.log("Create and update OK");
    await nav("Laporan");
    await p.waitForSelector(".bars");
    await p.getByRole("button", { name: /^Menu akun / }).click();
    await p.getByRole("link", { name: "Profil saya" }).click();
    await button("Ubah nama");
    await field("name", "Alpha Test");
    await button("Simpan");
    await p.getByRole("heading", { name: "Alpha Test" }).waitFor();
    await p.goBack();
    await p.waitForSelector(".bars");
    await p.goForward();
    await button("Ubah nama");
    await button("Tutup");
    await nav("Ringkasan");
    await visible("Rp 75.000");
    await button("Buka FinTrack AI");
    await button("Ringkasan bulan ini");
    await p.getByRole("log").getByText(/Pengeluaran: Rp 25.000/).waitFor();
    const chat = p.getByRole("textbox", { name: "Pesan" });
    await chat.fill("Catat Konsumsi 15 ribu dari Dana");
    await chat.press("Enter");
    await button("Tinjau transaksi");
    assert.equal(await p.locator("[name=amount]").inputValue(), "15000");
    assert.ok(await p.locator("[name=walletId]").inputValue());
    assert.ok(await p.locator("[name=categoryId]").inputValue());
    await button("Tutup");
    await button("Tutup asisten");
    await button("Sembunyikan saldo");
    assert.equal(await p.getByText("Rp 75.000", { exact: true }).count(), 0);
    await p.getByRole("button", { name: /^Menu akun / }).click();
    await button("Keluar");
    await p.waitForURL(base + "/login");
    await account("beta");
    await nav("Dompet");
    await p.waitForSelector(".empty");
    assert.equal(await p.getByText("Dana", { exact: true }).count(), 0);
    await p.getByRole("button", { name: /^Menu akun / }).click();
    await button("Keluar");
    await field("email", "alpha@example.org");
    await field("password", secret);
    await button("Masuk");
    await p.waitForSelector(".metrics");
    p.on("dialog", (dialog) => dialog.accept());
    for (const menu of [
      "Target tabungan",
      "Anggaran",
      "Transaksi",
      "Kategori",
      "Dompet",
    ]) {
      await nav(menu);
      await button("Hapus");
      await p.waitForSelector(".empty");
    }
    await p.goto(base + "/tidak-ada");
    await visible("Halaman tidak ditemukan");
    assert.deepEqual(failures, []);
    console.log("Browser PostgreSQL OK");
  } catch (e) {
    console.error(
      new URL(p.url()).pathname,
      await p.locator("[role=alert]").allTextContents(),
      failures,
    );
    throw e;
  } finally {
    await browser.close();
    server.close();
    await require("../src/models/database").getDatabase().close();
  }
}
run().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
