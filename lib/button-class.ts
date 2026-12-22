import type { VariantProps } from "class-variance-authority";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

/** Button styles for links. Merges conflicting classes, as Button does. */
export function buttonClass({
  className,
  ...variants
}: VariantProps<typeof buttonVariants> & { className?: string }) {
  return cn(buttonVariants({ size: "xl", ...variants }), className);
}
