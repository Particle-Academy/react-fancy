import { forwardRef } from "react";
import { cn } from "../../utils/cn";
import { useCarousel } from "./Carousel.context";
import type { CarouselStepsProps } from "./Carousel.types";

export const CarouselSteps = forwardRef<HTMLDivElement, CarouselStepsProps>(
  ({ className }, ref) => {
    const { activeIndex, totalSlides, goTo, variant, slideNames, headless } = useCarousel();

    if (headless) {
      return null;
    }

    if (variant === "wizard") {
      return (
        <div ref={ref} data-react-fancy-carousel-steps="" className={cn("flex items-center gap-3", className)}>
          {Array.from({ length: totalSlides }, (_, i) => {
            const isActive = i === activeIndex;
            const isCompleted = i < activeIndex;
            const name = slideNames[i];

            return (
              <button
                key={i}
                type="button"
                onClick={() => goTo(i)}
                className={cn(
                  "flex items-center gap-1.5 text-sm font-medium transition-colors",
                  isActive && "text-[color:var(--fancy-p-info-600,var(--color-blue-600))] dark:text-[color:var(--fancy-p-info-400,var(--color-blue-400))]",
                  isCompleted && "text-[color:var(--fancy-p-success-600,var(--color-green-600))] dark:text-[color:var(--fancy-p-success-400,var(--color-green-400))]",
                  !isActive && !isCompleted && "text-[color:var(--fancy-text-muted,var(--color-zinc-500))] dark:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))]",
                )}
                aria-label={name || `Step ${i + 1}`}
                aria-current={isActive ? "step" : undefined}
              >
                <span
                  className={cn(
                    "flex h-6 w-6 items-center justify-center rounded-full text-xs",
                    isActive && "bg-[color:var(--fancy-p-info-100,var(--color-blue-100))] text-[color:var(--fancy-p-info-700,var(--color-blue-700))] dark:bg-[color:var(--fancy-p-info-900,var(--color-blue-900))] dark:text-[color:var(--fancy-p-info-300,var(--color-blue-300))]",
                    isCompleted && "bg-[color:var(--fancy-p-success-100,var(--color-green-100))] text-[color:var(--fancy-p-success-700,var(--color-green-700))] dark:bg-[color:var(--fancy-p-success-900,var(--color-green-900))] dark:text-[color:var(--fancy-p-success-300,var(--color-green-300))]",
                    !isActive && !isCompleted && "bg-[color:var(--fancy-surface-muted,var(--color-zinc-100))] dark:bg-[color:var(--fancy-surface-muted-dark,var(--color-zinc-800))] text-[color:var(--fancy-text-subtle,var(--color-zinc-600))] dark:text-[color:var(--fancy-text-subtle-dark,var(--color-zinc-400))]",
                  )}
                >
                  {isCompleted ? "\u2713" : i + 1}
                </span>
                {name && <span>{name}</span>}
              </button>
            );
          })}
        </div>
      );
    }

    // Directional variant: dot indicators (default)
    return (
      <div ref={ref} data-react-fancy-carousel-steps="" className={cn("flex items-center gap-1.5", className)}>
        {Array.from({ length: totalSlides }, (_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => goTo(i)}
            className={cn(
              "h-2 w-2 rounded-full transition-colors",
              i === activeIndex ? "bg-[color:var(--fancy-p-neutral-800,var(--color-zinc-800))] dark:bg-white" : "bg-[color:var(--fancy-p-neutral-300,var(--color-zinc-300))] dark:bg-[color:var(--fancy-p-neutral-600,var(--color-zinc-600))]",
            )}
            aria-label={`Go to slide ${i + 1}`}
          />
        ))}
      </div>
    );
  },
);

CarouselSteps.displayName = "CarouselSteps";
