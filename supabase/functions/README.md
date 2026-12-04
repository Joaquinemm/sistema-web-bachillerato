# Edge Functions

Estas funciones viven en `supabase/functions` y deben desplegarse en el proyecto de Supabase.

## login-cedula

Permite iniciar sesión con cédula y contraseña.

- Recibe `{ cedula, password }`.
- Busca el correo del usuario por cédula con `service_role`.
- Autentica con `signInWithPassword`.
- Devuelve la sesión de Supabase y el perfil público del usuario.

Despliegue desde el Dashboard:

1. Edge Functions → Create function.
2. Nombre: `login-cedula`.
3. Pega el contenido de `supabase/functions/login-cedula/index.ts`.
4. Desactiva **Verify JWT**.
5. Deploy.

Con CLI:

```bash
supabase functions deploy login-cedula --no-verify-jwt
```

## recuperar-representante

Permite que un representante defina una nueva contraseña validando cédula, nombre completo y correo registrado.

- Recibe `{ cedula, nombre_completo, correo, nueva_password }`.
- Compara el nombre sin tildes ni mayúsculas.
- Aplica un máximo de 5 intentos fallidos por cédula en una hora.
- Actualiza la contraseña con `auth.admin.updateUserById`.

Despliegue desde el Dashboard:

1. Edge Functions → Create function.
2. Nombre: `recuperar-representante`.
3. Pega el contenido de `supabase/functions/recuperar-representante/index.ts`.
4. Desactiva **Verify JWT**.
5. Deploy.

Con CLI:

```bash
supabase functions deploy recuperar-representante --no-verify-jwt
```

## admin-usuarios

Permite que un administrador cree usuarios y restablezca contraseñas usando la Admin API. La función valida el JWT del solicitante y comprueba que su perfil tenga `rol = 'administrador'` y `activo = true`.

- Acción `crear`: recibe `{ accion, correo, password, cedula, nombres, apellidos, telefono, rol }`.
- Acción `restablecer-password`: recibe `{ accion, usuario_id, password }`.
- Crea la cuenta confirmada y asigna el rol elegido (`representante`, `validador`, `coordinador` o `administrador`).
- Si el rol no se puede asignar después de crear la cuenta, elimina el usuario recién creado.

Despliegue desde el Dashboard:

1. Edge Functions → Create function.
2. Nombre: `admin-usuarios`.
3. Pega el contenido de `supabase/functions/admin-usuarios/index.ts`.
4. Deja **Verify JWT** activado.
5. Deploy.

Con CLI:

```bash
supabase functions deploy admin-usuarios
```

## Variables de entorno

En Supabase alojado, las funciones reciben automáticamente:

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

No copies la `service_role` al frontend.

## CORS

Las funciones usan `Access-Control-Allow-Origin: *` para simplificar el desarrollo. En producción, cámbialo por el dominio del frontend.
