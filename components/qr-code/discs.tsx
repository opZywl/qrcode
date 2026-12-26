import { cn } from "@/lib/utils"

const RADII = [115, 155, 195, 235, 275, 315, 355, 395]

export function Discs({ vez = 0, className }: { vez?: number; className: string }) {
  return (
    <svg
      key={vez}
      aria-hidden
      viewBox="-400 -400 800 800"
      className={cn("pointer-events-none absolute top-1/2 left-1/2 -z-10 max-w-none -translate-1/2 fill-disco", className)}
    >
      {RADII.map((radius, index) => (
        <circle
          key={radius}
          r={radius}
          fillOpacity={0.23 - index * 0.03}
          style={{ animationDelay: `${index * 35}ms` }}
          className={cn("origin-center [transform-box:fill-box]", vez > 0 && "animate-disco")}
        />
      ))}
    </svg>
  )
}
