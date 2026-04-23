# OneMedico — C++ OOP Demonstration

Standalone C++ console version of the OneMedico web app, built to demonstrate
all major Object Oriented Programming concepts in one program.

## Build & Run

```bash
g++ -std=c++17 onemedico.cpp -o onemedico
./onemedico
```

Requires a C++17 compiler (g++ 7+ / clang++ 5+).

## OOP Concepts — Where to Find Each One

All line numbers refer to `onemedico.cpp`.

| # | Concept | Where in the code | Lines |
|---|---|---|---|
| 1 | **Class & Object** | Every entity: `User`, `Admin`, `Doctor`, `Nurse`, `SeniorNurse`, `Patient`, `Hospital`, `Medicine`, `Appointment`, `HealthRecord`, `Repository`, `MedicoException` | throughout |
| 2 | **Encapsulation** (private data + public methods) | `User` private fields with public getters | 73–99 |
| 3 | **Abstraction** (abstract base class) | `User` declared with pure virtual functions — cannot be instantiated | 73, 101–103 |
| 4a | **Inheritance — single** | `class Admin : public User` | 127 |
| 4b | **Inheritance — hierarchical** | `Admin`, `Doctor`, `Nurse`, `Patient` all derive from `User` | 127, 141, 165, 188 |
| 4c | **Inheritance — multilevel** | `User → Nurse → SeniorNurse` | 165, 176 |
| 4d | **Inheritance from std library** | `MedicoException : public exception` | 39 |
| 5a | **Run-time Polymorphism** (virtual functions) | `displayProfile`, `showMenu`, `getRole`, `canCreatePatient` | 101–106, overridden in each subclass |
| 5b | **Polymorphic dispatch in action** | `greetUser(const User&)` calls virtual methods on base reference | 360–367 |
| 5c | **Compile-time Polymorphism** | function & operator overloading (see rows 9 & 10) | — |
| 6a | **Parameterized constructors** | All classes (e.g. `User(u, f, h)`) | 84, 129, 145, 167, 178, 191 |
| 6b | **Virtual destructor** | `virtual ~User()` (essential for safe `delete` via base pointer) | 90 |
| 6c | **Default constructor** | `Medicine() = default;` etc. | 226, 247, 273 |
| 7a | **Static data member** | `static int totalUsers;` shared across all User objects | 80, 115 |
| 7b | **Static member function** | `User::getTotalUsers()` | 98 |
| 8 | **Friend function** | `friend ostream& operator<<(ostream&, const User&)` | 112, 118 |
| 9a | **Operator overloading `<<`** | Stream insertion for `User` | 118 |
| 9b | **Operator overloading `==`** | Compare two `Patient` objects by ID | 213 |
| 10a | **Function overloading** (member) | `Hospital::listMedicines()` vs `Hospital::listMedicines(patientId)` | 311, 316 |
| 10b | **Function overloading** (free) | `printSeparator()` vs `printSeparator(char, int)` | 371, 372 |
| 11a | **Class template** | `template<typename T> class Repository` — works for any type | 50–66 |
| 11b | **Function template inside template** | `Repository::filter<Predicate>()` | 60 |
| 12a | **Custom exception class** | `class MedicoException : public exception` | 39–45 |
| 12b | **Throwing an exception** | `Appointment::validateNotPast()` throws on past dates | 266 |
| 12c | **try / catch block** | `main()` catches `MedicoException` | 432–436 |
| 13a | **Composition** ("has-a") | `Hospital` owns 4 `Repository<...>` instances | 287–290 |
| 13b | **Aggregation via STL containers** | `vector<unique_ptr<User>> users` in `main` | 391 |
| 14 | **`this` pointer** | Used inside `Patient::operator==` | 214 |
| 15 | **Access specifiers** | `private:`, `protected:`, `public:` all used in `User` | 74, 82 |
| Bonus | **`override` keyword** | Used in every derived virtual function (modern C++ best practice) | 132, 148, 168, 180, etc. |
| Bonus | **Smart pointers (`unique_ptr`)** | `vector<unique_ptr<User>>` for safe polymorphic ownership | 391 |
| Bonus | **`dynamic_cast`** | Safe down-cast from `User*` to `Patient*` | 416–417 |

## What the Program Does (mirrors the web app)

1. Creates a `Hospital` (City General, Chennai) — composition.
2. Creates 6 users of different roles via base-class pointers.
3. Loops through users polymorphically — each prints a different profile and menu.
4. Reports the total user count using a **static** counter.
5. Adds patients, medicines, and health records to the hospital.
6. Tries to book an appointment in the past → throws & catches a custom exception.
7. Books a valid future appointment.
8. Demonstrates function overloading by listing all medicines, then only one patient's.
9. Prints a hospital summary (counts of each entity).

## Sample Output

```
=== Login as PATIENT:patient1 ===
[PATIENT] Aditya Singh (patient1) @ H001
  PatientID: PAT-1, Age: 30, Gender: Male, Blood: O+
Patient menu: view MY medicines, MY records, MY appointments
Can create patient profiles? NO
...
Total active users (static counter): 6
Caught exception: Appointment date cannot be in the past!
...
=== Hospital H001 - City General Hospital (Chennai) ===
  Patients:     2
  Medicines:    3
  Appointments: 1
  Records:      2
```
