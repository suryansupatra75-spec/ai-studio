import { useState, useRef, useCallback } from "react";

// ─── TOOLS CONFIG ────────────────────────────────────────────────────────────
// Each tool uses Claude Vision to analyze the uploaded image and produce
// a detailed image-gen prompt, then Pollinations.ai renders the actual image.
const TOOLS = [
  {
    id: "room", icon: "🪞", title: "Room Makeover", subtitle: "Redesign any space",
    accent: "#FF6B6B", glow: "rgba(255,107,107,0.18)",
    tip: "Upload any room — bedroom, living room, kitchen, office",
    buildPrompt: () =>
      `Analyze this room photo. Return ONLY a short image generation prompt (max 80 words, no explanation, no quotes) describing this exact room completely redesigned in modern minimalist luxury style. Include: specific furniture, wall colors, flooring, lighting, decor. Start directly with descriptive words. Format: photorealistic interior design render, [room type], [style details], professional photography, 8k, ultra detailed`,
  },
  {
    id: "outfit", icon: "👗", title: "Outfit Swap", subtitle: "Try on any style",
    accent: "#A78BFA", glow: "rgba(167,139,250,0.18)",
    tip: "Upload a full-body or portrait photo",
    buildPrompt: () =>
      `Analyze this photo of a person. Return ONLY a short image generation prompt (max 80 words, no explanation, no quotes) showing this same person wearing a stunning, high-fashion runway outfit. Describe their appearance, the outfit details, colors, style. Format: fashion photography, [person description], wearing [outfit details], studio lighting, Vogue editorial style, photorealistic, 8k`,
  },
  {
    id: "character", icon: "🎭", title: "Face to Character", subtitle: "Anime or cartoon you",
    accent: "#34D399", glow: "rgba(52,211,153,0.18)",
    tip: "Works best with a clear front-facing portrait",
    buildPrompt: () =>
      `Analyze this face photo. Return ONLY a short image generation prompt (max 80 words, no explanation, no quotes) transforming this person into a stunning anime character. Describe their facial features adapted to anime style. Format: anime character portrait, [hair color and style], [eye color and design], [skin tone], [facial features], studio ghibli inspired art style, detailed illustration, vibrant colors, 8k`,
  },
  {
    id: "handwriting", icon: "✍️", title: "Handwriting to Calligraphy", subtitle: "Messy notes → elegant art",
    accent: "#FBBF24", glow: "rgba(251,191,36,0.18)",
    tip: "Snap a photo of any handwritten notes or letter",
    buildPrompt: () =>
      `Analyze this handwriting or notes image. Return ONLY a short image generation prompt (max 80 words, no explanation, no quotes) showing beautiful calligraphy art based on this content. Format: stunning calligraphy artwork, elegant flowing script, [ink color], [paper texture], professional calligraphy photography, gold ink details, luxury stationery, 8k, ultra detailed`,
  },
  {
    id: "timemachine", icon: "🌅", title: "Time Machine", subtitle: "Travel through time",
    accent: "#F97316", glow: "rgba(249,115,22,0.18)",
    tip: "Upload a city street, building, or landscape",
    hasTimeToggle: true,
    buildPrompt: (opts) =>
      opts.timePeriod === "past"
        ? `Analyze this location photo. Return ONLY a short image generation prompt (max 80 words, no explanation, no quotes) showing this exact same location as it looked in 1920s. Include period-accurate architecture, vintage vehicles, period clothing on people, sepia atmosphere. Format: photorealistic historical photograph 1925, [location description], vintage cars, period architecture, sepia tones, cinematic, ultra detailed`
        : `Analyze this location photo. Return ONLY a short image generation prompt (max 80 words, no explanation, no quotes) showing this exact same location in the year 2125. Include futuristic architecture, flying vehicles, holographic displays, advanced technology. Format: photorealistic futuristic cityscape 2125, [location description], flying vehicles, holographic signs, neon lights, sci-fi architecture, cinematic, ultra detailed, 8k`,
  },
  {
    id: "makeup", icon: "💄", title: "Makeup Try-On", subtitle: "Virtual beauty studio",
    accent: "#EC4899", glow: "rgba(236,72,153,0.18)",
    tip: "Best with a clear face photo in good lighting",
    buildPrompt: () =>
      `Analyze this face photo. Return ONLY a short image generation prompt (max 80 words, no explanation, no quotes) showing this same person with a stunning professional makeup look. Describe their face with full glam makeup. Format: beauty photography, [person description], glamorous makeup, smoky eyes, perfect skin, luxury cosmetics editorial, professional studio lighting, Vogue beauty shoot, photorealistic, 8k`,
  },
  {
    id: "renovation", icon: "🏠", title: "Renovation Visualizer", subtitle: "Before → dream home",
    accent: "#06B6D4", glow: "rgba(6,182,212,0.18)",
    tip: "Upload a kitchen, bathroom, or any room",
    buildPrompt: () =>
      `Analyze this room/space photo. Return ONLY a short image generation prompt (max 80 words, no explanation, no quotes) showing this same space after a luxury renovation. Include new materials, fixtures, design elements. Format: luxury interior design photography, renovated [room type], marble floors, designer fixtures, high-end finishes, professional architectural photography, 8k, ultra detailed`,
  },
  {
    id: "fitness", icon: "⚡", title: "Fitness Vision", subtitle: "See your best self",
    accent: "#10B981", glow: "rgba(16,185,129,0.18)",
    tip: "Upload a photo of yourself — any pose works",
    buildPrompt: () =>
      `Analyze this photo of a person. Return ONLY a short image generation prompt (max 80 words, no explanation, no quotes) showing this same person after an incredible fitness transformation — athletic, strong, confident, glowing. Format: fitness photography, [person description], athletic physique, confident posture, gym/outdoor setting, professional sports photography, dynamic lighting, photorealistic, 8k`,
  },
  {
    id: "age", icon: "🧬", title: "Age Progression", subtitle: "Travel your own timeline",
    accent: "#8B5CF6", glow: "rgba(139,92,246,0.18)",
    tip: "Use a clear portrait photo — any age works",
    hasAgeSlider: true,
    buildPrompt: (opts) => {
      const val = opts.ageShift || 0;
      const dir = val > 0 ? `${val} years older` : val < 0 ? `${Math.abs(val)} years younger` : "same age";
      const desc = val > 80 ? "elderly, deeply wrinkled, silver hair, wise elder face" :
                   val > 50 ? "much older, grey hair, wrinkles, aged gracefully" :
                   val > 20 ? "noticeably older, some wrinkles, maturing features" :
                   val > 0  ? "slightly older, subtle aging, more mature look" :
                   val === 0 ? "same age, unchanged" :
                   val > -20 ? "slightly younger, smoother skin" :
                   val > -50 ? "noticeably younger, youthful features, smooth skin" :
                               "much younger, very youthful, baby face, smooth skin";
      return `Analyze this portrait photo. Return ONLY a short image generation prompt (max 80 words, no explanation) showing this exact same person ${dir}. Describe their aged/younger appearance accurately. Format: realistic portrait photography, same person ${dir}, ${desc}, same facial structure and features, photorealistic, studio lighting, 8k`;
    },
  },
  {
    id: "climate", icon: "🌍", title: "Climate Impact Viewer", subtitle: "See your city's future",
    accent: "#EF4444", glow: "rgba(239,68,68,0.18)",
    tip: "Upload a street, coastline, city, or nature photo",
    buildPrompt: () =>
      `Analyze this location photo. Return ONLY a short image generation prompt (max 80 words, no explanation, no quotes) showing this same location severely affected by climate change in year 2100 — flooding, extreme heat, changed landscape. Format: photorealistic climate change impact 2100, [location description], flooded streets, dead vegetation, extreme heat haze, dystopian atmosphere, cinematic, ultra detailed, 8k`,
  },
  {
    id: "sketch", icon: "🎨", title: "Sketch to Reality", subtitle: "Drawings come alive",
    accent: "#F59E0B", glow: "rgba(245,158,11,0.18)",
    tip: "Upload any hand-drawn sketch or doodle",
    buildPrompt: () =>
      `Analyze this sketch or drawing. Return ONLY a short image generation prompt (max 80 words, no explanation, no quotes) turning this sketch into a photorealistic or highly rendered image. Describe what the sketch shows in realistic form. Format: photorealistic render of [what the sketch depicts], cinematic lighting, ultra detailed textures, professional photography or CGI, 8k, high quality`,
  },
  {
    id: "car", icon: "🚗", title: "Car Wrap Designer", subtitle: "Custom vehicle art",
    accent: "#3B82F6", glow: "rgba(59,130,246,0.18)",
    tip: "Upload any car photo — side view works best",
    buildPrompt: () =>
      `Analyze this car photo. Return ONLY a short image generation prompt (max 80 words, no explanation, no quotes) showing this same car with an incredible custom wrap design. Describe the car with its new custom paint/wrap. Format: automotive photography, custom wrapped [car description], [wrap design: flames/geometric/chrome/holographic], dramatic studio lighting, car show presentation, photorealistic, 8k`,
  },
];

