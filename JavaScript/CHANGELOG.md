## 1.1.1 — ChoicePort

- TRadioButton: уникальная HTML-группа для каждого родительского контейнера; сохранение Checked всех соседних радиокнопок при выборе.
- Проверены три группы ChoicePort в Chromium с локально внедрёнными скриптами; file:// заблокирован политикой среды.

## 1.0.1 — исправление статуса Полигона

- Общий статус расчёта для Полигона и Chart1: загрузка параметров, запуск, завершение, ошибка и отмена. Удалено преждевременное копирование статуса после асинхронного запуска.
- Добавлен тест синхронизации статуса. Математическая модель и дорожная запись не изменены. Браузерная приёмка ожидается.

## 1.0.0 — стабильная офлайн-сборка

- Защита асинхронной загрузки дорожных записей от устаревших результатов и ошибок при смене файла или формата.
- Очистка предыдущего кадра при выборе нового файла; явный статус загрузки.
- Алгоритм воспроизведения 0.9.10 сохранён; добавлен регрессионный тест демонстрационной записи (51 кадр, старт, остановка, повторный старт, завершение).
- 33 группы сообщений об успешных тестах Node.js; синтаксис всех JS проверен. Link_Unit.js побайтно сохранён.
- Пользователь подтвердил воспроизведение в 0.9.10. Автоматический запуск Chromium для проверки 1.0.0 не завершился за отведённое время. Требуется ручная браузерная приёмка; реальный ECU не проверен.
- Версия 1.0.0 относится к текущему офлайн-объёму, а не к полной функциональной эквивалентности Delphi.

## 0.9.10

- Road playback: immediate first frame, local status and error messages, cached decoded frames, demo 24-channel recording.
- Browser verification pending.

## 0.9.9 — Release Candidate (offline)

- Deferred component state and change capture; local event handlers can access unmounted components.
- Standalone ParamChange calculation and configuration branches.
- Lexical method audit and regression tests.
- Browser smoke test attempted but timed out; hardware not tested.

## 0.3.6 — Cooperative communication and screen cycles

- Combined 0.3.0–0.3.6: ComThread, ScreenRefreshThread, simulator session and UI start/stop.
- Read-only diagnostic path only; other original page branches remain unported.
- 26 test groups passed in Node.js.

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

## 0.2.0 — functional branch from 0.1.21
- Restore original Delphi identifiers by branching from 0.1.21.
- Connect Button33 ABS/ASR toggle and synchronize offline selector.
- Export all 24 model series to CSV; clear stale results on car selection.
- Guard missing Canvas context.

## 0.2.1
- Chart1 overlay series controls, synchronized group and visibility with offline panel.
- Stable series colors and overlay resize redraw.
- No model or communication changes.

## 0.2.2 — Chart Zoom & Navigation
- Canvas wheel zoom XY, Shift X, Alt Y; drag selection, Shift drag horizontal pan, double-click reset.
- Shared per-group viewport; reset on new model or car; plot clipping.
- Geometry tests; browser interaction not verified. Selection applies on release without preview.

## 0.2.3
- Shared measurement cursor and A/B markers, interpolated values and signed differences.
- Live horizontal pan and selection rectangle; clear markers on new calculation or car load.
- Browser interaction not verified; original model and Delphi component names unchanged.

## 0.2.4 — UnitViewError
- Ported read-only passive error addressing, repetition counters and active/passive rows from UnitViewError.pas.
- FormError displays disconnected state; btnQuit returns to Form1; deletion disabled.
- Snapshot API accepts explicit diagnostic state; no live transport or snapshot import UI yet.
- Node regression and syntax tests passed; browser not tested.

## 0.2.5 — Link Processor, Part I
- Added TFormISO with offline decoding of ReadAllError and ReadAddError responses, matching Pascal byte/category mappings.
- Validates one-based response bytes before committing a snapshot; no transport, EEPROM reads or writes, or UI wiring yet.
- Added regression tests for both layouts, old block behavior, atomic rejection and snapshot isolation.

## 0.2.6
- Port read-only ReadATEPROM, DumpATLoad, xErrorATLoad and asynchronous ErrorATLoad.
- Inject transport callback; validate response and commit dump only on success.

## 0.2.7
- TFormISO: FIFO command queue using TQueue; ErrorATLoad queues complete transactions.
- Configurable transport timeout (5000 ms default), lock retained until transport settles.
- Cancel waiting commands, reject queue overflow, guard concurrent dump loads.

# 0.2.8

- Offline JSON snapshot import, response decoding and FormError category selection.
- No physical transport or EEPROM writes. Corrected stale HTML version.

# 0.2.9

- Единая операция очереди acquireDiagnosticSnapshot: 0x6D, 0x75 (Tip_Block > 3), чтение 2048 байтов EEPROM через 0x6B.
- Публикация данных только после полной проверки; имитатор и кнопка повторного чтения в FormError.
- Link_Unit.js не изменён. Реальный транспорт и браузерная проверка отсутствуют.

## 0.4.6 — combined main form stages
- TForm1 page index, partial ViewInfo identification and ViewError glyph states.
- Synchronize existing DataSheet and ErrorSheet overlays with offline snapshots.
- Original method inventory and synthetic identification example.

## 0.5.7 — ECU configuration (combined 0.5.x)
- Decode explicitly supplied DumpMOT configuration and identification bytes.
- Apply sensor, modulator and DSC error visibility masks from ViewError.
- Extend identification captions with manufacturer and parameter change metadata.
- Preserve legacy snapshots and transport stubs. Page-dependent transport scheduling and full ECU identification exchange remain pending.

## 0.6.7
- Shared error availability, explicit queued RAM configuration reads, diagnostic/idle page routing and regression tests.
- See DIAGNOSTIC_AUDIT.md for deferred identification and mode limitations.

## 0.7.7
- Cooperative cancellable offline polygon calculation; timestamp-based road playback.
- Explicit simulated DumpMOT read and configuration demo.
- Mode and DFM event inventories; 30 test groups passed.

## 0.8.7
- Added ComponentBridge.js and ten local Form1 event handlers, including ComboBox4Change.
- Routed double-click events and checkbox clicks after the checked state changes.
- Added safe group caption updates and optional injected diagnostic command callback.
- No physical transport or excluded modules implemented.

## Unreleased — 1.1.0, этап 1.1.2
- Добавлен офлайн-декодер Moto_Ident ($72) для адаптеров 1–3, включая классификацию блока для адаптера 2 по INI.
- Диагностический снимок версии 1 поддерживает необязательные ComAdapter и Moto_Ident (массив сырых байтов без индекса 0 Delphi). Несовпадение Tip_Block отклоняется. Старые снимки не требуют изменений.
- Добавлены синтетические регрессионные тесты. Физический обмен и Link_Unit.js не изменены. ViewInfo и имитация команды $72 пока не расширены.

### Этап 1.1.3 (рабочая версия)
- Link_Processor: добавлены RAMMOTLoad и CalibrState через очередь и имитируемый транспорт $6F; проверка диапазона и всех восьми байтов ответа.
- Добавлены тесты адресации, результатов и отказа без изменения DumpMOT. Node.js: успешно. Link_Unit.js идентичен 1.0.1.
- Интерфейс и физический транспорт не изменены; промежуточный архив не создавался.

### Этап 1.1.4 (рабочая версия)
- ComThread: поколение цикла и Invalidate для отбрасывания устаревших результатов и ошибок при смене страницы; незавершённая операция сохраняет блокировку до завершения.
- mainABSdiag/UI: уведомление сессии о смене страницы и сброс ожидающего экранного снимка.
- Диспетчеризация 0/1 сохранена; новые RAMMOTLoad и CalibrState не включены в автоматический опрос. 37 групп тестов Node.js, Link_Unit.js идентичен 1.0.1. Браузерная проверка не выполнена.

## 1.1.0 — итоговая офлайн-сборка (этапы 1.1.5–1.1.9)
- ScreenRefreshThread: явная инвалидация ожидающего снимка, один таймер, остановка сеанса при ошибке отображения.
- TForm1.ViewMoto_Ident: отдельное отображение трёх ключевых байтов и типа блока из офлайн-снимка, без подмены существующих подписей Delphi.
- TRadioGroup: HTML radio, ItemIndex, сохранение локального выбора; обработчик ParamChange подключён к реестру событий. Локальный режим не устанавливает Com_Connected_F и не разрешает Button1 (запись ECU). Не изменяет .car или снимок.
- 39 групп тестов Node.js, проверка синтаксиса всех JS. Chromium headless не завершил запуск в пределах 12 секунд; браузерная приёмка открыта.
- KeyTest, полная интеграция CalibrState/RAMMOTLoad с формами, полные каскады VCL и аппаратные режимы остаются за пределами релиза. Link_Unit.js без изменений.

## 1.2.0
- Offline KeyTest compatibility display (no security writes).
- Simulator command 0x72 and acquisition of identification response.
- Configuration read uses RAMMOTLoad and CalibrState when the snapshot covers the required range.
- Existing VCL event wiring retained; further event parity remains pending.

## 1.2.1
- Initialize Polygon road selectors from [Poly] DorogaL/DorogaR (default 0), validate indices and retain the last successful chart on calculation errors.

## 1.3.0
- VCL text OnChange uses input rather than commit-only change; component state is captured before dispatch.
- Filter bubbled events to their owning component; map focus enter/exit for registered handlers.
- Port local rg5Click and Edit343Click from mainABSdiag.pas. Invalid diameter input preserves previous value; decimal output uses a dot.
- No hardware operations or excluded modules added. Remaining VCL handlers and tab lifecycle cascades are not implemented.

## 1.4.0 — зависимости CheckBox_140

- Перенесены надписи, доступность, видимость, взаимозависимые Checked и цвета из TForm1.CheckBox_140; зарегистрирован CheckBox140Click с последующим ParamChange.
- Цвета clAqua и clBtnFace отображаются как aqua и стандартный фон соответственно.
- Добавлен тест зависимостей и порядка вызова ParamChange; полный набор Node.js тестов и проверка синтаксиса пройдены.
- Link_Unit.js идентичен 1.3.0. Универсальные каскады VCL, вызов при загрузке ECU и специализированные focus-обработчики остаются за пределами сборки. Браузерная приёмка ожидается.

## 1.5.0 — синхронизация конфигурации и вкладок (этапы 1.5.1–1.5.9)

- ECUConfig.js: реализована ограниченная read-only часть View_SKU_CFG для входов CheckBox_140 и зависимых полей. Проверены 30 прямых битовых признаков, ориентация по байту 58, форматы зависимых Edit и нагрузки осей по байтам 174–177.
- DiagnosticSnapshot.js: отдельный objFormConfig, совместимый со снимками v1. Явный objConfig остаётся источником диагностических флагов и RadioGroup1/9; отсутствующие байты не дополняются нулями. Непредставимый прежний индекс RadioGroup отображается без выбора, исходное значение не меняется.
- ComponentBridge.js/UI.js: применение проверенных значений при загрузке JSON и явном чтении конфигурации имитатором. CheckBox_140 обновляет только соответствующие зависимости, ParamChange использует общую ветку режима; итог нагрузки рассчитывается при наличии обоих слов. Локальные изменения не меняют снимок и не сбрасываются периодическим опросом ошибок.
- Вкладки «Настройка», ESP и EXPERT: TabSheet8Enter/Exit, PageControl2/4/5Change, Highlighted. События навигации отделены от фокуса дочерних контролов. При закрытии также очищаются две поздние вкладки SAS/LIM, которых нет в списке TabSheet8Exit исходника. Edit264Enter зарегистрирован пустым (тело в Delphi закомментировано). Полный каскад VCL и полная View_SKU_CFG не перенесены.
- Добавлен синтетический examples/diagnostic-dependencies-demo.json для ручной проверки нагрузки, PWM, ориентации и пневмоподвески; исходные примеры сохранены.
- Node.js: 50 групп успешных проверок (44 прежние, 6 новых), синтаксис всех JS проверен. Проверка Chromium не выполнена: исполняемый файл браузера недоступен в среде. Ручная приемка file:// необходима.
- База: 1.4.0. Link_Unit.js побайтно совпадает с базой (SHA-256 476edbd4a1f2bd217622f6ae036daa59d38d915ba0d15ec20ba0d53f27a76c8d). Модели, дорожная запись, транспорт и исключённые модули не изменены. Единственный итоговый архив 1.5.0.

## 1.6.0 — расширенное чтение View_SKU_CFG (1.6.1–1.6.9)

- База 1.5.0 принята пользователем: 10/10 проверок, архив базы не изменён.
- ECUConfig.js: расширен read-only View_SKU_CFG — 491 уникальный компонент напрямую; Edit154 по-прежнему рассчитывается отдельно. 492 из 498 имён компонентов с присваиваниями в исходной процедуре. Основная ABS-конфигурация, ASR, ESP, EBL, пневматика, прочие подтверждённые битовые признаки/числовые параметры.
- Перенесены исходные таблицы RadioGroup, выбор профилей ComboBox4–7 по байтам и INI, signed word, геометрия, диаметры колёс, SpinEdit.Value, подпись CheckBox168. Сохранён приоритет явного objConfig v1; необязательное SpeedConst из отдельного идентификационного источника (0/отсутствие → 1000000).
- Безопасные границы входа: недостающие байты не заменяются нулями, нулевые делители сохраняют локальные поля, непредставимые индексы не вызывают ошибку UI. ffFixed отображается через JS toFixed. Проверка Config_Fail, VIN/SetCod, глобальная логика и физический ECU остаются неперенесёнными.
- ComponentBridge.js: перенесён общий локальный ComboBox6Change; при загрузке дампа он не вызывается, чтобы не перезаписывать считанные коэффициенты значениями INI. SpinEdit начальные Text из DFM Value. Сохранены зависимости CheckBox_140 и состояние локальных правок.
- Добавлены examples/diagnostic-full-config-demo.json (исключительно синтетический) и tests/sku-direct-reference.json. 56 успешных групп Node.js, включая 6 новых: 231 битовое присваивание, 215 прямых арифметических полей, полный снимок, границы, INI, повторное чтение. Chromium бинарный файл недоступен: требуется ручная браузерная приёмка.
- Link_Unit.js без изменений (SHA-256 476edbd4a1f2bd217622f6ae036daa59d38d915ba0d15ec20ba0d53f27a76c8d); вычислительная модель, дорожная запись, исключённые модули и транспорт не изменены. Итоговый архив без промежуточных.


