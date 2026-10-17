# Peticiones a MS-Auth, MS-CRUD y MS-PPG

> Referencia de los endpoints de los tres microservicios para la web React.
> **Generado el 09-oct-2026** a partir del `/openapi.json` de **producción** (Render), así que refleja lo desplegado. En MS-CRUD lo desplegado corresponde a la rama `origin/optimizacion`, no a `main`.
> Las respuestas y errores que el OpenAPI no declara se tomaron del código desplegado de cada servicio y están marcados así.
> Los ejemplos JSON se construyen desde los esquemas: sus valores son de muestra.

## 1. Cómo acceder

### 1.1 Servicios

| Servicio | Base URL | Variable en la web | ¿La web lo usa? |
|---|---|---|---|
| MS-Auth | `https://heartsense-authentication.onrender.com` | `VITE_AUTH_URL` | Sí: cuenta y sesión |
| MS-CRUD | `https://ppg-monitoring-api-j9dr.onrender.com` | `VITE_CRUD_URL` | Sí: historial, catálogos, perfil |
| MS-PPG | `https://heartsense-backend.onrender.com` | — | **No**: solo la app Flutter sube señal |

Cada servicio publica su documentación interactiva en `<base>/docs` (Swagger; permite probar las peticiones con el botón *Authorize*) y la especificación en `<base>/openapi.json`.

### 1.2 Autenticación

1. `POST /auth/login` (MS-Auth) con `email` y `password` devuelve un `access_token` (60 min por defecto) y un `refresh_token` (30 días por defecto).
2. Las rutas protegidas de los tres servicios se llaman con el mismo `Authorization: Bearer <access_token>`.
3. Cada token lleva un campo `type` (`access` o `refresh`). Las rutas protegidas solo aceptan el `access`; el `refresh` solo sirve en `POST /auth/refresh`.
4. Ante un `401`, la web llama una vez a `POST /auth/refresh` con el `refresh_token`, guarda el nuevo access y reintenta. Si vuelve a fallar, cierra la sesión.
5. En la web el access va **en memoria** y el refresh en `sessionStorage`. Nunca `localStorage`.

### 1.3 Headers comunes

```http
Authorization: Bearer <access_token>   # solo en rutas protegidas
Content-Type: application/json         # solo si hay body
Accept: application/json
```

### 1.4 Reglas de MS-CRUD

- Filtra los datos por el usuario del token (`sub`).
- Las lecturas de catálogos (`/countries/`, `/regions/`, `/cities/`, `/metric-types/`, `/wearable-models/`, `/severity-levels/`, `/compute_statuses/`) son públicas; sus escrituras exigen token.

**Filtros, orden y paginación.** Los `GET` de colección de MS-CRUD (salvo `/history/`) aceptan:

| Parámetro | Sintaxis | Ejemplo |
|---|---|---|
| `query` | `campo:valor`, varios separados por coma (AND) | `?query=id_country:1` |
| operadores | `campo__op:valor` con `op` = `gt`, `lt`, `gte`, `lte`, `contains`, `in` (valores con `\|`) | `?query=recorded_at__gte:2026-10-01` · `?query=id_metric_type__in:1\|3` |
| relaciones | `fk.campo:valor` (JOIN de uno o varios niveles) | `?query=session.id_wearable:4` |
| `orderBy` / `sort` | nombre de columna / `asc` (por defecto) o `desc` | `?orderBy=recorded_at&sort=desc` |
| `limit` / `offset` | enteros | `?limit=20&offset=40` |

Un campo que no existe en el modelo se **ignora en silencio**. Fuente: `MS-CRUD/utils/query_builder.py`.

### 1.5 CORS (navegador)

| Servicio | Variable de orígenes | Acepta hoy | Rechaza |
|---|---|---|---|
| MS-Auth | `FRONTEND_URL` (lista separada por comas) | `http://localhost:3000` | `http://localhost:5173` |
| MS-CRUD | `CORS_ORIGINS` (o, si no existe, `FRONTEND_URL` + `localhost:3000` + `localhost:8080`) | `http://localhost:3000`, `http://localhost:8080` | `http://localhost:5173` |

- El puerto por defecto de Vite (5173) no está permitido. Para desarrollar sin cambiar la configuración, levanta Vite en el puerto **3000** o usa el proxy de Vite.
- Para producción hay que añadir el dominio de la web a `FRONTEND_URL` (MS-Auth) y a `CORS_ORIGINS` (MS-CRUD) en Render.

### 1.6 Errores

| Código | Cuándo | Cuerpo |
|---|---|---|
| `400` | Regla de negocio de MS-Auth (p. ej. usuario ya existe) | `{"detail": "User already exists"}` |
| `401` | Sin token, token vencido, inválido o del tipo equivocado; credenciales malas; usuario inactivo | `{"detail": "Invalid or expired token"}` · `{"detail": "Invalid credentials"}` · `{"detail": "Inactive user"}` |
| `404` | Recurso inexistente o referenciado inexistente (en rutas por id de MS-CRUD, también si no pertenece al usuario del token, según el endpoint) | `{"detail": "... not found"}` · `{"detail": "City not found"}` |
| `405` | `POST /App_users/` (MS-CRUD) | `{"detail": "User registration is handled by MS AUTH"}` |
| `422` | Body o parámetros inválidos (validación de FastAPI) | `{"detail": [{"loc": ["body", "email"], "msg": "...", "type": "..."}]}` |

### 1.7 *Cold start*

Los servicios están en el plan gratuito de Render y se duermen. La primera petición puede tardar **hasta ~2 minutos**. La web hace ping a `GET /` de MS-Auth y MS-CRUD al abrirse y muestra un aviso mientras despiertan.

### 1.8 Producción tiene datos reales

Son cuentas y datos de salud reales. Prueba el login con tu propia cuenta y haz solo lecturas. Registrar usuarios o escribir en producción exige permiso del equipo y una cuenta de prueba.

## Índice de endpoints

| Servicio | Método | Ruta | Auth | Uso en la web |
|---|---|---|---|---|
| MS-Auth | `POST` | `/auth/register` | pública | **Sí** · `auth` (registro) |
| MS-Auth | `POST` | `/auth/login` | pública | **Sí** · `auth` (login) |
| MS-Auth | `POST` | `/auth/refresh` | pública | **Sí** · `shared/api` (renovar el access ante un 401) |
| MS-Auth | `GET` | `/auth/me` | Bearer | **Sí** · `shared/auth`, `profile` |
| MS-Auth | `GET` | `/auth/verify` | Bearer | No |
| MS-Auth | `GET` | `/` | pública | **Sí** · ping de *cold start* (`WakeUpBanner`) |
| MS-CRUD | `GET` | `/` | pública | **Sí** · ping de *cold start* (`WakeUpBanner`) |
| MS-CRUD | `POST` | `/alerts/` | Bearer | No |
| MS-CRUD | `GET` | `/alerts/` | Bearer | No |
| MS-CRUD | `GET` | `/alerts/session/{id_session}` | Bearer | No |
| MS-CRUD | `GET` | `/alerts/{id_alert}` | Bearer | No |
| MS-CRUD | `PUT` | `/alerts/{id_alert}` | Bearer | No |
| MS-CRUD | `DELETE` | `/alerts/{id_alert}` | Bearer | No |
| MS-CRUD | `POST` | `/App_users/` | pública | No |
| MS-CRUD | `GET` | `/App_users/` | Bearer | No |
| MS-CRUD | `GET` | `/App_users/{id_user}` | Bearer | No |
| MS-CRUD | `PUT` | `/App_users/{id_user}` | Bearer | No |
| MS-CRUD | `DELETE` | `/App_users/{id_user}` | Bearer | No |
| MS-CRUD | `POST` | `/cities/` | Bearer | No |
| MS-CRUD | `GET` | `/cities/` | pública | **Sí** · `auth` (registro, filtrar por región) |
| MS-CRUD | `GET` | `/cities/{city_id}` | pública | No |
| MS-CRUD | `PUT` | `/cities/{city_id}` | Bearer | No |
| MS-CRUD | `DELETE` | `/cities/{city_id}` | Bearer | No |
| MS-CRUD | `POST` | `/compute_statuses/` | Bearer | No |
| MS-CRUD | `GET` | `/compute_statuses/` | pública | No |
| MS-CRUD | `PUT` | `/compute_statuses/{id_compute_status}` | Bearer | No |
| MS-CRUD | `DELETE` | `/compute_statuses/{id_status}` | Bearer | No |
| MS-CRUD | `POST` | `/countries/` | Bearer | No |
| MS-CRUD | `GET` | `/countries/` | pública | **Sí** · `auth` (registro, cascada de ubicación) |
| MS-CRUD | `GET` | `/countries/{country_id}` | pública | No |
| MS-CRUD | `PUT` | `/countries/{country_id}` | Bearer | No |
| MS-CRUD | `DELETE` | `/countries/{country_id}` | Bearer | No |
| MS-CRUD | `POST` | `/regions/` | Bearer | No |
| MS-CRUD | `GET` | `/regions/` | pública | **Sí** · `auth` (registro, filtrar por país) |
| MS-CRUD | `GET` | `/regions/{region_id}` | pública | No |
| MS-CRUD | `PUT` | `/regions/{region_id}` | Bearer | No |
| MS-CRUD | `DELETE` | `/regions/{region_id}` | Bearer | No |
| MS-CRUD | `POST` | `/health-records/` | Bearer | No |
| MS-CRUD | `GET` | `/health-records/` | Bearer | **Sí** · `profile` (peso y talla) |
| MS-CRUD | `GET` | `/health-records/{id_record}` | Bearer | No |
| MS-CRUD | `PUT` | `/health-records/{id_record}` | Bearer | No |
| MS-CRUD | `DELETE` | `/health-records/{id_record}` | Bearer | No |
| MS-CRUD | `GET` | `/history/` | Bearer | **Sí** · `history`, `live` (polling), `reports` |
| MS-CRUD | `POST` | `/Measurements/` | Bearer | No |
| MS-CRUD | `GET` | `/Measurements/` | Bearer | **Sí** · `trends` |
| MS-CRUD | `GET` | `/Measurements/{id_measurement}` | Bearer | No |
| MS-CRUD | `PUT` | `/Measurements/{id_measurement}` | Bearer | No |
| MS-CRUD | `DELETE` | `/Measurements/{id_measurement}` | Bearer | No |
| MS-CRUD | `GET` | `/Measurements/session/{id_session}` | Bearer | No |
| MS-CRUD | `POST` | `/metric-types/` | Bearer | No |
| MS-CRUD | `GET` | `/metric-types/` | pública | **Sí** · catálogos (nombres y unidades de métricas) |
| MS-CRUD | `GET` | `/metric-types/{id_metric_type}` | pública | No |
| MS-CRUD | `PUT` | `/metric-types/{id_metric_type}` | Bearer | No |
| MS-CRUD | `DELETE` | `/metric-types/{id_metric_type}` | Bearer | No |
| MS-CRUD | `POST` | `/monitoring_sessions/` | Bearer | No |
| MS-CRUD | `GET` | `/monitoring_sessions/` | Bearer | No |
| MS-CRUD | `GET` | `/monitoring_sessions/{id_session}` | Bearer | No |
| MS-CRUD | `PUT` | `/monitoring_sessions/{id_session}` | Bearer | No |
| MS-CRUD | `DELETE` | `/monitoring_sessions/{id_session}` | Bearer | **Sí** · `history` (borrado, con confirmación) |
| MS-CRUD | `GET` | `/monitoring_sessions/user/{id_user}` | Bearer | No |
| MS-CRUD | `POST` | `/monitoring_sessions/batch` | Bearer | No |
| MS-CRUD | `POST` | `/ppg_samples/` | Bearer | No |
| MS-CRUD | `GET` | `/ppg_samples/` | Bearer | No |
| MS-CRUD | `GET` | `/ppg_samples/session/{id_session}` | Bearer | Opcional · señal de una sesión aparte |
| MS-CRUD | `DELETE` | `/ppg_samples/{id_sample}` | Bearer | No |
| MS-CRUD | `PUT` | `/ppg_samples/{id_sample}` | Bearer | No |
| MS-CRUD | `POST` | `/ppg_samples/bulk` | Bearer | No |
| MS-CRUD | `POST` | `/severity-levels/` | Bearer | No |
| MS-CRUD | `GET` | `/severity-levels/` | pública | **Sí** · catálogos (severidad de alertas) |
| MS-CRUD | `GET` | `/severity-levels/{id_severity_level}` | pública | No |
| MS-CRUD | `PUT` | `/severity-levels/{id_severity_level}` | Bearer | No |
| MS-CRUD | `DELETE` | `/severity-levels/{id_severity_level}` | Bearer | No |
| MS-CRUD | `POST` | `/wearables/` | Bearer | No |
| MS-CRUD | `GET` | `/wearables/` | Bearer | **Sí** · `profile` (relojes registrados) |
| MS-CRUD | `GET` | `/wearables/user/{id_user}` | Bearer | No |
| MS-CRUD | `GET` | `/wearables/{id_wearable}` | Bearer | No |
| MS-CRUD | `PUT` | `/wearables/{id_wearable}` | Bearer | No |
| MS-CRUD | `DELETE` | `/wearables/{id_wearable}` | Bearer | No |
| MS-CRUD | `POST` | `/wearable-models/` | Bearer | No |
| MS-CRUD | `GET` | `/wearable-models/` | pública | **Sí** · catálogos (nombre del reloj) |
| MS-CRUD | `GET` | `/wearable-models/{model_id}` | pública | No |
| MS-CRUD | `PUT` | `/wearable-models/{model_id}` | Bearer | No |
| MS-CRUD | `DELETE` | `/wearable-models/{model_id}` | Bearer | No |
| MS-PPG | `POST` | `/ppg/validate` | Bearer | No |
| MS-PPG | `POST` | `/ppg/upload` | Bearer | No |
| MS-PPG | `GET` | `/ppg/results/{id}` | Bearer | No |
| MS-PPG | `GET` | `/` | pública | No |

