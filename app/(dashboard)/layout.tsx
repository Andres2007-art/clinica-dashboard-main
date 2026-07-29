import { EstructuraApp } from "@/componentes/layout"
import { ProveedorSesionDesarrollo } from "@/componentes/layout/proveedor-sesion-desarrollo"

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <ProveedorSesionDesarrollo>
      <EstructuraApp>{children}</EstructuraApp>
    </ProveedorSesionDesarrollo>
  )
}
