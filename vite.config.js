import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

/**
 * The original static page (index.html + app.js) is left untouched so it
 * still opens with a double-click and no build step.
 *
 * The React version lives at app.html and is built from src/.
 *   npm run dev      → http://localhost:5173/app.html
 *   npm run build    → dist/
 *
 * In dev, "/" is redirected to the React app (the working one) so you never
 * land on the static page by accident.
 */
const redirectRootToApp = () => ({
  name: "redirect-root-to-react-app",
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (req.url === "/" || req.url === "/index.html") {
        res.statusCode = 302;
        res.setHeader("Location", "/app.html");
        res.end();
        return;
      }
      next();
    });
  },
});

// All API traffic goes to the Spring Boot API Gateway (see /services).
const gateway = process.env.GATEWAY_URL || "http://localhost:8080";

export default defineConfig({
  plugins: [react(), redirectRootToApp()],
  server: {
    open: "/app.html",
    proxy: {
      "/api": gateway,
      "/actuator": gateway, // health check used by the status indicator
    },
  },
  build: {
    outDir: "dist",
    rollupOptions: {
      input: {
        static: resolve(process.cwd(), "index.html"),
        app: resolve(process.cwd(), "app.html"),
      },
    },
  },
});
