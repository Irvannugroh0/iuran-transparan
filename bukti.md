# Bukti testnet IuranTransparan

Status per 28 Des 2026 16:34 WIB: **3 pembayaran iuran bermemo sudah terkirim dan sukses di Stellar testnet.** Dashboard mode live membaca ledger yang sama dan menampilkan **75 XLM terkumpul, 3/5 anggota lunas, 60%** (lihat `screenshot-mode-live.png`).

Semua ini testnet: XLM-nya dari friendbot, tidak bernilai uang asli. Akun yang dipakai burner testnet baru, bukan wallet siapa pun.

## Alamat

- Akun grup: `GD5AFLZZYN4KKKZFD2KF3JLV2R5L5JFPVE6ZEAUL3POUYYUMYWWMHF4L`
- Akun pembayar contoh: `GBGKYX35XCOTCT2GIURVXLKZIFI52VDANBIK5JX4VOXDC6CLOKZGOW6S`
- Explorer akun grup: https://stellar.expert/explorer/testnet/account/GD5AFLZZYN4KKKZFD2KF3JLV2R5L5JFPVE6ZEAUL3POUYYUMYWWMHF4L

## Transaksi pembayaran iuran (25 XLM testnet per anggota)

| Kode memo | Hash | Ledger | Explorer |
|---|---|---|---|
| `BUDI-01` | `227110f6b03ea4eb176b200261df517ba5f4ba4a5a11cfa1dec2dbfe9207f897` | 6485353 | https://stellar.expert/explorer/testnet/tx/227110f6b03ea4eb176b200261df517ba5f4ba4a5a11cfa1dec2dbfe9207f897 |
| `SITI-02` | `c085b7a1500308abeffc723dbf8806fa1e68eb0bcc90e2501d86a2968edcf4a1` | 6485355 | https://stellar.expert/explorer/testnet/tx/c085b7a1500308abeffc723dbf8806fa1e68eb0bcc90e2501d86a2968edcf4a1 |
| `AGUS-03` | `8df7cfa091e0ce695fb8cb34c18b04874ac20a032c83e0e0a0a359a08e2e7edf` | 6485357 | https://stellar.expert/explorer/testnet/tx/8df7cfa091e0ce695fb8cb34c18b04874ac20a032c83e0e0a0a359a08e2e7edf |

Dua anggota lain (`DEWI-04`, `RINA-05`) sengaja belum bayar, supaya status "belum bayar" ikut terlihat di dashboard.

Pendanaan awal akun grup dari friendbot: `8cfb0087040f7a74e4eef1564706de8e47e5fac11e4d046055d5ddec46c19d88` (28 Des 2026 08:08 WIB). Saldo akun grup setelah iuran masuk: 10.075 XLM testnet (10.000 dari friendbot + 75 iuran). Dashboard hanya menghitung pembayaran bermemo kode anggota, jadi dana friendbot tidak menggelembungkan total iuran.

## Verifikasi yang sudah jalan

- Tiap hash di atas dicek ulang ke `GET https://horizon-testnet.stellar.org/transactions/<hash>` → `successful: true`, memo sesuai kode anggota.
- Logika dashboard (gabung endpoint `payments` + `transactions`/memo, sama persis dengan `index.html`) dijalankan terhadap Horizon live → BUDI-01/SITI-02/AGUS-03 masing-masing 25 XLM, total 75, lunas 3/5, 60%.
- Screenshot mode live diambil dari dashboard yang membaca data Horizon saat itu juga (di sandbox pengembangan, fetch browser ke Horizon harus lewat relay lokal karena proxy; data yang dirender tetap data live Horizon testnet, bukan data contoh). Di browser biasa, dashboard mengambil data langsung dari `horizon-testnet.stellar.org`.
- Mode contoh `?demo=1` tetap ada dan selalu berlabel jelas di layar; itu bukan bukti.

## Ulangi sendiri

```bash
npm install
node scripts/buat-bukti-testnet.mjs
```

Script membuat 2 akun burner testnet baru (atau melanjutkan yang sudah ada di `hidden/keys.json`, chmod 600, tidak pernah dicetak, sudah masuk `.gitignore`), mendanainya lewat friendbot, lalu mengirim 3 pembayaran bermemo. Idempotent: pembayaran yang sudah tercatat tidak diulang.
