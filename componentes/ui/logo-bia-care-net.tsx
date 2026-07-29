import Image from "next/image"
import { cn } from "@/lib/core/utilidades"

type LogoBiaCareNetProps = {
  className?: string
  size?: number
}

export function LogoBiaCareNet({ className, size = 36 }: LogoBiaCareNetProps) {
  return (
    <Image
      src="/brand/bia-care-net-icon.png"
      alt="BIA CARE NET"
      width={size}
      height={size}
      className={cn("shrink-0 object-contain", className)}
      priority
    />
  )
}
