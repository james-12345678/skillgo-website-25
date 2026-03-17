import express from "express";
import cors from "cors";
import morgan from "morgan";
import { createProxyMiddleware, responseInterceptor } from "http-proxy-middleware";

const app = express();
const port = 3001;

app.use(cors());
app.use(morgan("dev"));

// Proxy for explicit external calls (from admin dashboard)
app.use(
  "/api/external",
  createProxyMiddleware({
    target: "https://skillgo.africa/staging/api",
    changeOrigin: true,
    pathRewrite: {
      "^/api/external": "", // Remove /api/external prefix when forwarding to staging/api
    },
    secure: false,
    logger: console,
  })
);

// Proxy for the standard API (proxies all other /api/* requests)
app.use(
  "/api",
  createProxyMiddleware({
    target: "https://skillgo.africa/staging/api",
    changeOrigin: true,
    pathRewrite: {
      "^/api": "", // Remove /api prefix when forwarding to staging/api
    },
    secure: false,
    logger: console,
  })
);

// Basic error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).send("Something broke!");
});

app.listen(port, () => {
  console.log(`Admin support server running at http://localhost:${port}`);
});
