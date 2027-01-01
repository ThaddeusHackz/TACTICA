"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { pilotBundle, playerDisplayName, formatMatchClock } from "@/lib/pilot";
import { Camera, Layers, RotateCcw } from "lucide-react";

type Mode3D = "shots" | "network" | "xt";
type CameraPreset = "broadcast" | "tactical" | "goalline";

interface TacticalPitch3DProps {
  compact?: boolean;
  initialMode?: Mode3D;
}

const PITCH_L = 105;
const PITCH_W = 68;
const SCALE = 0.1;

function pitchToWorld(x: number, y: number, elev = 0): THREE.Vector3 {
  const wx = (x - PITCH_L / 2) * SCALE;
  const wz = (y - PITCH_W / 2) * SCALE;
  return new THREE.Vector3(wx, elev, wz);
}

export function TacticalPitch3D({
  compact = false,
  initialMode = "shots",
}: TacticalPitch3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [mode, setMode] = useState<Mode3D>(initialMode);
  const [preset, setPreset] = useState<CameraPreset>("broadcast");
  const [webglError, setWebglError] = useState(false);
  const [activeCaption, setActiveCaption] = useState(
    "24 verified shots (5 goals) from Metrica Sample Game 2. Home 3–2 Away (1.827 vs 1.981 xG)"
  );

  const cameraTargetRef = useRef<{ theta: number; phi: number; radius: number }>({
    theta: 0.42,
    phi: 0.68,
    radius: 11.4,
  });
  const dragRef = useRef<{ down: boolean; x: number; y: number; autoRotate: boolean }>({
    down: false,
    x: 0,
    y: 0,
    autoRotate: true,
  });

  useEffect(() => {
    if (preset === "broadcast") {
      cameraTargetRef.current = { theta: 0.42, phi: 0.68, radius: 11.4 };
    } else if (preset === "tactical") {
      cameraTargetRef.current = { theta: 0.0, phi: 0.28, radius: 12.2 };
    } else {
      cameraTargetRef.current = { theta: 1.42, phi: 0.96, radius: 8.8 };
    }
  }, [preset]);

  useEffect(() => {
    if (mode === "shots") {
      setActiveCaption(
        "24 verified shots · 5 goals highlighted in brass · 1.827 Home xG vs 1.981 Away xG"
      );
    } else if (mode === "network") {
      setActiveCaption(
        "90 real pass network corridors · Home ○ (543 complete, 86.9%) vs Away □ (421 complete, 85.9%)"
      );
    } else {
      setActiveCaption(
        "12×8 Expected Threat (xT) surface elevation · Home 4.32 xT vs Away 3.69 xT · 56.6% Field Tilt"
      );
    }
  }, [mode]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglError(true);
      return;
    }

    const width = container.clientWidth || 720;
    const height = container.clientHeight || (compact ? 340 : 480);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#0B0F14");

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);

    const ambient = new THREE.AmbientLight(0xdce8f4, 0.72);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.15);
    keyLight.position.set(7, 14, 9);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x6da7d6, 0.45);
    rimLight.position.set(-10, 6, -8);
    scene.add(rimLight);

    const plinthGeo = new THREE.BoxGeometry(PITCH_L * SCALE + 0.9, 0.24, PITCH_W * SCALE + 0.9);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x101720,
      roughness: 0.75,
      metalness: 0.35,
    });
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.y = -0.14;
    scene.add(plinth);

    const borderEdges = new THREE.EdgesGeometry(plinthGeo);
    const borderLine = new THREE.LineSegments(
      borderEdges,
      new THREE.LineBasicMaterial({ color: 0x2b3c4d })
    );
    borderLine.position.y = -0.14;
    scene.add(borderLine);

    const canvas = document.createElement("canvas");
    canvas.width = 2100;
    canvas.height = 1360;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const stripes = 14;
      const sw = canvas.width / stripes;
      for (let i = 0; i < stripes; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#133221" : "#163926";
        ctx.fillRect(i * sw, 0, sw + 1, canvas.height);
      }

      ctx.strokeStyle = "rgba(232, 238, 244, 0.05)";
      ctx.lineWidth = 2;
      for (let x = 0; x <= 12; x++) {
        const px = (x / 12) * canvas.width;
        ctx.beginPath();
        ctx.moveTo(px, 0);
        ctx.lineTo(px, canvas.height);
        ctx.stroke();
      }
      for (let y = 0; y <= 8; y++) {
        const py = (y / 8) * canvas.height;
        ctx.beginPath();
        ctx.moveTo(0, py);
        ctx.lineTo(canvas.width, py);
        ctx.stroke();
      }

      const S = 20;
      ctx.strokeStyle = "rgba(245, 241, 232, 0.78)";
      ctx.lineWidth = 5;
      ctx.strokeRect(4, 4, 105 * S - 8, 68 * S - 8);

      ctx.beginPath();
      ctx.moveTo(52.5 * S, 4);
      ctx.lineTo(52.5 * S, 68 * S - 4);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(52.5 * S, 34 * S, 9.15 * S, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "rgba(245, 241, 232, 0.9)";
      ctx.beginPath();
      ctx.arc(52.5 * S, 34 * S, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeRect(4, (34 - 20.16) * S, 16.5 * S, 40.32 * S);
      ctx.strokeRect(4, (34 - 9.16) * S, 5.5 * S, 18.32 * S);
      ctx.strokeRect((105 - 16.5) * S - 4, (34 - 20.16) * S, 16.5 * S, 40.32 * S);
      ctx.strokeRect((105 - 5.5) * S - 4, (34 - 9.16) * S, 5.5 * S, 18.32 * S);

      ctx.beginPath();
      ctx.arc(11 * S, 34 * S, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc((105 - 11) * S, 34 * S, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(11 * S, 34 * S, 9.15 * S, -0.65, 0.65);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc((105 - 11) * S, 34 * S, 9.15 * S, Math.PI - 0.65, Math.PI + 0.65);
      ctx.stroke();
    }

    const turfTexture = new THREE.CanvasTexture(canvas);
    turfTexture.anisotropy = 8;
    const turfGeo = new THREE.PlaneGeometry(PITCH_L * SCALE, PITCH_W * SCALE);
    const turfMat = new THREE.MeshStandardMaterial({
      map: turfTexture,
      roughness: 0.92,
      metalness: 0.05,
    });
    const turf = new THREE.Mesh(turfGeo, turfMat);
    turf.rotation.x = -Math.PI / 2;
    turf.position.y = 0.002;
    scene.add(turf);

    const goalMat = new THREE.LineBasicMaterial({ color: 0xf5f1e8, transparent: true, opacity: 0.85 });
    const addGoal = (isRight: boolean) => {
      const gx = isRight ? 105 : 0;
      const back = isRight ? 106.8 : -1.8;
      const y1 = 34 - 3.66;
      const y2 = 34 + 3.66;
      const h = 0.28;
      const pts = [
        pitchToWorld(gx, y1, 0), pitchToWorld(gx, y1, h),
        pitchToWorld(gx, y1, h), pitchToWorld(gx, y2, h),
        pitchToWorld(gx, y2, h), pitchToWorld(gx, y2, 0),
        pitchToWorld(gx, y1, h), pitchToWorld(back, y1, h * 0.85),
        pitchToWorld(gx, y2, h), pitchToWorld(back, y2, h * 0.85),
        pitchToWorld(back, y1, h * 0.85), pitchToWorld(back, y2, h * 0.85),
        pitchToWorld(back, y1, h * 0.85), pitchToWorld(back, y1, 0),
        pitchToWorld(back, y2, h * 0.85), pitchToWorld(back, y2, 0),
        pitchToWorld(back, y1, 0), pitchToWorld(back, y2, 0),
      ];
      const gGeo = new THREE.BufferGeometry().setFromPoints(pts);
      scene.add(new THREE.LineSegments(gGeo, goalMat));
    };
    addGoal(false);
    addGoal(true);

    const dataGroup = new THREE.Group();
    scene.add(dataGroup);

    const animatedPulses: Array<{
      mesh: THREE.Mesh;
      curve: THREE.QuadraticBezierCurve3;
      phase: number;
      speed: number;
    }> = [];

    if (mode === "shots") {
      pilotBundle.shots.forEach((shot, i) => {
        if (shot.start_x == null || shot.start_y == null) return;
        const isHome = shot.team_id === "tm_pilot_home";
        const isGoal = shot.outcome === "goal";
        const xg = Number((shot.attributes as { xg?: number })?.xg ?? 0.06);
        const start = pitchToWorld(shot.start_x, shot.start_y, 0.04);
        const ex = shot.end_x ?? (isHome ? 105 : 0);
        const ey = shot.end_y ?? 34;
        const end = pitchToWorld(Math.max(-1.2, Math.min(106.2, ex)), Math.max(0, Math.min(68, ey)), isGoal ? 0.16 : 0.08);
        const dist = start.distanceTo(end);
        const mid = start.clone().lerp(end, 0.5);
        mid.y = Math.min(1.55, 0.25 + dist * 0.24 + (isGoal ? 0.25 : 0));

        const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
        const curvePts = curve.getPoints(36);
        const color = isGoal ? 0xc8963e : isHome ? 0x22c55e : 0x3b82f6;
        const lineMat = new THREE.LineBasicMaterial({
          color,
          transparent: true,
          opacity: isGoal ? 0.98 : 0.55,
        });
        dataGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curvePts), lineMat));

        const r = Math.max(0.08, Math.min(0.28, 0.07 + xg * 0.34));
        const markerGeo = isHome
          ? new THREE.CylinderGeometry(r, r, isGoal ? 0.08 : 0.035, 24)
          : new THREE.BoxGeometry(r * 1.75, isGoal ? 0.08 : 0.035, r * 1.75);
        const markerMat = new THREE.MeshStandardMaterial({
          color,
          emissive: isGoal ? 0x8f6614 : 0x000000,
          emissiveIntensity: isGoal ? 0.6 : 0,
          roughness: 0.4,
          metalness: 0.2,
        });
        const marker = new THREE.Mesh(markerGeo, markerMat);
        marker.position.copy(start);
        dataGroup.add(marker);

        if (isGoal || xg >= 0.18) {
          const pulse = new THREE.Mesh(
            new THREE.SphereGeometry(isGoal ? 0.075 : 0.05, 16, 16),
            new THREE.MeshBasicMaterial({ color: isGoal ? 0xf5f1e8 : color })
          );
          dataGroup.add(pulse);
          animatedPulses.push({
            mesh: pulse,
            curve,
            phase: (i * 0.19) % 1,
            speed: isGoal ? 0.28 : 0.2,
          });
        }
      });
    } else if (mode === "network") {
      (["tm_pilot_home", "tm_pilot_away"] as const).forEach((tid) => {
        const net = pilotBundle.passNetworks[tid];
        if (!net) return;
        const isHome = tid === "tm_pilot_home";
        const color = isHome ? 0x22c55e : 0x3b82f6;
        const nodeMap = new Map<string, THREE.Vector3>();

        net.nodes.forEach((n) => {
          const elev = isHome ? 0.16 : 0.08;
          const pos = pitchToWorld(n.avg_x, n.avg_y, elev);
          nodeMap.set(n.player_id, pos);
          const rad = Math.max(0.09, Math.min(0.24, 0.07 + (n.touches / 120) * 0.16));
          const geo = isHome
            ? new THREE.CylinderGeometry(rad, rad, 0.09, 24)
            : new THREE.BoxGeometry(rad * 1.7, 0.09, rad * 1.7);
          const mesh = new THREE.Mesh(
            geo,
            new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.25 })
          );
          mesh.position.copy(pos);
          dataGroup.add(mesh);

          const stemGeo = new THREE.BufferGeometry().setFromPoints([
            pitchToWorld(n.avg_x, n.avg_y, 0.01),
            pos,
          ]);
          dataGroup.add(
            new THREE.Line(
              stemGeo,
              new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.35 })
            )
          );
        });

        net.edges.slice(0, 22).forEach((e, idx) => {
          const p1 = nodeMap.get(e.source);
          const p2 = nodeMap.get(e.target);
          if (!p1 || !p2) return;
          const mid = p1.clone().lerp(p2, 0.5);
          mid.y += Math.min(0.9, 0.16 + e.passes * 0.025);
          const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
          const line = new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(curve.getPoints(24)),
            new THREE.LineBasicMaterial({
              color: e.passes >= 14 ? 0xc8963e : color,
              transparent: true,
              opacity: Math.min(0.95, 0.28 + e.passes * 0.03),
            })
          );
          dataGroup.add(line);

          if (e.passes >= 14) {
            const pulse = new THREE.Mesh(
              new THREE.SphereGeometry(0.045, 12, 12),
              new THREE.MeshBasicMaterial({ color: 0xf5f1e8 })
            );
            dataGroup.add(pulse);
            animatedPulses.push({ mesh: pulse, curve, phase: (idx * 0.17) % 1, speed: 0.24 });
          }
        });
      });
    } else if (mode === "xt") {
      const homeGrid = pilotBundle.xtGrids.tm_pilot_home?.grid_12x8 || [];
      const awayGrid = pilotBundle.xtGrids.tm_pilot_away?.grid_12x8 || [];
      const cellW = (PITCH_L / 12) * SCALE;
      const cellD = (PITCH_W / 8) * SCALE;

      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 12; c++) {
          const hVal = Math.max(0, homeGrid[r]?.[c] || 0);
          const aVal = Math.max(0, awayGrid[r]?.[c] || 0);
          const net = hVal - aVal;
          const mag = Math.max(hVal, aVal);
          if (mag < 0.005) continue;
          const heightVal = Math.min(1.4, 0.05 + mag * 3.8);
          const geo = new THREE.BoxGeometry(cellW * 0.84, heightVal, cellD * 0.84);
          const col = net >= 0 ? (mag > 0.18 ? 0xc8963e : 0x22c55e) : 0x3b82f6;
          const mat = new THREE.MeshStandardMaterial({
            color: col,
            transparent: true,
            opacity: 0.72,
            roughness: 0.35,
            metalness: 0.15,
          });
          const bar = new THREE.Mesh(geo, mat);
          const cx = (c + 0.5) * (PITCH_L / 12);
          const cy = (r + 0.5) * (PITCH_W / 8);
          const pos = pitchToWorld(cx, cy, heightVal / 2 + 0.01);
          bar.position.copy(pos);
          dataGroup.add(bar);
        }
      }
    }

    const currentCam = { ...cameraTargetRef.current };
    let rafId = 0;
    const clock = new THREE.Clock();

    const onPointerDown = (e: PointerEvent) => {
      dragRef.current.down = true;
      dragRef.current.x = e.clientX;
      dragRef.current.y = e.clientY;
      dragRef.current.autoRotate = false;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragRef.current.down) return;
      const dx = e.clientX - dragRef.current.x;
      const dy = e.clientY - dragRef.current.y;
      dragRef.current.x = e.clientX;
      dragRef.current.y = e.clientY;
      cameraTargetRef.current.theta -= dx * 0.0065;
      cameraTargetRef.current.phi = Math.max(
        0.2,
        Math.min(1.22, cameraTargetRef.current.phi - dy * 0.0055)
      );
    };
    const onPointerUp = () => {
      dragRef.current.down = false;
    };

    const dom = renderer.domElement;
    dom.style.cursor = "grab";
    dom.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 720;
      const h = container.clientHeight || (compact ? 340 : 480);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);

      if (dragRef.current.autoRotate) {
        cameraTargetRef.current.theta += dt * 0.085;
      }

      currentCam.theta += (cameraTargetRef.current.theta - currentCam.theta) * 0.08;
      currentCam.phi += (cameraTargetRef.current.phi - currentCam.phi) * 0.08;
      currentCam.radius += (cameraTargetRef.current.radius - currentCam.radius) * 0.08;

      const x = currentCam.radius * Math.sin(currentCam.phi) * Math.sin(currentCam.theta);
      const y = currentCam.radius * Math.cos(currentCam.phi);
      const z = currentCam.radius * Math.sin(currentCam.phi) * Math.cos(currentCam.theta);
      // Pull back on narrow panels so both goals stay in view.
      const fit = Math.max(1, 1.75 / camera.aspect);
      camera.position.set(x * fit, y * fit, z * fit);
      camera.lookAt(0, 0.1, 0);

      animatedPulses.forEach((p) => {
        p.phase = (p.phase + dt * p.speed) % 1;
        const pt = p.curve.getPoint(p.phase);
        p.mesh.position.copy(pt);
      });

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      dom.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
    };
  }, [mode, compact]);

  const goals = pilotBundle.shots.filter((s) => s.outcome === "goal");

  return (
    <div className="relative overflow-hidden rounded-xl border border-border bg-canvas">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface/90 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <span className="h-2 w-2 rounded-full bg-emeraldAccent" />
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-parchment">
            3D Pitch Engine &middot; 105&times;68m
          </span>
          <span className="hidden font-mono text-[11px] text-muted sm:inline">
            METRICA SAMPLE #2 (HOME 3&ndash;2 AWAY)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ["shots", "Shot Arcs"],
              ["network", "Pass Network"],
              ["xt", "xT Surface"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMode(id)}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 font-mono text-[11px] transition-colors ${
                mode === id
                  ? "bg-parchment font-semibold text-charcoal"
                  : "border border-border bg-canvas text-muted hover:text-ink"
              }`}
            >
              <Layers className="h-3 w-3" />
              {label}
            </button>
          ))}

          <span className="mx-1 hidden h-4 w-px bg-border sm:inline-block" />

          {(
            [
              ["broadcast", "Broadcast"],
              ["tactical", "High"],
              ["goalline", "Goal-Line"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setPreset(id);
                dragRef.current.autoRotate = false;
              }}
              className={`hidden items-center gap-1 rounded px-2 py-1 font-mono text-[10px] transition-colors sm:inline-flex ${
                preset === id
                  ? "border border-brass/70 bg-surfaceAlt text-brass"
                  : "border border-border bg-canvas text-muted hover:text-ink"
              }`}
            >
              <Camera className="h-2.5 w-2.5" />
              {label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => {
              dragRef.current.autoRotate = true;
              setPreset("broadcast");
            }}
            className="inline-flex items-center rounded border border-border bg-canvas p-1 text-muted hover:text-ink"
            title="Reset 3D orbit"
            aria-label="Reset 3D orbit"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        </div>
      </div>

      <div className={`relative w-full ${compact ? "h-[340px]" : "h-[430px] sm:h-[490px]"}`}>
        {webglError ? (
          <div className="flex h-full flex-col items-center justify-center bg-surface p-6 text-center">
            <p className="font-mono text-xs text-parchment">
              WebGL context unavailable in this browser. Interactive 2D vector telemetry active on /demo.
            </p>
          </div>
        ) : (
          <div ref={mountRef} className="h-full w-full" aria-label="Interactive 3D Football Tactical Pitch" />
        )}

        <div className="pointer-events-none absolute bottom-3 right-3 rounded border border-border/80 bg-canvas/80 px-2.5 py-1 font-mono text-[10px] text-muted backdrop-blur">
          Drag to orbit &middot; Real 1,941-event coordinates
        </div>
      </div>

      <div className="flex flex-col justify-between gap-2 border-t border-border bg-surface/95 px-4 py-2.5 sm:flex-row sm:items-center">
        <p className="font-mono text-[11px] text-ink">{activeCaption}</p>
        <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
          {goals.map((g) => (
            <span
              key={g.id}
              className="rounded border border-brass/40 bg-canvas px-2 py-0.5 text-brass"
            >
              {formatMatchClock(g.ts_ms)} &middot; {playerDisplayName(g.player_id)}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
