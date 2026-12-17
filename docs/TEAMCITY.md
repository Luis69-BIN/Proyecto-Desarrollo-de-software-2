# TeamCity: CI/CD de Reservas Choquequirao

Guía completa de la implementación de **integración y entrega continua (CI/CD)**
con **TeamCity** para este proyecto, pensada para la rúbrica:

| Criterio | Puntos | Dónde se demuestra |
|---|---|---|
| Backend | 5 | Build configuration `BackendCI` (`.teamcity/settings.kts`) |
| Frontend | 5 | Build configuration `FrontendCI` (`.teamcity/settings.kts`) |
| Explicación de toda la implementación en TeamCity | 10 | Este documento + demo en la UI de TeamCity |

---

## 1. ¿Qué es TeamCity y por qué se usa?

**TeamCity** (JetBrains) es un servidor de **integración y entrega continua**:
cada vez que alguien sube cambios al repositorio, TeamCity detecta el commit,
compila, ejecuta las pruebas, guarda los reportes y avisa si algo se rompió.

### Glosario mínimo (lo que te van a preguntar)

| Concepto | Qué es en este proyecto |
|---|---|
| **TeamCity Server** | Aplicación web central. Guarda configuración, historial, resultados, usuarios. Corre en `http://localhost:8111`. |
| **Build Agent** | Máquina/proceso que **ejecuta** los builds. El servidor solo los reparte; el agente tiene el JDK, Maven, Node, etc. Puede haber varios agentes en paralelo. |
| **Project** | Agrupación lógica: aquí, `Reservas Choquequirao`. Contiene las build configurations. |
| **VCS Root** | La conexión al repositorio Git (URL, rama, credenciales). Se configura en la UI y el DSL la reutiliza con `DslContext.settingsRoot`. |
| **Build Configuration (buildType)** | Un “pipeline” concreto: pasos, disparadores, artefactos y dependencias. Tenemos `BackendCI`, `FrontendCI` y `CICompleto`. |
| **Build Step** | Una tarea dentro de una build configuration: por ejemplo `npm ci`, `mvn clean verify` o `ng build`. |
| **Trigger** | Regla que encola una build automáticamente. Usamos **VCS Trigger**: un push a `main` dispara los builds. |
| **Artifact** | Archivo que produce un build y guarda el servidor: reporte JaCoCo, `lcov.info`, JAR, `dist/` de Angular, etc. |
| **Snapshot dependency** | Dependencia entre builds que garantiza que la build hija use exactamente las mismas revisiones del repositorio que la build padre. |
| **Composite build** | Build que no ejecuta pasos: solo agrupa y espera a otras builds. Nuestro `CICompleto` es el semáforo único del proyecto. |
| **Versioned Settings** | Guardar la configuración de TeamCity **como código** (Kotlin DSL) en el repositorio. Es lo que hace `.teamcity/settings.kts`. |
| **Build queue** | Cola de builds esperando un agente libre. |
| **Changes** | Commits que TeamCity detecta y asocia a cada build. |

> Idea clave para la sustentación: el servidor **decide y muestra**, el agente
> **ejecuta**, y la configuración vive en el repositorio (**configuration as code**).

---

## 2. Lo que está implementado en este repositorio

```text
Proyecto del curso/
├── .teamcity/
│   └── settings.kts              # Pipeline completa en Kotlin DSL
├── teamcity/
│   ├── docker-compose.yml        # TeamCity Server + Agent
│   └── agent/
│       └── Dockerfile            # Agente con JDK 21 + Maven + Node 24
└── docs/
    └── TEAMCITY.md               # Este documento
```

### Pipeline (diagrama)

```mermaid
flowchart LR
    P[Push a main] --> T[VCS Trigger]
    T --> B[BackendCI<br/>mvn clean verify]
    T --> F[FrontendCI<br/>npm ci → test:coverage → build]
    B --> A1[(Artefactos:<br/>Surefire, JaCoCo, JAR)]
    F --> A2[(Artefactos:<br/>coverage lcov, dist)]
    B --> C[CICompleto<br/>build compuesta]
    F --> C
```

`BackendCI` y `FrontendCI` pueden correr **en paralelo** si hay dos agentes
disponibles; con un solo agente se ejecutan en secuencia. `CICompleto` solo
termina cuando ambas terminan bien.

---

## 3. Levantar TeamCity (Docker)

### Requisitos

