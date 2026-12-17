/**
 * Input Component
 * ---------------
 * Standard styled form input box (text, email, password, date, search).
 * Automatically handles focus outlines, placeholder styling, and disabled states.
 */
import * as React from "react";
import { cn } from "@/lib/utils";
const Input = React.forwardRef(
  ({ className, type = "text", ...props }, ref) => {
    return <input
      type={type}
      ref={ref}
      className={cn(
        "flex min-h-[38px] w-full rounded-md border border-[#b7c1cc] bg-surface pl-3 pr-3 py-1.5 text-sm text-ink transition-colors placeholder:text-muted focus-visible:outline-2 focus-visible:outline-info focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:bg-canvas disabled:opacity-60",
        className
      )}
      {...props}
    />;
  }
);
Input.displayName = "Input";
export {
  Input
};
