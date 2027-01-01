"use strict";

// Run from backend/ after npm run build. This script never connects to the
// development DB, and never overwrites existing meteorological records.
const { createRequire } = require("node:module");
const { randomUUID } = require("node:crypto");
const { performance } = require("node:perf_hooks");
const path = require("node:path");
const os = require("node:os");

const local = createRequire(path.join(process.cwd(), "package.json"));
if (local("./package.json").name !== "backend") {
  throw new Error("Run this script from the Carbon Tracker backend directory.");
}
process.env.DB_NAME = "carbon_tracker_test";
process.env.NODE_ENV = "test";
delete process.env.CARBON_LIVE_WEATHER;
delete process.env.CARBON_INTEGRATION_TEST;

const request = local("supertest");
const app = local("./dist/app.js").default;
const { getPool } = local("./dist/db/pool.js");
const { hashPassword } = local("./dist/modules/auth/password.service.js");
const { getCurrentMonth, getDaysInMonth } = local("./dist/utils/calendar.js");
const { aggregate } = local("./dist/modules/weather/weather-data.js");

const tag = "perf-" + randomUUID();
const weatherSource = "PERF_TEST_" + tag;
const password = "Perf-" + randomUUID() + "!";
const emails = Array.from({ length: 100 }, (_, i) => tag + "-" + i + "@example.invalid");
const current = getCurrentMonth();
const [y, m] = current.split("-").map(Number);
const months = Array.from({ length: 24 }, (_, i) =>
  new Date(Date.UTC(y, m - 1 - 24 + i, 1)).toISOString().slice(0, 7),
);
const endMonth = months[23];
const pool = getPool();
const header = { "X-Carbon-Request": "1" };

let externalCalls = 0;
globalThis.fetch = async () => {
  externalCalls++;
  throw new Error("External network disabled during report benchmark.");
};

