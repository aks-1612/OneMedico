import {
  db,
  hospitals,
  users,
  userHospitals,
  patients,
  medicines,
  healthRecords,
  appointments,
  emergencyInfo,
} from "@workspace/db";
import { randomUUID } from "crypto";

async function main() {
  const chennaiHospitals = [
    { id: "H001", name: "City General Hospital", address: "Anna Salai, Chennai 600002" },
    { id: "H002", name: "Apollo Hospitals Greams Road", address: "21 Greams Lane, Chennai 600006" },
    { id: "H003", name: "MIOT International", address: "4/112 Mount Poonamallee Rd, Chennai 600089" },
    { id: "H004", name: "Fortis Malar Hospital", address: "52 1st Main Rd, Adyar, Chennai 600020" },
    { id: "H005", name: "Sri Ramachandra Medical Centre", address: "Porur, Chennai 600116" },
    { id: "H006", name: "Kauvery Hospital", address: "199 Luz Church Rd, Mylapore, Chennai 600004" },
    { id: "H007", name: "Global Hospitals Chennai", address: "439 Cheran Nagar, Perumbakkam, Chennai 600100" },
    { id: "H008", name: "Vijaya Hospital", address: "180 NSK Salai, Vadapalani, Chennai 600026" },
    { id: "H009", name: "Stanley Medical College Hospital", address: "Old Jail Rd, Royapuram, Chennai 600001" },
    { id: "H010", name: "Rajiv Gandhi Government General Hospital", address: "EVR Periyar Salai, Park Town, Chennai 600003" },
  ];

  for (const h of chennaiHospitals) {
    await db
      .insert(hospitals)
      .values({ id: h.id, name: h.name, city: "Chennai", address: h.address })
      .onConflictDoNothing();
  }

  const demoUsers = [
    { username: "admin", password: "admin123", fullName: "Aarav Admin", email: "admin@onemedico.in", role: "admin" },
    { username: "doctor1", password: "doc123", fullName: "Dr. Priya Raman", email: "priya@onemedico.in", role: "doctor" },
    { username: "nurse1", password: "nurse123", fullName: "Nisha Kumar", email: "nisha@onemedico.in", role: "nurse" },
    { username: "patient1", password: "pat123", fullName: "Aditya Singh", email: "adityaksingh1727@gmail.com", role: "patient" },
  ];

  const userIdByUsername: Record<string, string> = {};
  for (const u of demoUsers) {
    const id = randomUUID();
    await db
      .insert(users)
      .values({ id, ...u })
      .onConflictDoNothing({ target: users.username });
    const row = await db
      .select()
      .from(users)
      .where(eqUsername(u.username));
    userIdByUsername[u.username] = row[0]!.id;
  }

  for (const username of Object.keys(userIdByUsername)) {
    const uid = userIdByUsername[username]!;
    const links: string[] =
      username === "admin"
        ? ["H001", "H002", "H003"]
        : username === "doctor1"
          ? ["H001", "H004"]
          : username === "nurse1"
            ? ["H001"]
            : ["H001"];
    for (const hid of links) {
      await db.insert(userHospitals).values({ userId: uid, hospitalId: hid }).onConflictDoNothing();
    }
  }

  const seedPatients = [
    { id: "P001", fullName: "John Doe", age: 45, gender: "Male", bloodGroup: "O+", contact: "+91-99400-00101", address: "123 Mount Road, Chennai 600002" },
    { id: "P002", fullName: "Sarah Johnson", age: 32, gender: "Female", bloodGroup: "A+", contact: "+91-99400-00102", address: "45 Anna Nagar East, Chennai 600102" },
    { id: "P003", fullName: "Robert Smith", age: 58, gender: "Male", bloodGroup: "B+", contact: "+91-99400-00103", address: "78 Velachery Main Rd, Chennai 600042" },
  ];
  for (const p of seedPatients) {
    await db
      .insert(patients)
      .values({ ...p, hospitalId: "H001" })
      .onConflictDoNothing();
  }

  const meds = [
    { patientId: "P001", name: "Metformin", dosage: "500mg", frequency: "Twice Daily", times: ["morning", "evening"], meal: "after_meal" },
    { patientId: "P001", name: "Aspirin", dosage: "75mg", frequency: "Once Daily", times: ["morning"], meal: "after_meal" },
    { patientId: "P002", name: "Lisinopril", dosage: "10mg", frequency: "Once Daily", times: ["morning"], meal: "before_meal" },
    { patientId: "P003", name: "Vitamin D", dosage: "1000 IU", frequency: "Once Daily", times: ["morning"], meal: "after_meal" },
  ];
  for (const m of meds) {
    await db.insert(medicines).values({ id: randomUUID(), hospitalId: "H001", ...m }).onConflictDoNothing();
  }

  const records = [
    { patientId: "P001", feedingDate: "2026-04-15", feedingTime: "09:00", bp: "135/85", sugar: "125", pulse: "78", temperature: "98.4", oxygen: "98" },
    { patientId: "P002", feedingDate: "2026-04-16", feedingTime: "10:30", bp: "118/75", sugar: "95", pulse: "72", temperature: "98.6", oxygen: "99" },
    { patientId: "P003", feedingDate: "2026-04-17", feedingTime: "08:45", bp: "142/92", sugar: "110", pulse: "85", temperature: "99.2", oxygen: "97", notes: "High BP, patient feeling stressed" },
  ];
  for (const r of records) {
    await db.insert(healthRecords).values({ id: randomUUID(), hospitalId: "H001", ...r }).onConflictDoNothing();
  }

  const appts = [
    { patientId: "P001", doctorName: "Dr. Emily Carter", specialty: "Cardiologist", date: "2026-04-25", time: "10:00", reason: "Follow-up for blood pressure management" },
    { patientId: "P002", doctorName: "Dr. Michael Brown", specialty: "General Physician", date: "2026-04-22", time: "14:30", reason: "Annual checkup" },
    { patientId: "P003", doctorName: "Dr. Lisa Anderson", specialty: "Cardiologist", date: "2026-04-30", time: "09:00", reason: "High blood pressure consultation" },
  ];
  for (const a of appts) {
    await db.insert(appointments).values({ id: randomUUID(), hospitalId: "H001", ...a }).onConflictDoNothing();
  }

  const em = [
    { patientId: "P001", contactName: "Jane Doe", relationship: "Spouse", contactNumber: "+91-99400-00201", allergies: "Penicillin", chronicDiseases: "Type 2 Diabetes, Hypertension" },
    { patientId: "P002", contactName: "Mark Johnson", relationship: "Brother", contactNumber: "+91-99400-00202" },
    { patientId: "P003", contactName: "Mary Smith", relationship: "Wife", contactNumber: "+91-99400-00203", allergies: "Sulfa drugs", chronicDiseases: "Hypertension, High cholesterol" },
  ];
  for (const e of em) {
    await db.insert(emergencyInfo).values({ id: randomUUID(), hospitalId: "H001", ...e }).onConflictDoNothing();
  }

  console.log("Seed complete.");
  process.exit(0);
}

import { eq } from "drizzle-orm";
function eqUsername(u: string) {
  return eq(users.username, u);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
