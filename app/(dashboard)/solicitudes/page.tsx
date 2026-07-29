import { BandejaSolicitudes } from "@/componentes/features/solicitudes"

export const metadata = {
  title: "Bandeja de solicitudes",
  description: "Solicitudes recibidas que requieren atención y decisión médica.",
}

export default function PaginaSolicitudes() {
  return (
    <div className="space-y-6">
      <BandejaSolicitudes />
    </div>
  )
}
