import { useCallback, useEffect, useState } from "react";
import { io } from "socket.io-client";
import toast from "react-hot-toast";
import { AgentContext } from "./useAgentContext";

// Socket created ONCE outside the component tree — persists across re-renders
const WS_URL = import.meta.env.VITE_WS_URL || "http://localhost:5000";
const socket = io(WS_URL, {
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
});

export const AgentContextProvider = ({ children }) => {
    const [agentConnected, setAgentConnected] = useState(false);
    const [lastResult, setLastResult] = useState(null);
    const [lastError, setLastError] = useState(null);
    const [isExecuting, setIsExecuting] = useState(false);

    useEffect(() => {
        const handleConnect = () => {
            console.log("Socket connected to ws-server");
        };

        const handleDisconnect = () => {
            console.log("Socket disconnected from ws-server");
            setAgentConnected(false);
            setIsExecuting(false);
        };

        const handleAgentStatus = (status) => {
            setAgentConnected(status === "online");
        };

        const handleResult = (msg) => {
            console.log("Agent result:", msg);
            setLastResult({ text: msg, id: Date.now() });
            setIsExecuting(false);
        };

        const handleError = (msg) => {
            toast.error(`Agent error: ${msg}`);
            setLastError({ message: msg, id: Date.now() });
            setIsExecuting(false);
        };

        socket.on("connect", handleConnect);
        socket.on("disconnect", handleDisconnect);
        socket.on("agent-status", handleAgentStatus);
        socket.on("result", handleResult);
        socket.on("error", handleError);

        return () => {
            socket.off("connect", handleConnect);
            socket.off("disconnect", handleDisconnect);
            socket.off("agent-status", handleAgentStatus);
            socket.off("result", handleResult);
            socket.off("error", handleError);
        };
    }, []);

    /**
     * Send raw string to ML NLP engine and wait for prediction
     */
    const checkNLPIntent = useCallback((text) => {
        return new Promise((resolve) => {
            if (!socket.connected) {
                resolve({ match: false, intent: null });
                return;
            }

            const requestId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;

            const handleIntent = (result) => {
                if (result?.requestId && result.requestId !== requestId) {
                    return;
                }
                clearTimeout(timeout);
                socket.off("intent_detected", handleIntent);
                resolve(result || { match: false, intent: null });
            };

            const timeout = setTimeout(() => {
                socket.off("intent_detected", handleIntent);
                resolve({ match: false, intent: null });
            }, 3000);

            socket.on("intent_detected", handleIntent);
            socket.emit("check_intent", { text, requestId });
        });
    }, []);

    /**
     * Send parsed intent back to agent for execution
     */
    const executeIntent = useCallback((intentData, userName = "", confirmPassword = "") => {
        if (!socket.connected) {
            toast.error("WebSocket server not connected. Ensure ws-server and Python agent are running.");
            return false;
        }
        setIsExecuting(true);
        const payload = { ...intentData, userName, confirmPassword };
        socket.emit("execute_intent", payload);
        return true;
    }, []);

    const value = {
        agentConnected,
        lastResult,
        lastError,
        isExecuting,
        checkNLPIntent,
        executeIntent,
    };

    return (
        <AgentContext.Provider value={value}>
            {children}
        </AgentContext.Provider>
    );
};
