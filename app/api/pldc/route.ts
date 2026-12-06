import { getSupabaseAdmin, getUserFromRequest } from '@/lib/supabaseAdmin'

export const runtime = 'nodejs'

const privateHeaders = {
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
}

export async function GET(request: Request) {
  // Accept the existing session cookies or an Authorization header.
  // Never accept access tokens in a query string.
  if (new URL(request.url).searchParams.has('token')) {
    return new Response(null, { status: 400, headers: privateHeaders })
  }

  if (!(await getUserFromRequest(request))) {
    return new Response(null, { status: 401, headers: privateHeaders })
  }

  try {
    const { data, error } = await getSupabaseAdmin()
      .storage.from('pldc-private')
      .download('index.html')

    if (error || !data) {
      return new Response(null, { status: 503, headers: privateHeaders })
    }

    const html = await data.text()
    return new Response(html, {
      headers: { ...privateHeaders, 'Content-Type': 'text/plain; charset=utf-8' },
    })
  } catch {
    return new Response(null, { status: 503, headers: privateHeaders })
  }
}
