import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { db, hasConfig } from "../lib/firebase";
import { defaultState, weeklyTemplates } from "../utils/defaultData";

const createId = (prefix) => `${prefix}_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
const todayKey = () => new Date().toISOString().slice(0, 10);

const toDateLabel = (value) => {
  const date = new Date(`${value}T00:00:00`);
  return date.toLocaleDateString(undefined, { weekday: "short" });
};

const weekKeyFromDate = (dateStr) => {
  const date = new Date(`${dateStr}T00:00:00`);
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
};

const normalizeWorkout = (item, idx) => ({
  id: item.id || `w_auto_${idx}_${Date.now()}`,
  title: typeof item.title === "string" ? item.title : "Workout",
  completed: Boolean(item.completed),
  note: typeof item.note === "string" ? item.note : "",
  photoUri: typeof item.photoUri === "string" ? item.photoUri : "",
});

const normalizeGoal = (item, idx) => ({
  id: item.id || `g_auto_${idx}_${Date.now()}`,
  title: typeof item.title === "string" ? item.title : "Goal",
  completed: Boolean(item.completed),
});

const getCompletion = (draft) => {
  const goalsDone = draft.goals.filter((goal) => goal.completed).length;
  const workoutsDone = draft.workouts.filter((item) => item.completed).length;
  const totalDone = goalsDone + workoutsDone;
  const totalItems = draft.goals.length + draft.workouts.length;
  const completion = totalItems ? Math.round((totalDone / totalItems) * 100) : 0;

  return { goalsDone, workoutsDone, totalDone, totalItems, completion };
};

const withHistory = (draft, dateValue = todayKey()) => {
  const stats = getCompletion(draft);
  const nextEntry = {
    date: dateValue,
    totalDone: stats.totalDone,
    totalItems: stats.totalItems,
    completion: stats.completion,
  };

  const current = Array.isArray(draft.history) ? draft.history : [];
  const filtered = current.filter((item) => item.date !== dateValue);
  const history = [...filtered, nextEntry]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-120);

  return { ...draft, history };
};

const withSnapshots = (draft, dateValue = todayKey()) => {
  const stats = getCompletion(draft);
  const snapshot = {
    date: dateValue,
    updatedAt: new Date().toISOString(),
    completion: stats.completion,
    totalDone: stats.totalDone,
    totalItems: stats.totalItems,
    goalDoneIds: draft.goals.filter((item) => item.completed).map((item) => item.id),
    workoutDoneIds: draft.workouts.filter((item) => item.completed).map((item) => item.id),
  };

  const current = Array.isArray(draft.dailySnapshots) ? draft.dailySnapshots : [];
  const filtered = current.filter((item) => item.date !== dateValue);
  const dailySnapshots = [...filtered, snapshot]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-120);

  return { ...draft, dailySnapshots };
};

const resetDailyChecks = (raw) => {
  const lastUpdated = typeof raw.lastUpdated === "string" ? raw.lastUpdated : new Date().toISOString();
  const isSameDay = lastUpdated.slice(0, 10) === todayKey();

  if (isSameDay) return raw;

  return {
    ...raw,
    goals: raw.goals.map((goal) => ({ ...goal, completed: false })),
    workouts: raw.workouts.map((workout) => ({ ...workout, completed: false })),
    lastUpdated: new Date().toISOString(),
  };
};

const normalizeState = (raw) => {
  if (!raw || typeof raw !== "object") {
    return withSnapshots(withHistory({ ...defaultState, history: [], dailySnapshots: [] }));
  }

  const normalized = {
    goals: Array.isArray(raw.goals) ? raw.goals.map(normalizeGoal) : defaultState.goals.map(normalizeGoal),
    workouts: Array.isArray(raw.workouts)
      ? raw.workouts.map(normalizeWorkout)
      : defaultState.workouts.map(normalizeWorkout),
    history: Array.isArray(raw.history) ? raw.history : [],
    dailySnapshots: Array.isArray(raw.dailySnapshots) ? raw.dailySnapshots : [],
    lastUpdated: typeof raw.lastUpdated === "string" ? raw.lastUpdated : new Date().toISOString(),
  };

  return withSnapshots(withHistory(resetDailyChecks(normalized)));
};

const last7days = (history) => {
  const map = new Map((history || []).map((entry) => [entry.date, entry]));
  const points = [];

  for (let i = 6; i >= 0; i -= 1) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const key = date.toISOString().slice(0, 10);
    const item = map.get(key);

    points.push({
      date: key,
      label: toDateLabel(key),
      completion: item?.completion ?? 0,
      totalItems: item?.totalItems ?? 0,
    });
  }

  return points;
};

const computeStreak = (history) => {
  const map = new Map((history || []).map((entry) => [entry.date, entry]));
  const hasAnyCompletion = Array.from(map.values()).some((entry) => (entry?.completion || 0) > 0);
  if (!hasAnyCompletion) {
    return {
      currentStreak: 0,
      freezesUsedThisWeek: 0,
      freezeLeftThisWeek: 1,
    };
  }
  const freezeByWeek = {};
  let streak = 0;

  for (let i = 0; i < 120; i += 1) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const key = date.toISOString().slice(0, 10);
    const weekKey = weekKeyFromDate(key);
    const completion = map.get(key)?.completion ?? 0;

    if (completion > 0) {
      streak += 1;
      continue;
    }

    if ((freezeByWeek[weekKey] || 0) < 1) {
      freezeByWeek[weekKey] = (freezeByWeek[weekKey] || 0) + 1;
      streak += 1;
      continue;
    }

    break;
  }

  const currentWeekKey = weekKeyFromDate(todayKey());
  const freezesUsedThisWeek = freezeByWeek[currentWeekKey] || 0;

  return {
    currentStreak: streak,
    freezesUsedThisWeek,
    freezeLeftThisWeek: Math.max(0, 1 - freezesUsedThisWeek),
  };
};

const serializeForCloud = (input) => {
  return { ...input };
};

const stableStringify = (input) => {
  try {
    return JSON.stringify(input);
  } catch {
    return "";
  }
};

export default function useTrackerState(userId) {
  const storageKey = `fitgoals_state_v4_${userId || "guest"}`;
  const [reloadTick, setReloadTick] = useState(0);
  const [cloudRetryTick, setCloudRetryTick] = useState(0);
  const [state, setState] = useState(withSnapshots(withHistory({ ...defaultState, history: [], dailySnapshots: [] })));
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [lastCloudSync, setLastCloudSync] = useState(null);
  const [syncError, setSyncError] = useState("");
  const lastSyncedPayloadRef = useRef("");
  const lastLocalSavedPayloadRef = useRef("");
  const pendingRetryPayloadRef = useRef(null);
  const retryTimerRef = useRef(null);

  useEffect(() => {
    if (!loading) return;
    const guardId = setTimeout(() => {
      setLoading(false);
    }, 3000);
    return () => clearTimeout(guardId);
  }, [loading]);

  useEffect(() => {
    let active = true;
    let unsubscribeCloud = null;

    const loadState = async () => {
      setLoading(true);
      try {
        const localRaw = await AsyncStorage.getItem(storageKey);
        let localState = normalizeState(defaultState);
        if (localRaw && active) {
          localState = normalizeState(JSON.parse(localRaw));
        }
        if (active) setState(localState);
        if (active) setLoading(false);

        if (userId && hasConfig && db) {
          unsubscribeCloud = onSnapshot(
            doc(db, "users", userId, "private", "tracker"),
            (cloudSnap) => {
              if (!active || !cloudSnap.exists()) return;

              const cloudData = cloudSnap.data();
              const updatedAt = cloudData?.updatedAt;
              if (updatedAt?.toDate) {
                setLastCloudSync(updatedAt.toDate().toISOString());
              } else {
                setLastCloudSync(new Date().toISOString());
              }

              setState((current) => {
                const merged = normalizeState({ ...current, ...cloudData });
                const payloadKey = stableStringify(serializeForCloud(merged));
                if (payloadKey) {
                  lastSyncedPayloadRef.current = payloadKey;
                  lastLocalSavedPayloadRef.current = payloadKey;
                }
                return merged;
              });
            },
            (err) => {
              const message = err?.message || "Realtime listener failed.";
              setSyncError(message);
            }
          );
        }
      } catch {
        setSyncError("Failed to load tracker data.");
        if (active) setLoading(false);
      }
    };

    loadState();
    return () => {
      active = false;
      if (unsubscribeCloud) unsubscribeCloud();
    };
  }, [storageKey, userId, reloadTick]);

  useEffect(() => {
    if (loading) return;
    const localSaveId = setTimeout(() => {
      const localPayload = stableStringify(state);
      if (!localPayload || localPayload === lastLocalSavedPayloadRef.current) return;
      lastLocalSavedPayloadRef.current = localPayload;
      AsyncStorage.setItem(storageKey, localPayload).catch(() => {});
    }, 180);
    let timeoutId = null;

    if (userId && hasConfig && db) {
      const payload = serializeForCloud(state);
      const payloadKey = stableStringify(payload);

      if (payloadKey && !(payloadKey === lastSyncedPayloadRef.current && !pendingRetryPayloadRef.current)) {
        timeoutId = setTimeout(async () => {
          try {
            setSyncing(true);
            await setDoc(
              doc(db, "users", userId, "private", "tracker"),
              {
                ...payload,
                updatedAt: serverTimestamp(),
              },
              { merge: true }
            );

            setSyncError("");
            lastSyncedPayloadRef.current = payloadKey;
            pendingRetryPayloadRef.current = null;
            setLastCloudSync(new Date().toISOString());
          } catch (err) {
            const message = err?.message || "Cloud write failed.";
            setSyncError(message);
            pendingRetryPayloadRef.current = payload;
            if (retryTimerRef.current) {
              clearTimeout(retryTimerRef.current);
            }
            retryTimerRef.current = setTimeout(() => {
              setCloudRetryTick((current) => current + 1);
            }, 8000);
          } finally {
            setSyncing(false);
          }
        }, 800);
      }
    }

    return () => {
      clearTimeout(localSaveId);
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [state, loading, storageKey, userId]);

  useEffect(() => {
    if (!cloudRetryTick || !userId || !hasConfig || !db) return;
    const retryPayload = pendingRetryPayloadRef.current;
    if (!retryPayload) return;

    let cancelled = false;
    const run = async () => {
      try {
        setSyncing(true);
        await setDoc(
          doc(db, "users", userId, "private", "tracker"),
          {
            ...retryPayload,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        if (cancelled) return;
        setSyncError("");
        lastSyncedPayloadRef.current = stableStringify(retryPayload);
        pendingRetryPayloadRef.current = null;
        setLastCloudSync(new Date().toISOString());
      } catch (err) {
        const message = err?.message || "Cloud retry failed.";
        setSyncError(message);
        if (cancelled) return;
        if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
        retryTimerRef.current = setTimeout(() => {
          setCloudRetryTick((current) => current + 1);
        }, 10000);
      } finally {
        if (!cancelled) setSyncing(false);
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [cloudRetryTick, userId]);

  useEffect(() => {
    return () => {
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
      }
    };
  }, []);

  const updateState = useCallback((updater) => {
    setState((current) => {
      const draft = updater(current);
      const next = { ...draft, lastUpdated: new Date().toISOString() };
      return withSnapshots(withHistory(next));
    });
  }, []);

  const toggleItem = useCallback((type, id) => {
    updateState((current) => ({
      ...current,
      [type]: current[type].map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item
      ),
    }));
  }, [updateState]);

  const addItem = useCallback((type, title) => {
    const clean = title.trim();
    if (!clean) return;

    updateState((current) => ({
      ...current,
      [type]: [
        {
          id: createId(type),
          title: clean,
          completed: false,
          ...(type === "workouts" ? { note: "", photoUri: "" } : {}),
        },
        ...current[type],
      ],
    }));
  }, [updateState]);

  const removeItem = useCallback((type, id) => {
    updateState((current) => ({
      ...current,
      [type]: current[type].filter((item) => item.id !== id),
    }));
  }, [updateState]);

  const updateWorkoutMeta = useCallback((id, updates) => {
    updateState((current) => ({
      ...current,
      workouts: current.workouts.map((item) =>
        item.id === id
          ? {
              ...item,
              ...(typeof updates.note === "string" ? { note: updates.note } : {}),
              ...(typeof updates.photoUri === "string" ? { photoUri: updates.photoUri } : {}),
            }
          : item
      ),
    }));
  }, [updateState]);

  const applyTemplate = useCallback((templateKey) => {
    const template = weeklyTemplates[templateKey];
    if (!template) return;

    updateState((current) => {
      const existingGoalTitles = new Set(current.goals.map((item) => item.title.toLowerCase()));
      const existingWorkoutTitles = new Set(current.workouts.map((item) => item.title.toLowerCase()));

      const templatedGoals = template.goals
        .filter((title) => !existingGoalTitles.has(title.toLowerCase()))
        .map((title) => ({ id: createId("g_tpl"), title, completed: false }));

      const templatedWorkouts = template.workouts
        .filter((title) => !existingWorkoutTitles.has(title.toLowerCase()))
        .map((title) => ({ id: createId("w_tpl"), title, completed: false, note: "", photoUri: "" }));

      return {
        ...current,
        goals: [...templatedGoals, ...current.goals],
        workouts: [...templatedWorkouts, ...current.workouts],
      };
    });
  }, [updateState]);

  const resetToday = useCallback(() => {
    updateState((current) => ({
      ...current,
      goals: current.goals.map((goal) => ({ ...goal, completed: false })),
      workouts: current.workouts.map((workout) => ({ ...workout, completed: false })),
    }));
  }, [updateState]);

  const stats = useMemo(() => getCompletion(state), [state]);

  const weeklyAnalytics = useMemo(() => {
    const points = last7days(state.history);
    const avg = points.length
      ? Math.round(points.reduce((sum, point) => sum + point.completion, 0) / points.length)
      : 0;

    return { points, avgCompletion: avg };
  }, [state.history]);

  const streak = useMemo(() => computeStreak(state.history), [state.history]);

  const refreshData = useCallback(async () => {
    setReloadTick((current) => current + 1);
  }, []);

  return useMemo(
    () => ({
      loading,
      syncing,
      lastCloudSync,
      syncError,
      cloudEnabled: Boolean(userId && hasConfig && db),
      state,
      stats,
      streak,
      weeklyAnalytics,
      templates: weeklyTemplates,
      toggleItem,
      addItem,
      removeItem,
      updateWorkoutMeta,
      applyTemplate,
      resetToday,
      refreshData,
    }),
    [
      loading,
      syncing,
      lastCloudSync,
      syncError,
      userId,
      state,
      stats,
      streak,
      weeklyAnalytics,
      toggleItem,
      addItem,
      removeItem,
      updateWorkoutMeta,
      applyTemplate,
      resetToday,
      refreshData,
    ]
  );
}