function ensure(condition, message) {
  if (!condition) throw new Error(message);
}
async function transaction(fn) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function seed() {
  const hash = await hashPassword(password);
  return transaction(async (db) => {
    const locations = await db.query(`
      SELECT id FROM public.weather_locations
      WHERE location_code='ERZURUM_CENTER' AND is_active
    `);
    ensure(locations.rowCount === 1, "Erzurum reference location missing.");
    const location = locations.rows[0].id;
    const factors = await db.query(`
      SELECT resource_type FROM public.emission_factors
      WHERE is_active AND resource_type IN ('ELECTRICITY','NATURAL_GAS','WATER')
    `);
    ensure(
      factors.rowCount === 3 && new Set(factors.rows.map((r) => r.resource_type)).size === 3,
      "Three active emission factors required.",
    );

    const users = await db.query(
      `
      INSERT INTO public.users(email, password_hash)
      SELECT email, $2 FROM unnest($1::text[]) AS t(email)
    `,
      [emails, hash],
    );
    const households = await db.query(
      `
      INSERT INTO public.households(user_id,location_id,default_members,
        default_has_gas,default_heating_type,default_gas_includes_heating,
        default_uses_electric_heater,default_uses_air_conditioner,
        default_has_garden,profile_completed)
      SELECT id, $2, 3, true, 'NATURAL_GAS', true, false, false, false, true
      FROM public.users WHERE email=ANY($1::text[])
    `,
      [emails, location],
    );
    const contexts = await db.query(
      `
      INSERT INTO public.household_months(household_id,location_id,month,members,
        has_gas,heating_type,gas_includes_heating,uses_electric_heater,
        uses_air_conditioner,has_garden)
      SELECT h.id,h.location_id,d.month,3,true,'NATURAL_GAS',true,false,false,false
      FROM public.households h JOIN public.users u ON u.id=h.user_id
      CROSS JOIN unnest($2::date[]) AS d(month)
      WHERE u.email=ANY($1::text[])
    `,
      [emails, months.map((x) => x + "-01")],
    );
    const records = await db.query(
      `
      INSERT INTO public.consumption_records(household_month_id,resource_type,
        quantity,emission_factor_id)
      SELECT m.id, f.resource_type,
        CASE f.resource_type
          WHEN 'ELECTRICITY' THEN 180 + (h.id % 50) + EXTRACT(MONTH FROM m.month)
          WHEN 'NATURAL_GAS' THEN 100 + (h.id % 30) + EXTRACT(MONTH FROM m.month)
          ELSE 10 + (h.id % 5)
        END, f.id
      FROM public.household_months m
      JOIN public.households h ON h.id=m.household_id
      JOIN public.users u ON u.id=h.user_id
      CROSS JOIN public.emission_factors f
      WHERE u.email=ANY($1::text[]) AND f.is_active
        AND f.resource_type IN ('ELECTRICITY','NATURAL_GAS','WATER')
    `,
      [emails],
    );
    ensure(
      users.rowCount === 100 &&
        households.rowCount === 100 &&
        contexts.rowCount === 2400 &&
        records.rowCount === 7200,
      "Unexpected seed record counts.",
    );

    let weatherInserted = 0;
    for (const month of months) {
      // Generate valid, clearly labelled synthetic aggregates with the existing
      // weather calculation function, without altering any real cached row.
      const days = getDaysInMonth(month);
      const t = Number(month.slice(5));
      const mean = Math.round(4 + 12 * Math.cos(((t - 7) * Math.PI) / 6));
      const daily = Array.from({ length: days }, (_, i) => ({
        date: month + "-" + String(i + 1).padStart(2, "0"),
        temperature_2m_mean: mean,
        temperature_2m_min: mean - 4,
        temperature_2m_max: mean + 4,
        precipitation_sum: 0,
        rain_sum: 0,
        snowfall_sum: 0,
        wind_speed_10m_max: 10,
        daylight_duration: 40000,
      }));
      const a = aggregate(month, daily);
      const inserted = await db.query(
        `
        INSERT INTO public.weather_monthly(location_id,month,average_temperature,
          minimum_temperature,maximum_temperature,total_precipitation_mm,
          total_rainfall_mm,total_snowfall_cm,snowfall_days,frost_days,
          average_daylight_seconds,average_daily_max_wind_kmh,total_hdd,
          expected_days,available_days,metric_coverage,is_complete,hdd_method,
          source,calculated_at)
        VALUES($1,$2::date,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,
          $16::jsonb,$17,$18,$19,now())
        ON CONFLICT(location_id,month) DO NOTHING
      `,
        [
          location,
          month + "-01",
          a.averageTemperature,
          a.minimumTemperature,
          a.maximumTemperature,
          a.totalPrecipitationMm,
          a.totalRainfallMm,
          a.totalSnowfallCm,
          a.snowfallDays,
          a.frostDays,
          a.averageDaylightSeconds,
          a.averageDailyMaxWindKmh,
          a.totalHdd,
          a.expectedDays,
          a.availableDays,
          JSON.stringify(a.metricCoverage),
          a.isComplete,
          a.hddMethod,
          weatherSource,
        ],
      );
      weatherInserted += inserted.rowCount;
    }
    console.table([
      {
        accounts: users.rowCount,
        households: households.rowCount,
        contexts: contexts.rowCount,
        consumption_records: records.rowCount,
        synthetic_weather_months: weatherInserted,
        existing_weather_months: 24 - weatherInserted,
      },
    ]);
  });
}

async function report(agent, month) {
  const start = performance.now();
  try {
    const response = await agent
      .get("/api/reports/history")
      .query({ endMonth: month, months: "12" })
      .timeout({ response: 15000, deadline: 20000 });
    const data = response.body?.data;
    const items = data?.items;
    const valid =
      response.status === 200 &&
      response.body?.success === true &&
      data?.endMonth === month &&
      data?.months === 12 &&
      Array.isArray(items) &&
      items.length === 12 &&
      items.every(
        (item, i) =>
          item.month === months[months.indexOf(month) - 11 + i] &&
          item.completeness === "COMPLETE" &&
          item.periodStatus === "CLOSED" &&
          item.members === 3 &&
          item.totalEstimatedEmissions !== null &&
          item.perPersonEstimatedEmissions !== null &&
          Array.isArray(item.resources) &&
          item.resources.length === 3 &&
          item.resources.every((r) => r.status === "RECORDED" && r.quantity !== null),
      );
    return { ms: performance.now() - start, ok: valid, status: response.status };
  } catch {
    return { ms: performance.now() - start, ok: false, status: "REQUEST_ERROR" };
  }
}
function percentile(sorted, p) {
  return sorted[Math.ceil(sorted.length * p) - 1];
}

