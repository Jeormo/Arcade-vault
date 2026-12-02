## Arcade Vault

Es una plataforma para jugar online y competir por la mayor cantidad de puntos.

## Configuración de Supabase para desarrollo

1. En el panel del proyecto de desarrollo existente, abre **Connect** y copia la URL del proyecto y la clave publicable en `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` de `.env.local`. Usa `.env.example` como plantilla y conserva los valores de contacto que ya tengas. [Configuración del cliente SSR](https://supabase.com/docs/guides/auth/server-side/creating-a-client)
2. En **Authentication → Sign In / Providers → Email**, habilita el proveedor de correo y desactiva **Confirm email**. Comprueba que el proyecto permite nuevos registros. Así una cuenta nueva puede acceder inmediatamente con correo y contraseña. [Autenticación por contraseña](https://supabase.com/docs/guides/auth/passwords)
3. Define `APP_URL` con el origen de Arcade Vault, por ejemplo `http://localhost:3000`. En **Authentication → URL Configuration**, usa ese origen como **Site URL** y añade la URL exacta de recuperación a **Redirect URLs**, por ejemplo `http://localhost:3000/acceso/nueva-contrasena`. Si arrancas en otro puerto, ajusta `APP_URL` y la configuración de URLs del panel. [URLs de redirección en Supabase](https://supabase.com/docs/guides/auth/redirect-urls)
4. En **Authentication → Emails → Reset password**, sustituye el enlace de la plantilla por el siguiente. Conserva la ruta exacta del paso anterior y el `#` antes del token. El navegador guarda el fragmento hasta que se envía el formulario. [Plantillas de correo de Supabase](https://supabase.com/docs/guides/auth/auth-email-templates)

   ```html
   <a href="{{ .RedirectTo }}#token_hash={{ .TokenHash }}">Cambiar contraseña</a>
   ```

   Para comprobar el envío con el SMTP integrado, usa una dirección del equipo del proyecto. Si el proyecto ya usa SMTP propio, prueba con un buzón al que tengas acceso. [SMTP de Supabase](https://supabase.com/docs/guides/auth/auth-smtp)

## Usa Spec Driven Design

Basado en /spec y /spec-impl

Siguiendo las buenas practicas recomendadas aquí:
https://github.com/Klerith/fernando-skills

## Skills usadas

```bash
npx skills@latest add Klerith/fernando-skills
```
