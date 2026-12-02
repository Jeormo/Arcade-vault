# SPEC 03 — Autenticación con Supabase

> **Status:** Implementado
> **Depends on:** SPEC 01
> **Date:** 2026-12-01
> **Objective:** Sustituir el acceso simulado de Arcade Vault por cuentas de Supabase Auth con correo, contraseña y recuperación por correo.

## Alcance

**Dentro**

- En `/acceso`, el registro pide correo, contraseña y alias. El acceso pide correo y contraseña. Un registro válido inicia sesión de inmediato y lleva a `/biblioteca`, al igual que un inicio de sesión válido.
- La sesión se conserva al recargar. La barra y el reproductor muestran el alias. «Salir» cierra la sesión de este navegador. «Jugar como invitado» sigue disponible y abre la biblioteca como `INVITADO`.
- Retirar los botones simulados de Google y GitHub. Mantener el enlace de la SPEC 02 a `/acceso?tab=registro`.
- Incorporar una solicitud de recuperación, un correo con enlace y un formulario para elegir y confirmar la nueva contraseña. Mostrar mensajes en español durante el envío y cuando haya errores.
- Validar la entrega en el proyecto de desarrollo de Supabase existente.

**Fuera de alcance**

- OAuth, confirmación de correo al registrarse, edición de perfil, cambio de correo, MFA y configuración de producción.
- Ranking compartido, importación de puntuaciones y almacenamiento del catálogo o del contacto en Supabase.

## Modelo de datos

| Dato                     | Ubicación                                    | Regla                                                                                                                                                                                                                                                   |
| ------------------------ | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Identificador de cuenta  | `auth.users.id`                              | UUID asignado por Supabase Auth. Identifica a la cuenta aunque comparta alias.                                                                                                                                                                          |
| Correo y contraseña      | Supabase Auth                                | El correo identifica el acceso. Supabase administra la contraseña y la política de longitud del proyecto.                                                                                                                                               |
| Alias                    | `auth.users.raw_user_meta_data.display_name` | Obligatorio al registrarse. Se recortan espacios exteriores y se convierte a mayúsculas. El resultado debe tener entre 1 y 14 caracteres. Se permiten duplicados.                                                                                       |
| Usuario para la interfaz | `User` en `lib/session.ts`                   | `{ id: string; name: string }`. Para una cuenta existente sin alias válido, se usa `JUGADOR`. El correo permanece fuera de este objeto.                                                                                                                 |
| Puntuaciones locales     | `av_scores` en `localStorage`                | Las marcas nuevas de cuentas incluyen `userId` opcional en `ScoreEntry`. Las marcas anteriores y las de ejemplo siguen visibles. «TÚ» y «TU MEJOR MARCA» se calculan por `userId`, de modo que un alias repetido no atribuya marcas ajenas a la cuenta. |
| Sesión                   | Cookies administradas por `@supabase/ssr`    | La identidad procede de Supabase. `av_user` deja de leerse y escribirse como fuente de sesión.                                                                                                                                                          |

El alias es un dato de presentación. La entrega utiliza el esquema administrado de Supabase Auth y prescinde de migraciones SQL.

## Plan de implementación

