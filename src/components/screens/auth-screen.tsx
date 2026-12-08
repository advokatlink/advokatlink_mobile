import { useRole } from "@/context/role-context";
import React from "react";
import { AcceptInviteScreen } from "./auth/accept-invite-screen";
import { BiometricLockScreen } from "./auth/biometric-lock-screen";
import { SetPasswordScreen } from "./auth/set-password-screen";
import { SetupBiometricsScreen } from "./auth/setup-biometrics-screen";
import { SignInScreen } from "./auth/sign-in-screen";

export function AuthScreen() {
  const { isLocked, onboardingStep, needsInvite } = useRole();

  if (isLocked) {
    return <BiometricLockScreen />;
  }

  if (onboardingStep === "set_password") {
    return <SetPasswordScreen />;
  }

  if (onboardingStep === "setup_biometrics") {
    return <SetupBiometricsScreen />;
  }

  if (needsInvite) {
    return <AcceptInviteScreen />;
  }

  return <SignInScreen />;
}