## 1.7.0 — офлайн-идентификация автомобиля (1.7.1–1.7.9)

- База 1.6.0 принята пользователем полностью: 12/12 ручных сценариев, 56 автоматических групп.
- View_SKU_CFG: добавлены последние 6 уникальных полей Edit259–263/Edit265. Всего 497 непосредственно декодируемых компонентов + вычисляемый Edit154; охват имён 498/498, не перенос всей процедуры.
- ECUConfig.js: чтение Vehicle_VIN, VIN_Manuf, VIN_Model, VIN_Engine, VIN_Year, VIN_Num, SetCod и Vehicle_Modification из полного диапазона исходных байтов; массивы raw-байтов не изменяются.
- mainABSdiag.js: локальный ViewVIN с таблицами производителей и годов, раздельным статусом ввода в эксплуатацию и калибровки по явному DSC_Flags4s. Смена/закрытие снимка сбрасывают ранее отображённые значения и цвета.
- Config_Fail: исходные таблицы для 1–12 и 255, сравнение raw-байтов, независимость от нормализованных масок; неизвестный код не выдаётся за совпадение, случай 255 оставлен буквально как в Delphi.
- ComponentBridge/UI: безопасный просмотр GroupBox153/152 по Label21Click и Label513Click, отключённые Button64/Edit264, без вызовов SaveVIN или авторизации; локальные правки не влияют на снимок, явное повторное чтение конфигурации восстанавливает считанные данные.
- Добавлены два синтетических снимка diagnostic-vin-demo.json и diagnostic-vin-fail-demo.json. Существующие примеры и прежние алгоритмы не изменены. 
- 62 группы автоматических тестов: все 56 прежних и 6 новых; проверены частичные/стёртые VIN, все WMI/годы, SetCod, DSC_Flags4s, все case Config_Fail, локальный просмотр, имитатор, обновление UI. Ручная проверка браузера остаётся за пользователем (Chromium отсутствует).
- Link_Unit.js без изменений, набор JS-модулей сохранён, только итоговый ZIP 1.7.0.


## 1.8.0 — информационно-диагностическая часть ViewInfo (1.8.1–1.8.9)

- Стабильная база 1.7.0 принята пользователем: 12/12 ручных сценариев, 62/62 группы автоматических тестов.
- ViewInfo: активные отображаемые поля Label29/569 (версии ПО, контрольная сумма/CRC), Label34/93 (пробег, моточасы), Label627 (децимальный номер ECU), Label44–47/52–55/146/148 (номера датчиков, модуляторов и клапанов).
- ReadNumber, LoadATEPROMString: read-only декодирование 14 полей по оригинальным [Param]-ключам/адресам DumpEPROM. CP1251, проверка диапазона и полных данных, отсутствие подмены VIN; Model/VehNum/DateSet/PlaceSet доступны в objNumbers.
- RunawayLoad: обработка 8-байтового ответа RAM, два BE24 счётчика с делителями 10 и 128. ECUID_Data: первые 15 байтов из 16.
- ReadFPROT/Test_VAR7/PGM_Osc: перенесены вычисления информационных версий/CRC из отдельных raw-ответов, без запуска программирования. Сохранено различие порогов 7 и 8; записи не подменяются байтами DumpMOT.
- DiagnosticSnapshot v1: добавлены необязательные строго проверяемые RunawayLoad, ECUID_Data, objFirmware; старые файлы без записей совместимы. Явный 0 отличается от отсутствующих данных; частичные сведения версий/CRC обозначаются тире.
- UI: сброс GroupBox6 и динамическая видимость Label627/GroupBox7/8/33. Три скрытые группы имели пересекающиеся координаты, поэтому размещены в свободных областях офлайн DataSheet без изменения имён. Ширина VCL-меток увеличена, полный текст доступен в title.
- Примеры: diagnostic-viewinfo-demo.json и diagnostic-viewinfo-legacy-demo.json. Существующие файлы примеров, Link_Unit.js, алгоритмы модели и дорожной записи не менялись.
- 68/68 групп тестов (62 предыдущие + 6 новых): новые/старые блоки, порог 7, счётчики, CP1251, границы адресов, пустые/неполные и ошибочные записи, стабильность снимка и обновление UI.
- Промежуточных архивов нет. Браузерная приёмка обязательна; физический доступ, программирование, комментарии исходника ViewCNT и AGS/SAS CAN-чтение не перенесены.


## 1.9.0 — информационно-диагностическая часть AGS/SAS (1.9.1–1.9.9)

- Стабильная база 1.8.0 принята пользователем: 13/13 ручных сценариев, 68/68 автоматических групп.
- View_AGS_CFG/View_SAS_CFG: перенесено чтение идентификаторов, версий, UID/waf/lot, flash/page, ревизии, дат/серийных номеров, CRC и счётчиков записи. Отдельные 200-байтовые области, 8-байтовый хвост или полный 1024-байтовый сектор; отдельный CRC программы. Неполные записи не заменяются выдуманными данными.
- ViewAGS/ViewSAS: Config_1, маски флажков, 6 знаковых LE16 AGS и 2 беззнаковых LE16 SAS, исходные коэффициенты пересчёта, ошибки и температуры из Test_VAR9. Цвета маркируют только данные снимка.
- DSC_Flags6: отдельные биты AGS/SAS калибровки, не подмена DSC_Flags4s; raw Vehicle_StateAGS/SAS выводятся без интерпретации.
- DataSheet: GroupBox1117/1118/1119 и Label692–697 из фактически предоставленных данных AGS/SAS; SAS независимо от AGS. Увеличиваемый scrollable DataSheet при пересечении с серийными номерами; сброс при предыдущем снимке.
- EXPERT AGS/SAS: READ повторно показывает локальный снимок, исходные поля доступны только для просмотра, кнопки WRITE/программирования/серийных номеров и Button47/48 отключены. Не вызывается физический CAN или калибровка.
- JSON v1 расширен необязательным objSensors для типов 8/9. Старые снимки/497 декодируемых компонентов View_SKU_CFG и ранее проверенные сценарии не менялись.
- Два синтетических примера diagnostic-ags-sas-demo.json и diagnostic-sas-partial-demo.json. 75 групп автоматических тестов: 68 прежних + 7 новых, включая offsets/маски, знаки и границы, частичные записи, READ, изоляцию и восстановление DataSheet.
- Link_Unit.js неизменен, JS-модули не добавлены, только итоговый архив. Браузерная приёмка остаётся необходимой.

## 2.0.0 — офлайн-измерения AGS/SAS и прицепа EBS (2.0.1–2.0.9)

- Принятая стабильная база 1.9.0: 14/14 ручных пунктов, 75/75 групп автоматических тестов.
- AGSOsc и STM_AGS_Status из ReadAGS: восемь Edit35/81–87; знаковые BE16, формулы угловых скоростей, ускорений и угла руля, фактический байт статуса. Без запуска калибровки, прогресса и записи в ECU.
- TrailerOsc: 19 измерительных Edit, 13 Label и видимость GroupBox94; EBS21/22/25, счётчики, состояния и цвета, количество прицепов, нагрузка, скорость, режим CAN, шесть давлений и два независимых TrailerPress/Trailer_Press. Label370 очищается (нет аппаратного задания).
- Перенесены маски Delphi (в том числе одинаковая маска Label358/359), значения недоступности 0xFE00..0xFFFF. Неизвестные значения/отсутствующие данные и CAN-off очищают прежние показания и цвета; явный 0 сохраняется.
- JSON v1: необязательные независимые 8-байтовые записи в objMeasurements, Tip_Block > 3, строгая валидация; конфигурация (497 компонентов), AGS/SAS CFG и измерения остаются раздельными. Ветки имитатора 0/1 сохранены; 4 разрешена только при наличии раздела измерений. Другие страницы idle.
- UI TabSheet4/16/17: показ данных на исходных компонентах без перезаписи локальной конфигурации; защищены 27 измерительных полей и 17 аппаратных кнопок. Явный CheckBox84 снимка управляет видимостью CAN прицепа. Доработано отображение VCL clYellow.
- Три примера diagnostic-measurements-demo.json, diagnostic-measurements-partial-demo.json, diagnostic-measurements-can-off-demo.json. Старые примеры неизменны.
- 83/83 группы автоматических тестов (75 прежних и 8 новых); исходные модули, Link_Unit.js, модель и дорожная запись сохранены. Только итоговый ZIP, браузерная приёмка необходима.

## 2.0.1 — восстановление подсветки активных вкладок

- 2.0.0 принята пользователем по 14 пунктам; отдельное замечание после приёмки — пропала подсветка активной вкладки.
- UI.js: единое представление текущей страницы PageControl, отдельное от VCL Highlighted; начальный выбор, переключение вложенных и основных вкладок, возврат к DataSheet при закрытии, повторный монтаж главной формы. Действия обработчиков Delphi сохранены.
- styles.css: текущая вкладка выделяется светло-синим фоном, синим текстом, нижней полосой; aria-current отражает выбранную страницу. Перевод фокуса не сбрасывает выделение.
- 86 групп автоматических тестов (83 предыдущие и 3 новых), в том числе проверка вкладок без обработчика OnChange, отключённой вкладки, повторного монтажа и закрытия окна.
- Изменены только навигация интерфейса, её тесты и документация. Link_Unit.js, конфигурация, вычисления, снимки и модули не изменены. Один итоговый ZIP. Необходима ручная браузерная приёмка.

## 2.1.0 — CANfindOsc, CANVAROsc, CAN_TCO_Osc (2.1.1–2.1.9)

- Стабильная база 2.0.1 подтверждена пользователем: подсветка исправлена, 86/86 автоматических групп.
- decodeMeasurements: шесть независимых восьмибайтовых CAN/TCO/PGN ответов, точные смещения и BE16/unsigned BE32, восемь Find/Tout масок. Существующие структуры JSON v1, objConfig и 497 компонентов конфигурации сохранены.
- CANfindOsc: Edit166/167, семь GroupBox и семь Label, точные маски и сочетания Find/Tout. Для отсутствующего ответа вместо Tout «—» (неизвестно).
- CANVAROsc: Edit148–151/156/157, прежняя CAN_SAE из CAN.js, исходные давления и сырые показания скорости.
- CAN_TCO_Osc: 15 Edit, 3 Label, 23 CheckBox панели приборов. TCO скорости и состояния, ODO, температура, крутящий момент, PGN FF20/21/22/23. Сохранены неочевидные детали Delphi: CheckBox197 использует FF20_Status1, TCO speed без отсечки 0xFE00.
- Новые поля доступны только для просмотра, неизвестные флажки indeterminate, группа cl3DLight показана светло-серым. Обновление TabSheet4 на обеих подстраницах и сброс при частичном/старом/закрытом снимке. Прежние обработчики подсветки сохранены.
- Два синтетических примера diagnostic-can-tco-demo.json и diagnostic-can-tco-partial-demo.json. 94/94 групп (86 предыдущих + 8 новых). Все старые примеры неизменны. Link_Unit.js побайтно тот же, физические команды не добавлены. Один итоговый архив, браузерная приёмка необходима.

## 2.2.0 — VDCTestVAROsc / ConfigOsc (2.2.1–2.2.9)

- 2.1.0 подтверждена пользователем 13/13; 94/94 группы предыдущих автоматических тестов.
- Перенесены все активные информационные поля VDCTestVAROsc: 48 Edit, 14 Label, 5 CheckBox; коэффициенты TCO, CCVS, давления, трансмиссия, оценки нагрузки/массы, EBL и Self Tuning, EC1, EBC1/DC1, состояние/номер передачи.
- Семь необязательных восьмибайтовых ответов и дополнительные байты уже поддерживаемых VDCTestVAR3/Test_VAR8/AdrStop. Отдельное необязательное слово TCO_Gear_Koef (не TCO_Koef). Старые/новые форматы Brake_Deccel1 и SelfTun_Engine_PTxx сохранены.
- ConfigOsc: Label380, Edit272/368/369, Label570/583, адреса PSB/PS1–4. Edit229Change — безопасное локальное отображение адреса; аппаратные команды и калибровка отключены. Нулевой SAS_Zero_Angle очищает старый текст. 
- 51 поле readonly, 5 флажков неопределённые при отсутствии данных, шесть аппаратных кнопок группы UTIL выключены. Edit241/242 обновляются в GroupBox187 главной Form1; оригинальный CheckBox227 управляет видимостью. 497 поля исходной конфигурации остаются раздельны с измерениями.
- Новый цикл PageIndex=7 допускается только для снимка с VDCTestVAR1/Test_VAR6/Test_VAR7; конфигурация не применяется при опросе. Повторный просмотр и прежние режимы сохранены.
- Три синтетических примера: diagnostic-vdc-demo.json, diagnostic-vdc-partial-demo.json, diagnostic-vdc-legacy-demo.json. 104/104 групп (94 предыдущих + 10 новых). Только итоговый ZIP; Link_Unit.js и набор модулей не изменены. Ручная браузерная приёмка необходима.

