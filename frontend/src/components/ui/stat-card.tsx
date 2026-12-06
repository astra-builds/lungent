import * as React from "react"
import { TrendingUp, TrendingDown, Minus } from "lucide-react"
import { cn } from "@/lib/utils"

export interface StatCardProps extends React.HTMLAttributes<HTMLDivElement> {
  title: string
  value: string | number
  description?: string
  icon?: React.ReactNode
  trend?: {
    value: string | number
    direction: 'up' | 'down' | 'neutral'
    label?: string
  }
  badge?: React.ReactNode
}

export function StatCard({
  title,
  value,
  description,
  icon,
  trend,
  badge,
  className,
  ...props
}: StatCardProps) {
  return (
    <div
      className={cn(
        "group rounded-3xl border border-border bg-card p-5 shadow-[0_1px_0_0_rgb(255_255_255/0.05)_inset,0_18px_44px_-34px_rgb(6_10_44/0.55)] space-y-3 transition-all duration-300 hover:border-primary/50 hover:-translate-y-0.5",
        className
      )}
      {...props}
    >
      <div className="flex items-center justify-between text-muted-foreground">
        <span className="text-sm font-semibold">{title}</span>
        {icon && (
          <div className="p-2.5 rounded-full bg-primary/12 text-primary transition-transform duration-500 group-hover:scale-110">
            {icon}
          </div>
        )}
      </div>

      <div className="space-y-1">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="min-w-0 break-words text-4xl font-extrabold leading-none tracking-tight [font-stretch:80%] tabular-nums text-foreground font-sans">
            {value}
          </div>
          {badge && <div className="shrink-0">{badge}</div>}
        </div>

        {trend && (
          <div className="flex items-center gap-1.5 text-xs font-medium">
            {trend.direction === 'up' && (
              <span className="flex items-center text-emerald-600 dark:text-emerald-400">
                <TrendingUp className="size-3.5 mr-0.5" aria-hidden="true" />
                +{trend.value}
              </span>
            )}
            {trend.direction === 'down' && (
              <span className="flex items-center text-rose-600 dark:text-rose-400">
                <TrendingDown className="size-3.5 mr-0.5" aria-hidden="true" />
                -{trend.value}
              </span>
            )}
            {trend.direction === 'neutral' && (
              <span className="flex items-center text-muted-foreground">
                <Minus className="size-3.5 mr-0.5" aria-hidden="true" />
                {trend.value}
              </span>
            )}
            {trend.label && (
              <span className="text-muted-foreground font-normal">{trend.label}</span>
            )}
          </div>
        )}

        {description && (
          <p className="text-xs text-muted-foreground leading-normal">{description}</p>
        )}
      </div>
    </div>
  )
}
