export default function BrandLogo({ dark = false, subtitle = 'Careers', compact = false }) {
  const iconHeight = compact ? 30 : 34;

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, userSelect: 'none' }}>
      <div
        style={
          dark
            ? {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: '#ffffff',
                borderRadius: 10,
                padding: compact ? '4px 6px' : '5px 7px',
                boxShadow: '0 4px 12px -4px rgba(0, 0, 0, 0.35)',
                flexShrink: 0
              }
            : {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }
        }
      >
        <img
          src="/logo-mark.png"
          alt="Mini ATS Logo"
          style={{
            height: dark ? iconHeight - 4 : iconHeight,
            width: 'auto',
            display: 'block',
            objectFit: 'contain'
          }}
        />
      </div>
      <div style={{ lineHeight: 1.15 }}>
        <div
          style={{
            fontSize: compact ? 15 : 16.5,
            fontWeight: 700,
            letterSpacing: '-0.02em',
            color: dark ? '#f8fafc' : '#0b3b9f'
          }}
        >
          Mini{' '}
          <span style={{ fontWeight: 500, color: dark ? '#93c5fd' : '#1d4ed8' }}>ATS</span>
        </div>
        {subtitle && (
          <div
            style={{
              fontSize: 9.5,
              fontWeight: 500,
              letterSpacing: '0.09em',
              textTransform: 'uppercase',
              color: dark ? '#94a3b8' : '#64748b',
              marginTop: 1
            }}
          >
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
}
