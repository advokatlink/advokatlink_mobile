import type { Session } from "@supabase/supabase-js";
import * as Linking from "expo-linking";
import * as LocalAuthentication from "expo-local-authentication";
import * as SecureStore from "expo-secure-store";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AppState, Platform } from "react-native";

import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type { Database } from "@/types/database.types";

export type UserRole = "lawyer" | "client" | null;
export type OnboardingStep = "none" | "set_password" | "setup_biometrics";

export interface UserProfile {
  id: string;
  name: string;
  role: "lawyer" | "client";
  details: string;
  email?: string;
  phone?: string;
  address?: string;
  avatarColorIndex?: number;
  certificateNumber?: string;
  certificateDate?: string;
  certificateIssuedBy?: string;
}

export interface ProfileUpdateInput {
  name?: string;
  phone?: string;
  address?: string;
  certificateNumber?: string;
  certificateDate?: string;
  certificateIssuedBy?: string;
}

interface RoleContextType {
  role: UserRole;
  user: UserProfile | null;
  lawyerProfile: UserProfile;
  session: Session | null;
  workspaceId: string | null;
  workspaceTitle: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isDemoMode: boolean;
  isSupabaseConfigured: boolean;
  needsInvite: boolean;
  onboardingStep: OnboardingStep;
  pendingInviteCode: string | null;
  biometricsAvailable: boolean;
  biometricsEnabled: boolean;
  isLocked: boolean;
  selectRole: (role: "lawyer" | "client") => void;
  resetRole: () => void;
  sendEmailOtp: (email: string) => Promise<{ error?: string }>;
  verifyEmailOtp: (email: string, token: string) => Promise<{ error?: string }>;
  signInWithPassword: (
    email: string,
    password: string
  ) => Promise<{ error?: string }>;
  requestPasswordReset: (
    email: string
  ) => Promise<{ error?: string; message?: string }>;
  completePasswordSetup: (newPassword: string) => Promise<{ error?: string }>;
  finishBiometricsOnboarding: () => void;
  acceptInvite: (inviteCode: string) => Promise<{ error?: string }>;
  updateProfile: (patch: ProfileUpdateInput) => Promise<{ error?: string }>;
  deleteOwnAccount: () => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  refreshAuthContext: () => Promise<void>;
  clearPendingInviteCode: () => void;
  setBiometricsEnabled: (enabled: boolean) => Promise<boolean>;
  unlockWithBiometrics: () => Promise<boolean>;
}

const BIOMETRICS_STORAGE_KEY = "mylawyer_biometrics_enabled";

export const lawyerMockUser: UserProfile = {
  id: "lawyer-main",
  name: "Адвокат",
  role: "lawyer",
  details: "Адвокат",
  phone: "+380501234567",
  email: "advokat@example.com",
  address: "м. Київ, вул. Хрещатик, 15",
  avatarColorIndex: 2,
  certificateNumber: "№ 004812",
  certificateDate: "15.04.2018",
  certificateIssuedBy: "Рада адвокатів міста Києва",
};

export const clientMockUser: UserProfile = {
  id: "client-kovalenko",
  name: "Олександр Коваленко",
  role: "client",
  details: "Справа № 757/12842/26 (Цивільний позов)",
  phone: "+380679876543",
  email: "o.kovalenko@example.com",
  avatarColorIndex: 1,
};

const RoleContext = createContext<RoleContextType>({
  role: null,
  user: null,
  lawyerProfile: lawyerMockUser,
  session: null,
  workspaceId: null,
  workspaceTitle: null,
  isLoading: false,
  isAuthenticated: false,
  isDemoMode: false,
  isSupabaseConfigured,
  needsInvite: false,
  onboardingStep: "none",
  pendingInviteCode: null,
  biometricsAvailable: false,
  biometricsEnabled: false,
  isLocked: false,
  selectRole: () => {},
  resetRole: () => {},
  sendEmailOtp: async () => ({}),
  verifyEmailOtp: async () => ({}),
  signInWithPassword: async () => ({}),
  requestPasswordReset: async () => ({}),
  completePasswordSetup: async () => ({}),
  finishBiometricsOnboarding: () => {},
  acceptInvite: async () => ({}),
  updateProfile: async () => ({}),
  deleteOwnAccount: async () => ({}),
  signOut: async () => {},
  refreshAuthContext: async () => {},
  clearPendingInviteCode: () => {},
  setBiometricsEnabled: async () => false,
  unlockWithBiometrics: async () => true,
});

