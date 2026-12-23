import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { preview } from "vite";

// Run against a completed build, e.g. node deploy/check.mjs production dist
const [, , environment, outDir = "dist"] = process.argv;
assert.ok(["production", "uat"].includes(environment));
const server = await preview({ build: { outDir }, preview: { host: "127.0.0.1", port: 0 } });
try {
  const base = "http://127.0.0.1:" + server.httpServer.address().port;
  const get = path => fetch(base + path, { headers: { Accept: "text/html" } });
  for (const file of readdirSync(outDir + "/assets").filter(file => file.endsWith(".js"))) {
    assert.ok(!readFileSync(outDir + "/assets/" + file, "utf8").includes("src/lib/analytics.ts"), file);
  }
  const page = await get("/");
  assert.equal(page.status, 200);
  assert.match(page.headers.get("content-security-policy"), /frame-ancestors 'self'/);
  const html = await page.text();
  const policy = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  assert.doesNotMatch(html, /src\/lib\/analytics\.ts|ws:\/\/localhost|vdspbck\.gift360\.io/);
  assert.doesNotMatch(policy, /img-src[^;]*\shttps:(?:\s|;)/);
  const images = policy.match(/img-src ([^;]+)/)[1].split(/\s+/);
  assert.ok(!images.some(source => source.includes("*") || source === "https:"));
  for (const host of ["cdn.brandfetch.io", "images.sabbpe.com", "giftbig.s3.amazonaws.com"]) {
    assert.ok(images.includes("https://" + host), host);
  }
  for (const host of [
    "d1ssr5uvl3uuv0.cloudfront.net", "static-uat.woohoo.in",
    "athena-test-customer-assets.s3.ap-south-1.amazonaws.com", "gbdev.s3.amazonaws.com",
  ]) {
    assert.equal(images.includes("https://" + host), environment === "uat", host);
  }
  assert.ok(!images.includes("https://drive.google.com"));
  assert.match(policy, /style-src[^;]*'sha256-/);
  assert.equal(/style-src[^;]*'unsafe-inline'/.test(policy), environment === 'uat');
  assert.doesNotMatch(policy, /script-src[^;]*'unsafe-inline'/);
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)/);
  if (environment === "production") {
    assert.doesNotMatch(policy, /uat\.|testpay\.|pgtest\.|vdspbck\.sabbpe|gvauth\.sabbpe/);
    assert.match(policy, /vdspbckprod\.sabbpe\.com/);
  } else {
    assert.match(policy, /pymntsuat\.sabbpe\.com/);
  }
  for (const path of ["/adminer.php", "/config/databases.yml", "/elmah.axd", "/missing.js", "/missing.css", "/missing.png", "/.git/config", "/.env", "/WEB-INF/web.xml", "/brands/adminer.php", "/unknown.route"]) {
    assert.equal((await get(path)).status, 404, path);
  }
  assert.equal((await get("/cart?review=AE%2Fitem%2F25.00")).status, 200);
  for (const path of ["/brands/fixture", "/brands/ABC.123", "/voucher/EGV.2026.01", "/my-orders/ORD.123/checkout", "/orders/ORD.123", "/blogs/blog.one", "/faq/a.b", "/payment-result"]) {
    const response = await get(path);
    assert.equal(response.status, 200, path);
    assert.equal(await response.text(), html, path);
  }
  assert.match(policy, /script-src[^;]*https:\/\/ebz-static\.s3\.ap-south-1\.amazonaws\.com\/easecheckout\/easebuzz-checkout\.js/);
  const notices = await get("/THIRD-PARTY-NOTICES.txt");
  assert.equal(notices.status, 200);
  assert.match(await notices.text(), /Permission is hereby granted/);
  const icon = await get("/favicon.ico");
  assert.equal(icon.status, 200);
  assert.match(icon.headers.get("content-type"), /^image\//);
  assert.deepEqual([...new Uint8Array(await icon.arrayBuffer()).slice(0, 4)], [0,0,1,0]);
  console.log(environment + " preview checks passed");
} finally {
  server.httpServer.close();
}
