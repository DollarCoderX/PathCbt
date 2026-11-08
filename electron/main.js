import { app, BrowserWindow } from "electron";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

function resolvePublicDir() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, "app");
  }
  return path.join(rootDir, ".output", "public");
}

function serveStaticDirectory(root) {
  const server = http.createServer((req, res) => {
    const requestUrl = new URL(req.url || "/", "http://127.0.0.1");
    let pathname = decodeURIComponent(requestUrl.pathname);

    if (pathname === "/") pathname = "/index.html";

    const safePath = path.normalize(path.join(root, pathname)).replace(/\\/g, "/");
    const rootPath = root.replace(/\\/g, "/");

    if (!safePath.startsWith(rootPath)) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }

    const filePath = path.join(root, pathname === "/" ? "index.html" : pathname);

    fs.stat(filePath, (error, stats) => {
      if (error || !stats.isFile()) {
        const fallback = path.join(root, "index.html");
        fs.readFile(fallback, (readErr, content) => {
          if (readErr) {
            res.writeHead(404);
            res.end("Not found");
            return;
          }

          res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
          res.end(content);
        });
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      const contentType = {
        ".html": "text/html; charset=utf-8",
        ".js": "application/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".svg": "image/svg+xml",
        ".ico": "image/x-icon",
        ".txt": "text/plain; charset=utf-8",
      }[ext] || "application/octet-stream";

      res.writeHead(200, { "Content-Type": contentType });
      fs.createReadStream(filePath).pipe(res);
    });
  });

  return new Promise((resolve) => {
    server.listen(4173, "127.0.0.1", () => resolve(server));
  });
}

async function createWindow() {
  const publicDir = resolvePublicDir();
  if (!fs.existsSync(publicDir)) {
    throw new Error(`Web app build not found: ${publicDir}`);
  }

  await serveStaticDirectory(publicDir);

  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1100,
    minHeight: 760,
    backgroundColor: "#edf4ff",
    title: "PathCBT",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.loadURL("http://127.0.0.1:4173");
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
}

app.whenReady().then(async () => {
  try {
    await createWindow();
  } catch (error) {
    console.error("Unable to start PathCBT desktop app:", error);
    app.quit();
  }

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
