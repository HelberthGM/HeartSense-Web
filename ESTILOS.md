# Especificación de diseño para la versión Web de HeartSense

> **Propósito:** documento para generar la versión web de HeartSense con identidad visual consistente con la app Flutter.
>
> **Uso:** adjuntar como contexto al generar cualquier UI. Si hay conflicto entre este documento y el código Flutter existente, **este documento manda** para la web; el Flutter se documenta como origen, no como verdad absoluta.
>
> **Estado de los tokens:** los valores de tipografía y color provienen de `lib/app/app_typography.dart` y del inventario de colores del repo. Los valores marcados `⚠️ PROVISIONAL` no están documentados en Flutter y deben validarse con diseño antes de considerarse definitivos.

---

## 0. Instrucciones de uso

1. **Prohibido inventar colores.** Todo color debe salir de la sección [3](#3-tokens-de-color). Si falta un token, decláralo como `⚠️ PROVISIONAL` y justifícalo.
2. **Prohibido inventar tipografías.** La única familia es **Inter**. No uses Roboto, Poppins, Montserrat ni fallbacks que no sean los indicados.
3. **Usa tokens semánticos**, no primitivos, al construir componentes (`--hs-color-bg`, no `--hs-rose-200`).
4. **Contraste obligatorio:** todo texto debe cumplir WCAG AA (4.5:1 normal, 3:1 ≥18.66px bold o ≥24px). Si un par no cumple, corrígelo y anótalo.
5. **No uses `Colors.*` genéricos** (`red`, `green`, `grey`) traducidos a `red`/`green`/`gray` de CSS. Usa los tokens de estado.
6. **No tintes assets.** Los SVG/PNG conservan sus colores internos salvo que este documento indique lo contrario.
7. Salida esperada: HTML + CSS con variables CSS (`:root`), o Tailwind con `theme.extend` mapeado 1:1 a los tokens de la sección [8](#8-bloque-json-de-tokens).

---

## 1. Stack objetivo

| Capa | Recomendación |
|---|---|
| Fuente | Google Fonts — `Inter` (`wght 400,500,600,700,800`) |
| Estilos | CSS custom properties + utilidades, o Tailwind configurado desde [§8](#8-bloque-json-de-tokens) |
| Iconografía | SVG inline con `currentColor` **solo** para iconos de UI nuevos. Los assets de marca se usan tal cual. |
| Export PDF | HTML → PDF con Inter embebida (no usar fuente por defecto de la librería PDF) |

---

## 2. Tipografía

### 2.1 Familia

```css
--hs-font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
```

- Carga: `https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap`
- `font-feature-settings: 'cv11', 'ss01'` ⚠️ PROVISIONAL (opcional, para consistencia con Flutter)
- `letter-spacing: 0` en **todos** los estilos (viene forzado en Flutter).

### 2.2 Escala

Raíz asumida: `16px = 1rem`.

| Token | rem | px | Peso | line-height | Uso |
|---|---:|---:|---:|---:|---|
| `--hs-text-display-lg` | 2.25rem | 36 | 500 | 1.0 | Títulos muy grandes |
| `--hs-text-display-md` | 1.875rem | 30 | 500 | 1.0 | Encabezados destacados |
| `--hs-text-display-sm` | 1.6875rem | 27 | 500 | 1.0 | Encabezados grandes |
| `--hs-text-headline-lg` | 1.5625rem | 25 | 500 | 1.0 | Títulos principales |
| `--hs-text-headline-md` | 1.375rem | 22 | 500 | 1.0 | Encabezados secundarios |
| `--hs-text-headline-sm` | 1.25rem | 20 | 500 | 1.0 | Encabezados de sección |
| `--hs-text-title-lg` | 1.125rem | 18 | 500 | 1.0 | AppBar / título de tarjeta |
| `--hs-text-title-md` | 1rem | 16 | 500 | 1.0 | Títulos de control y botón |
| `--hs-text-title-sm` | 0.875rem | 14 | 500 | 1.0 | Títulos compactos |
| `--hs-text-body-lg` | 0.875rem | 14 | 400 | 1.25 | Texto principal |
| `--hs-text-body-md` | 0.8125rem | 13 | 400 | 1.25 | Texto secundario |
| `--hs-text-body-sm` | 0.6875rem | 11 | 400 | 1.2 | Texto auxiliar |
| `--hs-text-label-lg` | 0.875rem | 14 | 500 | 1.0 | Etiquetas y botones |
| `--hs-text-label-md` | 0.8125rem | 13 | 500 | 1.0 | Etiquetas medianas |
| `--hs-text-label-sm` | 0.6875rem | 11 | 500 | 1.0 | Etiquetas pequeñas |

**Pesos adicionales permitidos en pantallas específicas** (siempre Inter, nunca otra familia):

- Captura PPG / dispositivos: `400, 500, 600, 700`
- Resultados y reportes clínicos: `600, 700, 800`

### 2.3 Botones — resumen

| Componente | Token | Tamaño / peso |
|---|---|---|
| TextButton | `label-lg` | 14 px / 500 |
| ElevatedButton | `title-md` | 16 px / 500 |
| FilledButton | `title-md` | 16 px / 500 |
| `AppActionButton` | `title-md` | 16 px / 500, `line-height: 1`, `letter-spacing: 0` |

### 2.4 Regla de PDF

En la versión web, el reporte PDF **debe** generar HTML con `font-family: 'Inter'` y embeber la fuente al exportar.
> En Flutter esto es un bug conocido (`ppg_report_export.dart` usa la fuente por defecto del paquete `pdf`). **No replicar el bug.**

---

## 3. Tokens de color

### 3.1 Primitivos

#### Rosa de marca

| Token | Hex | Notas |
|---|---:|---|
| `--hs-rose-50` | `#FFFBFC` | Casi blanco |
| `--hs-rose-100` | `#FBEDEE` | Fondo rosado muy claro |
| `--hs-rose-200` | `#F7E7EA` | Fondo rosado claro |
| `--hs-rose-300` | `#F6CDD1` | Borde/acento claro |
| `--hs-rose-400` | `#E9C2C2` | **Botón principal** (color base de marca) |
| `--hs-rose-500` | `#E7C0C5` | Botón / selección |
| `--hs-rose-600` | `#D9A8A8` | Botón alterno (login/registro) |
| `--hs-rose-700` | `#D18494` | Gráficas / señal PPG |
| `--hs-rose-800` | `#B95F72` | Estado seleccionado, acentos fuertes |
| `--hs-rose-900` | `#7A5060` | Texto secundario sobre claro |

#### Superficies / fondos

| Token | Hex | Uso |
|---|---:|---|
| `--hs-surface` | `#FFFFFF` | Tarjetas, modales |
| `--hs-bg-default` | `#F3EFF1` | Splash, login, pantallas principales |
| `--hs-bg-scan` | `#F4EEF2` | Escaneo, configuración |
| `--hs-bg-capture` | `#F4F1F3` | Captura, registros, selección |
| `--hs-bg-info` | `#F0EFF7` | Información cardiovascular (lavanda) |
| `--hs-bg-results` | `#F6F2F5` | Resultados |

#### Tinta / neutros

| Token | Hex | Uso |
|---|---:|---|
| `--hs-ink-900` | `#1F1F1F` | **Texto global** |
| `--hs-ink-850` | `#1B1720` | Texto/elementos oscuros |
| `--hs-ink-800` | `#2C2A31` | Texto de componentes |
| `--hs-ink-500` | `#7A5060` | Texto secundario (malva) |
| `--hs-ink-300` | `#CFD0D2` | Botones deshabilitados |
| `--hs-ink-000` | `#FFFFFF` | Texto/iconos sobre oscuro |

#### Estados

Se consolidan a **un** tono sólido + **un** tono de texto sobre tinte + **un** fondo por estado. Las variantes adicionales del inventario quedan **deprecadas**.

| Estado | Sólido | Texto sobre tinte | Fondo tinte |
|---|---:|---:|---:|
| ✅ Success | `--hs-success` `#2F7E3A` | `--hs-success-ink` `#2F7E3A` | `--hs-success-bg` `#E9F7EC` |
| ⚠️ Warning | `--hs-warning` `#E0AF3A` | `--hs-warning-ink` `#B67A15` | `--hs-warning-bg` `#F6F1E7` |
| ❌ Error | `--hs-error` `#C7433D` | `--hs-error-ink` `#B23B3B` | `--hs-error-bg` `#FFECEB` |
| ℹ️ Info | `--hs-info` `#6E74D5` | `--hs-info-ink` `#5B62B8` | `--hs-info-bg` `#E8EEF8` |

> **Deprecados (no usar en web):** `#367B31`, `#4B8F47`, `#67C957`, `#77D96B`, `#7BE27C`, `#2F8B44`, `#4AB7A5`, `#6BBF62` (verdes); `#E4B13F`, `#8B6B20`, `#E39D46` (amarillos); `#C9463D`, `#D83E36`, `#E14B4B`, `#D96A6F`, `#DE6560`, `#E07F7A`, `#E56C68`, `#E78D86`, `#EEC6C5`, `#E18A97`, `#8C3B4E` (rojos/rosas de error); `#BFD3EA`, `#DCE3EC`, `#D7D2E9`, `#5B62B8` (azules informativos, salvo `info-ink`).

#### Sombras y overlays

| Token | Valor | Uso |
|---|---|---|
| `--hs-shadow-sm` | `0 1px 2px rgba(0,0,0,0.08)` | Cards |
| `--hs-shadow-md` | `0 2px 8px rgba(0,0,0,0.10)` | Modales |
| `--hs-shadow-lg` | `0 4px 16px rgba(0,0,0,0.14)` | Diálogos |
| `--hs-overlay` | `rgba(0,0,0,0.88)` | Fondo modal (`#E0000000`) |
| `--hs-scrim` | `rgba(0,0,0,0.13)` | Backdrop suave (`#22000000`) |

### 3.2 Semánticos (usar estos en componentes)

```css
:root {
  --hs-color-primary:          var(--hs-rose-400);
  --hs-color-on-primary:       var(--hs-ink-900);   /* NUNCA blanco sobre rosa claro */
  --hs-color-primary-alt:      var(--hs-rose-600);
  --hs-color-on-primary-alt:   var(--hs-ink-900);
  --hs-color-accent:           var(--hs-rose-800);
  --hs-color-on-accent:        #FFFFFF;             /* solo para texto grande / ≥18.66px bold */

  --hs-color-bg:               var(--hs-bg-default);
  --hs-color-surface:          var(--hs-surface);
  --hs-color-text:             var(--hs-ink-900);
  --hs-color-text-secondary:   var(--hs-ink-500);
  --hs-color-text-inverse:     var(--hs-ink-000);
  --hs-color-disabled:         var(--hs-ink-300);
  --hs-color-border:           var(--hs-rose-300);
}
```

### 3.3 Reglas de contraste (obligatorias)

| Combinación | Veredicto |
|---|---|
| `#1F1F1F` sobre `#E9C2C2` | ✅ AA |
| `#FFFFFF` sobre `#E9C2C2` | ❌ **Prohibido** (≈1.5:1) |
| `#FFFFFF` sobre `#B95F72` | ⚠️ Solo texto ≥18.66px bold o ≥24px (≈4.25:1) |
| `#FFFFFF` sobre `#1F1F1F` | ✅ AAA |
| `#7A5060` sobre `#F3EFF1` | ✅ AA (verificar por tamaño) |
| `#B67A15` sobre `#F6F1E7` | ✅ AA |

---

## 4. Espaciado, radios y layout

> ⚠️ **PROVISIONAL.** Flutter no documenta una escala explícita. Se propone una base 4pt consistente con los patrones observados. **Validar con diseño antes de fijar.**

```css
:root {
  --hs-space-0: 0;
  --hs-space-1: 4px;
  --hs-space-2: 8px;
  --hs-space-3: 12px;
  --hs-space-4: 16px;
  --hs-space-5: 20px;
  --hs-space-6: 24px;
  --hs-space-8: 32px;
  --hs-space-10: 40px;
  --hs-space-12: 48px;

  --hs-radius-sm: 8px;
  --hs-radius-md: 12px;
  --hs-radius-lg: 16px;
  --hs-radius-xl: 24px;
  --hs-radius-pill: 9999px;
}
```

**Layout web:**
- Contenedor máximo: `1200px` (⚠️ PROVISIONAL).
- Breakpoints: `sm 640` / `md 768` / `lg 1024` / `xl 1280`.
- Área táctil mínima: `44×44px`.

---

## 5. Especificación de componentes

### 5.1 Botón primario

```
background: var(--hs-color-primary);
color:      var(--hs-color-on-primary);
font:       500 16px/1 var(--hs-font-family);
padding:    12px 24px;      /* ⚠️ PROVISIONAL */
border:     none;
border-radius: var(--hs-radius-pill);
cursor:     pointer;
transition: background 150ms ease;
```
- `:hover` → `--hs-rose-500`
- `:active` → `--hs-rose-600`
- `:disabled` → `background: var(--hs-color-disabled); color: var(--hs-ink-000); cursor: not-allowed;`
- `:focus-visible` → `outline: 2px solid var(--hs-color-accent); outline-offset: 2px;`

### 5.2 Botón secundario / login

Igual que el primario, con `background: var(--hs-color-primary-alt)` y texto `--hs-ink-900`.

### 5.3 Card

```
background: var(--hs-color-surface);
border-radius: var(--hs-radius-lg);
box-shadow: var(--hs-shadow-sm);
padding: var(--hs-space-4);
```

### 5.4 Input

```
font: 400 14px/1.25 var(--hs-font-family);
color: var(--hs-color-text);
background: var(--hs-color-surface);
border: 1px solid var(--hs-color-border);
border-radius: var(--hs-radius-md);
padding: 12px 16px;         /* ⚠️ PROVISIONAL */
```
- `:focus` → `border-color: var(--hs-color-accent); outline: none; box-shadow: 0 0 0 2px rgba(185,95,114,0.20);`
- Error → `border-color: var(--hs-error);` + mensaje con `--hs-error-ink`

### 5.5 AppBar

- Fondo: `var(--hs-color-bg)`
- Título: `--hs-text-title-lg`, color `--hs-color-text`

### 5.6 Badge de estado

```html
<span class="hs-badge hs-badge--success">Correcto</span>
```
```
.hs-badge--success { background: var(--hs-success-bg); color: var(--hs-success-ink); }
.hs-badge--warning { background: var(--hs-warning-bg); color: var(--hs-warning-ink); }
.hs-badge--error   { background: var(--hs-error-bg);   color: var(--hs-error-ink); }
.hs-badge--info    { background: var(--hs-info-bg);    color: var(--hs-info-ink); }
```

---

## 6. Assets

### 6.1 Ubicación

```
assets/
├── iconos/          # PNG + SVG (incluye subcarpetas HEARTSENSE*, info_logos/)
├── metrics/         # señal-de-Fotopletismografía-(PPG).png
├── videos/          # logo_inicio_heartsense.mp4 (splash)
├── data/            # location_catalog.json
└── documents/       # Reporte_Cardiovascular_PPG.{docx,pdf}
```

### 6.2 Reglas de uso

1. Los archivos `.sai2` **no** se copian a la web (son fuentes de diseño).
2. Los SVG de marca (`heartsense_logo.svg`, `heartsense_launcher_full.svg`) conservan **sus colores internos**:
   - `heartsense_logo.svg`: `#E96F8F`, `#F58AA8`, `#FFB3C3` + oscuros
   - `heartsense_launcher_full.svg`: `#7D2039`, `#E96F8F`, `#F58AA8`, `#FFB7C7`
3. Los logos institucionales (`info_logos/`) usan colores corporativos propios. **No recolorear.**
4. **No aplicar `filter`, `mix-blend-mode` ni `currentColor`** a los assets de marca.
5. Iconos de UI nuevos: SVG inline con `fill="currentColor"` — únicos tintables.
6. Señal PPG: usar `assets/metrics/señal-de-Fotopletismografía-(PPG).png` tal cual.
7. Splash: `assets/videos/logo_inicio_heartsense.mp4` como `<video autoplay muted playsinline>`.

---

## 7. Checklist de validación (autoaplicar antes de entregar)

- [ ] Ningún `#hex` literal fuera del bloque `:root` de tokens.
- [ ] Ninguna familia tipográfica distinta de Inter.
- [ ] `letter-spacing: 0` en todos los textos.
- [ ] Todos los pares texto/fondo cumplen WCAG AA (documentar cualquier excepción).
- [ ] Botón primario: texto oscuro (`#1F1F1F`), nunca blanco.
- [ ] Estados usan los 4 tokens consolidados, no variantes deprecadas.
- [ ] Assets de marca sin filtros ni tintado.
- [ ] Un solo `<h1>` por página; jerarquía semántica correcta.
- [ ] `prefers-reduced-motion` respetado en el video splash.
- [ ] Export PDF con Inter embebida.

---

## 8. Bloque JSON de tokens

Consumible directamente por un agente para generar CSS, Tailwind o Figma.

```json
{
  "font": {
    "family": "Inter",
    "googleFontsUrl": "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap",
    "letterSpacing": "0"
  },
  "text": {
    "displayLg":  { "size": "36px",    "rem": "2.25rem",    "weight": 500, "lineHeight": 1.0  },
    "displayMd":  { "size": "30px",    "rem": "1.875rem",   "weight": 500, "lineHeight": 1.0  },
    "displaySm":  { "size": "27px",    "rem": "1.6875rem",  "weight": 500, "lineHeight": 1.0  },
    "headlineLg": { "size": "25px",    "rem": "1.5625rem",  "weight": 500, "lineHeight": 1.0  },
    "headlineMd": { "size": "22px",    "rem": "1.375rem",   "weight": 500, "lineHeight": 1.0  },
    "headlineSm": { "size": "20px",    "rem": "1.25rem",    "weight": 500, "lineHeight": 1.0  },
    "titleLg":    { "size": "18px",    "rem": "1.125rem",   "weight": 500, "lineHeight": 1.0  },
    "titleMd":    { "size": "16px",    "rem": "1rem",       "weight": 500, "lineHeight": 1.0  },
    "titleSm":    { "size": "14px",    "rem": "0.875rem",   "weight": 500, "lineHeight": 1.0  },
    "bodyLg":     { "size": "14px",    "rem": "0.875rem",   "weight": 400, "lineHeight": 1.25 },
    "bodyMd":     { "size": "13px",    "rem": "0.8125rem",  "weight": 400, "lineHeight": 1.25 },
    "bodySm":     { "size": "11px",    "rem": "0.6875rem",  "weight": 400, "lineHeight": 1.2  },
    "labelLg":    { "size": "14px",    "rem": "0.875rem",   "weight": 500, "lineHeight": 1.0  },
    "labelMd":    { "size": "13px",    "rem": "0.8125rem",  "weight": 500, "lineHeight": 1.0  },
    "labelSm":    { "size": "11px",    "rem": "0.6875rem",  "weight": 500, "lineHeight": 1.0  }
  },
  "color": {
    "rose": {
      "50":  "#FFFBFC", "100": "#FBEDEE", "200": "#F7E7EA", "300": "#F6CDD1",
      "400": "#E9C2C2", "500": "#E7C0C5", "600": "#D9A8A8", "700": "#D18494",
      "800": "#B95F72", "900": "#7A5060"
    },
    "bg": {
      "default": "#F3EFF1", "scan": "#F4EEF2", "capture": "#F4F1F3",
      "info": "#F0EFF7", "results": "#F6F2F5", "surface": "#FFFFFF"
    },
    "ink": {
      "900": "#1F1F1F", "850": "#1B1720", "800": "#2C2A31",
      "500": "#7A5060", "300": "#CFD0D2", "000": "#FFFFFF"
    },
    "state": {
      "success": { "solid": "#2F7E3A", "ink": "#2F7E3A", "bg": "#E9F7EC" },
      "warning": { "solid": "#E0AF3A", "ink": "#B67A15", "bg": "#F6F1E7" },
      "error":   { "solid": "#C7433D", "ink": "#B23B3B", "bg": "#FFECEB" },
      "info":    { "solid": "#6E74D5", "ink": "#5B62B8", "bg": "#E8EEF8" }
    },
    "semantic": {
      "primary": "#E9C2C2", "onPrimary": "#1F1F1F",
      "primaryAlt": "#D9A8A8", "onPrimaryAlt": "#1F1F1F",
      "accent": "#B95F72", "onAccent": "#FFFFFF",
      "bg": "#F3EFF1", "surface": "#FFFFFF",
      "text": "#1F1F1F", "textSecondary": "#7A5060",
      "textInverse": "#FFFFFF", "disabled": "#CFD0D2", "border": "#F6CDD1"
    }
  },
  "shadow": {
    "sm": "0 1px 2px rgba(0,0,0,0.08)",
    "md": "0 2px 8px rgba(0,0,0,0.10)",
    "lg": "0 4px 16px rgba(0,0,0,0.14)"
  },
  "radius": { "sm": "8px", "md": "12px", "lg": "16px", "xl": "24px", "pill": "9999px" },
  "space":  { "1": "4px", "2": "8px", "3": "12px", "4": "16px", "5": "20px", "6": "24px", "8": "32px", "10": "40px", "12": "48px" },
  "layout": {
    "containerMax": "1200px",
    "breakpoints": { "sm": 640, "md": 768, "lg": 1024, "xl": 1280 },
    "touchTargetMin": "44px"
  }
}
```

---

## 9. Prompt de arranque (copiar/pegar)

```text
Genera la versión web de HeartSense usando EXCLUSIVAMENTE los tokens de
ESTILOS_AI.md. Reglas:
- Familia única: Inter. letter-spacing: 0.
- Colores solo desde §3 y §8. Nada de hex sueltos.
- Texto sobre botón rosa = #1F1F1F (nunca blanco).
- Estados solo con los 4 tokens consolidados (success/warning/error/info).
- Assets de marca sin filtros ni recoloreado.
- Verifica WCAG AA en cada par texto/fondo y anota excepciones.
- Marca como ⚠️ PROVISIONAL cualquier valor de espaciado o radio que no
  provenga de §4.
```

---

## 10. Anexo — Diferencias respecto a la app Flutter

| Tema | Flutter actual | Web (este documento) |
|---|---|---|
| Colores | 146 literales dispersos | Tokens centralizados |
| `ColorScheme` | No definido | Derivado de la paleta |
| Verdes de estado | 6+ variantes | 1 (`#2F7E3A`) |
| Amarillos | 4+ variantes | 1 (`#E0AF3A`) |
| Rojos | 5+ variantes | 1 (`#C7433D`) |
| PDF | Fuente por defecto | Inter embebida |
| Assets | No tintables | No tintables (igual) |
| Espaciado | No documentado | Escala 4pt ⚠️ PROVISIONAL |

> **Acción sugerida:** cuando la web estabilice sus tokens, **portar la paleta consolidada de vuelta a Flutter** creando `lib/app/app_colors.dart` y `lib/app/app_theme.dart`, y migrar las pantallas progresivamente.