## 2.2.1 — Уточнение интерфейса ConfigOsc

- Edit229: начальное значение 217. Label583: краткая надпись PS для распознанных адресов, полное обозначение в Title (Label583: PS4 для 217). Неизвестный адрес по-прежнему отображается как «---». Вычисления ConfigOsc не изменены.

## 2.2.2 — Синхронизация Caption и Title Label583

- Label583 отображает полное обозначение адреса (PS4 для 217); Title содержит то же значение без префикса имени компонента. Ширина надписи увеличена до 35 px. Неизвестный адрес: «---» в обоих свойствах. Edit229 и вычисления ConfigOsc не изменены.


## 2.3.0 — SensOsc_Check / SensOsc / LampOsc

- Ручная приёмка 2.2.2 подтверждена пользователем. Сохранены Edit229=217, Label583 Caption=Title=PS4; исправлено прежнее описание README.
- Сенсорные измерения: 30 оригинальных подписей, выбор 4/6 датчиков через CheckBox27–30/46/47, формулы амплитуды/скорости/напряжения/биения по типу блока, Delphi Round. PaintBox2 рисует только сохранённые отсчёты (включая разрыв при null), без аппаратного чтения или фиктивных кадров.
- SensOsc_Check: INI PcbSS_Test_Result, исходные строгие пороги, отдельно формула биения для 8+, результат Edit425 readonly с цветом, видимость CheckBox331. Неизвестные данные не трактуются как успешная проверка.
- LampOsc: пять Label состояния, три неактивные кнопки-индикаторы LampABS/ASR/VDC, Edit13 readonly; цифровое/аналоговое состояние по DumpMOT[7], коэффициент старых блоков, очистка неизвестных значений. Текстовые индикаторы вместо bitmap-глифов.
- Необязательные objSensOsc и objLampOsc (JSON v1) независимы от конфигурации; цикл имитатора PageIndex=4 поддерживает их без objMeasurements. Два новых синтетических JSON и один INI. 112/112 групп (104 предыдущих + 8 новых). Только итоговый ZIP, Link_Unit.js и набор JS-модулей не изменены. Нужна ручная браузерная приёмка.


## 2.4.0 — Osc_Deffinition / OscStartPos / Osc

- База 2.3.0: ручная приёмка 10/10, автоматические тесты 112/112.
- OscPage / OscBox: исходные 24 CheckBox, Label и цвета, поддержка форматов 12/16/20/24 из уже существующего FileFrame. Сетка 25×25, Y — байты 0..255, X — сохранённые отсчёты, развёртка на 599 позиций. При большом числе прибывших кадров не теряются данные текущей развёртки, соединение через её границу отсутствует.
- Button10Click (Paused/Running) — начало, пауза, продолжение и повтор после завершения. OscStartPos — локальная очистка графика без перемотки; отдельная кнопка «Сначала» — пауза и сброс номера кадра. Закрытие окна приостанавливает таймер. Формат, новая загрузка и ошибочная запись очищают старый осциллограф. Смена выбора каналов перерисовывает сохранённую развёртку.
- Адресные поля и аппаратные сценарии disabled; нет DownLoadOscAddress, физической связи и записи ECU. Старый текстовый дорожный просмотр и сохранение файлов не менялись для корректных данных; добавлена ранняя проверка монотонности TimerSynch.
- Два синтетических BIN-примера для проверки 12-канального формата и перехода через 599 отсчётов. 119/119 групп (112 прежних + 7 новых), без добавления JS-модулей, Link_Unit.js неизменён. Один итоговый архив; требуется ручная браузерная приёмка.

## 2.5.0 — CANOsc / CANOsc_Read

- База 2.4.0: ручная приёмка 11/11, автоматические тесты 119/119.
- Form1 → Тесты → CAN: CANOssBox, Raw Ch1–Ch12, Graph D0–D7, выбор ID и видимости каналов, счётчик кадров и числовые значения. Сетка 25×25, 595 отсчётов, Y — исходные байты 0–255. Локальные Button28/27/29, очистка и перемотка; пауза при уходе с CAN или закрытии окна.
- Оба формата CAN 24/20 используют 28-байтовые кадры; сохранён decodeCanFile API и формулы ID/D0–D7. Служебный первый TimerSynch 2147483504 заменяется на 0 только в модели времени. Корректные исходные данные и сохранённый файл не изменяются. Фильтрация ID или режим Graph/Raw сбрасывают позицию, выбор канала — нет.
- Сброс и защита от устаревшей асинхронной загрузки, отдельный статус и группировка сообщений в боковой панели. Два синтетических BIN-примера по 61 кадру. CANUSB и физические команды недоступны. Graph001 не добавлен.
- 126/126 сообщений об успешных группах (119 прежних + 7 новых). Синтаксис, локальные ссылки, набор модулей и прежние примеры проверены. Link_Unit.js не изменён. Единственный итоговый ZIP; реальная браузерная приёмка ожидается.

## 2.6.0 — RoadTestPage / DrawRoadTest

- База 2.5.0: 13/13 ручных проверок, 126/126 автоматических групп.
- RoadTestBox (600×278): оригинальные 24 CheckBox R1–R24, прокрутка ScrollBar1, метки времени Edit38, курсор с числовыми байтами и TimerSynch, измерение deltaX, условная геометрическая линейка A по формуле Delphi. Отображение ограничено реальными кадрами, без искусственных нулей и доступа за границами.
- Button8 — локальный выбор .road/.bin; общий загрузчик с боковой панелью, Button7 — неизменённый исходный файл. Автоматическое распознавание трёх маркеров Delphi 2147483007/2147483504/2147483647; без маркера — выбранный формат. Для воспроизведения/просмотра первый служебный timestamp заменяется временем следующего кадра (или условным 0 для одиночного); исходные байты и decodeRoad сохранены.
- Независимая модель RoadReview в RoadTest.js; прежние OscPlayback, CANPlayback, текстовый RoadPlayback и имитатор ECU не изменены. Физические Button6/9/31 отключены, локальный CheckBox227 не затронут. Сброс при смене файла/формата, защита асинхронной загрузки, синхронизация выбора формата.
- Три синтетических .road-примера (24/20/16); не предназначены для проверки реального автомобиля. 132/132 групп (126 прежних + 6 новых); Link_Unit.js, семь исключённых модулей, прежние примеры и набор JS-модулей без изменений. Ревизия RELEASE_AUDIT/EVENT_AUDIT/MODE_AUDIT обновлена; один итоговый ZIP. Нужна ручная браузерная приёмка.

## 2.7.0 — RAM/EEPROM (локальные файлы)

- База 2.6.0: ручная приёмка 14/14, 132/132 автоматических групп.
- DumpForm/Gdump: сохранён прежний редактор raw; добавлены пассивные режимы RAM, EEPROM Const, DumpMOT BIN и 768-строчный текст Delphi. HEX-база и выбранный адрес, DEC/HEX, символические имена RAM. Границы файла и адресов, отсутствие данных без дополнения нулями.
- CheckSUM_DumpMOT: сравнение BE16 (сумма 0..125, сохранённые 126/127). EEPROM Const: сравнение BE24 последних трёх байт, ROM только сохранённая сумма. Состояния совпадение/несовпадение/недостаточно данных; контрольные суммы и исходные данные никогда автоматически не переписываются.
- LoadMotoRAM: ограниченная карта RamStart/org/ds из Windows-1251 INC; LoadMotoEEPROM: ограниченный буквальный db ASM с Mass_End/EEPROM_End. Form1 → EEPROM → MOTOROLA: оригинальные MotoGrid, Label68/116/293, Memo1, Button14/15 — локальная загрузка/копия исходника; «В блоке» неизвестно. Button13 открывает DumpForm. Аппаратные действия отключены.
- Асинхронный сброс при замене/закрытии дампа, карты или Const. Независимы от диагностического снимка и остальных моделей. Семь синтетических примеров. 139/139 автоматических групп (132 прежние + 7 новых); Link_Unit.js, прежние примеры и набор JS-модулей не изменены. Единственный итоговый ZIP; требуется ручная приёмка.

## 2.8.0 — ATMEL INC и Motorola S19

- Стабильная база 2.7.0: 14/14 пунктов ручной приёмки пользователя.
- LoadATMELInc: локальный разбор EQU до ;ADR EEPROM и независимой карты адресов ;BEGIN_RAM — ;END_RAM; Windows-1251, только просмотр. Label69DblClick и «Открыть INC» выбирают файл. ATMEL_EPROM отображает параметры; RAM — отдельная пассивная таблица. Скачивается оригинал, редактирование/запись не реализованы.
- parseMotorolaS19 проверяет S0/S1/S5/S6/S9, HEX, длину, суммы строк, счётчик, границы адресов, отсутствие перекрытий и обязательное завершение. GetMotoRomCheckSum суммирует полные S1, начальный адрес которых не ниже явно введённого Program_Start. Label114 показывает три десятичных байта, Memo1 — сравнение с сохранённым ROM из Const; Label289 остаётся без данных блока.
- Независимые INC/S19/Const, сброс старых результатов при загрузке, ошибка/очистка, защита от запоздалых чтений. Аппаратная EEPROM, программирование и защита не активированы. Добавлены синтетические корректные и ошибочные примеры.
- 145/145 автоматических групп; база, оригинальные модули и Link_Unit.js сохранены. Браузерная приёмка ожидается (нет исполняемого файла Chromium).

## 2.9.0 — автономный просмотр конфигурации СКУ

- Стабильная база 2.8.0: 15/15 пунктов ручной приёмки.
- Dump_SKU_CFG: только независимая проверочная часть исходной процедуры (число зубьев и диаметр колеса трёх осей). Edit175 проверяется отдельно вместо повторной проверки Edit22. Полный обратный кодировщик формы и аппаратная запись не реализованы.
- reviewSKU_CFG: локальная проверка покрываемого диапазона до 364, суммы DumpMOT, Config_Fail, данных View_SKU_CFG. Недостающие байты и поля не подменяются нулями; значения из сохранённого дампа отделены от явных objConfig снимка.
- «Конфигурация СКУ (просмотр)» в боковой панели: текущий принятый диагностический снимок, отдельный BIN или текст DumpMOT (768 строк), явный Tip_Block и SpeedConst, поиск по оригинальным именам компонентов, таблицы без редактирования. Смена источника и закрытие очищают независимый просмотр, защита от устаревших файлов. Снимок, Form1, имитатор, исходные файлы и данные других инструментов не меняются.
- Добавлены 4 синтетических примера (полный BIN, 768 строк, неполный и повреждённый BIN). Заголовок index.html приведён к актуальной версии 2.9.0.
- 150/150 групп автоматических тестов; Link_Unit.js неизменён, исключённые модули не добавлены. Необходима браузерная приёмка.

## 3.0.0 — Link_Unit USB/COM (ComAdapter = 2)

- База 2.9.0 принята 15/15. По решению пользователя снято прежнее ограничение неизменности Link_Unit.js; WiFiAdapter исключён, COM/USB Stend отложены.
- TUSBComLink: Web Serial, запрос разрешения пользователя, 8N1, 5-бодовая инициализация BREAK, Moto_Ident, тайм-ауты, фрагменты ответа, контроль эха/длины, эксклюзивность, закрытие потоков и обработка disconnect. Без автоматического подключения, повторов и программирования.
- Реализованы имена исходных процедур Com_Init, Com_InitBlock, Com_Link_Command, LinkRead, LinkWrite, Com_Close, Com_Baudrate, Com_Baudrate_Fail в пределах чтения. Закрытие обязательно для смены скорости. Другие транспортные функции оставлены явными недоступными заглушками.
- Отдельная боковая панель USB/COM (ComAdapter = 2), параметры INI, идентификация, запрос основных/дополнительных ошибок, явное чтение одного 8-байтового блока RAM MC1/EEPROM, отображение результатов. Неизвестный ключ требует явного подтверждения legacy 6, остальные профили из исходной таблицы/INI. TFormISO по умолчанию без физического транспорта; подключается лишь по явной инъекции в панели.
- 157/157 групп, в том числе двойник Web Serial и фактические UI-обработчики с DOM-двойником. Не подтверждены реальный USB/COM, аппаратные тайминги, физический ECU и запуск в браузере. Только один итоговый ZIP.

## 3.1.0 — штатный цикл диагностики USB/COM (2026-12-21)

- База 3.0.0 принята пользователем на стенде (14/14); Link_Unit.js сохранён побайтно.
- ChoicePort, BtnStart/BtnStop, MainStatBar; выбор физического COM браузером, только ComAdapter=2. Ручная USB/COM панель сохранена, исключено одновременное владение портом.
- LiveDiagnostic.js: T1 (ComThread) выполняет последовательное чтение активных ошибок 0x6D и 0x75, T2 (ScreenRefreshThread) обновляет только завершённую пару. Идентификация получена штатной 5-бодовой инициализацией. Отмена, отключение, ошибка и закрытие удаляют текущие данные и запрещают публикацию позднего ответа.
- FormError, ErrorSheet и отдельный экспорт JSON версии 2; загрузка экспорта и офлайн-имитатор без физического I/O. Неизвестные история, счётчики, время и конфигурация не заменяются нулевыми значениями. Версия 1 сохранена.
- 161/161 групп автоматических тестов, включая 4 новые группы. Физическая и браузерная проверка 3.1.0 ещё предстоит; итоговый ZIP не является подтверждением реальной стендовой приёмки.

