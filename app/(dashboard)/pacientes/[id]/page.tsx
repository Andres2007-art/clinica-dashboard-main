import { VistaPerfilPaciente } from "@/componentes/features/pacientes"

interface PropiedadesPagina {
  params: Promise<{ id: string }>
}

export default async function PaginaPacientePorId({ params }: PropiedadesPagina) {
  const { id } = await params
  return <VistaPerfilPaciente idPaciente={id} />
}
