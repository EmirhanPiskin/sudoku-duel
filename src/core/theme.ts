/** Görünüm temaları — DB'deki users.theme CHECK listesiyle aynı tutulmalı (008_theme.sql). */
export const THEMES = ['classic', 'rose'] as const;
export type Theme = (typeof THEMES)[number];

export const THEME_LABEL_TR: Record<Theme, string> = {
  classic: 'Klasik',
  rose: 'Günkurusu',
};

/** Giriş ekranı (oturum yokken) son kullanılan temayı bu çerezden okur — httpOnly değil, gizli bilgi değil. */
export const THEME_COOKIE = 'sd_theme';

/** Oturum ve çerez yokken (ilk ziyaret, giriş ekranı) kullanılan tema — DB varsayılanıyla aynı (009). */
export const DEFAULT_THEME: Theme = 'rose';

export const isTheme = (v: unknown): v is Theme => typeof v === 'string' && (THEMES as readonly string[]).includes(v);
