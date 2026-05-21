'use client'

import { useRef } from 'react'
import { PRESET_COLORS } from '@/lib/theme'

interface ColorPickerProps {
  value: string
  onChange: (color: string) => void
}

export function ColorPicker({ value, onChange }: ColorPickerProps) {
  const nativeRef = useRef<HTMLInputElement>(null)

  return (
    <div className="space-y-4">
      <label className="block text-sm font-medium text-black">
        Accent Color
      </label>
      <div className="flex flex-col items-center gap-2">
        <button
          type="button"
          onClick={() => nativeRef.current?.click()}
          className="w-16 h-16 rounded-lg border-2 border-neutral-200 overflow-hidden hover:border-neutral-300 transition-colors"
        >
          <div className="w-full h-full" style={{ backgroundColor: value }} />
        </button>
        <span className="font-mono text-xs text-neutral-400">{value}</span>
        <input
          ref={nativeRef}
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="sr-only"
        />
      </div>

      <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 sm:gap-1.5">
        {PRESET_COLORS.map((color) => (
          <button
            key={color.hex}
            type="button"
            onClick={() => onChange(color.hex)}
            className={`aspect-square rounded-lg sm:rounded-md border-2 transition-transform hover:scale-110 min-h-[32px] sm:min-h-0 ${
              value === color.hex
                ? 'border-neutral-900 scale-110 ring-2 ring-neutral-900/20'
                : 'border-transparent'
            }`}
            style={{ backgroundColor: color.hex }}
            title={color.name}
          />
        ))}
      </div>
    </div>
  )
}