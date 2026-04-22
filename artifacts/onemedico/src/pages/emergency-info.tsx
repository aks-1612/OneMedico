import { useAuth } from "@/lib/auth-context";
import { useListEmergencyInfo, useCreateEmergencyInfo, getListEmergencyInfoQueryKey, useListPatients } from "@workspace/api-client-react";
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
import { Search, Plus, Phone, Activity, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { getErrorMessage } from "@/lib/error";

const emergencySchema = z.object({
  patientId: z.string().min(1, "Patient is required"),
  contactName: z.string().min(1, "Contact Name is required"),
  relationship: z.string().min(1, "Relationship is required"),
  contactNumber: z.string().min(1, "Contact Number is required"),
  allergies: z.string().optional(),
  chronicDiseases: z.string().optional(),
});

export default function EmergencyInfo() {
  const { hospital } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const { data: records = [], isLoading } = useListEmergencyInfo(
    { hospitalId: hospital?.id || "" },
    { query: { enabled: !!hospital?.id } }
  );

  const { data: patients = [] } = useListPatients(
    { hospitalId: hospital?.id || "" },
    { query: { enabled: !!hospital?.id } }
  );

  const createMutation = useCreateEmergencyInfo({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListEmergencyInfoQueryKey({ hospitalId: hospital?.id || "" }) });
        toast({ title: "Emergency info added successfully" });
        setIsOpen(false);
        form.reset();
      },
      onError: (err) => toast({ variant: "destructive", title: "Failed to add info", description: getErrorMessage(err) })
    }
  });

  const form = useForm<z.infer<typeof emergencySchema>>({
    resolver: zodResolver(emergencySchema),
    defaultValues: { 
      patientId: "", contactName: "", relationship: "", contactNumber: "", allergies: "", chronicDiseases: "" 
    },
  });

  const filteredRecords = records.filter(r => 
    r.patientId.toLowerCase().includes(search.toLowerCase()) ||
    r.contactName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2 text-red-600">
            <Phone className="w-6 h-6" /> Emergency Information
          </h1>
          <p className="text-muted-foreground">Critical contacts and medical alerts</p>
        </div>

        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button variant="destructive" className="gap-2"><Plus className="w-4 h-4" /> Add Emergency Info</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl border-t-4 border-t-destructive">
            <DialogHeader>
              <DialogTitle className="text-destructive flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" /> Add Emergency Information
              </DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(d => createMutation.mutate({ data: { ...d, hospitalId: hospital?.id || "" } }))} className="space-y-4">
                <FormField control={form.control} name="patientId" render={({ field }) => (
                  <FormItem>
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

                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="contactName" render={({ field }) => (
                    <FormItem><FormLabel>Emergency Contact Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="relationship" render={({ field }) => (
                    <FormItem><FormLabel>Relationship</FormLabel><FormControl><Input placeholder="e.g. Spouse, Parent" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="contactNumber" render={({ field }) => (
                    <FormItem className="col-span-2"><FormLabel>Contact Number</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                </div>
                
                <FormField control={form.control} name="allergies" render={({ field }) => (
                  <FormItem><FormLabel>Known Allergies</FormLabel><FormControl><Input placeholder="e.g. Penicillin, Peanuts" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="chronicDiseases" render={({ field }) => (
                  <FormItem><FormLabel>Chronic Diseases</FormLabel><FormControl><Input placeholder="e.g. Asthma, Diabetes" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                
                <div className="flex justify-end pt-4">
                  <Button type="submit" variant="destructive" disabled={createMutation.isPending}>
                    {createMutation.isPending ? "Saving..." : "Save Emergency Info"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="border-red-100">
        <CardHeader className="pb-3 bg-red-50/50 dark:bg-red-950/20">
          <div className="flex items-center space-x-2 bg-background rounded-md px-3 py-2 w-full sm:w-96 border border-red-100 dark:border-red-900">
            <Search className="w-4 h-4 text-muted-foreground" />
            <input 
              className="bg-transparent border-none outline-none text-sm w-full" 
              placeholder="Search by Patient ID or Contact Name..." 
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          {isLoading ? (
            <div className="py-8 flex justify-center"><Activity className="w-6 h-6 animate-spin text-red-600" /></div>
          ) : filteredRecords.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Phone className="w-12 h-12 mx-auto text-red-200 mb-3" />
              <p>No emergency contacts found.</p>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Patient ID</TableHead>
                    <TableHead>Emergency Contact</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Medical Alerts</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRecords.map(r => (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium">{r.patientId}</TableCell>
                      <TableCell>
                        <div className="font-medium">{r.contactName}</div>
                        <div className="text-sm text-muted-foreground">{r.relationship}</div>
                      </TableCell>
                      <TableCell>
                        <a href={`tel:${r.contactNumber}`} className="text-red-600 hover:underline flex items-center gap-1">
                          <Phone className="w-3 h-3" /> {r.contactNumber}
                        </a>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          {r.allergies && (
                            <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200 mr-2">
                              Allergies: {r.allergies}
                            </Badge>
                          )}
                          {r.chronicDiseases && (
                            <Badge variant="outline" className="bg-orange-50 text-orange-700 border-orange-200">
                              Chronic: {r.chronicDiseases}
                            </Badge>
                          )}
                          {!r.allergies && !r.chronicDiseases && (
                            <span className="text-muted-foreground text-sm">None recorded</span>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
