#include <iostream>
#include <string>
#include <vector>
#include <memory>
#include <algorithm>
#include <stdexcept>
#include <iomanip>
#include <ctime>

using namespace std;

class MedicoException : public exception {
private:
    string msg;
public:
    MedicoException(const string& m) : msg(m) {}
    const char* what() const noexcept override { return msg.c_str(); }
};

template <typename T>
class Repository {
private:
    vector<T> items;
public:
    void add(const T& item) { items.push_back(item); }
    const vector<T>& all() const { return items; }
    int count() const { return (int)items.size(); }

    template <typename Predicate>
    vector<T> filter(Predicate p) const {
        vector<T> out;
        for (const auto& it : items) if (p(it)) out.push_back(it);
        return out;
    }
};

class User {
protected:
    string username;
    string fullName;
    string hospitalId;
    static int totalUsers;

public:
    User(const string& u, const string& f, const string& h)
        : username(u), fullName(f), hospitalId(h) {
        ++totalUsers;
    }

    virtual ~User() { --totalUsers; }

    string getUsername() const { return username; }
    string getFullName() const { return fullName; }
    string getHospitalId() const { return hospitalId; }

    static int getTotalUsers() { return totalUsers; }

    virtual string getRole() const = 0;
    virtual void showMenu() const = 0;
    virtual bool canCreatePatient() const = 0;

    virtual void displayProfile() const {
        cout << "[" << getRole() << "] " << fullName
             << " (" << username << ") @ " << hospitalId << "\n";
    }

    friend ostream& operator<<(ostream& os, const User& u);
};

int User::totalUsers = 0;

ostream& operator<<(ostream& os, const User& u) {
    os << u.getRole() << ":" << u.username;
    return os;
}

class Admin : public User {
public:
    Admin(const string& u, const string& f, const string& h)
        : User(u, f, h) {}

    string getRole() const override { return "ADMIN"; }
    bool canCreatePatient() const override { return true; }

    void showMenu() const override {
        cout << "Admin menu: manage users, hospitals, view all data\n";
    }
};

class Doctor : public User {
private:
    string specialty;
public:
    Doctor(const string& u, const string& f, const string& h, const string& spec)
        : User(u, f, h), specialty(spec) {}

    string getSpecialty() const { return specialty; }

    string getRole() const override { return "DOCTOR"; }
    bool canCreatePatient() const override { return true; }

    void showMenu() const override {
        cout << "Doctor menu: view patients, prescribe medicine, appointments\n";
    }

    void displayProfile() const override {
        User::displayProfile();
        cout << "  Specialty: " << specialty << "\n";
    }
};

class Nurse : public User {
public:
    Nurse(const string& u, const string& f, const string& h)
        : User(u, f, h) {}
    string getRole() const override { return "NURSE"; }
    bool canCreatePatient() const override { return true; }
    void showMenu() const override {
        cout << "Nurse menu: record health data, give medicine reminders\n";
    }
};

class SeniorNurse : public Nurse {
public:
    SeniorNurse(const string& u, const string& f, const string& h)
        : Nurse(u, f, h) {}
    string getRole() const override { return "SENIOR_NURSE"; }
    void showMenu() const override {
        Nurse::showMenu();
        cout << "  + supervise junior nurses, approve medicine changes\n";
    }
};

class Patient : public User {
private:
    string patientId;
    int    age;
    string gender;
    string bloodGroup;
public:
    Patient(const string& u, const string& f, const string& h,
            const string& pid, int a, const string& g, const string& bg)
        : User(u, f, h), patientId(pid), age(a), gender(g), bloodGroup(bg) {}

    string getPatientId() const { return patientId; }
    int    getAge()       const { return age; }

    string getRole() const override { return "PATIENT"; }
    bool canCreatePatient() const override { return false; }

    void showMenu() const override {
        cout << "Patient menu: view MY medicines, MY records, MY appointments\n";
    }

    void displayProfile() const override {
        User::displayProfile();
        cout << "  PatientID: " << patientId
             << ", Age: " << age
             << ", Gender: " << gender
             << ", Blood: " << bloodGroup << "\n";
    }

    bool operator==(const Patient& other) const {
        return this->patientId == other.patientId;
    }
};

class Medicine {
public:
    string patientId;
    string name;
    string dosage;
    string frequency;
    string mealRelation;

    Medicine() = default;
    Medicine(string p, string n, string d, string f, string m)
        : patientId(p), name(n), dosage(d), frequency(f), mealRelation(m) {}

    void print() const {
        cout << "  Medicine[" << patientId << "] " << name
             << " " << dosage << " (" << frequency
             << ", " << mealRelation << ")\n";
    }
};

class Appointment {
public:
    string patientId;
    string doctorName;
    string date;
    string time;
    string reason;

    Appointment() = default;
    Appointment(string p, string d, string dt, string tm, string r)
        : patientId(p), doctorName(d), date(dt), time(tm), reason(r) {}

    void validateNotPast() const {
        time_t now = ::time(nullptr);
        tm* lt = localtime(&now);
        char today[11];
        strftime(today, sizeof(today), "%Y-%m-%d", lt);
        if (date < string(today))
            throw MedicoException("Appointment date cannot be in the past!");
    }

    void print() const {
        cout << "  Appointment[" << patientId << "] " << date
             << " " << time << " with Dr. " << doctorName
             << " - " << reason << "\n";
    }
};

class HealthRecord {
public:
    string patientId;
    string date;
    double temperature;
    int    pulse;
    string notes;

    HealthRecord() = default;
    HealthRecord(string p, string d, double t, int pl, string n)
        : patientId(p), date(d), temperature(t), pulse(pl), notes(n) {}

