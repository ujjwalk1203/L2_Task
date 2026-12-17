/**
 * LoginPage Component
 * -------------------
 * Sign-in screen (`/login`) with React Hook Form + Zod validation,
 * password visibility toggle, "Remember me" checkbox, and links to Sign Up / Forgot Password.
 */
import { Suspense, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  User
} from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { useLanguage } from "@/providers/language-provider";
import { loginSchema } from "@/lib/validations/auth";
import { ROUTES } from "@/lib/constants";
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
function LoginFormCard() {
  const navigate = useNavigate();
  // Read optional "?next=" query parameter so we return the user to the page they tried to open
  const [searchParams] = useSearchParams();
  const nextUrl = searchParams?.get("next") || ROUTES.DASHBOARD;
  const { t } = useLanguage();
  // Pull login action and auth error state from the global auth store
  const { login, isLoading, error, clearError } = useAuthStore();
  // Toggle between hidden dots and visible password text
  const [showPassword, setShowPassword] = useState(false);
  // Set up React Hook Form with Zod validation rules from loginSchema
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
      rememberMe: false
    }
  });
  // Submit credentials to POST /api/v1/auth/login and redirect on success
  const onSubmit = async (values) => {
    clearError();
    const ok = await login(values.email, values.password, values.rememberMe);
    if (ok) {
      navigate(nextUrl.startsWith("/") ? nextUrl : ROUTES.DASHBOARD, { replace: true });
    }
  };
  return <Card className="w-full max-w-[420px] overflow-hidden border-line shadow-lg">
      <div className="h-1.5 w-full bg-brand" />

      <CardHeader className="space-y-2 pb-4">
        <div className="flex items-center gap-3">
          <div
    className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-brand text-sm font-bold text-white shadow-xs"
    dir="ltr"
  >
            CRA
          </div>
          <div>
            <CardTitle className="text-xl">
              {t("Sign in to CRA DMS", "\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0625\u0644\u0649 \u0646\u0638\u0627\u0645 \u0627\u0644\u0642\u0646\u0648\u0627\u062A")}
            </CardTitle>
            <CardDescription>
              {t(
    "CAD (.dwg / .aprx) & QND95 GIS Workspace",
    "\u0645\u0633\u0627\u062D\u0629 \u0639\u0645\u0644 \u0645\u062E\u0637\u0637\u0627\u062A CAD \u0648 ArcGIS Pro \u0648\u062E\u0631\u064A\u0637\u0629 QND95"
  )}
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {error && <div
    role="alert"
    className="flex items-start gap-2.5 rounded-md border border-critical-border bg-critical-bg px-3.5 py-2.5 text-xs font-medium text-critical"
  >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="username">
              {t("Username or Email", "\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 \u0623\u0648 \u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A")}
            </Label>
            <div className="relative">
              <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
              <Input
    id="username"
    type="text"
    autoComplete="username"
    dir="ltr"
    placeholder="admin or name@ooredoo.qa"
    className="pl-10"
    aria-invalid={Boolean(errors.email)}
    {...register("email")}
  />
            </div>
            {errors.email && <p className="text-xs font-medium text-critical">
                {errors.email.message}
              </p>}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="password">{t("Password", "\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631")}</Label>
              <Link
    to={ROUTES.FORGOT_PASSWORD}
    className="text-xs font-medium text-brand hover:underline"
  >
                {t("Forgot password?", "\u0646\u0633\u064A\u062A \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631\u061F")}
              </Link>
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" />
              <Input
    id="password"
    type={showPassword ? "text" : "password"}
    autoComplete="current-password"
    dir="ltr"
    placeholder="••••••••••••"
    className="pl-10 pr-10"
    aria-invalid={Boolean(errors.password)}
    {...register("password")}
  />
              <button
    type="button"
    onClick={() => setShowPassword((prev) => !prev)}
    aria-label={showPassword ? t("Hide password", "\u0625\u062E\u0641\u0627\u0621 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631") : t("Show password", "\u0625\u0638\u0647\u0627\u0631 \u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631")}
    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-muted hover:bg-canvas hover:text-ink"
  >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && <p className="text-xs font-medium text-critical">
                {errors.password.message}
              </p>}
          </div>

          <div className="flex items-center gap-2.5 pt-0.5">
            <input
    id="rememberMe"
    type="checkbox"
    className="h-4 w-4 shrink-0 cursor-pointer rounded border-[#b7c1cc] accent-brand"
    {...register("rememberMe")}
  />
            <label
    htmlFor="rememberMe"
    className="cursor-pointer select-none text-xs font-medium text-ink-2"
  >
              {t(
    "Keep session active on this workstation",
    "\u0625\u0628\u0642\u0627\u0621 \u0627\u0644\u062C\u0644\u0633\u0629 \u0646\u0634\u0637\u0629 \u0639\u0644\u0649 \u0647\u0630\u0627 \u0627\u0644\u062C\u0647\u0627\u0632"
  )}
            </label>
          </div>

          <Button
    type="submit"
    disabled={isSubmitting || isLoading}
    className="w-full"
    size="lg"
  >
            {(isSubmitting || isLoading) && <Loader2 className="h-4 w-4 animate-spin" />}
            {t("Sign in", "\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644")}
          </Button>

          <div className="rounded-md border border-line bg-canvas/70 p-2.5 text-[11px] text-ink-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-ink">
                {t("Demo Credentials:", "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062F\u062E\u0648\u0644 \u0627\u0644\u062A\u062C\u0631\u064A\u0628\u064A\u0629:")}
              </span>
              <div className="flex gap-1.5">
                <button
    type="button"
    onClick={() => {
      setValue("email", "admin", { shouldValidate: true });
      setValue("password", "Admin@1234", { shouldValidate: true });
    }}
    className="rounded border border-line bg-surface px-2 py-0.5 font-medium text-brand hover:bg-brand/5"
  >
                  admin
                </button>
                <button
    type="button"
    onClick={() => {
      setValue("email", "ooredoo", { shouldValidate: true });
      setValue("password", "Ooredoo@1234", {
        shouldValidate: true
      });
    }}
    className="rounded border border-line bg-surface px-2 py-0.5 font-medium text-brand hover:bg-brand/5"
  >
                  ooredoo
                </button>
              </div>
            </div>
            <p className="mt-1 text-muted" dir="ltr">
              admin / Admin@1234 &nbsp;·&nbsp; ooredoo / Ooredoo@1234
            </p>
          </div>
        </form>
      </CardContent>

      <CardFooter className="flex flex-col gap-1 border-t border-line bg-input-bg/60 py-3 text-center text-xs text-muted">
        <div>
          {t("New user?", "\u0645\u0633\u062A\u062E\u062F\u0645 \u062C\u062F\u064A\u062F\u061F")}{" "}
          <Link to={ROUTES.SIGNUP} className="font-semibold text-brand hover:underline">
            {t("Create a user account", "\u0625\u0646\u0634\u0627\u0621 \u062D\u0633\u0627\u0628 \u0645\u0633\u062A\u062E\u062F\u0645")}
          </Link>
        </div>
        <span className="text-[11px]">
          {t("Self-service signup & reset are for user accounts only", "\u0627\u0644\u062A\u0633\u062C\u064A\u0644 \u0648\u0627\u0644\u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u0644\u062D\u0633\u0627\u0628\u0627\u062A \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645\u064A\u0646 \u0641\u0642\u0637")}
        </span>
      </CardFooter>
    </Card>;
}
function LoginPage() {
  return <Suspense
    fallback={<div className="h-96 w-full max-w-[420px] animate-pulse rounded-lg bg-surface" />}
  >
      <LoginFormCard />
    </Suspense>;
}
export {
  LoginPage as default
};
