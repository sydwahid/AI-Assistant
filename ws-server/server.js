const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

// CORS — allow Vercel frontend in production, everything in dev
const frontendOrigin = process.env.FRONTEND_URL?.replace(/\/+$/, "");
const allowedOrigins = frontendOrigin
    ? [frontendOrigin, "http://localhost:5173"]
    : "*";

const app = express();
app.use(cors({ origin: allowedOrigins }));

// Health check for Render (prevents unnecessary spin-downs)
app.get("/health", (req, res) => res.json({ status: "ok", agentOnline: Boolean(agentSocket?.connected) }));
app.get("/", (req, res) => res.send("QuickGPT WebSocket Server is Live!"));

const server = http.createServer(app);

const io = new Server(server, {
    cors: { origin: allowedOrigins }
});

let agentSocket = null;

io.on("connection", (socket) => {
    console.log("Connected:", socket.id);
    socket.emit("agent-status", agentSocket?.connected ? "online" : "offline");

    // Agent connects
    socket.on("agent-connect", () => {
        agentSocket = socket;
        console.log("Agent connected:", socket.id);
        io.emit("agent-status", "online");
    });

    socket.on("disconnect", () => {
        if (agentSocket && agentSocket.id === socket.id) {
            agentSocket = null;
            console.log("Agent disconnected:", socket.id);
            io.emit("agent-status", "offline");
        }
    });

    // Frontend sends command (legacy literal matched)
    socket.on("command", (cmd) => {
        console.log("Command received:", cmd);
        if (agentSocket?.connected) {
            agentSocket.emit("run", { cmd, clientId: socket.id });
        } else {
            socket.emit("error", "Agent not connected");
        }
    });

    // ─── NLP Routing ─────────────────────────────────────

    // 1. Frontend asks: "What intent is this text?"
    socket.on("check_intent", (payload) => {
        const text = typeof payload === "object" && payload !== null ? payload.text : payload;
        const requestId = typeof payload === "object" && payload !== null ? payload.requestId : undefined;

        if (!agentSocket?.connected) {
            socket.emit("intent_detected", {
                match: false,
                intent: null,
                requestId,
                reason: "agent_offline",
            });
            return;
        }

        agentSocket.emit("check_intent", { text, requestId, clientId: socket.id });
    });

    // 2. Agent replies with the determined intent
    socket.on("intent_detected", (result) => {
        if (result?.clientId) {
            const { clientId, ...cleanResult } = result;
            io.to(clientId).emit("intent_detected", cleanResult);
        } else {
            io.emit("intent_detected", result);
        }
    });

    // 3. Frontend commits to running the exact intent
    socket.on("execute_intent", (data) => {
        if (!agentSocket?.connected) {
            socket.emit("error", "Agent not connected");
            return;
        }
        agentSocket.emit("execute_intent", { ...data, clientId: socket.id });
    });

    // ────────────────────────────────────────────────────────

    // Agent reports a command-specific error
    socket.on("agent_error", (payload) => {
        const message = typeof payload === "object" && payload !== null ? payload.message : String(payload);
        if (typeof payload === "object" && payload !== null && payload.clientId) {
            io.to(payload.clientId).emit("error", message);
        } else {
            io.emit("error", message);
        }
    });

    // Agent sends string result after running a command (or reminder broadcast)
    socket.on("result", (payload) => {
        if (typeof payload === "object" && payload !== null && payload.clientId) {
            io.to(payload.clientId).emit("result", payload.text);
        } else {
            io.emit("result", payload);
        }
    });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`WebSocket server running on port ${PORT}`);
});
