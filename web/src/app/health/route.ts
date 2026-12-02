// Deployed version, so a deploy can check itself (deploy/deploy.sh).
export const dynamic = 'force-dynamic'

export function GET() {
  return Response.json({ status: 'ok', commit: process.env.APP_COMMIT || 'dev' })
}
