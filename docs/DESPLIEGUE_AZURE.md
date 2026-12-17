# Despliegue en la nube: Azure for Students

Guía para publicar **Reservas Choquequirao** (frontend + backend + Keycloak +
MariaDB) en una máquina virtual de Azure usando Docker Compose.

> Objetivo académico: que el docente y tus compañeros puedan abrir la
> aplicación desde un navegador con la IP pública de la VM.

---

## 1. Arquitectura del despliegue

```mermaid
flowchart LR
    U[Navegador<br/>http://IP] --> F[Nginx + Angular<br/>:80]
    F -->|/api| B[Spring Boot<br/>:8080]
    B -->|JDBC| M[(MariaDB<br/>solo red interna)]
    B -->|JWKS interno| K[Keycloak<br/>:8081]
    K -->|JDBC| M
    U -->|login| K
```

| Puerto público | Servicio | Para qué |
|---|---|---|
| 22 | SSH | Administrar la VM |
| 80 | Frontend | Aplicación Angular |
| 8080 | Backend | Swagger UI / API directa |
| 8081 | Keycloak | Login de la SPA |

MariaDB **no** se expone a Internet.

---

## 2. Requisitos

- Cuenta de **Azure for Students** activa ($100 de crédito sin tarjeta).
- Repositorio del proyecto en GitHub (público o con credenciales).
- Cliente SSH (Windows 10/11 lo trae: `ssh` en PowerShell).
- Tiempo estimado: 30–45 minutos.

---

## 3. Activar Azure for Students

