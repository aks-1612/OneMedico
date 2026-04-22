import { useAuth } from "@/lib/auth-context";
import { useListMedicines, useCreateMedicine, getListMedicinesQueryKey, useListPatients } from "@workspace/api-client-react";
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
import { Search, Plus, Pill, Activity, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { getErrorMessage } from "@/lib/error";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

const medicineSchema = z.object({
  patientId: z.string().min(1, "Patient is required"),
  name: z.string().min(1, "Medicine name is required"),
  dosage: z.string().min(1, "Dosage is required"),
  frequency: z.string().min(1, "Frequency is required"),
  times: z.array(z.enum(["morning", "afternoon", "evening", "night"])).min(1, "Select at least one time"),
  meal: z.enum(["empty_stomach", "before_meal", "after_meal"]),
  notes: z.string().optional(),
});

export default function Medicines() {
  const { hospital } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const { data: medicines = [], isLoading } = useListMedicines(
    { hospitalId: hospital?.id || "" },
    { query: { enabled: !!hospital?.id } }
  );

  const { data: patients = [] } = useListPatients(
    { hospitalId: hospital?.id || "" },
    { query: { enabled: !!hospital?.id } }
  );

  const createMutation = useCreateMedicine({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListMedicinesQueryKey({ hospitalId: hospital?.id || "" }) });
        toast({ title: "Medicine reminder added successfully" });
        setIsOpen(false);
        form.reset();
      },
      onError: (err) => toast({ variant: "destructive", title: "Failed to add medicine", description: getErrorMessage(err) })
    }
  });

  const form = useForm<z.infer<typeof medicineSchema>>({
    resolver: zodResolver(medicineSchema),
    defaultValues: { patientId: "", name: "", dosage: "", frequency: "", times: [], meal: "after_meal", notes: "" },
  });

  const filteredMedicines = medicines.filter(m => 
    m.patientId.toLowerCase().includes(search.toLowerCase()) || 
    m.name.toLowerCase().includes(search.toLowerCase())
  );

  const timeOptions = [
    { id: "morning", label: "Morning" },
    { id: "afternoon", label: "Afternoon" },
    { id: "evening", label: "Evening" },
    { id: "night", label: "Night" }
  ] as const;

  const mealLabels: Record<string, string> = {
    empty_stomach: "Empty Stomach",
    before_meal: "Before Meal",
    after_meal: "After Meal"
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Pill className="w-6 h-6 text-primary" /> Medicines & Reminders
          </h1>
          <p className="text-muted-foreground">Manage patient prescriptions and schedules</p>
        </div>

        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2"><Plus className="w-4 h-4" /> Add Reminder</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Add Medicine Reminder</DialogTitle>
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
                  <FormField control={form.control} name="name" render={({ field }) => (
                    <FormItem><FormLabel>Medicine Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="dosage" render={({ field }) => (
                    <FormItem><FormLabel>Dosage (e.g. 500mg)</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                </div>

                <FormField control={form.control} name="frequency" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Frequency</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Select frequency" /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="Once daily">Once daily</SelectItem>
                        <SelectItem value="Twice daily">Twice daily</SelectItem>
                        <SelectItem value="Thrice daily">Thrice daily</SelectItem>
                        <SelectItem value="Four times daily">Four times daily</SelectItem>
                        <SelectItem value="As needed">As needed</SelectItem>
                        <SelectItem value="Once a week">Once a week</SelectItem>
                        <SelectItem value="Twice a week">Twice a week</SelectItem>
                        <SelectItem value="Once a month">Once a month</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />

                <FormField control={form.control} name="times" render={() => (
                  <FormItem>
                    <div className="mb-4">
                      <FormLabel className="text-base">Time of Day</FormLabel>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {timeOptions.map((time) => (
                        <FormField key={time.id} control={form.control} name="times" render={({ field }) => {
                          const isSelected = field.value?.includes(time.id);
                          return (
                            <Button
                              type="button"
                              variant={isSelected ? "default" : "outline"}
                              size="sm"
                              className={`rounded-full ${isSelected ? 'bg-primary' : ''}`}
                              onClick={() => {
                                const current = field.value || [];
                                const updated = isSelected
                                  ? current.filter(val => val !== time.id)
                                  : [...current, time.id];
                                field.onChange(updated);
                              }}
                            >
                              {isSelected && <Check className="w-3 h-3 mr-1" />}
                              {time.label}
                            </Button>
                          )
                        }} />
                      ))}
                    </div>
                    <FormMessage />
                  </FormItem>
                )} />

                <FormField control={form.control} name="meal" render={({ field }) => (
                  <FormItem className="space-y-3">
                    <FormLabel>Meal Relationship</FormLabel>
                    <FormControl>
                      <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex flex-wrap gap-4">
                        <FormItem className="flex items-center space-x-2 space-y-0">
                          <FormControl><RadioGroupItem value="empty_stomach" /></FormControl>
                          <FormLabel className="font-normal cursor-pointer">Empty Stomach</FormLabel>
                        </FormItem>
                        <FormItem className="flex items-center space-x-2 space-y-0">
                          <FormControl><RadioGroupItem value="before_meal" /></FormControl>
                          <FormLabel className="font-normal cursor-pointer">Before Meal</FormLabel>
                        </FormItem>
                        <FormItem className="flex items-center space-x-2 space-y-0">
                          <FormControl><RadioGroupItem value="after_meal" /></FormControl>
                          <FormLabel className="font-normal cursor-pointer">After Meal</FormLabel>
                        </FormItem>
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <FormField control={form.control} name="notes" render={({ field }) => (
                  <FormItem><FormLabel>Notes (Optional)</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                
                <div className="flex justify-end pt-4">
                  <Button type="submit" disabled={createMutation.isPending}>
                    {createMutation.isPending ? "Adding..." : "Save Reminder"}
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
              placeholder="Search by Patient ID or Medicine..." 
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="py-8 flex justify-center"><Activity className="w-6 h-6 animate-spin text-primary" /></div>
          ) : filteredMedicines.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Pill className="w-12 h-12 mx-auto text-muted mb-3" />
              <p>No active medicines. Add a reminder above.</p>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Patient ID</TableHead>
                    <TableHead>Medicine</TableHead>
                    <TableHead>Dosage</TableHead>
                    <TableHead>Schedule</TableHead>
                    <TableHead>Meal</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredMedicines.map(m => (
                    <TableRow key={m.id}>
                      <TableCell className="font-medium">{m.patientId}</TableCell>
                      <TableCell>{m.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20">{m.dosage}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">{m.frequency}</div>
                        <div className="flex gap-1 mt-1">
                          {m.times.map(t => (
                            <Badge key={t} variant="secondary" className="text-[10px] capitalize px-1 py-0">{t}</Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">{mealLabels[m.meal]}</TableCell>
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
