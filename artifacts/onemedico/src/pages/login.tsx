import { useAuth } from "@/lib/auth-context";
import { useLogin, useRegister, useListHospitals, getGetMeQueryKey } from "@workspace/api-client-react";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Stethoscope } from "lucide-react";
import logoUrl from "/logo.png";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
  role: z.enum(["admin", "doctor", "nurse", "patient"]),
  hospitalId: z.string().min(1, "Hospital is required"),
});

const registerSchema = z.object({
  fullName: z.string().min(1, "Full Name is required"),
  username: z.string().min(4, "Username must be at least 4 characters"),
  email: z.string().email("Invalid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.enum(["admin", "doctor", "nurse", "patient"]),
  hospitalId: z.string().min(1, "Hospital is required"),
  contact: z.string().min(1, "Contact number is required"),
  address: z.string().min(1, "Address is required"),
});

export default function Login() {
  const { user, setAuth } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (user) setLocation("/dashboard");
  }, [user, setLocation]);

  const [loginUsername, setLoginUsername] = useState("");
  const [debouncedUsername, setDebouncedUsername] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedUsername(loginUsername), 500);
    return () => clearTimeout(timer);
  }, [loginUsername]);

  const { data: allHospitals = [] } = useListHospitals();
  const { data: userHospitals = [] } = useListHospitals(
    { username: debouncedUsername },
    { query: { enabled: debouncedUsername.length > 0 } }
  );

  const loginForm = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: "", password: "", role: "admin", hospitalId: "" },
  });

  const registerForm = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: "", username: "", email: "", password: "", role: "admin", hospitalId: "", contact: "", address: "" },
  });

  useEffect(() => {
    if (userHospitals.length > 0 && !loginForm.getValues("hospitalId")) {
      loginForm.setValue("hospitalId", userHospitals[0].id);
    }
  }, [userHospitals, loginForm]);

  const loginMutation = useLogin({
    mutation: {
      onSuccess: (data) => {
        const h = data.hospitals.find(h => h.id === loginForm.getValues("hospitalId"));
        if (h) {
          setAuth(data.user, h, data.hospitals);
          toast({ title: "Logged in successfully" });
          setLocation("/dashboard");
        }
      },
      onError: () => toast({
        variant: "destructive",
        title: "Login failed",
        description: "Incorrect credentials: username or password"
      })
    }
  });

  const registerMutation = useRegister({
    mutation: {
      onSuccess: (data) => {
        const h = data.hospitals.find(h => h.id === registerForm.getValues("hospitalId"));
        if (h) {
          setAuth(data.user, h, data.hospitals);
          toast({ title: "Registered successfully" });
          setLocation("/dashboard");
        }
      },
      onError: () => toast({ variant: "destructive", title: "Registration failed" })
    }
  });

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/10 via-transparent to-transparent pointer-events-none" />
      
      <div className="w-full max-w-md z-10 relative">
        <div className="flex flex-col items-center mb-6 gap-2">
          <img src={logoUrl} alt="OneMedico" className="h-20 w-20 rounded-2xl shadow-xl object-cover" />
          <h1 className="font-bold text-3xl tracking-tight" style={{ color: "#1AA9D6" }}>OneMedico</h1>
        </div>

        <Tabs defaultValue="login" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="login">Login</TabsTrigger>
            <TabsTrigger value="register">Register</TabsTrigger>
          </TabsList>

          <TabsContent value="login">
            <Card className="border-t-4 border-t-primary shadow-lg">
              <CardHeader className="space-y-1 text-center">
                <CardTitle className="text-2xl font-bold">Welcome Back</CardTitle>
                <CardDescription>Enter your credentials to access your account</CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...loginForm}>
                  <form onSubmit={loginForm.handleSubmit((d) => loginMutation.mutate({ data: d }))} className="space-y-4">
                    <FormField control={loginForm.control} name="username" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Username</FormLabel>
                        <FormControl>
                          <Input {...field} onChange={e => { field.onChange(e); setLoginUsername(e.target.value); }} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    
                    <FormField control={loginForm.control} name="hospitalId" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Select Hospital</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                          disabled={debouncedUsername.length === 0 || userHospitals.length === 0}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue
                                placeholder={
                                  debouncedUsername.length === 0
                                    ? "Enter username first"
                                    : userHospitals.length === 0
                                    ? "No linked hospitals found"
                                    : "Select a hospital"
                                }
                              />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {userHospitals.map(h => (
                              <SelectItem key={h.id} value={h.id}>{h.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />

                    <FormField control={loginForm.control} name="password" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Password</FormLabel>
                        <FormControl>
                          <Input type="password" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />

                    <FormField control={loginForm.control} name="role" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Role</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger><SelectValue placeholder="Select a role" /></SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="admin">Admin</SelectItem>
                            <SelectItem value="doctor">Doctor</SelectItem>
                            <SelectItem value="nurse">Nurse</SelectItem>
                            <SelectItem value="patient">Patient</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />

                    <Button type="submit" className="w-full mt-6" disabled={loginMutation.isPending}>
                      {loginMutation.isPending ? "Logging in..." : "Login"}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>

            <Card className="mt-4 bg-primary/5 border-primary/20">
              <CardHeader className="pb-2 pt-4">
                <CardTitle className="text-sm font-medium flex items-center text-primary">
                  <Stethoscope className="w-4 h-4 mr-2" />
                  Quick Login Demo
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs space-y-1 text-muted-foreground pb-4">
                <p><strong>Admin:</strong> admin / admin123</p>
                <p><strong>Doctor:</strong> doctor1 / doc123</p>
                <p><strong>Nurse:</strong> nurse1 / nurse123</p>
                <p><strong>Patient:</strong> patient1 / pat123</p>
                <p className="mt-2 pt-2 border-t text-xs italic">Uses H001 - City General Hospital</p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="register">
            <Card className="border-t-4 border-t-primary shadow-lg">
              <CardHeader className="space-y-1 text-center">
                <CardTitle className="text-2xl font-bold">Create Account</CardTitle>
                <CardDescription>Join OneMedico to manage healthcare smarter</CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...registerForm}>
                  <form onSubmit={registerForm.handleSubmit((d) => registerMutation.mutate({ data: d }))} className="space-y-4">
                    <FormField control={registerForm.control} name="fullName" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Full Name</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={registerForm.control} name="username" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Username</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={registerForm.control} name="email" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl><Input type="email" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={registerForm.control} name="password" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Password</FormLabel>
                        <FormControl><Input type="password" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={registerForm.control} name="contact" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Contact Number</FormLabel>
                        <FormControl><Input type="tel" placeholder="+91 90000 00000" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={registerForm.control} name="address" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Address</FormLabel>
                        <FormControl><Input placeholder="Street, City, PIN" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    
                    <div className="grid grid-cols-2 gap-4">
                      <FormField control={registerForm.control} name="role" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Role</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger><SelectValue placeholder="Role" /></SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="admin">Admin</SelectItem>
                              <SelectItem value="doctor">Doctor</SelectItem>
                              <SelectItem value="nurse">Nurse</SelectItem>
                              <SelectItem value="patient">Patient</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={registerForm.control} name="hospitalId" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Hospital</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {allHospitals.map(h => (
                                <SelectItem key={h.id} value={h.id}>{h.name}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )} />
                    </div>

                    <Button type="submit" className="w-full mt-6" disabled={registerMutation.isPending}>
                      {registerMutation.isPending ? "Creating account..." : "Register"}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
