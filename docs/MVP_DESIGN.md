# Hospital Management System — MVP Design Document

**Version:** 1.0
**Date:** 2026-02-07
**Scope:** Small-to-mid size hospital, 50–150 beds

---

## 1. MVP Goal & Success Criteria

### Goal

Deliver a web-based Hospital Management System that digitizes the five critical operational loops of a small-to-mid size hospital — patient registration, outpatient consultation, lab ordering, pharmacy dispensing, and billing — replacing paper registers and disconnected spreadsheets with a single source of truth. The MVP targets **zero lost patient records**, **sub-2-minute registration**, and **same-day billing accuracy**, enabling staff to operate without double-entry across departments.

### Success KPIs (measured 30 days post-launch)

| KPI | Target | How Measured |
|-----|--------|--------------|
| Average patient registration time | < 2 minutes | System timestamps (created_at delta) |
| Billing error rate | < 2% | Mismatch between services rendered vs. invoiced |
| Appointment no-show reduction | 20% reduction vs. paper baseline | Booked vs. checked-in ratio |
| Lab result turnaround visibility | 100% of results digitally available within 1 hr of entry | Result entry timestamp vs. availability |
| System uptime | >= 99.5% (during operating hours 7am–10pm) | Uptime monitoring |
| User adoption | >= 90% of staff actively using within 2 weeks | Daily active users / total staff |
| Paper dependency | Zero paper registers for covered workflows | Operational audit |

---

## 2. Personas & Top Needs

### 2.1 Receptionist
| # | Need | Pain Today |
|---|------|------------|
| 1 | Register a patient in under 2 minutes with minimal fields | Paper forms take 5–8 min, handwriting illegible |
| 2 | Book/reschedule appointments without conflicts | Manual diary causes double-bookings |
| 3 | Check patient visit history quickly when they return | Digging through paper files takes 10+ min |

### 2.2 Doctor
| # | Need | Pain Today |
|---|------|------------|
| 1 | See patient history, vitals, and past prescriptions at a glance | Paper charts are incomplete or missing |
| 2 | Order labs and write prescriptions digitally with minimal clicks | Handwritten orders get misread by pharmacy/lab |
| 3 | Record diagnosis and consultation notes structured enough for billing but fast enough for workflow | Doctors skip notes because paper is slow |

### 2.3 Nurse
| # | Need | Pain Today |
|---|------|------------|
| 1 | View assigned patients and pending tasks (vitals, meds) | Verbal handoffs cause missed tasks |
| 2 | Record vitals that auto-appear in doctor's view | Writes on paper, doctor never sees it |
| 3 | Get notified of new doctor orders for their patients | Relies on physical chart pickup |

### 2.4 Lab Technician
| # | Need | Pain Today |
|---|------|------------|
| 1 | Receive lab orders electronically with patient context | Handwritten slips with missing info |
| 2 | Enter results into a structured form | Results written on paper, lost in transit |
| 3 | Flag abnormal results for doctor attention | No mechanism to highlight critical values |

### 2.5 Pharmacist
| # | Need | Pain Today |
|---|------|------------|
| 1 | Receive prescriptions digitally, legibly | Handwriting causes dispensing errors |
| 2 | Mark medications as dispensed to close the loop | No confirmation that patient received meds |
| 3 | View basic drug-allergy alerts (future enhancement, but need structure) | Zero safety checks today |

### 2.6 Admin / Hospital Manager
| # | Need | Pain Today |
|---|------|------------|
| 1 | Daily revenue and patient volume dashboard | Manual tallying at end of day |
| 2 | Staff and department utilization overview | No visibility until month-end |
| 3 | Audit trail — who did what and when | Zero accountability trail |

### 2.7 Patient
| # | Need | Pain Today |
|---|------|------------|
| 1 | Quick registration without repeating info on return visits | Fills same form every visit |
| 2 | Clear billing with itemized invoice | Opaque charges, disputes common |
| 3 | Receive discharge summary and prescription as printed/digital document | Gets a handwritten slip or nothing |

---

## 3. MVP Modules — Scope Boundaries

### IN MVP (Must-Have)

