# HMS - Architecture & Design Document

## Table of Contents

1. [System Overview](#1-system-overview)
2. [Architecture Diagram](#2-architecture-diagram)
3. [Technology Stack](#3-technology-stack)
4. [Project Structure](#4-project-structure)
5. [Data Model (ERD)](#5-data-model-erd)
6. [Module Architecture](#6-module-architecture)
7. [Request Lifecycle](#7-request-lifecycle)
8. [Authentication & Authorization](#8-authentication--authorization)
9. [Core Workflows](#9-core-workflows)
10. [API Design](#10-api-design)
11. [Frontend Architecture](#11-frontend-architecture)
12. [Deployment Architecture](#12-deployment-architecture)

---

## 1. System Overview

HMS (Hospital Management System) is a web-based application designed for small-to-mid-size hospitals (50-150 beds). It covers 11 functional modules spanning the full patient journey from registration through discharge.

**Key metrics:** 81 source files, ~9000 lines of code, 18+ database entities, 7 user roles, 26 API routes, 17 pages.

---

## 2. Architecture Diagram

### 2.1 High-Level System Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                           CLIENT LAYER                              │
│                                                                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐              │
│  │   Browser     │  │   Browser    │  │   Browser    │   ...        │
│  │  (React 18)   │  │  (React 18)  │  │  (React 18)  │              │
│  │  Tailwind CSS │  │  Tailwind CSS│  │  Tailwind CSS│              │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘              │
│         │                  │                  │                      │
└─────────┼──────────────────┼──────────────────┼─────────────────────┘
          │  HTTP/HTTPS      │                  │
          ▼                  ▼                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│                        APPLICATION LAYER                            │
│                      (Next.js 14 - App Router)                      │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │                    SERVER COMPONENTS                         │    │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │    │
│  │  │ Layouts  │  │  Pages   │  │  Client  │  │ Providers│   │    │
│  │  │(sidebar, │  │(dashboard│  │Components│  │(session, │   │    │
│  │  │ topbar)  │  │ patients │  │(forms,   │  │ toast)   │   │    │
│  │  │          │  │ visits…) │  │ tables)  │  │          │   │    │
│  │  └──────────┘  └──────────┘  └──────────┘  └──────────┘   │    │
│  └─────────────────────────────────────────────────────────────┘    │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │                      API ROUTES                             │    │
│  │  /api/auth/*    /api/patients/*    /api/visits/*            │    │
│  │  /api/appointments/*  /api/consultations/*                  │    │
│  │  /api/prescriptions/* /api/lab-orders/*                     │    │
│  │  /api/pharmacy/*      /api/invoices/*                       │    │
│  │  /api/users/*         /api/dashboard/*                      │    │
│  │  /api/catalogs/*      /api/discharge-summary/*              │    │
│  │  /api/diagnoses/*                                           │    │
│  └──────────────────────────┬──────────────────────────────────┘    │
│                              │                                      │
│  ┌───────────────────────────┼─────────────────────────────────┐    │
│  │                     CORE LIBRARIES                          │    │
│  │  ┌──────┐ ┌──────┐ ┌──────┐ ┌───────┐ ┌───────┐ ┌──────┐ │    │
│  │  │auth.ts│ │rbac.ts│ │audit │ │valid. │ │prisma │ │utils │ │    │
│  │  │      │ │      │ │.ts   │ │.ts    │ │.ts    │ │.ts   │ │    │
│  │  │NextAu│ │Permis│ │Audit │ │Zod    │ │Client │ │Date  │ │    │
│  │  │th cfg│ │matrix│ │Logger│ │Schema │ │Single │ │Format│ │    │
│  │  └──────┘ └──────┘ └──────┘ └───────┘ └───┬───┘ └──────┘ │    │
│  └────────────────────────────────────────────┼────────────────┘    │
│                                                │                    │
└────────────────────────────────────────────────┼────────────────────┘
                                                 │  Prisma Client
                                                 ▼
┌─────────────────────────────────────────────────────────────────────┐
│                         DATA LAYER                                  │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐    │
│  │              PostgreSQL 15 (Docker Container)               │    │
│  │                                                             │    │
│  │  ┌────────┐ ┌────────┐ ┌────────┐ ┌──────────┐            │    │
│  │  │ users  │ │patients│ │ visits │ │ consult- │            │    │
│  │  │        │ │        │ │        │ │ ations   │            │    │
│  │  └────────┘ └────────┘ └────────┘ └──────────┘            │    │
│  │  ┌────────┐ ┌────────┐ ┌────────┐ ┌──────────┐            │    │
│  │  │prescri-│ │lab_    │ │invoices│ │ appoint- │            │    │
│  │  │ptions  │ │orders  │ │        │ │ ments    │            │    │
│  │  └────────┘ └────────┘ └────────┘ └──────────┘            │    │
│  │  ┌────────┐ ┌────────┐ ┌────────┐ ┌──────────┐            │    │
│  │  │drug_   │ │lab_test│ │icd10_  │ │ audit_   │            │    │
│  │  │catalog │ │_catalog│ │codes   │ │ logs     │            │    │
│  │  └────────┘ └────────┘ └────────┘ └──────────┘            │    │
│  └─────────────────────────────────────────────────────────────┘    │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

### 2.2 Request Flow Diagram

```
                    ┌──────────┐
                    │  Browser │
                    └────┬─────┘
                         │
                    HTTP Request
                         │
                         ▼
              ┌──────────────────┐
              │  Next.js Router  │
              │  (App Router)    │
              └────────┬─────────┘
                       │
           ┌───────────┼───────────┐
           │                       │
           ▼                       ▼
   ┌───────────────┐      ┌───────────────┐
   │  Page Route   │      │  API Route    │
   │  (SSR/CSR)    │      │  (/api/*)     │
   └───────────────┘      └───────┬───────┘
                                  │
                          ┌───────┼───────┐
                          │       │       │
                          ▼       ▼       ▼
                   ┌──────┐ ┌──────┐ ┌──────┐
                   │ Auth │ │ RBAC │ │ Zod  │
                   │Check │ │Check │ │Valid.│
                   └──┬───┘ └──┬───┘ └──┬───┘
                      │        │        │
                      └────────┼────────┘
                               │
                               ▼
                      ┌────────────────┐
                      │ Business Logic │
                      │ (Prisma Query) │
                      └───────┬────────┘
                              │
                    ┌─────────┼─────────┐
                    │                   │
                    ▼                   ▼
             ┌────────────┐    ┌────────────┐
             │ PostgreSQL │    │ Audit Log  │
             │  (Data)    │    │ (Tracking) │
             └────────────┘    └────────────┘
                    │
                    ▼
             ┌────────────┐
             │  JSON      │
             │  Response  │
             └────────────┘
```

---

## 3. Technology Stack

| Layer        | Technology              | Version | Purpose                              |
|-------------|-------------------------|---------|--------------------------------------|
| Runtime     | Node.js                 | 18+     | Server runtime                       |
| Framework   | Next.js                 | 14.x    | Full-stack React framework (App Router) |
| Language    | TypeScript              | 5.x     | Type safety                          |
| UI Library  | React                   | 18.x    | Component rendering                  |
| Styling     | Tailwind CSS            | 4.x     | Utility-first CSS                    |
| Components  | shadcn/ui (custom)      | --      | Pre-built UI primitives              |
| ORM         | Prisma                  | 6.x     | Database access & schema management  |
| Database    | PostgreSQL              | 15      | Primary data store                   |
| Auth        | NextAuth.js             | 4.x     | Authentication (Credentials provider)|
| Validation  | Zod                     | 3.x     | Runtime schema validation            |
| Icons       | Lucide React            | --      | Icon library                         |
| Container   | Docker Compose          | 3.8     | PostgreSQL containerization          |

---

## 4. Project Structure

```
HMS/
├── docs/
│   ├── MVP_DESIGN.md              # Product requirements & specifications
│   └── design.md                  # This file - architecture documentation
│
├── prisma/
│   ├── schema.prisma              # Database schema (18+ entities, 10 enums)
│   └── seed.ts                    # Seed data (departments, users, catalogs)
│
├── src/
│   ├── app/
│   │   ├── globals.css            # Global styles & Tailwind directives
│   │   ├── layout.tsx             # Root HTML layout
│   │   ├── page.tsx               # Root redirect (→ /login or /dashboard)
│   │   ├── providers.tsx          # SessionProvider + ToastProvider
│   │   │
│   │   ├── login/
│   │   │   └── page.tsx           # Login form
│   │   │
│   │   ├── (dashboard)/           # Route group (shared layout)
│   │   │   ├── layout.tsx         # Auth-guarded dashboard layout
│   │   │   ├── dashboard-shell.tsx # Sidebar + topbar shell
│   │   │   ├── dashboard/         # Admin dashboard (stats)
│   │   │   ├── patients/          # Patient CRUD (list, new, [id])
│   │   │   ├── visits/            # Visit management (list, [id])
│   │   │   ├── appointments/      # Appointment scheduling
│   │   │   ├── consultation/      # Clinical consultation ([visitId])
│   │   │   ├── lab/               # Lab queue & result entry
│   │   │   ├── pharmacy/          # Pharmacy dispensing queue
│   │   │   ├── billing/           # Invoice & payment
│   │   │   ├── users/             # User management (admin)
│   │   │   └── settings/          # Doctor schedules
│   │   │
│   │   └── api/                   # 26 API route handlers
│   │       ├── auth/              # NextAuth endpoints
│   │       ├── patients/          # Patient CRUD
│   │       ├── visits/            # Visit CRUD + vitals
│   │       ├── appointments/      # Booking + slots
│   │       ├── consultations/     # Clinical notes
│   │       ├── diagnoses/         # ICD-10 diagnoses
│   │       ├── prescriptions/     # Drug prescriptions
│   │       ├── lab-orders/        # Lab orders + results
│   │       ├── pharmacy/          # Dispensing
│   │       ├── invoices/          # Billing + payments
│   │       ├── discharge-summary/ # Discharge documents
│   │       ├── users/             # User CRUD
│   │       ├── dashboard/         # Stats aggregation
│   │       └── catalogs/          # ICD-10, drugs, lab tests
│   │
│   ├── components/
│   │   ├── ui/                    # 11 primitive UI components
│   │   │   ├── button.tsx         #   CVA-based variants
│   │   │   ├── input.tsx          #   Form input
│   │   │   ├── label.tsx          #   Form label
│   │   │   ├── card.tsx           #   Card container
│   │   │   ├── badge.tsx          #   Status badges
│   │   │   ├── select.tsx         #   Native select wrapper
│   │   │   ├── table.tsx          #   Data table primitives
│   │   │   ├── dialog.tsx         #   Modal dialog
│   │   │   ├── textarea.tsx       #   Multi-line input
│   │   │   ├── tabs.tsx           #   Tab navigation
│   │   │   └── toast.tsx          #   Notification toasts
│   │   │
│   │   └── layout/                # Shell components
│   │       ├── sidebar.tsx        #   Role-filtered navigation
│   │       ├── topbar.tsx         #   User info + logout
│   │       └── nav-items.ts       #   Navigation configuration
│   │
│   ├── lib/                       # Core libraries
│   │   ├── prisma.ts              # Singleton Prisma client
│   │   ├── auth.ts                # NextAuth configuration
│   │   ├── auth-utils.ts          # Auth helpers (requireAuth, requireRole)
│   │   ├── rbac.ts                # Permission matrix (7 roles x 19 resources)
│   │   ├── audit.ts               # Audit trail logging
│   │   ├── validations.ts         # Zod schemas for all entities
│   │   └── utils.ts               # Utility functions (cn, formatDate)
│   │
│   └── types/
│       └── next-auth.d.ts         # NextAuth session type augmentation
│
├── docker-compose.yml             # PostgreSQL container
├── next.config.mjs                # Next.js configuration
├── tailwind.config.ts             # Tailwind theme
├── tsconfig.json                  # TypeScript configuration
├── package.json                   # Dependencies & scripts
└── .env                           # Environment variables
```

---

## 5. Data Model (ERD)

### 5.1 Entity Relationship Diagram

```
                          ┌──────────────┐
                          │  Department  │
                          │──────────────│
                          │ id           │
                          │ name         │
                          │ description  │
                          │ isActive     │
                          └──────┬───────┘
                                 │ 1
                                 │
                    ┌────────────┼─────────────┐
                    │ *          │ *            │
              ┌─────┴──────┐    │        ┌─────┴──────┐
              │    User    │    │        │   Visit    │
              │────────────│    │        │────────────│
              │ id         │    │        │ id         │
              │ username   │    │        │ patientId ─┼──────────┐
              │ passwordHash│   │        │ doctorId ──┼───┐      │
              │ fullName   │    │        │ departmentId   │      │
              │ role       │    │        │ visitType  │   │      │
              │ departmentId│   │        │ tokenNumber│   │      │
              │ isActive   │    │        │ status     │   │      │
              │ consultFee │    │        │ checkInTime│   │      │
              └─┬──┬──┬────┘    │        └─┬──┬──┬──┬┘   │      │
                │  │  │         │          │  │  │  │     │      │
                │  │  │         │          │  │  │  │     │      │
                │  │  │    ┌────┘          │  │  │  │     │      │
                │  │  │    │              │  │  │  │     │      │
                │  │  │    │     ┌────────┘  │  │  │     │      │
                │  │  │    │     │           │  │  │     │      │
┌───────────────┘  │  │    │     │           │  │  │     │  ┌───┴─────────┐
│ *                │  │    │     │ 1         │  │  │     │  │   Patient   │
│ ┌────────────────┘  │    │  ┌──┴────────┐  │  │  │     │  │─────────────│
│ │ *                 │    │  │Consultation│  │  │  │     │  │ id          │
│ │ ┌─────────────────┘    │  │───────────│  │  │  │     │  │ mrn         │
│ │ │ *                    │  │ id        │  │  │  │     │  │ firstName   │
│ │ │                      │  │ visitId   │  │  │  │     │  │ lastName    │
│ │ │  ┌────────────────┐  │  │ complaint │  │  │  │     │  │ dateOfBirth │
│ │ │  │DoctorSchedule  │  │  │ notes     │  │  │  │     │  │ gender      │
│ │ │  │────────────────│  │  └──┬────────┘  │  │  │     │  │ phone       │
│ │ │  │ id             │  │     │ 1         │  │  │     │  │ bloodGroup  │
│ │ │  │ doctorId       │  │     │           │  │  │     │  └──────┬──────┘
│ │ │  │ dayOfWeek      │  │     ▼ *         │  │  │     │         │ 1
│ │ │  │ startTime      │  │  ┌──────────┐   │  │  │     │         │
│ │ │  │ endTime        │  │  │ Diagnosis│   │  │  │     │         │
│ │ │  │ slotDuration   │  │  │──────────│   │  │  │     │    ┌────┴──────┐
│ │ │  └────────────────┘  │  │ icdCode  │   │  │  │     │    │           │
│ │ │                      │  │ descript.│   │  │  │     │    │ *         │ *
│ │ │                      │  │ isPrimary│   │  │  │     │  ┌─┴───────┐  │
│ │ │                      │  └──────────┘   │  │  │     │  │Appointm.│  │
│ │ │                      │                 │  │  │     │  │─────────│  │
│ │ │  ┌───────────────────┼─────────────────┘  │  │     │  │ id      │  │
│ │ │  │ 1                 │                    │  │     │  │patientId│  │
│ │ │  │                   │                    │  │     │  │doctorId │  │
│ │ │  ▼                   │                    │  │     │  │slotStart│  │
│ │ │ ┌──────────────┐     │                    │  │     │  │slotEnd  │  │
│ │ │ │ Prescription │     │                    │  │     │  │ status  │  │
│ │ │ │──────────────│     │                    │  │     │  │ visitId │  │
│ │ │ │ id           │     │                    │  │     │  └─────────┘  │
│ │ │ │ visitId      │     │                    │  │     │               │
│ │ │ │ createdById  │     │                    │  │     │               │
│ │ │ └──┬───────────┘     │                    │  │     │               │
│ │ │    │ 1               │                    │  │     │               │
│ │ │    │                 │                    │  │     │               │
│ │ │    ▼ *               │                    │  │     │               │
│ │ │ ┌──────────────────┐ │                    │  │     │               │
│ │ │ │PrescriptionItem  │ │                    │  │     │               │
│ │ │ │──────────────────│ │                    │  │     │               │
│ │ │ │ drugId ──────────┼─┼───────────┐        │  │     │               │
│ │ │ │ dosage           │ │           │        │  │     │               │
│ │ │ │ frequency        │ │     ┌─────┴──────┐ │  │     │               │
│ │ │ │ durationDays     │ │     │DrugCatalog │ │  │     │               │
│ │ │ │ dispensed        │ │     │────────────│ │  │     │               │
│ │ │ │ dispensedById    │ │     │ name       │ │  │     │               │
│ │ │ └──────────────────┘ │     │ genericName│ │  │     │               │
│ │ │                      │     │ unitPrice  │ │  │     │               │
│ │ │                      │     └────────────┘ │  │     │               │
│ │ │                      │                    │  │     │               │
│ │ │  ┌───────────────────┼────────────────────┘  │     │               │
│ │ │  │ *                 │                       │     │               │
│ │ │  ▼                   │                       │     │               │
│ │ │ ┌──────────────┐     │                       │     │               │
│ │ │ │  LabOrder    │     │                       │     │               │
│ │ │ │──────────────│     │                       │     │               │
│ │ │ │ visitId      │     │                       │     │               │
│ │ │ │ testId ──────┼─────┼──────────┐            │     │               │
│ │ │ │ orderedById  │     │    ┌─────┴────────┐   │     │               │
│ │ │ │ status       │     │    │LabTestCatalog│   │     │               │
│ │ │ └──┬───────────┘     │    │──────────────│   │     │               │
│ │ │    │ 1               │    │ name         │   │     │               │
│ │ │    ▼ *               │    │ price        │   │     │               │
│ │ │ ┌──────────────┐     │    │ resultTempl. │   │     │               │
│ │ │ │  LabResult   │     │    └──────────────┘   │     │               │
│ │ │ │──────────────│     │                       │     │               │
│ │ │ │ paramName    │     │                       │     │               │
│ │ │ │ value        │     │                       │     │               │
│ │ │ │ unit         │     │                       │     │               │
│ │ │ │ isAbnormal   │     │                       │     │               │
│ │ │ │ enteredById  │     │                       │     │               │
│ │ │ └──────────────┘     │                       │     │               │
│ │ │                      │                       │     │               │
│ │ │  ┌───────────────────┼───────────────────────┘     │               │
│ │ │  │ 1                 │                             │               │
│ │ │  ▼                   │                             │               │
│ │ │ ┌───────────────┐    │    ┌─────────────────┐      │               │
│ │ │ │   Invoice     │    │    │  DischargeSumm. │      │               │
│ │ │ │───────────────│    │    │─────────────────│      │               │
│ │ │ │ visitId       │    │    │ visitId         │      │               │
│ │ │ │ invoiceNumber │    │    │ content (JSON)  │      │               │
│ │ │ │ status        │    │    │ status          │      │               │
│ │ │ │ subtotal      │    │    │ createdById     │      │               │
│ │ │ │ discount      │    │    └─────────────────┘      │               │
│ │ │ │ total         │    │                             │               │
│ │ │ │ createdById   │    │    ┌──────────────┐         │               │
│ │ │ └──┬──┬─────────┘    │    │   Vitals     │         │               │
│ │ │    │  │              │    │──────────────│         │               │
│ │ │    │  │ 1            │    │ visitId      │         │               │
│ │ │    │  ▼ *            │    │ bpSystolic   │         │               │
│ │ │    │ ┌───────────┐   │    │ bpDiastolic  │         │               │
│ │ │    │ │InvoiceItem│   │    │ pulse        │         │               │
│ │ │    │ │───────────│   │    │ temperature  │         │               │
│ │ │    │ │description│   │    │ weight, spo2 │         │               │
│ │ │    │ │quantity   │   │    │ recordedById │         │               │
│ │ │    │ │unitPrice  │   │    └──────────────┘         │               │
│ │ │    │ │totalPrice │   │                             │               │
│ │ │    │ │itemType   │   │                             │               │
│ │ │    │ └───────────┘   │    ┌──────────────┐         │               │
│ │ │    │                 │    │  ICD10Code   │         │               │
│ │ │    │ 1               │    │──────────────│         │               │
│ │ │    ▼ *               │    │ code         │         │               │
│ │ │ ┌───────────┐        │    │ description  │         │               │
│ │ │ │  Payment  │        │    └──────────────┘         │               │
│ │ │ │───────────│        │                             │               │
│ │ │ │ amount    │        │    ┌──────────────┐         │               │
│ │ │ │ method    │        │    │  AuditLog    │         │               │
│ │ │ │ reference │        │    │──────────────│         │               │
│ │ │ │receivedBy │        │    │ userId       │         │               │
│ │ │ └───────────┘        │    │ action       │         │               │
│ │ │                      │    │ entityType   │         │               │
│ │ │                      │    │ entityId     │         │               │
│ │ │                      │    │ old/newValues│         │               │
│ │ │                      │    └──────────────┘         │               │
│ │ │                      │                             │               │
```

### 5.2 Entity Summary Table

| Entity            | Table Name            | Key Fields                                         | Relations                                   |
|-------------------|-----------------------|----------------------------------------------------|---------------------------------------------|
| User              | `users`               | username, role, departmentId, consultationFee       | Department, Visits, Appointments, Schedules |
| Department        | `departments`         | name, description                                  | Users, Visits                               |
| Patient           | `patients`            | mrn, firstName, lastName, phone, gender             | Visits, Appointments                        |
| Visit             | `visits`              | patientId, doctorId, visitType, status, tokenNumber | Patient, Doctor, Consultation, Labs, Invoice|
| Consultation      | `consultations`       | visitId, chiefComplaint, clinicalNotes              | Visit, Diagnoses                            |
| Diagnosis         | `diagnoses`           | consultationId, icdCode, description, isPrimary     | Consultation                                |
| Vitals            | `vitals`              | visitId, bp, pulse, temperature, weight, spo2       | Visit, RecordedBy                           |
| Prescription      | `prescriptions`       | visitId, createdById                               | Visit, PrescriptionItems                    |
| PrescriptionItem  | `prescription_items`  | drugId, dosage, frequency, dispensed                | Prescription, Drug, DispensedBy             |
| DrugCatalog       | `drug_catalog`        | name, genericName, strength, unitPrice              | PrescriptionItems                           |
| LabTestCatalog    | `lab_test_catalog`    | name, price, resultTemplate (JSON)                  | LabOrders                                   |
| LabOrder          | `lab_orders`          | visitId, testId, orderedById, status                | Visit, Test, Results                        |
| LabResult         | `lab_results`         | labOrderId, parameterName, value, isAbnormal        | LabOrder, EnteredBy                         |
| Invoice           | `invoices`            | visitId, invoiceNumber, status, total               | Visit, Items, Payments                      |
| InvoiceItem       | `invoice_items`       | invoiceId, description, quantity, unitPrice          | Invoice                                     |
| Payment           | `payments`            | invoiceId, amount, method, referenceNumber           | Invoice, ReceivedBy                         |
| Appointment       | `appointments`        | patientId, doctorId, slotStart/End, status           | Patient, Doctor, Visit                      |
| DoctorSchedule    | `doctor_schedules`    | doctorId, dayOfWeek, startTime, endTime              | Doctor                                      |
| DischargeSummary  | `discharge_summaries` | visitId, content (JSON), status                      | Visit, CreatedBy                            |
| ICD10Code         | `icd10_codes`         | code, description                                   | (Reference catalog)                         |
| AuditLog          | `audit_logs`          | userId, action, entityType, entityId, old/newValues  | User                                        |

### 5.3 Enums

| Enum              | Values                                                           |
|-------------------|------------------------------------------------------------------|
| UserRole          | ADMIN, DOCTOR, NURSE, RECEPTIONIST, LAB_TECH, PHARMACIST, BILLING_CLERK |
| Gender            | MALE, FEMALE, OTHER                                              |
| VisitType         | OPD, EMERGENCY                                                   |
| VisitStatus       | WAITING, IN_CONSULTATION, COMPLETED, BILLED, DISCHARGED, CANCELLED |
| AppointmentStatus | SCHEDULED, CHECKED_IN, COMPLETED, NO_SHOW, CANCELLED            |
| LabOrderStatus    | ORDERED, SAMPLE_COLLECTED, PROCESSING, COMPLETED, CANCELLED     |
| InvoiceStatus     | DRAFT, UNPAID, PARTIALLY_PAID, PAID, CANCELLED                  |
| PaymentMethod     | CASH, CARD, UPI, OTHER                                           |
| DischargeStatus   | DRAFT, FINALIZED                                                 |
| DayOfWeek         | MONDAY through SUNDAY                                            |

---

## 6. Module Architecture

### 6.1 Module Dependency Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                     CROSS-CUTTING CONCERNS                       │
│  ┌────────┐  ┌────────┐  ┌────────────┐  ┌──────────────────┐  │
│  │  Auth  │  │  RBAC  │  │ Validation │  │  Audit Logging   │  │
│  └────────┘  └────────┘  └────────────┘  └──────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
        │            │             │                │
        ▼            ▼             ▼                ▼
┌─────────────────────────────────────────────────────────────────┐
│                         MODULES                                  │
│                                                                  │
│  ┌────────────┐     ┌────────────┐     ┌────────────────┐       │
│  │  Patient   │────▶│   Visit    │────▶│ Consultation   │       │
│  │Registration│     │ Management │     │ (Doctor View)  │       │
│  └────────────┘     └─────┬──────┘     └──┬──┬──┬──┬───┘       │
│        │                  │               │  │  │  │            │
│        │                  │               │  │  │  │            │
│        ▼                  │               │  │  │  │            │
│  ┌────────────┐           │               │  │  │  │            │
│  │Appointment │───────────┘               │  │  │  │            │
│  │ Scheduling │                           │  │  │  │            │
│  └────────────┘                           │  │  │  │            │
│                                           │  │  │  │            │
│              ┌────────────────────────────┘  │  │  │            │
│              │  ┌───────────────────────────┘  │  │            │
│              │  │  ┌──────────────────────────┘  │            │
│              │  │  │  ┌─────────────────────────┘            │
│              ▼  │  │  │                                      │
│  ┌──────────────┐│  │  │                                      │
│  │  Diagnosis   ││  │  │                                      │
│  │  (ICD-10)    ││  │  │                                      │
│  └──────────────┘│  │  │                                      │
│              ┌───┘  │  │                                      │
│              ▼      │  │                                      │
│  ┌──────────────┐   │  │                                      │
│  │ Prescription │   │  │                                      │
│  │  (Rx)        │───┼──┼────┐                                 │
│  └──────────────┘   │  │    │                                 │
│                     │  │    ▼                                 │
│                     │  │  ┌──────────────┐                    │
│                     │  │  │   Pharmacy   │                    │
│                     │  │  │  (Dispense)  │                    │
│                     │  │  └──────┬───────┘                    │
│                     │  │         │                            │
│                     ▼  │         │                            │
│  ┌──────────────┐      │         │                            │
│  │  Lab Orders  │      │         │                            │
│  │  & Results   │      │         │                            │
│  └──────┬───────┘      │         │                            │
│         │              │         │                            │
│         │              ▼         │                            │
│         │  ┌──────────────────┐  │                            │
│         └─▶│    Billing &     │◀─┘                            │
│            │    Invoicing     │                               │
│            └────────┬─────────┘                               │
│                     │                                         │
│                     ▼                                         │
│            ┌──────────────────┐                               │
│            │    Discharge     │                               │
│            │    Summary       │                               │
│            └──────────────────┘                               │
│                                                               │
│  ┌────────────────┐    ┌────────────────┐                     │
│  │   Dashboard    │    │ User Management│                     │
│  │   (Admin)      │    │   (Admin)      │                     │
│  └────────────────┘    └────────────────┘                     │
└───────────────────────────────────────────────────────────────┘
```

### 6.2 Module Descriptions

| Module              | API Routes                              | Pages                      | Primary Roles            |
|---------------------|-----------------------------------------|----------------------------|--------------------------|
| Patient Registration| `patients/`, `patients/[id]/`           | patients/, new/, [id]/     | Receptionist, Admin      |
| Visit Management    | `visits/`, `visits/[id]/`, `vitals/`    | visits/, [id]/             | Receptionist, Doctor     |
| Appointment         | `appointments/`, `[id]/`, `slots/`      | appointments/              | Receptionist, Doctor     |
| Consultation        | `consultations/[visitId]/`              | consultation/[visitId]/    | Doctor                   |
| Diagnosis           | `diagnoses/`                            | (within consultation)      | Doctor                   |
| Prescription        | `prescriptions/[visitId]/`              | (within consultation)      | Doctor                   |
| Lab Orders          | `lab-orders/`, `[id]/`, `results/`      | lab/, [orderId]/           | Doctor, Lab Tech         |
| Pharmacy            | `pharmacy/`                             | pharmacy/                  | Pharmacist               |
| Billing             | `invoices/`, `[id]/`, `payments/`       | billing/, [visitId]/       | Billing Clerk, Admin     |
| Discharge           | `discharge-summary/[visitId]/`          | (within consultation)      | Doctor                   |
| Dashboard           | `dashboard/stats/`                      | dashboard/                 | Admin                    |
| User Management     | `users/`, `[id]/`                       | users/                     | Admin                    |
| Catalogs            | `catalogs/icd10/`, `drugs/`, `lab-tests/`| settings/                 | Admin, Doctors           |

---

## 7. Request Lifecycle

Every API request follows a consistent 5-step pipeline:

```
┌─────────────────────────────────────────────────────────────────┐
│                    API Route Handler                             │
│                                                                  │
│  Step 1: AUTHENTICATE                                            │
│  ┌─────────────────────────────────────────────┐                │
│  │ const session = await requireAuth();         │                │
│  │ // Returns 401 if no valid session           │                │
│  └─────────────────────────────────────────────┘                │
│                         │                                        │
│                         ▼                                        │
│  Step 2: AUTHORIZE                                               │
│  ┌─────────────────────────────────────────────┐                │
│  │ requireRole(session, "resource", "action");  │                │
│  │ // Returns 403 if role lacks permission      │                │
│  │ // Checks rbac.ts permission matrix          │                │
│  └─────────────────────────────────────────────┘                │
│                         │                                        │
│                         ▼                                        │
│  Step 3: VALIDATE                                                │
│  ┌─────────────────────────────────────────────┐                │
│  │ const data = schema.parse(await req.json()); │                │
│  │ // Zod schema validation                     │                │
│  │ // Returns 400 with details on failure       │                │
│  └─────────────────────────────────────────────┘                │
│                         │                                        │
│                         ▼                                        │
│  Step 4: EXECUTE                                                 │
│  ┌─────────────────────────────────────────────┐                │
│  │ const result = await prisma.entity.create({  │                │
│  │   data: { ... }                              │                │
│  │ });                                          │                │
│  └─────────────────────────────────────────────┘                │
│                         │                                        │
│                         ▼                                        │
│  Step 5: AUDIT & RESPOND                                         │
│  ┌─────────────────────────────────────────────┐                │
│  │ await createAuditLog({                       │                │
│  │   userId, action, entityType, entityId,      │                │
│  │   oldValues, newValues                       │                │
│  │ });                                          │                │
│  │ return NextResponse.json(result);            │                │
│  └─────────────────────────────────────────────┘                │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 8. Authentication & Authorization

### 8.1 Authentication Flow

```
┌──────────┐     POST /api/auth/callback/credentials
│  Login   │────────────────────────────────────────────┐
│  Page    │     { username, password }                  │
└──────────┘                                             ▼
                                                ┌────────────────┐
                                                │   NextAuth.js  │
                                                │   Credentials  │
                                                │   Provider     │
                                                └───────┬────────┘
                                                        │
                                            ┌───────────┼───────────┐
                                            │                       │
                                     bcrypt.compare()        Lookup user
                                     password check          by username
                                            │                       │
                                            ▼                       ▼
                                    ┌──────────────┐      ┌──────────────┐
                                    │  Password    │      │  Prisma      │
                                    │  Match?      │      │  User Query  │
                                    └──────┬───────┘      └──────────────┘
                                           │
                               ┌───────────┼───────────┐
                               │ Yes                   │ No
                               ▼                       ▼
                     ┌──────────────────┐     ┌──────────────┐
                     │  JWT Token       │     │  401 Error   │
                     │  (30min expiry)  │     │  Response    │
                     │                  │     └──────────────┘
                     │  Payload:        │
                     │  - id            │
                     │  - username      │
                     │  - fullName      │
                     │  - role          │
                     │  - departmentId  │
                     │  - departmentName│
                     └────────┬─────────┘
                              │
                              ▼
                     ┌──────────────────┐
                     │  Session Cookie  │
                     │  (HttpOnly)      │
                     └──────────────────┘
```

### 8.2 RBAC Permission Matrix

7 roles with granular permissions across 19 resources:

```
Resource          │ ADMIN │ RECEP │ DOCTOR │ NURSE │ LAB_T │ PHARM │ BILL
──────────────────┼───────┼───────┼────────┼───────┼───────┼───────┼──────
patient      CRUD │ CRUD  │ CRU   │ R      │ R     │ R     │ R     │ R
visit        CRUD │ CRUD  │ CRU   │ RU own │ R asgn│ R link│ R link│ R
appointment  CRUD │ CRUD  │ CRUD  │ R own  │  --   │  --   │  --   │ --
consultation R    │  --   │  --   │CRU own │ R asgn│  --   │  --   │ --
vitals       R    │  --   │  --   │ R      │ CRU   │  --   │  --   │ --
diagnosis    R    │  --   │  --   │CRU own │ R asgn│  --   │  --   │ --
prescription R    │  --   │ R     │CRU own │ R asgn│ R     │ RU    │ R
labOrder     R    │  --   │  --   │ CR     │ R     │ RU    │  --   │ R
labResult    R    │  --   │  --   │ R      │ R     │ CRU   │  --   │ --
invoice      CRUD │ CRUD  │  --   │  --    │  --   │  --   │  --   │ CRU
payment      CRUD │ CRUD  │  --   │  --    │  --   │  --   │  --   │ CR
user         CRUD │ CRUD  │  --   │  --    │  --   │  --   │  --   │ --
auditLog     R    │  --   │  --   │  --    │  --   │  --   │  --   │ --
dashboard    R    │  R    │  --   │ R own  │  --   │  --   │  --   │ --
```

Legend: C=Create, R=Read, U=Update, D=Delete, own=own records only, asgn=assigned, link=linked

### 8.3 Scope Qualifiers

| Qualifier   | Meaning                                                      |
|-------------|--------------------------------------------------------------|
| `true`      | Full access to all records of this resource                  |
| `"own"`     | Access only to records where doctorId/createdById = userId   |
| `"assigned"`| Access to records assigned to the user's department/team     |
| `"linked"`  | Access to records linked through prescription/lab orders     |

---

## 9. Core Workflows

### 9.1 OPD Patient Flow (End-to-End)

```
┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐
│RECEPTION │    │  NURSE   │    │  DOCTOR  │    │  DOCTOR  │
│          │    │          │    │          │    │          │
│ Register │    │ Record   │    │ Start    │    │ Record   │
│ Patient  │───▶│ Vitals   │───▶│ Consult  │───▶│ Diagnosis│
│ (MRN)    │    │ (BP,HR)  │    │          │    │ (ICD-10) │
└──────────┘    └──────────┘    └──────────┘    └────┬─────┘
                                                      │
                                            ┌─────────┼─────────┐
                                            │                   │
                                            ▼                   ▼
                                   ┌──────────────┐   ┌──────────────┐
                                   │   Write Rx   │   │ Order Labs   │
                                   │ (Prescription│   │ (Lab Tests)  │
                                   └──────┬───────┘   └──────┬───────┘
                                          │                  │
                                          ▼                  ▼
                                   ┌──────────────┐   ┌──────────────┐
                                   │  PHARMACIST  │   │  LAB TECH    │
                                   │  Dispense    │   │  Run Tests   │
                                   │  Medications │   │  Enter       │
                                   │              │   │  Results     │
                                   └──────┬───────┘   └──────┬───────┘
                                          │                  │
                                          └────────┬─────────┘
                                                   │
                                                   ▼
                                          ┌──────────────┐
                                          │BILLING CLERK │
                                          │              │
                                          │ Generate     │
                                          │ Invoice      │
                                          │ (auto-pull   │
                                          │  billables)  │
                                          └──────┬───────┘
                                                 │
                                                 ▼
                                          ┌──────────────┐
                                          │   Record     │
                                          │   Payment    │
                                          │ (Cash/Card/  │
                                          │  UPI)        │
                                          └──────┬───────┘
                                                 │
                                                 ▼
                                          ┌──────────────┐
                                          │  DOCTOR      │
                                          │  Discharge   │
                                          │  Summary     │
                                          └──────────────┘
```

### 9.2 Visit Status Machine

```
                  create visit
                      │
                      ▼
               ┌──────────────┐
               │   WAITING    │
               └──────┬───────┘
                      │ doctor starts consultation
                      ▼
            ┌──────────────────┐
            │ IN_CONSULTATION  │
            └──────┬───────────┘
                   │ doctor completes consultation
                   ▼
            ┌──────────────┐
            │  COMPLETED   │
            └──────┬───────┘
                   │ invoice paid
                   ▼
            ┌──────────────┐
            │    BILLED    │
            └──────┬───────┘
                   │ discharge summary finalized
                   ▼
            ┌──────────────┐
            │  DISCHARGED  │
            └──────────────┘

    (Any state can transition to CANCELLED)
```

### 9.3 Appointment Flow

```
   ┌──────────┐         ┌──────────────┐       ┌──────────────┐
   │ Select   │────────▶│  Check       │──────▶│  Book Slot   │
   │ Doctor   │         │  Available   │       │  (conflict   │
   │ & Date   │         │  Slots       │       │   check)     │
   └──────────┘         └──────────────┘       └──────┬───────┘
                                                       │
         ┌──────────────┐                              ▼
         │  SCHEDULED   │◀─────────────────────────────┘
         └──────┬───────┘
                │ patient arrives
                ▼
         ┌──────────────┐
         │  CHECKED_IN  │─────── auto-creates Visit (WAITING)
         └──────┬───────┘
                │
       ┌────────┼────────┐
       │                 │
       ▼                 ▼
┌──────────────┐  ┌──────────────┐
│  COMPLETED   │  │   NO_SHOW    │
└──────────────┘  └──────────────┘
```

### 9.4 Billing Flow

```
   ┌───────────────────────────────────────────────┐
   │          Auto-Pull Billable Items              │
   │                                                │
   │  ┌──────────────┐  ┌──────────────┐           │
   │  │ Consultation │  │  Lab Tests   │           │
   │  │ Fee (doctor's│  │ (from lab    │           │
   │  │ consult fee) │  │  catalog)    │           │
   │  └──────────────┘  └──────────────┘           │
   │  ┌──────────────┐                              │
   │  │  Dispensed   │                              │
   │  │  Medications │                              │
   │  │ (unit price) │                              │
   │  └──────────────┘                              │
   └───────────────────────┬───────────────────────┘
                           │
                           ▼
                    ┌──────────────┐
                    │    DRAFT     │
                    │  (editable)  │
                    └──────┬───────┘
                           │ finalize
                           ▼
                    ┌──────────────┐
                    │    UNPAID    │
                    └──────┬───────┘
                           │ partial payment
                           ▼
                    ┌──────────────┐
                    │PARTIALLY_PAID│
                    └──────┬───────┘
                           │ remaining balance = 0
                           ▼
                    ┌──────────────┐
                    │     PAID     │
                    └──────────────┘
```

---

## 10. API Design

### 10.1 API Route Map

```
/api
├── /auth
│   └── /[...nextauth]        GET, POST    NextAuth handlers
│
├── /patients
│   ├── /                     GET          List (search by name/phone/MRN, paginated)
│   ├── /                     POST         Create patient (auto MRN: MRN-YYYY-NNNNN)
│   └── /[id]                 GET, PUT     Get/Update patient details
│
├── /visits
│   ├── /                     GET          List (filter: date, status, doctorId)
│   ├── /                     POST         Create visit (auto token number)
│   └── /[id]
│       ├── /                 GET, PUT     Get/Update visit (status transitions)
│       └── /vitals           POST         Record vitals
│
├── /appointments
│   ├── /                     GET, POST    List/Book appointment
│   ├── /[id]                 PUT          Update status (check-in, cancel, no-show)
│   └── /slots                GET          Available slots (query: doctorId, date)
│
├── /consultations
│   └── /[visitId]            GET, POST, PUT  Consultation CRUD
│
├── /diagnoses                POST         Add diagnosis to consultation
│
├── /prescriptions
│   └── /[visitId]            GET, POST    Get/Create prescription with items
│
├── /lab-orders
│   ├── /                     GET, POST    List/Create lab orders
│   └── /[id]
│       ├── /                 GET, PUT     Get/Update order status
│       └── /results          POST         Enter lab results
│
├── /pharmacy                 GET, PUT     Queue of undispensed Rx / Dispense items
│
├── /invoices
│   ├── /                     GET, POST    List/Generate invoice (auto-pull items)
│   └── /[id]
│       ├── /                 GET, PUT     Get/Update invoice (discount)
│       └── /payments         POST         Record payment
│
├── /discharge-summary
│   └── /[visitId]            GET, POST, PUT  Discharge summary CRUD
│
├── /users
│   ├── /                     GET, POST    List/Create users
│   └── /[id]                 GET, PUT     Get/Update user
│
├── /dashboard
│   └── /stats                GET          Aggregate statistics
│
└── /catalogs
    ├── /icd10                GET          ICD-10 code search
    ├── /drugs                GET          Drug catalog search
    └── /lab-tests            GET          Lab test catalog search
```

### 10.2 Common Response Formats

**Success (single entity):**
```json
{
  "id": "cuid...",
  "field": "value",
  "createdAt": "2026-02-07T..."
}
```

**Success (list):**
```json
[
  { "id": "cuid...", "field": "value" },
  { "id": "cuid...", "field": "value" }
]
```

**Error:**
```json
{
  "error": "Human-readable error message"
}
```

**Validation Error (400):**
```json
{
  "error": "Validation failed",
  "details": [
    { "path": ["field"], "message": "Required" }
  ]
}
```

---

## 11. Frontend Architecture

### 11.1 Page Rendering Strategy

| Page Type          | Rendering  | Data Fetching              |
|--------------------|-----------|----------------------------|
| Login              | CSR       | `fetch` on form submit     |
| Dashboard          | CSR       | `useEffect` + `fetch`      |
| Patient List       | CSR       | `useEffect` + debounced search |
| Patient Detail     | CSR       | `useEffect` + `fetch`      |
| Visit List         | CSR       | `useEffect` + `fetch`      |
| Consultation       | CSR       | `useEffect` + `fetch` (5 tabs) |
| Lab Queue          | CSR       | `useEffect` + `fetch`      |
| Pharmacy Queue     | CSR       | `useEffect` + `fetch`      |
| Billing            | CSR       | `useEffect` + `fetch`      |

All pages are client-rendered ("use client") using `useState` + `useEffect` for data fetching. No global state library is used.

### 11.2 Component Hierarchy

```
<RootLayout>                          # src/app/layout.tsx
  <Providers>                         # SessionProvider + ToastProvider
    <Login />                         # /login
    ── or ──
    <DashboardLayout>                 # (dashboard)/layout.tsx
      <DashboardShell>                # sidebar + topbar
        <Sidebar>                     # Role-filtered nav
          <NavItems />                # Dynamic per role
        </Sidebar>
        <Topbar>                      # User info + logout
          <Badge role={} />
        </Topbar>
        <main>
          <Page />                    # Route-specific page
        </main>
      </DashboardShell>
    </DashboardLayout>
  </Providers>
</RootLayout>
```

### 11.3 Navigation by Role

| Role            | Visible Nav Items                                          |
|-----------------|-----------------------------------------------------------|
| ADMIN           | Dashboard, Patients, Visits, Appointments, Lab, Pharmacy, Billing, Users, Settings |
| RECEPTIONIST    | Patients, Visits, Appointments                            |
| DOCTOR          | Dashboard, Patients, Visits, Appointments, Lab, Settings  |
| NURSE           | Patients, Visits                                          |
| LAB_TECH        | Lab                                                       |
| PHARMACIST      | Pharmacy                                                  |
| BILLING_CLERK   | Billing                                                   |

---

## 12. Deployment Architecture

### 12.1 Development Setup

```
┌──────────────────────────────────────────────────────┐
│                  Developer Machine                    │
│                                                      │
│  ┌────────────────────┐   ┌────────────────────────┐ │
│  │   Next.js Dev      │   │   Docker Container     │ │
│  │   Server           │   │                        │ │
│  │   (Port 3000/3001) │──▶│   PostgreSQL 15        │ │
│  │                    │   │   (Port 5433 → 5432)   │ │
│  │   Hot Reload       │   │                        │ │
│  │   TypeScript       │   │   Volume: postgres_data│ │
│  └────────────────────┘   └────────────────────────┘ │
│                                                      │
└──────────────────────────────────────────────────────┘
```

### 12.2 Environment Variables

| Variable         | Description                    | Example                                         |
|------------------|--------------------------------|-------------------------------------------------|
| `DATABASE_URL`   | PostgreSQL connection string   | `postgresql://hms:hms_password@localhost:5433/hms_db` |
| `NEXTAUTH_SECRET`| JWT signing secret             | `dev-secret-key-do-not-use-in-production`       |
| `NEXTAUTH_URL`   | Application base URL           | `http://localhost:3001`                          |

### 12.3 Database Setup Commands

```bash
# Start PostgreSQL
docker-compose up -d

# Push schema to database
npx prisma db push

# Seed reference data
npx prisma db seed

# Start dev server
npm run dev
```

### 12.4 Seed Data

The seed script (`prisma/seed.ts`) populates:

| Data            | Count | Details                                              |
|-----------------|-------|------------------------------------------------------|
| Departments     | 11    | General Medicine, Cardiology, Pediatrics, etc.       |
| Users           | 9     | 1 admin, 3 doctors, 1 nurse, 1 receptionist, 1 each |
| Doctor Schedules| 18    | Mon-Sat for each doctor, 09:00-17:00, 15min slots    |
| ICD-10 Codes    | 60    | Common diagnoses (hypertension, diabetes, etc.)      |
| Drug Catalog    | 40    | Common medications with dosage forms & prices        |
| Lab Tests       | 20    | CBC, metabolic panel, liver panel, etc.              |

**Default Credentials:** All users use password `password123`. Login with username `admin` for full access.

---

## Design Decisions & Trade-offs

### Why These Choices Were Made

| Decision                           | Rationale                                                    |
|------------------------------------|--------------------------------------------------------------|
| Next.js 14 (not 16)               | NextAuth v4 incompatible with Next.js 16                     |
| Prisma 6 (not 7)                  | Prisma 7 has breaking schema changes (removed `url`)         |
| Zod 3 (not 4)                     | Zod 4 has different API, Zod 3 widely supported              |
| Client-side rendering (CSR)       | Dynamic data (queues, search) needs real-time updates        |
| No global state library           | App is page-based, no complex cross-page state needed        |
| Function-based RBAC (not middleware)| Simpler, co-located with route handler, easier to debug     |
| Manual shadcn/ui (not CLI)        | CLI had compatibility issues, manual gives full control      |
| JWT sessions (not database)       | Simpler setup, no session table needed, 30min expiry         |
| Single audit.ts (not Prisma middleware)| Explicit control over what gets logged and with what context |
| Docker only for PostgreSQL        | Keeps dev setup simple, Next.js runs natively for HMR        |