## 3.2.0 — полный диагностический снимок USB/COM (2026-12-21)

- База 3.1.0, 161 ранее пройденная автоматическая группа; отдельная стендовая приёмка 3.1.0 ещё не подтверждена. Link_Unit.js побайтно неизменён.
- Для Tip_Block 8/9/10 добавлено явное чтение DefConfigLoad: RAM 400 wire-байт с базы 8000, логическое смещение -1 (399 байт DumpMOT), EEPROM 1024 байта, 26/16 байт активных ошибок. 180 запросов чтения.
- FormError: пассивные ошибки, повтор, время, отображение сырых битов вне подтверждённой конфигурации. Конфигурация и контрольная сумма в SKU review; не подставляются непрочитанные байты или локальные значения.
- Полный снимок публикуется целиком, активный цикл после чтения приостановлен. Явное возобновление, повтор снимка, отмена и disconnect; ручной режим не конкурирует за порт.
- Экспорт/импорт JSON v3, повторное чтение в имитаторе, просмотр конфигурации. v1/v2 сохранены. Демонстрационный файл diagnostic-usb-full-demo.json.
- Tip_Block 6 остаётся в режиме активных ошибок: неподтверждённый путь динамического адресного заголовка не включён. WiFiAdapter и аппаратная запись исключены.
- 165/165 групп автоматических тестов, 4 новые группы. Браузерная/стендовая проверка 3.2.0 остаётся за пользователем. Один итоговый архив.

## 3.3.0 — динамический диагностический снимок Tip_Block=6 (2026-12-21)

- База 3.2.0 (165 автоматических групп); её отдельная стендовая приёмка не подтверждена. Link_Unit.js сохранён побайтно.
- DefConfigLoad для Tip_Block=6, Tip_CPU=21: вектор из FFF8 (последние два байта), сигнатура Adress_Ident, динамические указатели конфигурации, EEPROMMap, считанные суммы ROM/Const. Только ограниченный проверенный по формату диапазон кандидатных ROM-адресов; любое несоответствие прерывает сеанс.
- EEPROM 1024, конфигурация 128–768 байт с нулевым смещением; динамические адреса истории из карты. История и маски декодируются по исходным формулам. SpeedConst и идентификация из реально прочитанных данных. ROM/Const суммы только отображаются, а не пересчитываются.
- JSON v4 с исходными массивами, строгая проверка при импорте, симулятор с исходными адресами, повторное чтение конфигурации и SKU review. Прежние v1/v2/v3 поддерживаются; демонстрационный файл diagnostic-usb-legacy6-demo.json.
- Динамический прогресс, пауза полного снимка, возобновление, отмена, очистка при ошибке/отключении. CPU-ветка 256 байт и неподдерживаемые адресные карты остаются без полного снимка.
- 171/171 групп, 6 новых; фактическое чтение FFF8, блок6 и браузер ещё требуют отдельной стендовой проверки. Только один итоговый ZIP.

## 3.4.0 — расширенная идентификация ЭБУ (USB/COM)

- Отдельный режим «Полный снимок + данные ЭБУ»; прежний полный снимок и цикл активных ошибок сохранены. ECUIdentification.js: RunawayLoad, ECUID_Data, Test_VAR7, ReadFPROT (только чтение необходимых записей).
- Типы 8–10: 180+5 запросов. Тип 6/CPU21: динамические указатели из Adress_Ident, проверка непересечения и кандидатного диапазона RAM, 6 дополнительных запросов.
- Необязательное расширение IdentityRead v1 внутри полного снимка JSON v3/v4. Сырые ответы, раздельные времена основного и дополнительного чтения, строгий импорт и имитатор. Отображение ПО, сохранённых CRC, пробега, моточасов и децимального номера; неизвестные периферийные номера не синтезируются.
- 176/176 групп автоматических тестов (5 новых). Реальный браузер / стенд не проверены; никаких команд записи не добавлено. Link_Unit.js побайтно сохранён.

## 3.5.0 — AGS/EBS и лампы (USB/COM)

- После полного снимка: отдельное чтение восьми RAM-ответов ReadAGS, ReadEBS22, VDCTestVAR2/3, Test_VAR8, AdrStop и AdrLamp. Прежние полный снимок и IdentityRead без изменений; EEPROM повторно не читается.
- Показания угловых скоростей, ускорений, рулевого угла, EBS21/22/25, давления и скорости прицепа, LampABS/ASR/VDC в исходных компонентах. Отображение EBS по считанной конфигурации CAN прицепа.
- MeasurementRead v1 внутри JSON v3/v4; самостоятельное время отсчёта, возможность обновления, проверка сырых ответов и legacy-указателей, имитатор и два синтетических примера. Сброс при возобновлении опроса, ошибке или отключении; незавершённый снимок не сохраняется.
- 181/181 групп, 5 новых. Link_Unit.js побайтно сохранён; не добавлены программирование, команды записи или исполнительных тестов. Браузер и физический стенд не проверены.

## 3.6.0 — CAN / TCO / Body Controller через USB/COM

- После полного снимка добавлено независимое чтение ReadCANVAR, ReadCAN_TCO, ReadCANVAR2: восемь ответов RAM. CAN ПГН Find/Tout, параметры двигателя, тахографа, воздуха, нагрузки, Body Controller, коробки передач и дверей — через существующие декодеры.
- JSON v3/v4 с необязательным CANRead v1 и раздельными временами. AGS/EBS и CAN могут считываться и обновляться в обоих порядках, без повторного чтения EEPROM. Проверка непересечения legacy окон, в том числе при добавлении AGS/EBS после CAN.
- Два синтетических комбинированных примера, офлайн-имитатор, прогресс, пауза, экспорт, отмена, очистка при возобновлении и ошибке.
- 186/186 групп автоматических тестов, 5 новых; Link_Unit.js побайтно сохранён. Физический стенд и браузер требуют приёмки. Только чтение, без новых команд транспорта.

## 3.7.0 — VDC / EBL / UTIL через USB/COM

- После полного снимка — отдельное чтение оставшихся шести ответов ReadVDCTestVAR (1, 4, Test_VAR5/6/7/9). VDCTestVAROsc, ConfigOsc, runtime AGS/SAS из Test_VAR9; прежние AGS/EBS, CAN и идентификация сохраняются.
- VDCRead v1 в JSON v3/v4 с собственным временем, исходные массивы. Test_VAR7 — общее окно идентификации и VDC, ответы не подменяют друг друга; выбор сохранённого ответа в имитаторе по локальному аргументу, без изменения COM-кадра.
- Проверка адресов, в том числе VDC до или после CAN и AGS/EBS, прогресс 6, пауза, экспорт, отмена, два новых синтетических примера, просмотр UTIL. Не синтезируется TCO_Gear_Koef.
- 191/191 автоматических групп, 5 новых; Link_Unit.js побайтно сохранён. Стенд и браузер не проверены; только read-only.

## 3.8.0 — SenOscRead через USB/COM

- Добавлено разовое чтение датчиков скорости колёс, пять фиксированных или шесть legacy RAM-ответов для ранее поддерживаемых профилей, исходное расположение и масштабирование Delphi.
- SensorRead v1 хранит исходные байты и раздельное время в полном JSON v3/v4; прежние секции неизменны. Поддержка имитатора, экспорта, 4/6 каналов, PaintBox2, SS_Check и сброса без ложных отсчётов.
- Добавлена кнопка «Считать датчики колёс» с прогрессом и блокировкой параллельных операций. Два синтетических примера, проверки указателей и перекрытий в обоих порядках, неполных ответов и отмены.
- 196/196 автоматических групп. Браузер и стенд требуют отдельной ручной приёмки. Link_Unit.js неизменён; WiFiAdapter, исключённые модули и команды управления отсутствуют.

## 3.9.0 — циклический опрос SenOscRead

- Отдельный последовательный режим T1/T2: начало, пауза с завершением текущей группы, продолжение, очистка на паузе; прочие операции заблокированы во время опроса.
- SensorHistory v1 с исходными ответами и временем каждого кадра; максимум 256 кадров, включая SensorRead, счётчик вытесненных. Отображение в PaintBox2 по порядку отсчётов, числовые поля и SS_Check — последний кадр.
- Добавлены два синтетических примера с 12 отсчётами для 4/6 каналов. JSON-экспорт на паузе и офлайн-повтор без синтетического прироста истории. Проверка полноты, порядка времени, размера и отмены.
- 201/201 автоматических групп. Link_Unit.js неизменён; стенд и браузер ещё не проверены.

## 4.0.0 — LampOscRead / DSC_Flags1–8

- Добавлено отдельное чтение AdrStop, AdrLamp и AdrDSC_Flags для Tip_Block 6/8/9/10. LampRead v1 сохраняет три полных исходных ответа и раздельное время.
- Пассивная панель флагов: восемь HEX-байтов, именованные биты 1–6, признаки AGS/SAS. DSC_Flags5 не смешивается с CAN_VAR4; лампы/торможение выбираются из более поздней группы MeasurementRead или LampRead.
- Раздельные имитируемые общие окна, строгая проверка legacy-адресов и пересечений, блокировка параллельного опроса, сохранение SensorHistory. Два синтетических примера, дополнительные проверки UI и транспорта.
- 207/207 автоматических групп. Link_Unit.js побайтно неизменён; реальный стенд и браузер требуют ручной приёмки.

## 4.1.0 — Read_PcbTest

- Добавлено пассивное чтение сохранённых данных платы: два RAM-ответа для Tip_Block 8/9/10, три для Tip_Block 6 / CPU21; исходные имена и байтовая раскладка Delphi.
- PcbRead v1 с отдельным временем и исходными ответами; сохранены предыдущие секции, включая RunawayLoad и SensorHistory. Совместимость с прежними снимками без PcbRead; строгая валидация JSON, RAM-окон и полноты ответов.
- Кнопка «Считать данные платы», прогресс и блокировка параллельной работы. Пассивная панель DEC/HEX; Pcb_Test_Read_Cmpl означает завершение чтения. Имитация, экспорт, два синтетических примера, сброс при закрытии/остановке.
- 213/213 автоматических групп (шесть новых). Link_Unit.js побайтно сохранён. Реальный стенд и браузер требуют отдельной проверки. Запуск аппаратных тестов и интерпретация исправности не реализованы.

## 4.2.0 — Read_MDT_Var

- Пассивное разовое чтение сохранённого VarMDT: четыре восьмибайтовых ответа для Tip_Block 8/9/10 или три для 6/CPU21 с пропуском VarMDT_Ptr=2. Отображение 32 позиций в DEC/HEX; пропущенные 17–24 обозначены «нет данных», без подстановки нулей.
- MDTRead v1, отдельные времена, валидация исходных ответов, legacy-указателей и пересечений, имитатор и экспорт. Прежние секции и SensorHistory неизменны.
- «Считать данные MDT» после заморозки полного снимка, прогресс, эксклюзивное чтение и сброс. Два синтетических примера, тесты точного обмена, повреждённых данных, отмены, UI и повторного чтения.
- 219/219 автоматических групп. Link_Unit.js побайтно сохранён; физический стенд и браузер требуют ручной проверки. Только RAM-чтение, без запуска теста модуляторов или оценки исправности.

## 4.3.0 — CANRead (буферы legacy)

- Отдельное пассивное чтение CANData, ADCData и TestData для Tip_Block=6 / CPU21: 8 RAM-запросов, 64 реально считанных байта, без передачи CAN. Не смешивается с CANRead из 3.6.0.
- CANRawRead v1 в полном JSON v4; исходные времена и ответы, индексы Delphi, DEC/HEX и явные отсутствующие позиции. Не переносится выход за границу CANData[0] из исходника.
- «Считать буферы CAN/ADC/Test» только при корректных непересекающихся указателях, проверка обратного порядка, отмена и блокировка параллельных операций. Имитатор, экспорт, сохранение истории и ранее считанных секций.
- 225/225 автоматических групп. Link_Unit.js побайтно неизменён; реальный стенд и браузер требуют ручной проверки.

## 4.4.0 — ReadFPROT (CRC/PA) / PGM_Osc

- Отдельное пассивное чтение сохранённых CRC: один RAM-ответ для 8/9/10; два для 6/CPU21 с CRC STM/PA, TRIM_PA, V_PO_PA и PA_ADC_PWR. Legacy ReadFPROT реализован частично: FPROT и TRIM DZ не считываются.
- FirmwareRead v1 в JSON v3/v4, отдельные времена и исходные массивы. Общие окна IdentityRead сохраняются раздельно, имитатор выбирает соответствующий ответ. Новые CRC не перезаписывают данные идентификации.
- Вкладка Programmer / PGM_Osc отображает исходные Edit129/130/426 и Label329/334/338, только для чтения. Команды программирования отключены; при отсутствии отдельного чтения используются уже сохранённые CRC. Добавлена панель и кнопка «Считать CRC/PA».
- Проверка границ RAM, обратного порядка, полноты ответа, отмены, UI, экспорта, сохранения других секций. 231/231 автоматических групп. Link_Unit.js неизменён побайтно; браузер и физический стенд требуют ручной проверки.

## 4.5.0 — расширенный диагностический снимок USB/COM

