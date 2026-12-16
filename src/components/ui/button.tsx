import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

export const buttonVariants = cva(
  "btn relative shrink-0 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-fg hover:bg-primary-hover shadow-[inset_0_1px_0_rgb(255_255_255/0.14),var(--shadow-xs)]",
        secondary: "border border-line-strong bg-surface text-foreground shadow-xs hover:bg-ink-50",
        ghost: "text-foreground hover:bg-ink-100",
        gold: "bg-gold-600 text-[rgb(var(--on-gold))] hover:bg-gold-700 shadow-[inset_0_1px_0_rgb(255_255_255/0.14),var(--shadow-xs)]",
        danger: "bg-danger-600 text-paper hover:bg-danger-700 shadow-[inset_0_1px_0_rgb(255_255_255/0.14),var(--shadow-xs)]",
        link: "min-h-0 px-0 py-0 text-brand-700 underline-offset-4 hover:underline",
        /** For controls placed on the green masthead / hero. */
        inverse: "border border-paper/25 bg-paper/10 text-paper hover:bg-paper/20",
      },
      size: {
        sm: "min-h-[2.5rem] px-3.5 py-1.5 text-[0.9375rem] [&_svg]:h-4 [&_svg]:w-4",
        md: "[&_svg]:h-[1.125rem] [&_svg]:w-[1.125rem]",
        lg: "min-h-[3.25rem] px-6 text-[1.0625rem] [&_svg]:h-5 [&_svg]:w-5",
        icon: "h-12 w-12 px-0 py-0 [&_svg]:h-5 [&_svg]:w-5",
        "icon-sm": "tap-target h-10 min-h-[2.5rem] w-10 px-0 py-0 [&_svg]:h-[1.125rem] [&_svg]:w-[1.125rem]",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, loading = false, disabled, children, type, ...props }, ref) => {
    if (asChild) {
      return (
        <Slot ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props}>
          {children}
        </Slot>
      );
    }
    return (
      <button
        ref={ref}
        type={type ?? "button"}
        className={cn(buttonVariants({ variant, size }), className)}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        {loading && <Loader2 className="animate-spin" aria-hidden="true" />}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";
