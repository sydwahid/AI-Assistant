import { createContext, useContext } from "react";

export const AgentContext = createContext();

export const useAgentContext = () => useContext(AgentContext);
