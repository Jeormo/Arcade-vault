## Arcade Vault

Es una plataforma para jugar online y competir por la mayor cantidad de puntos.

## Pruebas locales de autenticación

1. Con Docker en ejecución, arranca Supabase con `npx supabase start` desde esta carpeta. La configuración local habilita la confirmación obligatoria y carga las dos plantillas de Arcade Vault.
2. En `.env.local`, usa la URL local y la clave **Publishable** que muestra `npx supabase status` para `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Usa `APP_URL=http://localhost:3000`.
3. Arranca Arcade Vault con `npm run dev`. Prueba el registro en `/acceso` y la recuperación en `/acceso/recuperar`. Abre Mailpit en `http://127.0.0.1:54324` para revisar los mensajes y seguir los enlaces. Puedes usar una dirección de prueba ficticia. [Pruebas locales de Supabase Auth](https://supabase.com/docs/guides/auth/testing-auth-flows)

## Configuración de Supabase alojado

1. En el panel del proyecto de desarrollo existente, abre **Connect** y copia la URL del proyecto y la clave publicable en `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` de `.env.local`. Usa `.env.example` como plantilla y conserva los valores de contacto que ya tengas. [Configuración del cliente SSR](https://supabase.com/docs/guides/auth/server-side/creating-a-client)
2. En **Authentication → Sign In / Providers → Email**, habilita el acceso por correo, los nuevos registros y **Confirm email**. Tras confirmar, el jugador inicia sesión con su contraseña.
3. Define `APP_URL` con el origen de la aplicación. Para desarrollo local utiliza `http://localhost:3000`. En producción hace falta el origen HTTPS real. En **URL Configuration**, comprueba la **Site URL** del entorno y añade a **Redirect URLs** los dos destinos completos de la tabla, conservando las entradas de otros flujos. Si cambia el puerto, actualiza también ambos destinos. [Redirecciones de Supabase](https://supabase.com/docs/guides/auth/redirect-urls)

   | Plantilla en Supabase | Asunto y HTML | Destino en desarrollo local |
   | --- | --- | --- |
   | Confirm signup | [Confirma tu cuenta de Arcade Vault](supabase/templates/confirmation.html) | `http://localhost:3000/acceso/confirmar` |
   | Reset password | [Recupera tu acceso a Arcade Vault](supabase/templates/recovery.html) | `http://localhost:3000/acceso/nueva-contrasena` |

4. En **Authentication → Emails**, copia el HTML y el asunto correspondientes cuando el entorno sirva ambas rutas. El registro y el reenvío comparten la plantilla de confirmación. El enlace lleva el token en el fragmento y la aplicación lo verifica al enviar el formulario. Desactiva el seguimiento de enlaces del proveedor si reescribe las URL. [Plantillas de Supabase Auth](https://supabase.com/docs/guides/auth/auth-email-templates)
5. Conserva el servicio SMTP configurado. Con el servicio integrado, Supabase gestiona el remitente, restringe los destinatarios a miembros del equipo y documenta un límite de dos mensajes por hora, sin garantía de entrega. Con SMTP propio, comprueba en el proveedor el remitente autorizado, la verificación del dominio, las restricciones de destinatarios y su cuota. Comprueba también el límite del proyecto en **Authentication → Rate Limits**. Verifica la entrega en un buzón permitido, incluida la carpeta de spam. [SMTP de Supabase](https://supabase.com/docs/guides/auth/auth-smtp) · [Límites de Auth](https://supabase.com/docs/guides/auth/rate-limits)

**Revisión de la fase 2 (17 de diciembre de 2026).** En el proyecto independiente `arcade-vault-dev` se verificaron la confirmación obligatoria, el origen `http://localhost:3000` y las dos redirecciones de la tabla. El correo integrado tiene una cuota de dos mensajes por hora y un intervalo de un minuto. La API de Supabase rechazó las plantillas personalizadas con el correo integrado del plan Free (`entitlement_required`). Las pruebas de correo se harán con Mailpit en Supabase local.

## Verificación de acceso por entorno

Consulta el [informe de la fase 4](reports/auth/2026-12-17-fase-4.md) para distinguir lo comprobado de lo pendiente. El proyecto vinculado a la CLI puede ser distinto del que usa la aplicación. Comprueba el destino antes de cambiar ajustes.

| Entorno | `APP_URL` y Site URL | Correo y destinos |
| --- | --- | --- |
| Supabase local | `http://localhost:3000` | Mailpit y las dos rutas de la tabla anterior |
| Desarrollo alojado | `http://localhost:3000` para la aplicación local | Proyecto `arcade-vault-dev`, ambas redirecciones exactas. Verifica que el plan admita las plantillas antes de probar por correo. |
| Producción | Origen HTTPS confirmado, sin ruta, consulta ni fragmento | Añade al origen `/acceso/confirmar` y `/acceso/nueva-contrasena`. No uses localhost ni comodines. |

Usa la URL y la clave publicable del **mismo proyecto** en las dos variables `NEXT_PUBLIC_SUPABASE_*`. Mantén `APP_URL`, las claves privadas y los datos de contacto fuera de las variables públicas. No copies claves administrativas en la aplicación. Reinicia desarrollo o vuelve a compilar si cambian las variables públicas. Para probar con HTTP local usa `npm run dev`, porque las acciones de correo exigen HTTPS en modo producción.

1. Guarda en un espacio privado los ajustes previos de Auth, los asuntos y el HTML vigentes, sin contraseñas ni tokens. Comprueba proveedor de correo, registro, confirmación, política de contraseñas, límites y redirecciones. Conserva SMTP y las entradas de otros flujos.
2. Antes de activar plantillas en un entorno, abre ambas rutas en esa instancia. Comprueba que muestran el formulario esperado, que el GET no verifica el token y que el POST lee el valor del fragmento. Si falta una ruta o el proveedor rechaza el HTML, detén el cambio y registra el bloqueo.
3. Usa un buzón controlado y dos navegadores. Registra una cuenta, intenta entrar antes de confirmar, espera 60 segundos y solicita otro enlace. Comprueba la entrega y usa el último enlace. Verifica que solo el botón confirma, que reutilizarlo ofrece reenvío y que se mantiene la sesión del otro jugador.
4. Entra con contraseña, recarga y comprueba el alias y la redirección desde `/acceso`. Cierra sesión. Compara la respuesta de recuperación para una dirección conocida y otra desconocida. Cambia la contraseña desde el correo y comprueba tanto la nueva como la anterior.
5. En desarrollo juega con dos cuentas de igual alias y contrasta sus marcas por separado en la ficha y el Salón. Como invitado, recarga y revisa `av_scores`. Comprueba las pantallas con teclado y tacto a 320 px. Ejecuta `npm run lint` y `npm run build`.
6. Registra los resultados por entorno sin enlaces, direcciones personales ni secretos. Ante una regresión, restaura solo los ajustes modificados desde la copia previa y vuelve a probar el flujo afectado. Esta verificación no requiere publicar la aplicación.

## Usa Spec Driven Design

Basado en /spec y /spec-impl

Siguiendo las buenas practicas recomendadas aquí:
https://github.com/Klerith/fernando-skills

## Skills usadas

```bash
npx skills@latest add Klerith/fernando-skills
```
