import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  isSignInWithEmailLink,
  onAuthStateChanged,
  sendSignInLinkToEmail,
  sendEmailVerification,
  signInWithEmailLink,
  signInWithCredential,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { auth, db, hasConfig, storage } from "../lib/firebase";

const AuthContext = createContext(null);

const defaultProfile = {
  displayName: "",
  avatarUrl: "",
  gender: "",
  heightCm: "",
  weightKg: "",
  periodTracker: {
    lastPeriodStart: "",
    cycleLengthDays: 28,
    periodLengthDays: 5,
    cycleStartHistory: [],
  },
};
const profileStorageKey = (uid) => `fitgoals_profile_${uid}`;
const emailLinkStorageKey = "fitgoals_email_link";
const stableStringify = (input) => {
  try {
    return JSON.stringify(input);
  } catch {
    return "";
  }
};

const buildProfile = (base, updates) => {
  const source = base || defaultProfile;
  const sourcePeriod = source.periodTracker || defaultProfile.periodTracker;
  const updatePeriod = updates?.periodTracker || {};

  return {
    displayName: updates?.displayName ?? source.displayName ?? "",
    avatarUrl: updates?.avatarUrl ?? source.avatarUrl ?? "",
    gender: updates?.gender ?? source.gender ?? "",
    heightCm: updates?.heightCm ?? source.heightCm ?? "",
    weightKg: updates?.weightKg ?? source.weightKg ?? "",
    periodTracker: {
      lastPeriodStart: updatePeriod.lastPeriodStart ?? sourcePeriod.lastPeriodStart ?? "",
      cycleLengthDays: Number(updatePeriod.cycleLengthDays ?? sourcePeriod.cycleLengthDays ?? 28) || 28,
      periodLengthDays: Number(updatePeriod.periodLengthDays ?? sourcePeriod.periodLengthDays ?? 5) || 5,
      cycleStartHistory: Array.isArray(updatePeriod.cycleStartHistory)
        ? updatePeriod.cycleStartHistory
        : Array.isArray(sourcePeriod.cycleStartHistory)
          ? sourcePeriod.cycleStartHistory
          : [],
    },
  };
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profileReloadTick, setProfileReloadTick] = useState(0);
  const [profile, setProfile] = useState(defaultProfile);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const pendingProfileRef = useRef(null);
  const profileSaveTimerRef = useRef(null);
  const lastLocalProfilePayloadRef = useRef("");
  const lastCloudProfilePayloadRef = useRef("");

  const isProfileComplete = (candidate) =>
    Boolean(
      candidate?.displayName?.trim() &&
        candidate?.gender &&
        String(candidate?.heightCm || "").trim() &&
        String(candidate?.weightKg || "").trim()
    );

  useEffect(() => {
    if (!hasConfig || !auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setEmailVerified(Boolean(nextUser?.emailVerified));
      setProfileReady(!nextUser);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => {
      setLoading(false);
    }, 3500);
    return () => clearTimeout(timer);
  }, [loading]);

  useEffect(() => {
    let active = true;
    let unsubscribeProfile = null;

    const loadProfile = async () => {
      if (!user) {
        if (active) {
          setProfile(defaultProfile);
          setProfileLoading(false);
          setProfileReady(true);
        }
        return;
      }

      try {
        setProfileLoading(true);
        const localRaw = await AsyncStorage.getItem(profileStorageKey(user.uid));
        let seeded = {
          displayName: user.displayName || "",
          avatarUrl: user.photoURL || "",
          gender: "",
          heightCm: "",
          weightKg: "",
          periodTracker: {
            lastPeriodStart: "",
            cycleLengthDays: 28,
            periodLengthDays: 5,
            cycleStartHistory: [],
          },
        };

        if (active && localRaw) {
          const local = JSON.parse(localRaw);
          seeded = {
            displayName: local.displayName || user.displayName || "",
            avatarUrl: local.avatarUrl || user.photoURL || "",
            gender: local.gender || "",
            heightCm: local.heightCm || "",
            weightKg: local.weightKg || "",
            periodTracker: {
              lastPeriodStart: local.periodTracker?.lastPeriodStart || "",
              cycleLengthDays: Number(local.periodTracker?.cycleLengthDays) || 28,
              periodLengthDays: Number(local.periodTracker?.periodLengthDays) || 5,
              cycleStartHistory: Array.isArray(local.periodTracker?.cycleStartHistory)
                ? local.periodTracker.cycleStartHistory
                : [],
            },
          };
        }
        if (active) setProfile(seeded);
        if (active) setProfileReady(true);
        if (active) setProfileLoading(false);

        if (db) {
          unsubscribeProfile = onSnapshot(
            doc(db, "users", user.uid, "private", "profile"),
            async (snap) => {
              if (!active || !snap.exists()) return;

              const next = {
                displayName: snap.data().displayName || user.displayName || "",
                avatarUrl: snap.data().avatarUrl || user.photoURL || "",
                gender: snap.data().gender || "",
                heightCm: snap.data().heightCm || "",
                weightKg: snap.data().weightKg || "",
                periodTracker: {
                  lastPeriodStart: snap.data().periodTracker?.lastPeriodStart || "",
                  cycleLengthDays: Number(snap.data().periodTracker?.cycleLengthDays) || 28,
                  periodLengthDays: Number(snap.data().periodTracker?.periodLengthDays) || 5,
                  cycleStartHistory: Array.isArray(snap.data().periodTracker?.cycleStartHistory)
                    ? snap.data().periodTracker.cycleStartHistory
                    : [],
                },
              };

              const payloadKey = stableStringify(next);
              if (payloadKey) {
                lastCloudProfilePayloadRef.current = payloadKey;
                lastLocalProfilePayloadRef.current = payloadKey;
              }

              setProfile(next);
              await AsyncStorage.setItem(profileStorageKey(user.uid), JSON.stringify(next));
            },
            () => {}
          );
        }
      } catch {
        if (active) setProfileReady(true);
      } finally {
        if (active) setProfileLoading(false);
      }
    };

    loadProfile();

    return () => {
      active = false;
      if (unsubscribeProfile) unsubscribeProfile();
    };
  }, [user, profileReloadTick]);

  useEffect(() => {
    if (!user || profileReady) return;
    const timer = setTimeout(() => {
      setProfileReady(true);
      setProfileLoading(false);
    }, 3000);
    return () => clearTimeout(timer);
  }, [user, profileReady]);

  useEffect(() => {
    return () => {
      if (profileSaveTimerRef.current) {
        clearTimeout(profileSaveTimerRef.current);
      }
    };
  }, []);

  const queueProfilePersist = (uid, snapshot) => {
    if (!uid || !snapshot) return;
    pendingProfileRef.current = { uid, snapshot };
    if (profileSaveTimerRef.current) {
      clearTimeout(profileSaveTimerRef.current);
    }

    profileSaveTimerRef.current = setTimeout(async () => {
      const pending = pendingProfileRef.current;
      pendingProfileRef.current = null;
      if (!pending?.uid || !pending?.snapshot) return;

      const localPayload = {
        displayName: pending.snapshot.displayName,
        avatarUrl: pending.snapshot.avatarUrl,
        gender: pending.snapshot.gender,
        heightCm: pending.snapshot.heightCm,
        weightKg: pending.snapshot.weightKg,
        periodTracker: pending.snapshot.periodTracker,
      };
      const payloadKey = stableStringify(localPayload);
      if (!payloadKey) return;

      try {
        if (payloadKey !== lastLocalProfilePayloadRef.current) {
          lastLocalProfilePayloadRef.current = payloadKey;
          await AsyncStorage.setItem(profileStorageKey(pending.uid), payloadKey);
        }
      } catch {}

      if (db) {
        try {
          if (payloadKey !== lastCloudProfilePayloadRef.current) {
            lastCloudProfilePayloadRef.current = payloadKey;
            await setDoc(
              doc(db, "users", pending.uid, "private", "profile"),
              {
                ...localPayload,
                updatedAt: serverTimestamp(),
              },
              { merge: true }
            );
          }
        } catch {}
      }
    }, 260);
  };

  const persistProfile = async (updates) => {
    if (!user) throw new Error("No active user for profile update.");

    let nextSnapshot = null;
    setProfile((current) => {
      nextSnapshot = buildProfile(current, updates);
      return nextSnapshot;
    });

    if (!nextSnapshot) {
      nextSnapshot = buildProfile(profile, updates);
    }
    queueProfilePersist(user.uid, nextSnapshot);
    return nextSnapshot;
  };

  const value = useMemo(
    () => ({
      user,
      profile,
      loading,
      profileLoading,
      profileReady,
      emailVerified,
      profileComplete: isProfileComplete(profile),
      hasConfig,
      async signIn(email, password) {
        if (!auth) throw new Error("Firebase config is missing.");
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        setEmailVerified(Boolean(cred.user.emailVerified));
        return cred;
      },
      async signUp(email, password) {
        if (!auth) throw new Error("Firebase config is missing.");
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await sendEmailVerification(cred.user);
        setEmailVerified(Boolean(cred.user.emailVerified));
        return cred;
      },
      async sendVerificationEmail() {
        if (!auth?.currentUser) throw new Error("No authenticated user.");
        await sendEmailVerification(auth.currentUser);
      },
      async refreshVerification() {
        if (!auth?.currentUser) return false;
        await auth.currentUser.reload();
        const verified = Boolean(auth.currentUser.emailVerified);
        setEmailVerified(verified);
        setUser(auth.currentUser);
        return verified;
      },
      async signInWithGoogleIdToken(idToken) {
        if (!auth) throw new Error("Firebase config is missing.");
        const credential = GoogleAuthProvider.credential(idToken);
        const cred = await signInWithCredential(auth, credential);
        setEmailVerified(Boolean(cred.user.emailVerified));
        return cred;
      },
      async sendEmailMagicLink(email, redirectUrl) {
        if (!auth) throw new Error("Firebase config is missing.");
        const clean = email.trim().toLowerCase();
        if (!clean) throw new Error("Email is required.");
        await sendSignInLinkToEmail(auth, clean, {
          url: redirectUrl,
          handleCodeInApp: true,
        });
        await AsyncStorage.setItem(emailLinkStorageKey, clean);
      },
      async completeEmailMagicLink(url, providedEmail) {
        if (!auth) throw new Error("Firebase config is missing.");
        if (!isSignInWithEmailLink(auth, url)) return false;
        const storedEmail = (await AsyncStorage.getItem(emailLinkStorageKey)) || "";
        const clean = (providedEmail || storedEmail).trim().toLowerCase();
        if (!clean) throw new Error("Enter your email to finish magic link sign-in.");
        const cred = await signInWithEmailLink(auth, clean, url);
        await AsyncStorage.removeItem(emailLinkStorageKey);
        setEmailVerified(Boolean(cred.user.emailVerified));
        return true;
      },
      async updateDisplayName(displayName, extra = null) {
        const updates = { displayName: String(displayName || "").trim() };
        if (extra && typeof extra === "object") {
          updates.gender = String(extra.gender || "").trim().toLowerCase();
          updates.heightCm = String(extra.heightCm || "").trim();
          updates.weightKg = String(extra.weightKg || "").trim();
        }
        return persistProfile(updates);
      },
      async saveProfileSetup({ username, gender, heightCm, weightKg }) {
        return persistProfile({
          displayName: String(username || "").trim(),
          gender: String(gender || "").trim().toLowerCase(),
          heightCm: String(heightCm || "").trim(),
          weightKg: String(weightKg || "").trim(),
        });
      },
      async updatePeriodTracker({
        lastPeriodStart,
        cycleLengthDays,
        periodLengthDays,
        cycleStartHistory,
      }) {
        return persistProfile({
          periodTracker: {
            lastPeriodStart: String(lastPeriodStart || "").trim(),
            cycleLengthDays: Number(cycleLengthDays) || 28,
            periodLengthDays: Number(periodLengthDays) || 5,
            cycleStartHistory: Array.isArray(cycleStartHistory) ? cycleStartHistory : [],
          },
        });
      },
      async uploadAvatar(uri) {
        if (!user) throw new Error("No user signed in.");
        try {
          if (!storage) throw new Error("Storage unavailable.");
          const response = await fetch(uri);
          const blob = await response.blob();
          const fileRef = ref(storage, `avatars/${user.uid}.jpg`);
          await uploadBytes(fileRef, blob, { contentType: "image/jpeg" });
          const avatarUrl = await getDownloadURL(fileRef);
          await persistProfile({ avatarUrl });
          return avatarUrl;
        } catch {
          // Fallback so avatar still updates locally if cloud upload fails.
          await persistProfile({ avatarUrl: uri });
          return uri;
        }
      },
      async signOutUser() {
        if (!auth) return;
        return signOut(auth);
      },
      async refreshProfile() {
        setProfileReloadTick((current) => current + 1);
      },
    }),
    [user, loading, profile, profileLoading, profileReady, emailVerified]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
