import React, { useState } from 'react';

export default function BrandLogo({ logoUrl = '/logo.jpg', brandName = 'Fluent Personality', height = 44 }) {
  const [failed, setFailed] = useState(false);

  if (failed || !logoUrl) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div className="brand-logo-fallback" style={{ width: height, height }}>
          FP
        </div>
        <div style={{ lineHeight: 1.1 }}>
          <div style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--navy)' }}>{brandName}</div>
          <div style={{ fontSize: '0.68rem', color: 'var(--amber-hover)', fontWeight: 700 }}>
            Think Better, Speak Better
          </div>
        </div>
      </div>
    );
  }

  return (
    <img
      src={logoUrl}
      alt={brandName}
      className="brand-logo-img"
      style={{ height: `${height}px` }}
      onError={() => setFailed(true)}
    />
  );
}