// ─── STYLES ──────────────────────────────────────────────────────────────────
const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;700;800&family=DM+Sans:wght@300;400;500&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #08080f; }
  ::-webkit-scrollbar { width: 5px; height: 5px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.12); border-radius: 10px; }
  @keyframes float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes fadeInUp { from{opacity:0;transform:translateY(18px)} to{opacity:1;transform:translateY(0)} }
  @keyframes fadeIn { from{opacity:0} to{opacity:1} }
  @keyframes orbMove { 0%{transform:translate(0,0)} 33%{transform:translate(30px,-20px)} 66%{transform:translate(-20px,30px)} 100%{transform:translate(0,0)} }
  @keyframes pulse-ring { 0%{opacity:0.5;transform:scale(1)} 100%{opacity:0;transform:scale(1.7)} }
  @keyframes toastIn { from{opacity:0;transform:translateX(-50%) translateY(10px)} to{opacity:1;transform:translateX(-50%) translateY(0)} }
  @keyframes imgLoad { from{opacity:0;transform:scale(0.97)} to{opacity:1;transform:scale(1)} }
  button { font-family: inherit; }
  input[type=range] {
    -webkit-appearance: none; appearance: none;
    height: 4px; border-radius: 4px; outline: none; cursor: pointer;
    background: rgba(255,255,255,0.12);
  }
  input[type=range]::-webkit-slider-thumb {
    -webkit-appearance: none; appearance: none;
    width: 18px; height: 18px; border-radius: 50%;
    background: #fff; cursor: pointer;
    box-shadow: 0 0 0 3px rgba(255,255,255,0.15);
    transition: box-shadow 0.2s;
  }
  input[type=range]::-webkit-slider-thumb:hover {
    box-shadow: 0 0 0 5px rgba(255,255,255,0.25);
  }