- Единый запуск полного последовательного read-only прохода: base + IdentityRead, MeasurementRead, CANRead, VDCRead, SensorRead, LampRead, PcbRead, MDTRead, FirmwareRead; для 6/CPU21 дополнительно CANRawRead. 222 запроса для 8/9/10, 302 в legacy-примере (53 дополнительных).
- ECUCompleteRead.js: предварительная проверка всех дополнительных RAM-планов после полного базового прохода; отдельные массивы планов, без фиктивных данных. Ошибка любого плана/ответа или отмена прекращает выполнение, не выдавая частичный результат.
- ReadComplete в TLiveDiagnostic и кнопка liveComplete: общий прогресс по всем фазам, исключительный T1/T2, публикация и экспорт после завершения, пауза/возобновление. JSON v3/v4 и отдельные времена сохранены; один отсчёт датчиков, не синхронный снимок и не история.
- 234/234 автоматических групп: 3 новые, расширена проверка реальных UI-обработчиков. Link_Unit.js побайтно неизменён, новые транспортные команды отсутствуют. Ручная браузерная и стендовая приёмка ожидается.

## 4.6.0 — PrepRep / FormProtocol

- Перенос исходной подготовки отчёта: BtnOtchetClick, mOtchetClick, Wr1Click, FormProtocol, RepType, Make_Report, Make_DocFile, PrintClick, PrnSetupClick. Исходные поля Edit1, Edit2, Edit6–13; только название локально редактируемое.
- Один принятый снимок JSON v1–v4 (или полный завершённый USB/COM-снимок на паузе); идентификация, отдельные времена, доступность разделов, маски и расшифровка 27 категорий ошибок, конфигурация и дополнительные сведения. Не считаются отсутствующие данные нулями; предпроверка и испытание в движении не оцениваются.
- Встроенный просмотр, автономный HTML UTF-8 и браузерная печать / PDF; без MS Word/OLE, Word-шаблона, изменения INI-номера, сохранения на ECU. Данные экранируются и не изменяются. Отчёт блокируется при незавершённом чтении и меняющемся live-источнике.
- В исходной ToolBar1 применены ButtonWidth/Height из DFM, чтобы кнопка BtnOtchet не перекрывалась соседними кнопками. 237/237 групп (3 новые). Ручная проверка окна и печати в браузере, а также стенда ожидается.

## 4.7.0 — отчёт конфигурации СКУ

- SKUReport.js: 320 исходных вызовов Word_Row из Form1.ButtonXBR1Click, в исходном порядке и с единицами измерения; повтор номера 232 сохранён.
- Независимый read-only отчёт из View_SKU_CFG: бинарный DumpMOT, 768 строк или принятый снимок. Только Stored, без подстановок из формы или явных overrides; Caption через CheckBox_140 в отдельной копии, списки из DFM, Edit154 при двух известных нагрузках. Не заданный в View_SKU_CFG Edit65 и отсутствующие значения отображаются как «Нет данных».
- Встроенный предпросмотр и HTML-экспорт с экранированием, CSP, метаданными полноты и контрольных проверок. Form1.ButtonXBR1 (Настройка → EXPERT → UTIL → CFG Excel) открывает обзор дампа; вместо MS Word/OLE используется локальный HTML. Другие ButtonXBR1 не перенесены.
- Автоматические проверки структуры строк, полного и неполного дампа, паритета BIN/ASM, повреждённой суммы, неизменности источника, безопасного экспорта и сброса интерфейса. Без новых запросов USB/COM; Link_Unit.js не изменён. Браузерная и стендовая приёмка ожидается.

- Итог: 240/240 автоматических групп (3 новые); синтаксис всех JS проверен.

## 4.8.0 — сравнение конфигураций СКУ

- SKUCompare.js: локальная неизменяемая DumpMOT_to_DumpMOTcopy и пассивная адаптация Form1.Button39Click. A — принятый снимок или BIN/768 строк; B — BIN/768 строк. Исходный DumpMOT, INI и состояние формы не заменяются; DumpMOTcopy_to_DumpMOT не перенесён.
- Сравнение байтов по смещениям HEX/DEC и параметров View_SKU_CFG при едином профиле; совпадения, различия, отсутствующие у одной/обеих сторон данные. Контрольная сумма, Config_Fail и проверка шести параметров без исправления исходных данных. Явные переопределения снимка не применяются, общий профиль отмечен.
- Отдельное окно «Сравнение конфигураций СКУ», исходный Button39 «Загрузить», поиск компонентов, отображение совпадений, автономный HTML с различиями и метаданными. Очистка при смене файла/формата, неактуальном снимке, ошибке и закрытии; проверка поколений асинхронных загрузок.
- Новые транспортные команды, WiFi и исключённые модули отсутствуют; Link_Unit.js побайтно сохранён.
- Итог: 243/243 автоматических групп (3 новые), синтаксис всех JS, локальные зависимости HTML и уникальность id проверены. Chromium отсутствует, поэтому браузер и физический стенд требуют ручной приёмки.

## 4.9.0 — память диагностического снимка

- SnapshotMemory.js: построение неизменяемого каталога фактически сохранённых байтов v1–v4, повторная проверка существующей схемы, исходные имена областей и ответов.
- Form1.Button26Click (EEPROM → MOTOROLA → DUMP) — пассивный Motdump 16×16, страницы, HEX/DEC, выбор байта и переход по смещению. Вместо чтения Flash открывается текущий принятый снимок; только эта локальная кнопка разблокирована.
- RAMConfig, логический DumpMOT (v3 производный), DumpEPROM, векторы и карта legacy, отдельные ответы ошибок и дополнительные группы чтения. Фиксированные 8-байтовые селекторы не обозначаются физическими RAM-адресами; пересекающиеся ответы и временные кадры не объединяются.
- Каталог по группам и поиску, точный BIN выбранной области и отдельный JSON ABS-Diag-SnapshotMemory-v1 с метаданными. Пропуски не заполняются, дополнительная производная область не дублирует статистику сохранённых байтов.
- Актуальность источника по правилам PrepRep, запрет устаревшего экспорта, сброс при закрытии/смене источника, без новых USB/COM-запросов и без записи.
- Итог: 246/246 автоматических групп (3 новые), каталог проверен на 45 демонстрационных снимках, синтаксис всех JS, локальные зависимости HTML и уникальность id проверены. Chromium отсутствует, поэтому браузер и физический стенд требуют ручной приёмки. Link_Unit.js побайтно сохранён.

## 5.0.0 — локальные профили автомобиля / LoadFileCar

- CarProfiles.js: исходное имя LoadFileCar, локальный список *.car вместо поиска Delphi в каталоге приложения. Windows-1251 и UTF-8, проверки размера, повторов имён, числовых полей и существующих ограничений initializePolygon. Допустимые пропуски явно перечислены, прежние значения по умолчанию сохранены.
- ComboBox3 в Полигоне и список «Автомобиль» в Chart1 синхронизированы. Выбор/восстановление FileCarName из [Poly] FileCar, явное сохранение в INI без изменения исходных .car. Выбор нового набора заменяет предыдущий; ошибочный набор отклоняется целиком.
- Отмена устаревших загрузок и расчётов, сброс графика, маркеров, масштабов, результата и CSV при смене профиля или очистке. Автоматического расчёта при выборе нет; алгоритм модели и транспорт не изменены.
- Добавлены два синтетических профиля, демонстрационный INI и некорректный профиль для ручной приёмки. Не предназначены для реального автомобиля или ECU.
- Итог: 249/249 автоматических групп (3 новые), в том числе два автономных расчёта и реальные обработчики UI в тестовом DOM. Синтаксис всех JS, 43 локальных ресурса HTML, 186 уникальных id проверены. Локальный Chromium не запускается (исполняемый файл отсутствует), поэтому браузерная и стендовая приёмка ожидается. Link_Unit.js побайтно сохранён.

## 5.1.0 — Chart1ClickLegend / видимость серий

- Chart.js: оригинальные 24 индекса Chart1ClickLegend (Series0–8, 13–21, 24–29), без зависимости от нумерации отфильтрованной группы. Переключение LinePen.Visible не меняет данные модели.
- Интерактивная легенда Chart1 и Полигона: видимые/скрытые линии, постоянные кнопки для повторного включения, подсказки и клавиатурное управление. Общие флажки, группы и массовые команды «Показать все серии» / «Скрыть все серии». Добавлен обзор всех 24 серий на одной шкале (разные единицы).
- При изменении видимости сохраняются шкалы группы, масштаб, маркеры A/B и курсор. При скрытии всех линий сетка остаётся; измерения показываются для видимых серий, CSV содержит все исходные серии. Сброс модели при смене профиля сохраняется.
- Итог: 252/252 автоматических групп (3 новые), проверены точное соответствие индексов, Canvas-рендеринг в тестовом контексте, реальные обработчики легенды и общая видимость в тестовом DOM. Синтаксис всех JS, 43 локальных ресурса HTML, 186 уникальных id проверены. Реальная браузерная/стендовая приёмка ожидается: исполняемый Chromium недоступен. Poly_Unit.js и Link_Unit.js сохранены побайтно, новых аппаратных операций нет.

## 5.2.0 — местный цикл PolyBtnClick / Button33Click

- Form1.PolyBtnClick и Button33Click зарегистрированы в EventRegistry. PolyBtn «Офлайн» / «Стоп» управляет общим расчётом, Button33 переключает ABS/ASR вне выполнения. Chart1 синхронизирован, повторный запуск во время работы не создаёт параллельный расчёт. Параметры выполнения временно заблокированы, выбор профиля остаётся доступен.
- OfflineModes.js: preparePolygonOptions — разбор и проверка входных чисел (включая десятичную запятую), выбора дороги и режима; фиксированный набор параметров. runPolygonOffline — необязательные скалярные уведомления о фазах, счётчиках и пределах 700/6000 без изменения математического цикла.
- Общий статус фаз разгона, торможения/пробуксовки и завершения; Stop доступен в обеих фазах. Новый запуск, отмена, ошибка или смена профиля исключают старый результат, сбрасывают CSV, масштаб и маркеры. Запоздавшие уведомления/результаты не публикуются. Закрытие Полигона не отменяет работающую автономную модель.
- Аппаратная часть оригинального PolyBtnClick не переносилась: ни Com_Connected_F, ни DownLoadOscAddress, ни новых запросов ECU. Poly_Unit.js и Link_Unit.js побайтно совпадают с 5.1.0.
- Итог: 255/255 автоматических групп (3 новые), реальные офлайн-расчёты ABS/ASR, неизменные точки при добавлении прогресса с фиксированными часами, отмена в двух фазах, проверка обработчиков в тестовом DOM. Синтаксис JS, 43 локальных ресурса HTML, 186 уникальных id проверены. Браузерная и стендовая приёмка ожидается: исполняемый Chromium недоступен.

## 5.3.0 — INI Полигона / LoadABSIniFile / SaveABSIniFile

- PolygonIni.js: перенесён только локальный фрагмент исходных глобальных процедур LoadABSIniFile / SaveABSIniFile. [Poly] FileCar, MaxSizeOnRun, V0, DorogaL, DorogaR и [Poly_Enable] все 24 оригинальных Series. MaxSizeOnRun читается/записывается для совместимости, не меняет размер окна.
- Edit32 / ComboBox1 / ComboBox2 и Chart1 используют общие скорость и дорожные покрытия; загрузка INI работает независимо от того, открыт ли Полигон. Десятичная запятая, проверка индексов 0–5, перечень некорректных ключей, сохранение прежнего веб-поведения при отсутствии V0 / всего Poly_Enable. При наличии заполненного Poly_Enable отсутствующие флаги имеют Delphi false.
- Явный экспорт settings.ini в Windows-1251 из независимой копии, с сохранением остальных секций и ключей. Исходник не меняется; комментарии/форматирование нормализуются прежним INI-парсером. Некорректное сохранение блокируется. Изменение входов при импорте INI аннулирует устаревший расчёт; только видимость сохраняет текущий результат.
- Добавлен синтетический examples/polygon-settings-demo.ini для ручной проверки. 258/258 автоматических групп (3 новые), проверены точные Delphi-ключи, CP1251 round-trip, пустые/неполные/некорректные настройки, независимость источника, действительные UI-обработчики в тестовом DOM, отложенная загрузка и сохранение. Синтаксис JS, 44 локальных ресурса, 189 уникальных id проверены.
- Link_Unit.js, Poly_Unit.js и OfflineModes.js побайтно совпадают с 5.2.0; исключённые модули и новые команды ECU не добавлены. Реальная браузерная и стендовая приёмка ожидается: исполняемый Chromium недоступен.

## 5.4.0 — INI осциллографов / RoadTest

- OscIni.js: перенос локальных фрагментов LoadABSIniFile / SaveABSIniFile по семи разделам OSC_Address, Sel_OSC, OSC_Address_AT1, OSC_Enable, OSC_Color, ROAD_Enable, SEN_OSC_Enable (107 значений); исходные имена компонентов, независимый импорт и экспорт с остальными настройками.
- 24 цвета Delphi TColor (BGR → CSS RGB), исходные числовые значения системных цветов сохраняются; отображение запасного веб-цвета с предупреждением. Адреса и селекторы только для просмотра; незаданные поля показывают «—», при сохранении — 0. При отсутствии флагов по умолчанию сохраняется прежняя видимость веб-интерфейса.
- RoadTest.js: независимые состояния видимости OscPlayback и RoadReview, общий импортируемый набор цветов; настройки каналов сохраняются при смене формата 24/12/24. UI.js: отдельные предпочтения шести каналов датчиков, включая временно недоступные; импорт не очищает запись или текущие измерения.
- Добавлен синтетический examples/osc-settings-demo.ini и проверка CP1251, сохранения неизвестных ключей, точного соответствия Delphi, полных/неполных наборов и реальных обработчиков UI в тестовом контексте. Вычислительное ядро и транспорт не изменены; редактор цветов и аппаратная настройка адресов не реализованы.
- Итог: 261/261 групп автоматических тестов (3 новые). Синтаксис всех JS, локальные ссылки HTML, уникальность id, неизменность Link_Unit.js и целостность ZIP проверены. Ручная браузерная/стендовая приёмка ожидается.

