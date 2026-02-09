The HMS is live at http://localhost:3001

  Database: PostgreSQL on port 5433 (seeded with 11 departments, 9 users, 60 ICD-10 codes, 40 drugs, 20 lab tests)

  Login credentials (all share password password123):
  ┌────────────┬───────────────────────────┐
  │  Username  │           Role            │
  ├────────────┼───────────────────────────┤
  │ admin      │ Admin (full access)       │
  ├────────────┼───────────────────────────┤
  │ reception1 │ Receptionist              │
  ├────────────┼───────────────────────────┤
  │ dr.sharma  │ Doctor (General Medicine) │
  ├────────────┼───────────────────────────┤
  │ dr.patel   │ Doctor (Pediatrics)       │
  ├────────────┼───────────────────────────┤
  │ dr.khan    │ Doctor (Orthopedics)      │
  ├────────────┼───────────────────────────┤
  │ nurse.mary │ Nurse                     │
  ├────────────┼───────────────────────────┤
  │ labtech1   │ Lab Technician            │
  ├────────────┼───────────────────────────┤
  │ pharma1    │ Pharmacist                │
  ├────────────┼───────────────────────────┤
  │ billing1   │ Billing Clerk             │
  └────────────┴───────────────────────────┘
  Workflow to test end-to-end:
  1. Login as reception1 → Register a patient → Create a visit
  2. Login as dr.sharma → Open visit from Visits page → Start Consultation → Record vitals, notes, diagnosis, prescription, lab orders →
   Complete
  3. Login as labtech1 → Lab Queue → Collect sample → Enter results
  4. Login as pharma1 → Pharmacy → Dispense medications
  5. Login as billing1 → Billing → Generate invoice → Record payment
  6. Login as admin → Dashboard to see stats
