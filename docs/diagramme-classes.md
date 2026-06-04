# OFPPT SmartCampus — Diagramme des classes

Document de référence (vue domaine + services + UI).  
Stack : **React 19**, **TypeScript**, **Vite**, **Tailwind**, **Firebase/Firestore** (mode démo `localStorage`).

---

## 1. Architecture en couches

```mermaid
flowchart TB
  subgraph presentation [Présentation]
    Pages[Pages par rôle]
    Components[Composants UI]
    Hooks[Hooks React]
  end

  subgraph application [Application]
    Services[Services async]
    Lib[Lib métier]
    Stores[Zustand stores]
  end

  subgraph domain [Domaine]
    Types[types/index.ts]
    NotifTypes[types/notifications.ts]
    AttendanceTypes[types/attendance.ts]
  end

  subgraph data [Données]
    Firestore[(Firestore)]
    DemoData[demoData + demoStorage]
    LocalKeys[localStorage clés CMC]
  end

  Pages --> Hooks
  Hooks --> Services
  Hooks --> Lib
  Components --> Hooks
  Services --> Types
  Lib --> Types
  Services --> Firestore
  Lib --> DemoData
  Lib --> LocalKeys
  Stores --> Types
```

---

## 2. Modèle domaine — utilisateurs & organisation

```mermaid
classDiagram
  direction TB

  class Role {
    <<enumeration>>
    stagiaire
    formateur
    admin
    chefpole
    gestionnaire
  }

  class EstablishmentId {
    <<enumeration>>
    cmc
    ofppt
  }

  class User {
    +string uid
    +Role role
    +string displayName
    +string email
    +EstablishmentId establishmentId
    +string stagiaireId
    +string poleId
    +string groupeId
    +string filiereId
    +string cef
    +AnneeFormation anneeFormation
  }

  class EstablishmentConfig {
    +EstablishmentId id
    +string appName
    +Role[] roles
    +EstablishmentFeatures features
  }

  class Pole {
    +string id
    +string name
    +string color
    +string chefId
  }

  class Filiere {
    +string id
    +string name
    +string poleId
  }

  class Groupe {
    +string id
    +string name
    +string filiereId
    +string poleId
  }

  class Module {
    +string id
    +string name
    +string poleId
  }

  class StagiaireRef {
    +string id
    +string cef
    +string nom
    +string prenom
    +string groupeId
    +string poleId
    +AnneeFormation anneeFormation
  }

  User --> Role
  User --> EstablishmentId
  Groupe --> Filiere
  Filiere --> Pole
  StagiaireRef --> Groupe
```

---

## 3. Modèle domaine — présence & séances

```mermaid
classDiagram
  direction TB

  class SessionType {
    <<enumeration>>
    présentiel
    online
    langues
  }

  class Session {
    +string id
    +string moduleId
    +string formateurId
    +string groupeId
    +string salle
    +Date dateTime
    +number duration
    +SessionType type
    +string code4digit
    +string poleId
  }

  class Presence {
    +string id
    +string stagiaireId
    +string sessionId
    +string status
    +string method
    +Date timestamp
  }

  class Student {
    +string id
    +string nom
    +string prenom
    +string groupe
    +string email
    +number[] embedding
    +number totalAbsences
    +number absencesNonJustifiees
  }

  class FaceMatchResult {
    +string studentId
    +string name
    +number confidence
  }

  class SessionConfirmRow {
    +string stagiaireId
    +string status
    +string method
  }

  class AttendanceHistoryRow {
    +string presenceId
    +string stagiaireId
    +string sessionId
    +Date sessionDate
    +string justificationStatus
  }

  class Justification {
    +string id
    +string stagiaireId
    +string sessionId
    +string presenceId
    +string fileURL
    +JustificationStatus status
    +Date createdAt
  }

  Session --> Module : moduleId
  Session --> Groupe : groupeId
  Presence --> Session
  Presence --> Student : stagiaireId
  Justification --> Presence
  AttendanceHistoryRow --> Presence
```

---

## 4. Modèle domaine — notes, demandes, cours