| Module | What It Covers |
|--------|----------------|
| **Patient Registration** | Demographics, contact, emergency contact, unique MRN generation, search by name/phone/MRN |
| **Visit / Encounter Management** | Create OPD visit, link to patient, track visit status (waiting → in-consultation → completed → billed) |
| **Appointment Scheduling** | Book, reschedule, cancel appointments; doctor-wise daily slots; conflict detection |
| **Clinical Consultation** | Chief complaint, vitals entry, diagnosis (ICD-10 code selection from dropdown), clinical notes (free text), prescription writing |
| **Lab Orders & Results** | Doctor orders tests → Lab receives queue → Tech enters results → Doctor views results; abnormal flag |
| **Pharmacy / Prescription** | Doctor writes Rx → Pharmacist views queue → marks dispensed; basic drug catalog |
| **Billing & Invoicing** | Auto-pull billable items (consultation fee, labs, meds) → generate invoice → record payment (cash/card/UPI) → print receipt |
| **Discharge Summary** | Generate structured summary (diagnosis, treatment given, medications, follow-up) → print/PDF |
| **Admin Dashboard** | Today's patient count, revenue, department-wise stats, pending bills |
| **User & Role Management** | CRUD users, assign roles, role-based access control |
| **Audit Log** | Immutable log of create/update/delete operations with user ID, timestamp, entity |

### OUT OF MVP (Future Phases)

| Item | Why Deferred |
|------|--------------|
| Insurance claims & TPA integration | Requires payer-specific APIs, complex adjudication logic |
| HL7/FHIR interoperability | No integration target in MVP; hospital is standalone |
| PACS / radiology image management | Needs specialized storage and viewers (DICOM) |
| IoT device integration (monitors, pumps) | Hardware dependency, not software MVP |
| Inpatient bed management & ward transfers | Can use simple status fields in MVP; full bed board is Phase 2 |
| Advanced drug interaction checks | Needs drug database subscription |
| Patient portal / mobile app | Patients interact through front desk in MVP |
| Inventory & supply chain | Separate domain; pharmacist manages manually for now |
| Payroll / HR | Out of clinical scope |
| Multi-branch / multi-hospital | Single-site MVP |
| Advanced analytics & reporting | Basic dashboard covers MVP; BI tools are Phase 2 |
| SMS/email notifications to patients | Nice-to-have, not must-have |

---

## 4. Core Workflows

### 4.1 Patient Registration + Visit Creation

```
Step 1: Receptionist clicks "New Patient" (or searches existing patient by name/phone/MRN)
Step 2: If NEW → fills: full name, DOB, gender, phone, address, emergency contact name+phone
         System auto-generates MRN (e.g., MRN-2026-00001)
Step 3: If EXISTING → system loads patient record; receptionist verifies phone number
Step 4: Receptionist clicks "Create Visit"
         → Selects visit type: OPD | Emergency
         → Selects department + consulting doctor
         → System creates Visit record with status = "waiting"
Step 5: Patient receives printed token with: MRN, token number, doctor name, date
Step 6: Patient appears in Doctor's "Waiting Queue"
```

**Validations:**
- Phone number required (used as secondary lookup key)
- No duplicate MRN generation (DB sequence)
- Cannot create visit without selecting doctor

---

### 4.2 Appointment Scheduling

```
Step 1: Receptionist opens "Appointments" → selects date + doctor
Step 2: System shows doctor's slot grid (e.g., 9:00–9:15, 9:15–9:30...)
         → Available slots in green, booked in grey
Step 3: Receptionist selects slot → searches/selects patient
Step 4: System creates Appointment record (status = "scheduled")
Step 5: On appointment day, patient arrives → receptionist clicks "Check In"
         → System auto-creates Visit record (status = "waiting")
         → Appointment status → "checked_in"
Step 6: If patient doesn't show → receptionist marks "No Show" at end of day
```

**Rules:**
- One patient per slot per doctor (no double-booking)
- Slots configurable per doctor (duration, start/end time, break)
- Walk-ins bypass appointment → go directly to Visit Creation (4.1)

---

### 4.3 Doctor Consultation + Diagnosis + Prescription

```
Step 1: Doctor opens "My Queue" → sees list of waiting patients sorted by token/check-in time
Step 2: Doctor clicks patient → Visit status changes to "in_consultation"
Step 3: Nurse (or Doctor) enters vitals: BP, pulse, temp, weight, SpO2
Step 4: Doctor records:
         a. Chief complaint (free text, e.g., "fever x 3 days, cough")
         b. Clinical notes / examination findings (free text)
         c. Diagnosis — selects from ICD-10 dropdown (searchable, e.g., "J06.9 - Acute upper respiratory infection")
            → Can add multiple diagnoses
         d. Prescription:
            → Selects drug from catalog (name, strength)
            → Enters: dosage, frequency (OD/BD/TDS/QID), duration (days), route (oral/IV/IM), instructions
            → Can add multiple drugs
         e. Lab orders (if needed) — covered in Workflow 4.4
Step 5: Doctor clicks "Complete Consultation"
         → Visit status → "completed"
         → Prescription pushed to Pharmacy queue
         → Lab orders pushed to Lab queue
         → Billable items (consultation fee, procedures) auto-added to visit's bill
```

