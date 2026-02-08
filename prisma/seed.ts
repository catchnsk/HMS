import { PrismaClient, UserRole, DayOfWeek } from "@prisma/client";
import { hashSync } from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // ─── DEPARTMENTS ──────────────────────────────────
  const departments = await Promise.all([
    prisma.department.upsert({ where: { name: "General Medicine" }, update: {}, create: { name: "General Medicine", description: "General outpatient and inpatient care" } }),
    prisma.department.upsert({ where: { name: "Pediatrics" }, update: {}, create: { name: "Pediatrics", description: "Child healthcare" } }),
    prisma.department.upsert({ where: { name: "Orthopedics" }, update: {}, create: { name: "Orthopedics", description: "Bone and joint care" } }),
    prisma.department.upsert({ where: { name: "Gynecology" }, update: {}, create: { name: "Gynecology", description: "Women's health" } }),
    prisma.department.upsert({ where: { name: "Cardiology" }, update: {}, create: { name: "Cardiology", description: "Heart and cardiovascular care" } }),
    prisma.department.upsert({ where: { name: "Dermatology" }, update: {}, create: { name: "Dermatology", description: "Skin care" } }),
    prisma.department.upsert({ where: { name: "ENT" }, update: {}, create: { name: "ENT", description: "Ear, Nose, and Throat" } }),
    prisma.department.upsert({ where: { name: "Ophthalmology" }, update: {}, create: { name: "Ophthalmology", description: "Eye care" } }),
    prisma.department.upsert({ where: { name: "Laboratory" }, update: {}, create: { name: "Laboratory", description: "Diagnostic laboratory services" } }),
    prisma.department.upsert({ where: { name: "Pharmacy" }, update: {}, create: { name: "Pharmacy", description: "Medication dispensing" } }),
    prisma.department.upsert({ where: { name: "Emergency" }, update: {}, create: { name: "Emergency", description: "Emergency and trauma care" } }),
  ]);
  console.log(`  Created ${departments.length} departments`);

  const genMed = departments[0];
  const pedia = departments[1];
  const ortho = departments[2];
  const lab = departments[8];
  const pharmacy = departments[9];

  // ─── USERS ────────────────────────────────────────
  const password = hashSync("password123", 12);
  const users = await Promise.all([
    prisma.user.upsert({ where: { username: "admin" }, update: {}, create: { username: "admin", passwordHash: password, fullName: "System Administrator", role: UserRole.ADMIN } }),
    prisma.user.upsert({ where: { username: "dr.sharma" }, update: {}, create: { username: "dr.sharma", passwordHash: password, fullName: "Dr. Rahul Sharma", role: UserRole.DOCTOR, departmentId: genMed.id, consultationFee: 500 } }),
    prisma.user.upsert({ where: { username: "dr.patel" }, update: {}, create: { username: "dr.patel", passwordHash: password, fullName: "Dr. Priya Patel", role: UserRole.DOCTOR, departmentId: pedia.id, consultationFee: 600 } }),
    prisma.user.upsert({ where: { username: "dr.khan" }, update: {}, create: { username: "dr.khan", passwordHash: password, fullName: "Dr. Ahmed Khan", role: UserRole.DOCTOR, departmentId: ortho.id, consultationFee: 700 } }),
    prisma.user.upsert({ where: { username: "nurse.mary" }, update: {}, create: { username: "nurse.mary", passwordHash: password, fullName: "Mary Johnson", role: UserRole.NURSE, departmentId: genMed.id } }),
    prisma.user.upsert({ where: { username: "reception1" }, update: {}, create: { username: "reception1", passwordHash: password, fullName: "Anita Desai", role: UserRole.RECEPTIONIST } }),
    prisma.user.upsert({ where: { username: "labtech1" }, update: {}, create: { username: "labtech1", passwordHash: password, fullName: "Ravi Kumar", role: UserRole.LAB_TECH, departmentId: lab.id } }),
    prisma.user.upsert({ where: { username: "pharma1" }, update: {}, create: { username: "pharma1", passwordHash: password, fullName: "Suresh Menon", role: UserRole.PHARMACIST, departmentId: pharmacy.id } }),
    prisma.user.upsert({ where: { username: "billing1" }, update: {}, create: { username: "billing1", passwordHash: password, fullName: "Deepa Nair", role: UserRole.BILLING_CLERK } }),
  ]);
  console.log(`  Created ${users.length} users`);

  // ─── DOCTOR SCHEDULES ─────────────────────────────
  const weekdays: DayOfWeek[] = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
  const doctors = users.filter(u => u.role === UserRole.DOCTOR);
  for (const doc of doctors) {
    for (const day of weekdays) {
      await prisma.doctorSchedule.upsert({
        where: { doctorId_dayOfWeek: { doctorId: doc.id, dayOfWeek: day } },
        update: {},
        create: { doctorId: doc.id, dayOfWeek: day, startTime: "09:00", endTime: "17:00", slotDuration: 15 },
      });
    }
  }
  console.log(`  Created doctor schedules`);

  // ─── ICD-10 CODES ─────────────────────────────────
  const icd10Codes = [
    { code: "A09", description: "Infectious gastroenteritis and colitis" },
    { code: "A15.0", description: "Tuberculosis of lung" },
    { code: "B34.9", description: "Viral infection, unspecified" },
    { code: "D50.9", description: "Iron deficiency anaemia, unspecified" },
    { code: "E11.9", description: "Type 2 diabetes mellitus without complications" },
    { code: "E14", description: "Unspecified diabetes mellitus" },
    { code: "E78.5", description: "Hyperlipidaemia, unspecified" },
    { code: "F32.9", description: "Depressive episode, unspecified" },
    { code: "F41.1", description: "Generalized anxiety disorder" },
    { code: "G43.9", description: "Migraine, unspecified" },
    { code: "G47.0", description: "Insomnia" },
    { code: "H10.9", description: "Conjunctivitis, unspecified" },
    { code: "H66.9", description: "Otitis media, unspecified" },
    { code: "I10", description: "Essential (primary) hypertension" },
    { code: "I20.9", description: "Angina pectoris, unspecified" },
    { code: "I25.1", description: "Atherosclerotic heart disease" },
    { code: "I50.9", description: "Heart failure, unspecified" },
    { code: "J00", description: "Acute nasopharyngitis (common cold)" },
    { code: "J02.9", description: "Acute pharyngitis, unspecified" },
    { code: "J03.9", description: "Acute tonsillitis, unspecified" },
    { code: "J06.9", description: "Acute upper respiratory infection, unspecified" },
    { code: "J18.9", description: "Pneumonia, unspecified organism" },
    { code: "J20.9", description: "Acute bronchitis, unspecified" },
    { code: "J30.1", description: "Allergic rhinitis due to pollen" },
    { code: "J31.0", description: "Chronic rhinitis" },
    { code: "J45.9", description: "Asthma, unspecified" },
    { code: "K21.0", description: "Gastro-oesophageal reflux disease with oesophagitis" },
    { code: "K25.9", description: "Gastric ulcer, unspecified" },
    { code: "K29.7", description: "Gastritis, unspecified" },
    { code: "K30", description: "Functional dyspepsia" },
    { code: "K35.8", description: "Acute appendicitis, other and unspecified" },
    { code: "K59.0", description: "Constipation" },
    { code: "K76.0", description: "Fatty (change of) liver, not elsewhere classified" },
    { code: "K80.2", description: "Calculus of gallbladder without cholecystitis" },
    { code: "L20.9", description: "Atopic dermatitis, unspecified" },
    { code: "L23.9", description: "Allergic contact dermatitis, unspecified cause" },
    { code: "L30.9", description: "Dermatitis, unspecified" },
    { code: "L50.9", description: "Urticaria, unspecified" },
    { code: "L70.0", description: "Acne vulgaris" },
    { code: "M25.5", description: "Pain in joint" },
    { code: "M54.5", description: "Low back pain" },
    { code: "M79.3", description: "Panniculitis, unspecified" },
    { code: "N18.9", description: "Chronic kidney disease, unspecified" },
    { code: "N30.0", description: "Acute cystitis" },
    { code: "N39.0", description: "Urinary tract infection, site not specified" },
    { code: "R05", description: "Cough" },
    { code: "R06.0", description: "Dyspnoea" },
    { code: "R10.4", description: "Other and unspecified abdominal pain" },
    { code: "R11", description: "Nausea and vomiting" },
    { code: "R50.9", description: "Fever, unspecified" },
    { code: "R51", description: "Headache" },
    { code: "R53", description: "Malaise and fatigue" },
    { code: "S52.5", description: "Fracture of lower end of radius" },
    { code: "S62.6", description: "Fracture of other finger" },
    { code: "S82.0", description: "Fracture of patella" },
    { code: "S93.4", description: "Sprain and strain of ankle" },
    { code: "T78.4", description: "Allergy, unspecified" },
    { code: "Z00.0", description: "General adult medical examination" },
    { code: "Z23", description: "Need for immunization against single bacterial diseases" },
    { code: "Z30.0", description: "General counselling and advice on contraception" },
  ];

  for (const code of icd10Codes) {
    await prisma.iCD10Code.upsert({
      where: { code: code.code },
      update: {},
      create: code,
    });
  }
  console.log(`  Created ${icd10Codes.length} ICD-10 codes`);

  // ─── DRUG CATALOG ─────────────────────────────────
  const drugs = [
    { name: "Paracetamol 500mg", genericName: "Acetaminophen", strength: "500mg", form: "Tablet", unitPrice: 2 },
    { name: "Paracetamol 650mg", genericName: "Acetaminophen", strength: "650mg", form: "Tablet", unitPrice: 3 },
    { name: "Ibuprofen 400mg", genericName: "Ibuprofen", strength: "400mg", form: "Tablet", unitPrice: 5 },
    { name: "Amoxicillin 500mg", genericName: "Amoxicillin", strength: "500mg", form: "Capsule", unitPrice: 8 },
    { name: "Amoxicillin 250mg", genericName: "Amoxicillin", strength: "250mg", form: "Capsule", unitPrice: 5 },
    { name: "Azithromycin 500mg", genericName: "Azithromycin", strength: "500mg", form: "Tablet", unitPrice: 25 },
    { name: "Azithromycin 250mg", genericName: "Azithromycin", strength: "250mg", form: "Tablet", unitPrice: 15 },
    { name: "Ciprofloxacin 500mg", genericName: "Ciprofloxacin", strength: "500mg", form: "Tablet", unitPrice: 10 },
    { name: "Metformin 500mg", genericName: "Metformin", strength: "500mg", form: "Tablet", unitPrice: 4 },
    { name: "Metformin 850mg", genericName: "Metformin", strength: "850mg", form: "Tablet", unitPrice: 6 },
    { name: "Amlodipine 5mg", genericName: "Amlodipine", strength: "5mg", form: "Tablet", unitPrice: 5 },
    { name: "Amlodipine 10mg", genericName: "Amlodipine", strength: "10mg", form: "Tablet", unitPrice: 8 },
    { name: "Losartan 50mg", genericName: "Losartan", strength: "50mg", form: "Tablet", unitPrice: 7 },
    { name: "Atorvastatin 10mg", genericName: "Atorvastatin", strength: "10mg", form: "Tablet", unitPrice: 8 },
    { name: "Atorvastatin 20mg", genericName: "Atorvastatin", strength: "20mg", form: "Tablet", unitPrice: 12 },
    { name: "Omeprazole 20mg", genericName: "Omeprazole", strength: "20mg", form: "Capsule", unitPrice: 6 },
    { name: "Pantoprazole 40mg", genericName: "Pantoprazole", strength: "40mg", form: "Tablet", unitPrice: 8 },
    { name: "Ranitidine 150mg", genericName: "Ranitidine", strength: "150mg", form: "Tablet", unitPrice: 4 },
    { name: "Cetirizine 10mg", genericName: "Cetirizine", strength: "10mg", form: "Tablet", unitPrice: 3 },
    { name: "Levocetirizine 5mg", genericName: "Levocetirizine", strength: "5mg", form: "Tablet", unitPrice: 5 },
    { name: "Montelukast 10mg", genericName: "Montelukast", strength: "10mg", form: "Tablet", unitPrice: 10 },
    { name: "Salbutamol Inhaler", genericName: "Salbutamol", strength: "100mcg", form: "Inhaler", unitPrice: 120 },
    { name: "Metronidazole 400mg", genericName: "Metronidazole", strength: "400mg", form: "Tablet", unitPrice: 4 },
    { name: "Doxycycline 100mg", genericName: "Doxycycline", strength: "100mg", form: "Capsule", unitPrice: 8 },
    { name: "Cephalexin 500mg", genericName: "Cephalexin", strength: "500mg", form: "Capsule", unitPrice: 12 },
    { name: "Prednisone 10mg", genericName: "Prednisone", strength: "10mg", form: "Tablet", unitPrice: 5 },
    { name: "Diclofenac 50mg", genericName: "Diclofenac", strength: "50mg", form: "Tablet", unitPrice: 4 },
    { name: "Tramadol 50mg", genericName: "Tramadol", strength: "50mg", form: "Capsule", unitPrice: 6 },
    { name: "Domperidone 10mg", genericName: "Domperidone", strength: "10mg", form: "Tablet", unitPrice: 3 },
    { name: "Ondansetron 4mg", genericName: "Ondansetron", strength: "4mg", form: "Tablet", unitPrice: 8 },
    { name: "ORS Sachet", genericName: "Oral Rehydration Salts", strength: "21g", form: "Powder", unitPrice: 10 },
    { name: "Multivitamin Tablet", genericName: "Multivitamin", strength: "-", form: "Tablet", unitPrice: 3 },
    { name: "Iron + Folic Acid", genericName: "Ferrous Sulphate + Folic Acid", strength: "200mg+0.5mg", form: "Tablet", unitPrice: 2 },
    { name: "Calcium + Vitamin D3", genericName: "Calcium Carbonate + Cholecalciferol", strength: "500mg+250IU", form: "Tablet", unitPrice: 5 },
    { name: "Aspirin 75mg", genericName: "Aspirin", strength: "75mg", form: "Tablet", unitPrice: 2 },
    { name: "Clopidogrel 75mg", genericName: "Clopidogrel", strength: "75mg", form: "Tablet", unitPrice: 10 },
    { name: "Insulin Glargine", genericName: "Insulin Glargine", strength: "100IU/ml", form: "Injection", unitPrice: 450 },
    { name: "Betadine Solution", genericName: "Povidone Iodine", strength: "5%", form: "Solution", unitPrice: 35 },
    { name: "Fluconazole 150mg", genericName: "Fluconazole", strength: "150mg", form: "Capsule", unitPrice: 15 },
    { name: "Clotrimazole Cream", genericName: "Clotrimazole", strength: "1%", form: "Cream", unitPrice: 25 },
  ];

  for (const drug of drugs) {
    const existing = await prisma.drugCatalog.findFirst({ where: { name: drug.name } });
    if (!existing) {
      await prisma.drugCatalog.create({ data: drug });
    }
  }
  console.log(`  Created ${drugs.length} drugs in catalog`);

  // ─── LAB TEST CATALOG ─────────────────────────────
  const labTests = [
    { name: "Complete Blood Count (CBC)", department: "Hematology", price: 300, resultTemplate: [
      { parameterName: "Hemoglobin", unit: "g/dL", refRangeLow: 12, refRangeHigh: 17 },
      { parameterName: "WBC Count", unit: "cells/mcL", refRangeLow: 4000, refRangeHigh: 11000 },
      { parameterName: "Platelet Count", unit: "cells/mcL", refRangeLow: 150000, refRangeHigh: 400000 },
      { parameterName: "RBC Count", unit: "million/mcL", refRangeLow: 4.5, refRangeHigh: 5.5 },
      { parameterName: "Hematocrit", unit: "%", refRangeLow: 36, refRangeHigh: 50 },
    ]},
    { name: "Blood Glucose (Fasting)", department: "Biochemistry", price: 100, resultTemplate: [
      { parameterName: "Fasting Blood Sugar", unit: "mg/dL", refRangeLow: 70, refRangeHigh: 100 },
    ]},
    { name: "Blood Glucose (PP)", department: "Biochemistry", price: 100, resultTemplate: [
      { parameterName: "Post Prandial Blood Sugar", unit: "mg/dL", refRangeLow: 70, refRangeHigh: 140 },
    ]},
    { name: "HbA1c", department: "Biochemistry", price: 500, resultTemplate: [
      { parameterName: "HbA1c", unit: "%", refRangeLow: 4.0, refRangeHigh: 5.6 },
    ]},
    { name: "Lipid Profile", department: "Biochemistry", price: 450, resultTemplate: [
      { parameterName: "Total Cholesterol", unit: "mg/dL", refRangeLow: 0, refRangeHigh: 200 },
      { parameterName: "HDL Cholesterol", unit: "mg/dL", refRangeLow: 40, refRangeHigh: 60 },
      { parameterName: "LDL Cholesterol", unit: "mg/dL", refRangeLow: 0, refRangeHigh: 100 },
      { parameterName: "Triglycerides", unit: "mg/dL", refRangeLow: 0, refRangeHigh: 150 },
    ]},
    { name: "Liver Function Test (LFT)", department: "Biochemistry", price: 500, resultTemplate: [
      { parameterName: "Total Bilirubin", unit: "mg/dL", refRangeLow: 0.1, refRangeHigh: 1.2 },
      { parameterName: "Direct Bilirubin", unit: "mg/dL", refRangeLow: 0, refRangeHigh: 0.3 },
      { parameterName: "SGOT (AST)", unit: "U/L", refRangeLow: 5, refRangeHigh: 40 },
      { parameterName: "SGPT (ALT)", unit: "U/L", refRangeLow: 7, refRangeHigh: 56 },
      { parameterName: "Alkaline Phosphatase", unit: "U/L", refRangeLow: 44, refRangeHigh: 147 },
      { parameterName: "Total Protein", unit: "g/dL", refRangeLow: 6.0, refRangeHigh: 8.3 },
      { parameterName: "Albumin", unit: "g/dL", refRangeLow: 3.5, refRangeHigh: 5.5 },
    ]},
    { name: "Kidney Function Test (KFT)", department: "Biochemistry", price: 500, resultTemplate: [
      { parameterName: "Blood Urea", unit: "mg/dL", refRangeLow: 7, refRangeHigh: 20 },
      { parameterName: "Serum Creatinine", unit: "mg/dL", refRangeLow: 0.7, refRangeHigh: 1.3 },
      { parameterName: "Uric Acid", unit: "mg/dL", refRangeLow: 3.5, refRangeHigh: 7.2 },
      { parameterName: "Sodium", unit: "mEq/L", refRangeLow: 136, refRangeHigh: 145 },
      { parameterName: "Potassium", unit: "mEq/L", refRangeLow: 3.5, refRangeHigh: 5.0 },
    ]},
    { name: "Thyroid Profile (T3, T4, TSH)", department: "Biochemistry", price: 600, resultTemplate: [
      { parameterName: "T3", unit: "ng/dL", refRangeLow: 80, refRangeHigh: 200 },
      { parameterName: "T4", unit: "mcg/dL", refRangeLow: 5.1, refRangeHigh: 14.1 },
      { parameterName: "TSH", unit: "mIU/L", refRangeLow: 0.4, refRangeHigh: 4.0 },
    ]},
    { name: "Urine Routine & Microscopy", department: "Pathology", price: 150, resultTemplate: [
      { parameterName: "Color", unit: "", refRangeLow: null, refRangeHigh: null },
      { parameterName: "pH", unit: "", refRangeLow: 4.5, refRangeHigh: 8.0 },
      { parameterName: "Specific Gravity", unit: "", refRangeLow: 1.005, refRangeHigh: 1.030 },
      { parameterName: "Protein", unit: "", refRangeLow: null, refRangeHigh: null },
      { parameterName: "Sugar", unit: "", refRangeLow: null, refRangeHigh: null },
      { parameterName: "Pus Cells", unit: "/HPF", refRangeLow: 0, refRangeHigh: 5 },
    ]},
    { name: "ESR", department: "Hematology", price: 100, resultTemplate: [
      { parameterName: "ESR", unit: "mm/hr", refRangeLow: 0, refRangeHigh: 20 },
    ]},
    { name: "Blood Group & Rh Type", department: "Hematology", price: 150, resultTemplate: [
      { parameterName: "Blood Group", unit: "", refRangeLow: null, refRangeHigh: null },
      { parameterName: "Rh Factor", unit: "", refRangeLow: null, refRangeHigh: null },
    ]},
    { name: "Serum Electrolytes", department: "Biochemistry", price: 350, resultTemplate: [
      { parameterName: "Sodium", unit: "mEq/L", refRangeLow: 136, refRangeHigh: 145 },
      { parameterName: "Potassium", unit: "mEq/L", refRangeLow: 3.5, refRangeHigh: 5.0 },
      { parameterName: "Chloride", unit: "mEq/L", refRangeLow: 98, refRangeHigh: 106 },
    ]},
    { name: "Widal Test", department: "Serology", price: 200, resultTemplate: [
      { parameterName: "S. Typhi O", unit: "", refRangeLow: null, refRangeHigh: null },
      { parameterName: "S. Typhi H", unit: "", refRangeLow: null, refRangeHigh: null },
    ]},
    { name: "Dengue NS1 Antigen", department: "Serology", price: 600, resultTemplate: [
      { parameterName: "NS1 Antigen", unit: "", refRangeLow: null, refRangeHigh: null },
    ]},
    { name: "Malaria Parasite (MP)", department: "Pathology", price: 100, resultTemplate: [
      { parameterName: "MP Smear", unit: "", refRangeLow: null, refRangeHigh: null },
    ]},
    { name: "Chest X-Ray", department: "Radiology", price: 400, resultTemplate: [
      { parameterName: "Findings", unit: "", refRangeLow: null, refRangeHigh: null },
      { parameterName: "Impression", unit: "", refRangeLow: null, refRangeHigh: null },
    ]},
    { name: "ECG", department: "Cardiology", price: 300, resultTemplate: [
      { parameterName: "Heart Rate", unit: "bpm", refRangeLow: 60, refRangeHigh: 100 },
      { parameterName: "Rhythm", unit: "", refRangeLow: null, refRangeHigh: null },
      { parameterName: "Impression", unit: "", refRangeLow: null, refRangeHigh: null },
    ]},
    { name: "Pregnancy Test (Urine)", department: "Biochemistry", price: 150, resultTemplate: [
      { parameterName: "Result", unit: "", refRangeLow: null, refRangeHigh: null },
    ]},
    { name: "Stool Routine", department: "Pathology", price: 100, resultTemplate: [
      { parameterName: "Color", unit: "", refRangeLow: null, refRangeHigh: null },
      { parameterName: "Consistency", unit: "", refRangeLow: null, refRangeHigh: null },
      { parameterName: "Ova/Cyst", unit: "", refRangeLow: null, refRangeHigh: null },
    ]},
    { name: "CRP (C-Reactive Protein)", department: "Biochemistry", price: 350, resultTemplate: [
      { parameterName: "CRP", unit: "mg/L", refRangeLow: 0, refRangeHigh: 10 },
    ]},
  ];

  for (const test of labTests) {
    const existing = await prisma.labTestCatalog.findFirst({ where: { name: test.name } });
    if (!existing) {
      await prisma.labTestCatalog.create({ data: test });
    }
  }
  console.log(`  Created ${labTests.length} lab tests in catalog`);

  console.log("\nSeed completed successfully!");
  console.log("\nDefault credentials (all users): password123");
  console.log("Users: admin, dr.sharma, dr.patel, dr.khan, nurse.mary, reception1, labtech1, pharma1, billing1");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