function extractInviteCodeFromUrl(url: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = Linking.parse(url);
    const codeParam = parsed.queryParams?.code;
    if (typeof codeParam === "string" && codeParam.trim()) {
      return codeParam.trim().toUpperCase();
    }
    if (Array.isArray(codeParam) && codeParam[0]?.trim()) {
      return codeParam[0].trim().toUpperCase();
    }
  } catch {
    // Ignore malformed URLs
  }
  return null;
}

async function getStoredBiometricsPref(): Promise<boolean> {
  try {
    if (Platform.OS === "web") return false;
    const val = await SecureStore.getItemAsync(BIOMETRICS_STORAGE_KEY);
    return val === "true";
  } catch {
    return false;
  }
}

async function setStoredBiometricsPref(enabled: boolean): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    if (enabled) {
      await SecureStore.setItemAsync(BIOMETRICS_STORAGE_KEY, "true");
    } else {
      await SecureStore.deleteItemAsync(BIOMETRICS_STORAGE_KEY);
    }
  } catch {
    // Ignore secure store errors on unsupported environments
  }
}

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [demoRole, setDemoRole] = useState<UserRole>(null);
  const [demoUserOverride, setDemoUserOverride] = useState<
    Partial<UserProfile>
  >({});

  const [role, setRole] = useState<UserRole>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [lawyerProfile, setLawyerProfile] =
    useState<UserProfile>(lawyerMockUser);
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [workspaceTitle, setWorkspaceTitle] = useState<string | null>(null);
  const [needsInvite, setNeedsInvite] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState<OnboardingStep>("none");
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured);
  const [pendingInviteCode, setPendingInviteCode] = useState<string | null>(
    null
  );

  const [biometricsAvailable, setBiometricsAvailable] = useState(false);
  const [biometricsEnabled, setBiometricsEnabledState] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const appStateRef = useRef(AppState.currentState);

  // Check biometrics hardware support on mount
  useEffect(() => {
    if (Platform.OS === "web") return;
    (async () => {
      try {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const isEnrolled = await LocalAuthentication.isEnrolledAsync();
        const available = hasHardware && isEnrolled;
        setBiometricsAvailable(available);

        if (available) {
          const enabled = await getStoredBiometricsPref();
          setBiometricsEnabledState(enabled);
        }
      } catch {
        setBiometricsAvailable(false);
      }
    })();
  }, []);

  // Listen for deep links: mylawyer://invite?code=ML-XXXX-XXXX
  useEffect(() => {
    Linking.getInitialURL()
      .then((url) => {
        const code = extractInviteCodeFromUrl(url);
        if (code) setPendingInviteCode(code);
      })
      .catch(() => {});

    const sub = Linking.addEventListener("url", ({ url }) => {
      const code = extractInviteCodeFromUrl(url);
      if (code) setPendingInviteCode(code);
    });

    return () => sub.remove();
  }, []);

  // Lock screen when returning from background if biometrics are enabled
  useEffect(() => {
    if (Platform.OS === "web") return;
    const sub = AppState.addEventListener("change", (nextState) => {
      if (
        appStateRef.current === "background" &&
        nextState === "active" &&
        biometricsEnabled &&
        (session || isDemoMode)
      ) {
        setIsLocked(true);
      }
      appStateRef.current = nextState;
    });
    return () => sub.remove();
  }, [biometricsEnabled, session, isDemoMode]);

  const loadUserWorkspaceContext = useCallback(
    async (activeSession: Session | null) => {
      if (!activeSession || !isSupabaseConfigured) {
        setRole(null);
        setUser(null);
        setWorkspaceId(null);
        setWorkspaceTitle(null);
        setNeedsInvite(false);
        setOnboardingStep("none");
        setLawyerProfile(lawyerMockUser);
        return;
      }

      const authUser = activeSession.user;

      const [{ data: profileRow }, { data: membershipRows }] =
        await Promise.all([
          supabase
            .from("profiles")
            .select("*")
            .eq("id", authUser.id)
            .maybeSingle(),
          supabase
            .from("workspace_members")
            .select("*, workspaces(id, title, is_active)")
            .eq("user_id", authUser.id)
            .eq("is_active", true),
        ]);

      const activeMemberships = (membershipRows ?? []).filter((m) => {
        const ws = m.workspaces as unknown as {
          id: string;
          title: string;
          is_active: boolean;
        } | null;
        return m.is_active && ws?.is_active;
      });

      // Prefer lawyer membership if user happens to have multiple
      const primaryMembership =
        activeMemberships.find((m) => m.role === "lawyer") ??
        activeMemberships[0];

      if (!primaryMembership) {
        setRole(null);
        setWorkspaceId(null);
        setWorkspaceTitle(null);
        setNeedsInvite(true);
        setUser({
          id: authUser.id,
          name:
            profileRow?.full_name ??
            (authUser.user_metadata?.full_name as string | undefined) ??
            authUser.email ??
            "Користувач",
          role: "client",
          details: "Очікує підключення до кабінету",
          email: profileRow?.email ?? authUser.email,
          phone: profileRow?.phone ?? undefined,
        });
        return;
      }

      const ws = primaryMembership.workspaces as unknown as {
        id: string;
        title: string;
        is_active: boolean;
      };
      const resolvedRole = primaryMembership.role;

      setRole(resolvedRole);
      setWorkspaceId(primaryMembership.workspace_id);
      setWorkspaceTitle(ws.title);
      setNeedsInvite(false);

      const profileNeedsPassword = Boolean(
        (profileRow as unknown as { needs_password_setup?: boolean } | null)
          ?.needs_password_setup
      );
      const memberPending =
        (primaryMembership as unknown as { onboarding_status?: string })
          .onboarding_status === "pending";

      if (profileNeedsPassword || memberPending) {
        setOnboardingStep((prev) =>
          prev === "setup_biometrics" ? prev : "set_password"
        );
      } else {
        setOnboardingStep((prev) =>
          prev === "setup_biometrics" ? prev : "none"
        );
      }

      const resolvedProfile: UserProfile = {
        id: authUser.id,
        name:
          profileRow?.full_name ??
          (authUser.user_metadata?.full_name as string | undefined) ??
          (resolvedRole === "lawyer" ? "Адвокат" : "Клієнт"),
        role: resolvedRole,
        details: ws.title,
        email: profileRow?.email ?? authUser.email,
        phone: profileRow?.phone ?? undefined,
        address: profileRow?.address ?? undefined,
        avatarColorIndex: profileRow?.avatar_color_index ?? undefined,
        certificateNumber: profileRow?.certificate_number ?? undefined,
        certificateDate: profileRow?.certificate_date ?? undefined,
        certificateIssuedBy: profileRow?.certificate_issued_by ?? undefined,
      };
      setUser(resolvedProfile);

      if (resolvedRole === "lawyer") {
        setLawyerProfile(resolvedProfile);
      } else {
        // Load workspace lawyer profile for client UI (allowed by RLS can_view_profile)
        const { data: lawyerMember } = await supabase
          .from("workspace_members")
          .select("user_id")
          .eq("workspace_id", primaryMembership.workspace_id)
          .eq("role", "lawyer")
          .eq("is_active", true)
          .maybeSingle();

        if (lawyerMember?.user_id) {
          const { data: lawyerRow } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", lawyerMember.user_id)
            .maybeSingle();

          if (lawyerRow) {
            setLawyerProfile({
              id: lawyerRow.id,
              name: lawyerRow.full_name,
              role: "lawyer",
              details: ws.title,
              email: lawyerRow.email,
              phone: lawyerRow.phone ?? undefined,
              address: lawyerRow.address ?? undefined,
              avatarColorIndex: lawyerRow.avatar_color_index ?? undefined,
              certificateNumber: lawyerRow.certificate_number ?? undefined,
              certificateDate: lawyerRow.certificate_date ?? undefined,
              certificateIssuedBy: lawyerRow.certificate_issued_by ?? undefined,
            });
          }
        }
      }
    },
    []
  );

  // Restore Supabase session & subscribe to auth state changes
  useEffect(() => {
    if (!isSupabaseConfigured) {
      return;
    }

    let mounted = true;

    (async () => {
      try {
        const {
          data: { session: initialSession },
        } = await supabase.auth.getSession();
        if (!mounted) return;

        setSession(initialSession);
        await loadUserWorkspaceContext(initialSession);

        if (initialSession && Platform.OS !== "web") {
          const bioEnabled = await getStoredBiometricsPref();
          if (mounted && bioEnabled) {
            setIsLocked(true);
          }
        }
      } finally {
        if (mounted) setIsLoading(false);
      }
    })();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      if (nextSession) {
        setIsDemoMode(false);
        setDemoRole(null);
      }
      setIsLoading(true);
      loadUserWorkspaceContext(nextSession).finally(() => {
        if (mounted) setIsLoading(false);
      });
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadUserWorkspaceContext]);

  const sendEmailOtp = useCallback(async (email: string) => {
    if (!isSupabaseConfigured) {
      return { error: "Supabase не налаштовано (.env.local відсутній)." };
    }
    const normalized = email.trim().toLowerCase();
    const { error } = await supabase.auth.signInWithOtp({
      email: normalized,
      options: {
        shouldCreateUser: false,
      },
    });
    if (error) {
      return { error: error.message };
    }
    return {};
  }, []);

  const verifyEmailOtp = useCallback(async (email: string, token: string) => {
    if (!isSupabaseConfigured) {
      return { error: "Supabase не налаштовано." };
    }
    const normalized = email.trim().toLowerCase();
    const { error } = await supabase.auth.verifyOtp({
      email: normalized,
      token: token.trim(),
      type: "email",
    });
    if (error) {
      return { error: error.message };
    }
    return {};
  }, []);

  const signInWithPassword = useCallback(
    async (email: string, password: string) => {
      if (!isSupabaseConfigured) {
        return { error: "Supabase не налаштовано." };
      }
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error) {
        return { error: error.message };
      }
      return {};
    },
    []
  );

  const requestPasswordReset = useCallback(async (email: string) => {
    if (!isSupabaseConfigured) {
      return { error: "Supabase не налаштовано." };
    }
    const normalized = email.trim().toLowerCase();
    const { data, error } = await supabase.functions.invoke("password-reset", {
      body: { action: "request", email: normalized },
    });
    if (error) {
      return { error: error.message || "Не вдалося надіслати запит." };
    }
    if (data?.error) {
      return { error: String(data.error) };
    }
    return {
      message:
        typeof data?.message === "string"
          ? data.message
          : "Якщо акаунт із цією поштою існує, ми надіслали посилання для відновлення пароля.",
    };
  }, []);

  const completePasswordSetup = useCallback(async (newPassword: string) => {
    if (!isSupabaseConfigured) {
      return { error: "Supabase не налаштовано." };
    }
    const { error: pwErr } = await supabase.auth.updateUser({
      password: newPassword,
    });
    if (pwErr) {
      return { error: pwErr.message };
    }

    const { data, error: fnErr } = await supabase.functions.invoke(
      "complete-onboarding",
      { body: {} }
    );
    if (fnErr) {
      return { error: fnErr.message };
    }
    if (data?.error) {
      return { error: String(data.error) };
    }

    setOnboardingStep("setup_biometrics");
    return {};
  }, []);

  const finishBiometricsOnboarding = useCallback(() => {
    setOnboardingStep("none");
  }, []);

  const acceptInvite = useCallback(
    async (inviteCode: string) => {
      if (!isSupabaseConfigured) {
        return { error: "Supabase не налаштовано." };
      }
      const { data, error } = await supabase.functions.invoke("accept-invite", {
        body: { invite_code: inviteCode.trim().toUpperCase() },
      });

      if (error) {
        return { error: error.message || "Не вдалося прийняти запрошення." };
      }
      if (data?.error) {
        return { error: String(data.error) };
      }

      setPendingInviteCode(null);
      const {
        data: { session: currentSession },
      } = await supabase.auth.getSession();
      await loadUserWorkspaceContext(currentSession);
      return {};
    },
    [loadUserWorkspaceContext]
  );

  const updateProfile = useCallback(
    async (patch: ProfileUpdateInput) => {
      if (isDemoMode) {
        setDemoUserOverride((prev) => ({ ...prev, ...patch }));
        return {};
      }
      if (!session || !isSupabaseConfigured) {
        return { error: "Немає активної сесії." };
      }

      const updatePayload: Database["public"]["Tables"]["profiles"]["Update"] =
        {};
      if (patch.name !== undefined) updatePayload.full_name = patch.name;
      if (patch.phone !== undefined) updatePayload.phone = patch.phone || null;
      if (patch.address !== undefined) {
        updatePayload.address = patch.address || null;
      }
      if (patch.certificateNumber !== undefined) {
        updatePayload.certificate_number = patch.certificateNumber || null;
      }
      if (patch.certificateDate !== undefined) {
        updatePayload.certificate_date = patch.certificateDate || null;
      }
      if (patch.certificateIssuedBy !== undefined) {
        updatePayload.certificate_issued_by = patch.certificateIssuedBy || null;
      }

      let { error } = await supabase
        .from("profiles")
        .update(updatePayload)
        .eq("id", session.user.id);

      // Graceful fallback if the `address` migration hasn't been pushed to remote DB yet
      if (error && updatePayload.address !== undefined && error.message.includes("address")) {
        const { address: _ignored, ...fallbackPayload } = updatePayload;
        const retry = await supabase
          .from("profiles")
          .update(fallbackPayload)
          .eq("id", session.user.id);
        error = retry.error;
      }

      if (error) {
        return { error: error.message };
      }

      setUser((prev) => (prev ? { ...prev, ...patch } : prev));
      if (role === "lawyer") {
        setLawyerProfile((prev) => ({ ...prev, ...patch }));
      }
      return {};
    },
    [isDemoMode, session, role]
  );

  const signOut = useCallback(async () => {
    setIsLocked(false);
    if (isDemoMode) {
      setIsDemoMode(false);
      setDemoRole(null);
      setDemoUserOverride({});
      return;
    }
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setRole(null);
    setUser(null);
    setWorkspaceId(null);
    setWorkspaceTitle(null);
    setNeedsInvite(false);
    setOnboardingStep("none");
  }, [isDemoMode]);

  const deleteOwnAccount = useCallback(async () => {
    if (isDemoMode) {
      await signOut();
      return {};
    }
    if (!isSupabaseConfigured || !session) {
      return { error: "Немає активної сесії." };
    }
    const { data, error } = await supabase.functions.invoke(
      "delete-own-account",
      { body: {} }
    );
    if (error) {
      return { error: error.message };
    }
    if (data?.error) {
      return { error: String(data.error) };
    }
    await signOut();
    return {};
  }, [isDemoMode, session, signOut]);

  const refreshAuthContext = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    const {
      data: { session: currentSession },
    } = await supabase.auth.getSession();
    setSession(currentSession);
    await loadUserWorkspaceContext(currentSession);
  }, [loadUserWorkspaceContext]);

  const selectRole = useCallback((selectedRole: "lawyer" | "client") => {
    setIsDemoMode(true);
    setDemoRole(selectedRole);
    setDemoUserOverride({});
  }, []);

  const resetRole = useCallback(() => {
    void signOut();
  }, [signOut]);

  const setBiometricsEnabled = useCallback(
    async (enabled: boolean) => {
      if (Platform.OS === "web" || !biometricsAvailable) return false;
      if (enabled) {
        const res = await LocalAuthentication.authenticateAsync({
          promptMessage: "Підтвердіть біометрію для захисту входу",
          cancelLabel: "Скасувати",
        });
        if (!res.success) return false;
      }
      await setStoredBiometricsPref(enabled);
      setBiometricsEnabledState(enabled);
      return true;
    },
    [biometricsAvailable]
  );

  const unlockWithBiometrics = useCallback(async () => {
    if (Platform.OS === "web" || !biometricsAvailable) {
      setIsLocked(false);
      return true;
    }
    const res = await LocalAuthentication.authenticateAsync({
      promptMessage: "Увійдіть у «Мій адвокат»",
      cancelLabel: "Скасувати",
      fallbackLabel: "Код пристрою",
    });
    if (res.success) {
      setIsLocked(false);
      return true;
    }
    return false;
  }, [biometricsAvailable]);

  const effectiveRole: UserRole = isDemoMode ? demoRole : role;
  const effectiveUser: UserProfile | null = isDemoMode
    ? demoRole === "lawyer"
      ? { ...lawyerMockUser, ...demoUserOverride }
      : demoRole === "client"
        ? { ...clientMockUser, ...demoUserOverride }
        : null
    : user;

  const isAuthenticated = Boolean(
    (isDemoMode && demoRole) || (session && !needsInvite && role)
  );

  return (
    <RoleContext.Provider
      value={{
        role: effectiveRole,
        user: effectiveUser,
        lawyerProfile: isDemoMode ? lawyerMockUser : lawyerProfile,
        session,
        workspaceId: isDemoMode ? "demo-workspace" : workspaceId,
        workspaceTitle: isDemoMode ? "Демо-кабінет адвоката" : workspaceTitle,
        isLoading,
        isAuthenticated,
        isDemoMode,
        isSupabaseConfigured,
        needsInvite: !isDemoMode && Boolean(session) && needsInvite,
        onboardingStep: isDemoMode ? "none" : onboardingStep,
        pendingInviteCode,
        biometricsAvailable,
        biometricsEnabled,
        isLocked,
        selectRole,
        resetRole,
        sendEmailOtp,
        verifyEmailOtp,
        signInWithPassword,
        requestPasswordReset,
        completePasswordSetup,
        finishBiometricsOnboarding,
        acceptInvite,
        updateProfile,
        deleteOwnAccount,
        signOut,
        refreshAuthContext,
        clearPendingInviteCode: () => setPendingInviteCode(null),
        setBiometricsEnabled,
        unlockWithBiometrics,
      }}
    >
      {children}
    </RoleContext.Provider>
  );
}

export function useRole() {
  const context = useContext(RoleContext);
  if (!context) {
    throw new Error("useRole must be used within a RoleProvider");
  }
  return context;
}