**Validations:**
- At least one diagnosis required to complete consultation
- Prescription drugs must come from drug catalog (no free-text drug names)
- Vitals are optional but prompted

---

### 4.4 Lab Order + Result Entry

```
Step 1: During consultation, Doctor clicks "Order Lab Test"
         → Searches from lab test catalog (e.g., CBC, LFT, Urine R/M)
         → Selects one or more tests → adds clinical indication
         → Lab order created (status = "ordered")
Step 2: Lab Technician opens "Lab Queue" → sees pending orders
         → Clicks order → sees patient info, test requested, clinical indication
Step 3: Lab Tech collects sample → marks order as "sample_collected"
Step 4: Lab Tech enters results:
         → Structured form per test (e.g., for CBC: Hb, WBC, Platelets, RBC with reference ranges)
         → System auto-flags values outside reference range as "abnormal" (highlighted in red)
Step 5: Lab Tech clicks "Submit Results" → order status → "completed"
Step 6: Doctor sees notification (badge on patient record): "Lab results available"
         → Opens results inline within patient's visit view
         → Abnormal values highlighted
```

**Rules:**
- Lab Tech cannot modify results after submission (must create amendment with reason)
- Each test has predefined result fields + reference ranges (seeded in catalog)
- Doctor can order additional tests after viewing results (creates new order)

---

### 4.5 Billing + Invoice + Payment

```
Step 1: When doctor completes consultation, system auto-generates draft bill:
         → Consultation fee (based on doctor's fee schedule)
         → Lab tests ordered (from lab catalog prices)
         → Medications dispensed (from pharmacy catalog prices)
         → Any procedures recorded
Step 2: Billing clerk opens "Billing Queue" → sees visits with status = "completed" and bill = "draft"
Step 3: Clerk reviews line items:
         → Can add/remove items (e.g., dressing, injection charge)
         → Can apply discount (with reason, requires admin role for >10%)
Step 4: Clerk clicks "Generate Invoice"
         → Invoice number auto-generated (INV-2026-00001)
         → Invoice status = "unpaid"
Step 5: Patient pays → Clerk records payment:
         → Payment method: cash | card | UPI | other
         → Amount received, change due
         → If partial payment: remaining balance tracked
Step 6: Invoice status → "paid" (or "partially_paid")
Step 7: System generates printable receipt (PDF) with:
         → Hospital header, patient name, MRN, visit date
         → Itemized charges, total, payment method, amount paid, balance
```

**Rules:**
- Discount > 10% requires admin approval (role check)
- Invoice is immutable after generation; corrections create credit note + new invoice
- All payments logged with timestamp and user

---

### 4.6 Discharge Summary (OPD context: end-of-visit summary)

```
Step 1: After consultation + billing complete, Doctor (or system) triggers "Generate Summary"
Step 2: System auto-populates template:
         → Patient demographics (name, age, gender, MRN)
         → Visit date
         → Chief complaint
         → Diagnosis (ICD-10 code + description)
         → Vitals recorded
         → Lab results (if any)
         → Treatment given / prescription
         → Follow-up instructions (doctor fills in)
         → Follow-up date (optional)
Step 3: Doctor reviews, edits free-text sections, clicks "Finalize"
Step 4: Summary status → "finalized" (immutable)
Step 5: Printed or saved as PDF → handed to patient
Step 6: Visit status → "discharged"
```

**Rules:**
- Summary cannot be edited after finalization (new addendum only)
- Summary auto-linked to visit record for future retrieval

---

## 5. Data Model

### 5.1 Core Entities, Key Fields & Relationships

