import { useAuth } from "@/lib/auth-context";
import { useGetDashboardSummary } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, Users, Pill, Stethoscope, Calendar, Phone, HeartPulse, Building2, MapPin, PhoneCall } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";

export default function Dashboard() {
  const { user, hospital } = useAuth();
  const { data: summary, isLoading } = useGetDashboardSummary(
    { hospitalId: hospital?.id || "" },
    { query: { enabled: !!hospital?.id } }
  );

  if (isLoading || !summary) {
    return <div className="p-8 flex justify-center items-center h-64"><Activity className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  const { counts } = summary;
  const isPatient = user?.role === "patient";

  const allStatCards = [
    { title: "Total Patients", value: counts.patients, icon: Users, link: "/patients", color: "bg-blue-500/10 text-blue-600", hideForPatient: true },
    { title: "Active Medicines", value: counts.medicines, icon: Pill, link: "/medicines", color: "bg-green-500/10 text-green-600" },
    { title: "Health Records", value: counts.records, icon: Stethoscope, link: "/health-records", color: "bg-purple-500/10 text-purple-600" },
    { title: "Appointments", value: counts.appointments, icon: Calendar, link: "/appointments", color: "bg-orange-500/10 text-orange-600" },
    { title: "Emergency Info", value: counts.emergency, icon: Phone, link: "/emergency-info", color: "bg-red-500/10 text-red-600" },
  ];
  const statCards = allStatCards.filter(c => !(isPatient && c.hideForPatient));

  const heading = isPatient ? "Care Dashboard" : "Hospital Overview";
  const subheading = isPatient ? `Overview of ${hospital?.name}` : "";

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row gap-6 justify-between items-start md:items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-3">
            <HeartPulse className="w-8 h-8 text-primary" />
            {heading}
          </h1>
          {subheading && <p className="text-muted-foreground mt-1">{subheading}</p>}
        </div>
      </div>

      <Card className="overflow-hidden border-2" style={{ borderColor: "#1AA9D6" }}>
        <CardHeader className="pb-3" style={{ background: "linear-gradient(135deg, rgba(26,169,214,0.12), rgba(106,232,184,0.12))" }}>
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl" style={{ backgroundColor: "#1AA9D6" }}>
                <Building2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <CardTitle className="text-xl" style={{ color: "#0F7A9B" }}>{summary.hospital.name}</CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">Healthcare Facility</p>
              </div>
            </div>
            <Badge className="px-3 py-1.5 text-sm font-mono shadow-sm" style={{ backgroundColor: "#1AA9D6", color: "white" }}>
              CODE: {summary.hospital.id}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="pt-4 grid sm:grid-cols-2 gap-3 text-sm">
          <div className="flex items-start gap-2">
            <PhoneCall className="w-4 h-4 mt-0.5 text-muted-foreground shrink-0" />
            <div>
              <div className="text-xs text-muted-foreground">Contact</div>
              <div className="font-medium">+91 44 2222 3333</div>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <MapPin className="w-4 h-4 mt-0.5 text-muted-foreground shrink-0" />
            <div>
              <div className="text-xs text-muted-foreground">Address</div>
              <div className="font-medium">{summary.hospital.address}, {summary.hospital.city}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className={`grid gap-4 md:grid-cols-2 ${statCards.length === 5 ? 'lg:grid-cols-5' : 'lg:grid-cols-4'}`}>
        {statCards.map((stat, i) => (
          <Link key={i} href={stat.link}>
            <Card className="hover:border-primary/50 transition-colors cursor-pointer shadow-sm hover:shadow-md h-full">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{stat.title}</CardTitle>
                <div className={`p-2 rounded-lg ${stat.color}`}>
                  <stat.icon className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{stat.value}</div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Calendar className="w-5 h-5 text-primary" />
              {isPatient ? "My Appointments" : "Recent Appointments"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {summary.appointments.slice(0, 5).map(apt => (
                <div key={apt.id} className="flex items-center justify-between border-b last:border-0 pb-4 last:pb-0">
                  <div>
                    <p className="font-medium">{apt.doctorName}</p>
                    <p className="text-sm text-muted-foreground">{apt.specialty}{!isPatient && ` - Patient: ${apt.patientId}`}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-sm">{new Date(apt.date).toLocaleDateString()}</p>
                    <p className="text-xs text-muted-foreground">{apt.time}</p>
                  </div>
                </div>
              ))}
              {summary.appointments.length === 0 && (
                <p className="text-sm text-muted-foreground italic text-center py-4">No appointments</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Stethoscope className="w-5 h-5 text-primary" />
              {isPatient ? "My Health Records" : "Latest Health Records"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {summary.records.slice(0, 5).map(record => (
                <div key={record.id} className="flex items-center justify-between border-b last:border-0 pb-4 last:pb-0">
                  <div>
                    <p className="font-medium">{isPatient ? "Reading" : `Patient: ${record.patientId}`}</p>
                    <p className="text-sm text-muted-foreground">
                      BP: {record.bp} | Pulse: {record.pulse}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-sm">{new Date(record.feedingDate).toLocaleDateString()}</p>
                    <p className="text-xs text-muted-foreground">{record.feedingTime}</p>
                  </div>
                </div>
              ))}
              {summary.records.length === 0 && (
                <p className="text-sm text-muted-foreground italic text-center py-4">No records</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
