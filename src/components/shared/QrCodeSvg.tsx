import React, { useMemo } from 'react';
import qrcode from 'qrcode-generator';

interface QrCodeSvgProps {
  value: string;
  size?: number;
  className?: string;
}

export const QrCodeSvg: React.FC<QrCodeSvgProps> = ({ value, size = 128, className = '' }) => {
  const pathData = useMemo(() => {
    try {
      const qr = qrcode(0, 'M');
      qr.addData(value || 'https://jeemkolab.sn');
      qr.make();
      const count = qr.getModuleCount();
      let d = '';
      for (let r = 0; r < count; r += 1) {
        for (let c = 0; c < count; c += 1) {
          if (qr.isDark(r, c)) {
            d += `M${c},${r}h1v1h-1z`;
          }
        }
      }
      return { d, count };
    } catch {
      return { d: '', count: 21 };
    }
  }, [value]);

  const margin = 2;
  const vb = pathData.count + margin * 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${vb} ${vb}`}
      shapeRendering="crispEdges"
      className={`rounded-lg bg-white p-1 border border-slate-200 ${className}`}
      role="img"
      aria-label={`QR code ${value}`}
    >
      <rect width={vb} height={vb} fill="#FFFFFF" />
      <g transform={`translate(${margin}, ${margin})`}>
        <path d={pathData.d} fill="#0D1520" />
      </g>
    </svg>
  );
};