- Docker Desktop instalado y **corriendo**.
- 8 GB de RAM libres recomendados para el servidor.
- El proyecto subido a un repositorio remoto (GitHub/GitLab/Bitbucket):
  TeamCity descarga el código de allí, no del disco local.

### Arranque

```bash
cd teamcity
docker compose up -d --build
```

- Primera vez: descarga las imágenes (~2 GB) y construye el agente.
- Espera uno o dos minutos y abre:

```text
http://localhost:8111
```

### Asistente de primera ejecución

1. **Database**: deja la base interna (HSQLDB) que trae por defecto.
2. **License**: elige **TeamCity Professional** (gratis: hasta 3 agentes y
   100 build configurations).
3. Crea la **cuenta de administrador** (usuario y contraseña propios).

Para ver logs o detener:

```bash
docker compose ps
docker compose logs -f teamcity-server
docker compose logs -f teamcity-agent
docker compose down          # conserva datos en volúmenes
docker compose down -v       # borra TODO (reinicio total)
```

Datos persistentes en volúmenes: `teamcity-server-datadir`,
`teamcity-server-logs`, `teamcity-agent-conf`.

---

## 4. Conectar el repositorio y activar Versioned Settings

### Paso 0: subir el proyecto

```bash
git add .
git commit -m "ci(teamcity): pipeline backend, frontend y build compuesta"
git push origin main
```

### Paso 1: crear el proyecto en TeamCity

En la UI:

1. **Projects → Create Project**.
2. Ponle nombre `Reservas Choquequirao` y guárdalo.
3. **Project Settings → VCS Roots → Create VCS root**:
   - Type: **Git**.
   - Name: `Proyecto del curso`.
   - Fetch URL: la URL de tu repositorio (GitHub/GitLab/Bitbucket).
   - Default branch: `refs/heads/main`.
   - Test connection → **Save**.

> Si el repositorio es privado, configura credenciales (token HTTPS o clave
> SSH) en el VCS root. Para la demo, lo más simple es un repositorio público.

### Paso 2: activar Versioned Settings

1. **Project Settings → Versioned Settings**.
2. Marca **Enable versioned settings**.
3. Settings format: **Kotlin**.
4. Modo: **Use settings from VCS**.
5. Settings VCS root: el que acabas de crear.
6. **Apply**.

TeamCity lee `.teamcity/settings.kts`, lo compila y crea automáticamente
las builds `BackendCI`, `FrontendCI`, `CICompleto` y sus triggers. Las builds
reutilizan el mismo VCS root mediante `DslContext.settingsRoot`, así que no hay
que duplicar la URL ni las credenciales en el código.

> A partir de aquí la UI de configuración es de **solo lectura**: los cambios se
> hacen en `settings.kts`, se hace commit y push, y TeamCity los aplica solo
> (puede tardar hasta un minuto). Eso es *configuration as code*.

---

## 5. Autorizar el agente

1. **Agents → Unauthorized**.
2. Selecciona `choquequirao-agent` → **Authorize**.
3. Espera el estado **Connected** y verifica que tenga JDK 21, Maven y Node 24.

El agente del `docker-compose.yml` ya viene preparado: la imagen oficial
`-linux-sudo` trae JDK 21, Git y Docker CLI; el `Dockerfile` añade Maven y
Node.js 24.

---

## 6. Ejecutar y leer los resultados

- Botón **Run** en cualquier build configuration.
- Pestañas de cada build:
  - **Overview**: estado, duración, historial.
  - **Build log**: salida completa de Maven/npm.
  - **Tests**: cada test leído desde los XML de Surefire (backend).
  - **Artifacts**: `backend/jacoco`, `backend/test-reports`, JAR,
    `frontend/coverage`, `frontend/dist`.
  - **Changes**: commits incluidos.
  - **Dependencies**: qué builds previas usó (para `CICompleto`).
- **Queue**: builds esperando agente.

`CICompleto` se lanza manualmente (botón Run) y dispara sus dependencias si no
están ya encoladas:

```text
CICompleto (composite)
 ├── snapshot: BackendCI
 └── snapshot: FrontendCI
```

---

## 7. Qué hace cada build configuration

### `BackendCI` (5 puntos de Backend)

| Elemento | Valor |
|---|---|
| Trigger | Push a `main` |
| Step | `cd backend && mvn -B clean verify` |
| Qué ejecuta | Compila, corre los 127 tests (JUnit 5 + Mockito) y genera JaCoCo |
| Artefactos | `backend/target/surefire-reports/**`, `backend/target/site/jacoco/**`, `backend/target/*.jar` |
| Test reporting | Build feature **XML Report Processing** (JUnit) sobre `TEST-*.xml` |

