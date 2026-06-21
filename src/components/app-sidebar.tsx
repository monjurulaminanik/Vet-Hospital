import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard, PawPrint, BedDouble, Package, Stethoscope,
  ScanBarcode, ReceiptText, LogOut, Users, CalendarDays, FileText,
  Syringe, Scissors, FlaskConical, UserCog, Bell, Pill, BarChart3, Languages,
} from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent,
  SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
} from "@/components/ui/sidebar";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";

const groups = [
  {
    label: "Overview",
    items: [
      { tKey: "nav.dashboard", url: "/app", icon: LayoutDashboard },
      { tKey: "nav.reports", url: "/app/reports", icon: BarChart3 },
    ],
  },
  {
    label: "Records",
    items: [
      { tKey: "nav.owners", url: "/app/owners", icon: Users },
      { tKey: "nav.patients", url: "/app/patients", icon: PawPrint },
      { tKey: "nav.staff", url: "/app/staff", icon: UserCog },
    ],
  },
  {
    label: "Clinical",
    items: [
      { tKey: "nav.appointments", url: "/app/appointments", icon: CalendarDays },
      { tKey: "nav.consultations", url: "/app/consultations", icon: FileText },
      { tKey: "nav.prescriptions", url: "/app/prescriptions", icon: Pill },
      { tKey: "nav.vaccinations", url: "/app/vaccinations", icon: Syringe },
      { tKey: "nav.surgeries", url: "/app/surgeries", icon: Stethoscope },
      { tKey: "nav.lab", url: "/app/lab", icon: FlaskConical },
      { tKey: "nav.admissions", url: "/app/admissions", icon: BedDouble },
    ],
  },
  {
    label: "Operations",
    items: [
      { tKey: "nav.grooming", url: "/app/services", icon: Scissors },
      { tKey: "nav.pos", url: "/app/pos", icon: ScanBarcode },
      { tKey: "nav.inventory", url: "/app/inventory", icon: Package },
      { tKey: "nav.invoices", url: "/app/invoices", icon: ReceiptText },
      { tKey: "nav.notifications", url: "/app/notifications", icon: Bell },
    ],
  },
] as const;

export function AppSidebar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { t, lang, setLang } = useI18n();
  const isActive = (url: string) =>
    url === "/app" ? pathname === "/app" : pathname.startsWith(url);

  async function handleSignOut() {
    await supabase.auth.signOut();
    window.location.href = "/auth";
  }

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-2 px-2 py-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-accent text-accent-foreground">
            <PawPrint className="h-4 w-4" />
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-sm font-semibold">Sylhet Pet Care</span>
            <span className="text-xs text-muted-foreground">Hospital staff</span>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        {groups.map((g) => (
          <SidebarGroup key={g.label}>
            <SidebarGroupLabel>{g.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {g.items.map((item) => (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild isActive={isActive(item.url)}>
                      <Link to={item.url} className="flex items-center gap-2">
                        <item.icon className="h-4 w-4" />
                        <span>{t(item.tKey)}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={() => setLang(lang === "en" ? "bn" : "en")}>
              <Languages className="h-4 w-4" />
              <span>{t("lang.toggle")}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={handleSignOut}>
              <LogOut className="h-4 w-4" />
              <span>{t("nav.signout")}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
