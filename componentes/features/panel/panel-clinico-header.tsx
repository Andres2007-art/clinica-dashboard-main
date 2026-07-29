type PanelClinicoHeaderProps = {
  headline: string
  sinUrgencias?: boolean
}

export function PanelClinicoHeader({ headline, sinUrgencias = false }: PanelClinicoHeaderProps) {
  return (
    <header>
      <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-[1.75rem]">
        Panel clínico
      </h1>
      <p
        className={
          sinUrgencias
            ? "mt-1 text-sm font-medium text-emerald-700"
            : "mt-1 text-sm font-semibold text-[#0C3535]"
        }
      >
        {headline}
      </p>
    </header>
  )
}