```
┌─────────────┐       ┌─────────────────┐       ┌──────────────────┐
│   Patient    │1────*│      Visit       │1────*│   Consultation   │
│─────────────│       │─────────────────│       │──────────────────│
│ id (PK)      │       │ id (PK)          │       │ id (PK)           │
│ mrn (unique) │       │ patient_id (FK)  │       │ visit_id (FK)     │
│ first_name   │       │ doctor_id (FK)   │       │ chief_complaint   │
│ last_name    │       │ department_id(FK)│       │ clinical_notes    │
│ dob          │       │ visit_type       │       │ created_at        │
│ gender       │       │ token_number     │       │ updated_at        │
│ phone        │       │ status           │       └──────────────────┘
│ address      │       │ check_in_time    │              │1
│ emergency_   │       │ created_at       │              │
│  contact_name│       └─────────────────┘              │
│ emergency_   │              │1                         │
│  contact_phone│             │                          │
│ blood_group  │              │                     ┌────┴──────────┐
│ created_at   │              │                     │   Diagnosis    │
│ updated_at   │              │                     │───────────────│
└─────────────┘              │                     │ id (PK)        │
                              │                     │ consultation_id│
                              │                     │ icd_code       │
                              │                     │ description    │
                              │                     │ is_primary     │
                              │                     └───────────────┘
                              │
        ┌─────────────────────┼─────────────────────┐
        │                     │                     │
   ┌────┴──────────┐   ┌─────┴────────┐   ┌───────┴────────┐
   │  Prescription  │   │   Lab Order   │   │    Invoice     │
   │───────────────│   │──────────────│   │────────────────│
   │ id (PK)        │   │ id (PK)       │   │ id (PK)         │
   │ visit_id (FK)  │   │ visit_id (FK) │   │ visit_id (FK)   │
   │ created_by(FK) │   │ ordered_by(FK)│   │ invoice_number  │
   │ created_at     │   │ test_id (FK)  │   │ status          │
   └───────┬───────┘   │ status        │   │ subtotal        │
           │1           │ clinical_note │   │ discount_amount │
           │            │ created_at    │   │ discount_reason │
   ┌───────┴───────┐   └──────┬───────┘   │ total           │
   │ PrescriptionItem│         │1           │ created_by (FK) │
   │───────────────│   ┌──────┴───────┐   │ created_at      │
   │ id (PK)        │   │  Lab Result   │   └───────┬────────┘
   │ prescription_id│   │──────────────│           │1
   │ drug_id (FK)   │   │ id (PK)       │   ┌───────┴────────┐
   │ dosage         │   │ lab_order_id  │   │  InvoiceItem   │
   │ frequency      │   │ parameter_name│   │────────────────│
   │ duration_days  │   │ value         │   │ id (PK)         │
   │ route          │   │ unit          │   │ invoice_id (FK) │
   │ instructions   │   │ ref_range_low │   │ description     │
   │ dispensed      │   │ ref_range_high│   │ quantity        │
   │ dispensed_by   │   │ is_abnormal   │   │ unit_price      │
   │ dispensed_at   │   │ entered_by(FK)│   │ total_price     │
   └───────────────┘   │ entered_at    │   │ item_type       │
                        └──────────────┘   └────────────────┘

   ┌────────────────┐   ┌──────────────┐   ┌────────────────┐
   │    Payment     │   │  Appointment  │   │    Vitals      │
   │────────────────│   │──────────────│   │────────────────│
   │ id (PK)         │   │ id (PK)       │   │ id (PK)         │
   │ invoice_id (FK) │   │ patient_id(FK)│   │ visit_id (FK)   │
   │ amount          │   │ doctor_id(FK) │   │ bp_systolic     │
   │ method          │   │ slot_start    │   │ bp_diastolic    │
   │ reference_number│   │ slot_end      │   │ pulse           │
   │ received_by(FK) │   │ status        │   │ temperature     │
   │ created_at      │   │ visit_id (FK) │   │ weight          │
   └────────────────┘   │ created_at    │   │ spo2            │
                        └──────────────┘   │ recorded_by(FK) │
                                            │ recorded_at     │
                                            └────────────────┘

   ┌────────────────┐   ┌──────────────┐   ┌────────────────┐
   │      User      │   │  Department  │   │   Drug Catalog │
   │────────────────│   │──────────────│   │────────────────│
   │ id (PK)         │   │ id (PK)       │   │ id (PK)         │
   │ username        │   │ name         │   │ name            │
   │ password_hash   │   │ description  │   │ generic_name    │
   │ full_name       │   │ is_active    │   │ strength        │
   │ role            │   └──────────────┘   │ form            │
   │ department_id   │                       │ unit_price      │
   │ is_active       │   ┌──────────────┐   │ is_active       │
   │ created_at      │   │  Lab Test    │   └────────────────┘
   └────────────────┘   │   Catalog    │
                        │──────────────│   ┌────────────────┐
   ┌────────────────┐   │ id (PK)       │   │  Audit Log     │
   │   Doctor       │   │ name         │   │────────────────│
   │   Schedule     │   │ department   │   │ id (PK)         │
   │────────────────│   │ price        │   │ user_id (FK)    │
   │ id (PK)         │   │ result_      │   │ action          │
   │ doctor_id (FK)  │   │  template    │   │ entity_type     │
   │ day_of_week     │   │ is_active    │   │ entity_id       │
   │ start_time      │   └──────────────┘   │ old_values(JSON)│
   │ end_time        │                       │ new_values(JSON)│
   │ slot_duration   │   ┌──────────────┐   │ ip_address      │
   │ is_active       │   │  Discharge   │   │ created_at      │
   └────────────────┘   │  Summary     │   └────────────────┘
                        │──────────────│
                        │ id (PK)       │
                        │ visit_id (FK) │
                        │ content (JSON)│
                        │ status        │
                        │ created_by(FK)│
                        │ finalized_at  │
                        └──────────────┘
```