```mermaid
classDiagram
  direction TB

  class ModuleGrade {
    +string cef
    +string stagiaireId
    +string moduleId
    +string moduleCode
    +number cc1
    +number cc2
    +number cc3
    +number efm
    +number moyenneModule
    +boolean published
    +string formateurId
  }

  class GradeReclamationMeta {
    +string gradeId
    +ReclamationTarget target
    +GradeReclamationSnapshot snapshot
  }

  class Demande {
    +string id
    +string stagiaireId
    +string type
    +string message
    +DemandeStatus status
    +string gestionnaireReply
    +GradeReclamationMeta gradeReclamation
  }

  class CoursResourceType {
    <<enumeration>>
    cours
    tp
    announcement
  }

  class CoursFile {
    +string id
    +string classId
    +string groupeCode
    +string moduleId
    +CoursResourceType type
    +string name
    +string content
    +Date uploadDate
    +string url
  }

  class StagiaireModule {
    +string id
    +string classId
    +string name
    +string shortLabel
    +string color
  }

  class FormateurClass {
    +string id
    +string code
    +string title
    +ClassStagiaire[] stagiaires
    +number presenceRate
  }

  class PoleFormateurAssignment {
    +string id
    +string formateurId
    +string groupeId
    +string[] moduleIds
  }

  Demande --> GradeReclamationMeta : optionnel
  Demande --> StagiaireRef : stagiaireId
  ModuleGrade --> Module
  CoursFile --> StagiaireModule : moduleId
  PoleFormateurAssignment --> Groupe
  PoleFormateurAssignment --> Module
  FormateurClass --> ClassStagiaire
```

---

## 5. Modèle domaine — EDT (emploi du temps)

```mermaid
classDiagram
  direction TB

  class EdtScheduleStatus {
    <<enumeration>>
    draft
    published
  }

  class EdtCsvRow {
    +string filiereCode
    +string groupeCode
    +string jour
    +string creneau
    +string module
    +string formateur
    +string salle
  }

  class EdtScheduleBlock {
    +string id
    +number day
    +number startCol
    +number endCol
    +string module
    +string formateur
    +string salle
    +boolean manual
  }

  class EdtScheduleRecord {
    +string id
    +string poleId
    +string groupeId
    +string weekStart
    +EdtScheduleBlock[] blocks
    +EdtScheduleStatus status
    +Date publishedAt
  }

  class FormateurEdtClassView {
    +string groupeId
    +string groupeCode
    +EdtScheduleRecord schedule
  }

  EdtScheduleRecord *-- EdtScheduleBlock
  EdtScheduleRecord --> Groupe
  importEdtFromCsvRows ..> EdtCsvRow : utilise
```

---

## 6. Modèle domaine — notifications & campus

```mermaid
classDiagram
  direction TB

  class NotificationType {
    <<enumeration>>
    ABSENCE
    WARNING
    CONVOCATION
    JUSTIFICATION_PENDING
    JUSTIFICATION_APPROVED
    JUSTIFICATION_REJECTED
    ATTESTATION_PROCESSING
    ATTESTATION_APPROVED
    ATTESTATION_REJECTED
  }

  class AppNotification {
    +string id
    +string userId
    +NotificationType type
    +string title
    +string message
    +boolean read
    +string linkTo
    +Date createdAt
  }

  class Terrain {
    +string id
    +string name
    +number capacity
    +string sport
  }

  class Reservation {
    +string stagiaireId
    +string terrainId
    +Date date
    +string slot
  }

  class Evenement {
    +string id
    +string title
    +Date date
    +string posterUrl
  }

  class LostItem {
    +string id
    +string stagiaireId
    +string description
    +string status
  }

  Reservation --> Terrain
  Reservation --> User : stagiaireId
```

---

## 7. Services (couche application)

```mermaid
classDiagram
  direction LR

  class notificationService {
    +createNotification()
    +fetchNotificationsForUser()
    +markNotificationRead()
    +markAllNotificationsRead()
  }

  class demandesService {
    +createDemande()
    +updateDemande()
    +getAttestationDemandes()
    +notifyAttestationStatusChange()
  }

  class sessionService {
    +fetchSessionById()
    +fetchTodaySessionsForFormateur()
    +resolveGroupeForSession()
  }

  class absenceWorkflowService {
    +confirmSessionAttendance()
    +fetchPresencesForStagiaire()
  }

  class justificationService {
    +submitJustification()
    +fetchPendingJustifications()
    +reviewJustification()
  }

  class attendanceService {
    +fetchStudentsByGroupe()
    +saveSessionAttendance()
    +saveStudentEmbedding()
  }

  class absenceHistoryService {
    +fetchAttendanceHistory()
    +fetchStudentAbsenceSummaries()
  }

  class edtScheduleService {
    +importEdtFromCsvRows()
    +publishEdtForWeek()
    +getScheduleForGroupe()
    +updateChefEdtBlock()
  }

  class moduleGradesService {
    +publishGrades()
    +importGradesFromExcel()
  }

  demandesService --> notificationService : attestation
  justificationService --> notificationService
  absenceWorkflowService --> notificationService
  reviewJustification --> absenceHistoryService
  confirmSessionAttendance --> attendanceService
```

---

## 8. Bibliothèques métier (lib)

