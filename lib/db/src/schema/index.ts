import {
  pgTable,
  text,
  integer,
  timestamp,
  primaryKey,
} from "drizzle-orm/pg-core";

export const hospitals = pgTable("hospitals", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  city: text("city").notNull(),
  address: text("address").notNull(),
});

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  username: text("username").notNull().unique(),
  fullName: text("full_name").notNull(),
  email: text("email").notNull(),
  password: text("password").notNull(),
  role: text("role").notNull(),
  patientId: text("patient_id"),
  contact: text("contact"),
  address: text("address"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const userHospitals = pgTable(
  "user_hospitals",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    hospitalId: text("hospital_id")
      .notNull()
      .references(() => hospitals.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.userId, t.hospitalId] })],
);

export const patients = pgTable("patients", {
  id: text("id").primaryKey(),
  hospitalId: text("hospital_id")
    .notNull()
    .references(() => hospitals.id, { onDelete: "cascade" }),
  fullName: text("full_name").notNull(),
  age: integer("age").notNull(),
  gender: text("gender").notNull(),
  bloodGroup: text("blood_group").notNull(),
  contact: text("contact").notNull(),
  address: text("address").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const medicines = pgTable("medicines", {
  id: text("id").primaryKey(),
  hospitalId: text("hospital_id")
    .notNull()
    .references(() => hospitals.id, { onDelete: "cascade" }),
  patientId: text("patient_id").notNull(),
  name: text("name").notNull(),
  dosage: text("dosage").notNull(),
  frequency: text("frequency").notNull(),
  times: text("times").array().notNull(),
  meal: text("meal").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const healthRecords = pgTable("health_records", {
  id: text("id").primaryKey(),
  hospitalId: text("hospital_id")
    .notNull()
    .references(() => hospitals.id, { onDelete: "cascade" }),
  patientId: text("patient_id").notNull(),
  feedingDate: text("feeding_date").notNull(),
  feedingTime: text("feeding_time").notNull(),
  bp: text("bp").notNull(),
  sugar: text("sugar").notNull(),
  pulse: text("pulse").notNull(),
  temperature: text("temperature").notNull(),
  oxygen: text("oxygen").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const appointments = pgTable("appointments", {
  id: text("id").primaryKey(),
  hospitalId: text("hospital_id")
    .notNull()
    .references(() => hospitals.id, { onDelete: "cascade" }),
  patientId: text("patient_id").notNull(),
  doctorName: text("doctor_name").notNull(),
  specialty: text("specialty").notNull(),
  date: text("date").notNull(),
  time: text("time").notNull(),
  reason: text("reason").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const emergencyInfo = pgTable("emergency_info", {
  id: text("id").primaryKey(),
  hospitalId: text("hospital_id")
    .notNull()
    .references(() => hospitals.id, { onDelete: "cascade" }),
  patientId: text("patient_id").notNull(),
  contactName: text("contact_name").notNull(),
  relationship: text("relationship").notNull(),
  contactNumber: text("contact_number").notNull(),
  allergies: text("allergies"),
  chronicDiseases: text("chronic_diseases"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
