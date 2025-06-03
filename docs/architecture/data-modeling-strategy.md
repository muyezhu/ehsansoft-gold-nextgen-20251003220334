# Data Modeling and Schema Strategy

This document outlines the data modeling strategy for the MelliGold NextGen platform, clarifying the roles of different schema definitions (Prisma) and Object-Relational Mappers (SQLAlchemy) used within the project.

## Executive Summary

The primary application backend is built using FastAPI and utilizes **SQLAlchemy** as its ORM for all database interactions. This means the SQLAlchemy models defined within `apps/api/app/models/` are the **active and definitive representation** of the database structure for runtime operations.

Prisma schemas exist within the codebase and serve distinct purposes:
-   `apps/web/prisma/schema.prisma`: Acts as the **canonical conceptual blueprint** and detailed design artifact for the primary application database.
-   `apps/api/prisma/schema.prisma`: Appears to be legacy or intended for specific, limited NextAuth.js adapter use cases, and is **not the source of truth** for the core application data managed by FastAPI.

Direct client-side creation of user data (profiles, wallets) in Supabase-specific tables has been **deprecated** in favor of centralized data management via the FastAPI backend.

## 1. Primary Data Store & ORM: FastAPI with SQLAlchemy

-   **Location:** `apps/api/app/models/*.py`
-   **Technology:** SQLAlchemy (typically using SQLModel as a wrapper for Pydantic-like model definitions).
-   **Role:** These Python classes are the direct representation of database tables used by the FastAPI backend for all CRUD operations, business logic, and data validation.
-   **Source of Truth:** For runtime behavior and backend development, these SQLAlchemy models are the source of truth.
-   **Database Migrations:** Database schema migrations (e.g., using Alembic, which integrates with SQLAlchemy) should be based on changes to these SQLAlchemy models.

## 2. Role of `apps/web/prisma/schema.prisma`

-   **Purpose:** This Prisma schema is the most comprehensive and detailed definition of the intended database structure for the entire application, especially for core financial logic, user profiles, and relationships.
-   **Function:**
    -   **Conceptual Blueprint:** Serves as the master design document for the database.
    -   **Reference for SQLAlchemy Models:** The SQLAlchemy models in FastAPI should ideally align with the structure and intent defined in this Prisma schema.
    -   **Potential Future Use:** Could be used for:
        -   Generating database migrations via Prisma Migrate if the project decides to shift primary ORM or use Prisma for schema management.
        *   Type generation for frontend or other services if a Prisma Client were to be used for read-only operations or specific tasks (though current architecture centralizes writes/reads via FastAPI).
-   **Current Status:** It is primarily a design and reference artifact. Direct runtime usage by the live application (FastAPI) is through SQLAlchemy models that mirror its design.

## 3. Role of `apps/api/prisma/schema.prisma`

-   **Purpose:** This Prisma schema is less comprehensive and appears tailored to the standard models required by NextAuth.js (User, Account, Session, VerificationToken).
-   **Function:**
    -   **NextAuth Integration:** Likely intended for use with a NextAuth Prisma Adapter if NextAuth was configured to directly manage its session and user tables in a database defined by this schema. (Note: The current `apps/web/lib/auth.ts` does not explicitly show a Prisma Adapter being fully wired up for the main application user data, and FastAPI handles its own user creation logic).
    *   **Legacy/Specific Use:** May represent an earlier architectural iteration or be used for a very specific, isolated NextAuth-related database, separate from the main application database managed by FastAPI.
-   **Current Status:** Its role in the core application data flow is minimal, as FastAPI (with SQLAlchemy) manages the primary user and application tables.
-   **Recommendation:** Review this schema's actual usage. If it's not actively used by a critical component (like a fully operational NextAuth Prisma Adapter writing to a necessary DB), consider it for deprecation or clearly document its limited, specific purpose to avoid confusion.

## 4. Supabase Integration Strategy

-   **Previous Usage:** The frontend (`apps/web/app/register/page.tsx`) previously used the Supabase client SDK directly to handle phone OTP registration, including creating user records in Supabase Auth and inserting data into Supabase-hosted `profiles` and `wallets` tables.
-   **Current Strategy (Post-Refactor):**
    -   Direct client-side creation of core user data (profiles, wallets) in Supabase tables has been **deprecated and refactored**.
    -   User registration (including phone OTP) is now centralized through the FastAPI backend. FastAPI handles the creation of User, UserProfile, and Wallet records in the primary application database (via SQLAlchemy).
    -   **Supabase Auth (GoTrue):** The FastAPI backend *may* still utilize the Supabase Admin SDK as a service for sending phone OTPs. However, Supabase is not the system of record for user profiles or financial data.
    -   **Data Migration:** Any existing user data in standalone Supabase tables from the old flow needs a separate migration strategy to be consolidated into the primary application database.

## 5. Ensuring Consistency and Future Development

-   **Primary Reference:** When developing new features or modifying existing ones that involve database changes, the **SQLAlchemy models in `apps/api/app/models/` are the primary implementation target.**
-   **Blueprint Alignment:** Changes to SQLAlchemy models should be cross-referenced with the conceptual design in `apps/web/prisma/schema.prisma` to maintain alignment and a clear architectural overview. Significant deviations should be justified and the Prisma blueprint updated accordingly.
-   **Avoid Proliferation:** Do not introduce new ORMs or direct database access methods outside of the established FastAPI/SQLAlchemy pattern for core backend services without strong architectural justification.

This documentation aims to provide clarity on the project's data modeling approach and ensure consistent development practices.