async function main() {
  let safe = false;
  try {
    const db = await pool.query("SELECT current_database() AS database, version() AS version");
    ensure(db.rows[0].database === "carbon_tracker_test", "Wrong database; aborted.");
    safe = true;
    console.log("===== NFR-01 PERFORMANCE TEST =====");
    console.log("Run:", tag, "| Database:", db.rows[0].database);
    console.log("Period:", months[0], "through", endMonth);
    console.log("Platform:", os.platform(), os.release(), "| Node:", process.version);
    console.log(
      "CPU:",
      os.cpus()[0]?.model,
      "| Logical CPUs:",
      os.cpus().length,
      "| RAM GiB:",
      (os.totalmem() / 1024 ** 3).toFixed(2),
    );
    console.log(db.rows[0].version.split(",")[0]);
    console.log("===== SEED =====");
    await seed();

    console.log("===== 10 AUTHENTICATED USERS =====");
    const agents = [];
    for (let i = 0; i < 10; i++) {
      const agent = request.agent(app);
      const response = await agent
        .post("/api/auth/login")
        .set(header)
        .send({ email: emails[i], password })
        .timeout({ deadline: 20000 });
      ensure(response.status === 200, "Synthetic login failed.");
      agents.push(agent);
    }

    console.log("===== WARMUP: 100 REQUESTS =====");
    const warm = await Promise.all(
      agents.map(async (agent) => {
        const rows = [];
        for (let i = 0; i < 10; i++) rows.push(await report(agent, months[14 + i]));
        return rows;
      }),
    );
    ensure(
      warm.flat().every((x) => x.ok),
      "Warmup produced an invalid response.",
    );

    console.log("===== MEASURED: 1000 REQUESTS / 10 CONCURRENT USERS =====");
    const started = performance.now();
    const all = (
      await Promise.all(
        agents.map(async (agent, index) => {
          const rows = [];
          for (let i = 0; i < 100; i++)
            rows.push(await report(agent, months[11 + ((i + index) % 13)]));
          return rows;
        }),
      )
    ).flat();
    const elapsed = performance.now() - started;
    const sorted = all.map((x) => x.ms).sort((a, b) => a - b);
    const successful = all.filter((x) => x.ok).length;
    const fast = all.filter((x) => x.ok && x.ms < 2000).length;
    const successFastRate = (100 * fast) / all.length;
    console.table([
      {
        total: all.length,
        successful,
        failed: all.length - successful,
        valid_under_2000ms: fast,
        percent_valid_under_2000ms: successFastRate.toFixed(2),
        min_ms: sorted[0].toFixed(2),
        median_ms: percentile(sorted, 0.5).toFixed(2),
        p95_ms: percentile(sorted, 0.95).toFixed(2),
        max_ms: sorted[sorted.length - 1].toFixed(2),
        elapsed_seconds: (elapsed / 1000).toFixed(2),
        external_fetch_attempts: externalCalls,
      },
    ]);
    if (successful < all.length) {
      const failures = {};
      for (const x of all.filter((x) => !x.ok)) failures[x.status] = (failures[x.status] || 0) + 1;
      console.log("Failed response status counts:", failures);
    }
    const accepted = all.length === 1000 && successFastRate >= 95 && externalCalls === 0;
    console.log("NFR-01 latency criterion:", accepted ? "PASS" : "FAIL");
    if (!accepted || successful !== all.length) process.exitCode = 1;
  } finally {
    try {
      if (safe) {
        await transaction(async (client) => {
          const privateRows = await client.query(
            "DELETE FROM public.users WHERE email=ANY($1::text[])",
            [emails],
          );
          const weather = await client.query("DELETE FROM public.weather_monthly WHERE source=$1", [
            weatherSource,
          ]);
          console.log("===== CLEANUP =====");
          console.log("Synthetic accounts deleted:", privateRows.rowCount);
          console.log("Synthetic weather rows deleted:", weather.rowCount);
        });
      }
    } finally {
      await pool.end();
    }
  }
}
main().catch((error) => {
  console.error("Benchmark failed:", error?.code || error?.message || "unknown");
  process.exitCode = 1;
});