### 5.2 Key Relationships Summary

| Relationship | Type | Description |
|-------------|------|-------------|
| Patient → Visit | 1:N | A patient has many visits over time |
| Visit → Consultation | 1:1 | Each visit has one consultation record |
| Consultation → Diagnosis | 1:N | Multiple diagnoses per consultation |
| Visit → Prescription | 1:1 | One prescription per visit (with multiple items) |
| Prescription → PrescriptionItem | 1:N | Multiple drugs per prescription |
| Visit → LabOrder | 1:N | Multiple lab tests per visit |
| LabOrder → LabResult | 1:N | Multiple result parameters per order |
| Visit → Invoice | 1:1 | One invoice per visit |
| Invoice → InvoiceItem | 1:N | Multiple line items per invoice |
| Invoice → Payment | 1:N | Multiple payments (partial payments) |
| Visit → Vitals | 1:N | Multiple vitals readings per visit |
| Doctor → DoctorSchedule | 1:N | Schedule per day of week |
| Patient → Appointment | 1:N | Multiple appointments over time |
| Visit → DischargeSummary | 1:1 | One summary per visit |

### 5.3 Key Enums

```
visit_type:          OPD | EMERGENCY
visit_status:        waiting | in_consultation | completed | billed | discharged | cancelled
appointment_status:  scheduled | checked_in | completed | no_show | cancelled
lab_order_status:    ordered | sample_collected | processing | completed | cancelled
invoice_status:      draft | unpaid | partially_paid | paid | cancelled
payment_method:      cash | card | upi | other
user_role:           receptionist | doctor | nurse | lab_tech | pharmacist | billing_clerk | admin
discharge_status:    draft | finalized
prescription_item.dispensed: boolean
```

---

## 6. Roles & Permissions Matrix

**Legend:** C = Create, R = Read, V = Read (own/assigned only), U = Update, D = Delete (soft), X = No Access

| Resource | Receptionist | Doctor | Nurse | Lab Tech | Pharmacist | Billing Clerk | Admin |
|----------|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **Patient** | C R U | R | R | R | R | R | C R U D |
| **Visit** | C R U | R U (own) | R (assigned) | R (linked) | R (linked) | R | C R U D |
| **Appointment** | C R U D | R (own) | R | X | X | X | C R U D |
| **Consultation** | X | C R U (own) | R (assigned) | X | X | X | R |
| **Vitals** | X | R | C R U | X | X | X | R |
| **Diagnosis** | X | C R U (own) | R (assigned) | X | X | X | R |
| **Prescription** | X | C R U (own) | R (assigned) | R | R | R | R |
| **Prescription Item** | X | C R U (own) | R | X | R U (dispense) | R | R |
| **Lab Order** | X | C R | R | R U | X | R | R |
| **Lab Result** | X | R | R | C R U | X | R | R |
| **Invoice** | X | X | X | X | X | C R U | C R U D |
| **Payment** | X | X | X | X | X | C R | C R U D |
| **Discharge Summary** | R | C R U (own) | R | X | X | X | R |
| **Drug Catalog** | X | R | R | X | R | R | C R U D |
| **Lab Test Catalog** | X | R | X | R | X | R | C R U D |
| **User Management** | X | X | X | X | X | X | C R U D |
| **Audit Log** | X | X | X | X | X | X | R |
| **Dashboard** | X | V (own stats) | X | X | X | X | R (full) |
| **Doctor Schedule** | R | R U (own) | R | X | X | X | C R U D |

### Permission Rules

- **"Own" restriction:** Doctors can only edit consultations/prescriptions they created.
- **"Assigned" restriction:** Nurses see patients in their assigned department only.
- **"Linked" restriction:** Lab techs and pharmacists see only visits that have orders/prescriptions for them.
- **Soft delete only:** No hard deletes in MVP. All records are deactivated/cancelled, never removed.
- **Discount authority:** Billing clerk can apply discount <= 10%. Discount > 10% requires `admin` role.
- **Lab result immutability:** Lab tech can enter results once. Amendments require a new entry with reason (admin can trigger).

