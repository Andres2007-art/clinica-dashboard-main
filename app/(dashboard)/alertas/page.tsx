import { AdministradorDeAlertas } from "@/componentes/features/alertas"

export const metadata = {
  title: "Bandeja de Alertas recientes",
  description: "Registro de alertas detectadas durante el seguimiento clínico.",
}

export default function PaginaAlertas() {
  return (
    <div className="space-y-6">
      <AdministradorDeAlertas />
    </div>
  )
}