```mermaid
classDiagram
  direction TB

  class demoData {
    +getDemoCollection()
    collections seed
  }

  class demoStorage {
    +loadJson()
    +saveJson()
    +loadStoredDemandes()
    +saveStoredDemandes()
  }

  class classResources {
    +getResourcesForClass()
    +getStagiaireClassId()
    +publishResource()
  }

  class formateurClasses {
    +getFormateurClasses()
    +getClassesForUploadPage()
    +FormateurClass
  }

  class chefPoleAssignments {
    +getAssignmentsForFormateur()
    +upsertAssignment()
    +ensureFormateurDemoAssignment()
  }

  class poleAssignmentsStorage {
    +loadPoleAssignments()
    +savePoleAssignments()
  }

  class stagiaireModules {
    +getModulesForClass()
    +StagiaireModule
  }

  class edtCatalog {
    +listEdtGroupes()
    +getGroupeById()
  }

  class edtStorage {
    +loadEdtSchedules()
    +saveEdtSchedules()
  }

  class establishments {
    +ESTABLISHMENTS
    +getEstablishment()
  }

  class formateurIdentity {
    +resolveFormateurAppId()
    +isFormateurDemoAccount()
  }

  chefPoleAssignments --> poleAssignmentsStorage
  formateurClasses --> chefPoleAssignments
  stagiaireModules --> chefPoleAssignments
  classResources --> demoData
  edtScheduleService --> edtStorage
  edtScheduleService --> edtCatalog
```

---

## 9. État global (stores Zustand)

```mermaid
classDiagram
  class AuthState {
    +User user
    +boolean loading
    +setUser()
    +logout()
  }

  class EstablishmentState {
    +EstablishmentId establishmentId
    +setEstablishment()
    +clearEstablishment()
  }

  class useAuthStore {
    <<store>>
  }

  class useEstablishmentStore {
    <<store>>
  }

  useAuthStore ..|> AuthState
  useEstablishmentStore ..|> EstablishmentState
  AuthState --> User
  EstablishmentState --> EstablishmentConfig
```

---

## 10. Hooks (façade UI → services)

| Hook | Rôle | Dépendances principales |
|------|------|-------------------------|
| `useAuth` | Login démo / Firebase, `User` | `authStore`, `authProfiles` |
| `useCollection` | Liste Firestore ou démo | `demoData`, `firebase` |
| `useNotifications` | Cloche notifications | `notificationService`, `stagiaireId` |
| `useClassResources` | Cours / TP / annonces | `classResources` |
| `useStagiaireGrades` | Notes publiées | `moduleGradesService` |
| `useFormateurNotesData` | Saisie notes formateur | `formateurNotes`, `moduleGrades` |
| `useFaceScan` / `useLiveFaceScan` | Scan présence | `faceApi`, `attendanceService` |
| `useEstablishmentNav` | Menu sidebar par rôle | `establishments`, `NavItem` |
| `useChefSundayEdtReminder` | Rappel EDT dimanche | `edtSundayReminder` |

---

## 11. Pages par rôle (composants racine)

```mermaid
flowchart LR
  subgraph stagiaire [Stagiaire]
    SD[DashboardPage]
    SE[EdtPage]
    SP[PresencePage]
    SN[NotesPage]
    SC[CoursPage]
    SDm[DemandesPage]
    ST[TerrainPage]
    SL[LostFoundPage]
  end

  subgraph formateur [Formateur]
    FD[DashboardPage]
    FCD[ClassDashboardPage]
    FPS[PresenceSessionPage]
    FN[NotesPage]
    FU[UploadCoursPage]
    FR[ReclamationsPage]
    FE[EdtPage]
  end

  subgraph chefpole [Chef de pôle]
    CD[DashboardPage]
    CE[EdtGestionPage]
    CA[AffectationsPage]
  end

  subgraph gestionnaire [Gestionnaire]
    GD[DashboardPage]
    GDm[DemandesPage]
    GJ[JustificationsPage]
    GH[AbsencesHistoryPage]
  end

  subgraph admin [Admin]
    AD[DashboardPage]
    ADm[DemandesPage]
    AE[EvenementsPage]
    AT[TerrainsPage]
  end

  AppShell --> stagiaire
  AppShell --> formateur
  AppShell --> chefpole
  AppShell --> gestionnaire
  AppShell --> admin
```

---

## 12. Composants transverses

```mermaid
classDiagram
  class AppShell {
    +Role role
    Sidebar
    Topbar
    Outlet
  }

  class Sidebar {
    +NavItem[] items
    badges attestations
  }

  class NotifBell {
    +useNotifications()
  }

  class DataTable {
    +columns
    +data
    +onRowClick
  }

  class EdtWeekView {
    +EdtScheduleBlock[] blocks
    +mode lecture ou édition
  }

  class ResourceTypeTabs {
    +CoursResourceType active
  }

  class PublicationTypePicker {
    +CoursResourceType value
  }

  class ClassSelectCard {
    +FormateurClass classroom
  }

  AppShell --> Sidebar
  AppShell --> NotifBell
  UploadCoursPage --> PublicationTypePicker
  UploadCoursPage --> ClassSelectCard
  CoursPage --> ResourceTypeTabs
  EdtGestionPage --> EdtWeekView
```

