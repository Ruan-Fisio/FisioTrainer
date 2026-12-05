import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  Users,
  Dumbbell,
  ClipboardList,
  UserRound,
  Activity,
  NotebookPen,
  CalendarClock,
  Wallet,
  Receipt,
  ListChecks,
  ScrollText,
  Settings,
  Stethoscope,
  ClipboardCheck,
  FileSignature,
  Bone,
} from "lucide-react";

export type NavLeaf = {
  title: string;
  href: string;
};

export type NavItem =
  | ({ title: string; icon: LucideIcon } & NavLeaf)
  | { title: string; icon: LucideIcon; items: NavLeaf[] };

export const navItems: NavItem[] = [
  { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { title: "Fila de Curadoria", href: "/curadoria", icon: ClipboardCheck },
  { title: "Pacientes", href: "/pacientes", icon: UserRound },
  { title: "Planos", href: "/planos", icon: Wallet },
  { title: "Contratos", href: "/contratos", icon: FileSignature },
  { title: "Serviços", href: "/servicos", icon: Stethoscope },
  { title: "Cobranças", href: "/cobrancas", icon: Receipt },
  { title: "Agenda", href: "/agenda", icon: CalendarClock },
  { title: "Exames", href: "/exames", icon: ClipboardList },
  { title: "Evoluções", href: "/evolucoes", icon: NotebookPen },
  { title: "Treinos", href: "/treinos", icon: ListChecks },
  {
    title: "Biblioteca de Exercícios",
    icon: Dumbbell,
    items: [
      { title: "Exercícios", href: "/biblioteca/exercicios" },
      { title: "Categorias", href: "/biblioteca/categorias" },
    ],
  },
  {
    title: "Biblioteca de Goniometria",
    href: "/biblioteca-goniometria",
    icon: Activity,
  },
  {
    title: "Biblioteca de Testes Especiais",
    href: "/biblioteca-testes-especiais",
    icon: Bone,
  },
  { title: "Usuários", href: "/usuarios", icon: Users },
  { title: "Configurações", href: "/configuracoes", icon: Settings },
  { title: "Logs", href: "/logs", icon: ScrollText },
];
