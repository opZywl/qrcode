"use client"

import * as React from "react"
import * as SliderPrimitive from "@radix-ui/react-slider"

import { cn } from "@/lib/utils"

type SliderProps = Omit<React.ComponentProps<typeof SliderPrimitive.Root>, "aria-label"> & {
  "aria-label": string
  valueText?: string
}

function Slider({ className, "aria-label": label, valueText, ...props }: SliderProps) {
  return (
    <SliderPrimitive.Root
      className={cn("relative flex h-10 w-full cursor-pointer touch-none select-none items-center", className)}
      {...props}
    >
      <SliderPrimitive.Track className="relative h-1 w-full grow overflow-hidden rounded-full bg-border">
        <SliderPrimitive.Range className="absolute h-full bg-tinta" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        aria-label={label}
        aria-valuetext={valueText}
        className="foco block size-5 rounded-full border-4 border-background bg-tinta outline-1 outline-tinta outline-solid"
      />
    </SliderPrimitive.Root>
  )
}

export { Slider }
