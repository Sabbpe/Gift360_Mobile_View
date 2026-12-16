import type { ResolvedConfig } from "vite";

// Hostnames from the existing CSP. Exact paths remain supplied by release configuration.
export function validateBuildEnvironment(config: ResolvedConfig) {
  if (config.command !== "build") return;
  const { mode, env } = config;
  if (!["production", "uat", "development"].includes(mode)) {
    throw new Error("Unsupported release mode: " + mode);
  }
  const prod = mode === "production";
  const frontend = prod ? "gift360.io" : "uat.gift360.io";
  const catalogue = prod ? "vdspbckprod.sabbpe.com" : "vdspbck.sabbpe.com";
  const payments = prod ? "pymnts.sabbpe.com" : "pymntsuat.sabbpe.com";
  const hosts: Record<string, string> = {
    VITE_SABBPE_FRONTEND_URL: frontend,
    VITE_AUTH_API_URL: prod ? "gvauthprod.sabbpe.com" : "gvauth.sabbpe.com",
    VITE_BRAND_API_URL: catalogue,
    VITE_GIFTCARD_API_URL: catalogue,
    VITE_PAYMENT_API_URL: payments,
    VITE_PAYMENT_RETURN_URL: frontend,
    VITE_PAYMENT_RETURN_BACKEND_URL: payments,
    VITE_MAIL_URL: prod ? "notifications.sabbpe.com" : "notificationsuat.sabbpe.com",
    VITE_ATOM_SCRIPT_URL: prod ? "psa.atomtech.in" : "pgtest.atomtech.in",
    VITE_EASEBUZZ_PAYMENT_URL: prod ? "pay.easebuzz.in" : "testpay.easebuzz.in",
    VITE_EASEBUZZ_CALLBACK_URL: payments,
  };
  if (env.VITE_API_BASE_URL) hosts.VITE_API_BASE_URL = catalogue;
  const invalid = Object.entries(hosts).filter(([key, host]) => {
    try {
      const url = new URL(env[key]);
      return url.origin !== "https://" + host || !!url.username || !!url.password ||
        !!url.hash || !!url.search ||
        (key === "VITE_SABBPE_FRONTEND_URL" ? url.pathname !== "/" : url.pathname === "/");
    } catch { return true; }
  }).map(([key]) => key);
  const paymentMode = env.VITE_PAYMENT_ENV;
  if (prod ? !paymentMode || paymentMode !== process.env.GIFT360_APPROVED_PRODUCTION_PAYMENT_ENV ||
      /uat|test|sandbox|dev|local/i.test(paymentMode) : paymentMode !== "uat") {
    invalid.push("VITE_PAYMENT_ENV");
  }
  if (invalid.length) throw new Error(mode + " build rejected. Check " + invalid.join(", "));
}
