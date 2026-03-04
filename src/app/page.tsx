import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-8">
      {/* Title */}
      <div className="text-center mb-12">
        <h1 className="text-6xl md:text-8xl font-bold tracking-tighter text-glow-yellow text-sickly mb-4">
          DNDCEL
        </h1>
        <p className="text-xl md:text-2xl text-blood font-mono tracking-widest">
          MORK BORG AI TTRPG
        </p>
      </div>

      {/* Tagline */}
      <div className="max-w-lg text-center mb-16 space-y-4">
        <p className="text-bone/80 text-lg">
          The world is dying. SHE stirs. HE hungers.
        </p>
        <p className="text-muted-foreground text-sm">
          Play alongside AI companions with an AI Dungeon Master.
          <br />
          Upload your own characters. Write your own doom.
        </p>
      </div>

      {/* Start Button */}
      <Link
        href="/setup"
        className="group relative inline-flex items-center justify-center px-12 py-4 text-xl font-bold text-background bg-sickly hover:bg-sickly/90 transition-all duration-200 border-2 border-sickly/50 hover:border-sickly"
      >
        <span className="relative z-10">ENTER THE DYING WORLD</span>
      </Link>

      {/* Bottom flavor text */}
      <div className="mt-24 text-center text-muted-foreground/50 text-xs font-mono space-y-1">
        <p>SEVEN PSALMS. SEVEN MISERIES. ONE END.</p>
        <p>Powered by Claude &bull; Built on Mork Borg</p>
      </div>
    </div>
  );
}
