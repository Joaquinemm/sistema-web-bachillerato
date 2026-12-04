import { createClient } from 'jsr:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

// Calcula SHA-256 hex
async function sha256Hex(buffer: ArrayBuffer): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', buffer)
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405)

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    // Cliente con service_role para subir a Storage y ejecutar RPC
    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    // Cliente con token del usuario para validar sesión
    const authHeader = req.headers.get('Authorization')?.replace('Bearer ', '')
    if (!authHeader) return json({ error: 'Token requerido' }, 401)

    const userClient = createClient(supabaseUrl, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${authHeader}` } },
    })

    const { data: { user }, error: userError } = await userClient.auth.getUser(authHeader)
    if (userError || !user) return json({ error: 'Sesión inválida' }, 401)

    // Parsear FormData
    const formData = await req.formData()
    const file = formData.get('file') as File | null
    const inscripcionId = formData.get('inscripcion_id') as string | null
    const tipo = formData.get('tipo') as string | null

    if (!file || !inscripcionId || !tipo) {
      return json({ error: 'Faltan campos: file, inscripcion_id, tipo' }, 400)
    }

    // Validaciones básicas
    if (file.size > 5_242_880) return json({ error: 'Archivo > 5 MB' }, 400)
    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)) {
      return json({ error: 'Tipo no permitido (PDF, JPEG, PNG)' }, 400)
    }

    // Calcular hash
    const arrayBuffer = await file.arrayBuffer()
    const hash = await sha256Hex(arrayBuffer)

    // Ruta en Storage: {user_id}/{inscripcion_id}/{tipo}/{hash}_{original}
    const storagePath = `${user.id}/${inscripcionId}/${tipo}/${hash}_${file.name}`

    // Subir a Storage (bucket privado)
    const { error: uploadError } = await admin.storage
      .from('documentos')
      .upload(storagePath, file, { contentType: file.type, upsert: false })

    if (uploadError) {
      console.error('Upload error', uploadError)
      return json({ error: 'Error subiendo archivo' }, 500)
    }

    // Registrar en BD vía RPC (usa service_role, bypass RLS)
    const { data, error: rpcError } = await admin.rpc('registrar_documento', {
      p_inscripcion_id: inscripcionId,
      p_tipo: tipo,
      p_storage_path: storagePath,
      p_nombre_original: file.name,
      p_mime_type: file.type,
      p_size_bytes: file.size,
      p_sha256: hash,
      p_subido_por: user.id,
    })

    if (rpcError) {
      // Rollback: borrar de Storage si falla RPC
      await admin.storage.from('documentos').remove([storagePath])
      console.error('RPC error', rpcError)
      const msg = rpcError.message?.includes('DOCUMENTO_NO_APLICA') ? 'Ese documento no aplica para esta inscripción'
        : rpcError.message?.includes('INSCRIPCION_BLOQUEADA') ? 'Inscripción no editable'
        : rpcError.message?.includes('YA_EXISTE') ? 'Ya existe versión vigente'
        : 'No se pudo registrar'
      return json({ error: msg }, 400)
    }

    return json({ documento: data }, 201)
  } catch (e) {
    console.error('subir-documento error', e)
    return json({ error: 'Error interno' }, 500)
  }
})