### `FrontendCI` (5 puntos de Frontend)

| Elemento | Valor |
|---|---|
| Trigger | Push a `main` |
| Step 1 | `cd frontend && npm ci` |
| Step 2 | `cd frontend && npm run test:coverage -- --watch=false` |
| Step 3 | `cd frontend && npm run build` |
| Artefactos | `frontend/coverage/**`, `frontend/dist/**` |

> `--watch=false` es importante: sin él, el runner de tests se queda esperando
> cambios y el build nunca termina.

### `CICompleto` (integración)

Build compuesta con dependencias snapshot a `BackendCI` y `FrontendCI`.
Si cualquiera falla, la compuesta queda roja (`FAIL_TO_START` en la dependencia).
Es el estado único que se muestra para todo el proyecto.

---

## 8. Cómo modificar la pipeline

Todo se edita en `.teamcity/settings.kts`:

| Quiero… | Cambio |
|---|---|
| Otro repositorio | Editar el VCS root del proyecto en la UI (Project Settings → VCS Roots) |
| Otra rama | Rama por defecto del VCS root y `branchFilter` del trigger en el DSL |
| Nuevo paso en backend | Añadir otro bloque `script { ... }` dentro de `steps { }` |
| Nuevo artefacto | Una línea más en `artifactRules` |
| Nueva build | `object MiBuild : BuildType({ ... })` y `buildType(MiBuild)` dentro de `project { }` |
| Quitar el trigger | Eliminar el bloque `triggers { vcs { ... } }` |

Ejemplo: añadir un paso de SonarQube al backend (si el agente tiene
`sonar-scanner` y el servidor SonarQube de `docker-compose.yml` está arriba):

```kotlin
script {
    name = "SonarQube"
    scriptContent = "cd backend && sonar-scanner " +
        "-Dsonar.host.url=http://host.docker.internal:9000"
}
```

Después: commit y push. TeamCity aplica los cambios automáticamente.

### Validar el DSL localmente

Cuando TeamCity aplica la configuración, también versiona un `.teamcity/pom.xml`.
Con él puedes generar los XML de configuración sin levantar el servidor:

```bash
mvn -f .teamcity/pom.xml teamcity-configs:generate
```

El resultado queda en `.teamcity/target/generated-configs` (ignorado por Git).
También puedes usar **View as code** en la UI de TeamCity para ver el DSL de
cualquier pantalla de configuración.

---

## 9. Problemas comunes

| Síntoma | Causa / solución |
|---|---|
| `No compatible agents` | El agente no está autorizado o le faltan herramientas. Agents → Authorize; revisar requisitos. |
| `mvn: command not found` | Falta Maven en el agente (el Dockerfile lo instala). |
| `npm: command not found` | Falta Node en el agente (el Dockerfile lo instala). |
| Tests de frontend nunca terminan | Falta `--watch=false`. |
| `Cannot find revision` / error de VCS | URL mal escrita en el VCS root, repo privado sin credenciales o rama inexistente (`main` vs `master`). |
| Health report “change configs version” | La versión de `settings.kts` no coincide con el servidor. Ajusta `version = "..."`. |
| UI de proyecto bloqueada | Es normal con Versioned Settings: edita el DSL y haz push. |
| Servidor lento o sin memoria | `TEAMCITY_SERVER_MEM_OPTS=-Xmx2g` en el compose y más RAM en Docker Desktop. |
| El agente no conecta | Verifica `SERVER_URL=http://teamcity-server:8111` y que ambos contenedores estén en la misma red de Compose. |
| Cambios no aparecen | Espera el intervalo de chequeo o usa **Check for changes** en el proyecto. |

---

## 10. Guion de sustentación (explicación: 10 puntos)

Duración sugerida: 6–8 minutos.

### 1. Introducción (30 s)

> “Este proyecto usa TeamCity para CI/CD. TeamCity tiene un **servidor** que
> coordina y guarda resultados, y **agentes** que ejecutan los builds. La
> configuración no se hace a mano en la web: está versionada como código en
> `.teamcity/settings.kts` con Kotlin DSL (**configuration as code**).”

### 2. Mostrar el DSL (1–2 min)

Abrir `.teamcity/settings.kts` y señalar:

