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

## 1.5.0 — данные настройки из снимка

Источник: mainABSdiag.pas, TForm1.View_SKU_CFG (около строк 8962–10468), CheckBox_140 (14259), ParamChange (8805). Не полный декодер CFG. Прямая сверка с Delphi:

- 30 входных CheckBox_140: байты 151, 161, 179, 242, 252, 266, 275, 288, 290, 303, 309, 317, 323, 329, 335, 339, 340, 342; нормализация 208/209 производится после записи обеих масок.
- Байт 58 (Tip_Block <> 3): CheckBox80/73/81, производные 299/357; далее правило CheckBox_140 для совместной ориентации 73/81. Исходный DumpMOT не мутирует.
- Edit405=63; Edit69=69, Edit63=71, Edit97=92/100, Edit99=94/32 (последние четыре только Tip_Block <> 3); Edit105=131, Edit164=168/100, Edit190=188, Edit191=189, Edit192=190, Edit193=191/20, Edit298=279, Edit335=308. Десятичные строки с точкой и заданным числом знаков.
- Edit169 и Edit170: два 16-битных беззнаковых слова, старший байт первым (174/175 и 176/177); Edit154 — сумма. Для обрезанного дампа с одним словом итог очищается, чтобы не сложить значения из разных загрузок.
- 12 явно заданных полей objConfig (10 CheckBox и 2 RadioGroup) применяются к форме напрямую, сохраняют приоритет над пересекающимися байтами памяти, как в предыдущей диагностике. Для прежнего допустимого значения ItemIndex вне 0–2 форма показывает отсутствие выбора; диагностика сохраняет первоначальное значение.
- Если DumpMOT отсутствует или короток, непрочитанные значения формы остаются локальными. Статус интерфейса сообщает число применённых компонентов. При закрытии снимка последние значения остаются локальными. Повторное чтение ошибок/опрос не меняют отредактированную конфигурацию; явное «Читать конфигурацию (имитатор)» снова применяет снимок. Модель .car, диагностика и локальная форма не подменяют друг друга.
- Вся загрузка использует только проверенный JSON и симулятор, Button1 отключена. Запись ECU, программирование, полная загрузка VIN/AGS/SAS/CFG, полный перенос View_SKU_CFG и TabSheet8Show остаются за границами.
