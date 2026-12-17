/**
 * SignupPage Component
 * --------------------
 * Account registration screen (`/signup`).
 * Validates fields, creates the user account via `POST /api/v1/auth/signup`,
 * and redirects straight into the dashboard.
 */
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  Building2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
  UserPlus
} from "lucide-react";
import { useLanguage } from "@/providers/language-provider";
import { useAuthStore } from "@/stores/auth-store";
import { apiClient, setInMemoryToken } from "@/lib/api-client";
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
function SignupPage() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { checkSession } = useAuthStore();
  // Controlled form inputs for creating a new user account
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  // Toggle password visibility
  const [showPassword, setShowPassword] = useState(false);
  // True while the signup API call is in progress
  const [loading, setLoading] = useState(false);
  // Error message shown if passwords mismatch or server rejects signup
  const [error, setError] = useState(null);
  // Validate passwords match, create the account, and log the user in immediately
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError(t("Passwords do not match.", "\u0643\u0644\u0645\u062A\u0627 \u0627\u0644\u0645\u0631\u0648\u0631 \u063A\u064A\u0631 \u0645\u062A\u0637\u0627\u0628\u0642\u062A\u064A\u0646."));
      return;
    }
    setLoading(true);
    try {
      const { data } = await apiClient.post(
        API_ENDPOINTS.AUTH_SIGNUP,
        { fullName, username, email, password, organizationName },
        { skipAuthRefresh: true }
      );
      setInMemoryToken(data.accessToken);
      await checkSession();
      navigate(ROUTES.DASHBOARD, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Signup failed.", "\u062A\u0639\u0630\u0631 \u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u062D\u0633\u0627\u0628."));
    } finally {
      setLoading(false);
    }
  };
  return <Card className="w-full max-w-[460px] overflow-hidden border-line shadow-lg">
      <div className="h-1.5 w-full bg-brand" />

      <CardHeader className="space-y-1.5 pb-4">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand text-white">
            <UserPlus className="h-5 w-5" />
          </div>
          <div>
            <CardTitle className="text-xl">
              {t("Create User Account", "\u0625\u0646\u0634\u0627\u0621 \u062D\u0633\u0627\u0628 \u0645\u0633\u062A\u062E\u062F\u0645")}
            </CardTitle>
            <CardDescription>
              {t(
    "Standard user registration (not for Admin accounts)",
    "\u062A\u0633\u062C\u064A\u0644 \u0645\u0633\u062A\u062E\u062F\u0645 \u0639\u0627\u062F\u064A (\u063A\u064A\u0631 \u0645\u062E\u0635\u0635 \u0644\u062D\u0633\u0627\u0628\u0627\u062A \u0627\u0644\u0645\u0633\u0624\u0648\u0644\u064A\u0646)"
  )}
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {error && <div
    role="alert"
    className="flex items-start gap-2 rounded-md border border-critical-border bg-critical-bg px-3 py-2 text-xs font-medium text-critical"
  >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>}

          <div className="space-y-1">
            <Label htmlFor="su-name">{t("Full Name *", "\u0627\u0644\u0627\u0633\u0645 \u0627\u0644\u0643\u0627\u0645\u0644 *")}</Label>
            <div className="relative">
              <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
              <Input
    id="su-name"
    required
    className="pl-10"
    placeholder={t("e.g. Ali Al-Kuwari", "\u0645\u062B\u0627\u0644: \u0639\u0644\u064A \u0627\u0644\u0643\u0648\u0627\u0631\u064A")}
    value={fullName}
    onChange={(e) => setFullName(e.target.value)}
  />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="su-username">{t("Username *", "\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 *")}</Label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
                <Input
    id="su-username"
    required
    dir="ltr"
    className="pl-10"
    placeholder="ali.kuwari"
    value={username}
    onChange={(e) => setUsername(e.target.value)}
  />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="su-email">{t("Email *", "\u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A *")}</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
                <Input
    id="su-email"
    type="email"
    required
    dir="ltr"
    className="pl-10"
    placeholder="ali@company.qa"
    value={email}
    onChange={(e) => setEmail(e.target.value)}
  />
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="su-org">{t("Organization", "\u0627\u0644\u062C\u0647\u0629 / \u0627\u0644\u0634\u0631\u0643\u0629")}</Label>
            <div className="relative">
              <Building2 className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
              <Input
    id="su-org"
    className="pl-10"
    placeholder={t("Optional", "\u0627\u062E\u062A\u064A\u0627\u0631\u064A")}
    value={organizationName}
    onChange={(e) => setOrganizationName(e.target.value)}
  />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="su-pass">{t("Password *", "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 *")}</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
                <Input
    id="su-pass"
    type={showPassword ? "text" : "password"}
    required
    dir="ltr"
    className="pl-10 pr-10"
    placeholder="••••••"
    value={password}
    onChange={(e) => setPassword(e.target.value)}
  />
                <button
    type="button"
    onClick={() => setShowPassword((v) => !v)}
    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-muted hover:text-ink"
    aria-label="Toggle password"
  >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="su-confirm">{t("Confirm Password *", "\u062A\u0623\u0643\u064A\u062F \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 *")}</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
                <Input
    id="su-confirm"
    type={showPassword ? "text" : "password"}
    required
    dir="ltr"
    className="pl-10"
    placeholder="••••••"
    value={confirmPassword}
    onChange={(e) => setConfirmPassword(e.target.value)}
  />
              </div>
            </div>
          </div>

          <Button type="submit" className="w-full" size="lg" disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {t("Create Account", "\u0625\u0646\u0634\u0627\u0621 \u0627\u0644\u062D\u0633\u0627\u0628")}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="justify-center border-t border-line bg-input-bg/60 py-3 text-xs text-muted">
        {t("Already have an account?", "\u0644\u062F\u064A\u0643 \u062D\u0633\u0627\u0628 \u0628\u0627\u0644\u0641\u0639\u0644\u061F")}{" "}
        <Link to={ROUTES.LOGIN} className="ms-1 font-semibold text-brand hover:underline">
          {t("Sign in", "\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644")}
        </Link>
      </CardFooter>
    </Card>;
}
export {
  SignupPage as default
};
