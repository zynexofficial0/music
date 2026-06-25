'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Mic, Music, Sliders, Download, Drum, Piano, Waves, Sparkles, ArrowRight, Play, Headphones } from 'lucide-react';

const features = [
  { icon: Mic, title: 'Vocal Recording & Autotune', desc: 'Record vocals in-browser and apply pitch correction with key, scale, and retune controls.' },
  { icon: Drum, title: 'Beat Maker & Drum Sequencer', desc: 'Build patterns on a 16-step sequencer with synthesized kick, snare, hats, and more.' },
  { icon: Piano, title: 'Virtual Instruments', desc: 'Play synths, bass, pads, and keys. Compose in the piano roll with full MIDI editing.' },
  { icon: Sliders, title: 'Effects Rack & Mixer', desc: 'Reverb, delay, EQ, compression, distortion, filters — chain effects per track.' },
  { icon: Waves, title: 'Waveform Editing', desc: 'Upload audio, see waveforms, trim and arrange clips on a multi-track timeline.' },
  { icon: Download, title: 'Export to WAV', desc: 'Render your full arrangement offline and download a finished WAV file.' },
];

const steps = [
  { n: '01', title: 'Create a Project', desc: 'Start from scratch or open a saved session from your dashboard.' },
  { n: '02', title: 'Build & Record', desc: 'Lay down beats, record vocals, import audio, and arrange on the timeline.' },
  { n: '03', title: 'Mix & Export', desc: 'Dial in effects, mix your tracks, and export the final song as WAV.' },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background gradient-mesh overflow-x-hidden">
      {/* Nav */}
      <nav className="fixed top-0 inset-x-0 z-50 glass">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center glow-blue">
              <Music className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold text-lg tracking-tight">Karsaaz<span className="text-sky-400"> Studio</span></span>
          </Link>
          <div className="hidden md:flex items-center gap-8 text-sm text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition-colors">Features</a>
            <a href="#how" className="hover:text-foreground transition-colors">How it works</a>
            <a href="#pricing" className="hover:text-foreground transition-colors">Pricing</a>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login"><Button variant="ghost" size="sm">Login</Button></Link>
            <Link href="/signup"><Button size="sm" className="glow-blue">Start Studio</Button></Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative pt-40 pb-24 px-6">
        <div className="max-w-5xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass text-xs text-muted-foreground mb-8"
          >
            <Sparkles className="w-3.5 h-3.5 text-sky-400" />
            Browser-based music production — no install required
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-5xl md:text-7xl font-bold tracking-tight leading-[1.05]"
          >
            Produce, tune, mix,<br />
            and export your songs<br />
            <span className="bg-gradient-to-r from-sky-400 via-blue-500 to-cyan-400 bg-clip-text text-transparent text-glow">in one browser studio.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="mt-8 text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto"
          >
            Autotune vocals. Build beats. Arrange tracks. Apply effects. Export finished songs.
            A real online DAW powered by the Web Audio API.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="mt-10 flex flex-wrap items-center justify-center gap-4"
          >
            <Link href="/signup">
              <Button size="lg" className="glow-blue-strong text-base px-8 h-12">
                Start Studio <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
            <Link href="/dashboard?demo=1">
              <Button size="lg" variant="outline" className="text-base px-8 h-12">
                <Play className="w-4 h-4 mr-2" /> Try Demo
              </Button>
            </Link>
          </motion.div>

          <p className="mt-6 text-xs text-muted-foreground">No credit card required · Works in modern Chrome, Edge, Firefox</p>
        </div>

        {/* App preview mockup */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="max-w-6xl mx-auto mt-20"
        >
          <div className="relative rounded-2xl glass p-2 glow-blue-strong">
            <div className="rounded-xl bg-[hsl(222,47%,5%)] overflow-hidden">
              <StudioPreview />
            </div>
          </div>
        </motion.div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold tracking-tight">Everything you need to make a track</h2>
            <p className="mt-4 text-muted-foreground text-lg max-w-2xl mx-auto">A complete production toolkit running entirely in your browser.</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.05 }}
              >
                <Card className="p-6 h-full hover:border-sky-500/40 transition-colors group glass">
                  <div className="w-11 h-11 rounded-lg bg-sky-500/10 border border-sky-500/20 flex items-center justify-center mb-4 group-hover:glow-blue transition-all">
                    <f.icon className="w-5 h-5 text-sky-400" />
                  </div>
                  <h3 className="font-semibold text-lg mb-2">{f.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="py-24 px-6 border-t border-border/40">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-center mb-16">From idea to export in three steps</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {steps.map((s, i) => (
              <motion.div
                key={s.n}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.1 }}
                className="relative"
              >
                <div className="text-6xl font-bold text-sky-500/20 mb-4">{s.n}</div>
                <h3 className="text-xl font-semibold mb-2">{s.title}</h3>
                <p className="text-muted-foreground">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-24 px-6 border-t border-border/40">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">Simple pricing</h2>
          <p className="text-muted-foreground text-lg mb-12">Start free. Upgrade when you're ready.</p>
          <div className="grid md:grid-cols-2 gap-6">
            <Card className="p-8 text-left glass">
              <h3 className="text-2xl font-semibold mb-2">Free</h3>
              <p className="text-muted-foreground mb-6">For getting started</p>
              <div className="text-4xl font-bold mb-6">$0<span className="text-base font-normal text-muted-foreground">/mo</span></div>
              <ul className="space-y-3 text-sm text-muted-foreground mb-8">
                <li>Unlimited projects</li>
                <li>Beat maker & instruments</li>
                <li>WAV export</li>
                <li>Local storage</li>
              </ul>
              <Link href="/signup"><Button variant="outline" className="w-full">Get Started</Button></Link>
            </Card>
            <Card className="p-8 text-left glass border-sky-500/40 relative">
              <div className="absolute -top-3 right-6 px-3 py-1 rounded-full bg-sky-500 text-xs font-medium text-white">Popular</div>
              <h3 className="text-2xl font-semibold mb-2">Pro <span className="text-xs text-muted-foreground">(coming soon)</span></h3>
              <p className="text-muted-foreground mb-6">For serious producers</p>
              <div className="text-4xl font-bold mb-6">$12<span className="text-base font-normal text-muted-foreground">/mo</span></div>
              <ul className="space-y-3 text-sm text-muted-foreground mb-8">
                <li>Everything in Free</li>
                <li>Cloud project sync</li>
                <li>MP3 export</li>
                <li>Advanced autotune engine</li>
                <li>Priority effects & presets</li>
              </ul>
              <Button className="w-full glow-blue" disabled>Join Waitlist</Button>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6">
        <div className="max-w-3xl mx-auto text-center">
          <Headphones className="w-12 h-12 text-sky-400 mx-auto mb-6 animate-float" />
          <h2 className="text-4xl md:text-5xl font-bold tracking-tight mb-6">Ready to make music?</h2>
          <p className="text-muted-foreground text-lg mb-10">Open the studio and start producing right now — no download, no setup.</p>
          <Link href="/signup">
            <Button size="lg" className="glow-blue-strong text-base px-10 h-12">
              Open the Studio <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/40 py-10 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center">
              <Music className="w-3 h-3 text-white" />
            </div>
            <span>Karsaaz Studio</span>
          </div>
          <p>Browser-based music production. Built with Tone.js & Web Audio API.</p>
        </div>
      </footer>
    </div>
  );
}

