/**
 * DESIGN SYSTEM — Reference-faithful birthday show
 * A black, two-layer canvas fireworks stage with a cyan START button, 3–2–1 intro,
 * fading greeting overlay, animated floating wishes/photos, and a minimal close control.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Music2, Pause, RotateCcw, VolumeX } from "lucide-react";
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

type Star = { x: number; y: number; size: number; alpha: number; depth: number };

function useLoveGalaxy(active: boolean, replayToken: number) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [zoom, setZoom] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    let animation = 0;
    let stars: Star[] = [];
    let scale = 0.72;
    let targetScale = 0.72;
    let pan = { x: 0, y: 16 };
    let targetPan = { x: 0, y: 16 };
    let lastReportedZoom = -1;
    let lastX = 0;
    let lastY = 0;
    let dragging = false;
    let pinchDistance = 0;
    const pointers = new Map<number, { x: number; y: number }>();

    const heartPoint = (t: number) => ({
      x: 16 * Math.pow(Math.sin(t), 3),
      y: 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t),
    });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars = Array.from({ length: Math.min(880, Math.round((window.innerWidth * window.innerHeight) / 2200)) }, () => ({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        size: 0.25 + Math.random() * 1.4,
        alpha: 0.15 + Math.random() * 0.7,
        depth: 0.24 + Math.random() * 0.76,
      }));
    };

    const pointerDistance = () => {
      const values = Array.from(pointers.values());
      if (values.length !== 2) return 0;
      return Math.hypot(values[0].x - values[1].x, values[0].y - values[1].y);
    };

    const pointerDown = (event: PointerEvent) => {
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      canvas.setPointerCapture(event.pointerId);
      lastX = event.clientX;
      lastY = event.clientY;
      dragging = true;
      pinchDistance = pointerDistance();
    };

    const pointerMove = (event: PointerEvent) => {
      if (!pointers.has(event.pointerId)) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      const distance = pointerDistance();
      if (distance && pinchDistance) {
        targetScale = Math.max(0.5, Math.min(3.4, targetScale * (distance / pinchDistance)));
        pinchDistance = distance;
      } else if (dragging) {
        targetPan.x += event.clientX - lastX;
        targetPan.y += event.clientY - lastY;
        lastX = event.clientX;
        lastY = event.clientY;
      }
    };

    const pointerUp = (event: PointerEvent) => {
      pointers.delete(event.pointerId);
      if (pointers.size < 2) pinchDistance = 0;
      if (pointers.size === 0) dragging = false;
    };

    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      targetScale = Math.max(0.5, Math.min(3.4, targetScale - event.deltaY * 0.0012));
    };

    const draw = (time: number) => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const dt = time * 0.001;
      scale += (targetScale - scale) * 0.075;
      pan.x += (targetPan.x - pan.x) * 0.09;
      pan.y += (targetPan.y - pan.y) * 0.09;
      const zoomProgress = Math.max(0, Math.min(1, (scale - 0.72) / 2.68));
      if (Math.abs(zoomProgress - lastReportedZoom) > 0.035) {
        lastReportedZoom = zoomProgress;
        setZoom(zoomProgress);
      }

      const centerX = width / 2 + pan.x;
      const centerY = height / 2 + pan.y;
      context.clearRect(0, 0, width, height);
      const background = context.createRadialGradient(centerX, centerY, 0, centerX, centerY, Math.max(width, height) * 0.85);
      background.addColorStop(0, "rgba(64, 5, 48, 0.74)");
      background.addColorStop(0.28, "rgba(30, 5, 40, 0.58)");
      background.addColorStop(0.72, "rgba(7, 2, 14, 0.7)");
      background.addColorStop(1, "rgba(2, 2, 6, 0.92)");
      context.fillStyle = background;
      context.fillRect(0, 0, width, height);

      stars.forEach((star) => {
        const x = width / 2 + (star.x - width / 2) * star.depth + pan.x * star.depth * 0.12;
        const y = height / 2 + (star.y - height / 2) * star.depth + pan.y * star.depth * 0.12;
        context.beginPath();
        context.fillStyle = `rgba(255, 230, 250, ${star.alpha * (active ? 1 : 0.38)})`;
        context.arc(x, y, star.size * (0.8 + star.depth), 0, Math.PI * 2);
        context.fill();
      });

      const ringScale = 15 * scale;
      const ringCenter = context.createRadialGradient(centerX, centerY, 0, centerX, centerY, ringScale * 15);
      ringCenter.addColorStop(0, "rgba(255, 242, 255, 0.94)");
      ringCenter.addColorStop(0.08, "rgba(255, 89, 178, 0.82)");
      ringCenter.addColorStop(0.25, "rgba(186, 21, 126, 0.35)");
      ringCenter.addColorStop(1, "rgba(186, 21, 126, 0)");
      context.fillStyle = ringCenter;
      context.beginPath();
      context.arc(centerX, centerY + 28 * scale, ringScale * 15, 0, Math.PI * 2);
      context.fill();

      const rings = [3.7, 5.4, 7.2, 9.2, 11.6, 14.2];
      rings.forEach((radius, ringIndex) => {
        const dots = Math.floor(55 + radius * 12);
        for (let index = 0; index < dots; index += 1) {
          const angle = (Math.PI * 2 * index) / dots + dt * (0.075 + ringIndex * 0.007) + ringIndex * 0.82;
          const jitter = (Math.sin(index * 7.3 + ringIndex * 3) + Math.cos(index * 2.1)) * 0.12;
          const x = centerX + Math.cos(angle) * (radius + jitter) * ringScale;
          const y = centerY + 28 * scale + Math.sin(angle) * (radius * 0.36 + jitter) * ringScale;
          context.beginPath();
          context.fillStyle = index % 6 === 0 ? "rgba(255, 232, 248, 0.96)" : "rgba(255, 96, 176, 0.64)";
          context.arc(x, y, index % 9 === 0 ? 1.25 : 0.72, 0, Math.PI * 2);
          context.fill();
        }
      });

      const heartbeat = 0.5 + 0.5 * Math.sin(dt * 2.8);
      const heartPulse = 1 + Math.sin(dt * 2.8) * 0.042 + Math.max(0, Math.sin(dt * 1.4)) * 0.026;
      const heartSize = 78 * scale * heartPulse;
      const heartCenterY = centerY - 35 * scale;
      const heartGlow = context.createRadialGradient(centerX, heartCenterY, 0, centerX, heartCenterY, heartSize * 1.7);
      heartGlow.addColorStop(0, `rgba(255, 122, 186, ${0.14 + heartbeat * 0.13})`);
      heartGlow.addColorStop(0.45, `rgba(255, 44, 145, ${0.08 + heartbeat * 0.08})`);
      heartGlow.addColorStop(1, "rgba(255, 44, 145, 0)");
      context.fillStyle = heartGlow;
      context.fillRect(centerX - heartSize * 1.7, heartCenterY - heartSize * 1.7, heartSize * 3.4, heartSize * 3.4);
      context.save();
      context.shadowColor = "rgba(255, 70, 162, 0.82)";
      context.shadowBlur = 18 + heartbeat * 24;
      context.beginPath();
      for (let step = 0; step <= 240; step += 1) {
        const point = heartPoint((step / 240) * Math.PI * 2);
        const x = centerX + (point.x / 16) * heartSize;
        const y = heartCenterY - (point.y / 16) * heartSize;
        if (step === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.closePath();
      context.lineWidth = Math.max(1.1, 1.9 * scale);
      context.strokeStyle = "rgba(255, 190, 225, 0.62)";
      context.stroke();
      for (let index = 0; index < 1040; index += 1) {
        const t = (index * 2.399 + dt * 0.06) % (Math.PI * 2);
        const radial = Math.sqrt(((index * 29) % 1049) / 1049) * 0.95;
        const point = heartPoint(t);
        const x = centerX + (point.x / 16) * radial * heartSize;
        const y = heartCenterY - (point.y / 16) * radial * heartSize;
        context.beginPath();
        context.fillStyle = index % 12 === 0 ? "rgba(255, 255, 255, 0.96)" : "rgba(255, 177, 218, 0.86)";
        context.arc(x, y, index % 14 === 0 ? 1.45 : 0.76, 0, Math.PI * 2);
        context.fill();
      }
      context.restore();

      const labelOpacity = Math.max(0, 0.86 * (1 - zoomProgress * 1.65));
      if (labelOpacity > 0.02) {
        context.save();
        context.font = `${Math.max(9, 12 * scale)}px Georgia, serif`;
        context.fillStyle = `rgba(255, 174, 214, ${labelOpacity})`;
        context.shadowColor = "rgba(255, 58, 145, 0.9)";
        context.shadowBlur = 10;
        context.fillText("OUR STORY", centerX + 13 * ringScale, centerY - 1 * ringScale);
        context.fillText("ALWAYS", centerX - 14 * ringScale, centerY + 7 * ringScale);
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

  return [canvasRef, zoom] as const;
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

    const explode = (x: number, y: number, hue: number, count = 72) => {
      for (let index = 0; index < count; index += 1) {
        const angle = (Math.PI * 2 * index) / count + (Math.random() - 0.5) * 0.08;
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
      // Keep the fireworks layer transparent so the Love Galaxy canvas remains visible beneath it.
      context.clearRect(0, 0, width, height);

      if (active && time - lastLaunch > 820 + Math.random() * 1150) {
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
        if (rocket.y <= rocket.targetY + rocket.velocity) explode(rocket.x, rocket.y, rocket.hue, 54 + Math.floor(Math.random() * 52));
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
  const [galaxyCanvasRef, galaxyZoom] = useLoveGalaxy(stage === "greeting" || stage === "show", galaxyReplay);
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
    const source = kind === "photo"
      ? photoUrls[Math.floor(Math.random() * photoUrls.length)]
      : BIRTHDAY_CONTENT.wishes[Math.floor(Math.random() * BIRTHDAY_CONTENT.wishes.length)];
    return {
      id: nextId(),
      kind,
      value: source,
      left: kind === "photo" ? -10 + Math.random() * 120 : -3 + Math.random() * 106,
      duration: 6 + Math.random() * 4,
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

  const startShow = async () => {
    setWishes([]);
    setBurstPhotos([]);
    setWishesClosed(false);
    setCountdown(3);
    setStage("countdown");
    setIntroVisible(true);
    setIntroFading(false);
    await startAudio();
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

  useEffect(() => {
    if (stage !== "countdown") return;
    if (countdown > 1) {
      const timer = window.setTimeout(() => setCountdown((value) => value - 1), 1000);
      return () => window.clearTimeout(timer);
    }
    const greetingTimer = window.setTimeout(() => setStage("greeting"), 1000);
    return () => window.clearTimeout(greetingTimer);
  }, [countdown, stage]);

  useEffect(() => {
    if (stage !== "greeting") return;
    const showTimer = window.setTimeout(() => {
      setStage("show");
      setIntroFading(true);
    }, 1000);
    const hideTimer = window.setTimeout(() => setIntroVisible(false), 3550);
    return () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(hideTimer);
    };
  }, [stage]);

  useEffect(() => {
    if (stage !== "show" || wishesClosed) return;
    const removeWish = (id: number, delay: number) => window.setTimeout(
      () => setWishes((current) => current.filter((wish) => wish.id !== id)),
      delay,
    );
    const scheduleWish = (kind: WishKind, delay: number) => window.setTimeout(() => {
      const item = createWish(kind);
      if (!item) return;
      setWishes((current) => [...current, item]);
      removeWish(item.id, (item.duration + 0.5) * 1000);
    }, delay);

    const initialTimers = Array.from({ length: 5 }, (_, index) => {
      const first = scheduleWish("text", index * 650);
      const maybePhoto = photoUrls.length && Math.random() < 0.35 ? scheduleWish("photo", index * 650 + 200) : 0;
      return [first, maybePhoto];
    }).flat();

    const interval = window.setInterval(() => {
      const amount = 3 + Math.floor(Math.random() * 3);
      for (let index = 0; index < amount; index += 1) {
        scheduleWish("text", index * 280);
        if (photoUrls.length && Math.random() < 0.25) scheduleWish("photo", index * 280 + 200);
      }
    }, 1200);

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
      <canvas ref={galaxyCanvasRef} className={`galaxy-canvas ${stage === "greeting" || stage === "show" ? "galaxy-visible" : ""}`} aria-label="Interactive love galaxy background; drag to explore and scroll or pinch to zoom" />
      <canvas ref={canvasRef} className="trails-canvas" aria-hidden="true" />
      <canvas className="main-canvas" aria-hidden="true" />

      {stage === "show" && (
        <>
          <div className="galaxy-title" style={{ opacity: 1 - galaxyFocus }}>For {BIRTHDAY_CONTENT.petName} ♥</div>
          <div className="galaxy-controls" style={{ opacity: 1 - galaxyFocus }}>drag to explore&nbsp;&nbsp;·&nbsp;&nbsp;pinch / scroll to zoom</div>
        </>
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
            <button onClick={toggleMusic} aria-label={isPlaying ? "Pause birthday music" : "Play birthday music"}>
              {isPlaying ? <Pause size={17} fill="currentColor" /> : <VolumeX size={17} />}
            </button>
          )}
          <button onClick={() => setGalaxyReplay((value) => value + 1)} aria-label="Replay the galaxy reveal">
            <RotateCcw size={16} />
          </button>
        </div>
      )}

      {stage === "show" && !wishesClosed && !letterVisible && (
        <button className="stop-wishes-text-btn" onClick={() => setWishesClosed(true)}>Close</button>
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
