import { ImageResponse } from 'next/og';

// Aperçu de partage par défaut (pages sans image propre) : 1200×630, aux couleurs d'Ignite
export const alt = 'Ignite: online courses, career tracks and coding labs';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '80px',
          background: 'linear-gradient(135deg, #0f172a 0%, #4f3fd6 100%)',
          color: 'white',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 24, fontSize: 64, fontWeight: 800 }}>
          <div
            style={{
              width: 96,
              height: 96,
              borderRadius: 48,
              background: 'white',
              color: '#0f172a',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 60,
            }}
          >
            ⚡
          </div>
          IGNITE
        </div>
        <div style={{ marginTop: 48, fontSize: 56, fontWeight: 700, lineHeight: 1.15, maxWidth: 950 }}>
          Build skills through learning and hands-on practice.
        </div>
        <div style={{ marginTop: 28, fontSize: 30, opacity: 0.85 }}>
          Online courses · Career tracks · Coding labs
        </div>
      </div>
    ),
    size,
  );
}
