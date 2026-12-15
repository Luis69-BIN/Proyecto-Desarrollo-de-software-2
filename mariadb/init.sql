-- ---------------------------------------------------------------------------
-- Reservas Choquequirao - inicialización de MariaDB 11
--
-- Este script se ejecuta UNA sola vez, la primera vez que se crea el volumen
-- de datos (docker-entrypoint-initdb.d).
--
-- El entrypoint de la imagen ya crea:
--   * base de datos : $MARIADB_DATABASE  (por defecto `choquequirao`)
--   * usuario       : $MARIADB_USER      (por defecto `choquequirao`)
--   * password      : $MARIADB_PASSWORD
--
-- Aquí se crea el esquema exclusivo de Keycloak dentro de la misma instancia
-- y se otorgan permisos al usuario de la aplicación (Keycloak lo reutiliza).
-- ---------------------------------------------------------------------------

CREATE DATABASE IF NOT EXISTS `keycloak`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

-- Si cambias MARIADB_USER en .env, ajusta también este GRANT.
GRANT ALL PRIVILEGES ON `keycloak`.* TO 'choquequirao'@'%';

FLUSH PRIVILEGES;