## MS-Auth

- **Base URL:** `https://heartsense-authentication.onrender.com` · variable `VITE_AUTH_URL`
- **Swagger:** https://heartsense-authentication.onrender.com/docs · **OpenAPI:** https://heartsense-authentication.onrender.com/openapi.json (título «MS Auth», versión 1.0.0)

### MS-Auth · Auth

#### `POST /auth/register`

_Register User_

- **URL:** `https://heartsense-authentication.onrender.com/auth/register` (en la web: `${VITE_AUTH_URL}/auth/register`)
- **Autenticación:** pública (sin token)
- **Uso en la web:** **Sí** · `auth` (registro)

**Headers**

```http
Content-Type: application/json
Accept: application/json
```

**Body** (`RegisterRequest`)

```json
{
  "id_city": 1,
  "weight_kg": 0.0,
  "height_cm": 0.0,
  "email": "usuario@ejemplo.com",
  "password": "********",
  "first_name": "string",
  "last_name": "string",
  "birth_date": "2000-01-31"
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id_city` | integer | sí | Id City |
| `weight_kg` | number | sí | Weight Kg |
| `height_cm` | number | sí | Height Cm |
| `email` | string (email) | sí | Email |
| `password` | string | sí | Password |
| `first_name` | string | sí | First Name |
| `last_name` | string | sí | Last Name |
| `birth_date` | string (date) | sí | Birth Date |

**Respuesta 201** (`RegisterResponse`)

```json
{
  "id_user": 1,
  "id_city": 1,
  "weight_kg": 0.0,
  "height_cm": 0.0,
  "email": "usuario@ejemplo.com",
  "first_name": "string",
  "last_name": "string",
  "birth_date": "2000-01-31"
}
```

**Errores:** `422` (formato en §1.6)

**Errores de negocio** (del código): `400` `{"detail": "User already exists"}` · `404` `{"detail": "City not found"}`

**Ejemplo**

```bash
curl -X POST "https://heartsense-authentication.onrender.com/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"id_city": 1, "weight_kg": 0.0, "height_cm": 0.0, "email": "usuario@ejemplo.com", "password": "********", "first_name": "string", "last_name": "string", "birth_date": "2000-01-31"}'
```

---

#### `POST /auth/login`

_Login_

- **URL:** `https://heartsense-authentication.onrender.com/auth/login` (en la web: `${VITE_AUTH_URL}/auth/login`)
- **Autenticación:** pública (sin token)
- **Uso en la web:** **Sí** · `auth` (login)

**Headers**

```http
Content-Type: application/json
Accept: application/json
```

**Body** (`LoginRequest`)

```json
{
  "email": "usuario@ejemplo.com",
  "password": "********"
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `email` | string (email) | sí | Email |
| `password` | string | sí | Password |

**Respuesta 200** (`TokenResponse`)

```json
{
  "access_token": "<jwt-access>",
  "refresh_token": "<jwt-refresh>",
  "token_type": "bearer",
  "expires_in": 1
}
```

**Errores:** `422` (formato en §1.6)

**Errores de negocio** (del código): `401` `{"detail": "Invalid credentials"}` · `401` `{"detail": "Inactive user"}`

**Ejemplo**

```bash
curl -X POST "https://heartsense-authentication.onrender.com/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email": "usuario@ejemplo.com", "password": "********"}'
```

---

#### `POST /auth/refresh`

_Refresh Access Token_

- **URL:** `https://heartsense-authentication.onrender.com/auth/refresh` (en la web: `${VITE_AUTH_URL}/auth/refresh`)
- **Autenticación:** pública (sin token)
- **Uso en la web:** **Sí** · `shared/api` (renovar el access ante un 401)

**Headers**

```http
Content-Type: application/json
Accept: application/json
```

**Body** (`RefreshTokenRequest`)

```json
{
  "refresh_token": "<jwt-refresh>"
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `refresh_token` | string | sí | Refresh Token |

**Respuesta 200** (`TokenRefreshResponse`)

```json
{
  "access_token": "<jwt-access>",
  "token_type": "bearer",
  "expires_in": 1
}
```

**Errores:** `422` (formato en §1.6)

**Errores de negocio** (del código): `401` `{"detail": "Invalid or expired token"}` · `401` `{"detail": "Inactive user"}`

**Ejemplo**

```bash
curl -X POST "https://heartsense-authentication.onrender.com/auth/refresh" \
  -H "Content-Type: application/json" \
  -d '{"refresh_token": "<jwt-refresh>"}'
```

---

#### `GET /auth/me`

_Get Me_

- **URL:** `https://heartsense-authentication.onrender.com/auth/me` (en la web: `${VITE_AUTH_URL}/auth/me`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** **Sí** · `shared/auth`, `profile`

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`UserResponse`)

```json
{
  "id_user": 1,
  "id_city": 1,
  "email": "usuario@ejemplo.com",
  "first_name": "string",
  "last_name": "string",
  "birth_date": "2000-01-31",
  "created_at": "2026-10-09T15:30:00",
  "updated_at": "2026-10-09T15:30:00"
}
```

**Errores:** `401` (formato en §1.6)

**Errores de negocio** (del código): `401` `{"detail": "Invalid or expired token"}` · `401` `{"detail": "Inactive user"}`

**Ejemplo**

```bash
curl -X GET "https://heartsense-authentication.onrender.com/auth/me" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

#### `GET /auth/verify`

_Verify Token_

- **URL:** `https://heartsense-authentication.onrender.com/auth/verify` (en la web: `${VITE_AUTH_URL}/auth/verify`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`VerifyTokenResponse`)

```json
{
  "valid": false,
  "user_id": 1,
  "email": "usuario@ejemplo.com"
}
```

**Errores:** `401` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://heartsense-authentication.onrender.com/auth/verify" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

### MS-Auth · Health

#### `GET /`

_Health Check_

- **URL:** `https://heartsense-authentication.onrender.com/` (en la web: `${VITE_AUTH_URL}/`)
- **Autenticación:** pública (sin token)
- **Uso en la web:** **Sí** · ping de *cold start* (`WakeUpBanner`)

**Headers**

```http
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (tomada del código; el OpenAPI no la declara)

```json
{
  "message": "MS Auth is running"
}
```

**Ejemplo**

```bash
curl -X GET "https://heartsense-authentication.onrender.com/"
```

---

## MS-CRUD

- **Base URL:** `https://ppg-monitoring-api-j9dr.onrender.com` · variable `VITE_CRUD_URL`
- **Swagger:** https://ppg-monitoring-api-j9dr.onrender.com/docs · **OpenAPI:** https://ppg-monitoring-api-j9dr.onrender.com/openapi.json (título «Ppg-monitoring-api», versión 0.1.0)

### MS-CRUD · General

#### `GET /`

_Health Check_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/` (en la web: `${VITE_CRUD_URL}/`)
- **Autenticación:** pública (sin token)
- **Uso en la web:** **Sí** · ping de *cold start* (`WakeUpBanner`)

**Headers**

```http
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (tomada del código; el OpenAPI no la declara)

```json
{
  "message": "HeartSense MSCRUD is running"
}
```

**Ejemplo**

```bash
curl -X GET "https://ppg-monitoring-api-j9dr.onrender.com/"
```

---

### MS-CRUD · Alerts

