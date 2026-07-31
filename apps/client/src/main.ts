import { MAX_ROOM_PARTICIPANTS, PRODUCT_NAME } from "@cham/shared";
import Phaser from "phaser";

import { AudioManager } from "./audio/AudioManager";
import { toSafeClientErrorMessage } from "./clientError";
import { BlobScene, type DebugSnapshot } from "./game/BlobScene";
import { HapticsManager } from "./haptics/HapticsManager";
import { RoomClient, type ConnectionState } from "./network/RoomClient";
import { PageLifecycle } from "./PageLifecycle";
import {
  loadFeedbackPreferences,
  saveFeedbackPreferences,
} from "./preferences";
import "./styles.css";

const app = document.querySelector<HTMLElement>("#app");

if (!app) {
  throw new Error("Application root was not found.");
}

app.innerHTML = `
  <main class="experience">
    <div
      id="game"
      role="application"
      aria-label="Khối mềm tương tác. Chạm hoặc kéo trên Khối để làm biến dạng."
    ></div>

    <header class="brand" aria-label="${PRODUCT_NAME}">
      <p class="eyebrow">PROTOTYPE · PHASE 8</p>
      <h1>${PRODUCT_NAME}</h1>
      <p>Chạm. Nghe. Cảm nhận.</p>
    </header>

    <section class="room-panel" aria-label="Phòng nhiều người">
      <p class="connection-line" role="status" aria-live="polite">
        <span id="connection-dot" class="connection-dot"></span>
        <strong id="connection-status">Đang kết nối</strong>
      </p>

      <div id="room-lobby">
        <button id="create-room" class="room-primary" type="button">
          Tạo phòng mới
        </button>
        <p class="room-divider"><span>hoặc</span></p>
        <form id="join-room-form" class="join-form">
          <label for="room-code-input">Mã phòng 6 ký tự</label>
          <div>
            <input
              id="room-code-input"
              name="roomCode"
              maxlength="6"
              autocomplete="off"
              autocapitalize="characters"
              spellcheck="false"
              placeholder="ABC123"
              required
            />
            <button id="join-room" type="submit">Vào</button>
          </div>
        </form>
      </div>

      <div id="room-active" class="room-active" hidden>
        <span>Mã phòng</span>
        <output id="active-room-code">———</output>
        <p>
          <strong id="participant-count">1</strong>/${MAX_ROOM_PARTICIPANTS} người
        </p>
        <button id="leave-room" type="button">Rời phòng</button>
      </div>

      <p id="room-message" class="room-message" role="status"></p>
    </section>

    <div class="controls">
      <div class="settings-row" aria-label="Cài đặt phản hồi">
        <button
          id="sound-toggle"
          class="control-toggle"
          type="button"
          aria-pressed="true"
        >
          Âm <strong>Bật</strong>
        </button>
        <button
          id="haptic-toggle"
          class="control-toggle"
          type="button"
          aria-pressed="true"
        >
          Rung <strong>Bật</strong>
        </button>
        <button
          id="debug-toggle"
          class="control-toggle"
          type="button"
          aria-controls="debug-panel"
          aria-expanded="false"
        >
          Debug
        </button>
      </div>
      <output id="debug-panel" class="debug-panel" hidden>
        <span>FPS <strong id="debug-fps">—</strong></span>
        <span>X <strong id="debug-x">0.000</strong></span>
        <span>Y <strong id="debug-y">0.000</strong></span>
        <span>Điểm <strong id="debug-points">0</strong></span>
        <span>Ping <strong id="debug-ping">—</strong></span>
        <span>Rớt <strong id="debug-dropped">0</strong></span>
      </output>
    </div>

    <p class="hint">Dùng chuột hoặc ngón tay để chạm vào Khối</p>

    <section id="fatal-error" class="fatal-error" role="alert" hidden>
      <strong>Không thể tiếp tục</strong>
      <p id="fatal-error-message"></p>
      <button id="fatal-error-reload" type="button">Tải lại trang</button>
    </section>
  </main>
`;

const getElement = <T extends Element>(selector: string): T => {
  const element = document.querySelector<T>(selector);
  if (!element) {
    throw new Error(`Required element was not created: ${selector}`);
  }
  return element;
};

