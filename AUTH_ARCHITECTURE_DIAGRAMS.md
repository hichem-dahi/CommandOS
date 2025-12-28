# Authentication Architecture Diagrams

This document contains visual diagrams explaining the new authentication and sync architecture.

## Table of Contents

1. [Complete System Architecture](#1-complete-system-architecture)
2. [Initial Setup Flow](#2-initial-setup-flow)
3. [Authentication & Sync Flow](#3-authentication--sync-flow)
4. [Data Flow Diagram](#4-data-flow-diagram)
5. [Session Cookie Lifecycle](#5-session-cookie-lifecycle)
6. [Component Interaction](#6-component-interaction)
7. [Before/After Architecture Comparison](#7-beforeafter-architecture-comparison)

---

## 1. Complete System Architecture

This diagram shows the overall system architecture including all components and their relationships.

```mermaid
graph TB
    subgraph "Browser/Device"
        subgraph "Local Storage"
            LP[Local Password<br/>Device-Specific]
            DI[Device ID<br/>Browser Fingerprint]
        end
        
        subgraph "PouchDB Local"
            LDB[(Local PouchDB<br/>commandos-local)]
            PD[Products, Orders, Sales]
        end
        
        subgraph "Browser Cookies"
            SC[Session Cookie<br/>CouchDB Auth]
        end
        
        APP[Vue.js Application]
    end
    
    subgraph "CouchDB Server"
        CDB[(CouchDB Database<br/>commandos-admin)]
        AUTH[CouchDB Auth<br/>Session Manager]
    end
    
    APP -->|1. Login| AUTH
    AUTH -->|2. Creates| SC
    SC -->|3. Persists| SC
    
    APP -->|4. Set| LP
    LP -->|5. Stores| LP
    
    APP -->|6. Add Data| LDB
    LDB -->|7. Sync| CDB
    SC -->|8. Auto-included| CDB
    
    CDB -->|9. Sync Back| LDB
    
    style SC fill:#90EE90
    style LP fill:#FFD700
    style CDB fill:#87CEEB
    style LDB fill:#DDA0DD
```

**Key Points:**
- Session Cookie (green) persists in browser and is automatically included in all requests
- Local Password (yellow) is device-specific and stored locally
- CouchDB (blue) is the remote database
- Local PouchDB (purple) is the local database

---

## 2. Initial Setup Flow

This sequence diagram shows the step-by-step flow during initial setup.

```mermaid
sequenceDiagram
    participant Admin
    participant App
    participant LocalStorage
    participant PouchDB
    participant CouchDB
    participant Auth
    
    Note over Admin,Auth: Initial Setup (First Time)
    
    Admin->>App: Opens App
    App->>Admin: Show Login Screen
    
    Admin->>App: Enters CouchDB Credentials
    App->>Auth: pouchdb-authentication.login()
    Auth->>CouchDB: Authenticate Request
    CouchDB->>Auth: Session Cookie Created
    Auth->>App: Session Cookie Stored
    
    Note over App: Session Cookie persists in browser
    
    App->>Admin: Show Local Password Setup
    Admin->>App: Sets Local Password
    App->>LocalStorage: Store Password Hash (Device-Specific)
    
    Note over Admin,Auth: Ready to Use
    
    Admin->>App: Adds Sales/Products
    App->>PouchDB: Save Data Locally
    PouchDB->>CouchDB: Sync (Uses Session Cookie)
    CouchDB->>PouchDB: Sync Complete
    
    Note over PouchDB,CouchDB: No Re-Authentication Needed!
```

**Key Points:**
- Session cookie is created once during login
- Local password is set separately (device-specific)
- Sync uses session cookie automatically (no re-auth needed)

---

## 3. Authentication & Sync Flow

This flowchart shows the complete authentication and sync decision flow.

```mermaid
flowchart TD
    START([App Starts])
    
    START --> CHECK_LOCAL{Local Password<br/>Set?}
    CHECK_LOCAL -->|No| SETUP_PWD[Setup Local Password]
    CHECK_LOCAL -->|Yes| VERIFY_PWD[Verify Local Password]
    
    VERIFY_PWD -->|Correct| UNLOCK[Unlock App]
    VERIFY_PWD -->|Incorrect| START
    
    SETUP_PWD --> CHECK_SESSION{Session Cookie<br/>Valid?}
    UNLOCK --> CHECK_SESSION
    
    CHECK_SESSION -->|No/Expired| LOGIN[Login with CouchDB]
    CHECK_SESSION -->|Yes| SYNC_START[Start Sync]
    
    LOGIN --> CREATE_COOKIE[Create Session Cookie]
    CREATE_COOKIE --> SYNC_START
    
    SYNC_START --> SYNC_ACTIVE[Sync Active<br/>Uses Session Cookie]
    
    SYNC_ACTIVE --> WORK[Admin Works<br/>Adds Data]
    WORK --> SAVE_LOCAL[Save to Local PouchDB]
    SAVE_LOCAL --> AUTO_SYNC[Auto-Sync to CouchDB<br/>No Re-Auth Needed]
    
    AUTO_SYNC --> SYNC_ERROR{Error?}
    SYNC_ERROR -->|401/403| REAUTH[Re-Authenticate]
    SYNC_ERROR -->|Success| SYNC_ACTIVE
    REAUTH --> LOGIN
    
    style SYNC_ACTIVE fill:#90EE90
    style AUTO_SYNC fill:#90EE90
    style CREATE_COOKIE fill:#FFD700
    style SETUP_PWD fill:#FFD700
```

**Key Points:**
- Local password check happens first (device access)
- Session cookie check happens second (CouchDB auth)
- Sync uses existing session cookie (green boxes)
- Re-authentication only needed if session expires

---

## 4. Data Flow Diagram

This diagram shows how data flows between multiple devices and the CouchDB server.

```mermaid
graph LR
    subgraph "Device 1"
        APP1[App Instance 1]
        LDB1[(Local PouchDB 1)]
        SC1[Session Cookie 1]
        LP1[Local Password 1]
    end
    
    subgraph "Device 2"
        APP2[App Instance 2]
        LDB2[(Local PouchDB 2)]
        SC2[Session Cookie 2]
        LP2[Local Password 2]
    end
    
    subgraph "CouchDB Server"
        CDB[(commandos-admin<br/>Database)]
        AUTH[Auth Service]
    end
    
    APP1 -->|Login| AUTH
    AUTH -->|Creates| SC1
    APP1 -->|Set| LP1
    
    APP2 -->|Login| AUTH
    AUTH -->|Creates| SC2
    APP2 -->|Set| LP2
    
    APP1 -->|Add Data| LDB1
    LDB1 -->|Sync| CDB
    SC1 -->|Auth| CDB
    
    APP2 -->|Add Data| LDB2
    LDB2 -->|Sync| CDB
    SC2 -->|Auth| CDB
    
    CDB -->|Sync| LDB1
    CDB -->|Sync| LDB2
    
    style CDB fill:#87CEEB
    style SC1 fill:#90EE90
    style SC2 fill:#90EE90
    style LP1 fill:#FFD700
    style LP2 fill:#FFD700
```

**Key Points:**
- Each device has its own session cookie (green)
- Each device has its own local password (yellow)
- All devices sync to the same CouchDB database (blue)
- Data syncs bidirectionally between all devices

---

## 5. Session Cookie Lifecycle

This state diagram shows the lifecycle of the CouchDB session cookie.

```mermaid
stateDiagram-v2
    [*] --> NotAuthenticated
    
    NotAuthenticated --> Authenticating: Admin Logs In
    Authenticating --> Authenticated: Login Success
    Authenticated --> SessionActive: Cookie Created
    
    SessionActive --> Syncing: Data Operations
    Syncing --> SessionActive: Sync Complete
    
    SessionActive --> SessionExpired: Timeout/Inactivity
    SessionExpired --> ReAuthenticating: Sync Attempt
    ReAuthenticating --> SessionActive: Re-Auth Success
    
    SessionActive --> LoggedOut: Admin Logs Out
    LoggedOut --> [*]
    
    note right of SessionActive
        Cookie automatically included
        in all sync requests
        No re-auth needed per sync
    end note
```

**Key Points:**
- Session cookie persists until logout or expiration
- Sync operations use the active session automatically
- Re-authentication only needed if session expires

---

## 6. Component Interaction

This diagram shows how different components interact in the system.

```mermaid
graph TB
    subgraph "Authentication Layer"
        PA[pouchdb-authentication<br/>Plugin]
        CA[CouchDB Auth<br/>Module]
    end
    
    subgraph "Local Auth Layer"
        LA[Local Auth<br/>Module]
        LS[LocalStorage<br/>Manager]
    end
    
    subgraph "Data Layer"
        PDB[PouchDB<br/>Instance]
        SYNC[Sync Manager]
    end
    
    subgraph "UI Layer"
        LOGIN[Login View]
        PWD[Password View]
        APP[Main App]
    end
    
    LOGIN --> PA
    PA --> CA
    CA -->|Creates| SC[Session Cookie]
    
    PWD --> LA
    LA --> LS
    LS -->|Stores| LP[Local Password]
    
    APP --> PDB
    PDB --> SYNC
    SYNC -->|Uses| SC
    SYNC -->|Syncs| CDB[(CouchDB)]
    
    APP -->|Checks| LP
    APP -->|Checks| SC
    
    style SC fill:#90EE90
    style LP fill:#FFD700
    style CDB fill:#87CEEB
```

**Key Points:**
- Authentication layer handles CouchDB login
- Local auth layer handles device password
- Data layer handles sync using session cookie
- UI layer coordinates all interactions

---

## 7. Before/After Architecture Comparison

This diagram compares the old complex architecture with the new simplified architecture.

```mermaid
graph TB
    subgraph "BEFORE: Complex Multi-User Multi-Warehouse"
        B1[Admin/Employees]
        B2[Warehouses]
        B3[Stores]
        B4[user_warehouses]
        B5[user_stores]
        B6[Complex Relationships]
        B7[Multiple Databases<br/>per Warehouse]
        
        B1 --> B4
        B1 --> B5
        B4 --> B2
        B5 --> B3
        B2 --> B3
        B3 --> B6
        B2 --> B7
    end
    
    subgraph "AFTER: Simple Single Admin"
        A1[Single Admin]
        A2[CouchDB Auth]
        A3[Local Password]
        A4[Direct Data Link]
        A5[Single Database<br/>commandos-admin]
        
        A1 --> A2
        A1 --> A3
        A1 --> A4
        A4 --> A5
    end
    
    B6 -.->|Simplified| A4
    B7 -.->|Consolidated| A5
    
    style B6 fill:#FFB6C1
    style B7 fill:#FFB6C1
    style A4 fill:#90EE90
    style A5 fill:#90EE90
```

**Key Changes:**
- ❌ Removed: Employee system, warehouses, stores, complex relationships
- ✅ Added: Simple admin auth, local password, direct data links
- ✅ Simplified: Single database instead of multiple warehouse databases

---

## Summary

### Key Architecture Principles

1. **Session Cookie Persistence**: CouchDB session cookie persists in browser and is automatically included in all requests
2. **Local Password Separation**: Device-specific password is completely separate from CouchDB authentication
3. **Automatic Sync**: PouchDB sync uses existing session cookie without requiring re-authentication
4. **Simplified Data Model**: All data directly linked to admin user (no warehouses/stores)
5. **Multi-Device Support**: Each device has its own session and local password, but syncs to same database

### Benefits

- ✅ **Simpler**: No complex warehouse/employee relationships
- ✅ **Faster**: Direct data access without relationship lookups
- ✅ **Secure**: CouchDB authentication with device-specific local password
- ✅ **Reliable**: Session cookie persists across browser sessions
- ✅ **Scalable**: Easy to add features without complex permission checks

