/**
 * Web Push için VAPID anahtar çifti üretir ve .env.local'e ekler (yoksa).
 * Anahtar değişirse mevcut abonelikler geçersiz olur — bu yüzden var olan anahtarın üzerine yazmaz.
 *
 * Çalıştırma: npm run push:keys   (sonra dev sunucusunu yeniden başlatın)
 */
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { generateVAPIDKeys } from 'web-push';

const file = join(import.meta.dirname, '..', '.env.local');
const current = existsSync(file) ? readFileSync(file, 'utf8') : '';
if (/^VAPID_PUBLIC_KEY=/m.test(current)) {
  console.log('.env.local içinde VAPID anahtarları zaten var — dokunulmadı.');
  process.exit(0);
}
const { publicKey, privateKey } = generateVAPIDKeys();
appendFileSync(
  file,
  `${current.endsWith('\n') || !current ? '' : '\n'}
# Web Push (VAPID) — npm run push:keys üretti; değiştirirseniz abonelikler geçersiz olur
VAPID_PUBLIC_KEY=${publicKey}
VAPID_PRIVATE_KEY=${privateKey}
# Push servisleri sorun olursa ulaşmak için iletişim adresi (mailto: ya da https:)
VAPID_SUBJECT=mailto:sudoku-duel@example.invalid
`,
);
console.log('VAPID anahtarları .env.local dosyasına eklendi. Dev sunucusunu yeniden başlatın.');
