# CMC SmartCampus — Diagramme de classes

**Modèle domaine (TypeScript)** · Projet hackathon OFPPT

> Les interfaces ci-dessous correspondent à `src/types/index.ts` et aux services dans `src/lib/`.

---

## Vue globale

```mermaid
classDiagram
    direction TB

    class User {
        +string uid
        +Role role
        +string email
        +string displayName
        +string poleId
        +string groupeId
        +string filiereId
        +string cef
        +AnneeFormation anneeFormation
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

    class Session {
        +string id
        +string moduleId
        +string formateurId
        +string groupeId
        +Date dateTime
        +SessionType type
        +string salle
        +number duration
    }

    class Presence {
        +string stagiaireId
        +string sessionId
        +string status
        +string method
        +Date timestamp
    }

    class ModuleGrade {
        +string stagiaireId
        +string moduleCode
        +number cc1
        +number cc2
        +number cc3
        +number efm
        +number moyenneModule
        +boolean published
        +string academicYear
    }

    class CoursFile {
        +string id
        +string classId
        +string groupeCode
        +string moduleId
        +CoursResourceType type
        +string name
        +string content
        +string url
        +Date uploadDate
    }

    class Demande {
        +string id
        +string stagiaireId
        +string type
        +string message
        +string status
        +GradeReclamationMeta gradeReclamation
    }

    class LostItem {
        +string id
        +string stagiaireId
        +string description
        +string status
    }

    class Terrain {
        +string id
        +string name
        +number capacity
        +boolean available
    }

    class Reservation {
        +string stagiaireId
        +string terrainId
        +Date date
        +string slot
        +string status
    }

    class Evenement {
        +string id
        +string title
        +Date date
        +string description
        +string location
    }

    Pole "1" --> "*" Filiere : contient
    Filiere "1" --> "*" Groupe : contient
    Groupe "1" --> "*" User : stagiaires
    Module "1" --> "*" Session : planifie
    Groupe "1" --> "*" Session : suit
    User "1" --> "*" Session : anime
    Session "1" --> "*" Presence : genere
    User "1" --> "*" Presence : a
    User "1" --> "*" ModuleGrade : recoit
    Module "1" --> "*" ModuleGrade : concerne
    Groupe "1" --> "*" CoursFile : publie
    Module "1" --> "*" CoursFile : classe
    User "1" --> "*" Demande : depose
    User "1" --> "*" LostItem : signale
    Terrain "1" --> "*" Reservation : reserve
    User "1" --> "*" Reservation : fait
    Pole "1" --> "*" Evenement : organise
    Demande *-- GradeReclamationMeta : contient
```

---

## Énumérations & types

```mermaid
classDiagram
    class Role {
        <<enumeration>>
        stagiaire
        formateur
        admin
        chefpole
        gestionnaire
    }

    class SessionType {
        <<enumeration>>
        présentiel
        online
        langues
    }

    class CoursResourceType {
        <<enumeration>>
        cours
        tp
        announcement
    }

    class ReclamationTarget {
        <<enumeration>>
        cc1
        cc2
        cc3
        efm
        moyenne_controles
        moyenne_module
        autre
    }

    User --> Role
    Session --> SessionType
    CoursFile --> CoursResourceType
```

---

## Réclamations notes (composition)

```mermaid
classDiagram
    class Demande {
        +string id
        +string stagiaireId
        +string type
        +string status
        +GradeReclamationMeta gradeReclamation
    }

    class GradeReclamationMeta {
        +string gradeId
        +string moduleCode
        +ReclamationTarget target
        +GradeReclamationSnapshot snapshot
    }

    class GradeReclamationSnapshot {
        +string cc1
        +string cc2
        +string cc3
        +string efm
        +string moyenneControles
        +string moyenneModule
    }

    Demande *-- GradeReclamationMeta
    GradeReclamationMeta *-- GradeReclamationSnapshot
```

---

## Couche services (application)

```mermaid
classDiagram
    direction LR

    class AuthService {
        +login(email, password, role)
        +logout()
        +getCurrentUser()
    }

    class FirestoreRepository {
        +getCollection(name)
        +onSnapshot(query)
        +addDocument()
    }

    class ClassResourcesService {
        +getResourcesForClass(classId)
        +addClassResource(resource)
        +getUnreadCountForModule()
    }

    class PresenceSessionService {
        +getPresenceSessions()
        +getStagiairesForSession(session)
    }

    class GradesService {
        +importExcel()
        +computeMoyennes()
        +publishGrades()
    }

    class FaceRecognitionService {
        +recognizeFromCamera()
    }

    AuthService ..> User : authentifie
    FirestoreRepository ..> Session : persiste
    FirestoreRepository ..> ModuleGrade : persiste
    ClassResourcesService ..> CoursFile : gère
    PresenceSessionService ..> Session : utilise
    PresenceSessionService ..> Presence : crée
    GradesService ..> ModuleGrade : gère
    FaceRecognitionService ..> Presence : marque présent
```

| Service | Fichier(s) |
|---------|------------|
| `AuthService` | `hooks/useAuth.ts`, `store/authStore.ts` |
| `FirestoreRepository` | `hooks/useFirestore.ts`, `lib/firebase.ts` |
| `ClassResourcesService` | `lib/classResources.ts`, `hooks/useClassResources.ts` |
| `PresenceSessionService` | `lib/presenceSessions.ts` |
| `GradesService` | `lib/grades.ts`, `lib/excelGrades.ts`, `lib/moduleGrades.ts` |
| `FaceRecognitionService` | `lib/faceRecognition.ts` |

---

## Classe métier UI — Formateur (démo)

```mermaid
classDiagram
    class FormateurClass {
        +string id
        +string code
        +string title
        +string filiere
        +string color
        +number stagiaireCount
        +number presenceRate
        +ClassStagiaire[] stagiaires
    }

    class ClassStagiaire {
        +string id
        +string name
        +string email
        +number presentRate
        +number absences
    }

    FormateurClass "1" --> "*" ClassStagiaire : contient
```

> Défini dans `lib/formateurClasses.ts` (données démo Google Classroom).

---

## Légende

| Symbole | Signification |
|---------|---------------|
| `1` → `*` | Un vers plusieurs |
| `*--` | Composition (objet embarqué) |
| `..>` | Dépendance (service utilise entité) |
| `<<enumeration>>` | Type énuméré |

---

[Voir modélisation BDD](./modele-base-de-donnees.md) · [Architecture](./architecture-projet.md)
