# ESP32-WROOM-32E + HLK-LD2450 24 GHz mmWave Radar + ILI9341 2.4" TFT + 1S Li-Ion UPS Akıllı Kapı Zili Kartı (Rev 3.0)

[![Rev 3.0 Hardware](https://img.shields.io/badge/Donanım-Rev%203.0%20(%C3%9Cretime%20Haz%C4%B1r)-10b981?style=flat-square)](#)
[![EasyEDA Standard](https://img.shields.io/badge/CAD-EasyEDA%20Standard-2563eb?style=flat-square)](https://easyeda.com/)
[![PCB](https://img.shields.io/badge/PCB-82%C3%9754mm%20%7C%202%20Katman%20FR4-0f172a?style=flat-square)](#)
[![Antigravity AI](https://img.shields.io/badge/Tasar%C4%B1m-Google%20Antigravity%20AI%20%C4%B0%C5%9F%20Birli%C4%9Fi-8b5cf6?style=flat-square)](#)
[![Firmware](https://img.shields.io/badge/Firmware-Yak%C4%B1nda%20Eklenecek-f59e0b?style=flat-square)](./firmware/README.md)

> **⚡ Yazılım Durumu (Firmware Yakında Eklenecek):**  
> Bu ilk yayında projenin **üretim aşamasına getirilmiş tüm donanım tasarımı** (EasyEDA şematiği, PCB yerleşimi, JLCPCB/PCBWay uyumlu Gerber dosyaları, BOM malzeme listesi ve 3D önizlemeler) ile **planlanan dokunmatik ekran arayüzü** paylaşılmaktadır. **ESP32 yazılımı (firmware)** şu anda aktif geliştirme aşamasındadır ve çok yakında [`firmware/`](./firmware/README.md) klasörü altına eklenecektir.

---

## Proje Hakkında & Google Antigravity AI ile Tasarım Süreci

Bu proje, klasik hareket sensörlerinin yanlış alarm sorunlarını ortadan kaldıran, **24 GHz HLK-LD2450 mmWave radar** tabanlı, **2.4" dokunmatik TFT ekranlı** ve **kesintisiz 1S Li-Ion UPS güç destekli** özel bir akıllı kapı zili / geçiş algılama kartıdır.

Bu donanımın konseptinden üretilebilir Gerber aşamasına kadar tüm mühendislik süreci **Google Antigravity AI** yardımıyla tasarlanmış ve doğrulanmıştır:
- **Gelişmiş Radar Mantığı Kurgusu:** Sıradan PIR sensörlerin aksine, hedef koordinatlarını (`X, Y, Açı`) okuyarak yalnızca **belirlenen açı konisi içine dışarıdan içeriye doğru (giriş yönünde)** histerezis sınırını aşan kişileri algılayıp zili çalacak şekilde sistem mimarisi oluşturuldu.
- **Türkiye Piyasasına Tam Uyumlu Revizyon (Rev 3.0):** Yurt dışından parça tedarik zorlukları dikkate alınarak; başlangıçta düşünülen nadir entegreler (`MAX17048`, `TLP222A`, kart üstü butonlar) Türkiye'de kolayca bulunabilen, hatta piyasada yaygın satılan hazır **TP4056** ve **MT3608** modüllerinden donör parça olarak sökülüp lehimlenebilen bileşenlerle (`TP4056`, `DW01-HT`, `FL8205`, `MT3608`, `INA219`, `PC817C`) yeniden kurgulandı.
- **Otomatik Şematik, ERC Doğrulaması & PCB Sentezi:** EasyEDA Standard formatındaki tüm devre şeması, 60 bileşenin gerçek LCSC/EasyEDA `puuid` ayak izi eşleşmeleri (`202/202` pad doğrulaması), sıfır çakışmalı `82 × 54 mm` PCB yerleşimi ve `ESP32` anten altı `RF Keepout` bakır dökümleri **Antigravity AI** tarafından geliştirilen betiklerle oluşturuldu ve EasyEDA içinde son rötuşları tamamlanarak üretime hazır hale getirildi.

---

## Planlanan 2.4" (240×320) Dokunmatik Ekran Arayüzü

Kart üzerindeki `J4` 14-pin soketine takılan **ILI9341 2.4" TFT + XPT2046 dokunmatik ekran** üzerinde çalışacak olan yazılım arayüzü üç ana ekrandan oluşacak şekilde tasarlanmıştır:

![Planlanan 2.4 İnç Dokunmatik TFT Ekran Arayüzü](./docs/ui_screens_preview.png)

1. **Canlı Radar (Ana Ekran):** `±60°` tam tarama alanı içinde hedef konumlarını (`T1`, `T2`), iz geçmişini, giriş/çıkış yönünü, belirlenen açı konisini ve zil tetik durumunu (`DING-DONG TETİK!`) gerçek zamanlı gösterir. Alt barda `BÖLGE`, `AYAR` ve `ZİL TEST` butonları bulunur.
2. **Bölge & Sınır Ayarı:** Dokunmatik ekran üzerinden sürükleyerek veya `- / +` tuşlarıyla **Sol Açı (`-60°..0°`)**, **Sağ Açı (`0°..+60°`)** ve **Sınır Mesafesi (`Y`)** kolayca ayarlanır. Yanlış tetikleri önlemek için sınırın hemen önünde **Histerezis (Arming) Bantı** yer alır; hedef önce dış bandı geçip sonra sınır çizgisini içeri doğru kestiğinde tetik üretilir (içeriden dışarı çıkışlar yoksayılır).
3. **Zil & Sistem Ayarları:** Zil darbe süresi (`ms`), tekrar bekleme süresi (`cooldown`), histerezis bant genişliği (`cm`), tetik yönü (`Giriş / Çıkış`), optokuplör çıkış modu, opsiyonel manyetik kapı kontağı (`J7`) ve dokunmatik kalibrasyonu `NVS` belleğe kalıcı olarak kaydedilir.

---

## Donanım & PCB Görselleri (Rev 3.0)

### EasyEDA 3D PCB Görünümü (`82 × 54 mm`, 2 Katmanlı FR4)
![EasyEDA 3D PCB Görünümü](./docs/pcb_3d_easyeda_v3.png)

### EasyEDA 2D Yönlendirilmiş PCB & Ortak GND Dökümü
![EasyEDA 2D PCB Görünümü](./docs/pcb_2d_easyeda_v3.png)

### PCB Yerleşim Kat Planı & Güç Akış Mimarisi
![PCB Kat Planı Rev 3.0](./pcb_floorplan_v3.svg)

### Tam Devre Şeması (5 Blok, 60 Bileşen, 53 Net — ERC Onaylı)
![Devre Şeması Önizleme](./schematic_preview.svg)

---

## Donanım Mimarisi & Öne Çıkan Özellikler

| Özellik | Teknik Detay |
| :--- | :--- |
| **Boyut & Katman** | `82 × 54 mm`, 2 katmanlı FR4, `4× M3` montaj deliği, Üst & Alt ortak `GND` bakır dökümü |
| **RF İzolasyonu** | `ESP32-WROOM-32E-N4` PCB anteni kartın sağ kenarına taşırılmış, altındaki `GND` bakırı `RF Keepout` ile boşaltılmıştır |
| **Ana Güç Girişi (`J1`)** | `KF301-5.0-2P` vidalı klemens (`+5V / GND`) |
| **Kesintisiz UPS & Şarj** | `U2 (TP4056)` `580 mA` şarj + `U1 (DW01-HT)` & `Q1 (FL8205 TSSOP-8)` pil koruma + `D3 (B5819W)` & `Q2 (AO3401A)` sıfır kesintili Power-Path geçişi + `J2 (PH2.0-2P)` 18650 pil soketi |
| **5V Radar Boost (`U4`)** | `MT3608` + `L1 (22µH)` + `D4 (SS34)` + `22µF` kondansatörler; trimpot yerine sabit `%1` hassasiyetli `R12 = 22kΩ` ve `R13 = 3kΩ` ile kararlı **`5.00V`** çıkış (`0.6V × (1 + 22/3)`) |
| **Donör Modül Dostu** | Türkiye'de kolayca bulunan hazır **MT3608** ve korumalı **TP4056** modüllerinden sıcak hava ile sökülen çip/bobin/diyotlar doğrudan bu karta lehimlenebilir |
| **Akıllı Pil Ölçümü (`U5`)** | `INA219AIDCNR` (I2C `0x40`) + `R24 (0.1Ω %1, 1206)` şönt direnci üzerinden anlık pil voltajı, şarj/deşarj akımı (`mA`) ve Coulomb sayımıyla `%` doluluk hesabı |
| **İzole Zil Çıkışı (`U7` & `J6`)** | `PC817C` DIP-4 optokuplör + `KF301-2P` (`ZIL+ / ZIL-`) klemens ile kablosuz kapı zili verici butonuna elektriksel olarak izole tetikleme |
| **3.3V Regülasyon & Arka Işık** | `U3 (AP2112K-3.3)` `600 mA` LDO + `Q3 (AO3401A)` ile `IO26` üzerinden ekran arka ışığını uyku modunda tamamen kapatabilme |
| **Programlama (`J3`)** | Kart üstü `RESET/BOOT` butonları kaldırılmış; `6-Pin (3V3, GND, TX, RX, EN, IO0)` header üzerinden harici USB-TTL veya `ESP-Prog` ile temiz programlama |
| **Opsiyonel Kapı Kontağı (`J7`)** | 2-pin header (`SW / GND`) — harici manyetik reed switch veya kuru kontak buton bağlantısı (`R22 10k` pull-up ile `IO36/VP`) |

---

## ESP32-WROOM-32E GPIO Pin Haritası

| ESP32 Pini | Net Adı | Bağlı Birim / Görev |
| :--- | :--- | :--- |
| `IO16` / `IO17` | `LD2450_TX` / `LD2450_RX` | **HLK-LD2450** 24 GHz mmWave Radar (`UART2`, `256000 baud`) |
| `IO18` / `IO19` / `IO23` | `SPI_SCK` / `SPI_MISO` / `SPI_MOSI` | **ILI9341 TFT** ve **XPT2046 Dokunmatik** ortak SPI hattı |
| `IO5` / `IO27` / `IO4` | `TFT_CS` / `TFT_DC` / `TFT_RST` | ILI9341 ekran kontrol sinyalleri |
| `IO26` | `TFT_BL_CTRL` | `Q3 (AO3401A)` üzerinden TFT arka ışık aç/kapat (aktif LOW) |
| `IO14` / `IO32` | `TOUCH_CS` / `TOUCH_IRQ` | XPT2046 dokunmatik CS ve kesme pini |
| `IO21` / `IO22` | `I2C_SDA` / `I2C_SCL` | `U5 (INA219AIDCNR)` pil voltaj/akım sensörü (`0x40`) |
| `IO25` | `BELL_TRIG` | `U7 (PC817C)` üzerinden izole zil verici tetikleme (`R23 330Ω`) |
| `IO13` | `RADAR_5V_EN` | `U4 (MT3608)` 5V radar besleme etkinleştirme (`EN`) |
| `IO34` | `VBUS_SENSE` | Harici 5V şebeke gücü algılama (elektrik kesintisi tespiti) |
| `IO35` | `CHG_STAT` | `TP4056` şarj durumu izleme |
| `IO36 (VP)` | `DOOR_SW` | `J7` opsiyonel manyetik kapı kontağı girişi |
| `TXD0 / RXD0 / EN / IO0` | `UART_TX / RX / EN / IO0` | `J3` 6-pin harici UART programlama soketi |

---

## Depo İçeriği ve Üretim Rehberi

| Dosya / Klasör | Açıklama |
| :--- | :--- |
| [`Gerber_esp32-ld2450-radar_esp32_radar_bell_ups_pcb_easyeda_2026-12-06.zip`](./Gerber_esp32-ld2450-radar_esp32_radar_bell_ups_pcb_easyeda_2026-12-06.zip) | **Üretime hazır Gerber paketi** ([Robotistan PCB Servisi](https://www.robotistan.com/pcb-servisi), JLCPCB veya PCBWay'e doğrudan yüklenebilir) |
| [`PCB_esp32_radar_bell_ups_pcb_easyeda_2026-12-06.json`](./PCB_esp32_radar_bell_ups_pcb_easyeda_2026-12-06.json) | EasyEDA Standard'dan dışa aktarılmış son yönlendirilmiş PCB dosyası |
| [`SCH_esp32-ld2450-radar_2026-12-06.json`](./SCH_esp32-ld2450-radar_2026-12-06.json) | EasyEDA Standard'dan dışa aktarılmış son şematik dosyası |
| [`BOM_JLCPCB.csv`](./BOM_JLCPCB.csv) | 35 kalemlik (toplam 60 bileşen) LCSC kodlu malzeme listesi (BOM) |
| [`esp32_radar_bell_ups_easyeda.json`](./esp32_radar_bell_ups_easyeda.json) / [`_pcb_easyeda.json`](./esp32_radar_bell_ups_pcb_easyeda.json) | Antigravity AI otomasyon betiklerinin ürettiği temel EasyEDA kaynak dosyaları |
| [`tools/`](./tools/) | Şematik, ERC, ayak izi eşleştirme ve PCB üreten Node.js / PowerShell araçları |
| [`docs/`](./docs/) | Planlanan TFT ekran arayüzü ve EasyEDA 3D PCB görselleri |
| [`firmware/`](./firmware/) | Yakında eklenecek ESP32 yazılımı için yer tutucu klasör |

### PCB Siparişi / EasyEDA'da Açma

> **🇹🇷 Türkiye'den Kolay PCB Baskı Siparişi (Robotistan PCB Servisi):**  
> Yurt dışı kargo ve gümrük süreçleriyle uğraşmadan doğrudan **[Robotistan PCB Servisi (robotistan.com/pcb-servisi)](https://www.robotistan.com/pcb-servisi)** üzerinden kolayca PCB üretimi siparişi verebilirsiniz. Depodaki [`Gerber_esp32-ld2450-radar_esp32_radar_bell_ups_pcb_easyeda_2026-12-06.zip`](./Gerber_esp32-ld2450-radar_esp32_radar_bell_ups_pcb_easyeda_2026-12-06.zip) dosyasını doğrudan yüklemeniz yeterlidir (**2 Katman**, **1.6 mm** kalınlık, **82 × 54 mm**).

1. **Yerel Sipariş (Önerilen):** [`Gerber_..._2026-12-06.zip`](./Gerber_esp32-ld2450-radar_esp32_radar_bell_ups_pcb_easyeda_2026-12-06.zip) arşivini **[Robotistan PCB Servisi](https://www.robotistan.com/pcb-servisi)** sayfasına yükleyip adet ve lehim maskesi rengini seçerek sipariş oluşturabilirsiniz.
2. **Yurt Dışı Alternatif:** Aynı Gerber arşivi **JLCPCB** ve **PCBWay** ile de tam uyumludur (`2 Layer`, `1.6 mm`, `82 × 54 mm`).
3. **EasyEDA'da Düzenleme:** Devreyi özelleştirmek için [EasyEDA Standard](https://easyeda.com/editor) üzerinde **Dosya → Aç → EasyEDA...** adımıyla `SCH_...json` ve `PCB_...json` dosyalarını içe aktarabilirsiniz.

---

## Proje Yol Haritası

- [x] Sistem mimarisi & güç bütçesi tasarımı
- [x] Türkiye stoklu / donör modül uyumlu Rev 3.0 bileşen seçimi (60 bileşen, 35 kalem BOM)
- [x] EasyEDA Standard Şematik & ERC (`0 hata`) doğrulaması
- [x] EasyEDA Standard 2 Katmanlı PCB yönlendirmesi, ortak GND dökümü & RF Keepout
- [x] Üretime hazır Gerber dosyalarının dışa aktarımı
- [ ] **ESP32 Firmware:** HLK-LD2450 binary protokol ayrıştırıcı & yönlü giriş/histerezis motoru *(yakında)*
- [ ] **ESP32 Firmware:** ILI9341 + XPT2046 dokunmatik canlı radar ve ayar ekranları *(yakında)*
- [ ] **ESP32 Firmware:** INA219 pil yüzdesi, UPS elektrik kesintisi yönetimi & NVS kalıcı ayarlar *(yakında)*

---

## Atıf ve Teşekkür

- **Tasarım Ortağı:** Devre mimarisi, bileşen seçimi, EasyEDA JSON üretimi, ERC kontrolleri ve arayüz konsepti **Google Antigravity AI** iş birliğiyle geliştirilmiştir.
- **Kütüphane Atfı:** Bileşen sembolleri, ayak izleri ve 3D model referansları **JLCEDA / EasyEDA Official Library** ([lceda.cn](https://lceda.cn/), [easyeda.com](https://easyeda.com/)) standartlarıyla uyumludur.
