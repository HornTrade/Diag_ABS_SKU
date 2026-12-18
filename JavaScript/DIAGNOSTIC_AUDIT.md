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


## 1.6.0 — расширение View_SKU_CFG

Сверены все активные присваивания компонентам в TForm1.View_SKU_CFG (mainABSdiag.pas 8962–10468; Pascal-комментарии исключены). Из 498 уникальных имён 491 покрыты View_SKU_CFG, Edit154 рассчитывается ComponentBridge, шесть VIN/SetCod оставлены без переноса. Не заявляется эквивалентность всей процедуры: глобальные флаги/Config_Fail, ViewVIN, Fl_VIN_CFG, Vehicle_Modification, обработчики аппаратной связи и запись не добавлены.

- 231 простое ветвление Checked проверено по точному номеру байта и маске (включая 2 присваивания CheckBox163, последнее по байту 342 имеет приоритет при его наличии). Отдельно реализованы Def_Config_3=255, инверсия CheckBox49, CheckBox131, CheckBox168 плюс подпись, ориентация 299/357. Блок DSC_Config_1–4 и связанных полей выполняется только при Tip_Block <> 3; более поздние расширения остаются вне этого guard, как в Delphi.
- 215 прямых числовых присваиваний проверены на двух эталонных изображениях памяти. Остальные расчёты: диаметр колёс (32-битные беззнаковые слова и число зубьев), геометрия ESP, K_Scale, знаковые 16-битные смещения, максимальный момент двигателя/нагрузки, SpinEdit Value. Константа Edit60=2511.0 сохранена в guarded DSC-блоке.
- Скоростная константа SpeedConst необязательна в снимке v1; берётся из отдельно предоставленного поля, никогда не из DumpMOT[29..31] конфигурации. 0/отсутствие — 1000000 согласно Delphi. Диагностическая ошибка при недопустимом типе или диапазоне. Нулевой делитель геометрии оставляет существующее локальное значение; неполные слова не декодируются.
- Радиогруппы: 1–9, rg5, RadioGroup11; профили ComboBox4–7. Индексы соответствуют DFM; некорректные rg5/RadioGroup11 отображаются как -1. Для неизвестных case-кодов RadioGroup1/7 сохраняется текущее значение, если явный objConfig не задаёт его. Явный objConfig (12 диагностических полей) по-прежнему имеет приоритет. ComboBox4 определяется по двум байтам и INI, при совпадении обеих записей приоритет у 2; ComboBox6/7 по K_Exhaust_Front/Rear, приоритет у 1. Дамп сохраняет свои коэффициенты.
- Форматирование ffFixed выполнено до указанного числа знаков с точкой (JS toFixed, не обещается идентичность Delphi на пограничных случаях); целочисленный Round использует Delphi-совместимый помощник. Все новые результаты предназначены для офлайн-формы и не изменяют алгоритм модели, .car, EEPROM или снимок.
- tests/sku-direct-reference.json содержит эталон прямых присваиваний, извлечённый из исходника Delphi; ожидаемые числовые значения посчитаны независимо. Полный демонстрационный снимок предназначен лишь для тестирования формы. Проверены полное применение к ComponentState, повторное чтение имитатором, приоритет objConfig, частичные/старые блоки, отсутствие подмены INI, невалидные case/индексы и делители.
