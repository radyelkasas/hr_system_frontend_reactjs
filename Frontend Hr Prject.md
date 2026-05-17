# Comprehensive Frontend Architecture & Requirements
**Project:** Professional Smart HR Management Platform

## 1. System Overview
[cite_start]The proposed HR System is a centralized, smart platform designed to streamline HR operations and provide real-time insights[cite: 4, 5]. The frontend architecture is divided into two primary user experiences:
1.  [cite_start]**HR/Admin Dashboard:** A comprehensive control center for HR managers, admins, and department heads to monitor organizational metrics, manage personnel, and process requests[cite: 7, 8].
2.  [cite_start]**Employee Portal:** A streamlined, user-friendly interface for employees to track attendance, submit leave or absence requests, upload documents, and view payslips[cite: 9, 10].

---

## 2. Technology Stack & Libraries
The frontend will be built using a modern, scalable stack tailored for high performance and maintainability:
* [cite_start]**Core Framework:** React.js [cite: 612] [cite_start]with TypeScript [cite: 614] for strong typing and error reduction.
* [cite_start]**Routing:** React Router [cite: 613] for secure, role-based navigation.
* [cite_start]**Styling & UI:** Tailwind CSS [cite: 615] for rapid, responsive UI development.
* [cite_start]**Animations:** Framer Motion [cite: 616] to provide smooth micro-interactions.
* [cite_start]**Data Visualization:** Recharts or Chart.js [cite: 617] for rendering complex HR and payroll trends.
* [cite_start]**State Management & Data Fetching:** React Query [cite: 619] [cite_start]for server-state caching, combined with Axios [cite: 618] for API communication.
* [cite_start]**Form Management:** React Hook Form integrated with Zod for robust client-side validation[cite: 620].

---

## 3. Deep Dive: Roles, Permissions & Authorization (RBAC)
[cite_start]The system must enforce strict Role-Based Access Control (RBAC)[cite: 398]. On the frontend, this requires implementing **Protected Routes**, **Higher-Order Components (HOCs) for authorization**, and **Conditional Rendering** of UI elements based on the active user's permissions.

### 3.1. User Roles & Capabilities
* [cite_start]**Super Admin:** Holds absolute control over the system[cite: 51].
    * [cite_start]*Frontend Access:* Full access to company settings, subscription plans, roles, permissions mapping, branch/department configuration, and security settings[cite: 51, 52].
* [cite_start]**HR Admin:** Has full operational control over the core HR modules[cite: 40, 41].
    * [cite_start]*Frontend Access:* Can create/edit/delete employees, manage departments, override attendance, process payroll, configure forms, and generate all system reports[cite: 42, 408, 409, 410, 411].
* [cite_start]**HR Manager:** Focused on monitoring and approvals[cite: 43].
    * [cite_start]*Frontend Access:* Views comprehensive dashboards, approves/rejects HR requests, reviews attendance anomalies, and tracks overall department performance[cite: 44].
* [cite_start]**Department Manager:** Manages localized teams[cite: 45].
    * *Frontend Access:* Restricted view limited to their specific department's employees. [cite_start]Can review department attendance, approve team leave requests, and conduct performance evaluations[cite: 46, 518].
* [cite_start]**Finance / Payroll Officer:** Restricted strictly to financial data[cite: 49].
    * [cite_start]*Frontend Access:* Accesses the Payroll Module to review salary data, calculate deductions/bonuses based on attendance, generate payslips, and export monthly payroll summaries[cite: 49, 50, 412, 413].
* [cite_start]**Employee:** The standard user[cite: 47].
    * [cite_start]*Frontend Access:* Accesses the Employee Self-Service Portal to view personal profiles, check leave balances, report absences, upload documents, and communicate with HR[cite: 47, 48, 421].
* [cite_start]**Viewer / Auditor:** Read-only access[cite: 406].
    * [cite_start]*Frontend Access:* Can view audit logs [cite: 569][cite_start], exported reports[cite: 416, 417], and historical data without any write or execution privileges.

### 3.2. Frontend Implementation Strategy for Permissions
1.  **Route Guarding:** Implement a `<ProtectedRoute allowedRoles={['HR_Admin', 'Super_Admin']} />` wrapper around React Router definitions to prevent URL manipulation.
2.  [cite_start]**Granular UI Control:** Instead of just blocking pages, specific buttons (e.g., "Delete Employee" [cite: 411]) must be hidden or disabled if the user's role lacks the specific action permission using custom hooks (e.g., `const { hasPermission } = useAuth();`).
3.  **Approval Workflows:** The UI must dynamically adapt based on the workflow stage. [cite_start]For example, a leave request requires the Department Manager's approval first, followed by the HR Manager's final confirmation[cite: 246, 247, 248]. The frontend state must reflect these multi-tier statuses.