- `version = "2026.1"` (formato de settings).
- `vcs { root(DslContext.settingsRoot) }` → reutiliza el VCS root de la configuración.
- `project { ... }` → registra las tres builds.
- `BackendCI` → `script` con `mvn clean verify`, artefactos y `xmlReport`.
- `FrontendCI` → tres pasos (`npm ci`, tests con cobertura, `ng build`).
- `CICompleto` → `Type.COMPOSITE` + `snapshot` dependencies.
- Triggers VCS.

### 3. Mostrar la UI (2 min)

1. **Projects → Reservas Choquequirao**: se ven las tres builds.
2. **VCS Root**: rama `main`, URL.
3. **Agents**: agente autorizado y conectado.
4. **Versioned Settings**: habilitado en Kotlin (explica que la UI es de
   solo lectura y que el repo manda).

### 4. Correr el backend (1–2 min)

> “`BackendCI` compila el API Spring Boot y corre los 127 tests. Maven genera el
> reporte JaCoCo; TeamCity lo guarda como artefacto y además lee los XML de
> Surefire para mostrar la pestaña Tests.”

Mostrar: build verde → pestaña **Tests** → **Artifacts** (JaCoCo, JAR).

### 5. Correr el frontend (1–2 min)

> “`FrontendCI` instala dependencias con `npm ci`, corre los tests de Angular
> con cobertura `lcov` y compila la SPA. Los artefactos son el coverage y el
> `dist`.”

Mostrar: pasos en verde → artefactos → log del `ng build`.

### 6. Integración (1 min)

> “`CICompleto` es una build compuesta: no tiene pasos propios, solo depende en
> snapshot de backend y frontend. Así un solo estado resume todo el pipeline y
> las builds hijas usan la misma revisión del repositorio.”

Lanzar `CICompleto` y mostrar el grafo de dependencias.

### 7. Demostración de fallo (opcional, suma puntos)

En una rama, romper un test a propósito y hacer push:

> “El trigger VCS detecta el cambio, la build queda roja, TeamCity muestra el
> test que falló y el commit responsable. Eso es lo que evita que llegue código
> roto a main.”

Luego revertir.

### 8. Cierre (30 s)

> “Resumiendo: el pipeline está versionado, se dispara solo con cada push, corre
> backend y frontend en paralelo cuando hay agentes, publica evidencia (tests,
> cobertura, artefactos) y una build compuesta resume el estado del proyecto.”

---

## 11. Preguntas probables (con respuesta corta)

- **¿Diferencia entre servidor y agente?** El servidor configura, encola y
  guarda; el agente ejecuta los pasos del build.
- **¿Qué es un VCS root?** La conexión a Git (URL, rama, credenciales).
- **¿Qué dispara un build?** El VCS Trigger al detectar un push en `main`.
- **¿Qué es un artefacto?** Un archivo que el build produce y TeamCity conserva
  (cobertura, JAR, dist).
- **¿Qué es Versioned Settings?** La configuración de TeamCity guardada en el
  repo como Kotlin DSL, con la UI en solo lectura.
- **¿Qué ventaja tiene?** Reproducible, revisable en pull requests, con
  historial y rollback igual que el código.
- **¿Qué pasa si falla el backend en `CICompleto`?** La compuesta no arranca
  (`FAIL_TO_START`) y queda roja; el frontend puede seguir su curso.
- **¿Se puede escalar?** Sí: más agentes autorizados = más builds en paralelo.
- **¿Cómo se despliega?** Se añadiría otra build configuration con un paso de
  `docker compose up -d --build` o `scp` al servidor; hoy el pipeline llega
  hasta build y evidencia de calidad.
- **¿Diferencia con GitHub Actions?** Mismo concepto de CI/CD; TeamCity aporta
  servidor propio, UI de resultados, agentes configurables y DSL Kotlin. GitHub
  Actions usa YAML y runners de GitHub.

---

## 12. Checklist antes de la demo

- [ ] Docker Desktop corriendo y `docker compose up -d --build` en `teamcity/`.
- [ ] `http://localhost:8111` responde y hay cuenta de admin.
- [ ] Proyecto creado, VCS root conectado y Versioned Settings activo en Kotlin.
- [ ] Agente autorizado y conectado.
- [ ] `BackendCI` verde (tests + JaCoCo + JAR en artefactos).
- [ ] `FrontendCI` verde (coverage + dist en artefactos).
- [ ] `CICompleto` verde y dependencias visibles.
- [ ] (Opcional) Rama con un test roto para mostrar el fallo.
- [ ] Este documento abierto para responder preguntas.