---

## 7. Non-Functional Requirements

### 7.1 Security

| Requirement | Implementation |
|-------------|----------------|
| Authentication | Session-based auth with bcrypt password hashing (min 12 rounds). JWT alternative acceptable. |
| Authorization | Role-based access control (RBAC) enforced at API middleware layer. Every endpoint checks role + ownership. |
| Password policy | Min 8 characters, must change on first login. Account locks after 5 failed attempts for 15 min. |
| Data in transit | HTTPS/TLS 1.2+ mandatory. No HTTP allowed. |
| Data at rest | Database on encrypted volume (AES-256). |
| Session management | Sessions expire after 30 min inactivity. Concurrent session limit: 1 per user. |
| Input validation | Server-side validation on all inputs. Parameterized queries (no raw SQL). XSS sanitization on text fields. |
| PHI handling | Patient data never logged in application logs. Audit log stores entity IDs, not PHI values. |

### 7.2 Audit Logging

| Aspect | Detail |
|--------|--------|
| What is logged | Every CUD (Create, Update, Delete) operation on clinical and financial entities |
| Fields captured | `user_id`, `action` (create/update/delete), `entity_type`, `entity_id`, `old_values`, `new_values`, `ip_address`, `timestamp` |
| Immutability | Audit log table is append-only. No UPDATE/DELETE permissions granted on this table, even to admin. |
| Retention | Minimum 3 years (configurable) |
| Access | Read-only access for admin role via dashboard |

### 7.3 Performance

| Metric | Target |
|--------|--------|
| Page load time | < 2 seconds on 10 Mbps connection |
| API response time (p95) | < 500ms for single-entity operations |
| Search response (patient lookup) | < 1 second for 100K patient records |
| Concurrent users | Support 50 simultaneous users without degradation |
| Database query optimization | Indexes on: `patient.mrn`, `patient.phone`, `visit.patient_id`, `visit.status`, `appointment.doctor_id + slot_start`, `invoice.status` |

### 7.4 Backup & Recovery

| Aspect | Policy |
|--------|--------|
| Database backup | Automated daily full backup + hourly WAL archiving (PostgreSQL) |
| Backup storage | Off-site / separate volume; encrypted |
| Recovery Point Objective (RPO) | < 1 hour (max data loss) |
| Recovery Time Objective (RTO) | < 4 hours (max downtime for recovery) |
| Backup testing | Monthly restore drill |

### 7.5 Uptime & Availability

| Aspect | Target |
|--------|--------|
| Operating hours SLA | 99.5% uptime during 7am–10pm local time |
| Planned maintenance window | Saturdays 11pm–2am (announced 48 hrs prior) |
| Monitoring | Health check endpoint (`/api/health`) polled every 60 seconds |
| Alerting | Email/SMS alert to IT admin if downtime > 5 minutes |

---

## 8. MVP Delivery Plan — 6-Week Roadmap

### Pre-requisites (before Week 1)
- Dev environment provisioned (local + staging server)
- PostgreSQL instance running
- UI framework scaffolded (Next.js project initialized)
- Git repo, CI pipeline (lint + test on push), staging deploy pipeline

### Week 1: Foundation + Patient Registration

| Day | Deliverable |
|-----|-------------|
| 1–2 | Database schema: `users`, `patients`, `departments`, `audit_log`. Seed data (departments, admin user). |
| 3 | Auth module: login, logout, session management, RBAC middleware. |
| 4 | Patient CRUD API + search (by MRN, name, phone). |
| 5 | Patient registration UI (form + search + list view). |

**Milestone:** Staff can log in, register patients, and search patient records.

### Week 2: Visits + Appointments + Doctor Queue

| Day | Deliverable |
|-----|-------------|
| 1 | Visit creation API + status machine. Token number generation (daily sequence). |
| 2 | Visit creation UI (receptionist flow). |
| 3 | Doctor schedule entity + appointment slot generation logic. |
| 4 | Appointment booking API + conflict detection + UI. |
| 5 | Doctor's waiting queue UI (list of today's patients with status). |

**Milestone:** End-to-end flow from patient registration → visit creation → appears in doctor queue. Appointment booking works with slot grid.

### Week 3: Clinical Consultation + Vitals + Prescription

