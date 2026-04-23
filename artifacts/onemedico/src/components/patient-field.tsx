import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { useListPatients } from "@workspace/api-client-react";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { UseFormReturn } from "react-hook-form";

export function PatientField({ form, className }: { form: UseFormReturn<any>; className?: string }) {
  const { user, hospital } = useAuth();
  const [open, setOpen] = useState(false);
  const isPatient = user?.role === "patient";

  const { data: patients = [] } = useListPatients(
    { hospitalId: hospital?.id || "" },
    { query: { enabled: !!hospital?.id && !isPatient } }
  );

  useEffect(() => {
    if (isPatient && user?.patientId) {
      form.setValue("patientId", user.patientId);
    }
  }, [user, form, isPatient]);

  if (isPatient) {
    const display = `${user?.fullName ?? ""} (${user?.patientId ?? ""})`;
    return (
      <FormField control={form.control} name="patientId" render={({ field }) => (
        <FormItem className={className}>
          <FormLabel>Patient</FormLabel>
          <FormControl>
            <Input value={display} readOnly disabled className="bg-muted font-medium" />
          </FormControl>
          <input type="hidden" {...field} value={user?.patientId || ""} />
          <FormMessage />
        </FormItem>
      )} />
    );
  }

  return (
    <FormField control={form.control} name="patientId" render={({ field }) => {
      const selected = patients.find(p => p.id === field.value);
      return (
        <FormItem className={cn("flex flex-col", className)}>
          <FormLabel>Patient</FormLabel>
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <FormControl>
                <Button
                  type="button"
                  variant="outline"
                  role="combobox"
                  className={cn("justify-between font-normal", !field.value && "text-muted-foreground")}
                >
                  {selected ? `${selected.fullName} (${selected.id})` : "Search patient by name or ID..."}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </FormControl>
            </PopoverTrigger>
            <PopoverContent className="p-0 w-[--radix-popover-trigger-width]" align="start">
              <Command
                filter={(value, search) => {
                  const p = patients.find(x => x.id === value);
                  if (!p) return 0;
                  const q = search.toLowerCase();
                  return p.fullName.toLowerCase().includes(q) || p.id.toLowerCase().includes(q) ? 1 : 0;
                }}
              >
                <CommandInput placeholder="Type patient name or ID..." />
                <CommandList>
                  <CommandEmpty>No patient found.</CommandEmpty>
                  <CommandGroup>
                    {patients.map(p => (
                      <CommandItem
                        key={p.id}
                        value={p.id}
                        onSelect={() => {
                          field.onChange(p.id);
                          setOpen(false);
                        }}
                      >
                        <Check className={cn("mr-2 h-4 w-4", field.value === p.id ? "opacity-100" : "opacity-0")} />
                        <span className="font-medium">{p.fullName}</span>
                        <span className="ml-2 text-xs text-muted-foreground">{p.id}</span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
          <FormMessage />
        </FormItem>
      );
    }} />
  );
}
