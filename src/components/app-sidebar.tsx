"use client"

import * as React from "react"
import {
    LayoutDashboard,
    User,
    TrendingUp,
    Wallet,
    AlertTriangle,
    Ticket,
    ClipboardList,
    CalendarDays,
    FileQuestion,
    Crown,
    Sparkles,
    ListChecks,
    Bot,
    UserPlus,
    LogOut,
    Briefcase,
    Target,
    QrCode,
    HandCoins,
} from "lucide-react"

import {
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarRail,
    SidebarFooter,
} from "@/components/ui/sidebar"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { usePathname } from "next/navigation"
import Link from "next/link"
import { useColaborador } from "@/hooks/use-supabase"
import { useSession, signOut } from "next-auth/react"
import { paginaPermitida } from "@/lib/access-control"

type NavItem = {
    title: string
    url: string
    icon: React.ComponentType
    // Rotas (e sub-rotas) que também deixam o item marcado como ativo.
    activePrefixes?: string[]
}

function itemAtivo(item: NavItem, pathname: string): boolean {
    if (pathname === item.url) return true
    return (item.activePrefixes ?? []).some(p => pathname === p || pathname.startsWith(p + "/"))
}

const memberItems: NavItem[] = [
    { title: "Início", url: "/", icon: LayoutDashboard },
    // Logo abaixo do Início: só aparece para o núcleo Gestão de Pessoas e
    // Diretoria (Estratégico), ou quem recebeu acesso manual (filtrado por paginaPermitida, ver access-control.ts).
    { title: "Gestão de Reuniões", url: "/reunioes-management", icon: QrCode },
    { title: "Minhas Atividades", url: "/minhas-prioridades", icon: ListChecks },
    { title: "Performance", url: "/performance", icon: TrendingUp },
    { title: "NPS Gerente", url: "/nps-gerente", icon: Crown },
    { title: "Assistente Pessoal", url: "/assistente-pessoal", icon: Bot },
    { title: "Carteira PIPJ", url: "/wallet", icon: Wallet },
    { title: "PDI", url: "/pdi", icon: Target },
    { title: "Formulários", url: "/formularios", icon: FileQuestion },
    { title: "Minhas Milhas", url: "/milhas", icon: Ticket },
    // O módulo de gasolina (/gasolina) agora é aberto a partir desta página;
    // o item fica ativo nas duas rotas.
    { title: "Pagamentos e Reembolsos", url: "/pagamentos", icon: HandCoins, activePrefixes: ["/pagamentos", "/gasolina"] },
    { title: "Punições", url: "/punishments", icon: AlertTriangle },
    { title: "Presença em Reuniões", url: "/presenca", icon: QrCode },
]

const managementItems: NavItem[] = [
    { title: "Gestão de PDI", url: "/pdi-management", icon: Target },
    { title: "Gestão de Formulários", url: "/forms-management", icon: FileQuestion },
    { title: "Gestão de Pontos", url: "/points-management", icon: ClipboardList },
    { title: "Pontuar Membros", url: "/pontuar-membros", icon: UserPlus },
    { title: "Agente de Feedback", url: "/feedback-agente", icon: Sparkles },
    { title: "Gestão de Milhas", url: "/miles-management", icon: Ticket },
    { title: "Gestão de PIPJ", url: "/pipj-management", icon: Wallet },
    { title: "Gestão de Usuários", url: "/users-management", icon: User },
    { title: "Gestão de Ausências", url: "/absences-management", icon: CalendarDays },
    { title: "Gestão de Alocações", url: "/allocations-management", icon: Briefcase },
]

function NavGroup({ label, items, pathname }: { label: string; items: NavItem[]; pathname: string }) {
    if (items.length === 0) return null
    return (
        <SidebarGroup>
            <SidebarGroupLabel>{label}</SidebarGroupLabel>
            <SidebarGroupContent>
                <SidebarMenu>
                    {items.map((item) => (
                        <SidebarMenuItem key={item.title}>
                            <SidebarMenuButton
                                asChild
                                isActive={itemAtivo(item, pathname)}
                                tooltip={item.title}
                            >
                                <Link href={item.url}>
                                    <item.icon />
                                    <span>{item.title}</span>
                                </Link>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                    ))}
                </SidebarMenu>
            </SidebarGroupContent>
        </SidebarGroup>
    )
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
    const pathname = usePathname()
    const { colaborador } = useColaborador()
    const { data: session } = useSession()
    const userRole = (session?.user as any)?.role

    const user = {
        name: colaborador?.nome || "Carregando...",
        role: colaborador?.cargo_atual || "",
        foto: colaborador?.foto || "",
        initials: colaborador?.nome ? colaborador.nome.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase() : "..."
    }

    // Mesma matriz de acesso usada pelo RouteGuard e pelas APIs — um item só
    // aparece no menu se a página de fato está liberada pra esse colaborador.
    const filteredMemberItems = memberItems.filter(item => paginaPermitida(item.url, colaborador, userRole))
    const filteredManagementItems = managementItems.filter(item => paginaPermitida(item.url, colaborador, userRole))

    return (
        <Sidebar collapsible="icon" {...props}>
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href="/">
                                <div className="flex aspect-square size-8 items-center justify-center rounded-lg">
                                    <img src="/logo-produtiva.png" alt="Produtiva Júnior" className="size-7 object-contain" />
                                </div>
                                <div className="flex flex-col gap-0.5 leading-none">
                                    <span className="font-semibold font-display">Produtiva Júnior</span>
                                    <span className="text-xs text-muted-foreground">v2.0 Portal</span>
                                </div>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavGroup label="Membro" items={filteredMemberItems} pathname={pathname} />
                <NavGroup label="Gestão de Pessoas" items={filteredManagementItems} pathname={pathname} />
            </SidebarContent>

            <SidebarFooter>
                <div className="p-1">
                    <div className="flex items-center gap-3 p-2 rounded-xl bg-sidebar-accent/50 border border-sidebar-border/50 hover:bg-sidebar-accent transition-colors group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0 group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:border-none">
                        <Link href="/profile" title="Ver perfil" className="flex items-center gap-3 flex-1 min-w-0 group-data-[collapsible=icon]:flex-none group-data-[collapsible=icon]:justify-center">
                            <Avatar className="h-9 w-9 rounded-lg border border-sidebar-border group-data-[collapsible=icon]:h-8 group-data-[collapsible=icon]:w-8">
                                <AvatarImage src={user.foto} />
                                <AvatarFallback className="bg-primary/10 text-primary font-bold">{user.initials}</AvatarFallback>
                            </Avatar>
                            <div className="flex flex-col text-sm truncate group-data-[collapsible=icon]:hidden flex-1 min-w-0">
                                <span className="font-semibold text-sidebar-foreground">{user.name}</span>
                                <span className="text-xs text-muted-foreground">{user.role}</span>
                            </div>
                        </Link>
                        <button
                            onClick={() => signOut({ callbackUrl: '/login' })}
                            title="Sair da conta"
                            className="shrink-0 p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition-colors group-data-[collapsible=icon]:hidden"
                        >
                            <LogOut className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            </SidebarFooter>
            <SidebarRail />
        </Sidebar>
    )
}

