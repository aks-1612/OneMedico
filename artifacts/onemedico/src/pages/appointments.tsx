import { useAuth } from "@/lib/auth-context";
import { useListAppointments, useCreateAppointment, getListAppointmentsQueryKey, useListPatients } from "@workspace/api-client-react";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Search, Plus, Calendar, Activity } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { getErrorMessage } from "@/lib/error";
import { PatientField } from "@/components/patient-field";

const appointmentSchema = z.object({
  patientId: z.string().min(1, "Patient is required"),
  doctorName: z.string().min(1, "Doctor name is required"),
  specialty: z.string().min(1, "Specialty is required"),
  date: z.string().min(1, "Date is required"),
  time: z.string().min(1, "Time is required"),
  reason: z.string().min(1, "Reason is required"),
}).superRefine((data, ctx) => {
  const selectedDate = new Date(`${data.date}T${data.time}`);
  if (selectedDate.getTime() < Date.now()) {
    ctx.addIssue({
      path: ["time"],
      message: "Appointment date & time cannot be before the current date & time",
      code: "custom"
    });
  }
});

const SPECIALTIES = [
  "Cardiology", "Dermatology", "Endocrinology", "ENT (Otolaryngology)",
  "Gastroenterology", "General Medicine", "Gynecology", "Nephrology",
  "Neurology", "Oncology", "Ophthalmology", "Orthopedics",
  "Pediatrics", "Psychiatry", "Pulmonology", "Radiology",
  "Urology", "Dentistry"
];

export default function Appointments() {
  const { hospital, user } = useAuth();
  const isPatient = user?.role === "patient";
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const { data: appointments = [], isLoading } = useListAppointments(
    { hospitalId: hospital?.id || "" },
    { query: { enabled: !!hospital?.id } }
  );

  const { data: patients = [] } = useListPatients(
    { hospitalId: hospital?.id || "" },
    { query: { enabled: !!hospital?.id } }
  );

  const createMutation = useCreateAppointment({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAppointmentsQueryKey({ hospitalId: hospital?.id || "" }) });
        toast({ title: "Appointment scheduled successfully" });
        setIsOpen(false);
        form.reset();
      },
      onError: (err) => toast({ variant: "destructive", title: "Failed to schedule appointment", description: getErrorMessage(err) })
    }
  });

  const today = new Date().toISOString().split('T')[0];

  const form = useForm<z.infer<typeof appointmentSchema>>({
    resolver: zodResolver(appointmentSchema),
    defaultValues: { 
      patientId: "", doctorName: "", specialty: "", date: today, time: "09:00", reason: "" 
    },
  });

  const filteredAppointments = appointments.filter(a => {
    const q = search.toLowerCase();
    if (isPatient) {
      return a.date.toLowerCase().includes(q) || a.doctorName.toLowerCase().includes(q);
    }
    return a.patientId.toLowerCase().includes(q) || a.doctorName.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Calendar className="w-6 h-6 text-primary" /> Appointments
          </h1>
          <p className="text-muted-foreground">Schedule and manage doctor visits</p>
        </div>

        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2"><Plus className="w-4 h-4" /> Schedule Appointment</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Schedule Appointment</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(d => createMutation.mutate({ data: { ...d, hospitalId: hospital?.id || "" } }))} className="space-y-4">
                <PatientField form={form} />

                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="doctorName" render={({ field }) => (
                    <FormItem><FormLabel>Doctor Name</FormLabel><FormControl><Input placeholder="Dr. Smith" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="specialty" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Specialty</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Select specialty" /></SelectTrigger></FormControl>
                        <SelectContent className="max-h-72">
                          {SPECIALTIES.map(s => (
                            <SelectItem key={s} value={s}>{s}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="date" render={({ field }) => (
                    <FormItem><FormLabel>Date</FormLabel><FormControl><Input type="date" min={today} {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="time" render={({ field }) => (
                    <FormItem><FormLabel>Time</FormLabel><FormControl><Input type="time" min={form.watch("date") === today ? new Date().toTimeString().slice(0,5) : undefined} {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                </div>
                
                <FormField control={form.control} name="reason" render={({ field }) => (
                  <FormItem><FormLabel>Reason for Visit</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                
                <div className="flex justify-end pt-4">
                  <Button type="submit" disabled={createMutation.isPending}>
                    {createMutation.isPending ? "Scheduling..." : "Schedule Appointment"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center space-x-2 bg-muted/50 rounded-md px-3 py-2 w-full sm:w-96">
            <Search className="w-4 h-4 text-muted-foreground" />
            <input 
              className="bg-transparent border-none outline-none text-sm w-full" 
              placeholder={isPatient ? "Search by date or doctor..." : "Search by Patient ID or Doctor..."} 
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="py-8 flex justify-center"><Activity className="w-6 h-6 animate-spin text-primary" /></div>
          ) : filteredAppointments.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Calendar className="w-12 h-12 mx-auto text-muted mb-3" />
              <p>No appointments scheduled. Add one above.</p>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Patient ID</TableHead>
                    <TableHead>Doctor & Specialty</TableHead>
                    <TableHead>Schedule</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAppointments.map(a => {
                    const isPast = new Date(`${a.date}T${a.time}`) < new Date();
                    return (
                      <TableRow key={a.id}>
                        <TableCell className="font-medium">{a.patientId}</TableCell>
                        <TableCell>
                          <div>{a.doctorName}</div>
                          <div className="text-sm text-muted-foreground">{a.specialty}</div>
                        </TableCell>
                        <TableCell>
                          <div>{new Date(a.date).toLocaleDateString()}</div>
                          <div className="text-sm text-primary font-medium">{a.time}</div>
                        </TableCell>
                        <TableCell className="max-w-xs truncate" title={a.reason}>{a.reason}</TableCell>
                        <TableCell>
                          <Badge variant={isPast ? "secondary" : "default"} className={isPast ? "" : "bg-primary/20 text-primary hover:bg-primary/30 shadow-none border-0"}>
                            {isPast ? "Completed" : "Upcoming"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
