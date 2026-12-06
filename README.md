# ESP32-WROOM-32E + HLK-LD2450 + ILI9341 2.4" + 1S Li-Ion UPS Şematiği (Rev 3.0 — TR Stoklu SMD)

## EasyEDA Standard İçe Aktarma (Import)
1. **EasyEDA Standard** (`https://easyeda.com/editor`) aç.
2. `File` → `Open` → `EasyEDA...` seç.
3. [`esp32_radar_bell_ups_easyeda.json`](./esp32_radar_bell_ups_easyeda.json) dosyasını yükle (`60` bileşen, `53` net, `202` pin, `ERC PASS`).
4. Malzeme listesi için [`BOM_JLCPCB.csv`](./BOM_JLCPCB.csv) dosyasını kullan (`35` kalem).

## Rev 3.0 — Türkiye Stoklu SMD & Hazır Modülden Parça Sökümü
- **MT3608 5V Boost (`U4 + L1 + D4 + C11..C13`):** Hazır 20 TL'lik **MT3608 modülü** üzerindeki `MT3608` (SOT-23-6), `22uH` bobin, `SS34` Schottky diyot ve `2× 22uF` kondansatör doğrudan sökülüp bu karta lehimlenebilir. Trimpot yerine sabit **`R12 = 22k (%1)`** ve **`R13 = 3k (%1)`** kullanılarak tam **`5.00V`** (`0.6V × (1 + 22/3)`) elde edilir.
- **TP4056 + Pil Koruma (`U2 + U1 DW01-HT + Q1 FL8205`):** Korumalı hazır **TP4056 modülü** üzerindeki `TP4056`, `DW01`, `8205A` (TSSOP-8), `LED`ler ve dirençler de doğrudan donör olarak kullanılabilir.
- **Pil Ölçümü (`U5 INA219AIDCNR` + `R24 0.1R`):** I2C (`IO21/IO22`, `0x40`) üzerinden pil voltajı + şarj/deşarj akımı (`mA`) ve Coulomb sayımıyla `%0–100` doluluk hesaplanır (`IO33` serbest).
- **Kablosuz Zil Tetiği (`U7 PC817C` + `J6 KF301-2P`):** Polariteli izole optokuplör çıkışı (`ZIL+` = Pin 4 Collector, `ZIL-` = Pin 3 Emitter). Ters bağlanırsa zarar vermez, sadece iki kablo yer değiştirilir.
- **Programlama (`J3 6-Pin Header`):** Kart üstü `RESET/BOOT` düğmeleri kaldırıldı; `3V3, GND, TX, RX, EN, IO0` pinleri üzerinden harici USB-TTL veya `ESP-Prog` ile programlanır.

## Diğer Devre Blokları
- **5V Giriş (`J1 KF301-5.0-2P`):** `+5V / GND` klemens (`USB-C` yok).
- **Kesintisiz UPS (`D3 B5819W` + `Q2 AO3401A`):** 5V kesilince gecikmesiz pile geçer; `VBUS_SENSE` (`IO34`) kesintiyi ESP32'ye bildirir.
- **3.3V Regülasyon:** `U3 (AP2112K-3.3)` LDO + `Q3 (AO3401A)` ekran arka ışık kesici (`IO26`).

## EasyEDA Standard PCB Dosyası (`esp32_radar_bell_ups_pcb_easyeda.json`)
1. **EasyEDA Standard** (`https://easyeda.com/editor`) → `Dosya` → `Aç` → `EasyEDA...` → [`esp32_radar_bell_ups_pcb_easyeda.json`](./esp32_radar_bell_ups_pcb_easyeda.json) → `Dosya İçe Aktar`.
2. **Otomatik Yönlendir:** `Yönlendir` → `Otomatik Yönlendir` (güç yolları `VBUS_5V, VBAT, VSYS, 5V_RADAR, 3V3` için `0.6–0.8 mm`, sinyal için `0.25 mm`).
3. **Ortak GND Dökümü:** **`Shift + B`** tuşuna bas (Üst ve Alt katman ortak `GND` bakır alanları otomatik doldurulur; `ESP32` anten altı `RF Keepout` alanı hariç tutulmuştur).

---
*Kaynak / Atıf:* Bileşen paket ve pin referansları **JLCEDA/EasyEDA Official Library** (`https://lceda.cn/`, `https://easyeda.com`) standartlarıyla uyumludur.
