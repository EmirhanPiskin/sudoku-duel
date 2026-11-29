/**
 * Uygulama ikonu (ImageResponse JSX — Satori: yalnızca flex düzen).
 * Mavi zemin, 3×3 beyaz kutu, ortada turuncu kutu: ben (mavi) vs rakip (turuncu).
 * Zemin kenara kadar dolu (iOS köşeleri kendisi yuvarlar); desen ortadaki %60'ta — Android
 * "maskable" güvenli alanı (%80) içinde kalsın.
 */
export function IconArt({ size }: { size: number }) {
  const board = Math.round(size * 0.6);
  const gap = Math.max(1, Math.round(size * 0.035));
  const tile = (board - gap * 2) / 3;
  const radius = Math.max(1, Math.round(tile * 0.18));
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#2f5fd0',
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', width: board, height: board, gap }}>
        {Array.from({ length: 9 }, (_, i) => (
          <div
            key={i}
            style={{ width: tile, height: tile, borderRadius: radius, background: i === 4 ? '#f28a4b' : '#ffffff' }}
          />
        ))}
      </div>
    </div>
  );
}
