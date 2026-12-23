import { createHash } from "node:crypto";
import { validateBuildEnvironment } from "./buildEnvironment";
import { existsSync, readdirSync } from "node:fs";
import { resolve, sep } from "node:path";
import type { Plugin } from "vite";

const imageHosts = [
  "cdn.brandfetch.io", "images.sabbpe.com", "giftbig.s3.amazonaws.com",
  "images.gift360.io", "99paisa.s3.ap-south-1.amazonaws.com", "ebz-static.s3.ap-south-1.amazonaws.com",
  "images.unsplash.com", "m.media-amazon.com", "static0.gamerantimages.com",
  "thebrandhopper.com", "1000logos.net", "assets.entrepreneur.com", "assets.myhubble.money",
  "encrypted-tbn0.gstatic.com", "img.businessoffashion.com", "indiatechdesk.com", "oppositehq.com",
  "picsum.photos", "fastly.picsum.photos", "upload.wikimedia.org", "upload-os-bbs.hoyolab.com",
  "www.adivaha.com", "www.adivaha.shop", "at.valuedesign.co.in", "cards.vdwebapi.com",
  "www.google-analytics.com", "www.googletagmanager.com",
  "c.clarity.ms", "c.bing.com",
];

const fileLikeExtension = /\.(?:php\d?|phtml|phar|asp|aspx|ashx|asmx|axd|jsp|jspx|cgi|pl|py|rb|do|action|htaccess|env|ini|conf|config|ya?ml|sql|db|sqlite|log|bak|old|orig|save|swp|swo|pem|key|crt|cer|der|p12|pfx|jks|map|js|mjs|cjs|css|png|jpe?g|gif|svg|ico|webp|avif|woff2?|ttf|otf|eot|txt|xml|json|html?|wasm|webmanifest|mp4|webm|mp3|pdf|zip|gz|br|tar)$/i;
const dottedSpaRoute = /^\/(?:brands|voucher|orders|blogs|faq)\/[^/]+\/?$/i;

function isMissingFileLikeRoute(path: string) {
  if (fileLikeExtension.test(path)) return true;
  return /\/[^/]*\.[^/]+\/?$/.test(path) && !dottedSpaRoute.test(path);
}

function policy(uat: boolean, styles: Set<string>) {
  const api = uat
    ? "https://gvauth.sabbpe.com https://vdspbck.sabbpe.com https://pymntsuat.sabbpe.com https://notificationsuat.sabbpe.com"
    : "https://gvauthprod.sabbpe.com https://vdspbckprod.sabbpe.com https://pymnts.sabbpe.com https://notifications.sabbpe.com";
  const atom = uat ? "https://pgtest.atomtech.in" : "https://psa.atomtech.in";
  const payments = uat ? "https://testpay.easebuzz.in" : "https://pay.easebuzz.in https://hyd-pay.easebuzz.in";
  const checkout = uat ? "https://checkoutuat.sabbpe.com" : "https://checkout.sabbpe.com";
  return [
    "default-src 'self'", "base-uri 'self'", "object-src 'none'", "form-action 'self'",
    "media-src 'self' blob: data:", "worker-src 'self' blob:",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob: " + imageHosts.map(host => "https://" + host).join(" ") +
      (uat
        ? " https://vdspbck.sabbpe.com https://gbdev.s3.amazonaws.com https://d1ssr5uvl3uuv0.cloudfront.net" +
          " https://static-uat.woohoo.in https://athena-test-customer-assets.s3.ap-south-1.amazonaws.com"
        : " https://vdspbckprod.sabbpe.com"),
    "style-src 'self' " + (uat ? "'unsafe-inline' " : "") + "https://fonts.googleapis.com " + [...styles].sort().join(" "),
    "script-src 'self' https://www.clarity.ms https://scripts.clarity.ms https://cdnjs.cloudflare.com https://www.googletagmanager.com https://www.google-analytics.com https://challenges.cloudflare.com https://ebz-static.s3.ap-south-1.amazonaws.com/easecheckout/easebuzz-checkout.js " + atom + " " + checkout,
    "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://paynetz.atomtech.in https://challenges.cloudflare.com " + payments + " " + atom + " " + checkout,
    "connect-src 'self' blob: https://*.clarity.ms https://www.google-analytics.com https://region1.google-analytics.com https://www.googletagmanager.com https://paynetz.atomtech.in https://api.postalpincode.in https://nominatim.openstreetmap.org https://ipapi.co https://flipkartsupercoin.woohoo.in https://at.valuedesign.co.in https://cards.vdwebapi.com https://*.amazonaws.com https://challenges.cloudflare.com " + api + " " + payments + " " + atom + " " + checkout,
  ].join("; ");
}

