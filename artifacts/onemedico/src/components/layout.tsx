import { useAuth } from "@/lib/auth-context";
import { useLogout } from "@workspace/api-client-react";
import { Link, useLocation } from "wouter";
import { Pill, Users, Calendar, Phone, Stethoscope, LogOut, Trash2, LayoutDashboard, Mail, MapPin, Building2 } from "lucide-react";
import { canAccess } from "@/lib/permissions";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import logoUrl from "/logo.png";

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, hospital, clearAuth } = useAuth();
  const [location, setLocation] = useLocation();
  const logoutMutation = useLogout({
    mutation: {
      onSuccess: () => {
        clearAuth();
        setLocation("/login");
      }
    }
  });

  if (!user || !hospital) return null;

  const handleLogout = () => logoutMutation.mutate();
  const handleClearData = () => { clearAuth(); setLocation("/login"); };

  const allNavItems = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/patients", label: "Patients", icon: Users },
    { href: "/medicines", label: "Medicines", icon: Pill },
    { href: "/health-records", label: "Health Records", icon: Stethoscope },
    { href: "/appointments", label: "Appointments", icon: Calendar },
    { href: "/emergency-info", label: "Emergency", icon: Phone },
  ];
  const navItems = allNavItems.filter(item => canAccess(item.href, user.role));

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background">
      <header className="sticky top-0 z-50 w-full border-b bg-card shadow-sm">
        <div className="container flex h-16 items-center justify-between px-4 sm:px-8 max-w-7xl mx-auto">
          <div className="flex items-center gap-3">
            <img src={logoUrl} alt="OneMedico" className="h-10 w-10 rounded-lg object-cover shadow-sm" />
            <span className="font-bold text-2xl tracking-tight" style={{ color: "#1AA9D6" }}>OneMedico</span>
          </div>

          <div className="flex items-center gap-4">
            <Badge variant="outline" className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full border-2" style={{ borderColor: "#1AA9D6", backgroundColor: "rgba(26,169,214,0.08)" }}>
              <Building2 className="w-3.5 h-3.5" style={{ color: "#1AA9D6" }} />
              <span className="text-sm font-semibold" style={{ color: "#0F7A9B" }}>{hospital.name}</span>
              <span className="text-xs font-mono" style={{ color: "#1AA9D6" }}>({hospital.id})</span>
            </Badge>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-10 w-auto flex items-center gap-3 pl-2 pr-4 rounded-full border border-border/50 hover:bg-muted/50">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-primary text-primary-foreground font-medium">
                      {user.fullName.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col items-start text-sm">
                    <span className="font-medium leading-none">{user.fullName}</span>
                    <span className="text-xs text-muted-foreground capitalize leading-none mt-1">{user.role}</span>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-72" align="end" forceMount>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-2 py-1">
                    <p className="text-base font-semibold leading-none">{user.fullName}</p>
                    <p className="text-xs text-muted-foreground capitalize">{user.role} · @{user.username}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <div className="px-2 py-2 space-y-2 text-sm">
                  <div className="flex items-start gap-2">
                    <Mail className="w-3.5 h-3.5 mt-0.5 text-muted-foreground shrink-0" />
                    <span className="break-all">{user.email}</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Phone className="w-3.5 h-3.5 mt-0.5 text-muted-foreground shrink-0" />
                    <span>{user.contact || <span className="italic text-muted-foreground">Not provided</span>}</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin className="w-3.5 h-3.5 mt-0.5 text-muted-foreground shrink-0" />
                    <span>{user.address || <span className="italic text-muted-foreground">Not provided</span>}</span>
                  </div>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleClearData} className="text-destructive focus:text-destructive cursor-pointer">
                  <Trash2 className="mr-2 h-4 w-4" />
                  <span>Clear All Data</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleLogout} className="cursor-pointer">
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <div className="container max-w-7xl mx-auto px-4 sm:px-8">
          <nav className="flex items-center gap-6 overflow-x-auto no-scrollbar py-2">
            {navItems.map((item) => {
              const isActive = location === item.href;
              return (
                <Link key={item.href} href={item.href} className={`flex items-center gap-2 px-3 py-2 text-sm font-medium transition-colors relative whitespace-nowrap ${isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'}`}>
                  <item.icon className="h-4 w-4" />
                  {item.label}
                  {isActive && (
                    <span className="absolute bottom-0 left-0 w-full h-0.5 bg-primary rounded-t-full" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="flex-1 container max-w-7xl mx-auto px-4 sm:px-8 py-8">
        {children}
      </main>
    </div>
  );
}
