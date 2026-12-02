import { Navbar } from '@/components'
import { AnimatedText } from '@/components/AnimatedText'


export default function HomePage() {
  return (
    <>
      <div className="py-8 px-6">
        <Navbar title="Home" />
      </div>
      <div className="px-6 pb-8">
        <main className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <h1 className="text-5xl sm:text-6xl font-bold text-black mb-6 leading-tight">
              Share all your project links
              <br/>
              in{' '}
              <AnimatedText text="one place" className="text-neutral-900" loop />
              .
            </h1>
          </div>

          <div className="w-full bg-white rounded-2xl border border-neutral-200 flex items-center justify-center min-h-[480px] sm:min-h-[560px] mt-8">
            <div className="text-center p-8">
              <div className="w-20 h-20 mx-auto mb-4 bg-neutral-50 rounded-lg flex items-center justify-center">
                <svg className="w-10 h-10 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p className="text-neutral-400 text-sm">Your demo here</p>
            </div>
          </div>
        </main>
      </div>
    </>
  )
}