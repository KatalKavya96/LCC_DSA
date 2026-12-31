import { useEffect, useRef } from "react";
import { PartyPopper } from "lucide-react";
import { useEffectsEnabled, prefersLessMotion } from "../../lib/milestoneEffects";
import { fireworksDue, useNewYear } from "../../lib/newYear";
import { fitCanvas } from "../milestones/particles";
import "./newYear.css";

const SHOW_MS = 6000;
const LAUNCH_EVERY = 420; // milliseconds between two rockets
const SPARKS = 46;
const COLORS = ["#ffd166", "#ff6b6b", "#4dabf7", "#51cf66", "#da77f2", "#ff922b"];

// Each bulb: where it hangs in a 120-pixel stretch of wire, and its colour.
const BULBS = [[15, 9, "#ffc53d"], [45, 13, "#ff6b6b"], [75, 13, "#4dabf7"], [105, 9, "#51cf66"]];

// Bursts over the page for a few seconds. Clicks go through to the page.
function Fireworks() {
  const ref = useRef(null);

  useEffect(() => {
    if (prefersLessMotion() || !fireworksDue()) return;
    const canvas = ref.current;
    let ctx = fitCanvas(canvas);
    let rockets = [];
    let sparks = [];
    let nextLaunch = 0;
    let previous = performance.now();
    const start = previous;
    canvas.hidden = false;

    const draw = (now) => {
      const step = Math.min((now - previous) / 16.7, 3);
      const width = window.innerWidth;
      const height = window.innerHeight;
      previous = now;
      if (now - start < SHOW_MS && now >= nextLaunch) {
        nextLaunch = now + LAUNCH_EVERY;
        rockets.push({
          x: width * (0.1 + Math.random() * 0.8),
          y: height,
          top: height * (0.15 + Math.random() * 0.35),
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
        });
      }
      rockets = rockets.filter((rocket) => {
        rocket.y -= height * 0.02 * step;
        if (rocket.y > rocket.top) return true;
        for (let i = 0; i < SPARKS; i += 1) {
          const angle = (i / SPARKS) * Math.PI * 2;
          const speed = 2 + Math.random() * 4;
          sparks.push({ x: rocket.x, y: rocket.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 1, color: rocket.color });
        }
        return false;
      });
      sparks = sparks.filter((spark) => {
        const drag = 0.97 ** step;
        spark.vx *= drag;
        spark.vy = spark.vy * drag + 0.05 * step;
        spark.x += spark.vx * step;
        spark.y += spark.vy * step;
        spark.life -= 0.016 * step;
        return spark.life > 0;
      });

      ctx.clearRect(0, 0, width, height);
      ctx.lineCap = "round";
      ctx.lineWidth = 2.5;
      const line = (color, alpha, x, y, dx, dy) => {
        ctx.strokeStyle = color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - dx, y - dy);
        ctx.stroke();
      };
      rockets.forEach((r) => line(r.color, 0.9, r.x, r.y, 0, -16));
      sparks.forEach((s) => line(s.color, s.life, s.x, s.y, s.vx * 2.5, s.vy * 2.5));

      if (now - start < SHOW_MS || rockets.length || sparks.length) frame = requestAnimationFrame(draw);
      else canvas.hidden = true;
    };
    let frame = requestAnimationFrame(draw);
    const onResize = () => { ctx = fitCanvas(canvas); };
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return <canvas ref={ref} hidden aria-hidden="true" className="pointer-events-none fixed inset-0 z-[80] size-full" />;
}

// Rendered once for the whole site: it also takes the colours off at the end.
export default function NewYear() {
  const on = useNewYear();
  const effectsOn = useEffectsEnabled();
  return on && effectsOn ? <Fireworks /> : null;
}

// Hangs from the bottom edge of the top bar.
export function NewYearLights() {
  if (!useNewYear()) return null;
  return (
    <div className="ny-lights" aria-hidden="true">
      <svg>
        <defs>
          <pattern id="ny-wire" width="120" height="22" patternUnits="userSpaceOnUse">
            <path className="ny-wire" d="M0 1 Q60 17 120 1" fill="none" strokeWidth="1.5" />
          </pattern>
          {[0, 1].map((set) => (
            <pattern key={set} id={`ny-bulbs-${set}`} width="120" height="22" patternUnits="userSpaceOnUse">
              {BULBS.filter((_, i) => i % 2 === set).map(([x, y, color]) => (
                <ellipse key={x} cx={x} cy={y} rx="3.2" ry="4.6" fill={color} />
              ))}
            </pattern>
          ))}
        </defs>
        <rect width="100%" height="100%" fill="url(#ny-wire)" />
      </svg>
      <svg className="ny-bulbs"><rect width="100%" height="100%" fill="url(#ny-bulbs-0)" /></svg>
      <svg className="ny-bulbs ny-bulbs-late"><rect width="100%" height="100%" fill="url(#ny-bulbs-1)" /></svg>
    </div>
  );
}

export function NewYearGreeting({ className = "" }) {
  if (!useNewYear()) return null;
  return (
    <p className={`ny-greeting ${className}`}>
      <PartyPopper size={16} aria-hidden="true" />
      Happy New Year 2027
    </p>
  );
}
