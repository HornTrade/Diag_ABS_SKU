# 0.1.5

- HTML, CSS и JavaScript вынесены в отдельные файлы: index.html, styles.css, app.js.
- Обычный script src; запуск через file:// без сервера.
- CSS и JavaScript сохранены без изменений.
- Обновлён номер версии в заголовке.
- Браузерная проверка не выполнена.

# 0.1.4

- Ограничены границы текста и полей, нормализованы размеры checkbox/radio.
- Масштаб 75–200% и подгонка по ширине для форм и overlay.
- Изменение высоты основной области и размеров overlay; адаптация к ширине браузера.
- Координаты Delphi и вычислительные функции сохранены.
- Длинные подписи могут обрезаться; требуется визуальная проверка.

# 0.1.3

- Вкладки первого уровня открываются в модальных overlay (`dialog.showModal`) вместо окон браузера.
- Закрытие кнопкой или Escape; DOM и состояние вложенных вкладок сохраняются.
- Вычислительная логика не изменена.
- Проверен синтаксис JavaScript; браузерная проверка не выполнена.

# Changelog

## 0.1.2
- Form1.PageControl1: девять вкладок открываются в отдельных окнах.
- Повторное открытие активирует существующее окно.
- Вложенные вкладки остаются внутри окна; учитывается ActivePage.
- Вычислительные функции не изменены.
- Обработчики диагностики остаются заглушками.


## 0.1.6

- Разделение JavaScript по назначению, без изменения алгоритмов.
- Читаемое форматирование исходников и описаний форм.
- Link_Unit.js зарезервирован; новых функций связи нет.
- Запуск через file://, без сторонних зависимостей.

## 0.1.7
- Trash_Unit.js: HexToByte вынесена в одноимённый модуль Delphi; проверка недопустимого ввода сохранена.
- Link_Unit.js: 12 заглушек публичного интерфейса; обмен с ECU не реализован.
- tests/test.cjs: проверки HEX и поведения заглушек (Node.js нужен только для тестов).
- Интерфейс и остальные вычисления не изменены. Проверка в браузере не выполнялась.

## 0.1.8
- Queue: one-based storage, priority insertion and original Push limit (101 items).
- Poly_Unit: Doroga, MuSl, addP, subP; model and hardware integration pending.
- RoadTest: encoding and decoding four record sizes; live recording pending.
- dump: offline ViewDump table, decimal bytes and hexadecimal addresses.
- Tests expanded. No changes to UI or Link_Unit. Browser not tested.

## 0.1.9
- Offline RoadTest recording lifecycle; fixed 28-byte output, injected millisecond clock.
- Offline TDumpEditor with validated decimal cells and touched-byte tracking.
- Delphi Copy, Pos, mod helpers; initial TForm1 facade in mainABSdiag.js.
- Model dependency notes. No UI or ECU changes; no live recording or automatic disk writes.

## 0.1.10
- Offline Gdump editor and explicit binary downloads.
- Road file import/export for all four record sizes.
- No ECU communication changes.
- Model and additional TForm1 methods deferred.

## 0.1.11
- Added form-scoped event registry and UI dispatch for click/change.
- Ported CAN_SAE; added independent wheel-state factory (Model not implemented).
- OnShow, UnitPath and ChoiceDir changes deferred. No ECU changes.

## 0.1.12
- UnitPath: session-local INI path settings, directory picker integration and cancel/confirm.
- UI: root-form OnCreate (once per session), OnShow and OnClose on form switching.
- Browser directory picker returns a name, not an absolute OS path. No automatic INI disk write.
- Overlay lifecycle, full ChoiceDir port and Model remain pending.

## 0.1.13
- Added TIniFile numeric reads, WriteString and normalized text export.
- UnitPath uses WriteString.
- Extracted active car INI parameter reads from StartPolygon; Model not connected.
- Added automated tests. Browser and ECU not tested.

## 0.1.14
- Added strict Windows-1251 INI export and browser download (settings.ini).
- Added offline DATAE lookup with explicit table and state; decimal integers only.
- Extracted initial StartPolygon calculations into initializePolygon, with additional physical input checks. No ECU or timer integration.
- Added regression tests. Browser and Delphi reference comparison not performed.

## 0.1.15
- Port PolygonAcceleration and phase control; Model callback required for braking, stop and abort.
- Add offline .car parameter preview; no simulation or ECU connection.

## 0.1.16
- Extract active ABS_Poly blocks: cycle preparation, wheel pressure/torque, wheel dynamics.
- Add regression tests; full Model loop remains unconnected.

## 0.1.17 — исправление CAN_SAE

- Удалено повторное объявление CAN_SAE из mainABSdiag.js.
- Единственная реализация в CAN.js сохраняет поведение Delphi.
- Добавлен тест совместной загрузки классических скриптов без запуска DOM.

## 0.1.18
- Connected ABS Model cycle: acceleration, speed, receiver pressure, braking metrics and graph samples.
- Explicit model inputs; ASR remains unsupported. No DOM or ECU integration.
- Added connected-cycle regression tests; classic script loading test retained.

## 0.1.19
- Added ASR branch of Model and synthetic full ABS braking and ASR acceleration tests.
- Both Model branches use state-local dt/cikl; legacy addP/subP calls retain global defaults.
- Validate model step before advancing the cycle; retain classic script loading regression.
- Browser, Delphi trace comparison and ECU tests remain pending.

## 0.1.20
- Port ChartRedraw series mapping (24 active Delphi series).
- Add dependency-free Canvas renderer and offline model panel for loaded .car files.
- Fixed offline commands, no ECU; browser rendering not tested.
- Add chart preparation regression tests.

## 0.1.21
- Add PolySBRedraw status formatting and offline polygon overlay integration.
- Read original polygon controls, display loaded car name, and add series visibility controls to offline panel.
- Preserve fixed offline commands; no ECU communication. Browser integration not tested.

## 0.1.22
- Rename numbered visual controls using captions, nearby labels and context; preserve legacyName and original event handlers.
- Update polygon UI bindings and add COMPONENT_NAMES.csv for review.

## 0.1.23
- Renamed 54 tab containers and 183 event handlers; retained Delphi aliases in EventRegistry and CSV maps.
- Updated active-page references, overlay routing and CSS.
- Ambiguous transliterated names remain for manual review.

## 0.1.24
- Semantic English names for 130 components (4 newly tracked legacy names).
- Updated polygon and dump selectors, event aliases and CSV mappings.
- Ambiguous context-only names retained.

## 0.1.25
- Refined 42 component names in Form1; eight based on Pascal assignments, remaining based on explicit captions.
- Added NAMING_REVIEW.csv; retained legacy identifiers and event aliases.
- No calculation or ECU communication changes.

## 0.1.26
- Refine 66 RoadTest, oscilloscope and serial-port component names. Preserve legacy names and shared event handlers.
- Add NAMING_REVIEW_026.csv with naming evidence.

## 0.1.27

- Refine 22 CAN/EEPROM component names; nine fields checked against Pascal assignments or export.
- Preserve legacy identifiers and algorithms; add NAMING_REVIEW_027.csv and mapping tests.
- No browser or ECU testing.

## 0.1.28 — Systematic Naming Audit
- Inventory: 2,957 component/form nodes, 290 form-qualified event handlers and 563 named JS declarations.
- Added component, event, JS and mapping audit CSVs and NAMING_CONVENTIONS.md.
- Corrected four stale entries in COMPONENT_NAMES.csv; mapping audit retains the original discrepancies.
- No runtime identifier or algorithm changes. Browser verification remains pending.
