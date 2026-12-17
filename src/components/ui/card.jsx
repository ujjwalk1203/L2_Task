/**
 * Card Components
 * ---------------
 * White container boxes with a light border and rounded corners.
 * Includes `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, and `CardFooter`
 * to organize sections cleanly on every page.
 */
import * as React from "react";
import { cn } from "@/lib/utils";
const Card = React.forwardRef(({ className, ...props }, ref) => <div
  ref={ref}
  className={cn(
    "rounded-lg border border-line bg-surface text-ink shadow-xs",
    className
  )}
  {...props}
/>);
Card.displayName = "Card";
const CardHeader = React.forwardRef(({ className, ...props }, ref) => <div
  ref={ref}
  className={cn("flex flex-col space-y-1.5 p-5", className)}
  {...props}
/>);
CardHeader.displayName = "CardHeader";
const CardTitle = React.forwardRef(({ className, ...props }, ref) => <h3
  ref={ref}
  className={cn("text-lg font-semibold leading-tight text-ink", className)}
  {...props}
/>);
CardTitle.displayName = "CardTitle";
const CardDescription = React.forwardRef(({ className, ...props }, ref) => <p
  ref={ref}
  className={cn("text-sm text-muted", className)}
  {...props}
/>);
CardDescription.displayName = "CardDescription";
const CardContent = React.forwardRef(({ className, ...props }, ref) => <div ref={ref} className={cn("p-5 pt-0", className)} {...props} />);
CardContent.displayName = "CardContent";
const CardFooter = React.forwardRef(({ className, ...props }, ref) => <div
  ref={ref}
  className={cn("flex items-center p-5 pt-0", className)}
  {...props}
/>);
CardFooter.displayName = "CardFooter";
export {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
};
