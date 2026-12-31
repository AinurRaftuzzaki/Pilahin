import { MODEL_CONFIG } from '../config/modelConfig';
import type { BackendName } from '../ml/types';

interface InfoPageProps {
  backend: BackendName | null;
}

export function InfoPage({ backend }: InfoPageProps) {
  return (
    <section
      id="panel-info"
      role="tabpanel"
      aria-labelledby="tab-info"
      className="space-y-4 text-sm text-slate-300"
    >
      <article className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-2.5">
        <h2 className="text-base font-semibold text-slate-100">
          Cara Kerja Model
        </h2>
        <p className="text-xs leading-relaxed text-slate-300">
          Pilahin menjalankan model klasifikasi gambar TensorFlow.js langsung di
          browser Anda menggunakan backend akselerasi perangkat keras ({backend ?? 'WebGL/WASM/CPU'}).
          Setiap frame atau foto diubah ukurannya ke{' '}
          <code className="text-emerald-300">
            {MODEL_CONFIG.inputSize.width}×{MODEL_CONFIG.inputSize.height}
          </code>{' '}
          piksel, dinormalisasi ke rentang <code className="text-emerald-300">[-1, 1]</code>,
          lalu diprediksi ke kelas{' '}
          <code className="text-emerald-300">{MODEL_CONFIG.classes.join(', ')}</code>.
        </p>
      </article>

      <article className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-2">
        <h2 className="text-base font-semibold text-slate-100">
          Akurasi pada Data Uji
        </h2>
        <p className="text-xs leading-relaxed text-slate-300">
          {MODEL_CONFIG.reportedTestAccuracy ? (
            <>
              Akurasi evaluasi yang dilaporkan:{' '}
              <strong className="text-emerald-300">
                {MODEL_CONFIG.reportedTestAccuracy}
              </strong>
              .
            </>
          ) : (
            <>
              Belum ada angka akurasi uji yang diisi. Perbarui properti{' '}
              <code className="text-emerald-300">reportedTestAccuracy</code> di{' '}
              <code className="text-emerald-300">src/config/modelConfig.ts</code>{' '}
              sesuai hasil evaluasi model Anda.
            </>
          )}
        </p>
      </article>

      <article className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-2">
        <h2 className="text-base font-semibold text-slate-100">
          Keterbatasan Model
        </h2>
        <ul className="list-disc pl-4 space-y-1.5 text-xs leading-relaxed text-slate-300">
          <li>
            Model hanya mengenali kelas yang ada pada konfigurasi (
            {MODEL_CONFIG.classes.join(' dan ')}), tidak membedakan sub-jenis
            seperti B3, kertas khusus, atau jenis plastik secara spesifik.
          </li>
          <li>
            Jika confidence di bawah ambang batas, Pilahin menampilkan status{' '}
            <strong className="text-amber-300">Tidak Yakin</strong> agar tidak
            memaksakan tebakan yang keliru.
          </li>
          <li>
            Akurasi dapat menurun pada pencahayaan redup, gambar buram, latar
            belakang terlalu ramai, atau beberapa jenis sampah yang bertumpuk.
          </li>
        </ul>
      </article>

      <article className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-2">
        <h2 className="text-base font-semibold text-slate-100">
          Tips Mengambil Foto yang Baik
        </h2>
        <ul className="list-disc pl-4 space-y-1.5 text-xs leading-relaxed text-slate-300">
          <li>Pastikan pencahayaan cukup terang dan merata tanpa bayangan keras.</li>
          <li>Posisikan satu objek sampah utama di tengah bingkai kamera.</li>
          <li>Gunakan latar belakang yang sederhana dan kontras dengan objek.</li>
          <li>Tunggu kamera fokus sejenak sebelum menekan Ambil Foto.</li>
        </ul>
      </article>

      <article className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-200">
        <strong>Privasi Terjaga:</strong> Semua pemrosesan terjadi di perangkat
        Anda. Foto dan video tidak diunggah ke server mana pun.
      </article>
    </section>
  );
}
