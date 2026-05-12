'use client'

interface AnimatedTextProps {
  text: string
  className?: string
  as?: 'span' | 'div' | 'h1' | 'h2' | 'h3' | 'p'
  loop?: boolean
}

export function AnimatedText({ text, className = '', as: Tag = 'span', loop }: AnimatedTextProps) {
  return (
    <Tag className={`${className} ${loop ? 'animate-gradient-sweep-loop' : 'animate-gradient-sweep'}`} data-text={text}>
      {text}
    </Tag>
  )
}