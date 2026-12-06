# ESP32-WROOM-32E + HLK-LD2450 + ILI9341 2.4" + 1S Li-Ion UPS Şematiği (Rev 2.0)

## EasyEDA Standard İçe Aktarma (Import)
1. **EasyEDA Standard** (`https://easyeda.com/editor`) aç.
2. `File` → `Open` → `EasyEDA...` seç.
3. [`esp32_radar_bell_ups_easyeda.json`](./esp32_radar_bell_ups_easyeda.json) dosyasını yükle (`61` bileşen, `51` net, `ERC PASS`).
4. JLCPCB SMT/BOM için [`BOM_JLCPCB.csv`](./BOM_JLCPCB.csv) dosyasını kullan (`35` kalem).

## Rev 2.0 Değişiklikleri & Devre Mimarisi
- **5V Giriş (`J1 KF301-5.0-2P`):** USB-C (`TYPE-C-31-M-12`) ve `R1/R2` CC dirençleri kaldırıldı; yerine `+5V / GND` 2-pin vidalı klemens kondu.
- **Programlama (`J3 6-Pin Header`):** Harici USB-UART çipi yok; sadece `3V3, GND, TX, RX, EN, IO0` pin çıkışları (`SW1 RESET`, `SW2 BOOT` ile).
- **Kesintisiz 5V ↔ 1S Li-Ion UPS (`D3 B5819W` + `Q2 AO3401A`):**
  - 5V var iken `D3` üzerinden `VSYS` beslenir (`Q2` kapalı kalır), `U2 (TP4056)` pili ~580 mA ile şarj eder (`R5 = 2k`).
  - 5V kesildiği anda `R8 (10k)` `Q2` Gate'ini `GND`'ye çeker, `Q2` gecikmesiz iletime geçer ve `VSYS = VBAT` olur (`C5+C6 = 44uF` holdup).
  - `R9/R10 (100k/100k)` `VBUS_SENSE` (`IO34`) üzerinden ESP32 5V kesintisini anlık algılar.
- **3.3V & 5V Radar Regülasyonu:** `U3 (AP2112K-3.3)` LDO + `U4 (TPS61023)` `5.06V` boost (`IO13` ile aç/kapat).
- **Pil Yüzdesi (`U5 MAX17048`):** I2C (`IO21/IO22`) üzerinden `%0–100` SoC + `ALRT#` (`IO33`).
- **Kablosuz Kapı Zili (`U7 TLP222A` + `J6 KF301-2P`):** Polaritesiz izole kuru kontak (`ZIL1 / ZIL2`).

## 3D PCB Yerleşimi (`82 × 54 mm`)
- **3D Render Görselleri:** [`pcb_3d_top.png`](./pcb_3d_top.png) (üst yüz) • [`pcb_3d_bottom.png`](./pcb_3d_bottom.png) (alt yüz / 18650 yuvası)
- **Boyut & Katman:** `82 × 54 × 1.6 mm`, 2 katmanlı FR4 (ENIG altın kaplama), 4× M3 montaj deliği.
- **Açık İpek Baskı Pin İsimleri:** `J1 (+5V/GND)`, `J2 (B+/B-)`, `J3 (3V3/GND/TX/RX/EN/IO0)`, `J4 (VCC/GND/CS/RST/DC/MOSI/SCK/LED/MISO/T_CLK/T_CS/T_DIN/T_DO/T_IRQ)`, `J5 (5V/GND/TX/RX)`, `J6 (ZIL1/ZIL2)`, `J7 (SW/GND)`.

---
*Kaynak / Atıf:* Bileşen paket ve pin referansları **JLCEDA/EasyEDA Official Library** (`https://lceda.cn/`, `https://easyeda.com`) standartlarıyla uyumludur.