---

## 13. Collections Firestore / démo

| Collection `COLLECTIONS` | Type principal | Rôles consommateurs |
|--------------------------|----------------|---------------------|
| `users` | Profils | Auth |
| `poles`, `filieres`, `groupes`, `modules` | Organisation | EDT, affectations |
| `sessions` | `Session` | Formateur présence |
| `presences` | `Presence` | Stagiaire, gestionnaire |
| `moduleGrades` | `ModuleGrade` | Stagiaire, formateur |
| `demandes` | `Demande` | Stagiaire, formateur, gestionnaire, admin |
| `cours` | `CoursFile` | Stagiaire, formateur upload |
| `notifications` | `AppNotification` | Tous (cloche) |
| `justifications` | `Justification` | Gestionnaire |
| `terrains`, `reservations` | Terrain, réservation | Stagiaire, admin |
| `evenements` | `Evenement` | Stagiaire, admin |
| `lostItems` | `LostItem` | Stagiaire |
| `students`, `attendance` | `Student` (présence faciale) | Formateur scan |

**Stockage démo (`localStorage`)** : `cmc-auth`, `cmc-establishment`, `cmc-demandes-extra`, `cmc-notifications`, `cmc-class-resources`, `cmc-pole-assignments`, `cmc-edt-schedules`, `cmc-students-demo`, etc.

---

## 14. Flux métier clés (séquence)

### 14.1 Attestation acceptée → notification stagiaire

```mermaid
sequenceDiagram
  participant G as GestionnaireDemandesPage
  participant DS as demandesService
  participant NS as notificationService
  participant SB as NotifBell
  participant ST as Stagiaire

  G->>DS: updateDemande(id, closed, gestionnaireReply)
  DS->>DS: persistDemandeUpdate()
  DS->>NS: createNotification(ATTESTATION_APPROVED)
  NS-->>ST: localStorage / Firestore
  SB->>NS: fetchNotificationsForUser (event cmc-notifications-updated)
  ST->>SB: voit "Attestation acceptée"
```

### 14.2 Publication cours (formateur → stagiaire)

```mermaid
sequenceDiagram
  participant F as UploadCoursPage
  participant CR as classResources
  participant C as CoursPage

  F->>CR: publish(CoursFile)
  CR->>CR: demoData + localStorage merge
  C->>CR: getResourcesForClass(classId)
  C->>C: filtre par module + onglet cours/tp/annonce
```

### 14.3 Confirmation séance présence

```mermaid
sequenceDiagram
  participant F as PresenceSessionPage
  participant AW as absenceWorkflowService
  participant AS as attendanceService
  participant NS as notificationService

  F->>AW: confirmSessionAttendance(rows)
  AW->>AS: saveSessionAttendance()
  AW->>NS: createNotification ABSENCE (absents)
```

---

## 15. Établissements CMC vs OFPPT

| Aspect | CMC | OFPPT |
|--------|-----|-------|
| Rôles | stagiaire, formateur, admin, **chefpole**, gestionnaire | stagiaire, formateur, admin, gestionnaire |
| Features | terrains, fablab, lost&found, événements | événements seulement |
| EDT / affectations | `edtCatalog`, chef de pôle | `ofpptEdtCatalog` |
| Thème | palette CMC teal | palette OFPPT |

---

## 16. Fichiers types & points d’entrée

| Fichier | Contenu |
|---------|---------|
| `src/types/index.ts` | Entités métier principales |
| `src/types/notifications.ts` | `AppNotification`, `Justification` |
| `src/types/attendance.ts` | `Student`, reconnaissance faciale |
| `src/types/attendanceHistory.ts` | Historique absences gestionnaire |
| `src/main.tsx` | Bootstrap React |
| `src/router/index.tsx` | Routes + `ProtectedRoute` |
| `src/lib/firebase.ts` | `isDemoMode`, init Firebase |

---

## 17. Légende Mermaid

- `-->` association / dépendance  
- `*--` composition (contient)  
- `..>` utilisation (fonction ou module)  
- `<<enumeration>>` type union TypeScript  
- Les **services** et fonctions `lib/*` sont représentés comme classes utilitaires (pas de classes OO runtime — pattern fonctionnel TS).

---

*Généré pour le dépôt OFPPT_SmartCampus — reflète l’état du code frontend (domaine, services, rôles, EDT, notes, attestations, présence).*
