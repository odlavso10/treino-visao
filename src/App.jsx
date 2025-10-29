import React, { useEffect, useMemo, useRef, useState } from "react";

// ⚡ Versão completa com 4 níveis de dificuldade (fácil, médio, difícil, insano)
// Cada modo reage de forma diferente conforme a dificuldade escolhida

export default function EyeOnlyTrainer() {
  const [phase, setPhase] = useState("menu");
  const [mode, setMode] = useState(null);
  const [difficulty, setDifficulty] = useState("medio");
  const [duration, setDuration] = useState(60);
  const [sessionKey, setSessionKey] = useState(0);

  const start = (m) => {
    setMode(m);
    setSessionKey((k) => k + 1);
    setPhase("run");
    document.documentElement.requestFullscreen?.();
  };

  useEffect(() => {
    document.body.style.backgroundColor = "black";
    return () => (document.body.style.backgroundColor = "");
  }, []);

  return (
    <div className="fixed inset-0 w-screen h-screen bg-black text-white flex flex-col items-center justify-center">
      {phase === "menu" && (
        <div className="w-full h-full flex flex-col items-center justify-center text-center">
          <h1 className="text-3xl font-bold mb-4">Treino de Velocidade Visual</h1>
          <p className="mb-6 opacity-80">
            Escolha o tempo, dificuldade e modo de treino. Siga apenas com os olhos.
          </p>

          {/* Escolha de tempo */}
          <div className="mb-6">
            <div className="font-semibold mb-2">Tempo do exercício</div>
            <div className="flex gap-3 justify-center">
              {[30, 60, 90].map((t) => (
                <button
                  key={t}
                  onClick={() => setDuration(t)}
                  className={`px-4 py-2 rounded-xl border ${
                    duration === t ? "bg-white text-black" : "bg-zinc-800"
                  }`}
                >
                  {t}s
                </button>
              ))}
            </div>
          </div>

          {/* Escolha de dificuldade */}
          <div className="mb-6">
            <div className="font-semibold mb-2">Dificuldade</div>
            <div className="flex gap-3 justify-center">
              {["facil", "medio", "dificil", "insano"].map((d) => (
                <button
                  key={d}
                  onClick={() => setDifficulty(d)}
                  className={`px-4 py-2 rounded-xl border ${
                    difficulty === d ? "bg-white text-black" : "bg-zinc-800"
                  }`}
                >
                  {d.charAt(0).toUpperCase() + d.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Seleção de modo */}
          <div className="grid gap-4 md:grid-cols-3 w-4/5 max-w-4xl">
            {[
              {
                key: "pursuit",
                title: "Pursuit (aleatório)",
                desc: "Acompanhe a bola se movendo de forma imprevisível.",
              },
              {
                key: "saccades",
                title: "Saccades (saltos)",
                desc: "Várias bolas brancas; uma fica vermelha e muda de lugar.",
              },
              {
                key: "peripheral",
                title: "Periférico",
                desc: "Foque no + central e perceba flashes nas bordas.",
              },
            ].map((m) => (
              <button
                key={m.key}
                onClick={() => start(m.key)}
                className="bg-zinc-900 rounded-2xl p-4 shadow hover:shadow-lg transition text-left"
              >
                <div className="font-semibold text-lg">{m.title}</div>
                <div className="text-sm opacity-80">{m.desc}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {phase === "run" && (
        <Runner
          key={`${mode}-${sessionKey}`}
          mode={mode}
          duration={duration}
          difficulty={difficulty}
          onFinish={() => {
            document.exitFullscreen?.();
            setPhase("finished");
          }}
        />
      )}

      {phase === "finished" && (
        <div className="w-full h-full flex flex-col items-center justify-center bg-black text-center">
          <h2 className="text-xl mb-4 font-semibold">Fim do exercício</h2>
          <button
            className="px-4 py-2 rounded-xl bg-white text-black"
            onClick={() => setPhase("menu")}
          >
            Voltar ao menu
          </button>
        </div>
      )}
    </div>
  );
}

function Runner({ mode, duration, difficulty, onFinish }) {
  const [timeLeft, setTimeLeft] = useState(duration);
  const [frames, setFrames] = useState(0);

  const settings = useMemo(() => {
    switch (difficulty) {
      case "facil":
        return { speed: 0.7, flash: 40, saccades: 12 };
      case "medio":
        return { speed: 1.0, flash: 30, saccades: 18 };
      case "dificil":
        return { speed: 1.4, flash: 20, saccades: 24 };
      case "insano":
        return { speed: 2.0, flash: 10, saccades: 30 };
      default:
        return { speed: 1.0, flash: 30, saccades: 18 };
    }
  }, [difficulty]);

  useEffect(() => {
    const timer = setInterval(() => setTimeLeft((t) => t - 1), 1000);
    const raf = requestAnimationFrame(function loop() {
      setFrames((f) => f + 1);
      requestAnimationFrame(loop);
    });
    return () => {
      clearInterval(timer);
      cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    if (timeLeft <= 0) onFinish();
  }, [timeLeft, onFinish]);

  return (
    <div className="fixed inset-0 bg-black">
      <HUD mode={mode} timeLeft={timeLeft} difficulty={difficulty} />
      {mode === "pursuit" && <Pursuit frames={frames} speed={settings.speed} />}
      {mode === "saccades" && (
        <Saccades frames={frames} speed={settings.speed} count={settings.saccades} />
      )}
      {mode === "peripheral" && (
        <Peripheral frames={frames} speed={settings.speed} flashSpeed={settings.flash} />
      )}
    </div>
  );
}

function HUD({ mode, timeLeft, difficulty }) {
  return (
    <div className="absolute top-4 left-1/2 -translate-x-1/2 flex gap-6 bg-white/10 backdrop-blur px-4 py-2 rounded-2xl text-sm">
      <span>{mode.toUpperCase()}</span>
      <span>Dificuldade: {difficulty}</span>
      <span>Tempo: {timeLeft}s</span>
    </div>
  );
}

// ------------------ MODO PURSUIT ------------------
function Pursuit({ frames, speed }) {
  const canvas = useRef();
  const pos = useRef({ x: 0.5, y: 0.5 });
  const vel = useRef({ x: 0.004 * speed, y: 0.003 * speed });

  useEffect(() => {
    const ctx = canvas.current.getContext("2d");
    const W = (canvas.current.width = window.innerWidth);
    const H = (canvas.current.height = window.innerHeight);

    pos.current.x += vel.current.x;
    pos.current.y += vel.current.y;
    if (pos.current.x < 0.05 || pos.current.x > 0.95) vel.current.x *= -1;
    if (pos.current.y < 0.05 || pos.current.y > 0.95) vel.current.y *= -1;
    if (Math.random() < 0.04 * speed)
      vel.current.x += (Math.random() - 0.5) * 0.008 * speed;
    if (Math.random() < 0.04 * speed)
      vel.current.y += (Math.random() - 0.5) * 0.008 * speed;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "white";
    ctx.beginPath();
    ctx.arc(pos.current.x * W, pos.current.y * H, 10, 0, Math.PI * 2);
    ctx.fill();
  });

  return <canvas ref={canvas} className="absolute inset-0 w-screen h-screen" />;
}

// ------------------ MODO PERIFÉRICO ------------------
function Peripheral({ frames, speed, flashSpeed }) {
  const canvas = useRef();
  const flashes = useMemo(
    () => Array.from({ length: 25 }, () => ({ x: Math.random(), y: Math.random() })),
    []
  );

  useEffect(() => {
    const ctx = canvas.current.getContext("2d");
    const W = (canvas.current.width = window.innerWidth);
    const H = (canvas.current.height = window.innerHeight);

    ctx.clearRect(0, 0, W, H);

    // sinal +
    ctx.strokeStyle = "white";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 15, H / 2);
    ctx.lineTo(W / 2 + 15, H / 2);
    ctx.moveTo(W / 2, H / 2 - 15);
    ctx.lineTo(W / 2, H / 2 + 15);
    ctx.stroke();

    // bola piscante (controlada pela dificuldade)
    const idx = Math.floor(frames / flashSpeed) % flashes.length;
    const p = flashes[idx];
    ctx.fillStyle = "white";
    ctx.beginPath();
    ctx.arc(p.x * W, p.y * H, 10, 0, Math.PI * 2);
    ctx.fill();
  });

  return <canvas ref={canvas} className="absolute inset-0 w-screen h-screen" />;
}

// ------------------ MODO SACCADES ------------------
function Saccades({ frames, speed, count }) {
  const canvas = useRef();
  const pts = useMemo(
    () => Array.from({ length: count }, () => ({ x: Math.random(), y: Math.random() })),
    [count]
  );

  useEffect(() => {
    const ctx = canvas.current.getContext("2d");
    const W = (canvas.current.width = window.innerWidth);
    const H = (canvas.current.height = window.innerHeight);

    ctx.clearRect(0, 0, W, H);

    // bolas brancas
    ctx.fillStyle = "white";
    pts.forEach((p) => {
      ctx.beginPath();
      ctx.arc(p.x * W, p.y * H, 8, 0, Math.PI * 2);
      ctx.fill();
    });

    // uma vermelha (muda mais rápido em dificuldades altas)
    const idx = Math.floor(frames / (60 / speed)) % pts.length;
    const p = pts[idx];
    ctx.fillStyle = "red";
    ctx.beginPath();
    ctx.arc(p.x * W, p.y * H, 10, 0, Math.PI * 2);
    ctx.fill();
  });

  return <canvas ref={canvas} className="absolute inset-0 w-screen h-screen" />;
}
