import { WebSocket, WebSocketServer } from "ws";
import { type AddressInfo } from "net";
import { createServer } from "http";
import { EventEmitter } from "events";
import * as fs from "fs";
import * as path from "path";
import { app, session, net } from "electron";
import { IpcEvent, IpcEventPayload, HostState } from "../../ipc/types";
import { ConfigStore } from "./host-files/ConfigStore";
import { CustomIconsStore } from "./host-files/CustomIconsStore";
import { addFileUploadRoutes } from "./host-files/file-uploads";
import type { Logger } from "./RemoteLogger";
import { isTrustedLocalRequest } from "../../ipc/local-request-trust";

export const server = createServer();
const websocketServer = new WebSocketServer({ noServer: true });
let lastActiveClient: WebSocket | undefined;
let gfnScreenshotPath: string | undefined;

export function setGfnScreenshotPath(filePath: string) {
  gfnScreenshotPath = path.resolve(filePath);
}

export async function checkLoginStatus(): Promise<boolean> {
  return await new Promise((resolve) => {
    let request: ReturnType<typeof net.request> | undefined;
    let settled = false;
    const finish = (isLoggedIn: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      resolve(isLoggedIn);
    };
    const timeout = setTimeout(() => {
      request?.abort();
      finish(false);
    }, 2500);

    session.defaultSession.cookies.get({ name: "POESESSID" }).then((cookies) => {
      if (cookies.length === 0) {
        finish(false);
        return;
      }
      request = net.request({
        url: "https://www.pathofexile.com/api/profile",
        method: "GET",
        useSessionCookies: true,
      });
      request.setHeader("user-agent", app.userAgentFallback);
      request.on("response", (res) => {
        finish(res.statusCode === 200);
      });
      request.on("error", () => {
        finish(false);
      });
      request.end();
    }).catch(() => {
      finish(false);
    });
  });
}

addFileUploadRoutes(server);

if (!process.env.VITE_DEV_SERVER_URL) {
  server.addListener("request", (req, res) => {
    if (!isTrustedLocalRequest(req.headers)) {
      res.writeHead(403).end("Forbidden");
      return;
    }
    if (
      req.url?.startsWith("/config") ||
      req.url?.startsWith("/uploads") ||
      req.url?.startsWith("/proxy") ||
      req.url?.startsWith("/custom-icons") ||
      req.url?.startsWith("/gfn-screenshot")
    )
      return;

    let filePath = req.url === "/" ? "/index.html" : req.url!;
    if (filePath.includes("?")) {
      filePath = filePath.split("?")[0];
    }
    const assetPath = path.resolve(__dirname, `.${filePath}`);
    if (!assetPath.startsWith(`${path.resolve(__dirname)}${path.sep}`)) {
      res.writeHead(400).end("Invalid asset path");
      return;
    }
    switch (path.extname(filePath)) {
      case ".html":
        res.setHeader("content-type", "text/html");
        break;
      case ".js":
        res.setHeader("content-type", "text/javascript");
        break;
      case ".json":
        res.setHeader("content-type", "application/json");
        break;
      case ".svg":
        res.setHeader("content-type", "image/svg+xml");
        break;
    }

    const stream = fs.createReadStream(assetPath);
    stream.on("error", () => {
      if (!res.headersSent) res.writeHead(404);
      res.end();
    });
    stream.pipe(res);
  });
}

const evBus = new EventEmitter();

export function onEventAnyClient<Name extends IpcEvent["name"]>(
  name: Name,
  cb: (payload: IpcEventPayload<Name>) => void,
) {
  evBus.on(name, cb);
}

export function sendEventTo(
  target: "last-active" | "any" | "broadcast",
  event: IpcEvent,
) {
  const msg = JSON.stringify(event);
  if (target === "broadcast") {
    for (const client of websocketServer.clients) {
      if (client.readyState === WebSocket.OPEN) client.send(msg);
    }
  } else if (lastActiveClient?.readyState === WebSocket.OPEN) {
    lastActiveClient.send(msg);
  }
}

export interface ServerEvents {
  onEventAnyClient: typeof onEventAnyClient;
  sendEventTo: typeof sendEventTo;
}
export const eventPipe = {
  onEventAnyClient,
  sendEventTo,
};

server.on("upgrade", (req, socket, head) => {
  if (req.url !== "/events" || !isTrustedLocalRequest(req.headers)) {
    return req.destroy();
  }
  websocketServer.handleUpgrade(req, socket, head, (ws) => {
    websocketServer.emit("connection", ws, req);
  });
});

export async function startServer(
  logger: Logger,
): Promise<number> {
  const configStore = new ConfigStore(eventPipe);
  const customIconsStore = new CustomIconsStore(eventPipe);

  websocketServer.on("connection", (socket) => {
    lastActiveClient = socket;
    socket.on("message", (bytes) => {
      // eslint-disable-next-line @typescript-eslint/no-base-to-string
      const event = JSON.parse(bytes.toString("utf-8")) as IpcEvent;
      if (event.name === "CLIENT->MAIN::used-recently") {
        lastActiveClient = socket;
      }
      evBus.emit(event.name, event.payload);
    });
    socket.on("close", () => {
      if (lastActiveClient === socket) {
        lastActiveClient = Array.from(websocketServer.clients).find(
          (client) => client.readyState === WebSocket.OPEN,
        );
      }
      if (lastActiveClient) {
        evBus.emit("CLIENT->MAIN::used-recently", { isOverlay: true });
      }
    });
    sendEventTo("last-active", {
      name: "MAIN->CLIENT::log-entry",
      payload: { message: logger.history },
    });
  });

  server.addListener("request", async (req, res) => {
    if (!isTrustedLocalRequest(req.headers)) {
      if (!res.writableEnded) res.writeHead(403).end("Forbidden");
      return;
    }
    if (req.url === "/config") {
      res.setHeader("content-type", "application/json");
      const loggedIn = await checkLoginStatus();
      const resBody: HostState = {
        version: app.getVersion(),
        contents: await configStore.load(),
        isLoggedIn: loggedIn,
      };
      res.end(JSON.stringify(resBody));
    } else if (req.url === "/custom-icons") {
      res.setHeader("content-type", "application/json");
      res.end(await customIconsStore.load());
    } else if (req.url?.startsWith("/gfn-screenshot")) {
      if (!gfnScreenshotPath) {
        res.writeHead(404).end("No screenshot captured yet");
        return;
      }
      const extension = path.extname(gfnScreenshotPath).toLowerCase();
      res.setHeader(
        "content-type",
        extension === ".png" ? "image/png" : "image/jpeg",
      );
      res.setHeader("cache-control", "no-store");
      const stream = fs.createReadStream(gfnScreenshotPath);
      stream.on("error", () => {
        if (!res.headersSent) res.writeHead(404);
        res.end();
      });
      stream.pipe(res);
    }
  });

  const port = process.env.VITE_DEV_SERVER_URL ? 8584 : 0;
  const host = "127.0.0.1";

  return await new Promise((resolve, reject) => {
    server
      .listen({ port, host })
      .once("error", reject)
      .once("listening", () => {
        resolve((server.address() as AddressInfo).port);
      });
  });
}
