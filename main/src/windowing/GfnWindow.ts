import { app, BrowserWindow, Menu, screen, shell } from "electron";
import fs from "fs";
import path from "path";
import {
  configureGfnWindowVisibility,
  revealGfnWindowForCapture,
} from "../../../ipc/gfn-window-policy";

interface WindowState {
  width: number;
  height: number;
  x?: number;
  y?: number;
}

export class GfnWindow {
  readonly window: BrowserWindow;
  private readonly statePath: string;
  private saveTimer?: NodeJS.Timeout;
  private isQuitting = false;

  constructor() {
    this.statePath = path.join(app.getPath("userData"), "window-state.json");
    const state = this.loadState();

    this.window = new BrowserWindow({
      width: state.width,
      height: state.height,
      x: state.x,
      y: state.y,
      minWidth: 1080,
      minHeight: 620,
      title: "PoE2 GFN Price Checker",
      icon: path.join(__dirname, process.env.STATIC!, "icon.png"),
      backgroundColor: "#07080a",
      show: true,
      webPreferences: {
        allowRunningInsecureContent: false,
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        webviewTag: false,
        spellcheck: false,
      },
    });

    configureGfnWindowVisibility(this.window);
    this.window.setMenu(Menu.buildFromTemplate([{ role: "editMenu" }]));

    this.window.webContents.setWindowOpenHandler(({ url }) => {
      void shell.openExternal(url);
      return { action: "deny" };
    });

    this.window.on("resize", this.scheduleSave);
    this.window.on("move", this.scheduleSave);
    this.window.on("close", (event) => {
      if (!this.isQuitting) {
        event.preventDefault();
        this.window.hide();
      }
      this.saveState();
    });
    app.on("before-quit", () => {
      this.isQuitting = true;
      this.saveState();
    });
  }

  async loadAppPage(port: number) {
    const baseUrl = process.env.VITE_DEV_SERVER_URL || `http://localhost:${port}/index.html`;
    await this.window.loadURL(`${baseUrl}?mode=standalone&source=gfn`);
  }

  show() {
    if (this.window.isMinimized()) this.window.restore();
    this.window.show();
    this.window.focus();
  }

  showForCapture() {
    revealGfnWindowForCapture(this.window);
  }

  private loadState(): WindowState {
    const defaults = defaultWindowState();
    try {
      const parsed = JSON.parse(fs.readFileSync(this.statePath, "utf8")) as WindowState;
      if (parsed.width < 1080 || parsed.height < 620) return defaults;
      if (parsed.x == null || parsed.y == null) return parsed;

      const isVisible = screen.getAllDisplays().some(({ workArea }) =>
        parsed.x! >= workArea.x &&
        parsed.x! < workArea.x + workArea.width &&
        parsed.y! >= workArea.y &&
        parsed.y! < workArea.y + workArea.height,
      );
      return isVisible ? parsed : defaults;
    } catch {
      return defaults;
    }
  }

  private scheduleSave = () => {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      this.saveState();
    }, 400);
  };

  private saveState() {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    try {
      fs.mkdirSync(path.dirname(this.statePath), { recursive: true });
      fs.writeFileSync(this.statePath, JSON.stringify(this.window.getBounds()), "utf8");
    } catch {
      // Window state is optional.
    }
  }
}

function defaultWindowState(): WindowState {
  const { workArea } = screen.getPrimaryDisplay();
  const width = Math.min(1320, Math.max(1080, workArea.width - 80));
  const height = Math.min(820, Math.max(620, workArea.height - 100));
  return {
    width,
    height,
    x: workArea.x + workArea.width - width - 24,
    y: workArea.y + 44,
  };
}
