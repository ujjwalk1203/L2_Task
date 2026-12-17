/**
 * ForgotPasswordPage Component
 * ----------------------------
 * Two-step password recovery screen (`/forgot-password`):
 * 1. User enters username/email to generate a 6-digit reset code.
 * 2. User enters the code and sets a new password.
 */
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  User
} from "lucide-react";
import { useLanguage } from "@/providers/language-provider";
import { apiClient } from "@/lib/api-client";
import { API_ENDPOINTS, ROUTES } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from "@/components/ui/card";
function ForgotPasswordPage() {
  const { t } = useLanguage();
  // Tracks which step of password recovery is shown: "request" -> "reset" -> "done"
  const [step, setStep] = useState("request");
  // Username or email entered by the user
  const [identifier, setIdentifier] = useState("");
  // 6-digit verification code entered in step 2
  const [code, setCode] = useState("");
  // Displays the generated code in local dev mode so it can be tested without SMTP
  const [devCodeHint, setDevCodeHint] = useState(null);
  // New password and confirmation fields
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  // Step 1: Request a 6-digit reset code from the backend
  const handleRequestCode = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { data } = await apiClient.post(
        API_ENDPOINTS.AUTH_FORGOT_PASSWORD,
        { identifier },
        { skipAuthRefresh: true }
      );
      setDevCodeHint(data.resetCode || null);
      setStep("reset");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t("Unable to send reset code.", "\u062A\u0639\u0630\u0631 \u0625\u0631\u0633\u0627\u0644 \u0631\u0645\u0632 \u0627\u0644\u0627\u0633\u062A\u0639\u0627\u062F\u0629.")
      );
    } finally {
      setLoading(false);
    }
  };
  // Step 2: Verify the 6-digit code and save the new password
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError(null);
    if (newPassword !== confirmPassword) {
      setError(t("Passwords do not match.", "\u0643\u0644\u0645\u062A\u0627 \u0627\u0644\u0645\u0631\u0648\u0631 \u063A\u064A\u0631 \u0645\u062A\u0637\u0627\u0628\u0642\u062A\u064A\u0646."));
      return;
    }
    setLoading(true);
    try {
      await apiClient.post(
        API_ENDPOINTS.AUTH_RESET_PASSWORD,
        { identifier, code, newPassword },
        { skipAuthRefresh: true }
      );
      setStep("done");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t("Unable to reset password.", "\u062A\u0639\u0630\u0631 \u062A\u062D\u062F\u064A\u062B \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631.")
      );
    } finally {
      setLoading(false);
    }
  };
  return <Card className="w-full max-w-[420px] overflow-hidden border-line shadow-lg">
      <div className="h-1.5 w-full bg-brand" />

      <CardHeader className="space-y-1.5 pb-4">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand text-white">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <CardTitle className="text-xl">
              {t("Reset User Password", "\u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u0643\u0644\u0645\u0629 \u0645\u0631\u0648\u0631 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645")}
            </CardTitle>
            <CardDescription>
              {t(
    "Available for standard user accounts (Admin accounts are restricted)",
    "\u0645\u062A\u0627\u062D \u0644\u062D\u0633\u0627\u0628\u0627\u062A \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645\u064A\u0646 \u0641\u0642\u0637 (\u062D\u0633\u0627\u0628\u0627\u062A \u0627\u0644\u0645\u0633\u0624\u0648\u0644\u064A\u0646 \u0645\u0642\u064A\u062F\u0629)"
  )}
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {error && <div
    role="alert"
    className="flex items-start gap-2 rounded-md border border-critical-border bg-critical-bg px-3 py-2 text-xs font-medium text-critical"
  >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>}

        {step === "request" && <form onSubmit={handleRequestCode} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="fp-id">
                {t("Username or Email", "\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0623\u0648 \u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A")}
              </Label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
                <Input
    id="fp-id"
    required
    dir="ltr"
    className="pl-10"
    placeholder="ooredoo or name@company.qa"
    value={identifier}
    onChange={(e) => setIdentifier(e.target.value)}
  />
              </div>
            </div>
            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {t("Send Reset Code", "\u0625\u0631\u0633\u0627\u0644 \u0631\u0645\u0632 \u0627\u0644\u0627\u0633\u062A\u0639\u0627\u062F\u0629")}
            </Button>
          </form>}

        {step === "reset" && <form onSubmit={handleResetPassword} className="space-y-3.5">
            {devCodeHint && <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                {t("Your verification code:", "\u0631\u0645\u0632 \u0627\u0644\u062A\u062D\u0642\u0642 \u0627\u0644\u062E\u0627\u0635 \u0628\u0643:")}{" "}
                <strong className="font-mono" dir="ltr">
                  {devCodeHint}
                </strong>
              </div>}

            <div className="space-y-1">
              <Label htmlFor="fp-code">{t("6-Digit Reset Code", "\u0631\u0645\u0632 \u0627\u0644\u0627\u0633\u062A\u0639\u0627\u062F\u0629 (6 \u0623\u0631\u0642\u0627\u0645)")}</Label>
              <Input
    id="fp-code"
    required
    dir="ltr"
    maxLength={6}
    placeholder="123456"
    value={code}
    onChange={(e) => setCode(e.target.value)}
  />
            </div>

            <div className="space-y-1">
              <Label htmlFor="fp-pass">{t("New Password", "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0627\u0644\u062C\u062F\u064A\u062F\u0629")}</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
                <Input
    id="fp-pass"
    type="password"
    required
    dir="ltr"
    className="pl-10"
    placeholder="••••••"
    value={newPassword}
    onChange={(e) => setNewPassword(e.target.value)}
  />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="fp-confirm">{t("Confirm New Password", "\u062A\u0623\u0643\u064A\u062F \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631")}</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
                <Input
    id="fp-confirm"
    type="password"
    required
    dir="ltr"
    className="pl-10"
    placeholder="••••••"
    value={confirmPassword}
    onChange={(e) => setConfirmPassword(e.target.value)}
  />
              </div>
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {t("Update Password", "\u062A\u062D\u062F\u064A\u062B \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631")}
            </Button>
          </form>}

        {step === "done" && <div className="space-y-4 py-2 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-good-bg text-good">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <p className="text-sm font-medium text-ink">
              {t(
    "Your password has been updated successfully.",
    "\u062A\u0645 \u062A\u062D\u062F\u064A\u062B \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 \u0628\u0646\u062C\u0627\u062D."
  )}
            </p>
            <Link to={ROUTES.LOGIN} className="block">
              <Button className="w-full">{t("Back to Sign in", "\u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644")}</Button>
            </Link>
          </div>}
      </CardContent>

      <CardFooter className="justify-center border-t border-line bg-input-bg/60 py-3 text-xs text-muted">
        <Link to={ROUTES.LOGIN} className="font-semibold text-brand hover:underline">
          {t("Back to Sign in", "\u0627\u0644\u0639\u0648\u062F\u0629 \u0644\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644")}
        </Link>
      </CardFooter>
    </Card>;
}
export {
  ForgotPasswordPage as default
};
