import path from "path";
import crypto from "crypto";
import fs from "fs";
import { app } from "electron";
import type { Server } from "http";
import { isTrustedLocalRequest } from "../../../ipc/local-request-trust";

const MAX_UPLOAD_BYTES = 16_000_000;

export function addFileUploadRoutes(server: Server) {
  const uploadsPath = path.join(app.getPath("userData"), "apt-data", "files");

  server.addListener("request", (req, res) => {
    if (req.method !== "GET" || !req.url?.startsWith("/uploads/")) return;
    if (!isTrustedLocalRequest(req.headers)) {
      if (!res.writableEnded) res.writeHead(403).end("Forbidden");
      return;
    }

    const filePath = resolveUploadPath(uploadsPath, req.url);
    if (!filePath) {
      res.writeHead(400).end("Invalid upload path");
      return;
    }

    const stream = fs.createReadStream(filePath);
    stream.on("error", () => {
      if (!res.headersSent) res.writeHead(404);
      res.end();
    });
    stream.pipe(res);
  });

  server.addListener("request", (req, res) => {
    if (req.method !== "POST" || !req.url?.startsWith("/uploads/")) return;
    if (!isTrustedLocalRequest(req.headers)) {
      if (!res.writableEnded) res.writeHead(403).end("Forbidden");
      return;
    }

    const chunks: Buffer[] = [];
    let receivedBytes = 0;
    let rejected = false;
    req.on("data", (chunk) => {
      if (rejected) return;
      const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      receivedBytes += bytes.length;
      if (receivedBytes > MAX_UPLOAD_BYTES) {
        rejected = true;
        res.writeHead(413).end("Upload is too large");
        req.destroy();
        return;
      }
      chunks.push(bytes);
    });
    req.once("end", () => {
      if (rejected) return;
      const contents = Buffer.concat(chunks, receivedBytes);
      const hash = crypto.createHash("md5").update(contents).digest("hex");
      const filename = `${hash}${path.extname(req.url!)}`;

      fs.mkdirSync(uploadsPath, { recursive: true });
      fs.writeFileSync(path.join(uploadsPath, filename), contents);

      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ name: filename }));
    });
  });
}

function resolveUploadPath(uploadsPath: string, requestUrl: string) {
  const relativePath = requestUrl.slice("/uploads/".length).split("?", 1)[0];
  const resolvedRoot = path.resolve(uploadsPath);
  const resolvedPath = path.resolve(resolvedRoot, relativePath);
  return resolvedPath.startsWith(`${resolvedRoot}${path.sep}`)
    ? resolvedPath
    : undefined;
}
