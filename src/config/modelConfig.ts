export type NormalizationMode = 'minus-one-to-one' | 'zero-to-one' | 'none';

export type ModelFormat = 'layers' | 'graph';

export interface ModelConfig {
  /** Path ke file model.json di folder public/ (relatif terhadap root web). */
  readonly modelPath: string;
  /** Format model TensorFlow.js: 'layers' (tf.loadLayersModel) atau 'graph' (tf.loadGraphModel). */
  readonly modelFormat: ModelFormat;
  /** Daftar nama kelas berurutan sesuai indeks output model. */
  readonly classes: readonly string[];
  /** Ukuran input gambar yang diharapkan model (lebar x tinggi dalam piksel). */
  readonly inputSize: {
    readonly width: number;
    readonly height: number;
  };
  /** Metode normalisasi piksel yang harus sama persis dengan saat pelatihan. */
  readonly normalization: NormalizationMode;
  /** Ambang batas confidence default sebelum dianggap "tidak yakin". */
  readonly defaultConfidenceThreshold: number;
  /** Akurasi yang dilaporkan pada data uji (isi sesuai hasil evaluasi model Anda, atau null jika belum diisi). */
  readonly reportedTestAccuracy: string | null;
}

/**
 * Konfigurasi tunggal model Pilahin.
 * Ubah file ini saja jika ingin mengganti path model, daftar kelas, atau pra-pemrosesan.
 */
export const MODEL_CONFIG: ModelConfig = {
  modelPath: '/model/model.json',
  modelFormat: 'layers',
  classes: ['Organik', 'Anorganik'],
  inputSize: {
    width: 224,
    height: 224,
  },
  normalization: 'minus-one-to-one',
  defaultConfidenceThreshold: 0.65,
  reportedTestAccuracy: null,
} as const;