const debugToggle = getElement<HTMLButtonElement>("#debug-toggle");
const soundToggle = getElement<HTMLButtonElement>("#sound-toggle");
const hapticToggle = getElement<HTMLButtonElement>("#haptic-toggle");
const debugPanel = getElement<HTMLOutputElement>("#debug-panel");
const debugFps = getElement<HTMLElement>("#debug-fps");
const debugX = getElement<HTMLElement>("#debug-x");
const debugY = getElement<HTMLElement>("#debug-y");
const debugPoints = getElement<HTMLElement>("#debug-points");
const debugPing = getElement<HTMLElement>("#debug-ping");
const debugDropped = getElement<HTMLElement>("#debug-dropped");
const connectionDot = getElement<HTMLElement>("#connection-dot");
const connectionStatus = getElement<HTMLElement>("#connection-status");
const roomLobby = getElement<HTMLElement>("#room-lobby");
const roomActive = getElement<HTMLElement>("#room-active");
const createRoomButton = getElement<HTMLButtonElement>("#create-room");
const joinRoomForm = getElement<HTMLFormElement>("#join-room-form");
const joinRoomButton = getElement<HTMLButtonElement>("#join-room");
const roomCodeInput = getElement<HTMLInputElement>("#room-code-input");
const activeRoomCode = getElement<HTMLOutputElement>("#active-room-code");
const participantCount = getElement<HTMLElement>("#participant-count");
const leaveRoomButton = getElement<HTMLButtonElement>("#leave-room");
const roomMessage = getElement<HTMLElement>("#room-message");
const fatalError = getElement<HTMLElement>("#fatal-error");
const fatalErrorMessage = getElement<HTMLElement>("#fatal-error-message");
const fatalErrorReload = getElement<HTMLButtonElement>("#fatal-error-reload");

const showFatalError = (error: unknown): void => {
  fatalErrorMessage.textContent = toSafeClientErrorMessage(error);
  fatalError.hidden = false;
};

window.addEventListener("error", (event) => showFatalError(event.error));
window.addEventListener("unhandledrejection", (event) => {
  event.preventDefault();
  showFatalError(event.reason);
});
fatalErrorReload.addEventListener("click", () => window.location.reload());

let connectionState: ConnectionState = "connecting";
let currentRoomCode: string | undefined;
let roomActionPending = false;

const updateRoomControls = (): void => {
  const connected = connectionState === "connected";
  const inRoom = currentRoomCode !== undefined;

  roomLobby.hidden = inRoom;
  roomActive.hidden = !inRoom;
  createRoomButton.disabled = !connected || roomActionPending;
  joinRoomButton.disabled = !connected || roomActionPending;
  roomCodeInput.disabled = !connected || roomActionPending;
  leaveRoomButton.disabled = !connected || roomActionPending;
};

const setRoomMessage = (message: string, isError = false): void => {
  roomMessage.textContent = message;
  roomMessage.classList.toggle("is-error", isError);
};

const showRoom = (roomCode: string, count: number, message: string): void => {
  currentRoomCode = roomCode;
  activeRoomCode.textContent = roomCode;
  participantCount.textContent = String(count);
  setRoomMessage(message);
  updateRoomControls();
};

const setConnectionState = (state: ConnectionState): void => {
  connectionState = state;
  connectionDot.dataset["state"] = state;

  const labels: Record<ConnectionState, string> = {
    connected: "Đã kết nối",
    connecting: "Đang kết nối",
    reconnecting: "Đang kết nối lại",
    offline: "Ngoại tuyến · vẫn chạm được",
  };
  connectionStatus.textContent = labels[state];

  if (state !== "connected" && currentRoomCode) {
    currentRoomCode = undefined;
    setRoomMessage(
      state === "offline"
        ? "Đã mất mạng. Bạn vẫn có thể chạm cục bộ."
        : "Đang kết nối lại. Hãy vào lại phòng sau khi kết nối.",
      true,
    );
  }
  updateRoomControls();
};

const runRoomAction = async (
  action: () => Promise<Awaited<ReturnType<RoomClient["createRoom"]>>>,
  successMessage: string,
): Promise<void> => {
  roomActionPending = true;
  setRoomMessage("");
  updateRoomControls();

  const response = await action();
  roomActionPending = false;

  if (!response.ok) {
    setRoomMessage(response.error.message, true);
    updateRoomControls();
    return;
  }

  showRoom(response.roomCode, response.participantCount, successMessage);
};

createRoomButton.addEventListener("click", () => {
  void runRoomAction(() => roomClient.createRoom(), "Đã tạo phòng.");
});

joinRoomForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const roomCode = roomCodeInput.value.trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(roomCode)) {
    setRoomMessage("Mã phòng phải có đúng 6 chữ hoặc số.", true);
    return;
  }

  void runRoomAction(() => roomClient.joinRoom(roomCode), "Đã vào phòng.");
});

roomCodeInput.addEventListener("input", () => {
  roomCodeInput.value = roomCodeInput.value
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);
});

leaveRoomButton.addEventListener("click", async () => {
  roomActionPending = true;
  updateRoomControls();
  const response = await roomClient.leaveRoom();
  roomActionPending = false;

  if (!response.ok) {
    setRoomMessage(response.error.message, true);
    updateRoomControls();
    return;
  }

  currentRoomCode = undefined;
  roomCodeInput.value = "";
  setRoomMessage("Đã rời phòng.");
  updateRoomControls();
});

const updateDebugPanel = (snapshot: DebugSnapshot): void => {
  debugFps.textContent = String(snapshot.fps);
  debugX.textContent = snapshot.pointerX.toFixed(3);
  debugY.textContent = snapshot.pointerY.toFixed(3);
  debugPoints.textContent = String(snapshot.affectedPointCount);
};

