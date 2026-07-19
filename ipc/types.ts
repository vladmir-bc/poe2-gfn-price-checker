export interface HostConfig {
  shortcuts: ShortcutAction[];
  restoreClipboard: boolean;
  clientLog: string | null;
  gameConfig: string | null;
  stashScroll: boolean;
  overlayKey: string;
  logKeys: boolean;
  windowTitle: string;
  language: string;
  readClientLog: boolean;
  libraryAlpha: boolean;
  libraryOutputPath: string | null;
  destroyHotkeyEnabled: boolean;
}

export interface GfnOcrLine {
  text: string;
  confidence: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ShortcutAction {
  shortcut: string;
  keepModKeys?: true;
  action:
  | {
    type: "copy-item";
    focusOverlay?: boolean;
    target: string;
  }
  | {
    type: "ocr-text";
    target: "heist-gems";
  }
  | {
    type: "trigger-event";
    target: string;
  }
  | {
    type: "stash-search";
    text: string;
  }
  | {
    type: "toggle-overlay";
  }
  | {
    type: "paste-in-chat";
    text: string;
    send: boolean;
  }
  | {
    type: "test-only";
  };
}

export interface HostState {
  contents: string | null;
  version: string;
  isLoggedIn: boolean;
}

export type IpcEvent =
  // events that have meaning only in Overlay mode:
  | IpcOverlayAttached
  | IpcFocusChange
  | IpcVisibility
  | IpcFocusGame
  | IpcHideExclusiveWidget
  | IpcTrackArea
  // events used by any type of Client:
  | IpcSaveConfig
  | IpcGameLog
  | IpcClientIsActive
  | IpcLogEntry
  | IpcHostConfig
  | IpcWidgetAction
  | IpcItemText
  | IpcOcrText
  | IpcConfigChanged
  | IpcUserAction
  | IpcWriteToFile
  | IpcReparseLog
  | IpcSaveCustomIcon
  | IpcCustomIconAdded
  | IpcAuthStatus
  | IpcConfirmDestroyAction
  | IpcConfirmDestroyResponse
  | IpcShowDestroyWarning
  | IpcGfnOcr
  | IpcGfnCaptureStatus
  | IpcGfnReady;

export type IpcEventPayload<
  Name extends IpcEvent["name"],
  T extends IpcEvent = IpcEvent,
> = T extends { name: Name; payload: infer P } ? P : never;

type IpcOverlayAttached = Event<"MAIN->OVERLAY::overlay-attached">;

type IpcFocusChange = Event<
  "MAIN->OVERLAY::focus-change",
  {
    game: boolean;
    overlay: boolean;
    usingHotkey: boolean;
  }
>;

type IpcVisibility = Event<
  "MAIN->OVERLAY::visibility",
  {
    isVisible: boolean;
  }
>;

type IpcFocusGame = Event<"OVERLAY->MAIN::focus-game">;

type IpcHideExclusiveWidget = Event<"MAIN->OVERLAY::hide-exclusive-widget">;

type IpcTrackArea = Event<
  "OVERLAY->MAIN::track-area",
  {
    holdKey: string;
    closeThreshold: number;
    from: { x: number; y: number };
    area: { x: number; y: number; width: number; height: number };
    dpr: number;
  }
>;

type IpcHostConfig = Event<"CLIENT->MAIN::update-host-config", HostConfig>;

type IpcClientIsActive = Event<
  "CLIENT->MAIN::used-recently",
  {
    isOverlay: boolean;
  }
>;

type IpcSaveConfig = Event<
  "CLIENT->MAIN::save-config",
  {
    contents: string;
    isTemporary: boolean;
  }
>;

type IpcConfigChanged = Event<
  "MAIN->CLIENT::config-changed",
  {
    contents: string;
  }
>;

type IpcLogEntry = Event<
  "MAIN->CLIENT::log-entry",
  {
    message: string;
  }
>;

type IpcWidgetAction = Event<
  "MAIN->CLIENT::widget-action",
  {
    target: string;
  }
>;

type IpcItemText = Event<
  "MAIN->CLIENT::item-text",
  {
    target: string;
    clipboard: string;
    item?: unknown;
    position: { x: number; y: number };
    focusOverlay: boolean;
    isManual?: boolean;
  }
>;

type IpcOcrText = Event<
  "MAIN->CLIENT::ocr-text",
  {
    target: string;
    pressTime: number;
    ocrTime: number;
    paragraphs: string[];
  }
>;

type IpcGfnOcr = Event<
  "MAIN->CLIENT::gfn-ocr",
  {
    sourcePath: string;
    imageWidth: number;
    imageHeight: number;
    lines: GfnOcrLine[];
  }
>;

type IpcGfnCaptureStatus = Event<
  "MAIN->CLIENT::gfn-capture-status",
  {
    state: "watching" | "processing" | "ready" | "error";
    message: string;
    screenshotDirectory: string;
  }
>;

type IpcGfnReady = Event<"CLIENT->MAIN::gfn-ready">;

type IpcGameLog = Event<
  "MAIN->CLIENT::game-log",
  {
    lines: string[];
  }
>;

type IpcReparseLog = Event<"CLIENT->MAIN::re-parse-log">;

// Hotkeyable actions are defined in `ShortcutAction`.
// Actions below are triggered by user interaction with the UI.
type IpcUserAction = Event<
  "CLIENT->MAIN::user-action",
  | {
    action: "quit" | "poe-login" | "poe-logout";
  }
  | {
    action: "stash-search";
    text: string;
  }
  | {
    action: "whisper";
    text: string;
  }
>;

type IpcWriteToFile = Event<
  "CLIENT->MAIN::write-data",
  | {
    action: "log-item";
    text: string;
  }
  | {
    action: "session";
    start: boolean;
    name?: string;
    header?: string;
  }
  | {
    action: "client-log-event";
    data: ClientLogEvent;
    close: boolean;
  }
>;

export type ClientLogEvent =
  | GeneralLogEvent
  | LoadZoneEvent
  | LevelUpEvent
  | GameVersionEvent
  | AltTabEvent
  | NpcEvent
  | PlayerDeathEvent
  | PassiveTreeEvent
  | PermanentBonusEvent
  | SkillPointEvent
  | MapNavEvent
  | AfkEvent;

type BaseLogEvent = {
  ts: number;
  ms: number;
};

export type GeneralLogEvent = BaseLogEvent & {
  type: "log" | "game-start" | "login";
};

export type LoadZoneEvent = BaseLogEvent & {
  type: "load-zone";
  zone: string;
  areaLevel: number;
  seed: number;
};

export type LevelUpEvent = BaseLogEvent & {
  type: "level-up";
  charName: string;
  charClass: string;
  level: number;
};

export type GameVersionEvent = BaseLogEvent & {
  type: "game-version";
  version: string;
};

export type AltTabEvent = BaseLogEvent & {
  type: "alt-tab";
  gameFocused: boolean;
};

export type NpcEvent = BaseLogEvent & {
  type: "npc";
  npcName: string;
  message: string;
};

export type PlayerDeathEvent = BaseLogEvent & {
  type: "player-death";
  charName: string;
};

export type PassiveTreeEvent = BaseLogEvent & {
  type: "passive-tree";
  allocate: boolean;
  nodeId: string;
  nodeName: string;
};

export type PermanentBonusEvent = BaseLogEvent & {
  type: "permanent-bonus";
  permanentBonus: string;
  charName: string;
};

export type SkillPointEvent = BaseLogEvent & {
  type: "skill-point";
  points: number;
  pointType:
  | "passive"
  | "weapon-set"
  | "atlas"
  // all atlas sub trees
  | "map-boss"
  | "arbiter-boss"
  | "abyss"
  | "ritual"
  | "delirium"
  | "expedition"
  | "breach";
};

export type MapNavEvent = BaseLogEvent & {
  type: "map-nav";
  mapName: string;
};

export type AfkEvent = BaseLogEvent & {
  type: "afk";
  isAfk: boolean;
};

interface Event<TName extends string, TPayload = undefined> {
  name: TName;
  payload: TPayload;
}

type IpcSaveCustomIcon = Event<
  "CLIENT->MAIN::save-custom-icon",
  {
    refName: string;
    iconUrl: string;
  }
>;

type IpcCustomIconAdded = Event<
  "MAIN->CLIENT::custom-icon-added",
  {
    refName: string;
    iconUrl: string;
  }
>;

type IpcAuthStatus = Event<
  "MAIN->CLIENT::auth-state",
  {
    isLoggedIn: boolean;
  }
>;

type IpcConfirmDestroyAction = Event<
  "MAIN->CLIENT::confirm-destroy-action"
>;

type IpcConfirmDestroyResponse = Event<
  "CLIENT->MAIN::confirm-destroy-response",
  {
    activate: boolean;
  }
>;

type IpcShowDestroyWarning = Event<
  "MAIN->CLIENT::show-destroy-warning"
>;
