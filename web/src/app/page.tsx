import { Navbar } from '@/components'
import { AnimatedText } from '@/components/AnimatedText'
import { Analytics } from "@vercel/analytics/next"

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gray-50 py-4 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto">
        <Navbar title="Home" />
        <main className="mt-8">
          <div className="text-center mb-8">
            <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-5 leading-tight">
              Share all your project links
              <br/>
              in{' '}
              <AnimatedText text="one place" className="text-brand-600" loop />
              .
            </h1>
          </div>

          <div className="w-full bg-white rounded-2xl border border-gray-200 shadow-lg flex items-center justify-center" style={{ minHeight: '400px' }}>
            <div className="text-center p-8">
              <div className="w-20 h-20 mx-auto mb-4 bg-gray-100 rounded-xl flex items-center justify-center">
                <svg className="w-10 h-10 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p className="text-gray-400">Your demo here</p>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}