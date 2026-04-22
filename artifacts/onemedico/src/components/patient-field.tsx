import { useEffect } from "react";
import { useAuth } from "@/lib/auth-context";
import { useListPatients } from "@workspace/api-client-react";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import type { UseFormReturn } from "react-hook-form";

export function PatientField({ form, className }: { form: UseFormReturn<any>; className?: string }) {
  const { user, hospital } = useAuth();
  const { data: patients = [] } = useListPatients(
    { hospitalId: hospital?.id || "" },
    { query: { enabled: !!hospital?.id && user?.role !== "patient" } }
  );

  useEffect(() => {
    if (user?.role === "patient" && user.patientId) {
      form.setValue("patientId", user.patientId);
    }
  }, [user, form]);

  if (user?.role === "patient") {
    return (
      <FormField control={form.control} name="patientId" render={({ field }) => (
        <FormItem className={className}>
          <FormLabel>Patient</FormLabel>
          <FormControl>
            <Input value={user.patientId || ""} readOnly disabled className="bg-muted" />
          </FormControl>
          <input type="hidden" {...field} value={user.patientId || ""} />
          <FormMessage />
        </FormItem>
      )} />
    );
  }

  return (
    <FormField control={form.control} name="patientId" render={({ field }) => (
      <FormItem className={className}>
        <FormLabel>Patient</FormLabel>
        <Select onValueChange={field.onChange} value={field.value}>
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
  );
}