    void print() const {
        cout << "  Record[" << patientId << "] " << date
             << " temp=" << temperature << "C pulse=" << pulse
             << " - " << notes << "\n";
    }
};

class Hospital {
private:
    string id;
    string name;
    string city;

    Repository<Patient>      patientRepo;
    Repository<Medicine>     medicineRepo;
    Repository<Appointment>  appointmentRepo;
    Repository<HealthRecord> recordRepo;

public:
    Hospital(string i, string n, string c) : id(i), name(n), city(c) {}

    string getId()   const { return id; }
    string getName() const { return name; }

    void addPatient    (const Patient& p)      { patientRepo.add(p); }
    void addMedicine   (const Medicine& m)     { medicineRepo.add(m); }
    void addAppointment(const Appointment& a)  { a.validateNotPast();
                                                 appointmentRepo.add(a); }
    void addRecord     (const HealthRecord& r) { recordRepo.add(r); }

    void listMedicines() const {
        cout << "All medicines (" << medicineRepo.count() << "):\n";
        for (const auto& m : medicineRepo.all()) m.print();
    }
    void listMedicines(const string& patientId) const {
        auto mine = medicineRepo.filter(
            [&](const Medicine& m){ return m.patientId == patientId; });
        cout << "Medicines for " << patientId
             << " (" << mine.size() << "):\n";
        for (const auto& m : mine) m.print();
    }

    void listAppointments(const string& patientId = "") const {
        auto items = patientId.empty()
            ? appointmentRepo.all()
            : appointmentRepo.filter(
                 [&](const Appointment& a){ return a.patientId == patientId; });
        cout << "Appointments (" << items.size() << "):\n";
        for (const auto& a : items) a.print();
    }

    void listRecords(const string& patientId = "") const {
        auto items = patientId.empty()
            ? recordRepo.all()
            : recordRepo.filter(
                 [&](const HealthRecord& r){ return r.patientId == patientId; });
        cout << "Health Records (" << items.size() << "):\n";
        for (const auto& r : items) r.print();
    }

    void summary() const {
        cout << "\n=== Hospital " << id << " - " << name
             << " (" << city << ") ===\n"
             << "  Patients:     " << patientRepo.count() << "\n"
             << "  Medicines:    " << medicineRepo.count() << "\n"
             << "  Appointments: " << appointmentRepo.count() << "\n"
             << "  Records:      " << recordRepo.count() << "\n";
    }
};

void greetUser(const User& u) {
    cout << "\n--- Login as " << u << " ---\n";
    u.displayProfile();
    u.showMenu();
    cout << "Can create patient profiles? "
         << (u.canCreatePatient() ? "YES" : "NO") << "\n";
}

void printSeparator()                 { cout << string(60, '-') << "\n"; }
void printSeparator(char c, int n=60) { cout << string(n, c) << "\n"; }

int main() {
    cout << "===============================================\n"
         << "      OneMedico - C++ OOP Demonstration\n"
         << "===============================================\n";

    Hospital city("H001", "City General Hospital", "Chennai");

    vector<unique_ptr<User>> users;
    users.push_back(make_unique<Admin>      ("admin",    "Alice Admin",   "H001"));
    users.push_back(make_unique<Doctor>     ("doctor1",  "Dr. Bob",       "H001", "Cardiology"));
    users.push_back(make_unique<Nurse>      ("nurse1",   "Nina Nurse",    "H001"));
    users.push_back(make_unique<SeniorNurse>("snurse1",  "Sara Senior",   "H001"));
    users.push_back(make_unique<Patient>    ("patient1", "Aditya Singh",  "H001",
                                             "PAT-1", 30, "Male", "O+"));
    users.push_back(make_unique<Patient>    ("patient2", "Riya Sharma",   "H001",
                                             "PAT-2", 28, "Female", "B+"));

    for (const auto& u : users) greetUser(*u);

    printSeparator('=');
    cout << "Total active users (static counter): "
         << User::getTotalUsers() << "\n";
    printSeparator('=');

    Patient* p1 = dynamic_cast<Patient*>(users[4].get());
    Patient* p2 = dynamic_cast<Patient*>(users[5].get());
    city.addPatient(*p1);
    city.addPatient(*p2);

    cout << "\nIs patient1 == patient2 ? "
         << ((*p1 == *p2) ? "yes" : "no") << "\n";

    city.addMedicine(Medicine("PAT-1", "Paracetamol", "500mg",
                              "twice_a_day", "after_meal"));
    city.addMedicine(Medicine("PAT-1", "Vitamin D",   "1 tab",
                              "once_a_day", "before_meal"));
    city.addMedicine(Medicine("PAT-2", "Amoxicillin", "250mg",
                              "thrice_a_day", "after_meal"));

    city.addRecord(HealthRecord("PAT-1", "2026-04-23", 37.0, 76, "Routine check"));
    city.addRecord(HealthRecord("PAT-2", "2026-04-23", 38.4, 92, "Mild fever"));

    try {
        city.addAppointment(Appointment("PAT-1", "Dr. Bob",
                                        "2020-01-01", "10:00",
                                        "Past date - should fail"));
    } catch (const MedicoException& ex) {
        cout << "\nCaught exception: " << ex.what() << "\n";
    }

    city.addAppointment(Appointment("PAT-1", "Dr. Bob",
                                    "2099-12-31", "11:00", "Annual checkup"));

    printSeparator();
    city.listMedicines();
    printSeparator();
    city.listMedicines("PAT-1");
    printSeparator();
    city.listRecords("PAT-2");
    printSeparator();
    city.listAppointments();

    city.summary();

    cout << "\nProgram completed successfully.\n";
    return 0;
}