`;

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [activeTool, setActiveTool]   = useState(null);
  const [imgSrc, setImgSrc]           = useState(null);
  const [imgB64, setImgB64]           = useState(null);
  const [imgType, setImgType]         = useState("image/jpeg");
  const [genImgUrl, setGenImgUrl]     = useState(null);  // Generated image URL
  const [genPrompt, setGenPrompt]     = useState(null);  // Prompt used for generation
  const [loading, setLoading]         = useState(false);
  const [loadingStep, setLoadingStep] = useState("");    // "analyzing" | "generating"
  const [dragOver, setDragOver]       = useState(false);
  const [errorMsg, setErrorMsg]       = useState(null);
  const [phase, setPhase]             = useState("idle");// idle|uploaded|generating|done
  const [timePeriod, setTimePeriod]   = useState("past");
  const [ageShift, setAgeShift]       = useState(0);
  const [toast, setToast]             = useState(null);
  const [showPrompt, setShowPrompt]   = useState(false);
  const fileRef  = useRef(null);
  const toastRef = useRef(null);

  const showToast = (msg) => {
    setToast(msg);
    if (toastRef.current) clearTimeout(toastRef.current);
    toastRef.current = setTimeout(() => setToast(null), 2500);
  };

  const handleFile = useCallback((file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) { setErrorMsg("Please upload an image file."); return; }
    const reader = new FileReader();
    reader.onload = (e) => {
      const url = e.target.result;
      setImgSrc(url);
      setImgB64(url.split(",")[1]);
      setImgType(file.type || "image/jpeg");
      setGenImgUrl(null); setGenPrompt(null);
      setErrorMsg(null); setPhase("uploaded");
      setShowPrompt(false);
    };
    reader.onerror = () => setErrorMsg("Could not read this image.");
    reader.readAsDataURL(file);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault(); setDragOver(false);
    handleFile(e.dataTransfer.files[0]);
  }, [handleFile]);

  // ── MAIN TRANSFORM: 2-step pipeline ──────────────────────────────────────
  const handleTransform = async () => {
    if (!imgB64 || !activeTool || loading) return;
    setLoading(true);
    setPhase("generating");
    setErrorMsg(null);
    setGenImgUrl(null);
    setGenPrompt(null);
    setShowPrompt(false);

    try {
      // ── STEP 1: Claude Vision → Image Generation Prompt ──────────────────
      setLoadingStep("analyzing");
      const opts = { timePeriod, ageShift };
      const claudePrompt = activeTool.buildPrompt(opts);

      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 300,
          messages: [{
            role: "user",
            content: [
              { type: "image", source: { type: "base64", media_type: imgType, data: imgB64 } },
              { type: "text", text: claudePrompt }
            ]
          }]
        })
      });

      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error?.message || `API error ${res.status}`);

      const rawPrompt = (data.content || []).map(b => b.text || "").join("").trim();
      if (!rawPrompt) throw new Error("Claude returned an empty prompt. Please try again.");

      // Clean up — remove any markdown, quotes, or preamble Claude might add
      const cleanPrompt = rawPrompt
        .replace(/^(here is|here's|prompt:|image prompt:|output:|result:)/i, "")
        .replace(/```[\s\S]*?```/g, "")
        .replace(/^["']|["']$/g, "")
        .trim();

      setGenPrompt(cleanPrompt);

      // ── STEP 2: Pollinations.ai → Actual Image ────────────────────────────
      setLoadingStep("generating");
      const encoded = encodeURIComponent(cleanPrompt);
      // Pollinations.ai free image generation — no API key needed
      const seed = Math.floor(Math.random() * 999999);
      const imageUrl = `https://image.pollinations.ai/prompt/${encoded}?width=768&height=768&seed=${seed}&nologo=true&model=flux`;

      // Pre-load the image to know when it's ready
      await new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = resolve;
        img.onerror = () => reject(new Error("Image generation failed. Please try again."));
        img.src = imageUrl;
        // Timeout after 60s
        setTimeout(() => reject(new Error("Image generation timed out. Please try again.")), 60000);
      });

      setGenImgUrl(imageUrl);
      setPhase("done");

    } catch (err) {
      setErrorMsg(err.message || "Something went wrong. Please try again.");
      setPhase(imgB64 ? "uploaded" : "idle");
    } finally {
      setLoading(false);
      setLoadingStep("");
    }
  };

  const openTool = (tool) => {
    setActiveTool(tool);
    setImgSrc(null); setImgB64(null);
    setGenImgUrl(null); setGenPrompt(null);
    setErrorMsg(null); setPhase("idle");
    setTimePeriod("past"); setAgeShift(0);
    setShowPrompt(false);
    if (fileRef.current) fileRef.current.value = "";
  };

  const closeTool = () => {
    if (loading) return;
    setActiveTool(null);
    setImgSrc(null); setImgB64(null);
    setGenImgUrl(null); setGenPrompt(null);
    setErrorMsg(null); setPhase("idle");
    if (fileRef.current) fileRef.current.value = "";
  };

  const resetImg = () => {
    if (loading) return;
    setImgSrc(null); setImgB64(null);
    setGenImgUrl(null); setGenPrompt(null);
    setErrorMsg(null); setPhase("idle");
    setShowPrompt(false);
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleDownloadImg = async () => {
    if (!genImgUrl) return;
    try {
      const res = await fetch(genImgUrl);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `${activeTool.id}-transform.jpg`;
      document.body.appendChild(a); a.click();
      document.body.removeChild(a); URL.revokeObjectURL(url);
      showToast("⬇️ Image downloaded!");
    } catch {
      // Fallback: open in new tab
      window.open(genImgUrl, "_blank");
    }
  };

  const isDone = phase === "done" && !!genImgUrl;
  const isGenerating = phase === "generating";

  // Age label helper
  const ageLabel = (v) => {
    if (v === 0) return "Current age";
    return v > 0 ? `+${v} years older` : `${v} years younger`;
  };

  return (
    <div style={{ minHeight: "100vh", background: "#08080f", fontFamily: "'DM Sans', sans-serif", color: "#fff" }}>
      <style>{CSS}</style>

      {/* Toast */}
      {toast && (
        <div style={{ position: "fixed", bottom: 28, left: "50%", zIndex: 9999, background: "rgba(15,15,22,0.97)", backdropFilter: "blur(12px)", color: "#fff", fontSize: 13, fontWeight: 500, padding: "11px 24px", borderRadius: 99, border: "1px solid rgba(255,255,255,0.15)", boxShadow: "0 4px 24px rgba(0,0,0,0.6)", pointerEvents: "none", whiteSpace: "nowrap", animation: "toastIn 0.22s ease-out forwards" }}>
          {toast}
        </div>
      )}

      {/* BG orbs */}
      <div style={{ position: "fixed", inset: 0, pointerEvents: "none", overflow: "hidden", zIndex: 0 }}>
        {[["rgba(124,58,237,0.12)","-10%","20%",600,600,"orbMove 20s ease-in-out infinite"],["rgba(236,72,153,0.1)","auto","10%",500,500,"orbMove 25s ease-in-out infinite reverse"],["rgba(6,182,212,0.08)","50%","-5%",400,400,"orbMove 18s ease-in-out infinite 5s"]].map(([bg,top,left,w,h,anim],i) => (
          <div key={i} style={{ position:"absolute", top, left, width:w, height:h, borderRadius:"50%", background:`radial-gradient(circle, ${bg} 0%, transparent 70%)`, animation:anim }} />
        ))}
      </div>

      {/* HERO */}
      <div style={{ position: "relative", zIndex: 1, textAlign: "center", padding: "70px 24px 50px" }}>
        <div style={{ display: "inline-block", background: "rgba(124,58,237,0.15)", border: "1px solid rgba(124,58,237,0.3)", borderRadius: 99, padding: "6px 20px", fontSize: 12, letterSpacing: 3, color: "#A78BFA", fontWeight: 500, marginBottom: 28, textTransform: "uppercase" }}>
          ✦ AI Transformation Studio
        </div>
        <h1 style={{ fontFamily: "'Syne', sans-serif", fontSize: "clamp(36px,7vw,78px)", fontWeight: 800, lineHeight: 1.05, marginBottom: 20, letterSpacing: -2 }}>
          Transform Anything<br />
          <span style={{ background: "linear-gradient(120deg, #7C3AED 0%, #EC4899 50%, #F97316 100%)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
            Into Real AI Images
          </span>
        </h1>
        <p style={{ fontSize: 17, color: "rgba(255,255,255,0.42)", maxWidth: 540, margin: "0 auto", lineHeight: 1.7, fontWeight: 300 }}>
          Upload any photo → Claude analyzes it → AI generates your transformation. 12 tools, real images, zero cost.
        </p>
        <div style={{ display: "flex", justifyContent: "center", gap: 24, marginTop: 24, fontSize: 13, color: "rgba(255,255,255,0.28)" }}>
          <span>🔮 Claude Vision</span><span>🖼️ Real Image Gen</span><span>⚡ 12 Tools</span>
        </div>
      </div>

      {/* GRID */}
      <div style={{ position: "relative", zIndex: 1, maxWidth: 1140, margin: "0 auto", padding: "0 24px 100px", display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 14 }}>
        {TOOLS.map((t, i) => <ToolCard key={t.id} tool={t} index={i} onClick={() => openTool(t)} />)}
      </div>

      {/* MODAL */}
      {activeTool && (
        <div
          onClick={(e) => e.target === e.currentTarget && !loading && closeTool()}
          style={{ position: "fixed", inset: 0, zIndex: 200, background: "rgba(0,0,0,0.9)", backdropFilter: "blur(18px)", display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "20px 16px", overflowY: "auto" }}
        >
          <div style={{ background: "#0e0e18", border: "1px solid rgba(255,255,255,0.09)", borderRadius: 28, width: "100%", maxWidth: 1020, animation: "fadeInUp 0.25s ease-out", margin: "auto" }}>

            {/* Header */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "26px 30px 0", flexWrap: "wrap", gap: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <div style={{ width: 50, height: 50, borderRadius: 15, background: activeTool.glow, border: `1px solid ${activeTool.accent}45`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, flexShrink: 0 }}>
                  {activeTool.icon}
                </div>
                <div>
                  <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 19, fontWeight: 700 }}>{activeTool.title}</div>
                  <div style={{ fontSize: 12.5, color: "rgba(255,255,255,0.38)", marginTop: 2 }}>{activeTool.subtitle}</div>
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {/* How it works badge */}
                <div style={{ fontSize: 11, padding: "5px 12px", borderRadius: 99, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.35)" }}>
                  📷 → 🤖 Claude → 🖼️ AI Image
                </div>
                <button onClick={() => !loading && closeTool()} style={{ width: 36, height: 36, borderRadius: 11, background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.55)", fontSize: 19, cursor: loading ? "default" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", opacity: loading ? 0.4 : 1 }}
                  onMouseEnter={e => !loading && (e.currentTarget.style.background = "rgba(255,255,255,0.13)")}
                  onMouseLeave={e => (e.currentTarget.style.background = "rgba(255,255,255,0.07)")}
                >×</button>
              </div>
            </div>

            {/* Tip */}
            <div style={{ margin: "14px 30px 0", padding: "9px 15px", background: `${activeTool.accent}10`, border: `1px solid ${activeTool.accent}22`, borderRadius: 11, fontSize: 12.5, color: activeTool.accent, display: "flex", gap: 8 }}>
              <span>💡</span><span>{activeTool.tip}</span>
            </div>

            {/* Time Machine toggle */}
            {activeTool.hasTimeToggle && (
              <div style={{ margin: "12px 30px 0", display: "flex", gap: 0, background: "rgba(255,255,255,0.05)", borderRadius: 13, padding: 4, width: "fit-content" }}>
                {[["past","⏮  100 Years Ago"],["future","⏭  100 Years Future"]].map(([v,l]) => (
                  <button key={v} onClick={() => setTimePeriod(v)} style={{ padding: "8px 20px", borderRadius: 10, fontSize: 13, cursor: "pointer", fontWeight: 500, border: "none", background: timePeriod === v ? activeTool.accent : "transparent", color: timePeriod === v ? "#fff" : "rgba(255,255,255,0.42)", transition: "all 0.2s", boxShadow: timePeriod === v ? `0 0 18px ${activeTool.accent}40` : "none" }}>
                    {l}
                  </button>
                ))}
              </div>
            )}

            {/* ── AGE SLIDER ─────────────────────────────────────────────────── */}
            {activeTool.hasAgeSlider && (
              <div style={{ margin: "14px 30px 0", padding: "18px 20px", background: "rgba(139,92,246,0.08)", border: "1px solid rgba(139,92,246,0.22)", borderRadius: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                  <span style={{ fontSize: 13, fontWeight: 500, color: "rgba(255,255,255,0.7)" }}>Age Shift</span>
                  <span style={{ fontSize: 14, fontWeight: 700, color: activeTool.accent, minWidth: 160, textAlign: "right" }}>
                    {ageShift > 0 ? "⬆️" : ageShift < 0 ? "⬇️" : "📍"} {ageLabel(ageShift)}
                  </span>
                </div>
                {/* Slider */}
                <div style={{ position: "relative" }}>
                  <input
                    type="range" min={-100} max={100} step={5} value={ageShift}
                    onChange={e => setAgeShift(Number(e.target.value))}
                    style={{ width: "100%", accentColor: activeTool.accent }}
                  />
                  {/* Track labels */}
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "rgba(255,255,255,0.28)", marginTop: 6 }}>
                    <span>−100 (much younger)</span>
                    <span style={{ color: ageShift === 0 ? activeTool.accent : "rgba(255,255,255,0.28)" }}>Current</span>
                    <span>+100 (much older)</span>
                  </div>
                </div>
                {/* Age presets */}
                <div style={{ display: "flex", gap: 6, marginTop: 12, flexWrap: "wrap" }}>
                  {[[-80,"👶 Child"],[-50,"🧑 Teen"],[-20,"🙂 Younger"],[ 0,"📍 Now"],[ 20,"🙂 +20"],[ 50,"👴 Senior"],[ 80,"🧓 Elder"]].map(([v,l]) => (
                    <button key={v} onClick={() => setAgeShift(v)} style={{ padding: "5px 11px", borderRadius: 99, fontSize: 11, cursor: "pointer", fontWeight: 500, border: `1px solid ${ageShift === v ? activeTool.accent + "88" : "rgba(255,255,255,0.1)"}`, background: ageShift === v ? `${activeTool.accent}22` : "rgba(255,255,255,0.04)", color: ageShift === v ? activeTool.accent : "rgba(255,255,255,0.45)", transition: "all 0.15s" }}>
                      {l}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Body */}
            <div style={{ padding: "20px 30px 26px", display: "grid", gridTemplateColumns: isDone ? "minmax(0,1fr) minmax(0,1fr)" : "minmax(0,1fr)", gap: 18 }}>

              {/* LEFT: Upload */}
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {/* Dropzone */}
                <div
                  onDrop={handleDrop}
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onClick={() => !imgSrc && !loading && fileRef.current?.click()}
                  style={{ border: `2px dashed ${dragOver ? activeTool.accent : imgSrc ? activeTool.accent + "44" : "rgba(255,255,255,0.11)"}`, borderRadius: 18, overflow: "hidden", background: dragOver ? activeTool.glow : "transparent", cursor: imgSrc || loading ? "default" : "pointer", transition: "all 0.2s", minHeight: imgSrc ? "auto" : 220, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", position: "relative" }}
                >
                  {imgSrc ? (
                    <>
                      <img src={imgSrc} alt="your photo" style={{ width: "100%", maxHeight: 300, objectFit: "cover", display: "block" }} />
                      {isGenerating && (
                        <div style={{ position: "absolute", inset: 0, background: "rgba(8,8,15,0.82)", backdropFilter: "blur(6px)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16 }}>
                          <div style={{ width: 50, height: 50, border: `3px solid ${activeTool.accent}35`, borderTopColor: activeTool.accent, borderRadius: "50%", animation: "spin 0.85s linear infinite" }} />
                          <div style={{ textAlign: "center" }}>
                            <div style={{ fontSize: 13, color: activeTool.accent, fontWeight: 600, letterSpacing: 0.5 }}>
                              {loadingStep === "analyzing" ? "🔍 Claude is analyzing your photo…" : "🎨 Generating your AI image…"}
                            </div>
                            <div style={{ fontSize: 12, color: "rgba(255,255,255,0.35)", marginTop: 5 }}>
                              {loadingStep === "analyzing" ? "Step 1 of 2 — Understanding your image" : "Step 2 of 2 — Creating the transformation"}
                            </div>
                          </div>
                          {/* Progress steps */}
                          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                            {["Analyzing","Generating"].map((s, i) => {
                              const done = (i === 0 && loadingStep === "generating") || false;
                              const active = (i === 0 && loadingStep === "analyzing") || (i === 1 && loadingStep === "generating");
                              return (
                                <div key={s} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                  <div style={{ width: 22, height: 22, borderRadius: "50%", background: done ? "#10B981" : active ? activeTool.accent : "rgba(255,255,255,0.12)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700, color: done || active ? "#fff" : "rgba(255,255,255,0.3)", transition: "all 0.3s" }}>
                                    {done ? "✓" : i + 1}
                                  </div>
                                  <span style={{ fontSize: 11, color: active ? activeTool.accent : done ? "#10B981" : "rgba(255,255,255,0.3)" }}>{s}</span>
                                  {i < 1 && <span style={{ color: "rgba(255,255,255,0.2)", fontSize: 11 }}>→</span>}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div style={{ textAlign: "center", padding: "32px 20px" }}>
                      <div style={{ fontSize: 40, marginBottom: 12, animation: "float 3s ease-in-out infinite" }}>📸</div>
                      <div style={{ fontSize: 15, fontWeight: 500, marginBottom: 5 }}>Drop your photo here</div>
                      <div style={{ fontSize: 13, color: "rgba(255,255,255,0.32)", marginBottom: 16 }}>or click to browse</div>
                      <div style={{ display: "flex", justifyContent: "center", gap: 6, flexWrap: "wrap" }}>
                        {["JPG","PNG","WEBP","HEIC"].map(f => (
                          <span key={f} style={{ fontSize: 11, padding: "3px 9px", borderRadius: 99, background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.28)" }}>{f}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={(e) => { handleFile(e.target.files[0]); e.target.value = ""; }} />

                {/* Buttons */}
                {imgSrc && (
                  <div style={{ display: "flex", gap: 9 }}>
                    <button onClick={resetImg} disabled={loading} style={{ flex: "0 0 auto", padding: "11px 16px", borderRadius: 13, background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: loading ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.6)", fontSize: 13, cursor: loading ? "default" : "pointer", opacity: loading ? 0.5 : 1 }}>
                      🔁 New photo
                    </button>
                    <button onClick={handleTransform} disabled={loading} style={{ flex: 1, padding: "11px 18px", borderRadius: 13, background: loading ? "rgba(255,255,255,0.05)" : `linear-gradient(135deg, ${activeTool.accent}ee, ${activeTool.accent}99)`, border: `1px solid ${loading ? "rgba(255,255,255,0.08)" : activeTool.accent + "55"}`, color: loading ? "rgba(255,255,255,0.3)" : "#fff", fontSize: 14, fontWeight: 600, cursor: loading ? "default" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, boxShadow: loading ? "none" : `0 0 28px ${activeTool.accent}28`, transition: "all 0.2s" }}>
                      {loading ? (
                        <><span style={{ display: "inline-block", width: 13, height: 13, border: "2px solid rgba(255,255,255,0.22)", borderTopColor: "#fff", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />{loadingStep === "analyzing" ? "Analyzing…" : "Generating…"}</>
                      ) : isDone ? (
                        <>{activeTool.icon} Regenerate</>
                      ) : (
                        <>{activeTool.icon} Generate AI Image</>
                      )}
                    </button>
                  </div>
                )}

                {/* Error */}
                {errorMsg && (
                  <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.28)", borderRadius: 11, padding: "12px 15px", fontSize: 13, color: "#FCA5A5", lineHeight: 1.5 }}>
                    <strong style={{ fontWeight: 500 }}>⚠️ </strong>{errorMsg}
                  </div>
                )}

                {/* Prompt reveal (after done) */}
                {isDone && genPrompt && (
                  <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 12, overflow: "hidden" }}>
                    <button onClick={() => setShowPrompt(!showPrompt)} style={{ width: "100%", padding: "10px 14px", background: "none", border: "none", color: "rgba(255,255,255,0.4)", fontSize: 12, cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span>🔍 View AI prompt used</span>
                      <span style={{ transition: "transform 0.2s", transform: showPrompt ? "rotate(180deg)" : "none" }}>▼</span>
                    </button>
                    {showPrompt && (
                      <div style={{ padding: "0 14px 12px", fontSize: 11.5, color: "rgba(255,255,255,0.35)", lineHeight: 1.6, borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: 10 }}>
                        {genPrompt}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* RIGHT: Generated Image */}
              {isDone && (
                <div style={{ display: "flex", flexDirection: "column", gap: 12, animation: "fadeIn 0.4s ease-out" }}>
                  {/* Header */}
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div style={{ width: 8, height: 8, borderRadius: "50%", background: activeTool.accent, position: "relative" }}>
                        <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: activeTool.accent, animation: "pulse-ring 2s ease-out infinite" }} />
                      </div>
                      <span style={{ fontSize: 11, letterSpacing: 2.5, color: activeTool.accent, fontWeight: 600, textTransform: "uppercase" }}>AI Generated</span>
                    </div>
                    <span style={{ fontSize: 11, color: "rgba(255,255,255,0.22)" }}>Powered by Flux</span>
                  </div>

                  {/* Generated image */}
                  <div style={{ borderRadius: 16, overflow: "hidden", border: `1px solid ${activeTool.accent}22`, position: "relative" }}>
                    <img
                      src={genImgUrl}
                      alt="AI transformation"
                      style={{ width: "100%", display: "block", animation: "imgLoad 0.5s ease-out" }}
                    />
                    {/* Watermark strip */}
                    <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, padding: "20px 14px 10px", background: "linear-gradient(transparent, rgba(0,0,0,0.7))", fontSize: 11, color: "rgba(255,255,255,0.4)", display: "flex", justifyContent: "space-between" }}>
                      <span>{activeTool.icon} {activeTool.title}</span>
                      <span>AI Generated</span>
                    </div>
                  </div>

                  {/* Action buttons */}
                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      onClick={handleDownloadImg}
                      style={{ flex: 2, padding: "11px", borderRadius: 13, background: `${activeTool.accent}18`, border: `1px solid ${activeTool.accent}44`, color: activeTool.accent, fontSize: 13, cursor: "pointer", fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
                      onMouseEnter={e => (e.currentTarget.style.background = `${activeTool.accent}28`)}
                      onMouseLeave={e => (e.currentTarget.style.background = `${activeTool.accent}18`)}
                    >
                      ⬇️ Download Image
                    </button>
                    <button
                      onClick={handleTransform}
                      disabled={loading}
                      style={{ flex: 1, padding: "11px", borderRadius: 13, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.5)", fontSize: 13, cursor: loading ? "default" : "pointer", fontWeight: 500 }}
                      onMouseEnter={e => !loading && (e.currentTarget.style.background = "rgba(255,255,255,0.09)")}
                      onMouseLeave={e => (e.currentTarget.style.background = "rgba(255,255,255,0.05)")}
                    >
                      {loading ? "⏳" : "🔄 Retry"}
                    </button>
                  </div>

                  {/* Before/After label */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    {[["Before (your photo)", "rgba(255,255,255,0.1)"], ["After (AI generated)", activeTool.accent + "22"]].map(([l, bg]) => (
                      <div key={l} style={{ padding: "8px 12px", background: bg, border: `1px solid rgba(255,255,255,0.08)`, borderRadius: 10, fontSize: 11.5, color: "rgba(255,255,255,0.45)", textAlign: "center" }}>{l}</div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Tool switcher */}
            <div style={{ padding: "0 30px 26px" }}>
              <div style={{ fontSize: 11, color: "rgba(255,255,255,0.2)", marginBottom: 9, textTransform: "uppercase", letterSpacing: 2 }}>Switch tool</div>
              <div style={{ display: "flex", gap: 7, overflowX: "auto", paddingBottom: 5 }}>
                {TOOLS.map(t => (
                  <button key={t.id} onClick={() => !loading && openTool(t)} style={{ flex: "0 0 auto", padding: "6px 13px", borderRadius: 99, fontSize: 12, cursor: loading ? "default" : "pointer", background: t.id === activeTool.id ? t.glow : "rgba(255,255,255,0.04)", border: `1px solid ${t.id === activeTool.id ? t.accent + "55" : "rgba(255,255,255,0.07)"}`, color: t.id === activeTool.id ? t.accent : "rgba(255,255,255,0.36)", whiteSpace: "nowrap", fontWeight: t.id === activeTool.id ? 500 : 400, opacity: loading && t.id !== activeTool.id ? 0.4 : 1 }}>
                    {t.icon} {t.title}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── TOOL CARD ────────────────────────────────────────────────────────────────
function ToolCard({ tool, index, onClick }) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{ background: hovered ? tool.glow : "rgba(255,255,255,0.03)", border: `1px solid ${hovered ? tool.accent + "55" : "rgba(255,255,255,0.07)"}`, borderRadius: 22, padding: "26px 22px", cursor: "pointer", transition: "all 0.22s ease", transform: hovered ? "translateY(-5px) scale(1.02)" : "none", position: "relative", overflow: "hidden", animation: `fadeInUp 0.4s ease-out ${index * 0.04}s both`, boxShadow: hovered ? `0 12px 36px ${tool.accent}18` : "none" }}
    >
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, background: hovered ? `linear-gradient(90deg, transparent, ${tool.accent}, transparent)` : "transparent", transition: "all 0.3s" }} />
      <div style={{ fontSize: 30, marginBottom: 12 }}>{tool.icon}</div>
      <div style={{ fontFamily: "'Syne', sans-serif", fontSize: 14, fontWeight: 700, marginBottom: 5 }}>{tool.title}</div>
      <div style={{ fontSize: 12, color: "rgba(255,255,255,0.38)", lineHeight: 1.5 }}>{tool.subtitle}</div>
      {/* "Real images" badge */}
      <div style={{ marginTop: 10, display: "inline-flex", alignItems: "center", gap: 4, fontSize: 10, padding: "3px 8px", borderRadius: 99, background: hovered ? `${tool.accent}22` : "rgba(255,255,255,0.05)", border: `1px solid ${hovered ? tool.accent + "44" : "rgba(255,255,255,0.08)"}`, color: hovered ? tool.accent : "rgba(255,255,255,0.28)", transition: "all 0.2s" }}>
        🖼️ Generates image
      </div>
      <div style={{ position: "absolute", bottom: 14, right: 14, width: 28, height: 28, borderRadius: "50%", background: hovered ? tool.accent : "rgba(255,255,255,0.06)", border: `1px solid ${hovered ? tool.accent : "rgba(255,255,255,0.1)"}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, color: hovered ? "#fff" : "rgba(255,255,255,0.3)", transition: "all 0.2s", fontWeight: 600 }}>→</div>
    </div>
  );
}
