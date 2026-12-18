# SPEC 14 — Seguridad básica de Arcade Vault

> **Status:** Borrador  
> **Depends on:** SPEC 02, SPEC 03, SPEC 05, SPEC 13  
> **Date:** 2026-12-18  
> **Objective:** Aplicar y verificar las medidas del checklist de seguridad en Next.js y Supabase.

## Alcance

- Verificar RLS en `public.games` y `public.game_scores`. `game_scores` es la tabla de puntuaciones que el checklist llama `scores`.
- Exigir un mínimo de ocho caracteres al crear o cambiar una contraseña y activar la protección nativa contra contraseñas filtradas donde el plan lo permita.
- Aplicar el límite nativo de Supabase Auth y verificar que distingue las IP de los visitantes que se registran a través de Next.js.
- Añadir las tres cabeceras HTTP del checklist y revisar los avisos y errores del Security Advisor.
- Validar primero en local y desarrollo alojado. Aplicar en producción después de validar y confirmar el proyecto de Supabase y el origen HTTPS.

**Fuera del alcance**

- Cambiar de plan de Supabase, cambiar el proveedor de correo, añadir CAPTCHA o introducir un limitador propio.
- Corregir los avisos del Security Advisor ajenos al checklist. Su inventario servirá para otra spec.

## Modelo de datos

Se reutilizan `public.games` y `public.game_scores`, con las políticas, los permisos y las RPC existentes. La spec no introduce tablas ni datos de usuario persistentes.

## Plan de implementación

1. **Levantar la línea base.** Comprobar RLS, políticas y permisos, los ajustes de Auth y los avisos y errores del Security Advisor por entorno. Registrar identificador, severidad y disposición de cada hallazgo. Las migraciones existentes ya habilitan RLS en las dos tablas. Si el entorno difiere, crear una migración correctiva que restablezca los permisos esperados y conservar las RPC del ranking.
2. **Alinear las contraseñas.** Actualizar `lib/auth-input.ts`, su texto de ayuda y el mínimo de Supabase local y alojado. Aplicar la regla a registro y recuperación. Conservar el acceso con contraseñas existentes. Mostrar un mensaje en español ante un rechazo por contraseña débil o filtrada sin revelar si la cuenta existe. En proyectos elegibles, activar la protección nativa y comprobar el aviso del panel por su nombre. En Free, registrar el bloqueo y continuar con las demás medidas. [Seguridad de contraseñas](https://supabase.com/docs/guides/auth/password-security)
3. **Limitar el registro por IP.** Configurar la tasa sostenida nativa de 10 solicitudes cada cinco minutos por IP. La protección permite ráfagas y el ajuste también afecta a otros flujos de Auth. Para el registro en Next.js, usar un cliente aislado de servidor con una clave secreta y reenviar mediante `Sb-Forwarded-For` la IP validada por el proxy de confianza del alojamiento. Si el origen de la IP no es verificable o falta la configuración, conservar el cliente habitual y registrar que la protección por IP real sigue pendiente en ese entorno. Ante `over_request_rate_limit`, indicar que se vuelva a intentar más tarde. Tratar las cuotas de correo como una condición distinta. [Límites de Auth](https://supabase.com/docs/guides/auth/rate-limits) · [Reenvío de IP](https://supabase.com/docs/guides/auth/rate-limits/ip-forwarding)
4. **Añadir las cabeceras.** Configurar `headers()` en `next.config.ts` para todas las rutas de la aplicación con `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` y `Referrer-Policy: strict-origin-when-cross-origin`. [Cabeceras en Next.js](https://nextjs.org/docs/app/api-reference/config/next-config-js/headers)
5. **Documentar y validar por entorno.** Actualizar el README con los ajustes, las pruebas y los bloqueos, sin copiar secretos. Volver a consultar el Security Advisor. Antes de aplicar en producción, confirmar el proyecto y el origen HTTPS y registrar los ajustes anteriores. Restaurar los ajustes afectados si aparece una regresión.

## Criterios de aceptación

- [ ] RLS está activado en ambas tablas. Los roles `anon` y `authenticated` pueden leer el catálogo, pero las escrituras directas sobre `games` y el acceso directo a `game_scores` están denegados. El ranking público y las RPC de marca personal y publicación funcionan con los permisos previstos.
- [ ] El registro y la recuperación rechazan una contraseña de siete caracteres y aceptan una de ocho que cumple los demás requisitos. Una cuenta existente cuyo acceso usa una contraseña anterior más corta conserva el acceso.
- [ ] La protección nativa rechaza una contraseña de prueba filtrada durante el registro y el cambio de contraseña en un proyecto elegible. En Free, la verificación queda registrada como pendiente por plan.
- [ ] Dos IP de prueba autorizadas tienen límites independientes en desarrollo. Cuando una agota el límite de Auth, el formulario muestra el mensaje de espera y la otra sigue operativa. Se distingue la cuota de correo del límite por IP.
- [ ] Las tres cabeceras aparecen con sus valores exactos en la portada, acceso y reproductor al servir una compilación de producción. Pasan `npm run lint`, `npm run build` y las pruebas manuales de confirmación, recuperación y ranking.
- [ ] El inventario del Security Advisor recoge los avisos y errores iniciales y su estado tras los cambios, incluidas las configuraciones conservadas intencionadamente.

## Decisiones

- Usar desarrollo local y alojado primero y aplicar en producción después de validar.
- Usar la tasa nativa acordada de 10 solicitudes cada cinco minutos por IP. La capacidad de ráfaga de Supabase forma parte del comportamiento aceptado.
- Mantener pendiente la protección contra contraseñas filtradas donde el plan no permita activarla y continuar con el resto.
- Inventariar los demás avisos y reservar su corrección para otra spec.
