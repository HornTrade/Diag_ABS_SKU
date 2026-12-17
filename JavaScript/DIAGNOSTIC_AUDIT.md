# 0.6.7 — Diagnostic audit

| Command | Code | Status |
|---|---|---|
| Moto_ReadActiveErrors | 0x6D | Queued snapshot |
| Read_Additive_Errors | 0x75 | Queued snapshot, Tip_Block > 3 |
| Moto_ReadATEEPROM | 0x6B | Eight-byte reads |
| Moto_RD_RAM | 0x6F | Explicit DumpMOTLoad range, queued |
| Moto_Ident | 0x72 | Offline decoder and snapshot integration; transport simulation pending |

DumpMOTLoad follows the address calculation in Link_Processor.pas, including +0x8000 for Tip_Block >= 8. Caller supplies the range and offset. Unlike Delphi, partial blocks are rejected, unfilled prefix is null, and no DumpFlash mutation occurs. Adapter 4 handling is not implemented. This API is tested with a mock only; not wired to the browser simulator or real device. Identification still uses supplied DumpMOT or identification fields.

ViewError and FormError share errorAvailability. Page indices 0 and 1 allow snapshot polling; 2–8 idle. No unsupported commands are dispatched. Closing the last overlay restores DataSheet mode. In-flight reads are not aborted; results are suppressed while idle. Screen cycle remains a latest-snapshot consumer. Full Delphi mode dispatch is not implemented.

No physical writes, no hardware or browser validation. Link_Unit.js unchanged.

### Этап 1.1.2 (рабочая версия)
Moto_Ident: декодирование ответа и интеграция в loadDiagnosticSnapshot реализованы. Для адаптеров 1 и 3 тип блока не выводится из ответа. Для адаптера 2 используются v8Key/v9Key/v10Key, KeyByte2/KeyByte3, значение по умолчанию 1 как в Delphi. CAN не поддерживается этим декодером. Ошибка скорости и неверные длины отклоняются без изменения состояния соединения. ViewInfo, KeyTest и транспортная имитация $72 остаются отдельными задачами.

### Этап 1.1.3
RAMMOTLoad и CalibrState реализованы в TFormISO через очередь $6F. RAMMOTLoad возвращает отдельный массив, требует непустой диапазон, кратный восьми; CalibrState получает явные DumpMOTStart и DumpMOT, обновляет индексы 222/223 после проверки полного ответа. В отличие от Delphi глобальные переменные не изменяются; состояния возвращаются вызывающему коду. Проверено на mock-транспорте; интеграция с UI и симулятором не выполнена. Раскладки ReadAllError и ReadAddError сверены с оригиналом; чтение EEPROM в ReadAllError не добавлено.

## 1.1.0
ViewMoto_Ident отображает ключевые байты в отдельном поле офлайн-инструментов. Это дополнение интерфейса, не оригинальная подпись Delphi. KeyTest и команда $72 в транспорте не реализованы; RAMMOTLoad/CalibrState доступны на уровне логики, не интегрированы полностью с формами.
