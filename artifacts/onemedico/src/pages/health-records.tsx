import { useAuth } from "@/lib/auth-context";
import { useListHealthRecords, useCreateHealthRecord, getListHealthRecordsQueryKey, useListPatients } from "@workspace/api-client-react";
import { useState } from "react";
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
import { Search, Plus, Stethoscope, Activity, CheckCircle2, AlertTriangle, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { getErrorMessage } from "@/lib/error";

const recordSchema = z.object({
  patientId: z.string().min(1, "Patient is required"),
  feedingDate: z.string().min(1, "Date is required"),
  feedingTime: z.string().min(1, "Time is required"),
  bp: z.string().min(1, "BP is required"),
  sugar: z.string().min(1, "Sugar is required"),
  pulse: z.string().min(1, "Pulse is required"),
  temperature: z.string().min(1, "Temperature is required"),
  oxygen: z.string().min(1, "Oxygen is required"),
  notes: z.string().optional(),
});

function getStatus(type: string, val: string) {
  const num = parseFloat(val.split('/')[0]); // handle BP like 120/80
  if (isNaN(num)) return { label: 'Normal', color: 'bg-green-100 text-green-700', icon: CheckCircle2 };
  
  if (type === 'BP') {
    if (num > 140) return { label: 'High', color: 'bg-red-100 text-red-700', icon: AlertCircle };
    if (num < 90) return { label: 'Low', color: 'bg-orange-100 text-orange-700', icon: AlertTriangle };
  }
  if (type === 'Sugar') {
    if (num > 140) return { label: 'High', color: 'bg-red-100 text-red-700', icon: AlertCircle };
    if (num < 70) return { label: 'Low', color: 'bg-orange-100 text-orange-700', icon: AlertTriangle };
  }
  if (type === 'Pulse') {
    if (num > 100) return { label: 'High', color: 'bg-red-100 text-red-700', icon: AlertCircle };
    if (num < 60) return { label: 'Low', color: 'bg-orange-100 text-orange-700', icon: AlertTriangle };
  }
  if (type === 'Temp') {
    if (num > 99.5) return { label: 'High', color: 'bg-red-100 text-red-700', icon: AlertCircle };
    if (num < 97) return { label: 'Low', color: 'bg-orange-100 text-orange-700', icon: AlertTriangle };
  }
  if (type === 'O2') {
    if (num < 95) return { label: 'Low', color: 'bg-red-100 text-red-700', icon: AlertCircle };
  }
  
  return { label: 'Normal', color: 'bg-green-100 text-green-700', icon: CheckCircle2 };
}

export default function HealthRecords() {
  const { hospital } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const { data: records = [], isLoading } = useListHealthRecords(
    { hospitalId: hospital?.id || "" },
    { query: { enabled: !!hospital?.id } }
  );

  const { data: patients = [] } = useListPatients(
    { hospitalId: hospital?.id || "" },
    { query: { enabled: !!hospital?.id } }
  );

  const createMutation = useCreateHealthRecord({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListHealthRecordsQueryKey({ hospitalId: hospital?.id || "" }) });
        toast({ title: "Health record added successfully" });
        setIsOpen(false);
        form.reset();
      },
      onError: (err) => toast({ variant: "destructive", title: "Failed to add record", description: getErrorMessage(err) })
    }
  });

  const form = useForm<z.infer<typeof recordSchema>>({
    resolver: zodResolver(recordSchema),
    defaultValues: { 
      patientId: "", 
      feedingDate: new Date().toISOString().split('T')[0], 
      feedingTime: new Date().toTimeString().slice(0,5), 
      bp: "", sugar: "", pulse: "", temperature: "", oxygen: "", notes: "" 
    },
  });

  const filteredRecords = records.filter(r => 
    r.patientId.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Stethoscope className="w-6 h-6 text-primary" /> Health Records
          </h1>
          <p className="text-muted-foreground">Monitor vital signs and patient history</p>
        </div>

        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2"><Plus className="w-4 h-4" /> Add Record</Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>Add Health Record</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(d => createMutation.mutate({ data: { ...d, hospitalId: hospital?.id || "" } }))} className="space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <FormField control={form.control} name="patientId" render={({ field }) => (
                    <FormItem className="col-span-3">
                      <FormLabel>Patient</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Select patient" /></SelectTrigger></FormControl>
                        <SelectContent>
                          {patients.map(p => (
                            <SelectItem key={p.id} value={p.id}>{p.fullName} ({p.id})</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />

                  <FormField control={form.control} name="feedingDate" render={({ field }) => (
                    <FormItem><FormLabel>Date</FormLabel><FormControl><Input type="date" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="feedingTime" render={({ field }) => (
                    <FormItem><FormLabel>Time</FormLabel><FormControl><Input type="time" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <div className="col-span-1"></div>

                  <FormField control={form.control} name="bp" render={({ field }) => (
                    <FormItem><FormLabel>Blood Pressure (mmHg)</FormLabel><FormControl><Input placeholder="120/80" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="sugar" render={({ field }) => (
                    <FormItem><FormLabel>Blood Sugar (mg/dL)</FormLabel><FormControl><Input placeholder="100" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="pulse" render={({ field }) => (
                    <FormItem><FormLabel>Pulse Rate (bpm)</FormLabel><FormControl><Input placeholder="72" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="temperature" render={({ field }) => (
                    <FormItem><FormLabel>Temperature (°F)</FormLabel><FormControl><Input placeholder="98.6" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="oxygen" render={({ field }) => (
                    <FormItem><FormLabel>Oxygen (%)</FormLabel><FormControl><Input placeholder="98" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                </div>
                
                <FormField control={form.control} name="notes" render={({ field }) => (
                  <FormItem><FormLabel>Notes</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                
                <div className="flex justify-end pt-4">
                  <Button type="submit" disabled={createMutation.isPending}>
                    {createMutation.isPending ? "Saving..." : "Save Record"}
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
              placeholder="Search by Patient ID..." 
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="py-8 flex justify-center"><Activity className="w-6 h-6 animate-spin text-primary" /></div>
          ) : filteredRecords.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Stethoscope className="w-12 h-12 mx-auto text-muted mb-3" />
              <p>No health records found. Add a record above.</p>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Patient ID</TableHead>
                    <TableHead>Date & Time</TableHead>
                    <TableHead>Vitals</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRecords.map(r => {
                    const bpStatus = getStatus('BP', r.bp);
                    const sugarStatus = getStatus('Sugar', r.sugar);
                    const overallStatus = bpStatus.label === 'Normal' && sugarStatus.label === 'Normal' ? bpStatus : (bpStatus.label !== 'Normal' ? bpStatus : sugarStatus);
                    const Icon = overallStatus.icon;

                    return (
                      <TableRow key={r.id}>
                        <TableCell className="font-medium">{r.patientId}</TableCell>
                        <TableCell>
                          <div>{new Date(r.feedingDate).toLocaleDateString()}</div>
                          <div className="text-sm text-muted-foreground">{r.feedingTime}</div>
                        </TableCell>
                        <TableCell>
                          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                            <div><span className="text-muted-foreground">BP:</span> {r.bp}</div>
                            <div><span className="text-muted-foreground">Sugar:</span> {r.sugar}</div>
                            <div><span className="text-muted-foreground">Pulse:</span> {r.pulse}</div>
                            <div><span className="text-muted-foreground">O2:</span> {r.oxygen}%</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className={`border-0 ${overallStatus.color}`}>
                            <Icon className="w-3 h-3 mr-1" />
                            {overallStatus.label}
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