| Day | Deliverable |
|-----|-------------|
| 1 | Vitals entry API + UI (nurse view). |
| 2 | Consultation API: chief complaint, clinical notes, diagnosis (ICD-10 seed data — top 200 codes). |
| 3 | Prescription API: drug catalog seeding, prescription item CRUD. |
| 4 | Consultation UI: combined view for doctor (vitals, complaint, notes, diagnosis picker, Rx builder). |
| 5 | "Complete consultation" flow: status transitions, push to pharmacy queue. |

**Milestone:** Doctor can conduct full digital consultation: record vitals, diagnosis, write prescription. Prescription appears in pharmacy queue.

### Week 4: Lab + Pharmacy + Discharge Summary

| Day | Deliverable |
|-----|-------------|
| 1 | Lab test catalog seeding. Lab order API (create, status transitions). |
| 2 | Lab queue UI for technician. Result entry API (structured form per test template). |
| 3 | Lab result display in doctor's consultation view. Abnormal value flagging. |
| 4 | Pharmacy queue UI: view prescriptions, mark items as dispensed. |
| 5 | Discharge summary API + template auto-population + PDF generation. |

**Milestone:** Lab and pharmacy workflows complete. Doctor can order labs, tech enters results, doctor sees results. Pharmacist dispenses. Discharge summary generates as PDF.

### Week 5: Billing + Dashboard + Integration Testing

| Day | Deliverable |
|-----|-------------|
| 1 | Invoice auto-generation from visit (pull consultation fee, lab prices, drug prices). Invoice API. |
| 2 | Billing UI: review items, apply discount, generate invoice. |
| 3 | Payment recording API + UI. Receipt PDF generation. |
| 4 | Admin dashboard: today's stats (patients, revenue, pending bills). Basic charts. |
| 5 | Integration testing: full workflow end-to-end (registration → consultation → lab → pharmacy → billing → discharge). |

**Milestone:** Complete billing cycle works. Admin can see daily dashboard. All workflows tested end-to-end.

### Week 6: Hardening + UAT + Go-Live

| Day | Deliverable |
|-----|-------------|
| 1 | Audit log review. Permission matrix enforcement testing (every role tested). |
| 2 | Performance testing (50 concurrent users). Fix bottlenecks. |
| 3 | UAT with actual hospital staff (receptionist, doctor, nurse, lab tech). Bug fixes. |
| 4 | UAT bug fixes. Staff training session (2 hours). User documentation (cheat sheets per role). |
| 5 | Production deployment. Smoke test. Go-live with parallel run (paper + digital for 1 week). |

**Milestone:** System live in production. Staff trained. Parallel run begins.

---

## 9. Risks, Assumptions & Mitigations

### Assumptions

| # | Assumption | Impact if Wrong |
|---|-----------|-----------------|
| A1 | Hospital has stable internet and LAN infrastructure | System unusable without network → need offline fallback (out of MVP) |
| A2 | Staff have basic computer literacy (can use web browser) | Training time increases significantly |
| A3 | Hospital will assign 1 IT champion to coordinate UAT and resolve access issues | Without this, deployment stalls |
| A4 | Top 200 ICD-10 codes and ~500 drug catalog entries cover 90% of use cases | Doctors encounter missing codes → need rapid catalog update process |
| A5 | Single-site deployment (one hospital location) | Multi-site needs data partitioning, different auth, VPN |
| A6 | Operating hours are 7am–10pm; no critical overnight operations depend on this system | Overnight emergencies fall back to paper |
| A7 | A team of 2–3 full-stack developers + 1 QA is available full-time for 6 weeks | Timeline slips with fewer resources |

### Risks & Mitigations

| # | Risk | Likelihood | Impact | Mitigation |
|---|------|:---:|:---:|------------|
| R1 | Doctor resistance to digital workflow (prefer paper) | High | High | Involve 1 doctor as champion from Week 1. Design consultation UI for speed (minimal clicks). Allow free-text where structured isn't critical. |
| R2 | Scope creep — stakeholders request insurance, inventory, etc. during MVP | High | Medium | Written scope document signed by hospital admin. All additions go to "Phase 2" backlog. Weekly scope check. |
| R3 | ICD-10 / drug catalog incomplete for hospital's case mix | Medium | Medium | Provide admin UI to add catalog entries on the fly. Seed with hospital's top diagnoses (get list during Week 0). |
| R4 | Data migration from existing paper/Excel records | Medium | Medium | MVP starts with clean database. Historical patient demographics can be bulk-imported via CSV tool (Week 6). No historical visit migration. |
| R5 | Network/infrastructure failures | Medium | High | Application works on local network (LAN-deployed option). Daily DB backups with tested restore procedure. |
| R6 | Security breach / unauthorized access to patient data | Low | Critical | RBAC enforced at API layer. All actions audited. Passwords hashed. HTTPS enforced. Penetration test before go-live. |
| R7 | Performance degrades as patient database grows | Low | Medium | Proper indexing from Day 1. Pagination on all list views. Query optimization during Week 5 performance testing. |
| R8 | Staff enters incorrect data during parallel run period | Medium | Low | Parallel run acts as safety net. Validation rules catch obvious errors. Admin can correct data during parallel period. |

