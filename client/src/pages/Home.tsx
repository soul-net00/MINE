/**
 * DESIGN SYSTEM — Reference-faithful birthday show
 * A black, two-layer canvas fireworks stage with cyan & romantic galaxy styling, 3–2–1 intro,
 * fading greeting overlay, animated floating wishes/photos, centered zoom controls, and smooth cosmic physics.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Music2, Pause, RotateCcw, Sparkles, VolumeX, ZoomIn, ZoomOut } from "lucide-react";
import { BIRTHDAY_CONTENT } from "@/content";

type Stage = "ready" | "countdown" | "greeting" | "show";
type WishKind = "text" | "photo";

type Wish = {
  id: number;
  kind: WishKind;
  value: string;
  left: number;
  duration: number;
};

type Rocket = {
  x: number;
  y: number;
  targetY: number;
  velocity: number;
  hue: number;
};

type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  size: number;
  hue: number;
};

type Star = {
  x: number;
  y: number;
  size: number;
  baseAlpha: number;
  twinkleSpeed: number;
  phase: number;
  depth: number;
};

type ShootingStar = {
  x: number;
  y: number;
  length: number;
  speed: number;
  angle: number;
  alpha: number;
  life: number;
  maxLife: number;
};

type SpiralParticle = {
  arm: number;
  distance: number;
  spread: number;
  speedOffset: number;
  size: number;
  hueType: number; // 0: pink, 1: magenta, 2: cyan, 3: starlight
};

function useLoveGalaxy(active: boolean, replayToken: number) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [zoom, setZoom] = useState(0);
  const targetScaleRef = useRef(0.68);
  const targetPanRef = useRef({ x: 0, y: 0 });

  const toggleZoom = () => {
    if (targetScaleRef.current > 1.6) {
      targetScaleRef.current = 0.68;
      targetPanRef.current = { x: 0, y: 0 };
    } else {
      targetScaleRef.current = 2.85;
    }
  };

  const zoomTo = (level: number) => {
    targetScaleRef.current = Math.max(0.68, Math.min(3.2, level));
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    let animation = 0;
    let stars: Star[] = [];
    let shootingStars: ShootingStar[] = [];
    let spiralParticles: SpiralParticle[] = [];
    let scale = 0.68;
    targetScaleRef.current = 0.68;
    let pan = { x: 0, y: 0 };
    targetPanRef.current = { x: 0, y: 0 };
    let velX = 0;
    let velY = 0;
    let lastReportedZoom = -1;
    let lastX = 0;
    let lastY = 0;
    let dragging = false;
    let isPinching = false;
    let pinchDistance = 0;
    let lastShootingStarTime = 0;
    const pointers = new Map<number, { x: number; y: number }>();

    // Standard parametric heart formula: centered symmetrically at origin (0, 0)
    const heartPoint = (t: number) => ({
      x: 16 * Math.pow(Math.sin(t), 3),
      y: -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)),
    });

    const initSpiralParticles = () => {
      const particles: SpiralParticle[] = [];
      const ARMS = 3;
      const TOTAL = 320;
      for (let i = 0; i < TOTAL; i++) {
        const arm = i % ARMS;
        // Distribute exponentially outwards for natural density
        const distance = 18 + Math.pow(Math.random(), 1.4) * 260;
        const spread = (Math.random() - 0.5) * (14 + distance * 0.12);
        particles.push({
          arm,
          distance,
          spread,
          speedOffset: 0.88 + Math.random() * 0.24,
          size: 0.6 + Math.random() * 1.5,
          hueType: Math.random() < 0.45 ? 0 : Math.random() < 0.75 ? 1 : Math.random() < 0.9 ? 2 : 3,
        });
      }
      return particles;
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);

      stars = Array.from({ length: Math.min(380, Math.round((window.innerWidth * window.innerHeight) / 4800)) }, () => ({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        size: 0.35 + Math.random() * 1.4,
        baseAlpha: 0.2 + Math.random() * 0.65,
        twinkleSpeed: 0.8 + Math.random() * 2.4,
        phase: Math.random() * Math.PI * 2,
        depth: 0.2 + Math.random() * 0.8,
      }));

      spiralParticles = initSpiralParticles();
    };

    const pointerDistance = () => {
      const values = Array.from(pointers.values());
      if (values.length !== 2) return 0;
      return Math.hypot(values[0].x - values[1].x, values[0].y - values[1].y);
    };

    const pointerDown = (event: PointerEvent) => {
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      canvas.setPointerCapture(event.pointerId);

      if (pointers.size === 1) {
        lastX = event.clientX;
        lastY = event.clientY;
        dragging = true;
        isPinching = false;
        velX = 0;
        velY = 0;
      } else if (pointers.size === 2) {
        dragging = false;
        isPinching = true;
        pinchDistance = pointerDistance();
      }
    };

    const pointerMove = (event: PointerEvent) => {
      if (!pointers.has(event.pointerId)) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

      if (isPinching && pointers.size >= 2) {
        const distance = pointerDistance();
        if (distance && pinchDistance) {
          const factor = distance / pinchDistance;
          targetScaleRef.current = Math.max(0.68, Math.min(3.2, targetScaleRef.current * factor));
          pinchDistance = distance;
        }
      } else if (dragging && pointers.size === 1) {
        const dx = event.clientX - lastX;
        const dy = event.clientY - lastY;
        targetPanRef.current.x += dx;
        targetPanRef.current.y += dy;
        velX = dx;
        velY = dy;
        lastX = event.clientX;
        lastY = event.clientY;
      }
    };

    const pointerUp = (event: PointerEvent) => {
      pointers.delete(event.pointerId);
      if (pointers.size === 0) {
        dragging = false;
        isPinching = false;
        pinchDistance = 0;
      } else if (pointers.size === 1) {
        isPinching = false;
        const [remaining] = Array.from(pointers.values());
        lastX = remaining.x;
        lastY = remaining.y;
        dragging = true;
      }
    };

    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      targetScaleRef.current = Math.max(0.68, Math.min(3.2, targetScaleRef.current - event.deltaY * 0.0015));
    };

    const spawnShootingStar = () => {
      const startX = Math.random() * window.innerWidth * 0.9;
      const startY = Math.random() * window.innerHeight * 0.4;
      const angle = (Math.PI / 4) + (Math.random() - 0.5) * 0.35;
      const speed = 7 + Math.random() * 6;
      shootingStars.push({
        x: startX,
        y: startY,
        length: 80 + Math.random() * 120,
        speed,
        angle,
        alpha: 0.9,
        life: 0,
        maxLife: 45 + Math.random() * 30,
      });
    };

    const draw = (time: number) => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const dt = time * 0.001;

      // Smooth inertia glide when dragging ends
      if (!dragging && !isPinching) {
        targetPanRef.current.x += velX;
        targetPanRef.current.y += velY;
        velX *= 0.91;
        velY *= 0.91;

        const boundX = width * 0.65;
        const boundY = height * 0.65;
        if (Math.abs(targetPanRef.current.x) > boundX) {
          targetPanRef.current.x += (Math.sign(targetPanRef.current.x) * boundX - targetPanRef.current.x) * 0.1;
        }
        if (Math.abs(targetPanRef.current.y) > boundY) {
          targetPanRef.current.y += (Math.sign(targetPanRef.current.y) * boundY - targetPanRef.current.y) * 0.1;
        }
      }

      scale += (targetScaleRef.current - scale) * 0.08;
      pan.x += (targetPanRef.current.x - pan.x) * 0.09;
      pan.y += (targetPanRef.current.y - pan.y) * 0.09;

      const zoomProgress = Math.max(0, Math.min(1, (scale - 0.68) / 2.52));
      if (Math.abs(zoomProgress - lastReportedZoom) > 0.035) {
        lastReportedZoom = zoomProgress;
        setZoom(zoomProgress);
      }

      // Heart & galaxy origin strictly centered at (centerX, centerY)
      const centerX = width / 2 + pan.x;
      const centerY = height / 2 + pan.y;

      context.clearRect(0, 0, width, height);

      // 1. Cosmic Background Nebula
      const background = context.createRadialGradient(
        centerX,
        centerY,
        0,
        centerX,
        centerY,
        Math.max(width, height) * 0.9,
      );
      background.addColorStop(0, "rgba(72, 7, 56, 0.78)");
      background.addColorStop(0.24, "rgba(35, 6, 46, 0.62)");
      background.addColorStop(0.65, "rgba(8, 3, 18, 0.76)");
      background.addColorStop(1, "rgba(2, 2, 6, 0.96)");
      context.fillStyle = background;
      context.fillRect(0, 0, width, height);

      // 2. Starfield with organic twinkling
      stars.forEach((star) => {
        const x = width / 2 + (star.x - width / 2) * star.depth + pan.x * star.depth * 0.14;
        const y = height / 2 + (star.y - height / 2) * star.depth + pan.y * star.depth * 0.14;
        const twinkle = 0.7 + 0.3 * Math.sin(dt * star.twinkleSpeed + star.phase);
        context.beginPath();
        context.fillStyle = `rgba(255, 235, 252, ${star.baseAlpha * twinkle * (active ? 1 : 0.38)})`;
        context.arc(x, y, star.size * (0.8 + star.depth * 0.4), 0, Math.PI * 2);
        context.fill();
      });

      // 3. Occasional Shooting Stars
      if (active && time - lastShootingStarTime > 4200 + Math.random() * 5000) {
        spawnShootingStar();
        lastShootingStarTime = time;
      }

      shootingStars = shootingStars.filter((st) => st.life < st.maxLife && st.alpha > 0.05);
      shootingStars.forEach((st) => {
        st.life += 1;
        st.x += Math.cos(st.angle) * st.speed;
        st.y += Math.sin(st.angle) * st.speed;
        st.alpha *= 0.965;

        const tailX = st.x - Math.cos(st.angle) * st.length;
        const tailY = st.y - Math.sin(st.angle) * st.length;
        const grad = context.createLinearGradient(tailX, tailY, st.x, st.y);
        grad.addColorStop(0, "rgba(255, 255, 255, 0)");
        grad.addColorStop(0.7, `rgba(200, 240, 255, ${st.alpha * 0.6})`);
        grad.addColorStop(1, `rgba(255, 255, 255, ${st.alpha})`);

        context.beginPath();
        context.strokeStyle = grad;
        context.lineWidth = 1.6;
        context.moveTo(tailX, tailY);
        context.lineTo(st.x, st.y);
        context.stroke();
      });

      // 4. Galaxy Core Glow
      const coreScale = 14 * scale;
      const coreGradient = context.createRadialGradient(
        centerX,
        centerY,
        0,
        centerX,
        centerY,
        coreScale * 16,
      );
      coreGradient.addColorStop(0, "rgba(255, 246, 255, 0.96)");
      coreGradient.addColorStop(0.09, "rgba(255, 95, 185, 0.85)");
      coreGradient.addColorStop(0.26, "rgba(186, 22, 130, 0.38)");
      coreGradient.addColorStop(0.65, "rgba(100, 10, 85, 0.12)");
      coreGradient.addColorStop(1, "rgba(186, 22, 130, 0)");
      context.fillStyle = coreGradient;
      context.beginPath();
      context.arc(centerX, centerY, coreScale * 16, 0, Math.PI * 2);
      context.fill();

      // 5. Swirling Spiral Galaxy Arms
      const armCount = 3;
      spiralParticles.forEach((particle) => {
        const differentialSpeed = (0.28 / Math.sqrt(particle.distance * 0.08)) * particle.speedOffset;
        const armAngleOffset = (particle.arm * (Math.PI * 2)) / armCount;
        const spiralAngle = armAngleOffset + 1.75 * Math.log(particle.distance / 16) + dt * differentialSpeed;

        const effectiveRadius = (particle.distance + particle.spread) * scale;
        const x = centerX + Math.cos(spiralAngle) * effectiveRadius;
        const y = centerY + Math.sin(spiralAngle) * effectiveRadius * 0.62;

        context.beginPath();
        if (particle.hueType === 0) {
          context.fillStyle = "rgba(255, 140, 205, 0.82)";
        } else if (particle.hueType === 1) {
          context.fillStyle = "rgba(255, 70, 175, 0.72)";
        } else if (particle.hueType === 2) {
          context.fillStyle = "rgba(80, 230, 255, 0.75)";
        } else {
          context.fillStyle = "rgba(255, 250, 255, 0.95)";
        }
        context.arc(x, y, particle.size * Math.max(0.65, scale * 0.85), 0, Math.PI * 2);
        context.fill();
      });

      // 6. Physiological Double Heartbeat Pulse (Lub-Dub rhythm)
      const beatCycle = (dt * 1.15) % 1.0;
      let heartPulse = 1.0;
      let shockwaveAlpha = 0.0;
      let shockwaveSize = 1.0;

      if (beatCycle < 0.15) {
        const phase = beatCycle / 0.15;
        heartPulse += Math.sin(phase * Math.PI) * 0.072;
        shockwaveAlpha = (1 - phase) * 0.35;
        shockwaveSize = 1 + phase * 0.45;
      } else if (beatCycle > 0.22 && beatCycle < 0.36) {
        const phase = (beatCycle - 0.22) / 0.14;
        heartPulse += Math.sin(phase * Math.PI) * 0.048;
        shockwaveAlpha = (1 - phase) * 0.22;
        shockwaveSize = 1 + phase * 0.35;
      }

      const heartSize = 74 * scale * heartPulse;

      // Heart Shockwave Ripple
      if (shockwaveAlpha > 0.02) {
        context.beginPath();
        for (let step = 0; step <= 120; step += 1) {
          const point = heartPoint((step / 120) * Math.PI * 2);
          const x = centerX + (point.x / 16) * heartSize * shockwaveSize;
          const y = centerY + (point.y / 16) * heartSize * shockwaveSize;
          if (step === 0) context.moveTo(x, y);
          else context.lineTo(x, y);
        }
        context.closePath();
        context.strokeStyle = `rgba(255, 140, 210, ${shockwaveAlpha})`;
        context.lineWidth = 1.5;
        context.stroke();
      }

      // Heart Core Radial Glow
      const heartGlow = context.createRadialGradient(centerX, centerY, 0, centerX, centerY, heartSize * 1.8);
      heartGlow.addColorStop(0, `rgba(255, 125, 190, ${0.28 + (heartPulse - 1) * 2.5})`);
      heartGlow.addColorStop(0.38, `rgba(255, 48, 150, ${0.15 + (heartPulse - 1) * 1.8})`);
      heartGlow.addColorStop(0.75, "rgba(255, 48, 150, 0.05)");
      heartGlow.addColorStop(1, "rgba(255, 48, 150, 0)");
      context.fillStyle = heartGlow;
      context.fillRect(centerX - heartSize * 1.8, centerY - heartSize * 1.8, heartSize * 3.6, heartSize * 3.6);

      // Heart Outline
      context.beginPath();
      for (let step = 0; step <= 220; step += 1) {
        const point = heartPoint((step / 220) * Math.PI * 2);
        const x = centerX + (point.x / 16) * heartSize;
        const y = centerY + (point.y / 16) * heartSize;
        if (step === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.closePath();
      context.lineWidth = Math.max(1.2, 2.0 * scale);
      context.strokeStyle = `rgba(255, 195, 230, ${0.62 + (heartPulse - 1) * 3})`;
      context.stroke();

      // Living Swirling Heart Interior Particles
      const HEART_PARTICLES = 300;
      for (let index = 0; index < HEART_PARTICLES; index += 1) {
        const t = (index * 2.399 + Math.sin(dt * 0.7 + index * 0.4) * 0.12) % (Math.PI * 2);
        const radial = Math.sqrt(((index * 31) % HEART_PARTICLES) / HEART_PARTICLES) * (0.88 + 0.07 * Math.sin(dt * 1.8 + index));
        const point = heartPoint(t);
        const x = centerX + (point.x / 16) * radial * heartSize;
        const y = centerY + (point.y / 16) * radial * heartSize;

        const particleTwinkle = 0.6 + 0.4 * Math.sin(dt * 2.2 + index);
        context.beginPath();
        context.fillStyle = index % 8 === 0
          ? `rgba(255, 255, 255, ${0.92 * particleTwinkle})`
          : `rgba(255, 175, 220, ${0.82 * particleTwinkle})`;
        context.arc(x, y, index % 11 === 0 ? 1.35 : 0.75, 0, Math.PI * 2);
        context.fill();
      }

      // Constellation text markers
      const labelOpacity = Math.max(0, 0.88 * (1 - zoomProgress * 1.6));
      if (labelOpacity > 0.02) {
        context.save();
        context.font = `${Math.max(10, 13 * scale)}px Georgia, serif`;
        context.fillStyle = `rgba(255, 185, 222, ${labelOpacity})`;
        context.shadowColor = "rgba(255, 60, 150, 0.9)";
        context.shadowBlur = 10;
        context.fillText("OUR STORY", centerX + 110 * scale, centerY - 25 * scale);
        context.fillText("ALWAYS", centerX - 125 * scale, centerY + 50 * scale);
        context.restore();
      }

      animation = requestAnimationFrame(draw);
    };

    resize();
    animation = requestAnimationFrame(draw);
    canvas.style.touchAction = "none";
    window.addEventListener("resize", resize);
    canvas.addEventListener("pointerdown", pointerDown);
    canvas.addEventListener("pointermove", pointerMove);
    canvas.addEventListener("pointerup", pointerUp);
    canvas.addEventListener("pointercancel", pointerUp);
    canvas.addEventListener("wheel", wheel, { passive: false });

    return () => {
      cancelAnimationFrame(animation);
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("pointerdown", pointerDown);
      canvas.removeEventListener("pointermove", pointerMove);
      canvas.removeEventListener("pointerup", pointerUp);
      canvas.removeEventListener("pointercancel", pointerUp);
      canvas.removeEventListener("wheel", wheel);
    };
  }, [active, replayToken]);

  return {
    canvasRef,
    zoom,
    toggleZoom,
    zoomTo,
    isZoomedIn: zoom > 0.5,
  };
}

function useFireworks(active: boolean) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    let animation = 0;
    let lastLaunch = 0;
    let rockets: Rocket[] = [];
    let sparks: Spark[] = [];
    const MAX_SPARKS = 280;
    const colors = [191, 182, 46, 196, 217];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.fillStyle = "#051114";
      context.fillRect(0, 0, window.innerWidth, window.innerHeight);
    };

    const launch = (x = 0.16 + Math.random() * 0.68, targetY = 0.16 + Math.random() * 0.44) => {
      rockets.push({
        x: window.innerWidth * x,
        y: window.innerHeight + 12,
        targetY: window.innerHeight * targetY,
        velocity: 5.8 + Math.random() * 2.4,
        hue: colors[Math.floor(Math.random() * colors.length)],
      });
    };

    const explode = (x: number, y: number, hue: number, count = 60) => {
      const available = MAX_SPARKS - sparks.length;
      if (available <= 0) return;
      const actual = Math.min(count, available);
      for (let index = 0; index < actual; index += 1) {
        const angle = (Math.PI * 2 * index) / actual + (Math.random() - 0.5) * 0.08;
        const speed = 1.25 + Math.random() * 3.25;
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 0.98,
          size: 0.6 + Math.random() * 1.5,
          hue: Math.random() > 0.74 ? 48 : hue,
        });
      }
    };

    const pointerLaunch = (event: PointerEvent) => {
      if (!active) return;
      launch(event.clientX / window.innerWidth, event.clientY / window.innerHeight);
    };

    const draw = (time: number) => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      context.clearRect(0, 0, width, height);

      if (active && time - lastLaunch > 1100 + Math.random() * 1300) {
        launch();
        lastLaunch = time;
      }

      rockets = rockets.filter((rocket) => rocket.y > rocket.targetY);
      rockets.forEach((rocket) => {
        const previousY = rocket.y;
        rocket.y -= rocket.velocity;
        context.beginPath();
        context.strokeStyle = `hsla(${rocket.hue}, 100%, 72%, 0.96)`;
        context.lineWidth = 1.15;
        context.moveTo(rocket.x, previousY + 12);
        context.lineTo(rocket.x, rocket.y);
        context.stroke();
        if (rocket.y <= rocket.targetY + rocket.velocity) explode(rocket.x, rocket.y, rocket.hue, 44 + Math.floor(Math.random() * 28));
      });

      sparks = sparks.filter((spark) => spark.alpha > 0.035);
      sparks.forEach((spark) => {
        const previousX = spark.x;
        const previousY = spark.y;
        spark.x += spark.vx;
        spark.y += spark.vy;
        spark.vx *= 0.986;
        spark.vy = spark.vy * 0.985 + 0.02;
        spark.alpha *= 0.972;
        context.beginPath();
        context.strokeStyle = `hsla(${spark.hue}, 100%, 72%, ${spark.alpha})`;
        context.lineWidth = spark.size;
        context.moveTo(previousX, previousY);
        context.lineTo(spark.x, spark.y);
        context.stroke();
      });

      animation = requestAnimationFrame(draw);
    };

    resize();
    animation = requestAnimationFrame(draw);
    window.addEventListener("resize", resize);
    canvas.addEventListener("pointerdown", pointerLaunch);

    return () => {
      cancelAnimationFrame(animation);
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("pointerdown", pointerLaunch);
    };
  }, [active]);

  return canvasRef;
}

export default function Home() {
  const [stage, setStage] = useState<Stage>("ready");
  const [countdown, setCountdown] = useState(3);
  const [introVisible, setIntroVisible] = useState(false);
  const [introFading, setIntroFading] = useState(false);
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [wishesClosed, setWishesClosed] = useState(false);
  const [burstPhotos, setBurstPhotos] = useState<Wish[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [galaxyReplay, setGalaxyReplay] = useState(0);
  const [typedLetter, setTypedLetter] = useState("");
  const audioRef = useRef<HTMLAudioElement>(null);
  const idRef = useRef(0);

  const { canvasRef: galaxyCanvasRef, zoom: galaxyZoom, toggleZoom, isZoomedIn } = useLoveGalaxy(
    stage === "greeting" || stage === "show",
    galaxyReplay,
  );
  const canvasRef = useFireworks(stage === "show");

  const photoUrls = useMemo(
    () => BIRTHDAY_CONTENT.memories.map((memory) => memory.photoUrl).filter(Boolean),
    [],
  );

  const galaxyFocus = Math.max(0, Math.min(1, (galaxyZoom - 0.2) / 0.45));
  const letterVisible = stage === "show" && galaxyFocus > 0.82;

  const nextId = () => {
    idRef.current += 1;
    return idRef.current;
  };

  const createWish = (kind: WishKind): Wish | null => {
    if (kind === "photo" && photoUrls.length === 0) return null;
    const source =
      kind === "photo"
        ? photoUrls[Math.floor(Math.random() * photoUrls.length)]
        : BIRTHDAY_CONTENT.wishes[Math.floor(Math.random() * BIRTHDAY_CONTENT.wishes.length)];
    return {
      id: nextId(),
      kind,
      value: source,
      left: kind === "photo" ? 5 + Math.random() * 90 : 5 + Math.random() * 88,
      duration: 13 + Math.random() * 5,
    };
  };

  const startAudio = async () => {
    const audio = audioRef.current;
    if (!audio || !BIRTHDAY_CONTENT.musicUrl) return;
    try {
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  };

  const startShow = () => {
    // Unlock audio element on user gesture for seamless start after countdown
    if (audioRef.current) {
      audioRef.current.load();
    }
    setWishes([]);
    setBurstPhotos([]);
    setWishesClosed(false);
    setCountdown(3);
    setStage("countdown");
    setIntroVisible(true);
    setIntroFading(false);
  };

  const toggleMusic = async () => {
    const audio = audioRef.current;
    if (!audio || !BIRTHDAY_CONTENT.musicUrl) return;
    if (audio.paused) {
      await startAudio();
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  };

  // Countdown stage: 3 -> 2 -> 1 -> greeting
  useEffect(() => {
    if (stage !== "countdown") return;
    if (countdown > 1) {
      const timer = window.setTimeout(() => setCountdown((value) => value - 1), 1000);
      return () => window.clearTimeout(timer);
    }
    // When countdown hits 0, trigger greeting stage and start music playback
    const greetingTimer = window.setTimeout(() => {
      setStage("greeting");
      startAudio();
    }, 1000);
    return () => window.clearTimeout(greetingTimer);
  }, [countdown, stage]);

  useEffect(() => {
    if (stage !== "greeting") return;
    const showTimer = window.setTimeout(() => {
      setStage("show");
      setIntroFading(true);
    }, 3800);
    const hideTimer = window.setTimeout(() => setIntroVisible(false), 7000);
    return () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(hideTimer);
    };
  }, [stage]);

  useEffect(() => {
    if (stage !== "show" || wishesClosed) return;
    const removeWish = (id: number, delay: number) =>
      window.setTimeout(
        () => setWishes((current) => current.filter((wish) => wish.id !== id)),
        delay,
      );
    const scheduleWish = (kind: WishKind, delay: number) =>
      window.setTimeout(() => {
        const item = createWish(kind);
        if (!item) return;
        setWishes((current) => [...current, item]);
        removeWish(item.id, (item.duration + 2) * 1000);
      }, delay);

    const initialTimers = Array.from({ length: 3 }, (_, index) => {
      const first = scheduleWish("text", index * 2500);
      const maybePhoto = photoUrls.length && Math.random() < 0.3 ? scheduleWish("photo", index * 2500 + 900) : 0;
      return [first, maybePhoto];
    }).flat();

    const interval = window.setInterval(() => {
      scheduleWish("text", 0);
      if (photoUrls.length && Math.random() < 0.22) scheduleWish("photo", 1100);
    }, 3500);

    return () => {
      initialTimers.forEach((timer) => timer && window.clearTimeout(timer));
      window.clearInterval(interval);
    };
  }, [stage, wishesClosed, photoUrls.length]);

  useEffect(() => {
    if (stage !== "show" || !wishesClosed || photoUrls.length === 0) return;
    const createBurstPhoto = () => {
      const item: Wish = {
        id: nextId(),
        kind: "photo",
        value: photoUrls[Math.floor(Math.random() * photoUrls.length)],
        left: 8 + Math.random() * 84,
        duration: 3 + Math.random() * 2.6,
      };
      setBurstPhotos((current) => [...current, item]);
      window.setTimeout(() => setBurstPhotos((current) => current.filter((photo) => photo.id !== item.id)), item.duration * 1000);
    };
    const first = window.setTimeout(createBurstPhoto, 1000);
    const interval = window.setInterval(createBurstPhoto, 1800 + Math.random() * 900);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(interval);
    };
  }, [stage, wishesClosed, photoUrls]);

  useEffect(() => {
    if (!letterVisible) {
      setTypedLetter("");
      return;
    }
    let character = 0;
    let typing: number | undefined;
    const begin = window.setTimeout(() => {
      typing = window.setInterval(() => {
        character += 1;
        setTypedLetter(BIRTHDAY_CONTENT.loveLetter.slice(0, character));
        if (character >= BIRTHDAY_CONTENT.loveLetter.length && typing) window.clearInterval(typing);
      }, 27);
    }, 1450);
    return () => {
      window.clearTimeout(begin);
      if (typing) window.clearInterval(typing);
    };
  }, [letterVisible]);

  return (
    <main className="birthday-show" aria-label="Birthday fireworks experience">
      <audio ref={audioRef} src={BIRTHDAY_CONTENT.musicUrl || undefined} loop preload="auto" />
      <canvas
        ref={galaxyCanvasRef}
        className={`galaxy-canvas ${stage === "greeting" || stage === "show" ? "galaxy-visible" : ""}`}
        aria-label="Interactive love galaxy background; drag to explore and scroll or pinch to zoom"
      />
      {/* Fireworks canvas — transparent, sits above galaxy */}
      <canvas ref={canvasRef} className="trails-canvas" aria-hidden="true" />

      {stage === "show" && (
        <>
          <div className="galaxy-title" style={{ opacity: 1 - galaxyFocus }}>For {BIRTHDAY_CONTENT.petName} ♥</div>
          <div className="galaxy-controls" style={{ opacity: 1 - galaxyFocus }}>drag to explore&nbsp;&nbsp;·&nbsp;&nbsp;pinch / scroll to zoom</div>
        </>
      )}

      {/* Floating Zoom-In Invitation for Girlfriend */}
      {stage === "show" && galaxyFocus < 0.28 && !letterVisible && (
        <button
          className="zoom-hint-pill"
          onClick={toggleZoom}
          aria-label="Tap to zoom into the heart"
        >
          <Sparkles size={16} className="zoom-sparkle-icon" />
          <span>Zoom in to explore the heart</span>
        </button>
      )}

      {stage === "show" && photoUrls.length > 0 && (
        <div className="galaxy-memory-layer" aria-label="Sanele's photo memories">
          {photoUrls.map((photoUrl, index) => (
            <img
              className={`galaxy-memory memory-${index + 1} ${galaxyFocus > 0.08 ? "is-revealed" : ""}`}
              key={photoUrl}
              src={photoUrl}
              alt={`Memory of ${BIRTHDAY_CONTENT.recipientName}`}
              style={{ "--photo-delay": `${index * 75}ms` } as CSSProperties}
            />
          ))}
        </div>
      )}

      {letterVisible && (
        <section className="love-letter" aria-live="polite" aria-label="A love letter for Sanele">
          <span>For Sanele, my Baby Love</span>
          <p>{typedLetter}<i className="typing-caret" aria-hidden="true" /></p>
        </section>
      )}

      <div className="wishes-layer" aria-live="polite" style={{ opacity: 1 - galaxyFocus, filter: `blur(${galaxyFocus * 4}px)` }}>
        {wishes.map((wish) => (
          <div
            className={`wish-wrapper wish-animate ${wish.kind === "photo" ? "wish-image-wrapper" : ""}`}
            key={wish.id}
            style={{ left: `${wish.left}%`, animationDuration: `${wish.duration}s` } as CSSProperties}
          >
            {wish.kind === "text" ? (
              <span className="wish-text">{wish.value}</span>
            ) : (
              <img className="wish-image" src={wish.value} alt="A birthday memory" />
            )}
          </div>
        ))}
      </div>

      {burstPhotos.map((photo) => (
        <img
          className="burst-photo"
          key={photo.id}
          src={photo.value}
          alt="A birthday memory"
          style={{ left: `${photo.left}%`, animationDuration: `${photo.duration}s` } as CSSProperties}
        />
      ))}

      {stage === "show" && (
        <div className="galaxy-dock" aria-label="Galaxy controls">
          {BIRTHDAY_CONTENT.musicUrl && (
            <button onClick={toggleMusic} aria-label={isPlaying ? "Pause birthday music" : "Play birthday music"} title={isPlaying ? "Mute music" : "Play music"}>
              {isPlaying ? <Pause size={17} fill="currentColor" /> : <VolumeX size={17} />}
            </button>
          )}
          <button onClick={toggleZoom} aria-label={isZoomedIn ? "Zoom out" : "Zoom into heart"} title={isZoomedIn ? "Zoom out" : "Zoom into heart"}>
            {isZoomedIn ? <ZoomOut size={16} /> : <ZoomIn size={16} />}
          </button>
          <button onClick={() => setGalaxyReplay((value) => value + 1)} aria-label="Replay the galaxy reveal" title="Reset galaxy view">
            <RotateCcw size={16} />
          </button>
        </div>
      )}

      {stage === "show" && !wishesClosed && !letterVisible && (
        <button className="stop-wishes-text-btn" onClick={() => setWishesClosed(true)}>Close Wishes</button>
      )}

      {stage === "ready" && (
        <section className="start-button-container" aria-label="Start birthday celebration">
          <button className="start-button" onClick={startShow}>Start</button>
        </section>
      )}

      {introVisible && (
        <section className={`intro-overlay ${introFading ? "fade-out" : ""}`} aria-live="assertive">
          {stage === "countdown" && <div className="intro-text intro-countdown" key={countdown}>{countdown}</div>}
          {stage === "greeting" && <div className="intro-text happy-birthday animate-appear">{BIRTHDAY_CONTENT.introMessage}</div>}
          {stage === "show" && <div className="intro-text happy-birthday fade-out">{BIRTHDAY_CONTENT.introMessage}</div>}
        </section>
      )}

      {stage === "show" && wishesClosed && (
        <div className="post-close-hint"><Music2 size={12} /> Explore the galaxy behind the fireworks</div>
      )}
    </main>
  );
}
