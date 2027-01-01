// Chromium layout smoke test; default is real API + isolated PostgreSQL test database.
const assert = require("node:assert/strict");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const root = path.resolve(__dirname, "..");
process.chdir(path.join(root, "backend"));
const { createRequire } = require("node:module");
const backendRequire = createRequire(path.join(root, "backend", "package.json"));
const express = backendRequire("express");
const { chromium } = require(process.env.CARBON_PLAYWRIGHT_MODULE || "playwright");
const email = "layout-" + randomUUID() + "@example.invalid";
const password = "Test-" + randomUUID() + "!";
const header = { "X-Carbon-Request": "1" };
const now = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Istanbul" }).slice(0, 7);
const monthAt = (n) =>
  new Date(Date.UTC(+now.slice(0, 4), +now.slice(5, 7) - 1 + n, 1)).toISOString().slice(0, 7);
const profile = {
  id: "1",
  profileCompleted: true,
  members: 3,
  hasGas: true,
  heatingType: "NATURAL_GAS",
  gasIncludesHeating: true,
  usesElectricHeater: false,
  usesAirConditioner: false,
  hasGarden: false,
};
const types = ["ELECTRICITY", "NATURAL_GAS", "WATER"];
const quantity = ["250", "180", "12.500"];
async function main() {
  let pool,
    server,
    browser,
    safe = false;
  const checks = [];
  try {
    const web = express();
    {
      assert.equal(process.env.DB_NAME, "carbon_tracker_test", "Explicit test database required");
      assert.equal(process.env.NODE_ENV, "test");
      const app = backendRequire("./dist/app.js").default;
      pool = backendRequire("./dist/db/pool.js").getPool();
      assert.equal(
        (await pool.query("SELECT current_database() AS name")).rows[0].name,
        "carbon_tracker_test",
      );
      safe = true;
      const request = backendRequire("supertest"),
        agent = request.agent(app);
      const post = async (p, d, status) => {
        const r = await agent.post(p).set(header).send(d);
        assert.equal(r.status, status, p);
        return r;
      };
      const put = async (p, d, status) =>
        assert.equal((await agent.put(p).set(header).send(d)).status, status, p);
      await post("/api/auth/register", { email, password }, 201);
      await post("/api/auth/login", { email, password }, 200);

      const { id, profileCompleted, ...fields } = profile;
      await put("/api/household", fields, 200);
      for (const m of [monthAt(-2), monthAt(-1), now]) {
        await put("/api/household/months/" + m, fields, 201);
        for (let i = 0; i < types.length; i++)
          await post(
            "/api/consumption",
            { month: m, resourceType: types[i], quantity: quantity[i] },
            201,
          );
      }
      await put("/api/goals/" + now, { targetKgCo2e: "400" }, 201);
      await put("/api/household/months/" + monthAt(1), fields, 201);
      await put("/api/goals/" + monthAt(1), { targetKgCo2e: "400" }, 201);
      web.use((req, res, next) => (req.path.startsWith("/api/") ? app(req, res, next) : next()));
    }
    const dist = path.join(root, "frontend", "dist");
    web.use(express.static(dist));
    web.get(/.*/, (_req, res) => res.sendFile(path.join(dist, "index.html")));
    server = await new Promise((resolve, reject) => {
      const s = web.listen(5173, "127.0.0.1", () => resolve(s));
      s.on("error", reject);
    });
    const url = "http://127.0.0.1:" + server.address().port;
    browser = await chromium.launch(
      process.env.CARBON_CHROME_PATH
        ? { executablePath: process.env.CARBON_CHROME_PATH, headless: true, args: ["--no-sandbox"] }
        : { channel: "chrome", headless: true },
    );
    for (const width of [360, 768, 1440]) {
      const context = await browser.newContext({ viewport: { width, height: 800 } });
      const page = await context.newPage();
      let errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("response", (r) => {
        if (
          r.url().includes("/api/") &&
          r.status() >= 400 &&
          !(r.url().endsWith("/api/auth/me") && r.status() === 401)
        )
          errors.push(r.status() + " " + new URL(r.url()).pathname);
      });
      const wait = async () => {
        await page.waitForLoadState("networkidle", { timeout: 45000 });
        await page.waitForFunction(
          () =>
            !Array.from(document.querySelectorAll("[role=status]")).some((el) =>
              /yükleniyor|kontrol ediliyor/i.test(el.textContent),
            ),
          {},
          { timeout: 45000 },
        );
      };
      const verify = async (name) => {
        await wait();
        const overflow = await page.evaluate(() => ({
          viewport: document.documentElement.clientWidth,
          document: document.documentElement.scrollWidth,
        }));
        const alerts = await page.locator("[role=alert]").allTextContents();
        assert.equal(errors.length, 0, name + " " + errors.join("; "));
        assert.equal(alerts.length, 0, name + " " + alerts.join("; "));
        assert.ok(overflow.document <= overflow.viewport, name + " " + JSON.stringify(overflow));
        checks.push({ width, screen: name, result: "PASS" });
        console.log(width + "px " + name + " PASS");
      };
      for (const route of ["/login", "/register"]) {
        await page.goto(url + route);
        await page.locator(".auth-card h2").waitFor();
        await verify(route);
      }
      await page.goto(url + "/login");
      await page.locator('input[type="email"]').fill(email);
      await page.locator('input[type="password"]').fill(password);
      await page.locator('input[type="password"]').press("Enter");
      await page.waitForURL("**/dashboard");
      for (const route of [
        "/dashboard",
        "/household",
        "/consumption",
        "/reports",
        "/comparison",
        "/weather",
        "/advice",
        "/goals",
      ]) {
        if (route !== "/dashboard")
          await page.goto(
            url +
              route +
              (["/comparison", "/advice", "/weather"].includes(route)
                ? "?month=" + monthAt(-1)
                : ""),
          );
        await page.locator(".carbon-page h2").first().waitFor({ timeout: 45000 });
        if (route === "/dashboard") {
          await page.locator(".tour-skip").click();
          await page.locator("dialog.tour").waitFor({ state: "detached" });
        }
        if (route === "/reports") {
          await page.getByLabel("Geçmiş dönem").selectOption("12");
          await page.getByRole("heading", { name: "Son 12 ay" }).waitFor();
          for (const resource of types) {
            await page.getByLabel("Grafik kaynağı").selectOption(resource);
            const chart = page.locator(".carbon-consumption-history canvas");
            await chart.waitFor();
            assert(await chart.evaluate((el) => el.width > 0 && el.height > 0));
          }
          await page
            .locator(".carbon-report-table tbody tr")
            .first()
            .waitFor({ state: "attached" });
          for (const summary of await page.locator("details summary").all()) await summary.click();
        }
        if (route === "/advice") {
          const b = page.locator(".advice-action button").first();
          await b.click({ timeout: 5000 });
          await page.reload();
          await page
            .locator('.advice-action button[aria-pressed="true"]')
            .first()
            .waitFor({ timeout: 5000 });
          await b.click();
          if ((await b.getAttribute("aria-pressed")) !== "false") throw Error("toggle");
          await page.locator("input[type=month]").fill(monthAt(-2));
          await page.waitForURL("**/advice?month=" + monthAt(-2), { timeout: 5000 });
          await page.reload();
          if ((await page.locator("input[type=month]").inputValue()) !== monthAt(-2))
            throw Error("month");
          console.log("PASS toggle/reload/month");
        }
        if (route === "/advice") {
          await page.locator(".advice-action button").first().waitFor();
          for (const open of [false, true]) {
            if (open) {
              await page.locator(".decision-list > summary").first().click();
              await page.getByText("Teknik ayrıntılar").first().click();
              await verify("/advice-details");
            }
            const rows = await page
              .locator(".advice-card")
              .evaluateAll((cards) =>
                cards.map((c) => [
                  c.getBoundingClientRect().top,
                  c.querySelector("button").getBoundingClientRect().bottom,
                ]),
              );
            for (const [top, bottom] of rows)
              assert(
                rows.every(([t, b]) => t !== top || Math.abs(b - bottom) < 1),
                "alignment",
              );
            console.log("aligned", open, rows.length);
          }
        }
        if (route === "/consumption") {
          await page.getByLabel("Su miktarı (m³)").waitFor({ timeout: 5000 });
          assert.equal(await page.getByLabel("Su miktarı (m³)").inputValue(), "12,5");
          assert.equal(await page.getByLabel("Doğal gaz miktarı (Sm³)").inputValue(), "180");
          console.log("decimal PASS");
        }
        await verify(route);
        if (route === "/goals") {
          await page.getByRole("progressbar").waitFor();
          const target = page.getByLabel("Hedef (kg CO₂e / ay)");
          const value = String(400 + width);
          await target.fill(value);
          await page.getByRole("button", { name: "Hedefi kaydet" }).click();
          await page.getByText("Aylık karbon hedefi kaydedildi.").waitFor();
          await page.reload();
          await page.getByRole("progressbar").waitFor();
          assert.equal(await target.inputValue(), value);
          await page.goto(url + "/goals?month=" + monthAt(1));
          await page.locator(".carbon-page h2").first().waitFor();
          await verify("/future-goals");
        }
      }
      await page.goto(url + "/dashboard");
      await page.getByRole("button", { name: "Hesabımı sil" }).click();
      await page.getByRole("heading", { name: "Hesabı kalıcı olarak sil" }).waitFor();
      await verify("/account-deletion");
      await page.getByRole("button", { name: "Vazgeç" }).click();
      await page.getByRole("button", { name: "Çıkış Yap" }).click();
      await page.waitForURL("**/login");
      assert.equal(errors.length, 0, errors.join(" "));
      await context.close();
    }
    console.table(checks);
    console.log("REAL API LAYOUT" + ": " + checks.length + " PASS");
  } finally {
    if (browser) await browser.close();
    if (server) await new Promise((resolve) => server.close(resolve));
    if (pool) {
      try {
        if (safe) {
          await pool.query("DELETE FROM public.users WHERE email=$1", [email]);
          console.log("Temporary account cleaned.");
        }
      } finally {
        await pool.end();
      }
    }
  }
}
main().catch((e) => {
  console.error(e.stack);
  process.exitCode = 1;
});
