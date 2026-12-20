import {Loader2} from 'lucide-react'

export default function LoadingScreen({progress,onCancel}) {
  return <main className="min-h-screen grid place-items-center p-6 text-center">
    <section className="glass-card p-10 max-w-lg">
      <Loader2 className="animate-spin text-orange-400 mx-auto" size={34}/>
      <h2 className="font-display font-bold text-2xl mt-5">Analyzing your papers</h2>
      <p role="status" className="text-white/75 my-4">{progress}</p>
      <button onClick={onCancel} className="border border-white/20 rounded-lg px-5 py-2">Cancel</button>
    </section>
  </main>
}
