/**
 * Button Component
 * ----------------
 * Reusable button used across all pages and modals.
 * Supports visual styles (`variant`: default, secondary, outline, ghost, destructive, link)
 * and sizes (`size`: default, sm, lg, icon) so every button stays consistent.
 */
import * as React from "react";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-info focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-55",
  {
    variants: {
      variant: {
        default: "bg-brand text-white border border-brand hover:bg-brand-hover",
        secondary: "bg-surface text-ink border border-[#b7c1cc] hover:bg-[#f0f3f5]",
        outline: "border border-line bg-transparent text-ink hover:bg-surface-hover",
        ghost: "bg-transparent text-ink hover:bg-surface-hover",
        destructive: "bg-critical text-white border border-critical hover:bg-[#931c1c]",
        link: "text-brand underline-offset-4 hover:underline p-0 h-auto"
      },
      size: {
        default: "min-h-10 px-4 py-2",
        sm: "min-h-8 px-3 py-1 text-xs",
        lg: "min-h-11 px-6 py-2.5",
        icon: "h-9 w-9 p-0"
      }
    },
    defaultVariants: {
      variant: "default",
      size: "default"
    }
  }
);
const Button = React.forwardRef(
  ({ className, variant, size, type = "button", ...props }, ref) => {
    return <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />;
  }
);
Button.displayName = "Button";
export {
  Button,
  buttonVariants
};
