# Story admin Maddayat Recond

Halaman `/story/` disediakan untuk deployment yang menyokong Cloudflare Pages Functions. Pemilik boleh pilih stok dan muat turun gambar Story 1080 × 1920. Parameter pilihan `?unit=EW+715` membuka stok tertentu.

## Akses

1. Sahkan hosting domain menjalankan Pages Functions dan sumber `/stock.json` serta `/covers.json` tersedia melalui `env.ASSETS`.
2. Buat aplikasi Cloudflare Access untuk domain dan laluan `/story` serta turunannya. Benarkan e-mel pemilik sahaja dengan kaedah login yang disokong, contohnya One-time PIN.
3. Tetapkan pembolehubah server `STORY_ACCESS_ISSUER`, `STORY_ACCESS_AUDIENCE` dan `STORY_ADMIN_EMAIL` pada deployment. Ambil issuer daripada domain pasukan Cloudflare Access dan audience daripada aplikasi Access yang sama. Simpan alamat e-mel dalam pembolehubah server.
4. Sebelum beri link kepada pemilik, buka laluan tanpa login dan sahkan skrin login muncul atau akses ditolak. Login sebagai pemilik, pilih stok dengan gambar, muat turun PNG dan periksa gambar, nombor stok dan kiraan. Sahkan e-mel lain ditolak. Gunakan browser telefon pemilik untuk ujian muat turun.

Endpoint menolak permintaan apabila konfigurasi atau JWT yang sah tiada, dan respons ditanda `private, no-store`. Kod eksport hanya dihantar selepas JWT diperiksa.