function StudioPreview() {
  return (
    <div className="aspect-[16/9] flex flex-col">
      {/* top bar */}
      <div className="h-10 bg-[hsl(222,40%,8%)] border-b border-border/40 flex items-center px-4 gap-3">
        <div className="flex gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-red-500/70" />
          <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/70" />
          <div className="w-2.5 h-2.5 rounded-full bg-green-500/70" />
        </div>
        <div className="ml-4 text-xs text-muted-foreground">My Song — 120 BPM</div>
        <div className="ml-auto flex gap-2">
          <div className="px-2 py-0.5 rounded bg-sky-500/20 text-sky-400 text-xs">Play</div>
          <div className="px-2 py-0.5 rounded bg-red-500/20 text-red-400 text-xs">Rec</div>
        </div>
      </div>
      <div className="flex flex-1">
        {/* sidebar */}
        <div className="w-32 bg-[hsl(222,40%,7%)] border-r border-border/40 p-2 space-y-1">
          {['Files', 'Instruments', 'Effects', 'Samples'].map((t, i) => (
            <div key={t} className={`px-2 py-1.5 rounded text-xs ${i === 1 ? 'bg-sky-500/20 text-sky-400' : 'text-muted-foreground'}`}>{t}</div>
          ))}
        </div>
        {/* timeline */}
        <div className="flex-1 p-3 space-y-2">
          {['Drums', 'Synth', 'Vocal', 'Bass'].map((name, i) => (
            <div key={name} className="flex items-center gap-2">
              <div className="w-16 text-xs text-muted-foreground truncate">{name}</div>
              <div className="flex-1 h-10 rounded bg-[hsl(222,30%,10%)] border border-border/40 relative overflow-hidden">
                {i === 0 && <div className="absolute inset-y-1 left-2 right-1/2 bg-sky-500/30 rounded flex items-center px-2"><div className="flex gap-0.5 h-full items-center">{Array.from({length: 30}).map((_,j) => <div key={j} className="w-0.5 bg-sky-400/60" style={{height: `${20+Math.sin(j)*15}%`}} />)}</div></div>}
                {i === 1 && <div className="absolute inset-y-1 left-1/3 right-1/3 bg-emerald-500/30 rounded" />}
                {i === 2 && <div className="absolute inset-y-1 left-1/4 right-1/4 bg-amber-500/30 rounded flex items-center px-2"><div className="flex gap-0.5 h-full items-center">{Array.from({length: 40}).map((_,j) => <div key={j} className="w-0.5 bg-amber-400/60" style={{height: `${15+Math.sin(j*0.7)*25}%`}} />)}</div></div>}
                {i === 3 && <div className="absolute inset-y-1 left-1/2 right-1/4 bg-pink-500/30 rounded" />}
              </div>
            </div>
          ))}
        </div>
      </div>
      {/* bottom */}
      <div className="h-20 bg-[hsl(222,40%,8%)] border-t border-border/40 p-2 flex items-center gap-1">
        {Array.from({length: 16}).map((_, i) => (
          <div key={i} className={`flex-1 h-full rounded-sm ${[0, 4, 8, 12].includes(i) ? 'bg-sky-500/10' : 'bg-[hsl(222,30%,12%)]'} border border-border/30 flex flex-col justify-center gap-1 px-1`}>
            {[0, 1].map((r) => <div key={r} className={`h-2 rounded-sm ${Math.random() > 0.6 ? 'bg-sky-400' : 'bg-transparent'}`} />)}
          </div>
        ))}
      </div>
    </div>
  );
}
