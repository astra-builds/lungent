import * as React from "react"
import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-transparent font-semibold whitespace-nowrap transition-all duration-300 outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer active:scale-[0.98]",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary-hover shadow-sm hover:shadow-[0_0_34px_-6px_var(--ring)]",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        outline: "border-input bg-card hover:bg-accent hover:text-accent-foreground shadow-xs hover:border-primary/60",
        ghost: "hover:bg-muted/70 hover:text-foreground",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-xs",
        success: "bg-success text-success-foreground hover:bg-success/90 shadow-xs",
        warning: "bg-warning text-warning-foreground hover:bg-warning/90 shadow-xs",
        info: "bg-info text-info-foreground hover:bg-info/90 shadow-xs",
        link: "text-primary underline-offset-4 hover:underline cursor-pointer p-0 h-auto",
        subtle: "bg-primary/10 text-primary hover:bg-primary/20",
      },
      size: {
        default: "h-10 px-5 py-2 text-[15px] sm:text-base",
        xs: "h-7.5 px-3 text-xs sm:text-sm",
        sm: "h-9 px-4 py-1.5 text-sm sm:text-[15px] font-medium",
        lg: "h-12 px-7 py-3 text-base sm:text-lg",
        xl: "h-14 px-9 py-3.5 text-lg sm:text-xl font-bold",
        icon: "size-10 p-0",
        "icon-sm": "size-8 p-0",
        "icon-lg": "size-12 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends ButtonPrimitive.Props,
    VariantProps<typeof buttonVariants> {
  loading?: boolean
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
}

function Button({
  className,
  variant = "default",
  size = "default",
  loading = false,
  leftIcon,
  rightIcon,
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <ButtonPrimitive
      data-slot="button"
      disabled={disabled || loading}
      aria-busy={loading}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {loading ? (
        <>
          <Loader2 className="size-4 animate-spin shrink-0" aria-hidden="true" />
          <span>{children}</span>
        </>
      ) : (
        <>
          {leftIcon && <span className="shrink-0">{leftIcon}</span>}
          {children}
          {rightIcon && <span className="shrink-0">{rightIcon}</span>}
        </>
      )}
    </ButtonPrimitive>
  )
}

export interface IconButtonProps extends ButtonProps {
  "aria-label": string
  icon: React.ReactNode
}

function IconButton({
  icon,
  "aria-label": ariaLabel,
  size = "icon",
  ...props
}: IconButtonProps) {
  return (
    <Button size={size} aria-label={ariaLabel} {...props}>
      {icon}
    </Button>
  )
}

export { Button, IconButton, buttonVariants }
