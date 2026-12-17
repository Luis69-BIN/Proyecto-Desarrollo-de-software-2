/*
 * Configuración de TeamCity como código (Kotlin DSL) para Reservas Choquequirao.
 *
 * Este archivo se importa automáticamente cuando en TeamCity se activa
 * "Versioned Settings" sobre el repositorio del proyecto.
 *
 * IMPORTANTE antes de usarlo:
 *   1. Configura el VCS root del proyecto en TeamCity (URL del repositorio).
 *   2. El agente debe tener JDK 21, Maven y Node 24 (ver docs/TEAMCITY.md).
 */
import jetbrains.buildServer.configs.kotlin.*
import jetbrains.buildServer.configs.kotlin.buildFeatures.XmlReport
import jetbrains.buildServer.configs.kotlin.buildFeatures.xmlReport
import jetbrains.buildServer.configs.kotlin.buildSteps.script
import jetbrains.buildServer.configs.kotlin.triggers.vcs

// Versión del formato de settings. Si tu servidor es más antiguo, bájala
// (TeamCity muestra un health report con la versión recomendada).
version = "2026.1"

project {
    // Parámetros visibles en todas las builds del proyecto.
    params {
        // Evita que npm descargue de más en cada build.
        param("env.NPM_CONFIG_FUND", "false")
        param("env.NPM_CONFIG_AUDIT", "false")
    }

    buildType(BackendCI)
    buildType(FrontendCI)
    buildType(CICompleto)
}

/**
 * VCS Root: se reutiliza el mismo VCS root configurado en TeamCity para
 * "Versioned Settings" (DslContext.settingsRoot). Así las builds y la
 * configuración descargan siempre del mismo repositorio y con las mismas
 * credenciales, sin duplicar la URL en el código.
 */

/**
 * BACKEND (5 puntos): compila Spring Boot, ejecuta los 127 tests JUnit 5 +
 * Mockito y genera el reporte de cobertura JaCoCo (> 80 %).
 */
object BackendCI : BuildType({
    name = "Backend · Build, tests y cobertura"
    description = "Maven clean verify sobre backend/: JUnit 5 + Mockito + JaCoCo."

    vcs {
        root(DslContext.settingsRoot)
    }

    steps {
        script {
            name = "Maven clean verify"
            scriptContent = "cd backend && mvn -B clean verify"
        }
    }

    // Se publican como artefactos para revisarlos desde la UI de TeamCity.
    artifactRules = """
        backend/target/surefire-reports/** => backend/test-reports
        backend/target/site/jacoco/** => backend/jacoco
        backend/target/*.jar => backend/app
    """.trimIndent()

    features {
        // TeamCity lee los XML de Surefire y muestra cada test en la pestaña "Tests".
        xmlReport {
            reportType = XmlReport.XmlReportType.JUNIT
            rules = "backend/target/surefire-reports/TEST-*.xml"
        }
    }

    triggers {
        // Nueva build por cada push a main.
        vcs {
            branchFilter = "+:main"
        }
    }
})

/**
 * FRONTEND (5 puntos): instala dependencias, ejecuta los tests de Angular con
 * cobertura lcov y compila la SPA en modo producción.
 */
object FrontendCI : BuildType({
    name = "Frontend · Tests y build Angular"
    description = "npm ci + tests con cobertura + ng build sobre frontend/."

    vcs {
        root(DslContext.settingsRoot)
    }

    steps {
        script {
            name = "npm ci"
            scriptContent = "cd frontend && npm ci"
        }
        script {
            name = "Tests + cobertura (lcov)"
            // --watch=false evita que el runner quede esperando cambios.
            scriptContent = "cd frontend && npm run test:coverage -- --watch=false"
        }
        script {
            name = "Build de producción"
            scriptContent = "cd frontend && npm run build"
        }
    }

    artifactRules = """
        frontend/coverage/** => frontend/coverage
        frontend/dist/** => frontend/dist
    """.trimIndent()

    triggers {
        vcs {
            branchFilter = "+:main"
        }
    }
})

/**
 * Build compuesta: no ejecuta pasos propios, solo espera a Backend y Frontend.
 * Se lanza manualmente (botón "Run") y sirve como semáforo único del proyecto.
 */
object CICompleto : BuildType({
    name = "CI completo · Backend + Frontend"
    description = "Compuesta: depende de BackendCI y FrontendCI."

    type = Type.COMPOSITE

    dependencies {
        snapshot(BackendCI) {
            onDependencyFailure = FailureAction.FAIL_TO_START
        }
        snapshot(FrontendCI) {
            onDependencyFailure = FailureAction.FAIL_TO_START
        }
    }
})
