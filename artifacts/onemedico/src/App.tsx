import { AuthProvider, useAuth } from "@/lib/auth-context";
import { Layout } from "@/components/layout";
import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { canAccess } from "@/lib/permissions";
import { useEffect } from "react";
import { ShieldAlert } from "lucide-react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import Patients from "@/pages/patients";
import Medicines from "@/pages/medicines";
import HealthRecords from "@/pages/health-records";
import Appointments from "@/pages/appointments";
import EmergencyInfo from "@/pages/emergency-info";

const queryClient = new QueryClient();

function ProtectedRoute({ component: Component, path }: { component: React.ComponentType; path?: string }) {
  const { user, isLoading } = useAuth();
  const [location, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && !user) setLocation("/login");
  }, [isLoading, user, setLocation]);

  if (isLoading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  if (!user) return null;

  const checkPath = path ?? location;
  if (!canAccess(checkPath, user.role)) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="bg-destructive/10 p-4 rounded-full mb-4">
            <ShieldAlert className="w-10 h-10 text-destructive" />
          </div>
          <h2 className="text-2xl font-bold mb-2">Access Restricted</h2>
          <p className="text-muted-foreground max-w-md">
            Your role (<span className="font-semibold capitalize">{user.role}</span>) doesn't have permission to view this section.
          </p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <Component />
    </Layout>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/">
        <ProtectedRoute component={Dashboard} path="/dashboard" />
      </Route>
      <Route path="/dashboard">
        <ProtectedRoute component={Dashboard} path="/dashboard" />
      </Route>
      <Route path="/patients">
        <ProtectedRoute component={Patients} path="/patients" />
      </Route>
      <Route path="/medicines">
        <ProtectedRoute component={Medicines} path="/medicines" />
      </Route>
      <Route path="/health-records">
        <ProtectedRoute component={HealthRecords} path="/health-records" />
      </Route>
      <Route path="/appointments">
        <ProtectedRoute component={Appointments} path="/appointments" />
      </Route>
      <Route path="/emergency-info">
        <ProtectedRoute component={EmergencyInfo} path="/emergency-info" />
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
