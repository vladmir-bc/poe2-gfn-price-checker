"use strict";

import { app, BrowserWindow, dialog, session } from "electron";
import os from "node:os";
import { AppTray } from "./AppTray";
import { GfnScreenshotWatcher } from "./GfnScreenshotWatcher";
import { HttpProxy } from "./proxy";
import { Logger } from "./RemoteLogger";
import { eventPipe, server, startServer } from "./server";
import { GfnWindow } from "./windowing/GfnWindow";

app.setName("PoE2 GFN Price Checker");

if (!app.requestSingleInstanceLock()) {
  app.quit();
}

app.commandLine.appendSwitch("ignore-gpu-blocklist");
app.commandLine.appendSwitch("enable-gpu-rasterization");
app.enableSandbox();

let mainWindow: GfnWindow | undefined;
let watcher: GfnScreenshotWatcher | undefined;

app.on("second-instance", () => {
  mainWindow?.show();
});

void app.whenReady().then(startApplication).catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  dialog.showErrorBox(
    "PoE2 GFN Price Checker could not start",
    `${message}\n\nRestart the app. If the problem continues, rebuild it from the checked source.`,
  );
  app.quit();
});

async function startApplication() {
  const tray = new AppTray(eventPipe);
  const logger = new Logger(eventPipe);
  const httpProxy = new HttpProxy(server, logger);
  void httpProxy;

  mainWindow = new GfnWindow();
  tray.onShow = () => {
    mainWindow?.show();
  };

  registerLoginActions();

  process.addListener("uncaughtException", (error) => {
    logger.write(`error [uncaughtException] ${error.message}, ${error.stack}`);
  });
  process.addListener("unhandledRejection", (reason) => {
    logger.write(`error [unhandledRejection] ${(reason as Error)?.stack || String(reason)}`);
  });

  const port = await startServer(logger);
  tray.serverPort = port;
  logger.write(`info ${os.type()} ${os.release()} / v${app.getVersion()}`);

  watcher = new GfnScreenshotWatcher(eventPipe, logger, mainWindow);
  eventPipe.onEventAnyClient("CLIENT->MAIN::gfn-ready", () => {
    watcher?.replayLatest();
  });
  await watcher.start();
  await mainWindow.loadAppPage(port);
}

app.on("before-quit", () => watcher?.stop());
app.on("window-all-closed", () => {
  // The menu-bar app remains available after its window is hidden.
});

function registerLoginActions() {
  let loginWindow: BrowserWindow | null = null;

  session.defaultSession.cookies.on("changed", async (_event, cookie) => {
    if (cookie.name !== "POESESSID") return;
    const cookies = await session.defaultSession.cookies.get({ name: "POESESSID" });
    if (!cookies.length) {
      eventPipe.sendEventTo("broadcast", {
        name: "MAIN->CLIENT::auth-state",
        payload: { isLoggedIn: false },
      });
    }
  });

  eventPipe.onEventAnyClient("CLIENT->MAIN::user-action", async (event) => {
    if (event.action === "poe-login") {
      if (loginWindow && !loginWindow.isDestroyed()) {
        loginWindow.focus();
        return;
      }

      loginWindow = new BrowserWindow({
        width: 720,
        height: 780,
        title: "Log in to Path of Exile",
        autoHideMenuBar: true,
        webPreferences: {
          nodeIntegration: false,
          contextIsolation: true,
          sandbox: true,
        },
      });
      loginWindow.webContents.on("did-finish-load", async () => {
        if (!loginWindow) return;
        const loggedIn = await loginWindow.webContents.executeJavaScript(`
          (() => Boolean(Array.from(document.querySelectorAll('a')).find((a) =>
            a.href.includes('/my-account') ||
            a.href.includes('/account/view-profile') ||
            a.href.includes('/login/logout')
          )))()
        `);
        if (loggedIn) {
          eventPipe.sendEventTo("broadcast", {
            name: "MAIN->CLIENT::auth-state",
            payload: { isLoggedIn: true },
          });
          loginWindow?.close();
        }
      });
      await loginWindow.loadURL("https://www.pathofexile.com/login");
      loginWindow.on("closed", () => {
        loginWindow = null;
      });
    } else if (event.action === "poe-logout") {
      await session.defaultSession.cookies.remove(
        "https://www.pathofexile.com",
        "POESESSID",
      );
      loginWindow?.close();
    }
  });
}
