import { forwardRef } from "react";
import { cn } from "../../utils/cn";
import type { TextProps } from "./Text.types";

const sizeClasses: Record<NonNullable<TextProps["size"]>, string> = {
  xs: "text-xs",
  sm: "text-sm",
  md: "text-base",
  lg: "text-lg",
};

const weightClasses: Record<NonNullable<TextProps["weight"]>, string> = {
  normal: "font-normal",
  medium: "font-medium",
  semibold: "font-semibold",
  bold: "font-bold",
};

const colorClasses: Record<NonNullable<TextProps["color"]>, string> = {
  default: "text-[color:var(--fancy-text,var(--color-zinc-900))] dark:text-[color:var(--fancy-text-dark,var(--color-zinc-100))]",
  muted: "text-[color:var(--fancy-text-muted,var(--color-zinc-500))] dark:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))]",
  accent: "text-[color:var(--fancy-p-info-600,var(--color-blue-600))] dark:text-[color:var(--fancy-p-info-400,var(--color-blue-400))]",
  danger: "text-[color:var(--fancy-error,var(--color-red-600))] dark:text-[color:var(--fancy-error-dark,var(--color-red-400))]",
  success: "text-[color:var(--fancy-p-success-600,var(--color-emerald-600))] dark:text-[color:var(--fancy-p-success-400,var(--color-emerald-400))]",
};

export const Text = forwardRef<HTMLElement, TextProps>(
  (
    {
      as: Tag = "p",
      size = "md",
      weight = "normal",
      color = "default",
      className,
      children,
      ...props
    },
    ref,
  ) => {
    return (
      <Tag
        ref={ref as React.Ref<never>}
        data-react-fancy-text=""
        className={cn(
          sizeClasses[size],
          weightClasses[weight],
          colorClasses[color],
          className,
        )}
        {...props}
      >
        {children}
      </Tag>
    );
  },
);

Text.displayName = "Text";
