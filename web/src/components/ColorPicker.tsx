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
      <div className="flex flex-col items-center gap-2">
        <button
          type="button"
          onClick={() => nativeRef.current?.click()}
          className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border-2 border-gray-200 overflow-hidden hover:border-gray-300 transition-colors shadow-sm"
        >
          <div className="w-full h-full" style={{ backgroundColor: value }} />
        </button>
        <span className="font-mono text-xs text-gray-500">{value}</span>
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
            className={`aspect-square rounded-lg sm:rounded-md border-2 transition-transform hover:scale-110 min-h-[36px] sm:min-h-0 ${
              value === color.hex
                ? 'border-gray-900 scale-110 ring-2 ring-gray-900/20'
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