## 5.5.0 — Label56Click / ColorDialog1

- Перенесён локальный обработчик Label56Click всех 24 подписей Delphi на OscPage. Сохранён двойной щелчок; добавлены Enter/Space и цветная черта для выбора даже без текущих отсчётов.
- ColorDialog1: штатный HTML-выбор RGB, точный HEX, явное подтверждение, отмена и Escape без изменения палитры; проверка ошибочного HEX. Импорт нового INI закрывает неподтверждённый диалог.
- OscIni.js: SetOscChannelColor заменяет только один цвет и его числовое представление TColor, сохраняет прочие настройки и предупреждения. Локальная палитра осциллографа и RoadTest обновляется без сброса отсчётов, курсора, развёртки, масок видимости или состояния воспроизведения; выбор для недоступных каналов сохраняется при смене формата.
- Сохранение через существующий экспорт Windows-1251. Неизменённые системные цвета Delphi сохраняются числом. Обновлены версии в заголовке HTML. Link_Unit.js, вычислительное ядро, RoadTest.js и транспорт сохранены побайтно.
- Итог: 264/264 групп автоматических тестов (3 новые). Синтаксис JS, уникальность HTML id, локальные ресурсы, неизменность Link_Unit.js и ZIP проверены. Реальная браузерная и стендовая приёмка ожидается.

## 5.6.0 — Selector_Oss / Selector_Oss_Old

- OscIni.js: чтение трёх независимых каталогов Selector_Oss, Selector_Oss_Old и RoadTest_VAR (исходные строковые ключи 0..N). При открытии OscPage используются значения Delphi N=15/35/15; N трактуется как последний индекс, с ограничением 0..255 и предупреждением при неверном значении. Нет выдуманных названий отсутствующих сигналов.
- Автоматический выбор по Tip_Block (<8 / ≥8), новый профиль при неизвестном типе, ручной локальный просмотр обоих списков. RoadTest_VAR доступен только в новом профиле при Sel_OSC_1=0. Смена профиля не меняет сохранённый индекс, даже если он выходит за пределы другого списка; отдельная индикация предупреждений.
- UI.js: оригинальные _SelOss_Grid, _SelRoad_Grid, _SelOss_GridSelectCell, _SelRoad_GridSelectCell, Edit100/Edit418, выбор мышью или клавиатурой. Индексы отображаются в исходных справочных полях, полный текст — в подсказке и строке селектора. Защита от устаревших строк и выбора из скрытой группы, никаких аппаратных вызовов. Допускается выбор строки без названия в существующем разделе (как в Delphi).
- Экспорт Sel_OSC сохраняет новые индексы и исходные каталоги, прочие настройки и неизвестные ключи. Независимость от цветов, масок, формата и данных записи; исходный INI не изменяется.
- Синтетический пример examples/osc-selectors-demo.ini. Версия заголовка HTML обновлена. Link_Unit.js, RoadTest.js, CAN.js, Poly_Unit.js, OfflineModes.js и транспорт без изменений.
- Итог: 267/267 групп автоматических тестов (3 новые). Синтаксис JS, локальные ресурсы HTML, уникальность id, неизменность Link_Unit.js и целостность ZIP проверены. Ручная браузерная и стендовая приёмка ожидается.

## 5.7.0 — MotoGridOss / локальный выбор RAM-адресов

- Подключён существующий LoadMotoRAM (dump.js без изменений) к локальной Panel8 / MotoGridOss. Явный выбор Abs_Regs.inc в Windows-1251 вместо автоматического поиска возле Const_File. Имя переменной, HEX, DEC; поиск по имени и адресу; страницы по 64 строки для больших карт, ограничение файла 4 МиБ. Карта независима от Gdump.
- Реализованы исходные EditAdrOssClick, Edit1KeyPress, MotoGridOssClick, MotoGridOssKeyPress для всех 24 адресных полей. В старом профиле (автоматический или ручной) поля доступны для выбора мышью/Enter, но не для прямого ввода. Выбор строки меняет только соответствующий OSC_Address; Enter на строке закрывает панель, Escape/Закрыть сохраняет уже явно выбранный адрес. Новый профиль и импорт INI закрывают выбор.
- OscIni.js: ViewOscRAMMap и SetOscRAMAddress — раздельные локальные функции просмотра и валидации/замены одного адреса. Остальные адреса, селекторы, цвета и маски сохранены. Существующий экспорт INI сохраняет новый адрес десятичным числом. Защита от устаревших строк, поздней загрузки, повреждённой карты; очистка карты не меняет адреса.
- Panel8 перестроена только для локальной карты Motorola. Аппаратный Button3 (Update OSC Adr), rg3 и ATMEL-часть заблокированы. Ни физическая память, ни данные записи, воспроизведение или параметры ECU не изменяются.
- Итог: 270/270 групп автоматических тестов (3 новые), включая 24 поля DFM, настоящие обработчики в тестовом DOM, поиск/страницы, импорт INC и экспорт CP1251. Link_Unit.js, dump.js, RoadTest.js, Poly_Unit.js, OfflineModes.js, CAN.js и транспорт без изменений. Синтаксис, HTML, ZIP проверены. Ручная браузерная и стендовая приёмка ожидается.

## 5.8.0 — RAM_adr / локальный выбор адресов ATMEL

- Из Delphi перенесены локальные Edit14Click и Select: явный выбор цели Edit18/Edit19 и строки RAM_adr, изменение только соответствующего Osc_Adr_5/6 в OSC_Address_AT1. Поля исключают прямой ввод; аппаратный Button3 и rg3 заблокированы.
- Добавлен локальный режим ATMEL в Panel8 и кнопка «Адреса ATMEL» в старом профиле. Поиск по имени/HEX/DEC, страницы, клавиатура, сообщения состояния, очистка и переиспользование ранее загруженного INC.
- Общий источник с ATMEL_EPROM использует существующий LoadATMELInc, поколение загрузки, ограничение 512 КиБ и исходные байты для экспорта. Карта Motorola независима. Не изменяются предыдущие адреса при очистке/ошибке файла и воспроизведение при выборе строки.
- OscIni.js: отдельная SetOscATMELAddress с проверкой исходной строки и 16-битного адреса. Сохранение через прежний локальный экспорт INI. Физическая память и транспорт неизменны. Ручная браузерная и стендовая приёмка ожидается.

- Итог: 273/273 групп автоматических тестов (3 новые), включая обработчики в тестовом DOM, 16-битные адреса, общий INC, независимость Motorola и экспорт CP1251. Синтаксис и локальные HTML-ресурсы проверены. Link_Unit.js побайтно совпадает с 5.7.0.

## 5.9.0 — rg1Click / шинный калькулятор

- Восстановлены все 9 номиналов rg1Click из Delphi 7 (215/75R17.5 … 385/65R22.5), отдельно от формулы Edit343Click.
- TyreGeometry.js: чистая проверка размеров/диаметра, исходная геометрическая формула, положительные десятичные значения, запятая или точка, ограничение некорректного/переполняющего ввода. Сохранён двухзначный вывод JS toFixed(2).
- ComponentBridge.js: Edit27Click, Edit22Click и Edit175Click меняют только выбранное локальное поле после явного корректного расчёта, выбора номинала или ручного ввода результата. При изменении исходных размеров/ошибке перенос старого результата запрещён. Снимок не изменяется.
- UI: кнопка «Рассчитать», Enter для трёх полей размеров, состояние и доступные подписи. Исходные компоненты DFM сохранены.
- 276/276 групп тестов (3 новые), включая девять исходных номиналов, ошибки, реальный ComponentState, повторное чтение локального снимка, обработчики и кнопку в тестовом DOM. Нет новых операций USB/COM; Link_Unit.js и ранее принятые вычислительные ядра неизменны. Реальная браузерная/стендовая приёмка ожидается.

## 6.0.0 — SensOsc_Check / подробная таблица сравнения

- ECUConfig.js: один проход исходного алгоритма SensOsc_CheckFields формирует Edit425, SenOscTest_Data, SenOscTest_Result, 20/30 строк и сводку Ok/False/нет данных. Сохранены исходные номера слов, Labels, привязка к датчикам, строгие границы ±25%/±20%, точное сравнение скорости, формулы по Tip_Block и приоритет False.
- Различаются отсутствующий отсчёт, нулевой делитель, отсутствующий/некорректный порог INI и известное отклонение. Для Tip_Block>=8 сохранено отличие формулы проверки биения от индикации SensOsc.
- TabSheet6: «Подробности SS_Check» с локальным модальным окном, фильтрами и явным экспортом всех строк CSV (UTF-8 BOM; ;). Сводка не зависит от масок видимости графика. При выключении SS_Check, закрытии/замене снимка без датчиков и закрытии родительского окна устаревшее представление/экспорт недоступны.
- 279/279 групп тестов (3 новые), включая полную и частичную таблицы, три профиля, строгие границы, неизвестные значения, CSV, реальный путь refreshMainDiagnostic и тестовый DOM. Link_Unit.js и транспорт без изменений; новых аппаратных действий нет. Реальная браузерная/стендовая приёмка ожидается.

## 6.1.0 — история отсчётов SensOsc_Check

- ECUConfig.js: CreateSensOscCheckReview, SensOscCheckFrameInfo, SensOscCheckAt — выбор сохранённого отсчёта и тот же чистый расчёт SensOsc_CheckFields с актуальными порогами INI. Основные Edit425 и PaintBox2 остаются привязаны к последнему отсчёту.
- ECUSensorRead.js: сохраняется точное время уже принятых кадров v3/v4; известное число вытесненных учитывается отдельно. Для v1 неизвестные времена/номера не выдумываются. Формат снимка и запросы устройства сохранены.
- UI: первый/предыдущий/следующий/последний отсчёт, ползунок, статус, выбранная история и фильтры. Смена INI пересчитывает прежний выбор; новый источник/публикация данных переводит на последний; отключение SS_Check или очистка уничтожает доступ к старому экспорту.
- Экспорт всех строк выбранного отсчёта с метаданными (6 дополнительных столбцов); прежний вызов ExportSensOscCheckCSV без метаданных совместим с 6.0.0.
- 282/282 групп тестов (3 новые): точность 37 отсчётов v1, 12 кадров v3/v4, частичные данные, история до 2049 отсчётов, вытеснение, CSV, регрессия реального refreshMainDiagnostic и управление в тестовом DOM. Link_Unit.js без изменений; ручная браузерная и стендовая приёмка ожидается.

## 6.2.0 — сводка истории SS_Check

- ECUConfig.js: SummarizeSensOscCheckHistory — по всем сохранённым отсчётам через SensOscCheckAt, с взаимно исключающей сводкой отсчётов Ok/False/нет данных и независимыми счётчиками каждого слова. Первый/последний False и первое неизвестное сравнение с индексом, известным номером и точным временем.
- UI: отдельный режим «Итоги истории», явный расчёт без повторного сканирования на публикациях того же источника, переходы к первому/последнему отклонению и первому неизвестному слову. Основные Edit425, PaintBox2 и выбор исторического отсчёта не изменяются при открытии сводки. Переходы устанавливают соответствующий фильтр, возврат сохраняет ранее выбранный отсчёт.
- Новый CSV ss-check-history.csv — полная таблица сводки по параметрам и метаданные окна; экспорт одного отсчёта 6.1.0 сохранён. Новые данные закрывают устаревшую сводку; новые пороги на том же источнике пересчитывают активную сводку. Снятие SS_Check/очистка блокируют старые переходы и экспорт.
- 285/285 групп автоматических тестов (3 новые), включая 37/1/2049 кадра, неизвестные пороги, приоритет False, проверку времён v3/v4, вытеснение, переходы, экспорт, смену источника и in-place изменение INI в тестовом DOM. Транспорт и Link_Unit.js побайтно сохранены. Реальная браузерная/стендовая приёмка ожидается.

## 6.3.0 — локальный Dump конфигурации AGS/SAS

- Перенесён интерфейсный путь оригинальных Button81Click (AGS) и Button41Click (SAS): открытие существующего Motdump в соответствующей группе сохранённых данных. Кнопки доступны только при наличии принятого CFG_Buff; родительская вкладка остаётся открытой. Аппаратное чтение Form6 не активировано.
- SnapshotMemory.js: независимые CFG_Buff (200 или 1024 байта), CFG_Tail (8 байтов с логическим смещением 03F8) и PGM_CRC (отдельное 4-байтовое значение) для AGS/SAS в v1. Новый тип sector отличает смещения сектора от физических адресов, селекторов и смещений самостоятельных записей.
- Motdump: выравнивание строки хвоста с пустыми 03F0–03F7, переход по сохранённым смещениям сектора, HEX/DEC и точные BIN-экспорты. Пропуски не дополняются, каталог JSON хранит раздельные области и логическую базу фрагмента; весь каталог остаётся доступен через Button26.
- Независимое включение кнопок AGS/SAS, очистка при отсутствии CFG/смене источника, защита от устаревшего экспорта; runtime v3/v4 не подменяет CFG. Поля адреса/длины, WRITE, программирование и калибровка не активированы.
- 288/288 групп тестов (3 новые), включая точность данных, выравнивание, частичные/нулевые массивы, отдельную CRC, фильтры, переходы и селективный сброс в тестовом DOM. Link_Unit.js и транспорт неизменны. Реальная браузерная и стендовая приёмка ожидается.

