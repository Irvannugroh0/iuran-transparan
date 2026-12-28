// Buat bukti jalan IuranTransparan di Stellar TESTNET.
// - Membuat 2 akun burner testnet BARU (grup + pembayar contoh), atau melanjutkan
//   akun yang sudah ada di hidden/keys.json kalau script dijalankan lagi.
// - Secret key hanya ditulis ke hidden/keys.json (chmod 600), tidak pernah dicetak.
// - Fund via friendbot testnet bila belum ada, lalu kirim pembayaran XLM testnet
//   dengan memo kode anggota. Pembayaran yang sudah tercatat tidak diulang.
// Uang asli: NOL. Ini testnet saja.
import { Keypair, Account, TransactionBuilder, Networks, Operation, Asset, Memo, BASE_FEE } from "@stellar/stellar-sdk";
import { writeFileSync, readFileSync, mkdirSync, chmodSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const hiddenDir = join(root, "hidden");
const keysPath = join(hiddenDir, "keys.json");
const buktiPath = join(root, "bukti.json");
const HORIZON = "https://horizon-testnet.stellar.org";

let grup, pembayar;
if (existsSync(keysPath)) {
  const k = JSON.parse(readFileSync(keysPath, "utf8"));
  grup = Keypair.fromSecret(k.grup.secret);
  pembayar = Keypair.fromSecret(k.pembayar.secret);
  console.log("Melanjutkan akun burner yang sudah ada di hidden/keys.json.");
} else {
  grup = Keypair.random();
  pembayar = Keypair.random();
  mkdirSync(hiddenDir, { recursive: true });
  writeFileSync(keysPath, JSON.stringify({
    catatan: "Burner TESTNET khusus prototipe IuranTransparan. Bukan wallet siapa pun. Jangan commit file ini.",
    grup: { publicKey: grup.publicKey(), secret: grup.secret() },
    pembayar: { publicKey: pembayar.publicKey(), secret: pembayar.secret() },
  }, null, 2), { mode: 0o600 });
  chmodSync(keysPath, 0o600);
}
console.log("Akun grup    :", grup.publicKey());
console.log("Akun pembayar:", pembayar.publicKey());

async function akunAda(pub) {
  const res = await fetch(`${HORIZON}/accounts/${pub}`);
  return res.ok;
}

async function friendbot(pub, label) {
  if (await akunAda(pub)) { console.log(`${label}: sudah terdanai di testnet`); return; }
  const res = await fetch(`https://friendbot.stellar.org/?addr=${encodeURIComponent(pub)}`);
  const body = await res.text();
  if (!res.ok) throw new Error(`friendbot ${label} gagal HTTP ${res.status}: ${body.slice(0, 300)}`);
  console.log(`friendbot ${label}: OK`);
}

await friendbot(grup.publicKey(), "grup");
await friendbot(pembayar.publicKey(), "pembayar");


// Horizon diakses pakai fetch biasa (bukan Horizon.Server) supaya jalan di
// lingkungan dengan proxy dan tetap tanpa dependensi tambahan.
async function muatAkun(pub) {
  const res = await fetch(`${HORIZON}/accounts/${pub}`);
  if (!res.ok) throw new Error(`Horizon account HTTP ${res.status}`);
  const j = await res.json();
  return { account: new Account(pub, j.sequence), balances: j.balances };
}

async function submitTx(tx) {
  const xdr = tx.toXDR();
  try {
    const body = new URLSearchParams({ tx: xdr });
    const res = await fetch(`${HORIZON}/transactions`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`submit HTTP ${res.status}: ${JSON.stringify(j).slice(0, 400)}`);
    return j;
  } catch (e) {
    // Fallback curl: di sebagian lingkungan proxy, POST fetch ditutup socket-nya
    // padahal curl ke endpoint yang sama jalan. XDR yang dikirim sudah tertanda
    // tangan dan aman dipublikasikan; secret tidak pernah keluar dari proses ini.
    if (!/fetch failed|socket/i.test(e.message)) throw e;
    const { execFile } = await import("node:child_process");
    const { promisify } = await import("node:util");
    const run = promisify(execFile);
    const { stdout } = await run("curl", [
      "-sS", "-X", "POST",
      "--data-urlencode", `tx=${xdr}`,
      `${HORIZON}/transactions`,
    ], { timeout: 60000 });
    const j = JSON.parse(stdout);
    if (!j.hash) throw new Error(`submit curl gagal: ${stdout.slice(0, 400)}`);
    return j;
  }
}

// Memo yang sudah tercatat di akun grup (supaya tidak dobel bayar).
async function memoTercatat() {
  const res = await fetch(`${HORIZON}/accounts/${grup.publicKey()}/transactions?limit=200&order=asc`);
  if (!res.ok) throw new Error(`Horizon transactions HTTP ${res.status}`);
  const data = await res.json();
  const map = new Map();
  for (const tx of data._embedded.records) {
    if (tx.successful && tx.memo_type === "text" && tx.memo) map.set(tx.memo, tx);
  }
  return map;
}

// 3 anggota bayar lunas 25 XLM testnet; 2 anggota lain sengaja belum (lihat dashboard).
const pembayaran = [
  { kode: "BUDI-01", nama: "Budi Santoso", jumlah: "25" },
  { kode: "SITI-02", nama: "Siti Rahayu", jumlah: "25" },
  { kode: "AGUS-03", nama: "Agus Wijaya", jumlah: "25" },
];

const tercatat = await memoTercatat();
const hasil = [];
for (const p of pembayaran) {
  const lama = tercatat.get(p.kode);
  if (lama) {
    console.log(`${p.kode}: sudah tercatat, hash ${lama.hash}`);
    hasil.push({ ...p, hash: lama.hash, ledger: lama.ledger });
    continue;
  }
  let percobaan = 0;
  while (true) {
    try {
      const { account: akun } = await muatAkun(pembayar.publicKey());
      const tx = new TransactionBuilder(akun, { fee: BASE_FEE, networkPassphrase: Networks.TESTNET })
        .addOperation(Operation.payment({
          destination: grup.publicKey(),
          asset: Asset.native(),
          amount: p.jumlah,
        }))
        .addMemo(Memo.text(p.kode))
        .setTimeout(120)
        .build();
      tx.sign(pembayar);
      const res = await submitTx(tx);
      console.log(`bayar ${p.kode} ${p.jumlah} XLM -> hash ${res.hash} ledger ${res.ledger}`);
      hasil.push({ ...p, hash: res.hash, ledger: res.ledger });
      break;
    } catch (e) {
      percobaan++;
      // Sebelum retry, cek dulu apakah tx sebenarnya sudah masuk ledger.
      const cek = await memoTercatat().catch(() => new Map());
      const masuk = cek.get(p.kode);
      if (masuk) {
        console.log(`${p.kode}: ternyata sudah masuk, hash ${masuk.hash}`);
        hasil.push({ ...p, hash: masuk.hash, ledger: masuk.ledger });
        break;
      }
      if (percobaan >= 4) throw e;
      console.log(`${p.kode}: percobaan ${percobaan} gagal (${e.message}), coba lagi...`);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

const { balances } = await muatAkun(grup.publicKey());
const saldo = balances.find((b) => b.asset_type === "native")?.balance;

const bukti = {
  jaringan: "Stellar testnet",
  dibuat: new Date().toISOString(),
  alamatGrup: grup.publicKey(),
  alamatPembayarContoh: pembayar.publicKey(),
  iuranPerAnggotaXLM: 25,
  pembayaran: hasil,
  totalIuranTerkumpulXLM: hasil.reduce((s, p) => s + Number(p.jumlah), 0),
  saldoAkunGrupXLM: saldo,
  catatan: "Saldo akun grup termasuk 10.000 XLM testnet dari friendbot. Total iuran dihitung dari pembayaran bermemo kode anggota saja.",
};
writeFileSync(buktiPath, JSON.stringify(bukti, null, 2) + "\n");
console.log(JSON.stringify(bukti, null, 2));
