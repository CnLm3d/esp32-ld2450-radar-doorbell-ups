# ESP32 Firmware (Yakında Eklenecek)

Bu klasör, **ESP32-WROOM-32E + HLK-LD2450 + ILI9341 2.4" TFT + 1S Li-Ion UPS** kartının yazılımı için ayrılmıştır.

Planlanan modüller:
- `HLK-LD2450` 24 GHz mmWave radar UART2 (`256000 baud`) hedef takip motoru
- Açı konisi + yönlü giriş (`giriş/çıkış` filtresi) + histerezis bant algoritması
- `ILI9341 (240×320)` + `XPT2046` dokunmatik 3 ekranlı kullanıcı arayüzü (Canlı Radar, Bölge & Sınır Ayarı, Zil & Sistem Ayarları)
- `INA219 (0x40)` pil voltajı / şarj-deşarj akımı (`mA`) / `%` doluluk ve kesintisiz UPS güç yönetimi
- `NVS` kalıcı ayar kaydı ve `PC817C` optokuplör zil tetikleme
