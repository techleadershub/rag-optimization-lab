'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const labs = [
  { id: 1, path: '/lab1', label: 'Basic RAG & Why It Fails', color: 'text-red-400', icon: '⚠️' },
  { id: 2, path: '/lab2', label: 'Chunking Strategies', color: 'text-orange-400', icon: '✂️' },
  { id: 3, path: '/lab3', label: 'Embedding Model Impact', color: 'text-yellow-400', icon: '🧬' },
  { id: 4, path: '/lab4', label: 'Hybrid Search', color: 'text-blue-400', icon: '🔀' },
  { id: 5, path: '/lab5', label: 'Hybrid Ratio Tuning', color: 'text-cyan-400', icon: '🎚️' },
  { id: 6, path: '/lab6', label: 'Re-ranking', color: 'text-purple-400', icon: '🏆' },
];

export default function LabLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen" style={{ background: '#0a0a0f' }}>
      {/* Sidebar */}
      <aside className="w-64 flex-shrink-0 border-r border-white/10 flex flex-col">
        <div className="p-5 border-b border-white/10">
          <Link href="/">
            <div className="text-xs text-white/40 uppercase tracking-widest mb-1">RAG Optimization</div>
            <div className="text-white font-bold text-base leading-tight">Interactive Lab</div>
          </Link>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {labs.map((lab) => {
            const active = pathname === lab.path;
            return (
              <Link key={lab.id} href={lab.path}>
                <div
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all cursor-pointer ${
                    active
                      ? 'bg-white/10 border border-white/15'
                      : 'hover:bg-white/05 border border-transparent'
                  }`}
                >
                  <span className="text-sm">{lab.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className={`text-xs font-medium ${active ? lab.color : 'text-white/50'} truncate`}>
                      Lab {lab.id}
                    </div>
                    <div className={`text-xs truncate ${active ? 'text-white/80' : 'text-white/35'}`}>
                      {lab.label}
                    </div>
                  </div>
                  {active && (
                    <div className={`w-1.5 h-1.5 rounded-full ${lab.color.replace('text-', 'bg-')}`} />
                  )}
                </div>
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-white/10">
          <div className="text-xs text-white/25 text-center">NovaCorp HR Policy Demo</div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
}