#### `POST /alerts/`

_Create Alert_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/alerts/` (en la web: `${VITE_CRUD_URL}/alerts/`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Headers**

```http
Authorization: Bearer <access_token>
Content-Type: application/json
Accept: application/json
```

**Body** (`AlertCreate`)

```json
{
  "id_session": 1,
  "id_severity_level": 1,
  "description": "string"
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id_session` | integer | sí | Id Session |
| `id_severity_level` | integer | sí | Id Severity Level |
| `description` | string | sí | Description |

**Respuesta 200** (`AlertResponse`)

```json
{
  "id_alert": 1,
  "id_session": 1,
  "id_severity_level": 1,
  "description": "string",
  "created_at": "2026-10-09T15:30:00",
  "updated_at": "2026-10-09T15:30:00"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X POST "https://ppg-monitoring-api-j9dr.onrender.com/alerts/" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"id_session": 1, "id_severity_level": 1, "description": "string"}'
```

---

#### `GET /alerts/`

_Get Alerts_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/alerts/` (en la web: `${VITE_CRUD_URL}/alerts/`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `query` | query | string \| null | no | — | Filter records. <miembro>:<valor> |
| `limit` | query | integer \| null | no | — | Maximum number of records to return |
| `offset` | query | integer \| null | no | — | Number of records to skip |
| `orderBy` | query | string \| null | no | — | Field used to order the results |
| `sort` | query | string \| null | no | `"asc"` | Sort direction: asc or desc |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`AlertResponse[]`)

```json
[
  {
    "id_alert": 1,
    "id_session": 1,
    "id_severity_level": 1,
    "description": "string",
    "created_at": "2026-10-09T15:30:00",
    "updated_at": "2026-10-09T15:30:00"
  }
]
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://ppg-monitoring-api-j9dr.onrender.com/alerts/" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

#### `GET /alerts/session/{id_session}`

_Get Alerts By Session_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/alerts/session/{id_session}` (en la web: `${VITE_CRUD_URL}/alerts/session/{id_session}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id_session` | path | integer | sí | — |  |
| `query` | query | string \| null | no | — | Filter records. Example: id_severity_level:2 |
| `limit` | query | integer \| null | no | — | Maximum number of records to return |
| `offset` | query | integer \| null | no | — | Number of records to skip |
| `orderBy` | query | string \| null | no | — | Field used to order the results |
| `sort` | query | string \| null | no | `"asc"` | Sort direction: asc or desc |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`AlertResponse[]`)

```json
[
  {
    "id_alert": 1,
    "id_session": 1,
    "id_severity_level": 1,
    "description": "string",
    "created_at": "2026-10-09T15:30:00",
    "updated_at": "2026-10-09T15:30:00"
  }
]
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://ppg-monitoring-api-j9dr.onrender.com/alerts/session/{id_session}" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

#### `GET /alerts/{id_alert}`

_Get Alert_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/alerts/{id_alert}` (en la web: `${VITE_CRUD_URL}/alerts/{id_alert}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id_alert` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`AlertResponse`)

```json
{
  "id_alert": 1,
  "id_session": 1,
  "id_severity_level": 1,
  "description": "string",
  "created_at": "2026-10-09T15:30:00",
  "updated_at": "2026-10-09T15:30:00"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://ppg-monitoring-api-j9dr.onrender.com/alerts/{id_alert}" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

#### `PUT /alerts/{id_alert}`

_Update Alert_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/alerts/{id_alert}` (en la web: `${VITE_CRUD_URL}/alerts/{id_alert}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id_alert` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Content-Type: application/json
Accept: application/json
```

**Body** (`AlertCreate`)

```json
{
  "id_session": 1,
  "id_severity_level": 1,
  "description": "string"
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id_session` | integer | sí | Id Session |
| `id_severity_level` | integer | sí | Id Severity Level |
| `description` | string | sí | Description |

**Respuesta 200** (`AlertResponse`)

```json
{
  "id_alert": 1,
  "id_session": 1,
  "id_severity_level": 1,
  "description": "string",
  "created_at": "2026-10-09T15:30:00",
  "updated_at": "2026-10-09T15:30:00"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X PUT "https://ppg-monitoring-api-j9dr.onrender.com/alerts/{id_alert}" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"id_session": 1, "id_severity_level": 1, "description": "string"}'
```

---

#### `DELETE /alerts/{id_alert}`

_Delete Alert_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/alerts/{id_alert}` (en la web: `${VITE_CRUD_URL}/alerts/{id_alert}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id_alert` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (tomada del código; el OpenAPI no la declara)

```json
{
  "message": "Alert deleted"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X DELETE "https://ppg-monitoring-api-j9dr.onrender.com/alerts/{id_alert}" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

### MS-CRUD · AppUsers

#### `POST /App_users/`

_Create User_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/App_users/` (en la web: `${VITE_CRUD_URL}/App_users/`)
- **Autenticación:** pública (sin token)
- **Uso en la web:** No
- **Nota:** Siempre responde **405** `{"detail": "User registration is handled by MS AUTH"}`. El registro se hace con `POST /auth/register` de MS-Auth. Los parámetros `_args` y `_kwargs` que muestra Swagger son un artefacto de la firma de la función: no se envían.

**Headers**

```http
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`AppUserResponse`)

```json
{
  "id_user": 1,
  "id_city": 1,
  "email": "usuario@ejemplo.com",
  "first_name": "string",
  "last_name": "string",
  "birth_date": "2000-01-31",
  "created_at": "2026-10-09T15:30:00",
  "updated_at": "2026-10-09T15:30:00"
}
```

**Errores:** `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X POST "https://ppg-monitoring-api-j9dr.onrender.com/App_users/"
```

---

#### `GET /App_users/`

_Get Users_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/App_users/` (en la web: `${VITE_CRUD_URL}/App_users/`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `query` | query | string \| null | no | — | Filter records. <miembro>:<valor> |
| `limit` | query | integer \| null | no | — | Maximum number of records to return |
| `offset` | query | integer \| null | no | — | Number of records to skip |
| `orderBy` | query | string \| null | no | — | Field used to order the results |
| `sort` | query | string \| null | no | `"asc"` | Sort direction: asc or desc |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`AppUserResponse[]`)

```json
[
  {
    "id_user": 1,
    "id_city": 1,
    "email": "usuario@ejemplo.com",
    "first_name": "string",
    "last_name": "string",
    "birth_date": "2000-01-31",
    "created_at": "2026-10-09T15:30:00",
    "updated_at": "2026-10-09T15:30:00"
  }
]
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://ppg-monitoring-api-j9dr.onrender.com/App_users/" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

#### `GET /App_users/{id_user}`

_Get User_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/App_users/{id_user}` (en la web: `${VITE_CRUD_URL}/App_users/{id_user}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id_user` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`AppUserResponse`)

```json
{
  "id_user": 1,
  "id_city": 1,
  "email": "usuario@ejemplo.com",
  "first_name": "string",
  "last_name": "string",
  "birth_date": "2000-01-31",
  "created_at": "2026-10-09T15:30:00",
  "updated_at": "2026-10-09T15:30:00"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://ppg-monitoring-api-j9dr.onrender.com/App_users/{id_user}" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

#### `PUT /App_users/{id_user}`

_Update User_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/App_users/{id_user}` (en la web: `${VITE_CRUD_URL}/App_users/{id_user}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id_user` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Content-Type: application/json
Accept: application/json
```

**Body** (`AppUserCreate`)

```json
{
  "id_city": 1,
  "email": "usuario@ejemplo.com",
  "first_name": "string",
  "last_name": "string",
  "birth_date": "2000-01-31"
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id_city` | integer | sí | Id City |
| `email` | string (email) | sí | Email |
| `first_name` | string | sí | First Name |
| `last_name` | string | sí | Last Name |
| `birth_date` | string (date) | sí | Birth Date |

**Respuesta 200** (`AppUserResponse`)

```json
{
  "id_user": 1,
  "id_city": 1,
  "email": "usuario@ejemplo.com",
  "first_name": "string",
  "last_name": "string",
  "birth_date": "2000-01-31",
  "created_at": "2026-10-09T15:30:00",
  "updated_at": "2026-10-09T15:30:00"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X PUT "https://ppg-monitoring-api-j9dr.onrender.com/App_users/{id_user}" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"id_city": 1, "email": "usuario@ejemplo.com", "first_name": "string", "last_name": "string", "birth_date": "2000-01-31"}'
```

---

#### `DELETE /App_users/{id_user}`

_Delete User_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/App_users/{id_user}` (en la web: `${VITE_CRUD_URL}/App_users/{id_user}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id_user` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (tomada del código; el OpenAPI no la declara)

```json
{
  "message": "User deleted successfully"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X DELETE "https://ppg-monitoring-api-j9dr.onrender.com/App_users/{id_user}" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

### MS-CRUD · Cities

#### `POST /cities/`

_Create City_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/cities/` (en la web: `${VITE_CRUD_URL}/cities/`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Headers**

```http
Authorization: Bearer <access_token>
Content-Type: application/json
Accept: application/json
```

**Body** (`CityCreate`)

```json
{
  "name": "string",
  "id_region": 1
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `name` | string | sí | Name |
| `id_region` | integer | sí | Id Region |

**Respuesta 201** (`CityResponse`)

```json
{
  "id_city": 1,
  "name": "string",
  "id_region": 1
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X POST "https://ppg-monitoring-api-j9dr.onrender.com/cities/" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "string", "id_region": 1}'
```

---

#### `GET /cities/`

_Get Cities_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/cities/` (en la web: `${VITE_CRUD_URL}/cities/`)
- **Autenticación:** pública (sin token)
- **Uso en la web:** **Sí** · `auth` (registro, filtrar por región)

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `query` | query | string \| null | no | — | Filter records <miembro>:<valor> |
| `limit` | query | integer \| null | no | — | Maximum number of records to return |
| `offset` | query | integer \| null | no | — | Number of records to skip |
| `orderBy` | query | string \| null | no | — | Field used to order the results |
| `sort` | query | string \| null | no | `"asc"` | Sort direction: asc or desc |

**Headers**

```http
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`CityResponse[]`)

```json
[
  {
    "id_city": 1,
    "name": "string",
    "id_region": 1
  }
]
```

**Errores:** `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://ppg-monitoring-api-j9dr.onrender.com/cities/?query=id_region:1"
```

---

#### `GET /cities/{city_id}`

_Get City_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/cities/{city_id}` (en la web: `${VITE_CRUD_URL}/cities/{city_id}`)
- **Autenticación:** pública (sin token)
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `city_id` | path | integer | sí | — |  |

**Headers**

```http
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`CityResponse`)

```json
{
  "id_city": 1,
  "name": "string",
  "id_region": 1
}
```

**Errores:** `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://ppg-monitoring-api-j9dr.onrender.com/cities/{city_id}"
```

---

#### `PUT /cities/{city_id}`

_Update City_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/cities/{city_id}` (en la web: `${VITE_CRUD_URL}/cities/{city_id}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `city_id` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Content-Type: application/json
Accept: application/json
```

**Body** (`CityCreate`)

```json
{
  "name": "string",
  "id_region": 1
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `name` | string | sí | Name |
| `id_region` | integer | sí | Id Region |

**Respuesta 200** (`CityResponse`)

```json
{
  "id_city": 1,
  "name": "string",
  "id_region": 1
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X PUT "https://ppg-monitoring-api-j9dr.onrender.com/cities/{city_id}" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "string", "id_region": 1}'
```

---

#### `DELETE /cities/{city_id}`

_Delete City_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/cities/{city_id}` (en la web: `${VITE_CRUD_URL}/cities/{city_id}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `city_id` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 204:** sin cuerpo

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X DELETE "https://ppg-monitoring-api-j9dr.onrender.com/cities/{city_id}" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

### MS-CRUD · ComputeStatuses

#### `POST /compute_statuses/`

_Create Status_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/compute_statuses/` (en la web: `${VITE_CRUD_URL}/compute_statuses/`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Headers**

```http
Authorization: Bearer <access_token>
Content-Type: application/json
Accept: application/json
```

**Body** (`ComputeStatusCreate`)

```json
{
  "name": "string",
  "description": "string"
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `name` | string | sí | Name |
| `description` | string | sí | Description |

**Respuesta 200** (`ComputeStatusResponse`)

```json
{
  "id_compute_status": 1,
  "name": "string",
  "description": "string"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X POST "https://ppg-monitoring-api-j9dr.onrender.com/compute_statuses/" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "string", "description": "string"}'
```

---

#### `GET /compute_statuses/`

_Get Statuses_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/compute_statuses/` (en la web: `${VITE_CRUD_URL}/compute_statuses/`)
- **Autenticación:** pública (sin token)
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `query` | query | string \| null | no | — | Filter records <miembro>:<valor> |
| `limit` | query | integer \| null | no | — | Maximum number of records to return |
| `offset` | query | integer \| null | no | — | Number of records to skip |
| `orderBy` | query | string \| null | no | — | Field used to order the results |
| `sort` | query | string \| null | no | `"asc"` | Sort direction: asc or desc |

**Headers**

```http
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`ComputeStatusResponse[]`)

```json
[
  {
    "id_compute_status": 1,
    "name": "string",
    "description": "string"
  }
]
```

**Errores:** `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://ppg-monitoring-api-j9dr.onrender.com/compute_statuses/"
```

---

#### `PUT /compute_statuses/{id_compute_status}`

_Update Status_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/compute_statuses/{id_compute_status}` (en la web: `${VITE_CRUD_URL}/compute_statuses/{id_compute_status}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id_compute_status` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Content-Type: application/json
Accept: application/json
```

**Body** (`ComputeStatusCreate`)

```json
{
  "name": "string",
  "description": "string"
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `name` | string | sí | Name |
| `description` | string | sí | Description |

**Respuesta 200** (`ComputeStatusResponse`)

```json
{
  "id_compute_status": 1,
  "name": "string",
  "description": "string"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X PUT "https://ppg-monitoring-api-j9dr.onrender.com/compute_statuses/{id_compute_status}" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "string", "description": "string"}'
```

---

#### `DELETE /compute_statuses/{id_status}`

_Delete Status_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/compute_statuses/{id_status}` (en la web: `${VITE_CRUD_URL}/compute_statuses/{id_status}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id_status` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (tomada del código; el OpenAPI no la declara)

```json
{
  "message": "Status deleted"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X DELETE "https://ppg-monitoring-api-j9dr.onrender.com/compute_statuses/{id_status}" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

### MS-CRUD · Countries

#### `POST /countries/`

_Create Country_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/countries/` (en la web: `${VITE_CRUD_URL}/countries/`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Headers**

```http
Authorization: Bearer <access_token>
Content-Type: application/json
Accept: application/json
```

**Body** (`CountryCreate`)

```json
{
  "name": "string"
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `name` | string | sí | Name |

**Respuesta 201** (`CountryResponse`)

```json
{
  "id_country": 1,
  "name": "string"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X POST "https://ppg-monitoring-api-j9dr.onrender.com/countries/" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "string"}'
```

---

#### `GET /countries/`

_Get Countries_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/countries/` (en la web: `${VITE_CRUD_URL}/countries/`)
- **Autenticación:** pública (sin token)
- **Uso en la web:** **Sí** · `auth` (registro, cascada de ubicación)

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `query` | query | string \| null | no | — | Filter records. <miembro>:<valor> |
| `limit` | query | integer \| null | no | — | Maximum number of records to return |
| `offset` | query | integer \| null | no | — | Number of records to skip |
| `orderBy` | query | string \| null | no | — | Field used to order the results |
| `sort` | query | string \| null | no | `"asc"` | Sort direction: asc or desc |

**Headers**

```http
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`CountryResponse[]`)

```json
[
  {
    "id_country": 1,
    "name": "string"
  }
]
```

**Errores:** `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://ppg-monitoring-api-j9dr.onrender.com/countries/"
```

---

#### `GET /countries/{country_id}`

_Get Country_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/countries/{country_id}` (en la web: `${VITE_CRUD_URL}/countries/{country_id}`)
- **Autenticación:** pública (sin token)
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `country_id` | path | integer | sí | — |  |

**Headers**

```http
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`CountryResponse`)

```json
{
  "id_country": 1,
  "name": "string"
}
```

**Errores:** `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://ppg-monitoring-api-j9dr.onrender.com/countries/{country_id}"
```

---

#### `PUT /countries/{country_id}`

_Update Country_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/countries/{country_id}` (en la web: `${VITE_CRUD_URL}/countries/{country_id}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `country_id` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Content-Type: application/json
Accept: application/json
```

**Body** (`CountryCreate`)

```json
{
  "name": "string"
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `name` | string | sí | Name |

**Respuesta 200** (`CountryResponse`)

```json
{
  "id_country": 1,
  "name": "string"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X PUT "https://ppg-monitoring-api-j9dr.onrender.com/countries/{country_id}" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "string"}'
```

---

#### `DELETE /countries/{country_id}`

_Delete Country_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/countries/{country_id}` (en la web: `${VITE_CRUD_URL}/countries/{country_id}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `country_id` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 204:** sin cuerpo

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X DELETE "https://ppg-monitoring-api-j9dr.onrender.com/countries/{country_id}" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

### MS-CRUD · Regions

#### `POST /regions/`

_Create Region_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/regions/` (en la web: `${VITE_CRUD_URL}/regions/`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Headers**

```http
Authorization: Bearer <access_token>
Content-Type: application/json
Accept: application/json
```

**Body** (`RegionCreate`)

```json
{
  "name": "string",
  "id_country": 1
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `name` | string | sí | Name |
| `id_country` | integer | sí | Id Country |

**Respuesta 201** (`RegionResponse`)

```json
{
  "id_region": 1,
  "name": "string",
  "id_country": 1
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X POST "https://ppg-monitoring-api-j9dr.onrender.com/regions/" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "string", "id_country": 1}'
```

---

#### `GET /regions/`

_Get Regions_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/regions/` (en la web: `${VITE_CRUD_URL}/regions/`)
- **Autenticación:** pública (sin token)
- **Uso en la web:** **Sí** · `auth` (registro, filtrar por país)

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `query` | query | string \| null | no | — | Filter records. <miembro>:<valor> |
| `limit` | query | integer \| null | no | — | Maximum number of records to return |
| `offset` | query | integer \| null | no | — | Number of records to skip |
| `orderBy` | query | string \| null | no | — | Field used to order the results |
| `sort` | query | string \| null | no | `"asc"` | Sort direction: asc or desc |

**Headers**

```http
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`RegionResponse[]`)

```json
[
  {
    "id_region": 1,
    "name": "string",
    "id_country": 1
  }
]
```

**Errores:** `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://ppg-monitoring-api-j9dr.onrender.com/regions/?query=id_country:1"
```

---

#### `GET /regions/{region_id}`

_Get Region_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/regions/{region_id}` (en la web: `${VITE_CRUD_URL}/regions/{region_id}`)
- **Autenticación:** pública (sin token)
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `region_id` | path | integer | sí | — |  |

**Headers**

```http
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`RegionResponse`)

```json
{
  "id_region": 1,
  "name": "string",
  "id_country": 1
}
```

**Errores:** `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://ppg-monitoring-api-j9dr.onrender.com/regions/{region_id}"
```

---

#### `PUT /regions/{region_id}`

_Update Region_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/regions/{region_id}` (en la web: `${VITE_CRUD_URL}/regions/{region_id}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `region_id` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Content-Type: application/json
Accept: application/json
```

**Body** (`RegionCreate`)

```json
{
  "name": "string",
  "id_country": 1
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `name` | string | sí | Name |
| `id_country` | integer | sí | Id Country |

**Respuesta 200** (`RegionResponse`)

```json
{
  "id_region": 1,
  "name": "string",
  "id_country": 1
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X PUT "https://ppg-monitoring-api-j9dr.onrender.com/regions/{region_id}" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "string", "id_country": 1}'
```

---

#### `DELETE /regions/{region_id}`

_Delete Region_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/regions/{region_id}` (en la web: `${VITE_CRUD_URL}/regions/{region_id}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `region_id` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 204:** sin cuerpo

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X DELETE "https://ppg-monitoring-api-j9dr.onrender.com/regions/{region_id}" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

### MS-CRUD · Health Records

#### `POST /health-records/`

_Create Health Record_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/health-records/` (en la web: `${VITE_CRUD_URL}/health-records/`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Headers**

```http
Authorization: Bearer <access_token>
Content-Type: application/json
Accept: application/json
```

**Body** (`HealthRecordCreate`)

```json
{
  "weight_kg": 0.0,
  "height_cm": 0.0
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `weight_kg` | number | sí | Weight Kg |
| `height_cm` | number | sí | Height Cm |

**Respuesta 200** (`HealthRecordResponse`)

```json
{
  "id_health_record": 1,
  "id_user": 1,
  "weight_kg": 0.0,
  "height_cm": 0.0,
  "recorded_at": "2026-10-09T15:30:00"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X POST "https://ppg-monitoring-api-j9dr.onrender.com/health-records/" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"weight_kg": 0.0, "height_cm": 0.0}'
```

---

#### `GET /health-records/`

_Get Records_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/health-records/` (en la web: `${VITE_CRUD_URL}/health-records/`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** **Sí** · `profile` (peso y talla)

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `query` | query | string \| null | no | — | Filter records.<miembro>:<valor> |
| `limit` | query | integer \| null | no | — | Maximum number of records to return |
| `offset` | query | integer \| null | no | — | Number of records to skip |
| `orderBy` | query | string \| null | no | — | Field used to order the results |
| `sort` | query | string \| null | no | `"asc"` | Sort direction: asc or desc |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`HealthRecordResponse[]`)

```json
[
  {
    "id_health_record": 1,
    "id_user": 1,
    "weight_kg": 0.0,
    "height_cm": 0.0,
    "recorded_at": "2026-10-09T15:30:00"
  }
]
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://ppg-monitoring-api-j9dr.onrender.com/health-records/" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

#### `GET /health-records/{id_record}`

_Get Record_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/health-records/{id_record}` (en la web: `${VITE_CRUD_URL}/health-records/{id_record}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id_record` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`HealthRecordResponse`)

```json
{
  "id_health_record": 1,
  "id_user": 1,
  "weight_kg": 0.0,
  "height_cm": 0.0,
  "recorded_at": "2026-10-09T15:30:00"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://ppg-monitoring-api-j9dr.onrender.com/health-records/{id_record}" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

#### `PUT /health-records/{id_record}`

_Update Record_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/health-records/{id_record}` (en la web: `${VITE_CRUD_URL}/health-records/{id_record}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id_record` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Content-Type: application/json
Accept: application/json
```

**Body** (`HealthRecordCreate`)

```json
{
  "weight_kg": 0.0,
  "height_cm": 0.0
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `weight_kg` | number | sí | Weight Kg |
| `height_cm` | number | sí | Height Cm |

**Respuesta 200** (`HealthRecordResponse`)

```json
{
  "id_health_record": 1,
  "id_user": 1,
  "weight_kg": 0.0,
  "height_cm": 0.0,
  "recorded_at": "2026-10-09T15:30:00"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X PUT "https://ppg-monitoring-api-j9dr.onrender.com/health-records/{id_record}" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"weight_kg": 0.0, "height_cm": 0.0}'
```

---

#### `DELETE /health-records/{id_record}`

_Delete Record_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/health-records/{id_record}` (en la web: `${VITE_CRUD_URL}/health-records/{id_record}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id_record` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (tomada del código; el OpenAPI no la declara)

```json
{
  "message": "Health record deleted"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X DELETE "https://ppg-monitoring-api-j9dr.onrender.com/health-records/{id_record}" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

### MS-CRUD · History

#### `GET /history/`

_Get History_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/history/` (en la web: `${VITE_CRUD_URL}/history/`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** **Sí** · `history`, `live` (polling), `reports`
- **Nota:** `limit` va de 1 a 500 (por defecto 100). Con `include_samples=false` (por defecto) el campo `samples` llega vacío; pide `true` solo en el detalle o el reporte, porque cada sesión trae 250 muestras. En el polling usa `limit=10` sin muestras.

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `limit` | query | integer | no | `100` | (≥ 1, ≤ 500) |
| `offset` | query | integer | no | `0` | (≥ 0) |
| `include_samples` | query | boolean | no | `false` | Whether to include raw PPG samples in the response |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`HistorySessionResponse[]`)

```json
[
  {
    "id_session": 1,
    "id_wearable": 1,
    "date_time": "2026-10-09T15:30:00",
    "created_at": "2026-10-09T15:30:00",
    "updated_at": "2026-10-09T15:30:00",
    "is_delta_encoded": false,
    "compute_status": "string",
    "measurements": [
      {
        "id_measurement": 1,
        "id_metric_type": 1,
        "metric_name": "string",
        "unit": "string",
        "value": null,
        "error_message": null,
        "recorded_at": "2026-10-09T15:30:00"
      }
    ],
    "samples": [],
    "alerts": [
      {
        "id_alert": 1,
        "severity_name": null,
        "description": "string",
        "created_at": "2026-10-09T15:30:00"
      }
    ],
    "wearable": {
      "id_wearable": 1,
      "id_wearable_model": 1,
      "model": null
    }
  }
]
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://ppg-monitoring-api-j9dr.onrender.com/history/?limit=10&offset=0&include_samples=false" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

### MS-CRUD · Measurements

#### `POST /Measurements/`

_Create Measurement_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/Measurements/` (en la web: `${VITE_CRUD_URL}/Measurements/`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Headers**

```http
Authorization: Bearer <access_token>
Content-Type: application/json
Accept: application/json
```

**Body** (`MeasurementCreate`)

```json
{
  "id_metric_type": 1,
  "id_session": 1,
  "value": 0.0,
  "error_message": "string"
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id_metric_type` | integer | sí | Id Metric Type |
| `id_session` | integer | sí | Id Session |
| `value` | number \| string | sí | Value |
| `error_message` | string \| null | no | Error Message |

**Respuesta 200** (`MeasurementResponse`)

```json
{
  "id_measurement": 1,
  "id_metric_type": 1,
  "id_session": 1,
  "value": "string",
  "error_message": "string",
  "recorded_at": "2026-10-09T15:30:00"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X POST "https://ppg-monitoring-api-j9dr.onrender.com/Measurements/" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"id_metric_type": 1, "id_session": 1, "value": 0.0, "error_message": "string"}'
```

---

#### `GET /Measurements/`

_Get Measurements_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/Measurements/` (en la web: `${VITE_CRUD_URL}/Measurements/`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** **Sí** · `trends`

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `query` | query | string \| null | no | — | Filter records. <miembro>:<valor> |
| `limit` | query | integer \| null | no | — | Maximum number of records to return |
| `offset` | query | integer \| null | no | — | Number of records to skip |
| `orderBy` | query | string \| null | no | — | Field used to order the results |
| `sort` | query | string \| null | no | `"asc"` | Sort direction: asc or desc |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`MeasurementResponse[]`)

```json
[
  {
    "id_measurement": 1,
    "id_metric_type": 1,
    "id_session": 1,
    "value": "string",
    "error_message": "string",
    "recorded_at": "2026-10-09T15:30:00"
  }
]
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://ppg-monitoring-api-j9dr.onrender.com/Measurements/?query=recorded_at__gte:2026-09-01&orderBy=recorded_at&sort=asc&limit=500" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

#### `GET /Measurements/{id_measurement}`

_Get Measurement_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/Measurements/{id_measurement}` (en la web: `${VITE_CRUD_URL}/Measurements/{id_measurement}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id_measurement` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`MeasurementResponse`)

```json
{
  "id_measurement": 1,
  "id_metric_type": 1,
  "id_session": 1,
  "value": "string",
  "error_message": "string",
  "recorded_at": "2026-10-09T15:30:00"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://ppg-monitoring-api-j9dr.onrender.com/Measurements/{id_measurement}" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

#### `PUT /Measurements/{id_measurement}`

_Update Measurement_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/Measurements/{id_measurement}` (en la web: `${VITE_CRUD_URL}/Measurements/{id_measurement}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id_measurement` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Content-Type: application/json
Accept: application/json
```

**Body** (`MeasurementCreate`)

```json
{
  "id_metric_type": 1,
  "id_session": 1,
  "value": 0.0,
  "error_message": "string"
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id_metric_type` | integer | sí | Id Metric Type |
| `id_session` | integer | sí | Id Session |
| `value` | number \| string | sí | Value |
| `error_message` | string \| null | no | Error Message |

**Respuesta 200** (`MeasurementResponse`)

```json
{
  "id_measurement": 1,
  "id_metric_type": 1,
  "id_session": 1,
  "value": "string",
  "error_message": "string",
  "recorded_at": "2026-10-09T15:30:00"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X PUT "https://ppg-monitoring-api-j9dr.onrender.com/Measurements/{id_measurement}" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"id_metric_type": 1, "id_session": 1, "value": 0.0, "error_message": "string"}'
```

---

#### `DELETE /Measurements/{id_measurement}`

_Delete Measurement_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/Measurements/{id_measurement}` (en la web: `${VITE_CRUD_URL}/Measurements/{id_measurement}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id_measurement` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (tomada del código; el OpenAPI no la declara)

```json
{
  "message": "Measurement deleted"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X DELETE "https://ppg-monitoring-api-j9dr.onrender.com/Measurements/{id_measurement}" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

#### `GET /Measurements/session/{id_session}`

_Get Measurements By Session_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/Measurements/session/{id_session}` (en la web: `${VITE_CRUD_URL}/Measurements/session/{id_session}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id_session` | path | integer | sí | — |  |
| `query` | query | string \| null | no | — | Filter records. Example: value__gte:60 |
| `limit` | query | integer \| null | no | — | Maximum number of records to return |
| `offset` | query | integer \| null | no | — | Number of records to skip |
| `orderBy` | query | string \| null | no | — | Field used to order the results |
| `sort` | query | string \| null | no | `"asc"` | Sort direction: asc or desc |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`MeasurementResponse[]`)

```json
[
  {
    "id_measurement": 1,
    "id_metric_type": 1,
    "id_session": 1,
    "value": "string",
    "error_message": "string",
    "recorded_at": "2026-10-09T15:30:00"
  }
]
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://ppg-monitoring-api-j9dr.onrender.com/Measurements/session/{id_session}" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

### MS-CRUD · Metric Types

#### `POST /metric-types/`

_Create Metric Type_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/metric-types/` (en la web: `${VITE_CRUD_URL}/metric-types/`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Headers**

```http
Authorization: Bearer <access_token>
Content-Type: application/json
Accept: application/json
```

**Body** (`MetricTypeCreate`)

```json
{
  "unit": "string",
  "min_value": 0.0,
  "max_value": 0.0,
  "is_derived": false,
  "name": "string"
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `unit` | string | sí | Unit |
| `min_value` | number \| string | sí | Min Value |
| `max_value` | number \| string | sí | Max Value |
| `is_derived` | boolean | no | Is Derived |
| `name` | string | sí | Name |

**Respuesta 200** (`MetricTypeResponse`)

```json
{
  "id_metric_type": 1,
  "unit": "string",
  "min_value": "string",
  "max_value": "string",
  "is_derived": false,
  "name": "string"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X POST "https://ppg-monitoring-api-j9dr.onrender.com/metric-types/" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"unit": "string", "min_value": 0.0, "max_value": 0.0, "is_derived": false, "name": "string"}'
```

---

#### `GET /metric-types/`

_Get Metric Types_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/metric-types/` (en la web: `${VITE_CRUD_URL}/metric-types/`)
- **Autenticación:** pública (sin token)
- **Uso en la web:** **Sí** · catálogos (nombres y unidades de métricas)

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `query` | query | string \| null | no | — | Filter records. <miembro>:<valor> |
| `limit` | query | integer \| null | no | — | Maximum number of records to return |
| `offset` | query | integer \| null | no | — | Number of records to skip |
| `orderBy` | query | string \| null | no | — | Field used to order the results |
| `sort` | query | string \| null | no | `"asc"` | Sort direction: asc or desc |

**Headers**

```http
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`MetricTypeResponse[]`)

```json
[
  {
    "id_metric_type": 1,
    "unit": "string",
    "min_value": "string",
    "max_value": "string",
    "is_derived": false,
    "name": "string"
  }
]
```

**Errores:** `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://ppg-monitoring-api-j9dr.onrender.com/metric-types/"
```

---

#### `GET /metric-types/{id_metric_type}`

_Get Metric Type_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/metric-types/{id_metric_type}` (en la web: `${VITE_CRUD_URL}/metric-types/{id_metric_type}`)
- **Autenticación:** pública (sin token)
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id_metric_type` | path | integer | sí | — |  |

**Headers**

```http
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`MetricTypeResponse`)

```json
{
  "id_metric_type": 1,
  "unit": "string",
  "min_value": "string",
  "max_value": "string",
  "is_derived": false,
  "name": "string"
}
```

**Errores:** `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://ppg-monitoring-api-j9dr.onrender.com/metric-types/{id_metric_type}"
```

---

#### `PUT /metric-types/{id_metric_type}`

_Update Metric Type_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/metric-types/{id_metric_type}` (en la web: `${VITE_CRUD_URL}/metric-types/{id_metric_type}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id_metric_type` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Content-Type: application/json
Accept: application/json
```

**Body** (`MetricTypeCreate`)

```json
{
  "unit": "string",
  "min_value": 0.0,
  "max_value": 0.0,
  "is_derived": false,
  "name": "string"
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `unit` | string | sí | Unit |
| `min_value` | number \| string | sí | Min Value |
| `max_value` | number \| string | sí | Max Value |
| `is_derived` | boolean | no | Is Derived |
| `name` | string | sí | Name |

**Respuesta 200** (`MetricTypeResponse`)

```json
{
  "id_metric_type": 1,
  "unit": "string",
  "min_value": "string",
  "max_value": "string",
  "is_derived": false,
  "name": "string"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X PUT "https://ppg-monitoring-api-j9dr.onrender.com/metric-types/{id_metric_type}" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"unit": "string", "min_value": 0.0, "max_value": 0.0, "is_derived": false, "name": "string"}'
```

---

#### `DELETE /metric-types/{id_metric_type}`

_Delete Metric Type_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/metric-types/{id_metric_type}` (en la web: `${VITE_CRUD_URL}/metric-types/{id_metric_type}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id_metric_type` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (tomada del código; el OpenAPI no la declara)

```json
{
  "message": "Metric type deleted"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X DELETE "https://ppg-monitoring-api-j9dr.onrender.com/metric-types/{id_metric_type}" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

### MS-CRUD · MonitoringSessions

#### `POST /monitoring_sessions/`

_Create Monitoring Session_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/monitoring_sessions/` (en la web: `${VITE_CRUD_URL}/monitoring_sessions/`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Headers**

```http
Authorization: Bearer <access_token>
Content-Type: application/json
Accept: application/json
```

**Body** (`MonitoringSessionCreate`)

```json
{
  "id_compute_status": 1,
  "id_wearable": 1,
  "date_time": "2026-10-09T15:30:00",
  "is_delta_encoded": false
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id_compute_status` | integer | sí | Id Compute Status |
| `id_wearable` | integer \| null | no | Id Wearable |
| `date_time` | string (date-time) | sí | Date Time |
| `is_delta_encoded` | boolean | no | Is Delta Encoded |

**Respuesta 200** (`MonitoringSessionResponse`)

```json
{
  "id_session": 1,
  "id_user": 1,
  "id_wearable": 1,
  "id_compute_status": 1,
  "date_time": "2026-10-09T15:30:00",
  "created_at": "2026-10-09T15:30:00",
  "updated_at": "2026-10-09T15:30:00",
  "is_delta_encoded": false
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X POST "https://ppg-monitoring-api-j9dr.onrender.com/monitoring_sessions/" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"id_compute_status": 1, "id_wearable": 1, "date_time": "2026-10-09T15:30:00", "is_delta_encoded": false}'
```

---

#### `GET /monitoring_sessions/`

_Get Monitoring Sessions_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/monitoring_sessions/` (en la web: `${VITE_CRUD_URL}/monitoring_sessions/`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `query` | query | string \| null | no | — | Filter records. Example: id_user:1 or date_time__gte:1710000000 |
| `limit` | query | integer \| null | no | — | Maximum number of records to return |
| `offset` | query | integer \| null | no | — | Number of records to skip |
| `orderBy` | query | string \| null | no | — | Field used to order the results |
| `sort` | query | string \| null | no | `"asc"` | Sort direction: asc or desc |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`MonitoringSessionResponse[]`)

```json
[
  {
    "id_session": 1,
    "id_user": 1,
    "id_wearable": 1,
    "id_compute_status": 1,
    "date_time": "2026-10-09T15:30:00",
    "created_at": "2026-10-09T15:30:00",
    "updated_at": "2026-10-09T15:30:00",
    "is_delta_encoded": false
  }
]
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://ppg-monitoring-api-j9dr.onrender.com/monitoring_sessions/" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

#### `GET /monitoring_sessions/{id_session}`

_Get Monitoring Session_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/monitoring_sessions/{id_session}` (en la web: `${VITE_CRUD_URL}/monitoring_sessions/{id_session}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id_session` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`MonitoringSessionResponse`)

```json
{
  "id_session": 1,
  "id_user": 1,
  "id_wearable": 1,
  "id_compute_status": 1,
  "date_time": "2026-10-09T15:30:00",
  "created_at": "2026-10-09T15:30:00",
  "updated_at": "2026-10-09T15:30:00",
  "is_delta_encoded": false
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://ppg-monitoring-api-j9dr.onrender.com/monitoring_sessions/{id_session}" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

#### `PUT /monitoring_sessions/{id_session}`

_Update Monitoring Session_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/monitoring_sessions/{id_session}` (en la web: `${VITE_CRUD_URL}/monitoring_sessions/{id_session}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id_session` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Content-Type: application/json
Accept: application/json
```

**Body** (`MonitoringSessionCreate`)

```json
{
  "id_compute_status": 1,
  "id_wearable": 1,
  "date_time": "2026-10-09T15:30:00",
  "is_delta_encoded": false
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id_compute_status` | integer | sí | Id Compute Status |
| `id_wearable` | integer \| null | no | Id Wearable |
| `date_time` | string (date-time) | sí | Date Time |
| `is_delta_encoded` | boolean | no | Is Delta Encoded |

**Respuesta 200** (`MonitoringSessionResponse`)

```json
{
  "id_session": 1,
  "id_user": 1,
  "id_wearable": 1,
  "id_compute_status": 1,
  "date_time": "2026-10-09T15:30:00",
  "created_at": "2026-10-09T15:30:00",
  "updated_at": "2026-10-09T15:30:00",
  "is_delta_encoded": false
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X PUT "https://ppg-monitoring-api-j9dr.onrender.com/monitoring_sessions/{id_session}" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"id_compute_status": 1, "id_wearable": 1, "date_time": "2026-10-09T15:30:00", "is_delta_encoded": false}'
```

---

#### `DELETE /monitoring_sessions/{id_session}`

_Delete Monitoring Session_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/monitoring_sessions/{id_session}` (en la web: `${VITE_CRUD_URL}/monitoring_sessions/{id_session}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** **Sí** · `history` (borrado, con confirmación)

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id_session` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (tomada del código; el OpenAPI no la declara)

```json
{
  "message": "Monitoring session deleted"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X DELETE "https://ppg-monitoring-api-j9dr.onrender.com/monitoring_sessions/{id_session}" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

#### `GET /monitoring_sessions/user/{id_user}`

_Get Monitoring Sessions By User_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/monitoring_sessions/user/{id_user}` (en la web: `${VITE_CRUD_URL}/monitoring_sessions/user/{id_user}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id_user` | path | integer | sí | — |  |
| `query` | query | string \| null | no | — | Filter records. <miembro>:<valor> |
| `limit` | query | integer \| null | no | — | Maximum number of records to return |
| `offset` | query | integer \| null | no | — | Number of records to skip |
| `orderBy` | query | string \| null | no | — | Field used to order the results |
| `sort` | query | string \| null | no | `"asc"` | Sort direction: asc or desc |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`MonitoringSessionResponse[]`)

```json
[
  {
    "id_session": 1,
    "id_user": 1,
    "id_wearable": 1,
    "id_compute_status": 1,
    "date_time": "2026-10-09T15:30:00",
    "created_at": "2026-10-09T15:30:00",
    "updated_at": "2026-10-09T15:30:00",
    "is_delta_encoded": false
  }
]
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://ppg-monitoring-api-j9dr.onrender.com/monitoring_sessions/user/{id_user}" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

#### `POST /monitoring_sessions/batch`

_Create Monitoring Session Batch_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/monitoring_sessions/batch` (en la web: `${VITE_CRUD_URL}/monitoring_sessions/batch`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No
- **Nota:** Solo existe en la rama desplegada (`origin/optimizacion`), no en `main`.

**Headers**

```http
Authorization: Bearer <access_token>
Content-Type: application/json
Accept: application/json
```

**Body** (`MonitoringSessionBatchCreate`)

```json
{
  "id_compute_status": 1,
  "id_wearable": 1,
  "date_time": "2026-10-09T15:30:00",
  "is_delta_encoded": false,
  "samples": [],
  "measurements": [],
  "alert": {
    "id_severity_level": 1,
    "description": "string"
  }
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id_compute_status` | integer | sí | Id Compute Status |
| `id_wearable` | integer \| null | no | Id Wearable |
| `date_time` | string (date-time) | sí | Date Time |
| `is_delta_encoded` | boolean | no | Is Delta Encoded |
| `samples` | BatchSampleItem[] | no | Samples |
| `measurements` | BatchMeasurementItem[] | no | Measurements |
| `alert` | BatchAlertItem \| null | no |  |

**Respuesta 200** (`MonitoringSessionBatchResponse`)

```json
{
  "id_session": 1,
  "id_user": 1,
  "samples_inserted": 1,
  "measurement_ids": [
    1
  ],
  "alert_id": 1
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X POST "https://ppg-monitoring-api-j9dr.onrender.com/monitoring_sessions/batch" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"id_compute_status": 1, "id_wearable": 1, "date_time": "2026-10-09T15:30:00", "is_delta_encoded": false, "samples": [], "measurements": [], "alert": {"id_severity_level": 1, "description": "string"}}'
```

---

### MS-CRUD · PpgSamples

#### `POST /ppg_samples/`

_Create Sample_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/ppg_samples/` (en la web: `${VITE_CRUD_URL}/ppg_samples/`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Headers**

```http
Authorization: Bearer <access_token>
Content-Type: application/json
Accept: application/json
```

**Body** (`PpgSampleCreate`)

```json
{
  "id_session": 1,
  "ts": 1,
  "green": 1,
  "red": 1,
  "ir": 1
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id_session` | integer | sí | Id Session |
| `ts` | integer | sí | Ts |
| `green` | integer | sí | Green |
| `red` | integer \| null | no | Red |
| `ir` | integer \| null | no | Ir |

**Respuesta 200** (`PpgSampleResponse`)

```json
{
  "id_ppg_sample": 1,
  "id_session": 1,
  "ts": 1,
  "green": 1,
  "red": 1,
  "ir": 1
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X POST "https://ppg-monitoring-api-j9dr.onrender.com/ppg_samples/" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"id_session": 1, "ts": 1, "green": 1, "red": 1, "ir": 1}'
```

---

#### `GET /ppg_samples/`

_Get Samples_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/ppg_samples/` (en la web: `${VITE_CRUD_URL}/ppg_samples/`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `query` | query | string \| null | no | — | Filter records. <miembro>:<valor> |
| `limit` | query | integer \| null | no | — | Maximum number of records to return |
| `offset` | query | integer \| null | no | — | Number of records to skip |
| `orderBy` | query | string \| null | no | — | Field used to order the results |
| `sort` | query | string \| null | no | `"asc"` | Sort direction: asc or desc |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`PpgSampleResponse[]`)

```json
[
  {
    "id_ppg_sample": 1,
    "id_session": 1,
    "ts": 1,
    "green": 1,
    "red": 1,
    "ir": 1
  }
]
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://ppg-monitoring-api-j9dr.onrender.com/ppg_samples/" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

#### `GET /ppg_samples/session/{id_session}`

_Get Samples By Session_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/ppg_samples/session/{id_session}` (en la web: `${VITE_CRUD_URL}/ppg_samples/session/{id_session}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** Opcional · señal de una sesión aparte

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id_session` | path | integer | sí | — |  |
| `query` | query | string \| null | no | — |  |
| `limit` | query | integer \| null | no | — |  |
| `offset` | query | integer \| null | no | — |  |
| `orderBy` | query | string \| null | no | — |  |
| `sort` | query | string \| null | no | `"asc"` |  |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`PpgSampleResponse[]`)

```json
[
  {
    "id_ppg_sample": 1,
    "id_session": 1,
    "ts": 1,
    "green": 1,
    "red": 1,
    "ir": 1
  }
]
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://ppg-monitoring-api-j9dr.onrender.com/ppg_samples/session/{id_session}" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

#### `DELETE /ppg_samples/{id_sample}`

_Delete Sample_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/ppg_samples/{id_sample}` (en la web: `${VITE_CRUD_URL}/ppg_samples/{id_sample}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id_sample` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (tomada del código; el OpenAPI no la declara)

```json
{
  "message": "PPG sample deleted"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X DELETE "https://ppg-monitoring-api-j9dr.onrender.com/ppg_samples/{id_sample}" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

#### `PUT /ppg_samples/{id_sample}`

_Update Sample_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/ppg_samples/{id_sample}` (en la web: `${VITE_CRUD_URL}/ppg_samples/{id_sample}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id_sample` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Content-Type: application/json
Accept: application/json
```

**Body** (`PpgSampleCreate`)

```json
{
  "id_session": 1,
  "ts": 1,
  "green": 1,
  "red": 1,
  "ir": 1
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id_session` | integer | sí | Id Session |
| `ts` | integer | sí | Ts |
| `green` | integer | sí | Green |
| `red` | integer \| null | no | Red |
| `ir` | integer \| null | no | Ir |

**Respuesta 200** (`PpgSampleResponse`)

```json
{
  "id_ppg_sample": 1,
  "id_session": 1,
  "ts": 1,
  "green": 1,
  "red": 1,
  "ir": 1
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X PUT "https://ppg-monitoring-api-j9dr.onrender.com/ppg_samples/{id_sample}" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"id_session": 1, "ts": 1, "green": 1, "red": 1, "ir": 1}'
```

---

#### `POST /ppg_samples/bulk`

_Create Samples Bulk_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/ppg_samples/bulk` (en la web: `${VITE_CRUD_URL}/ppg_samples/bulk`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Headers**

```http
Authorization: Bearer <access_token>
Content-Type: application/json
Accept: application/json
```

**Body** (`PpgSampleCreate[]`)

```json
[
  {
    "id_session": 1,
    "ts": 1,
    "green": 1,
    "red": 1,
    "ir": 1
  }
]
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id_session` | integer | sí | Id Session |
| `ts` | integer | sí | Ts |
| `green` | integer | sí | Green |
| `red` | integer \| null | no | Red |
| `ir` | integer \| null | no | Ir |

**Respuesta 200** (tomada del código; el OpenAPI no la declara)

```json
{
  "inserted": 250
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X POST "https://ppg-monitoring-api-j9dr.onrender.com/ppg_samples/bulk" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '[{"id_session": 1, "ts": 1, "green": 1, "red": 1, "ir": 1}]'
```

---

### MS-CRUD · Severity Levels

#### `POST /severity-levels/`

_Create Severity_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/severity-levels/` (en la web: `${VITE_CRUD_URL}/severity-levels/`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Headers**

```http
Authorization: Bearer <access_token>
Content-Type: application/json
Accept: application/json
```

**Body** (`SeverityLevelCreate`)

```json
{
  "name": "string",
  "description": "string"
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `name` | string | sí | Name |
| `description` | string | sí | Description |

**Respuesta 200** (`SeverityLevelResponse`)

```json
{
  "id_severity_level": 1,
  "name": "string",
  "description": "string"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X POST "https://ppg-monitoring-api-j9dr.onrender.com/severity-levels/" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "string", "description": "string"}'
```

---

#### `GET /severity-levels/`

_Get Severities_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/severity-levels/` (en la web: `${VITE_CRUD_URL}/severity-levels/`)
- **Autenticación:** pública (sin token)
- **Uso en la web:** **Sí** · catálogos (severidad de alertas)

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `query` | query | string \| null | no | — | Filter records. <miembro>:<valor> |
| `limit` | query | integer \| null | no | — | Maximum number of records to return |
| `offset` | query | integer \| null | no | — | Number of records to skip |
| `orderBy` | query | string \| null | no | — | Field used to order the results |
| `sort` | query | string \| null | no | `"asc"` | Sort direction: asc or desc |

**Headers**

```http
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`SeverityLevelResponse[]`)

```json
[
  {
    "id_severity_level": 1,
    "name": "string",
    "description": "string"
  }
]
```

**Errores:** `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://ppg-monitoring-api-j9dr.onrender.com/severity-levels/"
```

---

#### `GET /severity-levels/{id_severity_level}`

_Get Severity_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/severity-levels/{id_severity_level}` (en la web: `${VITE_CRUD_URL}/severity-levels/{id_severity_level}`)
- **Autenticación:** pública (sin token)
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id_severity_level` | path | integer | sí | — |  |

**Headers**

```http
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`SeverityLevelResponse`)

```json
{
  "id_severity_level": 1,
  "name": "string",
  "description": "string"
}
```

**Errores:** `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://ppg-monitoring-api-j9dr.onrender.com/severity-levels/{id_severity_level}"
```

---

#### `PUT /severity-levels/{id_severity_level}`

_Update Severity_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/severity-levels/{id_severity_level}` (en la web: `${VITE_CRUD_URL}/severity-levels/{id_severity_level}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id_severity_level` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Content-Type: application/json
Accept: application/json
```

**Body** (`SeverityLevelCreate`)

```json
{
  "name": "string",
  "description": "string"
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `name` | string | sí | Name |
| `description` | string | sí | Description |

**Respuesta 200** (`SeverityLevelResponse`)

```json
{
  "id_severity_level": 1,
  "name": "string",
  "description": "string"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X PUT "https://ppg-monitoring-api-j9dr.onrender.com/severity-levels/{id_severity_level}" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "string", "description": "string"}'
```

---

#### `DELETE /severity-levels/{id_severity_level}`

_Delete Severity_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/severity-levels/{id_severity_level}` (en la web: `${VITE_CRUD_URL}/severity-levels/{id_severity_level}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id_severity_level` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (tomada del código; el OpenAPI no la declara)

```json
{
  "detail": "Severity deleted successfully"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X DELETE "https://ppg-monitoring-api-j9dr.onrender.com/severity-levels/{id_severity_level}" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

### MS-CRUD · Wearables

#### `POST /wearables/`

_Create Wearable_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/wearables/` (en la web: `${VITE_CRUD_URL}/wearables/`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Headers**

```http
Authorization: Bearer <access_token>
Content-Type: application/json
Accept: application/json
```

**Body** (`WearableCreate`)

```json
{
  "id_wearable_model": 1
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id_wearable_model` | integer | sí | Id Wearable Model |

**Respuesta 200** (`WearableResponse`)

```json
{
  "id_wearable": 1,
  "id_user": 1,
  "id_wearable_model": 1,
  "created_at": "2026-10-09T15:30:00",
  "updated_at": "2026-10-09T15:30:00"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X POST "https://ppg-monitoring-api-j9dr.onrender.com/wearables/" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"id_wearable_model": 1}'
```

---

#### `GET /wearables/`

_Get Wearables_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/wearables/` (en la web: `${VITE_CRUD_URL}/wearables/`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** **Sí** · `profile` (relojes registrados)

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `query` | query | string \| null | no | — | Filter records. Example: id_user:1 or id_wearable_model:2 |
| `limit` | query | integer \| null | no | — | Maximum number of records to return |
| `offset` | query | integer \| null | no | — | Number of records to skip |
| `orderBy` | query | string \| null | no | — | Field used to order the results |
| `sort` | query | string \| null | no | `"asc"` | Sort direction: asc or desc |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`WearableResponse[]`)

```json
[
  {
    "id_wearable": 1,
    "id_user": 1,
    "id_wearable_model": 1,
    "created_at": "2026-10-09T15:30:00",
    "updated_at": "2026-10-09T15:30:00"
  }
]
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://ppg-monitoring-api-j9dr.onrender.com/wearables/" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

#### `GET /wearables/user/{id_user}`

_Get User Wearables_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/wearables/user/{id_user}` (en la web: `${VITE_CRUD_URL}/wearables/user/{id_user}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id_user` | path | integer | sí | — |  |
| `query` | query | string \| null | no | — | Filter records. <miembro>:<valor> |
| `limit` | query | integer \| null | no | — | Maximum number of records to return |
| `offset` | query | integer \| null | no | — | Number of records to skip |
| `orderBy` | query | string \| null | no | — | Field used to order the results |
| `sort` | query | string \| null | no | `"asc"` | Sort direction: asc or desc |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`WearableResponse[]`)

```json
[
  {
    "id_wearable": 1,
    "id_user": 1,
    "id_wearable_model": 1,
    "created_at": "2026-10-09T15:30:00",
    "updated_at": "2026-10-09T15:30:00"
  }
]
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://ppg-monitoring-api-j9dr.onrender.com/wearables/user/{id_user}" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

#### `GET /wearables/{id_wearable}`

_Get Wearable_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/wearables/{id_wearable}` (en la web: `${VITE_CRUD_URL}/wearables/{id_wearable}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id_wearable` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`WearableResponse`)

```json
{
  "id_wearable": 1,
  "id_user": 1,
  "id_wearable_model": 1,
  "created_at": "2026-10-09T15:30:00",
  "updated_at": "2026-10-09T15:30:00"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://ppg-monitoring-api-j9dr.onrender.com/wearables/{id_wearable}" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

#### `PUT /wearables/{id_wearable}`

_Update Wearable_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/wearables/{id_wearable}` (en la web: `${VITE_CRUD_URL}/wearables/{id_wearable}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id_wearable` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Content-Type: application/json
Accept: application/json
```

**Body** (`WearableCreate`)

```json
{
  "id_wearable_model": 1
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id_wearable_model` | integer | sí | Id Wearable Model |

**Respuesta 200** (`WearableResponse`)

```json
{
  "id_wearable": 1,
  "id_user": 1,
  "id_wearable_model": 1,
  "created_at": "2026-10-09T15:30:00",
  "updated_at": "2026-10-09T15:30:00"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X PUT "https://ppg-monitoring-api-j9dr.onrender.com/wearables/{id_wearable}" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"id_wearable_model": 1}'
```

---

#### `DELETE /wearables/{id_wearable}`

_Delete Wearable_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/wearables/{id_wearable}` (en la web: `${VITE_CRUD_URL}/wearables/{id_wearable}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id_wearable` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (tomada del código; el OpenAPI no la declara)

```json
{
  "message": "Wearable deleted"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X DELETE "https://ppg-monitoring-api-j9dr.onrender.com/wearables/{id_wearable}" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

### MS-CRUD · Wearable Models

#### `POST /wearable-models/`

_Create Model_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/wearable-models/` (en la web: `${VITE_CRUD_URL}/wearable-models/`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Headers**

```http
Authorization: Bearer <access_token>
Content-Type: application/json
Accept: application/json
```

**Body** (`WearableModelCreate`)

```json
{
  "brand": "string",
  "model": "string"
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `brand` | string | sí | Brand |
| `model` | string | sí | Model |

**Respuesta 200** (`WearableModelResponse`)

```json
{
  "id_wearable_model": 1,
  "brand": "string",
  "model": "string"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X POST "https://ppg-monitoring-api-j9dr.onrender.com/wearable-models/" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"brand": "string", "model": "string"}'
```

---

#### `GET /wearable-models/`

_Get Models_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/wearable-models/` (en la web: `${VITE_CRUD_URL}/wearable-models/`)
- **Autenticación:** pública (sin token)
- **Uso en la web:** **Sí** · catálogos (nombre del reloj)

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `query` | query | string \| null | no | — | Filter records. <miembro>:<valor> |
| `limit` | query | integer \| null | no | — | Maximum number of records to return |
| `offset` | query | integer \| null | no | — | Number of records to skip |
| `orderBy` | query | string \| null | no | — | Field used to order the results |
| `sort` | query | string \| null | no | `"asc"` | Sort direction: asc or desc |

**Headers**

```http
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`WearableModelResponse[]`)

```json
[
  {
    "id_wearable_model": 1,
    "brand": "string",
    "model": "string"
  }
]
```

**Errores:** `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://ppg-monitoring-api-j9dr.onrender.com/wearable-models/"
```

---

#### `GET /wearable-models/{model_id}`

_Get Model_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/wearable-models/{model_id}` (en la web: `${VITE_CRUD_URL}/wearable-models/{model_id}`)
- **Autenticación:** pública (sin token)
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `model_id` | path | integer | sí | — |  |

**Headers**

```http
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`WearableModelResponse`)

```json
{
  "id_wearable_model": 1,
  "brand": "string",
  "model": "string"
}
```

**Errores:** `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://ppg-monitoring-api-j9dr.onrender.com/wearable-models/{model_id}"
```

---

#### `PUT /wearable-models/{model_id}`

_Update Model_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/wearable-models/{model_id}` (en la web: `${VITE_CRUD_URL}/wearable-models/{model_id}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `model_id` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Content-Type: application/json
Accept: application/json
```

**Body** (`WearableModelCreate`)

```json
{
  "brand": "string",
  "model": "string"
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `brand` | string | sí | Brand |
| `model` | string | sí | Model |

**Respuesta 200** (`WearableModelResponse`)

```json
{
  "id_wearable_model": 1,
  "brand": "string",
  "model": "string"
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X PUT "https://ppg-monitoring-api-j9dr.onrender.com/wearable-models/{model_id}" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"brand": "string", "model": "string"}'
```

---

#### `DELETE /wearable-models/{model_id}`

_Delete Model_

- **URL:** `https://ppg-monitoring-api-j9dr.onrender.com/wearable-models/{model_id}` (en la web: `${VITE_CRUD_URL}/wearable-models/{model_id}`)
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `model_id` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 204:** sin cuerpo

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X DELETE "https://ppg-monitoring-api-j9dr.onrender.com/wearable-models/{model_id}" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

## MS-PPG

- **Base URL:** `https://heartsense-backend.onrender.com` · la web **no** lo consume
- **Swagger:** https://heartsense-backend.onrender.com/docs · **OpenAPI:** https://heartsense-backend.onrender.com/openapi.json (título «FastAPI», versión 0.1.0)

### MS-PPG · ppg

#### `POST /ppg/validate`

_Validate Ppg_

- **URL:** `https://heartsense-backend.onrender.com/ppg/validate`
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No
- **Nota:** Lo usa solo la app Flutter.

**Headers**

```http
Authorization: Bearer <access_token>
Content-Type: application/json
Accept: application/json
```

**Body** (`PPGDataRequest`)

```json
{
  "is_delta_encoded": false,
  "id_wearable": 1,
  "data": [
    {
      "timestamp": 1,
      "red": 1,
      "ir": 1,
      "green": 1
    }
  ]
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `is_delta_encoded` | boolean | sí | Is Delta Encoded |
| `id_wearable` | integer \| null | no | Id Wearable |
| `data` | PPGDataPoint[] | sí | Data |

**Respuesta 200** (`ResponseModel_ValidationResult_`)

```json
{
  "status": 1,
  "message": "string",
  "data": {
    "red_valid": false,
    "ir_valid": false,
    "green_valid": false,
    "errors": [
      null
    ]
  }
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X POST "https://heartsense-backend.onrender.com/ppg/validate" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"is_delta_encoded": false, "id_wearable": 1, "data": [{"timestamp": 1, "red": 1, "ir": 1, "green": 1}]}'
```

---

#### `POST /ppg/upload`

_Upload Ppg_

- **URL:** `https://heartsense-backend.onrender.com/ppg/upload`
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No
- **Nota:** Lo usa solo la app Flutter. La web **no** envía señal a MS-PPG.

**Headers**

```http
Authorization: Bearer <access_token>
Content-Type: application/json
Accept: application/json
```

**Body** (`PPGDataRequest`)

```json
{
  "is_delta_encoded": false,
  "id_wearable": 1,
  "data": [
    {
      "timestamp": 1,
      "red": 1,
      "ir": 1,
      "green": 1
    }
  ]
}
```

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `is_delta_encoded` | boolean | sí | Is Delta Encoded |
| `id_wearable` | integer \| null | no | Id Wearable |
| `data` | PPGDataPoint[] | sí | Data |

**Respuesta 201** (`ResponseModel_PPGDataResponse_`)

```json
{
  "status": 1,
  "message": "string",
  "data": {
    "record_id": 1,
    "processing_result": null,
    "id_session": 1,
    "measurement_ids": [
      1
    ],
    "alert_id": 1,
    "persistence_status": "string",
    "persistence_warning": "string"
  }
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X POST "https://heartsense-backend.onrender.com/ppg/upload" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"is_delta_encoded": false, "id_wearable": 1, "data": [{"timestamp": 1, "red": 1, "ir": 1, "green": 1}]}'
```

---

#### `GET /ppg/results/{id}`

_Get Ppg Result_

- **URL:** `https://heartsense-backend.onrender.com/ppg/results/{id}`
- **Autenticación:** `Authorization: Bearer <access_token>` **obligatorio**
- **Uso en la web:** No
- **Nota:** Lo usa solo la app Flutter.

**Parámetros**

| Nombre | En | Tipo | Obligatorio | Por defecto | Descripción |
|---|---|---|---|---|---|
| `id` | path | integer | sí | — |  |

**Headers**

```http
Authorization: Bearer <access_token>
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`ResponseModel_PPGProcessingResult_`)

```json
{
  "status": 1,
  "message": "string",
  "data": {
    "id": 1,
    "heart_rate": 0.0,
    "heart_rate_variability": 0.0,
    "tachycardia_detected": false,
    "blood_oxygen_level": 0.0,
    "blood_oxygen_level_warning": "string",
    "af_detected": false,
    "af_confidence": 0.0,
    "af_inference_warning": "string",
    "status": "string",
    "total_duration_sec": 0.0,
    "windows": [
      null
    ]
  }
}
```

**Errores:** `401`, `422` (formato en §1.6)

**Ejemplo**

```bash
curl -X GET "https://heartsense-backend.onrender.com/ppg/results/{id}" \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

---

### MS-PPG · General

#### `GET /`

_Health Check_

- **URL:** `https://heartsense-backend.onrender.com/`
- **Autenticación:** pública (sin token)
- **Uso en la web:** No

**Headers**

```http
Accept: application/json
```

**Body:** ninguno

**Respuesta 200** (`ResponseModel_NoneType_`)

```json
{
  "status": 1,
  "message": "string",
  "data": null
}
```

**Ejemplo**

```bash
curl -X GET "https://heartsense-backend.onrender.com/"
```

---