1. Añadir `@supabase/supabase-js` y `@supabase/ssr` a `package.json` y `package-lock.json`. Documentar `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` y `APP_URL` en `.env.example`. En `README.md`, documentar cómo habilitar correo y contraseña en el proyecto de desarrollo, desactivar `Confirm email` y configurar la URL de la app y las redirecciones de recuperación permitidas. Verificar que la app sigue arrancando con el acceso actual durante este paso. [Supabase SSR para App Router](https://supabase.com/docs/guides/auth/server-side/creating-a-client?framework=nextjs&queryGroups=framework&router=app)
2. Crear `lib/supabase/server.ts`, `lib/supabase/proxy.ts` y `proxy.ts`. Usar el cliente SSR y `getClaims()` en el proxy para refrescar las cookies y propagar los cambios a la petición y a la respuesta. Crear `lib/auth.ts` para leer la cuenta verificada y convertirla a `User` con `getUser()`. Montar `components/auth-session.tsx` desde `app/layout.tsx` para resolver la sesión bajo `Suspense`, con un estado de carga que no presente una sesión pendiente como invitado. Mantener las lecturas de identidad fuera de la caché compartida. Consultar las guías locales `authentication-with-cache-components.md`, `cookies.md`, `forms.md`, `environment-variables.md` y `proxy.md` antes de programar. [Supabase SSR para App Router](https://supabase.com/docs/guides/auth/server-side/creating-a-client?framework=nextjs&queryGroups=framework&router=app)
3. En un mismo paso, conectar la sesión del servidor a `components/session-provider.tsx`, dejar en `lib/session.ts` el almacenamiento local de marcas y cambiar la propiedad de las marcas a `userId` en `lib/scores.ts`, `components/fame-board.tsx` y `components/score-table-compact.tsx`. Añadir acciones de registro, acceso y salida en `app/(portal)/acceso/actions.ts` y validación de campos en `lib/auth-input.ts`. Actualizar `components/auth-form.tsx` y `components/nav-bar.tsx` para esperar el resultado de las acciones antes de navegar o cambiar el estado visible. Los errores de credenciales serán genéricos. Verificar el registro, la recarga, la salida, el modo invitado y dos cuentas con el mismo alias.
4. Añadir el enlace «Olvidé mi contraseña» a `components/auth-form.tsx` y crear `app/(portal)/acceso/recuperar/page.tsx` y `components/password-recovery-form.tsx`. Añadir a `app/(portal)/acceso/actions.ts` una acción que llame a `resetPasswordForEmail` con una URL de destino construida a partir de `APP_URL`. Mostrar la misma confirmación para correos registrados y desconocidos. Informar de fallos operativos sin revelar datos de la cuenta. [Envío del correo de recuperación](https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail)
5. Crear `app/(portal)/acceso/nueva-contrasena/page.tsx` y `components/new-password-form.tsx`. Documentar en `README.md` la plantilla de recuperación con `{{ .RedirectTo }}` y `{{ .TokenHash }}`. El GET presenta el formulario bajo `Suspense`. Al enviarlo, validar ambas contraseñas antes de verificar el token con `verifyOtp` de tipo `recovery`. Usar un cliente de servidor aislado, sin persistencia, para aplicar `updateUser` a la cuenta del enlace sin sustituir la sesión del navegador. Cerrar la sesión temporal y redirigir a `/acceso` al completar el cambio. Si el token ya no es válido o se consumió antes de que se completara el cambio, ofrecer solicitar otro. Omitir el token de logs y redirecciones. [Recuperación con token de Supabase](https://supabase.com/docs/guides/auth/passwords) · [Plantillas de correo](https://supabase.com/docs/guides/auth/auth-email-templates)

## Criterios de aceptación

- [ ] `npm run lint` y `npm run build` terminan con código 0.
- [ ] El enlace «CREAR CUENTA» de `/sobre-nosotros` abre el registro. Registrar un correo nuevo con alias y contraseña válidos inicia sesión y abre `/biblioteca` sin esperar un correo de confirmación.
- [ ] El formulario rechaza alias vacíos o de más de 14 caracteres después de normalizar. Dos cuentas con igual alias se registran y pueden iniciar sesión con sus respectivos correos.
- [ ] Un correo o contraseña incorrectos muestran un error genérico en español. Durante cada solicitud, el formulario evita envíos repetidos y conserva los campos necesarios para corregir errores.
- [ ] Navegar y recargar conserva la cuenta y su alias. «Salir» elimina la sesión del navegador. «Jugar como invitado» abre la biblioteca y el reproductor muestra `INVITADO`.
- [ ] Precargar `av_user` en un navegador sin sesión de Supabase no concede acceso. Las marcas anteriores siguen visibles y únicamente las marcas del ID autenticado se resaltan como «TÚ».
- [ ] Una cuenta de prueba recibe un correo de recuperación, abre el enlace y cambia su contraseña. Al probar un nuevo inicio de sesión, funciona la nueva contraseña y falla la anterior.
- [ ] Un enlace vencido, alterado o reutilizado muestra una salida para solicitar otro. La navegación GET por sí sola no consume el enlace.
- [ ] El formulario da la misma confirmación para correos registrados y desconocidos. Los errores de servicio no muestran respuestas internas de Supabase.
- [ ] El build y los archivos versionados carecen de contraseñas y claves privilegiadas. Dos navegadores con distintas sesiones muestran sus propios alias al visitar las mismas rutas.

## Decisiones tomadas y descartadas

- **Acceso inmediato tras el registro.** La primera sesión se abre sin un paso previo en el correo. El correo se utiliza como identificador de acceso y canal de recuperación.
- **Alias obligatorio con duplicados permitidos.** Permite conservar el nombre de jugador sin exigir una tabla de perfiles. La identidad y la pertenencia de las marcas nuevas se determinan mediante el UUID.
- **Recuperación por correo en esta entrega.** El jugador puede recuperar el acceso desde `/acceso`.
- **Proyecto de desarrollo existente.** La comprobación de cuentas, cookies y entrega de correo se hace contra ese entorno.
- **Ranking compartido aplazado.** Cuando tenga su propio spec, comenzará desde cero y solo las cuentas registradas podrán publicar puntuaciones.

## Riesgos identificados

| Riesgo                                                                        | Mitigación                                                                                                                                                                                                                   |
| ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| El registro inmediato admite correos sin comprobar su titularidad.            | Tratar el correo como identificador de acceso. Reservar cualquier uso como identidad públicamente verificada para una entrega posterior.                                                                                     |
| El correo de recuperación de desarrollo tiene restricciones de entrega.       | Si se usa el SMTP integrado, verificar con un correo del equipo del proyecto. Si el proyecto ya cuenta con SMTP propio, usar su configuración existente. [SMTP de Supabase](https://supabase.com/docs/guides/auth/auth-smtp) |
| Un escáner de correo abre el enlace al recibirlo.                             | Consumir el token al enviar el formulario, mediante una acción POST. [Plantillas de correo de Supabase](https://supabase.com/docs/guides/auth/auth-email-templates)                                                          |
| Dos cuentas comparten alias o una marca anterior coincide con un alias nuevo. | Comparar por UUID para indicar propiedad y mantener las marcas anteriores sin atribuir.                                                                                                                                      |
