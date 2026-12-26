# Tramo en iPhone: de cero a TestFlight

No necesitas un Mac. La app se compila en un Mac en la nube (Codemagic) y se sube sola a TestFlight.
Tú solo tienes que crear las cuentas y copiar unos datos. Calcula unos 45 minutos la primera vez.

Lo que ya está hecho en el proyecto:

- Carpeta `ios/` con el proyecto de Xcode (`com.tramo.app`, solo iPhone, en vertical).
- Icono y pantalla de arranque de Tramo.
- Textos de los permisos: cámara, fotos y Face ID.
- Notificaciones push: el iPhone recibe los mismos avisos que Android, por Firebase.
- `codemagic.yaml`: compila, firma, sube el número de versión y envía a TestFlight.

---

## 1. Cuenta de desarrollador de Apple (99 €/año)

1. Entra en <https://developer.apple.com/programs/enroll/> con tu Apple ID.
2. Inscríbete como **persona física** (lo más rápido) o como **empresa** (necesitas número D-U-N-S).
3. Paga la cuota. La aprobación suele tardar entre unas horas y 2 días.

## 2. Identificador de la app con notificaciones

1. <https://developer.apple.com/account/resources/identifiers/list> → **+** → **App IDs** → **App**.
2. Descripción: `Tramo` · Bundle ID **Explicit**: `com.tramo.app`.
3. En **Capabilities** marca **Push Notifications**. Guarda.

## 3. Clave de notificaciones de Apple (APNs) → Firebase

1. <https://developer.apple.com/account/resources/authkeys/list> → **+**.
2. Nombre `Tramo push`, marca **Apple Push Notifications service (APNs)** → Continuar → Registrar.
3. **Descarga el archivo `.p8`** (solo se puede descargar una vez) y apunta el **Key ID**.
   El **Team ID** aparece arriba a la derecha de la página de tu cuenta.
4. En la consola de Firebase (proyecto `tramo-e4f88`) → ⚙️ **Configuración del proyecto** → **Cloud Messaging**.
   En **Configuración de apps de Apple**, sube el `.p8` con su Key ID y tu Team ID.

## 4. App de iOS en Firebase

1. Firebase → ⚙️ **Configuración del proyecto** → **General** → **Añadir app** → **iOS**.
2. ID del paquete: `com.tramo.app` · Apodo: `Tramo iOS`.
3. Descarga **GoogleService-Info.plist**. No lo subas a GitHub: va en Codemagic.
4. Conviértelo a texto (base64). En PowerShell, en la carpeta donde lo descargaste:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("GoogleService-Info.plist")) | Set-Clipboard
```

Así se queda copiado, listo para pegarlo en el paso 7.

## 5. La app en App Store Connect

1. <https://appstoreconnect.apple.com/apps> → **+** → **Nueva app**.
2. Plataforma iOS · Nombre `Tramo` · Idioma Español (España) · ID de paquete `com.tramo.app` · SKU `tramo`.
3. Abre la app → **Información de la app** → apunta el **Apple ID**: es un número de unos 10 dígitos.

## 6. Clave de API para que Codemagic suba la app

1. App Store Connect → **Usuarios y acceso** → **Integraciones** → **App Store Connect API** → **+**.
2. Nombre `Codemagic`, acceso **App Manager** → Generar.
3. Descarga la clave `.p8` y apunta el **Issuer ID** y el **Key ID**.

## 7. Codemagic

1. Regístrate en <https://codemagic.io> con tu cuenta de GitHub y añade el repositorio `lui15/tramo`.
2. **Teams → Integrations → App Store Connect** → **Add key**:
   - Nombre: **`Tramo App Store Connect`** (exactamente así; lo usa `codemagic.yaml`).
   - Issuer ID, Key ID y el archivo `.p8` del paso 6.
3. En la app → **Environment variables**, crea el grupo **`tramo_ios`** con:

| Variable | Valor | Secreta |
|---|---|---|
| `GOOGLE_SERVICE_INFO_PLIST` | el texto base64 del paso 4 | Sí |
| `APP_STORE_APP_ID` | el Apple ID del paso 5 | No |

4. La firma (certificado y perfil) la crea Codemagic solo con la clave de API. No hace falta subir nada más.

## 8. Primera compilación

- **Automática:** cada vez que se suba código a la rama `main`.
- **A mano:** Codemagic → **Start new build** → workflow **iOS → TestFlight** → elige la rama (por ejemplo `evolucion-tramo`).

Tarda unos 15–20 minutos. Al terminar, Apple procesa la versión otros 5–30 minutos y te llega un correo.

## 9. Instalarla en tu iPhone

1. App Store Connect → tu app → **TestFlight** → **Pruebas internas** → crea un grupo y añádete con tu correo.
2. Instala la app **TestFlight** desde el App Store en el iPhone.
3. Abre la invitación del correo → **Instalar**.

Para que la prueben personas fuera de tu cuenta (por ejemplo, el equipo), usa **Pruebas externas**. La primera vez, Apple revisa la versión (1–2 días). Después, quita el `#` de `beta_groups` en `codemagic.yaml`.

## 10. Comprobar que todo funciona

- [ ] Entras con tu usuario y se ven las pantallas nuevas.
- [ ] Al entrar, la app pide permiso para las notificaciones → **Permitir**.
- [ ] En Supabase, `device_tokens` tiene una fila con `plataforma = 'ios'` para tu usuario.
- [ ] Crea un trabajo de prueba con otro usuario: te llega el aviso al iPhone con la app cerrada.
- [ ] Fotos de un trabajo: la cámara y la galería piden permiso con el texto de Tramo.
- [ ] Ajustes → "Entrar con huella o rostro" usa Face ID.

## Problemas frecuentes

| Qué pasa | Por qué | Solución |
|---|---|---|
| Codemagic: "Falta GOOGLE_SERVICE_INFO_PLIST" | El grupo `tramo_ios` no existe o no tiene la variable | Paso 7.3 |
| Error de firma / "No profiles for com.tramo.app" | El App ID no existe o la integración no se llama igual | Pasos 2 y 7.2 |
| "Missing Push Notification Entitlement" | El App ID no tiene Push Notifications | Paso 2.3; luego vuelve a compilar |
| La app abre pero no llegan avisos | Falta la clave APNs en Firebase | Paso 3.4 |
| "The bundle version must be higher" | Número de compilación repetido | Revisa `APP_STORE_APP_ID` (paso 5.3) |

## Cómo se publican las actualizaciones

Sube código a `main`. Codemagic compila, sube el número de compilación +1 y lo envía a TestFlight, y los iPhone con TestFlight se actualizan solos.
Para pasar a la App Store pública: App Store Connect → **Distribución** → elige la compilación → capturas, descripción y política de privacidad → **Enviar a revisión**.