---

## 4. Core Modules & Features

### 4.1. Dashboard Module
* [cite_start]**KPI Cards:** Displaying total employees, present/absent counts, late arrivals, average performance scores, and monthly payroll [cite: 58-64, 80-87].
* [cite_start]**Charts & Trends:** Visualizing attendance trends, payroll costs by department, and department distribution[cite: 67, 68, 69, 92].
* [cite_start]**Smart Alerts:** Highlighting pending requests, unusual absence patterns, contract expiries, and smart recommendations[cite: 65, 66, 184, 431, 434].
* [cite_start]**Global Filters:** The entire dashboard must update dynamically based on department, date range, or branch/location filters[cite: 75, 76, 77, 489].

### 4.2. Employee & Department Management
* [cite_start]**Centralized Profiles:** Forms to handle comprehensive data input, including personal details, job titles, manager assignments, salary structures, and document uploads [cite: 96-106, 116-136].
* [cite_start]**Structure Visualization:** UI to assign employees to specific departments, view department headcount, and track localized performance and payroll costs[cite: 143, 145, 146, 148].

### 4.3. Time & Attendance (Smart Workflows)
* [cite_start]**Real-time Tracking:** Interfaces for check-in/check-out, including geo-fencing or location-based attendance indicators[cite: 168, 178, 179].
* [cite_start]**Absence Reporting Flow:** A critical employee-side feature where the user selects a date, provides a reason, and uploads supporting medical or emergency documents [cite: 191, 192, 197-199].
* [cite_start]**Leave Management:** Visual leave calendars showing departmental visibility to prevent overlap[cite: 237, 238]. [cite_start]Automatic UI calculation of remaining balances for annual, sick, or unpaid leaves[cite: 229, 230, 231, 233, 241].

### 4.4. Payroll & Performance
* [cite_start]**Payroll Calculation:** Dynamic tables displaying basic salary, housing/transportation allowances, overtime additions, and absence/late deductions [cite: 270-277].
* [cite_start]**Payslip Generation:** Employees can view and download formatted payslips[cite: 264, 390].
* [cite_start]**Performance Evaluations:** Interfaces for managers to input KPI scores, teamwork ratings, and feedback, generating an overall performance risk score [cite: 288-292, 298-304].

---

## 5. UI/UX & Design Guidelines
[cite_start]The platform must prioritize a professional, clean, and highly usable aesthetic[cite: 544, 582].
* [cite_start]**Layout Structure:** Modern sidebar navigation with a top search bar, user profile menu, and a dedicated notification panel [cite: 585-589, 604].
* [cite_start]**Responsiveness:** The layout must be fully responsive across mobile, tablet, and desktop environments[cite: 595].
* [cite_start]**Internationalization (i18n):** Full support for Arabic (RTL) and English (LTR) language toggling[cite: 547, 596].
* [cite_start]**Theming:** Soft, professional color palettes with integrated Dark Mode support[cite: 593, 597].
* [cite_start]**Data Presentation:** Extensive use of data tables with inline quick actions [cite: 602, 606][cite_start], status badges for request tracking [cite: 603][cite_start], and activity feeds[cite: 605].

---

## 6. Recommended Frontend Folder Structure
[cite_start]To implement the Clean Architecture [cite: 626] approach on the frontend, the codebase should be strictly organized by domain features:

```text
src/
├── assets/             # Static files, fonts, and localization dictionaries (ar, en)
├── components/         # Global Shared Components
│   ├── ui/             # Base Tailwind components (Buttons, Inputs, Cards, Badges)
│   ├── layouts/        # AppLayout, AdminSidebar, EmployeeSidebar, Topbar
│   └── data-display/   # Reusable DataTables, Charts, StatusBadges
├── features/           # Domain-Driven Feature Modules
│   ├── auth/           # Login form, JWT interceptors, Auth Context
│   ├── dashboard/      # KPI widgets, Chart components
│   ├── employees/      # Employee lists, Profile forms, Document uploaders
│   ├── attendance/     # Check-in UI, Calendars, Absence reporting forms
│   ├── leaves/         # Leave request modals, Balance tracking
│   └── payroll/        # Salary calculators, Payslip PDF generators
├── hooks/              # Global custom hooks (e.g., useAuth, usePermissions)
├── lib/                # Library configurations (Axios instance, React Query Client)
├── pages/              # Route aggregators (mapping features to URLs)
├── routes/             # React Router configuration & Protected Route HOCs
├── types/              # Global TypeScript interfaces (User, Payroll, Leave)
└── utils/              # Helper functions (Date formatting, currency parsing)