import {
  DashboardIcon,
  GuestsIcon,
  ReservationsIcon,
  RoomsIcon,
  RoomTypesIcon,
  ServicesIcon,
} from "../components/ui/Icons";

export const APP_ROUTES = [
  {
    path: "/dashboard",
    label: "Dashboard",
    title: "Dashboard",
    subtitle: "Visão geral da operação e indicadores da pousada",
    icon: DashboardIcon,
  },
  {
    path: "/quartos",
    label: "Quartos",
    title: "Quartos",
    subtitle: "Acompanhamento das unidades e disponibilidade",
    icon: RoomsIcon,
  },
  {
    path: "/hospedes",
    label: "Hóspedes",
    title: "Hóspedes",
    subtitle: "Cadastro e histórico de hóspedes",
    icon: GuestsIcon,
  },
  {
    path: "/reservas",
    label: "Reservas",
    title: "Reservas",
    subtitle: "Controle de check-ins, check-outs e agendamentos",
    icon: ReservationsIcon,
  },
  {
    path: "/servicos",
    label: "Serviços",
    title: "Serviços",
    subtitle: "Serviços adicionais e comodidades oferecidas",
    icon: ServicesIcon,
  },
  {
    path: "/tipos-quarto",
    label: "Tipos de Quarto",
    title: "Tipos de Quarto",
    subtitle: "Categorias, tarifas-base e configurações de acomodação",
    icon: RoomTypesIcon,
  },
];

export function getRouteMeta(pathname) {
  return (
    APP_ROUTES.find(
      (route) =>
        pathname === route.path || pathname.startsWith(`${route.path}/`)
    ) ?? {
      path: pathname,
      label: "Pousada",
      title: "Sistema de Pousada",
      subtitle: "Gerenciamento hoteleiro",
      icon: DashboardIcon,
    }
  );
}
