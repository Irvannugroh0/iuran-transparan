# IuranTransparan 🧾

**Transparent community dues on Stellar.** A treasurer (arisan, foundation,
community fund) creates one Stellar account for the group; every member gets a
personal **memo code** (e.g. `BUDI-01`) and pays their dues to the group
address with that memo. This dashboard reads Horizon live and shows who has
paid, who hasn't, and how much has been collected — with a per-member proof
link. Anyone can verify; the treasurer cannot invent the records.

Dashboard iuran komunitas yang transparan di atas **Stellar testnet**:
bendahara arisan/yayasan/patungan tidak lagi jadi satu-satunya pemegang
catatan. Pembayaran dicatat di jaringan publik, dashboard membacanya langsung.

> ⚠️ **Testnet only.** All XLM here is testnet XLM from friendbot, worth no
> real money. Do not send mainnet funds to the example addresses.

![Dashboard mode live — 75 XLM terkumpul, 3/5 lunas](screenshot-mode-live.svg)

## How to run

No build step, no API key, no environment variables. One command:

```bash
python3 -m http.server 8765
# open http://127.0.0.1:8765/index.html
```

- **Live mode (default):** reads real data from
  `horizon-testnet.stellar.org` for the example group account below.
- **Demo mode:** add `?demo=1` to see the UI with sample data (always clearly
  labelled on screen — it is not proof of anything).
- **Your own group:** add `?group=G...` with your group account address, and
  edit the member list + dues amount in the config block at the top of the
  `<script>` in `index.html`.

To reproduce the on-chain proof from scratch (creates fresh testnet burner
accounts, funds them via friendbot, sends 3 memo-tagged dues payments;
idempotent, secrets stay local in `hidden/keys.json`, chmod 600, gitignored,
never printed):

```bash
npm install
node scripts/buat-bukti-testnet.mjs
```

## How it works

1. The treasurer creates one Stellar account for the dues group.
2. Each member gets a memo code, e.g. `BUDI-01`.
3. Members pay dues (example here: 25 testnet XLM) to the group address with
   their memo code.
4. The dashboard joins two Horizon endpoints — `payments` for amounts,
   `transactions` for memos — and renders paid/unpaid status, totals, a
   progress bar, and a stellar.expert proof link per payment.

Payments without a member memo code are not counted as dues, so the initial
friendbot funding never inflates the collected total.

## Proof it runs on Stellar testnet

- Group account: `GD5AFLZZYN4KKKZFD2KF3JLV2R5L5JFPVE6ZEAUL3POUYYUMYWWMHF4L`
- Example payer account: `GBGKYX35XCOTCT2GIURVXLKZIFI52VDANBIK5JX4VOXDC6CLOKZGOW6S`
- Dues payments (25 testnet XLM each, all successful):
  - `BUDI-01` — `227110f6b03ea4eb176b200261df517ba5f4ba4a5a11cfa1dec2dbfe9207f897`
  - `SITI-02` — `c085b7a1500308abeffc723dbf8806fa1e68eb0bcc90e2501d86a2968edcf4a1`
  - `AGUS-03` — `8df7cfa091e0ce695fb8cb34c18b04874ac20a032c83e0e0a0a359a08e2e7edf`
- Verify: https://stellar.expert/explorer/testnet/account/GD5AFLZZYN4KKKZFD2KF3JLV2R5L5JFPVE6ZEAUL3POUYYUMYWWMHF4L
- Full details: [`bukti.md`](bukti.md) / [`bukti.json`](bukti.json)

Two members (`DEWI-04`, `RINA-05`) deliberately have not paid yet, so the
"unpaid" state is visible in the dashboard too.

## Who it is for

Indonesian communities whose dues still live in a treasurer's notebook or
spreadsheet: arisan groups, foundation/majelis funds, class funds, RT
(neighbourhood) dues, team cash. The problem is everyday and real — members
must simply trust one person's records. The fix needs no server and no
complicated app: one group address plus a memo code per member, with the data
living on a public network.

## Project structure

```
index.html                        static dashboard (HTML/CSS/JS, no build)
scripts/buat-bukti-testnet.mjs    create burner accounts + send testnet dues payments
bukti.md / bukti.json             testnet addresses, hashes, verification status
screenshot-mode-live.svg          dashboard reading live testnet data
screenshot-mode-contoh.png        dashboard in labelled demo mode
```

## Honest status / limitations

- Hackathon prototype; **not for real money yet** (testnet only).
- No login or group management yet — the member list is config in
  `index.html`.
- One shared example payer account sent the three proof payments; in real use
  each member pays from their own wallet.
- Horizon endpoint is the public `https://horizon-testnet.stellar.org`
  (no API key).

## License

MIT — see [`LICENSE`](LICENSE).
