import { useState, useRef, useMemo } from 'react';

// --- 1. THE INTELLIGENCE ENGINE CONFIG ---
const TECH_STACK = {
  "React": ["react", "react.js", "frontend"],
  "JavaScript": ["javascript", "js", "es6"],
  "Python": ["python", "django", "flask"],
  "Node.js": ["node.js", "nodejs", "backend"],
  "Docker": ["docker", "container"],
  "AWS": ["aws", "amazon web services", "cloud", "ec2", "s3"],
  "Kubernetes": ["kubernetes", "k8s"],
  "SQL": ["sql", "mysql", "postgresql", "database"]
};

export default function App() {
  const [candidates, setCandidates] = useState([]);
  const [results, setResults] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'verified' | 'risk'
  const fileInput = useRef(null);

  const handleFiles = async (e) => {
    const files = Array.from(e.target.files);
    
    // Filter only text files
    const textFiles = files.filter(file => file.type === "text/plain" || file.name.endsWith('.txt'));

    if (textFiles.length !== files.length) {
      alert("Only .txt files are allowed. Non-text files have been ignored.");
    }

    const data = await Promise.all(textFiles.map(async (file) => {
      const text = await file.text();
      
      // Check if the file is too small or looks like garbage
      if (text.length < 50) {
        console.warn(`File ${file.name} is too short to be a resume.`);
        return null;
      }

      const sections = text.split(/experience|work history|professional history/i);
      return {
        id: crypto.randomUUID(),
        name: file.name.replace('.txt', '').replace(/_/g, ' '),
        skills: sections[0] || "",
        experience: sections[1] || text,
        rawLength: text.length
      };
    }));

    // Remove null entries from invalid files
    setCandidates(data.filter(c => c !== null));
    setResults(null);
  };

  const analyze = () => {
    setIsProcessing(true);
    setTimeout(() => {
      const processed = candidates.map(c => {
        const consistency = Object.entries(TECH_STACK).map(([skill, synonyms]) => {
          const isClaimed = synonyms.some(s => c.skills.toLowerCase().includes(s));
          const isVerified = synonyms.some(s => c.experience.toLowerCase().includes(s));
          return { skill, isClaimed, isVerified };
        }).filter(item => item.isClaimed);

        const verifiedCount = consistency.filter(v => v.isVerified).length;
        const totalClaims = consistency.length;
        
        const flags = [];
        if (totalClaims > 10) flags.push("Keyword Stuffing Detected");
        if (c.skills.length > c.experience.length * 0.7) flags.push("Suspicious Skill-to-Experience Ratio");
        if (totalClaims > 0 && (verifiedCount / totalClaims) < 0.4) flags.push("High Credibility Gap");

        const trustScore = totalClaims > 0 
          ? Math.max(0, (verifiedCount / totalClaims) * 100 - (flags.length * 15)) 
          : 0;
        const fitScore = Math.min(100, (verifiedCount * 15) + 30);

        let summary = "Candidate shows authentic alignment between claims and experience.";
        if (trustScore < 50) summary = "Adversarial risk high. Extensive claims found without contextual proof.";
        else if (trustScore < 80) summary = "Moderate alignment. Some technical claims lack supporting evidence.";

        return { 
          ...c, 
          consistency, 
          flags, 
          scores: { final: Math.round(fitScore), trust: Math.round(trustScore) },
          summary,
          isRisk: trustScore <= 70
        };
      }).sort((a, b) => b.scores.trust - a.scores.trust);

      setResults(processed);
      setIsProcessing(false);
    }, 1200);
  };

  // --- DYNAMIC FILTERING LOGIC ---
  const filteredResults = useMemo(() => {
    if (!results) return [];
    if (activeFilter === 'verified') return results.filter(r => !r.isRisk);
    if (activeFilter === 'risk') return results.filter(r => r.isRisk);
    return results;
  }, [results, activeFilter]);

  return (
    <div className="relative min-h-screen text-slate-200 p-6 lg:p-12 font-sans selection:bg-indigo-500/30">
      <div className="mesh-bg" />

      {/* Brand Header */}
      <header className="max-w-5xl mx-auto mb-16 flex justify-between items-end border-b border-slate-700/50 pb-6">
        <div>
          <h1 className="text-4xl font-black tracking-tighter text-white">
            CREDI<span className="text-indigo-500">HIRE</span>
          </h1>
          <p className="text-slate-500 text-[10px] font-black uppercase tracking-[0.3em] mt-1">
            Adversarial Integrity Engine v2.5
          </p>
        </div>
        <div className="text-right font-mono text-[9px] text-slate-500 space-y-1">
          <p>ENGINE_MODE: DETECTIVE</p>
          <p>SCAN_DEPTH: HEURISTIC_CONTEXT</p>
        </div>
      </header>

      <main className="max-w-5xl mx-auto space-y-10">
        {/* Upload Terminal */}
        <section className="glass-panel rounded-[2rem] p-10 lg:p-16 text-center shadow-2xl relative overflow-hidden">
          <div className="relative z-10 space-y-6">
            <h2 className="text-4xl lg:text-6xl font-black text-white tracking-tight leading-none">
              Verify Talent <span className="text-indigo-400 underline decoration-indigo-500/30">Instantly.</span>
            </h2>
            <p className="text-slate-400 max-w-2xl mx-auto leading-relaxed text-lg">
              Our engine identifies adversarial resume tactics. We cross-reference claims against professional context to expose skill inflation.
            </p>

            <div className="flex flex-col sm:flex-row justify-center gap-4 pt-6">
              <button 
                onClick={() => fileInput.current.click()}
                className="px-8 py-4 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-2xl font-bold transition-all flex items-center justify-center gap-3 active:scale-95"
              >
                <svg className="w-5 h-5 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                Ingest Resumes
              </button>
              <button 
                onClick={analyze}
                disabled={!candidates.length || isProcessing}
                className="px-12 py-4 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-600 rounded-2xl font-black shadow-xl shadow-indigo-500/20 transition-all text-white active:scale-95"
              >
                {isProcessing ? "Analyzing Context..." : "Execute Scan"}
              </button>
              <input type="file" multiple accept=".txt" ref={fileInput} onChange={handleFiles} className="hidden" />
            </div>

            {candidates.length > 0 && (
              <p className="text-indigo-400 font-mono text-[10px] tracking-widest pt-4">
                &gt;&gt; SYSTEM_STAGING: {candidates.length} CANDIDATES_LOADED
              </p>
            )}
          </div>
        </section>

        {/* Intelligence Output & Filter Controls */}
        {results && (
          <div className="space-y-8 animate-reveal">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4 px-2">
              <h2 className="text-xs font-black uppercase tracking-widest text-slate-500">
                Analysis Report <span className="ml-2 text-indigo-400">[{filteredResults.length} Units Found]</span>
              </h2>
              
              {/* THE FILTER UI PILL */}
              <div className="flex bg-slate-900/80 p-1 rounded-xl border border-slate-700 shadow-inner">
                {['all', 'verified', 'risk'].map((f) => (
                  <button
                    key={f}
                    onClick={() => setActiveFilter(f)}
                    className={`px-5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-tighter transition-all duration-300 ${
                      activeFilter === f 
                        ? 'bg-indigo-600 text-white shadow-lg' 
                        : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              {filteredResults.map((res, i) => (
                <div key={res.id} className="glass-panel rounded-[2rem] p-8 border-t border-slate-700 relative group overflow-hidden transition-all hover:border-indigo-500/50">
                  {/* Ranking Ribbon */}
                  <div className={`absolute top-0 right-0 px-6 py-2 rounded-bl-2xl text-[10px] font-black tracking-widest ${!res.isRisk ? 'bg-indigo-600 text-white' : 'bg-slate-700 text-slate-400'}`}>
                    RANK_0{i+1}
                  </div>

                  <div className="mb-8">
                    <h3 className="text-2xl font-black text-white uppercase tracking-tighter mb-1">{res.name}</h3>
                    <div className={`inline-flex items-center gap-2 px-2 py-0.5 rounded border text-[9px] font-bold uppercase ${!res.isRisk ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border-rose-500/20'}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${!res.isRisk ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
                      {!res.isRisk ? 'Integrity Verified' : 'Risk Detected'}
                    </div>
                  </div>

                  <div className="space-y-8">
                    <div className="grid grid-cols-2 gap-6">
                      <ScoreDisplay label="Industry Fit" value={res.scores.final} color="bg-indigo-500" />
                      <ScoreDisplay label="Trust Index" value={res.scores.trust} color={!res.isRisk ? "bg-emerald-500" : "bg-rose-500"} />
                    </div>

                    <div className="bg-slate-900/50 rounded-2xl p-5 border border-slate-700/50">
                      <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-2">Executive Verdict</p>
                      <p className="text-sm text-slate-300 leading-relaxed italic">"{res.summary}"</p>
                    </div>

                    {res.flags.length > 0 && (
                      <div className="space-y-3">
                        <p className="text-[10px] text-rose-500 font-black uppercase tracking-widest">Heuristic Warnings</p>
                        {res.flags.map((f, idx) => (
                          <div key={idx} className="bg-rose-500/5 text-rose-400 border border-rose-500/10 px-4 py-2 rounded-xl text-[10px] font-bold">
                            {f}
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="pt-6 border-t border-slate-700/50">
                      <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-4">Skill Evidence Map</p>
                      <div className="flex flex-wrap gap-2">
                        {res.consistency.map((s, idx) => (
                          <span key={idx} className={`px-3 py-1.5 rounded-lg text-[10px] font-black border tracking-tight ${s.isVerified ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' : 'bg-slate-800 text-slate-500 border-slate-700'}`}>
                            {s.skill.toUpperCase()}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            {/* Empty State when filtered */}
            {filteredResults.length === 0 && (
              <div className="text-center py-20 bg-slate-900/30 rounded-[2rem] border border-dashed border-slate-700">
                <p className="text-slate-500 font-mono text-xs uppercase tracking-widest">No candidates match the "{activeFilter}" filter criteria</p>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

function ScoreDisplay({ label, value, color }) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between items-end">
        <span className="text-[9px] font-black uppercase tracking-widest text-slate-500">{label}</span>
        <span className="text-xl font-mono font-black text-white">{value}%</span>
      </div>
      <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
        <div className={`h-full ${color} transition-all duration-1000 ease-out`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}