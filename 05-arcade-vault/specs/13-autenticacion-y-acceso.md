# SPEC 13 — Autenticación y acceso para producción

> **Status:** Aprobado  
> **Depends on:** SPEC 03  
> **Date:** 2026-12-17  
> **Objective:** Mejorar el acceso de Arcade Vault y configurar y verificar la autenticación por correo en producción sin publicar la aplicación.

## Contexto y alcance

La [SPEC 03](03-autenticacion-supabase.md) estableció el acceso inmediato tras el registro. El proyecto de Supabase exige confirmar el correo. Cuando el registro termina sin error y sin sesión, Arcade Vault muestra un fallo aunque la cuenta pueda estar pendiente de confirmación.

**Incluido**

- Autenticación y verificación de cuentas.
- Configuración de correos y recuperación de contraseña.
- Mejora visual y funcional de las pantallas de acceso.
- Pruebas en desarrollo y configuración y verificación de Supabase Auth en el proyecto de producción.

**Fuera del alcance**

- Acceso con Google u otros proveedores externos y autenticación multifactor.
- Gestión de perfiles, avatares y eliminación de cuentas.
- Cambios en el ranking o los motores de juego.
- Elección o sustitución del proveedor SMTP, cambios ajenos a la autenticación en producción y publicación de la aplicación.

## Modelo de datos

Se reutiliza el modelo de la SPEC 03. No se necesitan tablas nuevas ni migraciones SQL.

| Elemento | Implementación |
| --- | --- |
| Identificador de cuenta | `auth.users.id` |
| Correo electrónico | `auth.users.email` |
| Alias | `user_metadata.display_name`, hasta 14 caracteres y con duplicados permitidos |
| Confirmación del correo | `auth.users.email_confirmed_at`, gestionado por Supabase Auth |
| Contraseñas | Supabase Auth |
| Sesión | Cookies `HttpOnly` mediante Supabase SSR |
| Puntuaciones | Sistema existente, asociado al UUID de la cuenta |

El formulario distinguirá reposo, operación en curso, error, confirmación pendiente y confirmación completada. El estado de la interfaz será temporal. Supabase seguirá siendo la fuente de identidad y verificación.

## Plan de implementación

### Fase 1 — Autenticación y verificación de cuentas

1. Mantener activada la confirmación de correo. En `app/(portal)/acceso/actions.ts`, distinguir el registro pendiente de un fallo del proveedor. El registro y la confirmación no iniciarán sesión automáticamente. Tras confirmar, el jugador deberá acceder con correo y contraseña para entrar en la biblioteca con su cuenta.
2. Mostrar «Revisa tu correo» tras un registro pendiente. Mantener un mensaje neutro para las direcciones ya registradas.
3. Crear `/acceso/confirmar` con un botón «Confirmar cuenta». Leer el `token_hash` del fragmento del enlace y verificarlo mediante una acción POST de servidor. Abrir la página por GET conservará la validez del enlace.
4. Usar un cliente aislado sin persistencia para verificar el registro y cerrar su sesión temporal. Mostrar «Cuenta confirmada» y ofrecer el inicio de sesión con contraseña. Conservar cualquier sesión previa del navegador.
5. Permitir reenviar la confirmación desde «Revisa tu correo» y desde la pantalla de enlace inválido, vencido o utilizado. Usar el reenvío de registro de Supabase y esperar 60 segundos entre solicitudes desde la interfaz.
6. Ante `email_not_confirmed` durante el acceso, explicar cómo confirmar la cuenta y ofrecer el reenvío. Mantener el mensaje genérico para credenciales incorrectas.
7. Conservar el acceso como invitado, el cierre de sesión local y la renovación de cookies.

### Fase 2 — Correos y recuperación de contraseña

