# Agente de TeamCity preparado para construir este proyecto.
#
# La imagen oficial "jetbrains/teamcity-agent" (variante -sudo) ya trae:
#   - JDK 21 (Amazon Corretto)  -> backend Spring Boot
#   - Git                       -> checkout del repositorio
#   - Docker CLI                -> opcional
#
# Aquí añadimos lo que falta: Maven (backend) y Node.js 24 + npm (frontend).
FROM jetbrains/teamcity-agent:2026.3.1-linux-sudo

USER root

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        ca-certificates \
        curl \
        gnupg \
        maven \
    && curl -fsSL https://deb.nodesource.com/setup_24.x | bash - \
    && apt-get install -y --no-install-recommends nodejs \
    && rm -rf /var/lib/apt/lists/*

# Verificación en tiempo de build: si algo falta, la imagen no compila.
RUN java -version \
    && mvn -version \
    && node --version \
    && npm --version

# El agente oficial corre como el usuario buildagent.
USER buildagent