1. Entra a <https://azure.microsoft.com/free/students>.
2. Regístrate con tu correo institucional (`@unamba.edu.pe`).
3. Verifica el correo y completa el registro.
4. En el portal (<https://portal.azure.com>) verás un saldo inicial de **$100**.
   No se pide tarjeta de crédito.

El crédito dura 12 meses y se renueva cada año mientras sigas siendo
estudiante.

---

## 4. Crear la máquina virtual

En <https://portal.azure.com>:

1. **Virtual machines → Create → Azure virtual machine**.
2. Pestaña **Basics**:

| Campo | Valor |
|---|---|
| Subscription | Azure for Students |
| Resource group | *Create new*: `rg-choquequirao` |
| Virtual machine name | `vm-choquequirao` |
| Region | la más cercana con `B2s` disponible (p. ej. East US o Brazil South) |
| Availability options | No infrastructure redundancy required |
| Image | **Ubuntu Server 24.04 LTS - x64 Gen2** |
| Size | **Standard_B2s** (2 vCPU, 4 GiB) |
| Authentication type | SSH public key |
| Username | `azureuser` |
| SSH public key source | Generate new key pair |
| Key pair name | `vm-choquequirao_key` |
| Inbound ports | SSH (22), HTTP (80) |

> Al crear la VM se descarga la clave privada `vm-choquequirao_key.pem`.
> **Guárdala**: es tu llave de acceso.

3. Pestaña **Disks**: Standard SSD, 30 GiB (lo mínimo).
4. Pestaña **Networking**: deja los valores por defecto (nueva VNet, NSG
   básico, IP pública nueva). Puedes poner un **DNS name label** para tener una
   URL estable, por ejemplo `reservas-demo` →
   `reservas-demo.eastus.cloudapp.azure.com`.
5. Pestaña **Advanced → Custom data → Cloud-init**: pega el contenido de
   [`deploy/azure/cloud-init.yaml`](../deploy/azure/cloud-init.yaml).
   Esto instala Docker y Git automáticamente al arrancar.
6. **Review + create → Create**.

Espera 1–2 minutos a que el despliegue termine y copia la **Public IP address**
de la página de la VM.

---

## 5. Abrir los puertos

La VM ya tiene 22 y 80. Faltan 8080 y 8081:

1. VM → **Networking → Add inbound port rule**.
2. Completa:

| Campo | Valor |
|---|---|
| Destination port ranges | `8080,8081` |
| Protocol | TCP |
| Source | Any |
| Action | Allow |
| Priority | `310` (cualquiera libre) |
| Name | `Allow-app-ports` |

> Ojo con la seguridad: esto deja Keycloak y la API visibles desde Internet.
> Es aceptable para una demo con usuarios de prueba; en un sistema real se
> usa HTTPS y reverse proxy.

---

## 6. Conectarse por SSH

En PowerShell (Windows):

```powershell
cd $HOME\Downloads

# Si Windows se queja de permisos de la clave:
icacls .\vm-choquequirao_key.pem /inheritance:r /grant:r "$($env:USERNAME):(R)"

ssh -i .\vm-choquequirao_key.pem azureuser@IP_PUBLICA
```

Comprueba las herramientas:

```bash
docker --version
docker compose version
git --version
```

Si Docker dice *permission denied*, cierra la sesión SSH y vuelve a entrar
(el `usermod` del cloud-init se aplica al iniciar una sesión nueva).

---

## 7. Subir el proyecto a la VM

```bash
git clone https://github.com/USUARIO/REPO.git
cd REPO
```

> Si el repositorio es privado, usa un token HTTPS o una clave SSH.

---

## 8. Configurar variables de entorno

```bash
cp .env.prod.example .env.prod
nano .env.prod
```

Valores importantes:

| Variable | Qué poner |
|---|---|
| `PUBLIC_HOST` | IP pública de la VM (sin `http://`), o el DNS de Azure |
| `MARIADB_ROOT_PASSWORD` | Contraseña fuerte inventada |
| `MARIADB_PASSWORD` | Contraseña fuerte inventada |
| `KEYCLOAK_ADMIN_PASSWORD` | Contraseña fuerte inventada |
| `MARIADB_USER` | Déjalo en `choquequirao` (si lo cambias, ajusta `mariadb/init.sql`) |

`PUBLIC_HOST` es la pieza clave: de ahí salen la URL de Keycloak, el CORS del
backend y la URL que se compila dentro del frontend.

---

## 9. Levantar la aplicación

```bash
docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build
```

La primera vez compila las imágenes de backend y frontend (5–15 minutos según
la VM).

Verificar:

```bash
docker compose --env-file .env.prod -f docker-compose.prod.yml ps
docker compose --env-file .env.prod -f docker-compose.prod.yml logs -f keycloak
```

Espera hasta que `keycloak` y `backend` estén `healthy`.

### URLs del despliegue

| Qué | URL |
|---|---|
| Aplicación | `http://IP_PUBLICA` |
| Swagger UI | `http://IP_PUBLICA:8080/swagger-ui.html` |
| Consola Keycloak | `http://IP_PUBLICA:8081` |

Usuarios de la aplicación:

| Usuario | Password | Rol |
|---|---|---|
| `admin` | `Admin123*` | ADMIN |
| `recepcionista` | `Recepcion123*` | RECEPCIONISTA |

La consola de Keycloak (`:8081`) usa el administrador de `.env.prod`
(`KEYCLOAK_ADMIN` / `KEYCLOAK_ADMIN_PASSWORD`), que no es lo mismo que los
usuarios de la aplicación.

---

## 10. ¿Qué hace `docker-compose.prod.yml`?

| Servicio | Qué hace |
|---|---|
| `realm-init` | Genera el realm de Keycloak con `PUBLIC_HOST`, `sslRequired=none` y las redirect URIs correctas |
| `mariadb` | Base de datos interna (sin puerto público) |
| `keycloak` | Identidad, expuesta en `:8081` |
| `backend` | Spring Boot, `:8080`, valida el JWT contra Keycloak |
| `frontend` | Nginx + Angular, `:80`; el build recibe `KEYCLOAK_URL` como argumento |

---

## 11. Operación y actualización

```bash
# Logs de un servicio
docker compose --env-file .env.prod -f docker-compose.prod.yml logs -f backend

# Reiniciar
docker compose --env-file .env.prod -f docker-compose.prod.yml restart

# Actualizar tras un git pull
git pull
docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build

# Apagar contenedores (conserva la base de datos)
docker compose --env-file .env.prod -f docker-compose.prod.yml down

# Borrar TODO (base de datos incluida)
docker compose --env-file .env.prod -f docker-compose.prod.yml down -v
```

> Si cambias `PUBLIC_HOST` después del primer arranque, el realm ya está
> guardado en MariaDB con las URLs antiguas: actualiza el cliente en la consola
> de Keycloak o haz `down -v` para reiniciar desde cero.

---

## 12. Apagar la VM para no gastar el crédito

Con $100 puedes tener la B2s encendida 24/7 aproximadamente 3 meses. Si la
apagas cuando no la usas, el crédito rinde mucho más.

- Portal → VM → **Stop** (queda *deallocated*: deja de cobrarse el cómputo).
- El disco sigue costando unos centavos al mes.
- Si la IP pública es dinámica, puede cambiar al volver a encenderla. Por eso
  conviene el **DNS name label** o una IP estática.

---

## 13. Problemas comunes

| Síntoma | Causa / solución |
|---|---|
| La web no carga | VM encendida, puerto 80 abierto en NSG, `docker compose ps` en verde |
| `Invalid parameter: redirect_uri` en Keycloak | `PUBLIC_HOST` cambió después del primer arranque. Edita el cliente en Keycloak o `down -v` |
| Login en bucle | El frontend se compiló con otra URL de Keycloak: corrige `.env.prod` y `up -d --build` |
| `401 Unauthorized` en la API | Issuer distinto: revisa `PUBLIC_HOST` y `KC_HOSTNAME` |
| `permission denied ... docker.sock` | Cierra SSH y vuelve a entrar, o `sudo usermod -aG docker $USER` |
| SSH pide permisos de clave | Aplica el `icacls` del paso 6 |
| El build se queda sin memoria | Usa Standard_B2s (4 GB) o más |
| `port 80 is already in use` | Hay otro nginx/apache en la VM: `sudo systemctl stop apache2 nginx` |
| Azure no deja crear la VM | Prueba otra región o tamaño dentro de la suscripción de estudiante |

---

## 14. Notas de seguridad (para la sustentación)

- Este despliegue es **HTTP sin TLS**, pensado para demo académica.
- Las contraseñas viajan sin cifrar: no uses datos reales.
- Para un entorno real: dominio + HTTPS (Caddy/Traefik/Let's Encrypt),
  Keycloak en modo producción, `sslRequired=external`, contraseñas fuertes y
  backups de MariaDB.
- `.env.prod` no se versiona (está en `.gitignore`).
