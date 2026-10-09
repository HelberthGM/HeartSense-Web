# Peticiones a MS-Auth

> Referencia de los endpoints de **MS-Auth** (cuenta y sesión) para la web React.
> **Generado el 09-oct-2026** a partir del `/openapi.json` de **producción** (Render), así que refleja lo desplegado.
> Las respuestas y errores que el OpenAPI no declara se tomaron del código del servicio y están marcados así.
> Los ejemplos JSON se construyen desde los esquemas: sus valores son de muestra.

## 1. Cómo acceder

### 1.1 Servicio

| Servicio | Base URL | Variable en la web |
|---|---|---|
| MS-Auth | `https://heartsense-authentication.onrender.com` | `VITE_AUTH_URL` |

El servicio publica su documentación interactiva en `<base>/docs` (Swagger; permite probar las peticiones con el botón *Authorize*) y la especificación en `<base>/openapi.json`.

### 1.2 Autenticación

1. `POST /auth/login` con `email` y `password` devuelve un `access_token` (60 min por defecto) y un `refresh_token` (30 días por defecto).
2. Las rutas protegidas se llaman con `Authorization: Bearer <access_token>`.
3. Cada token lleva un campo `type` (`access` o `refresh`). Las rutas protegidas solo aceptan el `access`; el `refresh` solo sirve en `POST /auth/refresh`.
4. Ante un `401`, la web llama una vez a `POST /auth/refresh` con el `refresh_token`, guarda el nuevo access y reintenta. Si vuelve a fallar, cierra la sesión.
5. En la web el access va **en memoria** y el refresh en `sessionStorage`. Nunca `localStorage`.

### 1.3 Headers comunes

```http
Authorization: Bearer <access_token>   # solo en rutas protegidas
Content-Type: application/json         # solo si hay body
Accept: application/json
```

### 1.4 CORS (navegador)

- Los orígenes permitidos se configuran en la variable `FRONTEND_URL` del servicio (lista separada por comas).
- Hoy acepta `http://localhost:3000` y **rechaza `http://localhost:5173`** (el puerto por defecto de Vite). Para desarrollar sin cambiar la configuración, levanta Vite en el puerto **3000** o usa el proxy de Vite.
- Para producción hay que añadir el dominio de la web a `FRONTEND_URL` en Render.

### 1.5 *Cold start*

El servicio está en el plan gratuito de Render y se duerme. La primera petición puede tardar **hasta ~2 minutos**. La web hace ping a `GET /` al abrirse y muestra un aviso mientras despierta.

### 1.6 Errores

| Código | Cuándo | Cuerpo |
|---|---|---|
| `400` | Regla de negocio (p. ej. usuario ya existe) | `{"detail": "User already exists"}` |
| `401` | Sin token, token vencido, inválido o del tipo equivocado; credenciales malas; usuario inactivo | `{"detail": "Invalid or expired token"}` · `{"detail": "Invalid credentials"}` · `{"detail": "Inactive user"}` |
| `404` | Recurso referenciado inexistente | `{"detail": "City not found"}` |
| `422` | Body inválido (validación de FastAPI) | `{"detail": [{"loc": ["body", "email"], "msg": "...", "type": "..."}]}` |

### 1.7 Producción tiene datos reales

Son cuentas reales. Prueba el login con tu propia cuenta. Registrar usuarios en producción exige permiso del equipo y una cuenta de prueba.

## Índice de endpoints

| Servicio | Método | Ruta | Auth | Uso en la web |
|---|---|---|---|---|
| MS-Auth | `POST` | `/auth/register` | pública | **Sí** · `auth` (registro) |
| MS-Auth | `POST` | `/auth/login` | pública | **Sí** · `auth` (login) |
| MS-Auth | `POST` | `/auth/refresh` | pública | **Sí** · `shared/api` (renovar el access ante un 401) |
| MS-Auth | `GET` | `/auth/me` | Bearer | **Sí** · `shared/auth`, `profile` |
| MS-Auth | `GET` | `/auth/verify` | Bearer | No |
| MS-Auth | `GET` | `/` | pública | **Sí** · ping de *cold start* (`WakeUpBanner`) |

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