## 6.3.1 — исправление USB/COM (Break received)

- По захватам COM4 исправлена настройка Link_Unit.js: после SerialPort.open(), до получения readable, явно CLR_RTS и CLR_DTR, снятие BREAK. Flow control, 8N1 и выбор скорости не изменены; начальное аппаратное SET внутри open() не управляется через Web Serial.
- Приёмный поток не создаётся во время 5-бодовой передачи. После стоп-бита cancel временного RX-потока запрашивает очистку буферов, затем создаётся новый поток. Пауза 200 мс до 72 02 — окно удаления только остаточных данных и ограниченного восстановления BreakError (до трёх попыток очистки, до двух возобновлений приёма). Дальнейший обмен остаётся строгим; ошибка не маскируется.
- Старые запросы, ключи, команды только чтения, профили, транспортные ограничения и остальные JS-модули сохранены. Новые проверки охватывают захват 100000 бод / codinit=10 / 72 02 55 97 11, BREAK-эха, остаточные/отложенные ошибки, закрытие и отсутствие поздних запросов.
- Реальная повторная стендовая приёмка ожидается; Web Serial не позволяет гарантировать отсутствие краткого SET при самом открытии и не предоставляет произвольную маску Win32 PurgeComm.

- Итог 291/291 групп автоматических тестов (288 из 6.3.0 + 3 новых); включая остаточный BreakError при отмене и при первом чтении свежего потока, ограничение повторов и запрет отправки при незавершённой инициализации. Проверки синтаксиса и файлов архива пройдены.


## 6.3.2 — USB/COM: codinit и авария браузера

- В новом захвате CLR_RTS/CLR_DTR подтверждены. В отличие от Delphi (codinit=10), JavaScript передал codinit=0. Начальное значение поля USB/COM теперь 10; явные значения из INI не заменяются, отсутствующие ключи сохраняют ручные настройки, некорректные значения не подменяются нулём.
- После последнего BREAK_OFF исключено создание временного RX-потока с немедленным cancel(). Один обычный reader считывает и отбрасывает остатки в течение 200 мс, с двумя допустимыми восстановительными заменами при BreakError и пределом 4096 байт. После начала Moto_Ident проверки остаются строгими. Это не эквивалент аппаратного PurgeComm.
- В Console и статусе USB/COM видны стадии Send5Baud, создание RX, чтение, передача/ответ Moto_Ident. Код/скорость и фактические биты отражены в журнале.
- Причина STATUS_ACCESS_VIOLATION не доказана; реальная повторная стендовая приёмка ожидается. Сохраняются все прежние команды диагностики только для чтения, без WiFiAdapter и сторонних библиотек.

Автоматическая регрессия 6.3.2: 292/292 групп (три обновлённые группы USB/COM и одна новая относительно 6.3.1; все остальные сохранены). Проверки синтаксиса JS, локальных ссылок и целостности архива пройдены.


## 6.3.3 — USB/COM: задержка TX/RX и абсолютное время 5 бод

- Стендовая проверка 6.3.2: браузер больше не падает; запрос 72 02 передаётся, эхо 72 02 через 14 мс, три KeyByte отсутствуют в захвате до тайм-аута. Задержка не доказана как причина.
- Link_Unit.js: 20 мс после LinkWrite перед логическим LinkRead для идентификации и разрешённых команд чтения. RX-поток остаётся активен для сохранения раннего эха/ответа, тайм-аут 1500 мс по-прежнему отсчитывается при LinkRead. Физический IRP_READ не синхронизируется этой задержкой.
- Send5Baud использует единую исходную отметку времени по аналогии с Delphi PreciseDelay; задержка очередного бита компенсирует предыдущий overshoot. Контроль отдельных интервалов 180–250 мс и абсолютного отклонения до 30 мс. В журнале — длительности всех десяти битов и итоговое время.
- Тайм-аут LinkRead сообщает получено/ожидается и первые до 32 байт неполного ответа в HEX. Строгая идентификация и проверка длины/эха не ослаблены, автоматических повторов нет. COM4 требует повторной стендовой проверки.

Автоматическая регрессия 6.3.3: 295/295 групп (292 прежних + 3 новых). Проверка синтаксиса JS, локальных ссылок и целостности архива пройдена.


## 6.3.4 — USB/COM: начальная конфигурация и данные вкладок

- Пользователь подтвердил реальное соединение 6.3.3 (72 02 → 72 02 55 97 11). Link_Unit.js сохранён побайтно. В захвате Delphi после ключей читается вектор и Adress_Ident, ранее JS сразу читал 6D/75.
- BtnStart теперь по умолчанию запускает DefConfigLoad / EEPROM через проверенный план 6/8/9/10, затем ошибки и начальный пассивный отсчёт Identity, AGS/EBS, CAN/TCO, VDC, датчиков, ламп. Базовый снимок публикуется до дополнительных секций; недоступный по карте раздел не читается, выводится причина. Ошибки обмена закрывают сессию.
- Конфигурация из полностью принятого RAMConfig применяется к Form1 (включая отложенные вкладки) один раз на новый базовый снимок; пользовательские значения до подключения восстанавливаются при остановке или переходе в active-only. Повторные измерения не переустанавливают конфигурацию. Ручные кнопки и явный режим только активных ошибок сохранены.
- Использован проверяемый безопасный вектор FFF8 вместо 8-байтового запроса через границу FFFF. Начальный снимок разовый, не полная реализация непрерывного опроса Delphi. Реальная приёмка вкладок ожидается.

Автоматическая регрессия 6.3.4: 300/300 групп (295 прежних + 5 новых); синтаксис JS, локальные ссылки и целостность архива проверены. Link_Unit.js побайтно сохранён.


## 6.3.5 — COM: точный ResetVector FFFE для Tip_Block=6

- По стендовому захвату запрос 6F FF F8 00 возвращал ложный Program_Start=4E80. Восстановлен оригинальный запрос Delphi 6F FF FE 00; Program_Start вычисляется из первых двух байтов полезной нагрузки, для предоставленного ответа — 2B00.
- Link_Unit.js: узкое исключение чтения FFFE только для команды 6F и Tip_Block=6; обычный ручной RAM и EEPROM, другие типы, проверка эха и длины ответа, 5-бодовая инициализация, RTS/DTR и задержка Tx/Rx не изменены.
- Снимок v4: ResetVectorAddress=65534 у новых снимков FFFE; сохранены все восемь байтов. Старые снимки без поля читаются по FFF8. Просмотр памяти отделяет вектор FFFE–FFFF от шести байтов хвоста ответа без подтверждённых адресов.
- Сигнатура Adress_Ident, динамические адреса и остальные проверки не ослаблены. Приёмка на реальном COM4 ожидается.

Автоматическая регрессия: 302/302 группы (300 прежних и 2 новых); проверка синтаксиса JS, локальных ссылок и целостности ZIP.

    
## 6.4.0 — циклический опрос активной вкладки COM

- Ручная приёмка 6.3.5 пройдена (10/10), Link_Unit.js побайтно сохранён. Начальная конфигурация/EEPROM и фиксация снимка остаются без изменения. Режим опроса запускается отдельной кнопкой после базового чтения.
- ECUPagePoll.js: пассивная маршрутизация по PageControl1/PageControl3/PageControl2/PageControl5; только ранее проверенные 6D/75 и 6F, с предварительной валидацией указателей. Данные ABS, ошибки, лампы, датчики, CAN/TCO/Body Controller, AGS/EBS, VDC/EBL/UTIL. Неподдерживаемая вкладка не отправляет запросы.
- TLiveDiagnostic: общий последовательный T1, публикация T2; при смене вкладки уже начатое чтение завершается без публикации устаревшего результата. Ручные чтения и сохранение блокируются до паузы, конфигурация и EEPROM не перечитываются автоматически. Отключение/ошибка останавливают опрос.
- Отдельное время activeErrorsCapturedAt, неизменное базовое capturedAt, отметки времени измерений и ограниченная история датчиков. Новый timestamp валидируется, сохраняется в JSON, replay и просмотре памяти.
- Опрос по кнопке, не автоматическое включение при подключении. Команды записи, аппаратные тесты, RoadTest и CAN-осциллограф по COM не добавлены. Аппаратная и браузерная приёмка 6.4.0 ожидается.

Автоматическая регрессия: 305/305 групп (302 прежних + 3 новых), синтаксис всех JS, локальные ссылки и целостность итогового ZIP проверены.

    
## 6.4.1 — поддержание сеанса USB/COM

- Стенд 6.4.0: 117.472 с между ожидающим IRP_MJ_READ и запуском опроса датчиков; запрос 6F 03 38 00 вернул только 4/13 байт эха. Подтверждён программный перерыв T1 во время фиксации снимка/паузы. Истечение сеанса ЭБУ — проверяемая гипотеза.
- Через T1 при простое раз в 1000 мс выполняется только Moto_ReadActiveErrors (6D 00 для Tip_Block=6). Новый таймер не создаёт отдельного потока COM, останавливается при старте измерений и отключении; в idle/недоступной вкладке служебное чтение выполняется внутри того же цикла.
- Ответ подтверждается, не изменяя зафиксированный снимок или счётчик измерений. Статус отдельно показывает успешное поддержание связи. Ручные запросы блокируются только во время текущего служебного чтения, захват JSON допустим на паузе.
- Стабильный Link_Unit.js побайтно сохранён. Тайм-ауты, задержка 20 мс, FFFE и динамические адреса RAM сохранены. Нет повторов/автоматического восстановления; неисправный обмен закрывает сеанс. Ручная проверка 2–3 мин простоя COM4 ожидается.

Автоматическая регрессия: 307/307 групп (305 прежних, проверка idle адаптирована к keepalive, + 2 новые); синтаксис JS, локальные ссылки, неизменность Link_Unit.js и целостность ZIP проверены.


## 6.5.0 — ускорение SenOscRead и стабильная развёртка PaintBox2

- Ручная проверка 6.4.1 (28.12.2026) подтверждена полностью на COM4.
- Для полного отсчёта датчиков введён целевой период 200/250/500/1000 мс (250 по умолчанию); T1 учитывает длительность группы, минимальная пауза 20 мс, без параллельных или накопленных запросов.
- Статистика: фактический период и Гц по последним восьми межкадровым интервалам, длительность, максимум и превышения бюджета. Сброс статистики отдельно от истории. Для других групп и поддержания сеанса сохраняется прежний интервал.
- PaintBox2 отображает фиксированную шкалу 0–512 и 256 позиций, с переходом на новую развёртку без соединения через границу. История из 256 отсчётов и её формат JSON сохранены; офлайн-график прежний.
- Сокращены обновления панели в процессе отдельного пакета датчиков. T1/T2, Link_Unit.js, параметры COM, задержка Tx/Rx 20 мс, ограничение только чтения и исключение WiFi сохранены. Ручная проверка новой частоты на стенде ожидается.

Автоматическая регрессия: 310/310 групп (307 прежних + 3 новых, также расширены проверки фактических UI-обработчиков и PaintBox2); синтаксис всех JS, локальные ссылки, побайтная неизменность транспорта и целостность ZIP проверены.


## 6.6.0 — реальный OscBox USB/COM (Moto_OscFrame)

- 6.5.0 принята пользователем по всем 12 пунктам на COM4.
- С точечного разрешения пользователя расширен Link_Unit.js: только пассивная команда 0x63 с фиксированным числом каналов по типу ЭБУ. Tip_Block=6/CPU21 — TX 63 14, RX 23 байта; 8/9/10 — TX 63 18 + 13 нулей, RX 40 байт. Проверки существующих команд и параметры обмена сохранены. 0x62, 0xE3 и команды записи запрещены.
- TFormISO.OscRead читает полный кадр, T1 последовательно обслуживает опрос; отдельный TOscRecording хранит запись. Целевой период 100 мс, минимальная пауза 20 мс, 599 позиций развёртки, маска/цвета каналов, пауза и продолжение, локальная очистка графика.
- Сохраняются до 100000 полных кадров с фактическими TimerSynch (разрывы пауз сохранены). Экспорт BIN без маркера Delphi; выбор 20/24 по имени при обычной загрузке. Отдельное переключение источника OscBox COM/файл. Завершённая запись доступна после отключения до новой сессии; явная очистка на паузе.
- Диагностический JSON и существующие пассивные планы не изменены; при паузе 6D 00 продолжает поддерживать связь. Отсутствуют аппаратные настройки монитора, программирование, управление и WiFi. Фактическая поддержка 0x63 и назначение настроенных каналов требуют ручной проверки на стенде.

Автоматическая регрессия: 315/315 групп (310 прежних + 5 новых), включая тесты реального кода транспорта с имитацией SerialPort, обработчики UI и round-trip BIN. В прежнем тесте T2 заменены фиксированные задержки ожидания на ограниченное ожидание того же результата, чтобы устранить гонку при параллельном запуске тестов; производственный Screen_Thread.js не менялся. Синтаксис JS, локальные ссылки и целостность ZIP проверены.


## 6.7.0 — RoadTestBox USB/COM, пассивная запись настроенного монитора