1. Revisar en desarrollo el proveedor de correo, la política de contraseñas, los límites de envío y las redirecciones permitidas en Supabase Auth.
2. Conservar el servicio de correo configurado en Supabase en cada entorno, incluido el integrado si corresponde. Documentar los requisitos de remitente, verificación de dominio cuando proceda, destinatarios permitidos, cuotas y entrega. Si el servicio actual resulta insuficiente, registrar la limitación sin elegir ni cambiar de proveedor.
3. Preparar en español las [plantillas de confirmación y recuperación](https://supabase.com/docs/guides/auth/auth-email-templates) con la identidad visual de Arcade Vault. Usar `{{ .RedirectTo }}#token_hash={{ .TokenHash }}` en ambos enlaces.
4. Construir los destinos desde `APP_URL` en el servidor. Usar HTTPS en producción y autorizar en Supabase los destinos exactos de confirmación y recuperación de cada entorno.

   | Función | Ruta |
   | --- | --- |
   | Acceso | `/acceso` |
   | Confirmación de cuenta | `/acceso/confirmar` |
   | Solicitud de recuperación | `/acceso/recuperar` |
   | Nueva contraseña | `/acceso/nueva-contrasena` |

5. Mantener la recuperación mediante sesión temporal aislada. Validar la coincidencia de las contraseñas antes de consumir el token. Ofrecer otro enlace cuando el anterior deje de ser válido.
6. Diferenciar los fallos de disponibilidad del servicio de los resultados que puedan revelar la existencia de una cuenta. Mostrar respuestas neutras en recuperación y reenvío.

### Fase 3 — Mejora visual y funcional

1. Conservar la estética arcade, las fuentes del portal y las pestañas «Iniciar sesión» y «Crear cuenta» de `components/auth-form.tsx`.
2. Incorporar controles accesibles para mostrar y ocultar cada contraseña. Añadir la confirmación de contraseña al registro.
3. Mostrar los requisitos de contraseña vigentes en Supabase. Validar correo, alias y coincidencia de contraseñas en la interfaz y en el servidor.
4. Diferenciar carga, éxito, advertencia y error con mensajes en español. Anunciar los cambios a tecnologías de asistencia y evitar envíos duplicados.
5. Redirigir a `/biblioteca` cuando un usuario autenticado visite `/acceso`. Mantener accesibles los enlaces de confirmación y recuperación.
6. Garantizar la navegación por teclado y el uso táctil desde 320 píxeles CSS de ancho.

### Fase 4 — Pruebas, configuración y verificación en producción

1. Revisar las variables de entorno, la política de contraseñas y los límites de solicitudes. Verificar que las credenciales privadas permanecen fuera del navegador y del repositorio.
2. Ejecutar los criterios de aceptación con cuentas de desarrollo y registrar los resultados. Incluir cuentas existentes, dos navegadores y partidas con y sin sesión.
3. Actualizar `README.md` para sustituir la indicación de desactivar la confirmación de correo. Documentar SMTP, plantillas, direcciones por entorno y procedimiento de comprobación.
4. Identificar el proyecto de Supabase de producción y el origen HTTPS de la aplicación. Registrar los ajustes previos de autenticación sin secretos para poder restaurarlos si falla la verificación.
5. Configurar y verificar el acceso por correo y contraseña, el registro con confirmación obligatoria, la URL del sitio, las redirecciones permitidas y las plantillas de confirmación y recuperación. Mantener el SMTP existente y las redirecciones legítimas de otros flujos. Comprobar la compatibilidad de los enlaces antes de activar las plantillas.
6. Con una cuenta y un buzón de prueba controlados, verificar en producción registro, entrega, reenvío, confirmación, acceso manual, cierre de sesión y recuperación. Usar una instancia compatible ya disponible. Si alguna ruta aún no está disponible, documentar la comprobación pendiente sin publicar la aplicación ni activar enlaces rotos.
7. Entregar los resultados por entorno, los cambios realizados, los límites del correo y los bloqueos pendientes. Restaurar los ajustes afectados si se detecta una regresión en los flujos existentes.

## Criterios de aceptación

### Registro y autenticación

- [ ] Un registro válido pendiente de confirmación muestra «Revisa tu correo» y el mensaje llega al buzón de pruebas.
- [ ] Intentar acceder con una cuenta pendiente ofrece instrucciones y reenvío.
- [ ] Abrir el enlace por GET conserva su validez. Pulsar «Confirmar cuenta» verifica la cuenta sin sustituir otra sesión activa.
- [ ] Un enlace vencido, alterado o reutilizado muestra un mensaje controlado y permite solicitar otro.
- [ ] El reenvío respeta los 60 segundos de espera y los límites del proveedor.
- [ ] Confirmar el correo deja al jugador sin sesión nueva. El acceso posterior con correo y contraseña abre la biblioteca.
- [ ] Recargar conserva el alias y la sesión. Visitar `/acceso` con sesión abre la biblioteca.
- [ ] «Salir» cierra la sesión del navegador y «Jugar como invitado» permite jugar como `INVITADO`.

### Recuperación de contraseña

- [ ] Las solicitudes para correos registrados y desconocidos muestran la misma confirmación.
- [ ] El correo de recuperación llega con un enlace válido y permite establecer una contraseña nueva.
- [ ] La contraseña nueva permite acceder y la anterior deja de funcionar.
- [ ] Un enlace vencido permite solicitar otro. La recuperación conserva la sesión previa de otro jugador.

### Interfaz

- [ ] Se pueden mostrar y ocultar las contraseñas. El registro detecta contraseñas diferentes antes del envío.
- [ ] Los formularios muestran los requisitos y errores en español e impiden envíos duplicados.
- [ ] Todas las pantallas funcionan con teclado y tacto sin desplazamiento horizontal a 320 píxeles CSS.
- [ ] Las pantallas y los correos conservan la identidad visual de Arcade Vault.

### Seguridad y producción

- [ ] Las credenciales privadas quedan fuera del cliente y del repositorio. Los tokens quedan fuera de los registros y de los parámetros de consulta.
- [ ] Dos cuentas con el mismo alias conservan puntuaciones independientes y cada navegador muestra su propia sesión.
- [ ] Las cuentas existentes mantienen el acceso. Las partidas autenticadas siguen publicándose y las de invitado se guardan localmente.
- [ ] `npm run lint` y `npm run build` terminan correctamente.
- [ ] El proyecto de producción tiene activada la confirmación de correo y se han verificado el origen HTTPS, las redirecciones y las dos plantillas.
- [ ] Una cuenta de prueba completa el registro, reenvío, confirmación, acceso manual, salida y recuperación en producción sin publicar la aplicación.
- [ ] Se mantiene el servicio de correo existente y quedan documentados sus requisitos, límites y resultados de entrega.
- [ ] El informe distingue las pruebas superadas de las bloqueadas en cada entorno y omite secretos y datos personales.

## Decisiones tomadas y descartadas

Las siguientes decisiones de alcance están confirmadas. La spec sigue pendiente de aprobación humana.

- **Confirmación obligatoria.** Sustituye el acceso inmediato de la SPEC 03 para verificar la titularidad del correo.
- **Inicio de sesión manual tras confirmar.** Conserva la sesión de otro jugador en el mismo navegador.
- **SMTP existente en Supabase.** Se conserva el servicio configurado y se documentan sus requisitos sin seleccionar proveedor.
- **Continuidad visual.** Se conserva el diseño arcade actual y se mejoran los formularios, los mensajes, la accesibilidad y el uso móvil.
- **Producción sin publicación.** Tras las pruebas de desarrollo se configurará y verificará Supabase Auth en producción. El despliegue de la aplicación queda fuera de esta entrega.
- **Una única especificación.** Las cuatro fases cubren el mismo flujo de acceso.

## Riesgos identificados

| Riesgo | Mitigación |
| --- | --- |
| Correos que no llegan | Revisar remitente, destinatarios admitidos y cuotas del servicio existente. Documentar los bloqueos de entrega. |
| Enlaces a rutas aún no disponibles en producción | Verificar los destinos antes de activar las plantillas y conservar los ajustes previos para revertir regresiones. |
| Registro pendiente interpretado como error | Estado explícito de confirmación pendiente |
| Enlaces consumidos por escáneres de correo | Verificación tras interacción explícita mediante POST |
| Enumeración de cuentas | Respuestas neutras en solicitudes públicas |
| Abuso del reenvío | Temporizador de interfaz y límites de Supabase |
| Pérdida de sesiones existentes | Clientes aislados para verificación y recuperación |
| Redirecciones incorrectas | Configuración independiente por entorno |
| Regresiones en puntuaciones | Pruebas con cuentas diferentes y modo invitado |

## Límites de ejecución

Solo una persona puede cambiar el estado a **Aprobado**. Mientras esta spec esté en borrador, su redacción no autoriza cambios en el código, en Supabase ni en producción.
