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

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405)

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const authHeader = req.headers.get('Authorization')?.replace('Bearer ', '')
    if (!authHeader) return json({ error: 'Token requerido' }, 401)

    const userClient = createClient(supabaseUrl, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${authHeader}` } },
    })

    const { data: { user }, error: userError } = await userClient.auth.getUser(authHeader)
    if (userError || !user) return json({ error: 'Sesión inválida' }, 401)

    const body = await req.json().catch(() => ({}))
    const documentoId = body.documento_id as string | null
    const expiresIn = Number(body.expires_in ?? 3600) // 1 hora por defecto

    if (!documentoId) return json({ error: 'documento_id requerido' }, 400)

    // Verificar que el documento existe y el usuario tiene acceso
    const { data: doc, error: docError } = await admin
      .from('documentos')
      .select('id, storage_path, inscripcion_id, subido_por, nombre_original, mime_type')
      .eq('id', documentoId)
      .maybeSingle()

    if (docError || !doc) return json({ error: 'Documento no encontrado' }, 404)

    // Verificar permisos: dueño, o validador/coordinador/admin
    const { data: perfil } = await admin
      .from('usuarios')
      .select('rol')
      .eq('id', user.id)
      .maybeSingle()

    const esAdmin = ['validador', 'coordinador', 'administrador'].includes(perfil?.rol ?? '')
    const esDueno = doc.subido_por === user.id

    if (!esDueno && !esAdmin) {
      return json({ error: 'Sin permisos' }, 403)
    }

    // Generar signed URL
    const { data: signedUrlData, error: signError } = await admin.storage
      .from('documentos')
      .createSignedUrl(doc.storage_path, expiresIn)

    if (signError || !signedUrlData?.signedUrl) {
      console.error('Sign error', signError)
      return json({ error: 'Error generando URL' }, 500)
    }

    return json({
      url: signedUrlData.signedUrl,
      nombre_original: doc.nombre_original,
      mime_type: doc.mime_type,
      expires_in: expiresIn,
    })
  } catch (e) {
    console.error('url-documento error', e)
    return json({ error: 'Error interno' }, 500)
  }
})