const audioManager = new AudioManager();
const hapticsManager = new HapticsManager();
const preferenceStorage = (() => {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
})();
const feedbackPreferences = loadFeedbackPreferences(preferenceStorage);
audioManager.setEnabled(feedbackPreferences.soundEnabled);
hapticsManager.setEnabled(feedbackPreferences.hapticEnabled);

const updateFeedbackControls = (): void => {
  soundToggle.setAttribute(
    "aria-pressed",
    String(feedbackPreferences.soundEnabled),
  );
  soundToggle.innerHTML = `Âm <strong>${
    feedbackPreferences.soundEnabled ? "Bật" : "Tắt"
  }</strong>`;

  if (hapticsManager.isSupported) {
    hapticToggle.setAttribute(
      "aria-pressed",
      String(feedbackPreferences.hapticEnabled),
    );
    hapticToggle.innerHTML = `Rung <strong>${
      feedbackPreferences.hapticEnabled ? "Bật" : "Tắt"
    }</strong>`;
  }
};

const blobScene = new BlobScene(
  updateDebugPanel,
  ({ intensity, continuous }) => {
    void audioManager.play(intensity, continuous);
    hapticsManager.pulse(intensity, continuous);
  },
  ({ phase, payload, occurredAtMs }) => {
    if (phase === "start") {
      roomClient.sendTouchStart(payload);
      return;
    }

    if (phase === "move") {
      roomClient.sendTouchMove(payload, occurredAtMs);
      return;
    }

    roomClient.sendTouchEnd(payload);
  },
);

const roomClient = new RoomClient({
  onConnectionChange: setConnectionState,
  onPresence: ({ roomCode, participantCount: count }) => {
    if (roomCode === currentRoomCode) {
      participantCount.textContent = String(count);
    }
  },
  onRemoteTouch: (phase, event) => {
    if (document.visibilityState === "visible") {
      blobScene.queueRemoteTouch(phase, event);
    }
  },
  onRemoteReset: () => blobScene.clearRemoteTouches(),
  onMetrics: ({ pingMs, droppedEvents }) => {
    debugPing.textContent = pingMs === null ? "—" : `${pingMs}ms`;
    debugDropped.textContent = String(droppedEvents);
  },
  onRoomExpired: () => {
    currentRoomCode = undefined;
    roomCodeInput.value = "";
    setRoomMessage(
      "Phòng đã hết hạn do không hoạt động. Hãy tạo phòng mới.",
      true,
    );
    updateRoomControls();
  },
});

if (!hapticsManager.isSupported) {
  hapticToggle.disabled = true;
  hapticToggle.setAttribute("aria-pressed", "false");
  hapticToggle.innerHTML = "Rung <strong>K/T</strong>";
  hapticToggle.title = "Trình duyệt hoặc thiết bị này không hỗ trợ rung.";
}

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  backgroundColor: "#f6eee5",
  scene: blobScene,
  input: {
    activePointers: 2,
  },
  scale: {
    mode: Phaser.Scale.RESIZE,
    width: "100%",
    height: "100%",
  },
  render: {
    antialias: true,
    powerPreference: "high-performance",
  },
});

const reducedMotionQuery = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
);
const applyReducedMotion = (): void =>
  blobScene.setReducedMotion(reducedMotionQuery.matches);
reducedMotionQuery.addEventListener("change", applyReducedMotion);
applyReducedMotion();

const pageLifecycle = new PageLifecycle(document, {
  onHidden: () => {
    blobScene.handlePageHidden();
    audioManager.setPageVisible(false);
    hapticsManager.setPageVisible(false);
    game.loop.sleep();
  },
  onVisible: () => {
    audioManager.setPageVisible(true);
    hapticsManager.setPageVisible(true);
    blobScene.handlePageVisible();
    game.loop.wake();
  },
});
pageLifecycle.start();

debugToggle.addEventListener("click", () => {
  const enabled = debugToggle.getAttribute("aria-expanded") !== "true";
  debugToggle.setAttribute("aria-expanded", String(enabled));
  debugPanel.hidden = !enabled;
  blobScene.setDebugEnabled(enabled);
});

soundToggle.addEventListener("click", () => {
  feedbackPreferences.soundEnabled = !feedbackPreferences.soundEnabled;
  audioManager.setEnabled(feedbackPreferences.soundEnabled);
  saveFeedbackPreferences(preferenceStorage, feedbackPreferences);
  updateFeedbackControls();
});

hapticToggle.addEventListener("click", () => {
  feedbackPreferences.hapticEnabled = !feedbackPreferences.hapticEnabled;
  hapticsManager.setEnabled(feedbackPreferences.hapticEnabled);
  saveFeedbackPreferences(preferenceStorage, feedbackPreferences);
  updateFeedbackControls();
});

updateFeedbackControls();
updateRoomControls();
