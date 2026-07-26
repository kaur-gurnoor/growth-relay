import { ButtonHTMLAttributes, forwardRef } from "react";
import clsx from "clsx";

type Variant = "primary" | "secondary" | "ghost" | "danger";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
};

const VARIANT_CLASSES: Record<Variant, string> = {
  primary: "bg-marigold text-ink hover:brightness-95 disabled:opacity-50",
  secondary: "border border-ink/20 text-ink hover:bg-ink/5 disabled:opacity-50",
  ghost: "text-ink hover:bg-ink/5 disabled:opacity-50",
  danger: "border border-berry/40 text-berry hover:bg-berry/10 disabled:opacity-50",
};

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", className, ...props }, ref) => (
    <button
      ref={ref}
      className={clsx(
        "inline-flex items-center justify-center gap-2 rounded-md px-5 py-3 font-body text-sm font-semibold transition-colors duration-200 disabled:cursor-not-allowed",
        VARIANT_CLASSES[variant],
        className
      )}
      {...props}
    />
  )
);
Button.displayName = "Button";

export default Button;
