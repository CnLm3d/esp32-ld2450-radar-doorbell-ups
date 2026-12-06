# ESP32-WROOM-32E + HLK-LD2450 + ILI9341 2.4" + 1S Li-Ion UPS Şematiği

## EasyEDA Standard İçe Aktarma (Import)
1. **EasyEDA Standard** (`https://easyeda.com/editor`) aç.
2. `File` → `Open` → `EasyEDA...` seç.
3. [`esp32_radar_bell_ups_easyeda.json`](./esp32_radar_bell_ups_easyeda.json) dosyasını yükle (`63` bileşen, `53` net, `ERC PASS`).
4. JLCPCB SMT/BOM için [`BOM_JLCPCB.csv`](./BOM_JLCPCB.csv) dosyasını kullan.

## Devre Mimarisi
- **Kesintisiz 5V ↔ 1S Li-Ion UPS (`D3 B5819W` + `Q2 AO3401A`):**
  - USB-C 5V var iken `D3` üzerinden `VSYS` beslenir (`Q2` kapalı kalır), `U2 (TP4056)` pili ~580 mA ile şarj eder (`R5 = 2k`).
  - 5V kesildiği anda `R8 (10k)` `Q2` Gate'ini `GND`'ye çeker, `Q2` gecikmesiz iletime geçer ve `VSYS = VBAT` olur (`C5+C6 = 44uF` holdup).
  - `R9/R10 (100k/100k)` `VBUS_SENSE` (`IO34`) üzerinden ESP32 5V kesintisini anlık algılar (pil tasarrufu için ekranı kapatabilir).
- **3.3V & 5V Radar Regülasyonu:**
  - `U3 (AP2112K-3.3)`: Düşük boşta akımlı (`~55 µA`) 3.3V LDO.
  - `U4 (TPS61023)`: `5.06V` boost regülatör (`R12=750k, R13=100k`), `LD2450` beslemesi (`IO13` ile yazılımdan aç/kapat destekli).
- **Pil Yüzdesi (`U5 MAX17048`):** I2C (`IO21/IO22`) üzerinden net `%` SoC ve düşük pil uyarısı (`ALRT# → IO33`).
- **Kablosuz Kapı Zili Tetiği (`U7 TLP222A` + `J6 KF301-2P`):** Polaritesiz kuru kontak PhotoMOS çıkış. Zil verici düğme uçlarına paralel bağlanır; verici piliyle tam izolasyon sağlar.

## 3D PCB Yerleşimi (`82 × 54 mm`)
- **Etkileşimli 3D Görüntüleyici:** [`pcb_3d_viewer.html`](./pcb_3d_viewer.html)
- **Boyut & Katman:** `82 × 54 × 1.6 mm`, 2 katmanlı FR4 (ENIG altın kaplama), 4× M3 montaj deliği.
- **Mekanik & RF Yerleşim:** `ESP32-WROOM-32E` sağ kenar çıkıntısı altında `RF Keepout` alanı (bakır/ground boşaltma); `J4 (14-pin)` alt kenarda ILI9341 2.4" ekrana paralel; opsiyonel arka yüz 18650 pil yuvası uyumlu.

---
*Kaynak / Atıf:* Bileşen paket ve pin referansları **JLCEDA/EasyEDA Official Library** (`https://lceda.cn/`, `https://easyeda.com`) standartlarıyla uyumludur.
