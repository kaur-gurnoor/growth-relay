import { HTMLAttributes } from "react";
import clsx from "clsx";

type CardProps = HTMLAttributes<HTMLDivElement> & {
  interactive?: boolean;
};

export default function Card({ className, interactive, ...props }: CardProps) {
  return (
    <div
      className={clsx(
        "rounded-xl2 border border-ink/10 bg-white/60 p-6 shadow-card transition-shadow duration-300",
        interactive && "hover:shadow-card-hover",
        className
      )}
      {...props}
    />
  );
}
