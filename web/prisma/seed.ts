import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcrypt'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  await prisma.portalLink.deleteMany()
  await prisma.portal.deleteMany()

  const pin1Hash = await bcrypt.hash('1234', 10)
  const portal1 = await prisma.portal.create({
    data: {
      slug: 'fixture',
      adminToken: 'admin-fixture-token-001',
      projectName: 'Fixture Project',
      pinHash: pin1Hash,
      accentColor: '#6366f1',
      links: {
        create: [
          // Productivity
          { label: 'Notion', url: 'https://www.notion.so/product', icon: 'globe', position: 0 },
          { label: 'Figma', url: 'https://www.figma.com/community', icon: 'globe', position: 1 },
          { label: 'Linear', url: 'https://linear.app', icon: 'globe', position: 2 },
          // Google
          { label: 'Google Drive', url: 'https://drive.google.com', icon: 'globe', position: 3 },
          { label: 'Google Docs', url: 'https://docs.google.com/document/d/1xBHQE', icon: 'globe', position: 4 },
          // Dev tools
          { label: 'GitHub', url: 'https://github.com', icon: 'globe', position: 5 },
          { label: 'Vercel', url: 'https://vercel.com', icon: 'globe', position: 6 },
          { label: 'CodePen', url: 'https://codepen.io', icon: 'globe', position: 7 },
          // Cloud/DB
          { label: 'Supabase', url: 'https://supabase.com', icon: 'globe', position: 8 },
          { label: 'Neon', url: 'https://neon.tech', icon: 'globe', position: 9 },
          // Communication
          { label: 'Slack', url: 'https://slack.com', icon: 'globe', position: 10 },
          { label: 'Discord', url: 'https://discord.gg/example', icon: 'globe', position: 11 },
          { label: 'Telegram', url: 'https://t.me/example', icon: 'globe', position: 12 },
          { label: 'WhatsApp', url: 'https://wa.me/1234567890', icon: 'globe', position: 13 },
          // Social
          { label: 'X / Twitter', url: 'https://x.com', icon: 'globe', position: 14 },
          { label: 'LinkedIn', url: 'https://www.linkedin.com', icon: 'globe', position: 15 },
          { label: 'Instagram', url: 'https://www.instagram.com', icon: 'globe', position: 16 },
          { label: 'TikTok', url: 'https://www.tiktok.com', icon: 'globe', position: 17 },
          { label: 'Reddit', url: 'https://www.reddit.com', icon: 'globe', position: 18 },
          // Project Management
          { label: 'Trello', url: 'https://trello.com', icon: 'globe', position: 19 },
          { label: 'Calendly', url: 'https://calendly.com', icon: 'globe', position: 20 },
          // Design
          { label: 'Canva', url: 'https://www.canva.com', icon: 'globe', position: 21 },
          // Video/Streaming
          { label: 'YouTube', url: 'https://www.youtube.com', icon: 'globe', position: 22 },
          { label: 'Spotify', url: 'https://open.spotify.com', icon: 'globe', position: 23 },
          // Payments
          { label: 'Stripe', url: 'https://stripe.com', icon: 'globe', position: 24 },
          // Q&A
          { label: 'Stack Overflow', url: 'https://stackoverflow.com', icon: 'globe', position: 25 },
          // Generic (no brand match — shows link icon with accent color)
          { label: 'Email Me', url: 'mailto:hello@example.com', icon: 'globe', position: 26 },
        ],
      },
    },
  })

  console.log(`Created fixture portal: /p/${portal1.slug}`)

  const pin2Hash = await bcrypt.hash('5678', 10)
  const portal2 = await prisma.portal.create({
    data: {
      slug: 'demo',
      adminToken: 'admin-demo-token-002',
      projectName: 'Demo Project',
      pinHash: pin2Hash,
      accentColor: '#f97316',
      links: {
        create: [
          { label: 'Etsy Store', url: 'https://www.etsy.com', icon: 'globe', position: 0 },
          { label: 'Instagram', url: 'https://www.instagram.com', icon: 'globe', position: 1 },
          { label: 'Contact', url: 'mailto:contact@fixture.com', icon: 'globe', position: 2 },
        ],
      },
    },
  })

  console.log(`Created demo portal: /p/${portal2.slug}`)
  console.log('Done seeding.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })