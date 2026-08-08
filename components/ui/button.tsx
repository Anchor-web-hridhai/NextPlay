import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * Orange is a highlighter, not a paint. `primary` is the only accent variant
 * and there should be at most one on screen at a time — that is what makes it
 * read as "the thing to do next" rather than decoration.
 */
const buttonVariants = cva(
  cn(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap",
    "font-display font-semibold tracking-tight",
    "rounded-card border border-transparent",
    "transition-[transform,background-color,border-color,opacity,color] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)]",
    "active:scale-[0.98]",
    "disabled:pointer-events-none disabled:opacity-45",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:size-4",
  ),
  {
    variants: {
      variant: {
        primary: "bg-accent text-accent-foreground hover:bg-accent/88",
        secondary:
          "bg-surface text-foreground border-border hover:border-foreground/35",
        outline:
          "bg-transparent text-foreground border-border hover:border-foreground/35",
        ghost: "bg-transparent text-muted hover:bg-foreground/[0.06] hover:text-foreground",
        destructive: "bg-destructive text-background hover:bg-destructive/90",
        link: "bg-transparent text-foreground underline underline-offset-4 hover:text-accent rounded-none",
      },
      size: {
        sm: "h-8 px-3 text-[13px]",
        md: "h-10 px-4 text-sm",
        lg: "h-12 px-6 text-base",
        icon: "size-10",
      },
      block: {
        true: "w-full",
      },
    },
    defaultVariants: { variant: "secondary", size: "md" },
  },
);

export type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    /** Render as the child element (e.g. a `next/link`) instead of a `button`. */
    asChild?: boolean;
  };

export function Button({
  className,
  variant,
  size,
  block,
  asChild = false,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, block }), className)}
      {...props}
    />
  );
}

export { buttonVariants };
