import React, { useEffect, useRef } from 'react';
import {
  BARABANKA_ROAD_SAMPLES,
  DISCOVERABLE_LANDMARKS,
  KAPILASH_HILL,
  ODISHA_ROADS,
} from '../game/odishaData';
import type { HudSnapshot } from '../game/types';

interface MinimapCanvasProps {
  hud: HudSnapshot;
  onOpenFullMap: () => void;
}

export const MinimapCanvas: React.FC<MinimapCanvasProps> = ({ hud, onOpenFullMap }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 152;
    const half = size / 2;
    const viewRange = 135; // world meters visible in radius
    const scale = half / viewRange;

    ctx.clearRect(0, 0, size, size);

    // Clean dark cartographic land fill
    ctx.fillStyle = '#181c22';
    ctx.fillRect(0, 0, size, size);

    const toMap = (wx: number, wz: number): [number, number] => [
      half + (wx - hud.playerX) * scale,
      half + (wz - hud.playerZ) * scale,
    ];

    // Bay of Bengal (East coast water)
    ctx.fillStyle = '#0f3647';
    const [coastX] = toMap(160, 0);
    if (coastX < size) {
      ctx.fillRect(Math.max(0, coastX), 0, size - Math.max(0, coastX), size);
    }

    // Chilika Lake basin
    const [cx, cz] = toMap(-108, 128);
    ctx.beginPath();
    ctx.ellipse(cx, cz, 40 * scale, 36 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Mahanadi River ribbon
    ctx.strokeStyle = '#12465c';
    ctx.lineWidth = Math.max(4, 18 * scale);
    ctx.beginPath();
    const [r1x, r1y] = toMap(-150, -82);
    const [r2x, r2y] = toMap(170, -82);
    ctx.moveTo(r1x, r1y);
    ctx.lineTo(r2x, r2y);
    ctx.stroke();

    // Odisha Road Network
    ctx.strokeStyle = '#525866';
    ctx.lineCap = 'round';
    ODISHA_ROADS.forEach((road) => {
      const [ax, ay] = toMap(road.from.x, road.from.z);
      const [bx, by] = toMap(road.to.x, road.to.z);
      ctx.lineWidth = road.isHighway ? 3.5 : 2.1;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
    });

    // Kapilash Hill contour & Barabanka 12-Circle Ghat Road Spiral
    const [kx, kz] = toMap(KAPILASH_HILL.x, KAPILASH_HILL.z);
    if (kx > -45 && kx < size + 45 && kz > -45 && kz < size + 45) {
      ctx.fillStyle = 'rgba(46, 76, 48, 0.55)';
      ctx.beginPath();
      ctx.arc(kx, kz, KAPILASH_HILL.baseRadius * scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 1.9;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      BARABANKA_ROAD_SAMPLES.forEach((pt, idx) => {
        const [bx, by] = toMap(pt.x, pt.z);
        if (idx === 0) ctx.moveTo(bx, by);
        else ctx.lineTo(bx, by);
      });
      ctx.stroke();
    }

    // GPS Route Line
    if (hud.gpsTarget) {
      const [tx, ty] = toMap(hud.gpsTarget.x, hud.gpsTarget.z);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(half, half);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.setLineDash([]);

      // Target beacon dot (clamped to rim if off-screen)
      const dx = tx - half;
      const dy = ty - half;
      const dist = Math.hypot(dx, dy);
      const clampedX = dist > half - 8 ? half + (dx / dist) * (half - 8) : tx;
      const clampedY = dist > half - 8 ? half + (dy / dist) * (half - 8) : ty;
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(clampedX, clampedY, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#090b0f';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Landmark pins
    DISCOVERABLE_LANDMARKS.forEach((lm) => {
      const [lx, ly] = toMap(lm.x, lm.z);
      if (lx < -4 || lx > size + 4 || ly < -4 || ly > size + 4) return;
      ctx.fillStyle = lm.color;
      ctx.beginPath();
      ctx.arc(lx, ly, 3.0, 0, Math.PI * 2);
      ctx.fill();
    });

    // Police PCR blips (flashing when wanted)
    hud.policePositions.forEach((p) => {
      const [px, py] = toMap(p.x, p.z);
      if (px < 0 || px > size || py < 0 || py > size) return;
      ctx.fillStyle = hud.wantedLevel > 0 ? '#ef4444' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(px, py, hud.wantedLevel > 0 ? 4 : 2.6, 0, Math.PI * 2);
      ctx.fill();
    });

    // Player Directional Arrow at Center
    ctx.save();
    ctx.translate(half, half);
    ctx.rotate(-hud.playerHeading + Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#090b0f';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.lineTo(4.8, 5);
    ctx.lineTo(0, 2.2);
    ctx.lineTo(-4.8, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }, [hud]);

  return (
    <button
      type="button"
      tabIndex={-1}
      onClick={(e) => {
        e.currentTarget.blur();
        onOpenFullMap();
      }}
      aria-label="Open Odisha Full Map and GPS"
      className="relative block w-[156px] h-[112px] rounded-sm border border-white/20 bg-[#12151b]/90 shadow-[0_6px_18px_rgba(0,0,0,0.55)] overflow-hidden cursor-pointer group"
    >
      <canvas ref={canvasRef} width={152} height={152} className="block w-full h-full object-cover" />
      <span className="absolute top-1 left-1.5 text-[10px] font-hud font-semibold text-white/80 hud-text-shadow">
        N
      </span>
      <span className="absolute bottom-1 right-1.5 text-[10px] font-hud font-medium text-white/70 hud-text-shadow group-hover:text-white">
        M
      </span>
    </button>
  );
};
