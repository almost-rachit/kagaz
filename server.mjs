import http from "node:http";
import next from "next";
import { WebSocketServer } from "ws";
import { createRoomStore } from "./src/server/room-store.mjs";

const dev = process.env.NODE_ENV !== "production";
const hostname = process.env.HOSTNAME || "localhost";
const port = Number.parseInt(process.env.PORT || "3000", 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const upgradeHandler = app.getUpgradeHandler();
  const roomStore = createRoomStore();
  const wss = new WebSocketServer({ noServer: true });

  wss.on("connection", (socket) => {
    socket.on("message", (data) => {
      roomStore.handleMessage(socket, data);
    });

    socket.on("close", () => {
      roomStore.detachSocket(socket);
    });

    socket.on("error", () => {
      roomStore.detachSocket(socket);
    });
  });

  const server = http.createServer((req, res) => {
    handle(req, res);
  });

  server.on("upgrade", (req, socket, head) => {
    const requestUrl = req.url || "";
    if (requestUrl === "/ws" || requestUrl.startsWith("/ws?")) {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit("connection", ws, req);
      });
      return;
    }

    upgradeHandler(req, socket, head);
  });

  server.listen(port, () => {
    console.log(
      `> Kagaz ready on http://${hostname}:${port} (WebSocket at /ws, mode: ${
        dev ? "dev" : "production"
      })`,
    );
  });
});