export function checkoutSecurity(): Plugin {
  const styles = new Set<string>();
  let uat = false;
  const hash = (css: string) => styles.add("'sha256-" +
    createHash("sha256").update(css.replace(/\r\n?/g, "\n")).digest("base64") + "'");
  return {
    name: "gift360-web-security",
    enforce: "pre",
    configResolved(config) {
      validateBuildEnvironment(config);
      uat = config.mode !== "production";
    },
    buildStart() { styles.clear(); },
    transform(code, id) {
      // React inserts these literal style blocks as text nodes. Hash only static CSS.
      if (id.endsWith(".tsx")) {
        for (const match of code.matchAll(/<style>\{\x60([\s\S]*?)\x60\}<\/style>/g)) {
          if (/\$\{|\\/.test(match[1])) this.error("Move dynamic style blocks to CSS: " + id);
          hash(match[1]);
        }
      }
      if (id.endsWith("/sonner/dist/index.mjs")) {
        const css = code.match(/\x60(:where\(html\[dir=[^\x60]+)\x60/);
        if (css) hash(css[1]);
      }
      if (id.replace(/\\/g, "/").endsWith("/@radix-ui/react-scroll-area/dist/index.mjs")) {
        const css = code.match(/__html:\s*\x60([^\x60]+)\x60/);
        if (!css) this.error("Unable to locate Radix ScrollArea inline styles: " + id);
        else hash(css[1]);
      }
      // Radix dialogs inject a runtime-computed scroll-lock stylesheet whose
      // text varies with scrollbar width, so it cannot be CSP-hashed. Route it
      // through constructable stylesheets (CSSOM) instead of a <style> node.
      if (id.replace(/\\/g, "/").split("?")[0].endsWith("/react-style-singleton/dist/es2015/singleton.js")) {
        const marker = "function makeStyleTag() {";
        const start = code.indexOf(marker);
        if (start === -1) this.error("Unable to locate react-style-singleton style injection: " + id);
        else return code.slice(0, start) + [
          "export var stylesheetSingleton = function () {",
          "  var counter = 0;",
          "  var sheet = null;",
          "  return {",
          "    add: function (style) {",
          "      if (counter === 0 && typeof document !== 'undefined' && 'adoptedStyleSheets' in document && typeof CSSStyleSheet === 'function') {",
          "        try {",
          "          sheet = new CSSStyleSheet();",
          "          sheet.replaceSync(style);",
          "          document.adoptedStyleSheets = document.adoptedStyleSheets.concat([sheet]);",
          "        } catch (error) {",
          "          sheet = null;",
          "        }",
          "      }",
          "      counter++;",
          "    },",
          "    remove: function () {",
          "      counter--;",
          "      if (counter <= 0 && sheet) {",
          "        try {",
          "          document.adoptedStyleSheets = document.adoptedStyleSheets.filter(function (item) { return item !== sheet; });",
          "        } catch (error) {}",
          "        sheet = null;",
          "      }",
          "    }",
          "  };",
          "};",
        ].join("\n");
      }
    },
    transformIndexHtml(html, ctx) {
      if (ctx.server) return html;
      return html.replace('<meta charset="UTF-8" />', '<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="' +
        policy(uat, styles) + '">');
    },
    writeBundle(options) {
      if (!options.dir) return;
      const restricted = readdirSync(options.dir, { recursive: true, encoding: "utf8" }).some(file =>
        /(?:^|[\\/])(?:\.(?!well-known(?:[\\/]|$))|WEB-INF(?:[\\/]|$)|META-INF(?:[\\/]|$))|\.(?:pem|key|p12|pfx|jks|map)$/i.test(file)
      );
      if (restricted) this.error("Restricted file found in deployment output");
    },
    configurePreviewServer(server) {
      const root = resolve(server.config.root, server.config.build.outDir);
      server.middlewares.use((req, res, next) => {
        res.setHeader("Content-Security-Policy", "frame-ancestors 'self'");
        let path;
        try { path = decodeURIComponent((req.url || "/").split("?")[0]); }
        catch { res.statusCode = 400; res.end(); return; }
        if (/(?:^|[\\/])(?:\.(?!well-known(?:\/|$))|WEB-INF(?:\/|$)|META-INF(?:\/|$))/i.test(path)) {
          res.statusCode = 404;
          res.end();
          return;
        }
        if (isMissingFileLikeRoute(path)) {
          const file = resolve(root, "." + path);
          if (!file.startsWith(root + sep) || !existsSync(file)) {
            res.statusCode = 404;
            res.end();
            return;
          }
        }
        next();
      });
    },
  };
}
