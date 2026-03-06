import { createContext, useContext } from "react";
import { useAuth } from "./AuthContext";
import useTrackerState from "../hooks/useTrackerState";

const TrackerContext = createContext(null);

export function TrackerProvider({ children }) {
  const { user } = useAuth();
  const tracker = useTrackerState(user?.uid);

  return <TrackerContext.Provider value={tracker}>{children}</TrackerContext.Provider>;
}

export function useTracker() {
  const ctx = useContext(TrackerContext);
  if (!ctx) {
    throw new Error("useTracker must be used within TrackerProvider");
  }
  return ctx;
}
