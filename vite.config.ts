import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import { checkoutSecurity } from "./webSecurity";
import { thirdPartyNotices } from "./thirdPartyNotices";
import path from "path";
export default defineConfig({
  appType: "spa",
  plugins: [checkoutSecurity(), react(), thirdPartyNotices()],
  esbuild: { legalComments: "eof" },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
      "@components": path.resolve(__dirname, "src/components"),
      "@assets": path.resolve(__dirname, "src/attached_assets"),
      "@lib": path.resolve(__dirname, "src/lib"),
    },
  },
  server: {
    host: "0.0.0.0",
    port: parseInt(process.env.VITE_PORT || "7788")
  },
  preview: {
    host: "0.0.0.0",
    port: parseInt(process.env.VITE_PORT || "7788"),
    allowedHosts: ["gift360.io", "www.gift360.io", "uat.gift360.io"],
  },
});