- 6.6.0 полностью принята пользователем по COM4 и автономному воспроизведению в 20-канальном формате.
- Button6 (Start/Stop Test) вызывает существующий последовательный OscRead; TRoadLiveReview в RoadTest.js использует тот же TOscRecording без копирования всего массива. Последние 600 полных кадров во время регистрации, числовые значения последнего кадра, после паузы — просмотр всей записи с начала, ScrollBar1, deltaX, условная линейка A и Edit38. 
- Источник COM/Файл, независимое состояние локального обзора; Button7 сохраняет общую COM-запись на паузе либо исходный файл в файловом режиме. Button8 загружает локальную запись как прежде. Закрытие RoadTest при активном просмотре COM останавливает опрос после кадра, keepalive сохранён.
- Link_Unit.js, Link_Processor.js, LiveDiagnostic.js, потоки и прежние команды не изменены. 0x62 (DownLoadOscAddress), CAN-монитор, запись/исполнительные тесты, Button9/31 и WiFi остаются исключены. Реализован просмотр существующих мониторных байтов, не полная аппаратная процедура RoadTest Delphi.
- Добавлены тесты 20/24-канального массива (600 позиций, курсор, паузы, сбросы, BIN) и реальных обработчиков/отрисовки RoadTest с имитацией COM-контроллера.

Автоматическая регрессия: 317/317 групп (315 прежних + 2 новые); синтаксис JS, 212 уникальных HTML ID, 47 локальных ссылок, побайтная неизменность транспорта и целостность итогового ZIP проверены. Ручная проверка 6.7.0 на COM4 ожидается.


## 6.8.0 — CANOssBox USB/COM, Tip_Block=6 / CPU21

- 6.7.0 принята полностью (17 пунктов); отдельное разрешение пользователя и реальный захват Delphi/COM4 для 62.
- DownLoadCANAddress: только валидный динамический CANAddress из полного legacy-снимка, перестановка 12 адресов, 17 нулей; TX 42, RX 43 (эхо + 22). Новый узкий путь Link_Unit.js, остальные команды/параметры обмена неизменны. Затем 63 14, RX 23 (20 данных + 80). Не реализованы прочие записи/тесты, CANUSB, WiFi, CAN COM для новых профилей.
- T1/T2: отдельная запись CAN, один 62 на физическую сессию, последовательный опрос 100 мс, пауза после кадра, 6D 00 на паузе, без изменения диагностического JSON. Обычные мониторные опросы заблокированы после настройки CAN до отключения COM и явного подтверждения восстановления исходных адресов вне программы.
- Тесты → CAN: выбор источника COM/Файл, Button28 Start/Stop Test, CANOssBox Raw 12 каналов, Graph D0–D7, CAN ID, автоматическая развёртка 595 отсчётов; очистка только графика. Button29 сохраняет CAN запись в принятом формате FileFrame (28 байт: timestamp + все 20 байтов + 4 нуля; формат CAN=20), локальный файл не подменяется. Экспорт на паузе/после отключения, отдельная очистка записи.
- Добавлены проверки точной трассы, ошибок 62/63, контроллера, декодирования/экспорта 28-байтового файла и производственных UI-обработчиков.

Автоматическая регрессия: 322/322 групп (317 прежних + 5 новых), проверены синтаксис всех JS, локальные ссылки и целостность ZIP. Физическая приёмка 6.8.0 на COM4 ожидается.


## 6.9.0 — обычная карта монитора OscBox / RoadTest после CAN

- 6.8.0 принята на стенде (20/20). По разрешению пользователя добавлен только DownLoadOscAddress для 62: Tip_Block=6/CPU21, 20 явно заданных адресов RAM 0080–18FF, 42 байта TX, 43 RX (полное эхо + 22). Точная карта COM4 из предоставленного захвата, либо первые 20 адресов локального INI; пассивный вариант выбран по умолчанию. Выбор карты не обращается к COM.
- Карта COM4 дополнительно требует Road_Sel_Adr = 09F6 из заголовка legacy; это лишь проверка согласованности, не автоопределение карты. 70 (Moto_WR_RAM / Road_Sel_Adr), присутствующая в трассе, намеренно не перенесена. Обычная карта не равнозначна полной процедуре Delphi.
- При явном обычном запуске T1 настраивает выбранную карту, только после подтверждения 22 выполняет 63 14 с проверкой 80. Обычный CAN → Osc/Road и обратный переход переподтверждают карту; повтор одного режима после паузы не отправляет 62. При ошибке настройки 63 не передаётся; неизвестная карта блокирует пассивный запуск.
- Независимые записи CAN и OscBox/RoadTest; защита от добавления кадров с иной или неизвестной картой в одну запись. BIN и офлайн-форматы прежние. Остальные команды, опросы и интерфейсы сохранены.
- Новые автоматические сценарии: точная трасса 62/63, проверка источников/адресов и ошибок ответа, переходы в T1/T2, независимые записи, локальные UI-обработчики.

Автоматическая регрессия: 326/326 групп (322 прежних + 4 новых). Проверены синтаксис JS/CJS, 218 уникальных HTML ID, 47 локальных ссылок и побайтная неизменность прежних модулей вычислений/форм/потоков. Приёмка file:// и физического COM4 ожидается.


## 6.9.1 — Button10Click / источник и карта в OscPage

- Исправлено отличие от оригинального Button10Click: при каждом Paused → Running с явно выбранной legacy-картой INI/COM4 вызывается DownLoadOscAddress перед первым OscRead. Последующие отсчёты не повторяют 62; пауза не отправляет 62. Пассивная карта по-прежнему не отправляет 62. Боковой запуск, RoadTest, CAN и правила сохранения/защиты записей не изменены.
- Добавлены локальные переключатели «Источник: Файл / COM» и «Карта» непосредственно в OscPage, синхронизация с панелью USB/COM, явный статус ожидаемой последовательности 62 → 22 → 63 14. Выбор/обновление карты сам по себе не обращается к порту.
- Transport Link_Unit.js и Link_Processor.js без изменений; 70 не реализована.

Автоматическая регрессия: 327/327 групп (326 прежних + 1 новая: фактические обработчики OscPage и панель, точный 62 на первом старте и продолжении, последующие 63, ошибка ACK, сохранение записи). Ручная проверка COM4 и file:// ожидается.


## 6.9.2 — стабилизация переходов трёх окон мониторного опроса

- 6.9.1 принята пользователем (10/10). В RoadTestPage добавлена общая с OscPage и USB/COM карта монитора; выбор остаётся локальным, не выполняет 62.
- Button6Click как в Delphi повторяет DownLoadOscAddress при каждом новом запуске с явно выбранной legacy-картой, только единожды перед первым кадром и после точного ACK 22. Пассивный вариант и принятый CAN Button28 не изменены.
- Подтверждение карты не показывается для закрытого соединения или ранее подтверждённой, но уже заменённой выбранной карты. При CAN-опросе обычный старт и Button7 для COM-записи блокируются до полной паузы, а сохранение файла не затрагивается.
- Один транспорт, одна общая запись OscBox/RoadTestBox, отдельная запись CAN. Добавлена интеграционная проверка трёх фактических UI-обработчиков при одном T1/T2, настройки/повторной настройки, незавершённого ACK и эксклюзивности, раздельного содержимого BIN, сохранности локальных файлов и статуса после отключения.
- Команды и настройки транспорта не изменены; 70 исключена.

Автоматическая регрессия: 328/328 групп (327 прежних + 1 новая интеграционная группа). Ручная проверка file:// и COM4 ожидается.


## 7.0.0 — Button3Click / Update OSC Adr

- 6.9.2 принята полностью (16/16). В оригинальной Panel8 добавлена реализация Button3Click для legacy Tip_Block=6 / CPU21: явное применение 20 локальных OSC_Address через уже разрешённую 62, с валидацией полного эха и 22. Нет автоматического применения при загрузке INI/выборе строки, нет 63 до старта, нет 70 и ATMEL-операций.
- TLiveDiagnostic использует единственный T1/T2 и состояние configuring; передача разрешена в паузе после полного начального чтения. Не подтверждать карту при обрыве или неверном ACK. После успеха — очистка только развёртки, прежние кадры той же карты и CAN-запись сохранены, 6D на паузе. Отличающаяся карта требует предварительного сохранения и очистки обычной записи.
- Button3 доступна только внутри Motorola Panel8 и при корректной готовности; после применения закрывает локальную карту и показывает COM / ожидаемый ACK. Не затрагивает другие Button3. Добавлен отдельный необязательный INI точных 20 адресов из трассы пользователя.
- Транспорт, форматы BIN, принятые команды и семь исключённых модулей без изменений. 330/330 групп автоматических тестов (328 прежних + 2 новые), включая точный запрос, эксклюзивность, keepalive, сохранение записей, разные карты, переход CAN, ошибки/отмену и реальный обработчик scoped Button3. Ручная приёмка file:// и COM4 ожидается.

## 7.1.0 — карта каналов COM / происхождение адресов

- 7.0.0 принята полностью (15/15). Добавлен общий read-only просмотр из USB/COM, OscPage, RoadTestPage и TabSheet4: локальный INI, выбранная карта 62, реальная карта по ACK 22 и независимая карта первого полного кадра COM. Представление HEX / DEC, оригинальные Edit, 24 строки.
- TLiveDiagnostic сохраняет карту обычной записи отдельно от плана и ACK; публикует копии и только после первого принятого кадра. Подтверждение скрывается при неопределённом состоянии карты и закрытом соединении. После отключения сохраняется карта записи; после очистки/нового подключения сбрасывается.
- CAN: проверенный указатель, 12 адресов в порядке DownLoadCANAddress, отдельные подтверждение и запись. Ch13–Ch20 не имеют назначенного адреса. Пассивный монитор без подтверждения и BIN без метаданных не получают вымышленных адресов.
- Только просмотр: без новых команд, изменения INI, протокола или BIN; 70 исключена. Link_Unit.js и Link_Processor.js неизменны.

Автоматическая регрессия: 331/331 групп, включая расширенный сценарий контроллера с пассивной записью, изменением плана без ACK, CAN-переходом, отключением и очисткой, а также отдельную проверку модели и реального рендера окна. Ручная проверка на COM4 и file:// ожидается.

## 7.2.0 — паспорт адресов BIN

- 7.1.0 принята полностью (15/15). В окно карты каналов добавлены отдельные JSON-паспорта обычной записи OscBox/RoadTest и CAN; экспорт только полной записи на паузе или после отключения, отдельной кнопкой от исходного BIN.
- RecordMap.js: версия схемы 1, строгие формат/длина/число кадров, SHA-256 через Web Crypto, адреса первого кадра, неизвестные адреса null. Существующие BIN не изменены; CAN 12 адресов в оригинальном порядке, 8 неназначенных каналов.
- Импорт только к загруженному BIN после точного совпадения SHA-256, типа и формата. Отдельная колонка «Паспорт BIN», удаление связи и сброс при смене/ошибке файла, защита от позднего результата и повреждённого JSON. Проверка хеша не является подписью адресов. Никаких изменений локального INI, плана или текущего ACK, новых команд и транспортных модулей.

Автоматическая регрессия 333/333 групп (331 прежняя и 2 новые), включая настоящий SHA-256, точное совпадение BIN и реальные обработчики импорта/экспорта, повреждённые данные и сброс при асинхронной смене файла. Ручная проверка file:// и COM4 остаётся за пользователем.

## 7.3.0 — полные записи CSV

- 7.2.0 принята (15/15). Четыре независимых экспорта CSV из окна карты каналов: обычный COM/BIN, CAN COM/BIN. Сохранены все кадры и байты, порядок и исходные TimerSynch. Маркер Delphi сохраняется отдельно от неизвестной первой временной метки. Для CAN 20/24 добавлены CAN ID и D0–D7 без удаления Raw1–Raw24.
- RecordCSV.js: форматы обычной записи 12/16/20/24 и CAN 20/24, UTF-8 BOM, точка с запятой, CRLF, адресный суффикс из карты записи COM или сопоставленного паспорта, UNKNOWN при отсутствии карты. Порции по 2048 кадров, ограничение 500000 строк данных; исходные файлы неизменны.
- COM-экспорт только на паузе/после отключения, локальный независимо; защита от запоздалого экспорта заменённого локального файла/паспорта. Не влияет на фильтры, каналы, графики, протокол и BIN. Новых команд нет.

Автоматическая регрессия 335/335 групп. Дополнительно проверены шесть исходных файлов примеров с точным соответствием числа кадров строкам CSV. Синтаксис, ссылки, отсутствие изменений транспортных модулей и состав итогового архива проверены. Ручная приёмка file:// и COM4 ожидается.


## 7.4.0 — имена RAM для карты каналов и подсказок

- Ручная приёмка 7.3.0: 16/16, подтверждено пользователем.
- Новый MonitorSymbols.js: точное сопоставление адресов с именами из локальной карты RAM, без интерпретации значений и без подстановки текущего INI вместо карты записи.
- В «Карта каналов COM» добавлена загрузка/очистка Abs_Regs.inc через существующий LoadMotoRAM; общая карта Motorola Panel8 / MotoGridOss, независимая от Gdump. Числовой адрес и имя в каждом источнике независимо; подсказка ячейки совпадает с её текстом.
- Подсказки OscBox, RoadTestBox, CANOssBox (Raw/Graph) показывают происхождение адреса фактической записи, имя по локальной карте при его наличии. Для локального BIN — лишь после совпадения паспорта. Неизвестные адреса остаются неизвестными.
- Добавлен синтетический пример examples/Abs_Regs-monitor-demo.inc (не карта прошивки), проверки точности, происхождения, очистки/замены, запоздавшего чтения, CAN-перестановки и DOM.
- Link_Unit.js, протокол, контроллер, BIN/CSV/JSON, INI и семь исключённых модулей не изменены. 70 отсутствует. Ручная приёмка COM4/file:// ожидается.
