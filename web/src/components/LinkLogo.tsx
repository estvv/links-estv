'use client'

// Brand mapping: slug + brand color (hex without #)
// Using Iconify CDN with color param for colored logos
const brands: Record<string, { slug: string; color: string }> = {
  // Productivity
  'notion.so': { slug: 'notion', color: '000000' },
  'notion.site': { slug: 'notion', color: '000000' },
  'figma.com': { slug: 'figma', color: 'F24E1E' },
  'linear.app': { slug: 'linear', color: '5E6AD2' },
  'linear.com': { slug: 'linear', color: '5E6AD2' },

  // Google
  'drive.google.com': { slug: 'googledrive', color: '4285F4' },
  'docs.google.com': { slug: 'googledocs', color: '4285F4' },
  'sheets.google.com': { slug: 'googlesheets', color: '34A853' },
  'slides.google.com': { slug: 'googleslides', color: 'FBBC05' },
  'forms.google.com': { slug: 'googleforms', color: '7248D9' },

  // Dev tools
  'github.com': { slug: 'github', color: '181717' },
  'github.io': { slug: 'github', color: '181717' },
  'gitlab.com': { slug: 'gitlab', color: 'FC6D26' },
  'bitbucket.org': { slug: 'bitbucket', color: '0052CC' },
  'vercel.com': { slug: 'vercel', color: '000000' },
  'vercel.app': { slug: 'vercel', color: '000000' },
  'netlify.com': { slug: 'netlify', color: '00C7B7' },
  'railway.app': { slug: 'railway', color: '0B0D0E' },
  'render.com': { slug: 'render', color: '46E3E7' },
  'heroku.com': { slug: 'heroku', color: '430098' },
  'replit.com': { slug: 'replit', color: 'F26207' },
  'glitch.com': { slug: 'glitch', color: '3333FF' },
  'codesandbox.io': { slug: 'codesandbox', color: '151515' },
  'codepen.io': { slug: 'codepen', color: '000000' },

  // Cloud/DB
  'supabase.com': { slug: 'supabase', color: '3FCF8E' },
  'firebase.google.com': { slug: 'firebase', color: 'FFCA28' },
  'planetscale.com': { slug: 'planetscale', color: '000000' },
  'neon.tech': { slug: 'neon', color: '00E5FF' },
  'upstash.com': { slug: 'upstash', color: '00E5FF' },
  'cloud.google.com': { slug: 'googlecloud', color: '4285F4' },
  'aws.amazon.com': { slug: 'amazonwebservices', color: 'FF9900' },
  'digitalocean.com': { slug: 'digitalocean', color: '0080FF' },

  // Communication
  'slack.com': { slug: 'slack', color: '4A154B' },
  'discord.com': { slug: 'discord', color: '5865F2' },
  'discord.gg': { slug: 'discord', color: '5865F2' },
  'telegram.org': { slug: 'telegram', color: '26A5E4' },
  't.me': { slug: 'telegram', color: '26A5E4' },
  'whatsapp.com': { slug: 'whatsapp', color: '25D366' },
  'wa.me': { slug: 'whatsapp', color: '25D366' },

  // Social
  'linkedin.com': { slug: 'linkedin', color: '0A66C2' },
  'twitter.com': { slug: 'x', color: '000000' },
  'x.com': { slug: 'x', color: '000000' },
  'instagram.com': { slug: 'instagram', color: 'E4405F' },
  'facebook.com': { slug: 'facebook', color: '1877F2' },
  'fb.com': { slug: 'facebook', color: '1877F2' },
  'tiktok.com': { slug: 'tiktok', color: '000000' },
  'pinterest.com': { slug: 'pinterest', color: 'BD081C' },
  'twitch.tv': { slug: 'twitch', color: '9146FF' },
  'reddit.com': { slug: 'reddit', color: 'FF4500' },
  'medium.com': { slug: 'medium', color: '000000' },
  'substack.com': { slug: 'substack', color: 'FF6719' },
  'producthunt.com': { slug: 'producthunt', color: 'DA552F' },
  'dribbble.com': { slug: 'dribbble', color: 'EA4C89' },
  'behance.net': { slug: 'behance', color: '1769FF' },

  // Project Management
  'trello.com': { slug: 'trello', color: '0052CC' },
  'asana.com': { slug: 'asana', color: 'F06A6A' },
  'jira.com': { slug: 'jira', color: '0052CC' },
  'atlassian.net': { slug: 'jira', color: '0052CC' },
  'clickup.com': { slug: 'clickup', color: '7B68EE' },
  'airtable.com': { slug: 'airtable', color: '18BFFF' },
  'calendly.com': { slug: 'calendly', color: '006BFF' },
  'typeform.com': { slug: 'typeform', color: '262627' },
  'typeform.io': { slug: 'typeform', color: '262627' },

  // Design
  'canva.com': { slug: 'canva', color: '00C4CC' },
  'miro.com': { slug: 'miro', color: 'FFD02F' },
  'webflow.com': { slug: 'webflow', color: '4353FF' },
  'webflow.io': { slug: 'webflow', color: '4353FF' },
  'framer.com': { slug: 'framer', color: '0055FF' },

  // Video/Streaming
  'youtube.com': { slug: 'youtube', color: 'FF0000' },
  'youtu.be': { slug: 'youtube', color: 'FF0000' },
  'vimeo.com': { slug: 'vimeo', color: '1AB7EA' },
  'loom.com': { slug: 'loom', color: '625DF5' },
  'zoom.us': { slug: 'zoom', color: '2D8CFF' },
  'spotify.com': { slug: 'spotify', color: '1DB954' },

  // Payments
  'stripe.com': { slug: 'stripe', color: '635BFF' },
  'paypal.com': { slug: 'paypal', color: '000000' },

  // Storage
  'dropbox.com': { slug: 'dropbox', color: '0061FF' },
  'box.com': { slug: 'box', color: '0061FF' },

  // Email/Marketing
  'mailchimp.com': { slug: 'mailchimp', color: 'FFE01B' },
  'sendgrid.com': { slug: 'sendgrid', color: '1A82E2' },
  'resend.com': { slug: 'resend', color: '000000' },

  // Support
  'intercom.com': { slug: 'intercom', color: '1F8DED' },
  'zendesk.com': { slug: 'zendesk', color: '03363D' },

  // Q&A
  'stackoverflow.com': { slug: 'stackoverflow', color: 'F58025' },
  'quora.com': { slug: 'quora', color: 'B92B27' },
}

function getBrandFromUrl(url: string): { slug: string; color: string } | null {
  try {
    const hostname = new URL(url).hostname.replace('www.', '').toLowerCase()

    for (const [domain, brand] of Object.entries(brands)) {
      if (hostname === domain || hostname.endsWith('.' + domain)) {
        return brand
      }
    }

    return null
  } catch {
    return null
  }
}

interface LinkLogoProps {
  url: string
  className?: string
  accentColor?: string
}

export function LinkLogo({ url, className = 'w-5 h-5', accentColor }: LinkLogoProps) {
  const brand = getBrandFromUrl(url)

  if (brand) {
    return (
      <img
        src={`https://api.iconify.design/simple-icons/${brand.slug}.svg?color=%23${brand.color}`}
        alt=""
        className={className}
      />
    )
  }

  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke={accentColor || 'currentColor'} strokeWidth="2">
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  )
}