---

## 10. Recommended Tech Stack

| Layer | Choice | Justification |
|-------|--------|---------------|
| **Frontend** | **Next.js 14+ (React)** with TypeScript | Server-side rendering for fast initial load. React ecosystem has mature UI component libraries. TypeScript catches bugs at compile time. |
| **UI Components** | **shadcn/ui** + Tailwind CSS | Pre-built, accessible components (tables, forms, modals, dropdowns) that are copy-paste customizable. No vendor lock-in. Tailwind keeps CSS maintainable. |
| **Backend / API** | **Next.js API Routes** (or standalone Node/Express if team prefers separation) | Keeps frontend + backend in one codebase for MVP speed. API routes handle REST endpoints. Can extract to separate service later. |
| **ORM** | **Prisma** | Type-safe database access. Auto-generated TypeScript types from schema. Easy migrations. |
| **Database** | **PostgreSQL 15+** | Battle-tested relational DB. JSONB for flexible fields (lab result templates, discharge summary content). Full-text search for patient lookup. ACID compliance critical for financial/clinical data. |
| **Authentication** | **NextAuth.js** (credentials provider) | Simple session-based auth. Supports role claims. No external auth dependency for MVP. |
| **PDF Generation** | **@react-pdf/renderer** or **Puppeteer** | Generate invoices, receipts, and discharge summaries as downloadable/printable PDFs. |
| **Deployment** | **Docker** on a local server or single VPS (e.g., DigitalOcean, Hetzner) | Hospital data stays on-premises or on a controlled server. Docker simplifies deployment and reproduction. |
| **CI/CD** | **GitHub Actions** | Lint, test, build on every push. Deploy to staging automatically. Production deploy is manual trigger. |
| **Monitoring** | **UptimeRobot** (free tier) + **PM2** process manager | Health check polling. PM2 handles process restarts and basic resource monitoring. |
| **Backup** | **pg_dump** cron + **rclone** to off-site storage | Automated daily backups, encrypted, stored off-site. Tested monthly. |

### Why This Stack

- **Monorepo simplicity:** Single Next.js project contains frontend, API, and database schema. One deploy artifact. One repo. Reduces coordination overhead for a small team.
- **Type safety end-to-end:** TypeScript + Prisma gives compile-time guarantees from database to UI. Critical for a medical system where data integrity matters.
- **Low operational overhead:** No microservices, no message queues, no Redis needed at MVP scale (50 concurrent users). PostgreSQL handles everything.
- **Exit path:** If the hospital grows, the Next.js API routes can be extracted into standalone services. PostgreSQL scales vertically to millions of records. Prisma supports migration to other ORMs if needed.

---

## Appendix A: Glossary

| Term | Definition |
|------|-----------|
| MRN | Medical Record Number — unique patient identifier |
| OPD | Outpatient Department |
| ICD-10 | International Classification of Diseases, 10th revision |
| Visit | A single patient encounter (OPD consultation or emergency) |
| Encounter | Synonym for Visit in clinical terminology |
| PHI | Protected Health Information |
| UAT | User Acceptance Testing |
| WAL | Write-Ahead Log (PostgreSQL backup mechanism) |
| RBAC | Role-Based Access Control |

---

## Appendix B: Out-of-MVP Feature Backlog (Prioritized)

| Priority | Feature | Estimated Phase |
|----------|---------|-----------------|
| P1 | Inpatient admission, bed management, ward transfers | Phase 2 |
| P1 | SMS/WhatsApp appointment reminders | Phase 2 |
| P2 | Patient portal (view reports, book appointments) | Phase 2 |
| P2 | Drug interaction and allergy alerts | Phase 2 |
| P2 | Advanced reporting and analytics (BI dashboard) | Phase 2 |
| P3 | Insurance/TPA claims processing | Phase 3 |
| P3 | Inventory & supply chain management | Phase 3 |
| P3 | HL7/FHIR integration for lab equipment | Phase 3 |
| P4 | PACS/radiology image management | Phase 4 |
| P4 | IoT device integration | Phase 4 |
| P4 | Multi-branch support | Phase 4 |
