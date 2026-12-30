# TForm1 — lexical implementation audit

Name occurrence in JS is not proof of implementation. Pascal comments removed lexically; conditional compilation not evaluated.

| Method | JS name occurrence |
|---|---|
| _SelOss_GridSelectCell | partial (5.6.0: local INI selection, no hardware calls) |
| _SelRoad_GridSelectCell | partial (5.6.0: local INI selection, no hardware calls) |
| AGSOsc | present (2.0.0, offline measurement display only) |
| ATMEL_EPROMEnter | not found |
| ATMEL_EPROMSetEditText | not found |
| btn2Click | not found |
| btn3Click | not found |
| btn4Click | not found |
| btn5Click | not found |
| btn6Click | not found |
| btn_GD1Click | not found |
| btn_GD2Click | not found |
| btnDelAllClick | not found |
| BtnOtchetClick | partial (4.6.0: read-only report preparation, no MS Word/OLE) |
| btnParametrClick | not found |
| BtnQuitClick | not found |
| BtnStartClick | not found |
| BtnStopClick | not found |
| btnWrCFGSASClick | not found |
| Button10Click | present (2.4.0, local pause/run only) |
| Button11Click | not found |
| Button12Click | not found |
| Button13Click | present (2.7.0, local DumpForm) |
| Button14Click | present (2.7.0, local Const file picker) |
| Button15Click | present (2.7.0, download original Const file, no rewriting) |
| Button17Click | not found |
| Button18Click | not found |
| Button1Click | not found |
| Button26Click | partial (4.9.0: local Motdump viewer of an accepted capture; no Flash read) |
| Button27Click | present (2.5.0, local Graph/Raw switch) |
| Button28Click | present (2.5.0, local CAN playback/pause) |
| Button29Click | present (2.5.0, original file download) |
| Button2Click | not found |
| Button30Click | not found |
| Button31Click | not found |
| Button32Click | not found |
| Button33Click | present (5.2.0: registered shared offline mode selection) |
| Button35Click | not found |
| Button39Click | partial (4.8.0: compare saved configuration instead of overwriting DumpMOT) |
| Button3Click | not found |
| Button40Click | not found |
| Button41Click | not found |
| Button4Click | not found |
| Button54Click | not found |
| Button55Click | not found |
| Button56Click | not found |
| Button57Click | not found |
| Button58Click | not found |
| Button5Click | not found |
| Button60Click | not found |
| Button61Click | not found |
| Button62Click | not found |
| Button64Click | not found |
| Button65Click | not found |
| Button66Click | not found |
| Button67Click | not found |
| Button68Click | not found |
| Button69Click | not found |
| Button6Click | not found |
| Button70Click | not found |
| Button71Click | not found |
| Button72Click | not found |
| Button73Click | present |
| Button76Click | not found |
| Button77Click | not found |
| Button78Click | not found |
| Button7Click | present (2.6.0, original road file download) |
| Button80Click | not found |
| Button81Click | not found |
| Button8Click | present (2.6.0, local file picker, marker-aware road load) |
| Button9Click | not found |
| ButtonConnected | not found |
| ButtonXBR1Click | partial (4.7.0: Form1 only, Word_Row HTML, no MS Word/OLE) |
| ButtonXBR2Click | present |
| ByteToHexStr | present |
| CalibrovkaAccel | not found |
| CalibrovkaDSCsenClick | not found |
| CAN_TCO_Osc | present (2.1.0, offline snapshot display only) |
| CANfindOsc | present (2.1.0, offline snapshot display only) |
| CANOsc | present (2.5.0, saved CAN samples only) |
| CANOsc_Read | present (2.5.0, local CAN playback/pause) |
| CANUSB_Read | not found |
| CANVAROsc | present (2.1.0, offline snapshot display only) |
| ChangeImage | not found |
| Chart1ClickLegend | present (5.1.0: exact original positions, shared local legend) |
| CheckBox135Click | present |
| CheckBox140Click | present (1.5.0; see scope below) |
| CheckBox1Click | present (2.4.0, local sensor/oscilloscope selection) |
| CheckBox227Click | present |
| CheckBox22Click | present (2.6.0, local road channel visibility) |
| CheckBox320Click | not found |
| CheckBox327Click | not found |
| CheckBox336Click | not found |
| CheckBox338Click | not found |
| CheckBox345Click | not found |
| CheckBox354Click | not found |
| CheckBox355Click | not found |
| CheckBox37Click | not found |
| CheckBox45Click | present |
| CheckBox_140 | present (1.5.0; see scope below) |
| CheckSUM_DumpMOT | present (2.7.0, read-only sum comparison; does not write checksum) |
| chk1Click | not found |
| chk2Click | not found |
| Close_Form2 | not found |
| Clr_PasErrArray | not found |
| ComboBox4Change | present |
| ComboBox6Change | present (1.6.0) |
| ConfigOsc | present (2.2.0, local snapshot and address preview only) |
| DefConfigLoad | not found |
| DrawGrid | not found |
| DrawRoadTest | present (2.6.0, local static RoadTestBox window) |
| DrawRoadTimer | present (2.6.0, recorded duration only) |
| DSC_TestEnd | not found |
| DSCConfigLoad | present |
| Dump_SKU_CFG | ECUConfig.js: partial, validation-only; no generated dump or device write |
| DumpMOT_to_DumpMOTcopy | present (4.8.0: independent immutable local byte copy, no ECU or security state) |
| DumpMOTcopy_to_DumpMOT | not found |
| Edit14Click | partial: local ATMEL address target |
| Edit175Click | ComponentBridge (local) |
| Edit1KeyPress | partial (5.7.0: local RAM map selection, no hardware commands) |
| Edit229Change | not found |
| Edit22Click | ComponentBridge (local) |
| Edit264Enter | present (1.5.0; see scope below) |
| Edit27Click | ComponentBridge (local) |
| Edit343Click | ComponentBridge (local) |
| Edit374DblClick | not found |
| Edit378DblClick | not found |
| Edit379DblClick | not found |
| Edit383DblClick | not found |
| Edit384DblClick | not found |
| Edit386DblClick | not found |
| Edit397DblClick | not found |
| Edit407Change | not found |
| Edit430DblClick | not found |
| Edit438DblClick | not found |
| Edit440DblClick | not found |
| Edit447Change | not found |
| EditAdrOssClick | partial (5.7.0: local RAM map selection, no hardware commands) |
| EditATOnClick | not found |
| ELM2Click | not found |
| ELMbutClick | not found |
| FormClose | not found |
| FormCreate | not found |
| FormDisable | not found |
| FormEnable | not found |
| GetMotoRomCheckSum | dump.js: local S19 checksum, read-only, explicit Program_Start |
| GroupBox225DblClick | not found |
| Highlight | not found |
| hk | not found |
| KeyButtonClick | not found |
| Label126Click | present (2.6.0, conditional geometric slope ruler mode) |
| Label156DblClick | present |
| Label20Click | not found |
| Label21Click | registered (1.7.0, local view only) |
| Label263Click | present (2.6.0, local road format display) |
| Label34DblClick | not found |
| Label513Click | registered (1.7.0, local view only) |
| Label56Click | present (5.5.0: local ColorDialog1; no hardware action) |
| Label69DblClick | UI.js: registered local INC picker |
| Label70Click | present (2.6.0, local delta-time ruler mode) |
| LampABSClick | not found |
| LampASRClick | not found |
| LampOsc | present (2.3.0, offline snapshot indicators) |
| LampVDCClick | not found |
| LoadATMELInc | dump.js: read-only local EQU/RAM symbol parser |
| LoadFileCar | partial (5.0.0: explicit local .car catalog, no directory scan) |
| LoadMotoEEPROM | present (2.7.0, literal db Const file read-only; no device access) |
| LoadMotoRAM | present (2.7.0, literal RamStart/org/ds map, no device read) |
| LProbegClick | not found |
| mOtchetClick | partial (4.6.0: read-only report preparation, no MS Word/OLE) |
| MotoGridOssClick | partial (5.7.0: local RAM map selection, no hardware commands) |
| MotoGridOssKeyPress | partial (5.7.0: local RAM map selection, no hardware commands) |
| mParametrClick | not found |
| mQuitClick | not found |
| N2Click | not found |
| N3Click | not found |
| N4Click | not found |
| OkClick | not found |
| Osc | present (2.4.0, captured road samples only) |
| Osc_Deffinition | present (2.4.0, 24 component mappings and local selection) |
| OscStartPos | present (2.4.0, local sweep reset) |
| PA_Write | not found |
| PageControl1Change | present |
| PageControl2Change | present (1.5.0; see scope below) |
| PageControl3Change | not found |
| PageControl4Change | present (1.5.0; see scope below) |
| PageControl5Change | present (1.5.0; see scope below) |
| ParamChange | present |
| PCB_Test | not found |
| PGM_Osc | partial (4.4.0: read-only original CRC/TRIM_PA fields; no DZ FPROT/TRIM or programming actions) |
| PolyBtnClick | partial (5.2.0: local start/stop, no hardware commands) |
| PressButton | not found |
| ProgPit | not found |
| ProgStartClick | not found |
| Prop1Click | not found |
| PWMTestEmul | not found |
| RdCFG_AGS | not found |
| RdCFG_SAS | not found |
| RdCFGClick | registered (1.9.0: local snapshot READ only) |
| RdCFGSASClick | registered (1.9.0: local snapshot READ only) |
| ReadCRC_AGS | not found |
| ReadNumber | present (1.8.0: offline EEPROM decode) |
| rg1Click | ComponentBridge (local) |
| rg2Click | not found |
| rg3Click | not found |
| rg4Click | not found |
| rg5Click | ComponentBridge (local) |
| RoadAccelEmul | not found |
| RoadTestBoxMouseDown | present (2.6.0, local ruler anchor) |
| RoadTestBoxMouseMove | present (2.6.0, local cursor) |
| RoadTestEmul | not found |
| SAS_FileClick | not found |
| SaveVIN | not found |
| ScrollBar1Change | present (2.6.0, local sample offset) |
| Select | partial: local RAM_adr / OSC_Address_AT1 |
| SensOsc | present (2.3.0, captured samples and captions) |
| SensOsc_Check | present (2.3.0 comparisons; 6.0.0 per-word local detail/CSV) |
| SpeedButton1Click | not found |
| SpeedButton2Click | not found |
| SpeedButton3Click | not found |
| SpeedButton4Click | not found |
| SpeedButton5Click | not found |
| StartRT_View | present (2.6.0, local review reset) |
| TabSheet6Show | not found |
| TabSheet8Enter | present (1.5.0; see scope below) |
| TabSheet8Exit | present (1.5.0; see scope below) |
| TabSheet8Show | not found |
| Test1Click | not found |
| Test2Click | not found |
| Test3Click | not found |
| TestButtonClick | not found |
| TestDIFClick | not found |
| TestPulsClick | not found |
| Timer1Timer | not found |
| Timer2Timer | not found |
| TrackBar1Change | not found |
| TrailerOsc | present (2.0.0, offline measurement display only) |
| UpGradeClick | not found |
| USBopenClick | not found |
| VDC_Test_Reset | not found |
| VDCTestVAROsc | present (2.2.0, offline snapshot display only) |
| View_AGS_CFG | present (1.9.0, offline information only) |
| View_SAS_CFG | present (1.9.0, offline information only) |
| View_SKU_CFG | present (1.7.0; 498/498 component names, partial procedure) |
| ViewAGS | present (1.9.0, offline information only) |
| ViewCNT | not ported (calculation commented out in Delphi) |
| ViewError | present |
| ViewInfo | present (1.8.0: active information fields) |
| ViewSAS | present (1.9.0, offline information only) |
| ViewVIN | present (1.7.0, offline display only) |
| Wr1Click | partial (4.6.0: read-only report preparation, no MS Word/OLE) |
| WrCFGClick | not found |
| WrNumClick | not found |

## Transport
Link_Unit.js unchanged. Default simulator; injected command must settle only when transport is safe to reuse. Timeout does not cancel physical I/O. Moto_Ident and ECU writes remain unimplemented.

## Release gates
Node tests and classic script syntax checked. Chromium file:// attempt timed out; browser behavior and hardware not verified. ParamChange is a standalone API, not wired to UI. State persistence covers bridge writes and change events, not all direct DOM mutations. RadioGroup rendering and automatic VCL event cascades remain incomplete.


## 1.5.0 — release gates (текущая версия)

Предыдущая таблица — исторический лексический инвентарь; обновлены строки текущего этапа. View_SKU_CFG частичная, Edit264Enter пустой по Delphi, остальные указанные обработчики локальные. ParamChange подключён для ручных изменений и его режимные зависимости используются при загрузке. Moto_Ident и RAM чтение поддерживаются только офлайн/в имитаторе (см. DIAGNOSTIC_AUDIT.md). Реальный ECU и полная эквивалентность Delphi не заявляются.

- 50 успешных групп тестов Node.js, включая прежние 44; новый тест карты 30 битов, частичного/старого снимка, состояния формы, навигации, повторного чтения и проводки интерфейса. UI-проводка проверяется на минимальной модели DOM, не в полноценном браузере.
- Прямые битовые соответствия сверены с Pascal; остальные соответствия рассмотрены по View_SKU_CFG.
- Проверены синтаксис всех JS, целостность ZIP, локальные ссылки скриптов/стилей.
- Link_Unit.js сохранён побайтно относительно 1.4.0; набор модулей такой же. Библиотеки, сетевые зависимости, физический транспорт и промежуточные архивы не добавлены.
- Автоматический тест браузера не выполнен: Chromium установлен как оболочка, но бинарный файл отсутствует. Необходима ручная приемка file:// (README.md). Сборка 1.5.0 — кандидат до её завершения.


## 1.6.0 — текущие ворота релиза

База 1.5.0 подтверждена пользователем: все 10 ручных пунктов, ранее 50 автоматических групп. В 1.6.0 — 56 групп (50 ранее и 6 новых), включая 231 прямое битовое присваивание и 215 прямых арифметических полей, полный синтетический снимок 491 компонента, старые/короткие дампы, INI и повторное чтение. Выполнена сверка уникальных имён компонентов с Forms.js и полное применение к модели состояния. Edit154 отдельно рассчитывается как прежде; 6 полей VIN/SetCod не покрыты, аппаратные действия и глобальная логика View_SKU_CFG не переносились. Исторический лексический инвентарь выше не является текущим процентом переноса программы.

Проверены синтаксис всех JS/CJS, локальные ссылки HTML, целостность ZIP. Link_Unit.js побайтно равен 1.5.0; набор модулей прежний, исключённые модули не добавлены. Автоматический браузерный тест не выполнен: бинарный файл Chromium отсутствует. Сборка 1.6.0 — кандидат до успешной ручной приёмки, а не доказательство полной эквивалентности Delphi. См. README.md.


## 1.7.0 — ворота релиза

- Стабильная база 1.6.0: ручная приёмка пользователя 12/12, автоматизированные тесты 56/56. SHA-256 ZIP базы b4c9645452a886ac78ac154a6ca95ee2a55abca461d8c48950d91103c6fae21d.
- 1.7.0: 62/62 групп (56 прежних, 6 новых). Сверены исходные offsets/сегменты, все производители и годы, SetCod и калибровка, таблицы Config_Fail, локальные события, обновление смонтированной и отложенной формы, симулятор и отсутствие модификации снимка.
- Синтаксис JS/CJS и ссылки HTML проверены, набор JS неизменён, Link_Unit.js побайтно тот же (SHA-256 476edbd4a1f2bd217622f6ae036daa59d38d915ba0d15ec20ba0d53f27a76c8d).
- Промежуточных архивов этапов 1.7.1–1.7.9 нет. Единственный новый итоговый архив 1.7.0. Ручная приёмка обязательна: браузер Chromium не установлен в среде разработки, визуальные размеры и запуск file:// не проверены в реальном браузере. Проверка DOM через тестовые объекты не заменяет браузер.
- Никакой физический ECU не подключается, не программируется. Совпадение Config_Fail означает только проверку таблицы исходника; неизвестные данные не означают успешную диагностику.


## 1.8.0 — ворота релиза

- Стабильная база 1.7.0: принята пользователем 12/12; тесты 62/62. SHA-256 базового ZIP d9ce7a402224be9c3174ceb8a5b45d9ae9c1d6ba35c9fd01e2267bcc03ca58ed.
- 68/68 групп тестов (62 предыдущих, 6 новых); обе ветви firmware, тип 7, RunawayLoad, ECUID 15/16, ReadNumber и адреса INI, отсутствие/валидация/изоляция данных, реальные функции refresh UI на тестовых DOM-объектах, повторное чтение имитатора.
- Синтаксис JS/CJS, внешние ссылки отсутствуют, ссылки HTML локальны; набор JS-модулей и Link_Unit.js сохранены (SHA-256 476edbd4a1f2bd217622f6ae036daa59d38d915ba0d15ec20ba0d53f27a76c8d). Прежние примеры не изменены.
- Единственный новый итоговый архив 1.8.0; архивы этапов отсутствуют. Ручной браузерный тест необходим, Chromium недоступен; DOM-тесты не заменяют реальную визуальную проверку.
- Информационные значения — из тестовых снимков, не заключение о состоянии реального ECU. Запись, авторизация и программирование отсутствуют.


## 1.9.0 — ворота релиза

- База 1.8.0 принята пользователем 13/13; 68/68 автоматических групп. SHA-256 базового ZIP dd23d326ce526da5173193fa9bd23a85faa27e291a9fb722989b55caf1cf729e.
- 75/75 групп (68 предыдущих и 7 новых): AGS/SAS source offsets, полные и частичные CFG, границы знака, CRC/tail, конфигурационные биты, калибровочные флаги отдельно, связь/цвета, обработчики READ и отсутствие записи, состояние после опроса и при закрытии, UI и динамическое размещение DataSheet.
- Синтаксис JS/CJS, локальные ссылки index.html, неизменный набор JS-модулей и побайтная неизменность Link_Unit.js проверены (SHA-256 476edbd4a1f2bd217622f6ae036daa59d38d915ba0d15ec20ba0d53f27a76c8d). Старые примеры неизменны.
- Сборка 1.9.0 одним итоговым ZIP; ручная приёмка необходима, Chromium не установлен в рабочей среде. DOM-тесты не заменяют визуальную проверку.
- Только офлайн-представление. Не подключается физический CAN, не выполняется запись/калибровка/programming. CRC и состояние в снимке не доказывают работоспособность настоящего датчика.

## 2.0.0 — ворота релиза

- База 1.9.0 принята пользователем 14/14, 75/75 автоматических групп. SHA-256 базового ZIP 011a0ad489d378d157da486adf8ac068db82b2bd885ae7d35f3e0ea41687c01f.
- 83/83 групп (75 предыдущих, 8 новых): полные AGS/EBS поля, все комбинации двухбитных состояний, цвета, знаковые границы, скорость/нагрузка и 0xFE00, отдельные давления, частичные записи, выключенный CAN, старый/закрытый снимок, валидация, повторное чтение, режим T1, реальные функции UI refresh с тестовыми DOM-объектами, защита от аппаратных действий.
- Сохранены набор JS-модулей, SHA-256 Link_Unit.js 476edbd4a1f2bd217622f6ae036daa59d38d915ba0d15ec20ba0d53f27a76c8d, старые примеры, вычислительная модель и дорожная запись. Синтаксис JS/CJS и локальные ссылки HTML проверены.
- Единственная итоговая сборка 2.0.0, без промежуточных архивов. Ручная браузерная приёмка необходима (Chromium в среде разработки недоступен). Офлайн-измерения — статические ответы, не физическая диагностика или проверка исправности тормозной системы.

## 2.0.1 — ворота исправления

- База 2.0.0: пользователь подтвердил 14/14, автоматические тесты 83/83. После приёмки сообщено об исчезновении подсветки.
- 86/86 групп тестов. Три новые группы: независимый активный признак, actual render ветви PageControl, начальный выбор, переключение, отключённые вкладки, сохранение VCL Highlighted, основной PageControl, повторный монтаж и закрытие. Стиль подсветки проверен статически.
- Синтаксис JS/CJS, локальные ссылки, неизменный набор модулей и прежние примеры проверены. Link_Unit.js побайтно совпадает с базой. Изменения в UI.js/styles.css/index.html, тестах и документации; остальные файлы неизменны.
- Один итоговый архив 2.0.1. Визуальная проверка в реальном браузере остаётся необходимой (Chromium недоступен).

## 2.1.0 — ворота релиза

- База 2.0.1 подтверждена пользователем; 86/86 прежних групп, SHA-256 ZIP базы 880f5257853c77f91e19a8972e84d23dc0021aa5b0ddee4697cf761c568c558a.
- 94/94 групп (86 прежних + 8 новых). Полный CAN/TCO/PGN снимок, 8 масок Find/Tout, 7 групп, все комбинации статусов TCO, 23 битовых индикатора, CAN_SAE, границы BE16/BE32, неизвестные/нулевые данные, старые снимки, повторное чтение и DOM-обновление. Тесты навигации и ранее принятых режимов прошли.
- Синтаксис всех JS/CJS, локальные ссылки и архив проверены; прежние примеры, набор JS-модулей, CAN.js, Link_Unit.js (SHA-256 476edbd4a1f2bd217622f6ae036daa59d38d915ba0d15ec20ba0d53f27a76c8d), физические заглушки, модель и дорожная запись без изменения.
- Только один итоговый ZIP 2.1.0. В реальном Chromium проверка не выполнена (бинарный файл отсутствует), визуальная приёмка обязательна. Важно: семантика исходных показаний не сертификат диагностики, группировка Find/Tout описывает сохранённые байты, не текущее состояние автомобиля.

## 2.2.0 — ворота релиза

- Стабильная база 2.1.0 принята пользователем по 13/13 ручных пунктам, 94/94 групп предыдущих тестов. SHA-256 базы deb60d01290d8da63f474cd0a6512472c89b548a3c66a73a3313ac13502e3c44.
- 104/104 групп (94 прежних + 10 новых): полная карта полей, CCVS/DSC_Flags1s/Gear_Num, EBC1/DC1, обе интерпретации CheckBox293, все адреса PS, старые и новые форматы, sentinel/отсутствующие записи, целостность конфигурации, имитатор/цикл PageIndex=7, readonly и локальное событие, реальные функции UI refresh с DOM-двойниками.
- Синтаксис всех JS/CJS, локальные ссылки, идентичность Link_Unit.js (SHA-256 476edbd4a1f2bd217622f6ae036daa59d38d915ba0d15ec20ba0d53f27a76c8d), набор JS-модулей, старые примеры и архив проверены. Модель, дорога и аппаратные заглушки неизменны. 
- Единственный итоговый ZIP 2.2.0. Chromium недоступен, поэтому визуальная браузерная проверка остаётся обязательной. Снимки синтетические: не подтверждение реальной связи, измерений автомобиля, калибровки или исправности тормозной системы.


## 2.3.0 — ворота релиза

- База 2.2.2 принята пользователем; 104/104 исходных групп тестов. SHA-256 ZIP f9a2f7eea9cafce48622f48d07697c406f2e398bc3e52c53892fddaba97586ee.
- 112/112 групп, 8 новых: валидация Word/Byte и null, размеры 4/6, 30 подписей, ветви типов 3/6/7/8, Round и строгие границы, полный перебор битов LampOsc, аналоговый/цифровой вход, отложенный и повторный показ/очистка, INI, локальный выбор, canvas с DOM-двойниками, повторное чтение и цикл имитатора только с сенсорными записями.
- Синтаксис JS/CJS, локальные ссылки, неизменный набор JS-модулей, старые примеры, сохранность Link_Unit.js (476edbd4a1f2bd217622f6ae036daa59d38d915ba0d15ec20ba0d53f27a76c8d) и целостность итогового ZIP проверены.
- Единственный итоговый архив. Реальный Chromium недоступен (отсутствует исполняемый файл); ручная визуальная проверка file:// необходима. Синтетические тестовые пороги не предназначены для проверки реального автомобиля.


## 2.4.0 — ворота релиза

- 2.3.0 принята пользователем 10/10; 112/112 автоматических групп. SHA-256 базы 4ff5457c74fcde901a6a23d951c100992638f53ea2ec68cc43a04707f971d22e.
- 119/119 групп, 7 новых: точные 24 соответствия DFM и цвета, форматы 12/16/20/24, относительное время и равные timestamps, пауза/продолжение/повтор, 599 и пакетное переполнение развёртки, очистка отдельно от перемотки, валидация и сброс старых данных, байтовая идентичность сохранённых записей, оригинальное подключение canvas и UI timer/event с DOM-двойниками.
- Набор JS-модулей, прежние примеры и Link_Unit.js (SHA-256 476edbd4a1f2bd217622f6ae036daa59d38d915ba0d15ec20ba0d53f27a76c8d) сохранены. Синтаксис JS/CJS, локальные ссылки и итоговый ZIP проверены. Реальная браузерная приёмка необходима — исполняемый файл Chromium отсутствует.

## 2.5.0 — ворота релиза

- База 2.4.0 принята пользователем 11/11; 119/119 исходных групп. SHA-256 базы a04552ef8c9af93bd5c1492086081a82a8ad5ca90458fb4f7b10923ed332756c.
- 126/126 групп (119 прежних + 7 новых): 28-байтовые форматы 24 и 20, сохранение первого кадра, формулы D0–D7 и ID, маркер Delphi, интервалы и пакетная обработка, фильтрация/режим/каналы, 595 отсчётов, очистка/перемотка, неверные записи, DOM/canvas и фактические обработчики UI с DOM-двойниками (включая паузу вкладок, асинхронный сброс и оригинальный файл).
- Набор JS-модулей, предыдущие примеры, модель и ранее принятые вычисления сохранены; Link_Unit.js SHA-256 476edbd4a1f2bd217622f6ae036daa59d38d915ba0d15ec20ba0d53f27a76c8d. Проверены синтаксис, локальные ссылки и итоговый ZIP. Не добавлены исключённые модули.
- Только итоговый ZIP. Реальная браузерная проверка file:// не выполнена: бинарный файл Chromium отсутствует. Синтетические CAN-записи не подтверждают диагностику или исправность реального автомобиля; CANUSB и запись ECU недоступны.

## 2.6.0 — ревизия оставшегося объёма

Из таблицы TForm1 выбрана автономная группа RoadTestPage (Button7/8, StartRT_View, DrawRoadTest, DrawRoadTimer, ScrollBar1Change, RoadTestBoxMouseDown/Move, CheckBox22Click, Label70/126/263Click). Сверены активные ветви Delphi, ширина DFM, NumberOsc_* и форматы. Это функциональная ревизия выбранного блока, а не доказательство переноса всех процедур.

Дальнейшая классификация по области исходного кода и UI:

- Офлайн-кандидаты: локальные представления/обработчики компонентов, форматирование и проверка локальных файлов, отчёты из сохранённых данных, просмотр справочников. Кандидаты требуют отдельной сверки процедуры с исходником и проверки возможных побочных эффектов.
- Смешанные процедуры и частичные реализации: View_SKU_CFG, PGM_Osc, DefConfigLoad, LoadMotoRAM/LoadMotoEEPROM, различные обработчики выбора файла. Их безопасные ветви могут быть выделены лишь при наличии данных; не считать всю процедуру перенесённой из-за одного совпадения имени.
- Зависимые от оборудования: CANUSB_Read, USBopenClick, RoadTestEmul, RoadAccelEmul, PWMTestEmul, PCB_Test, VDC_Test_Reset, Lamp*Click, Wr* и программирование/калибровка ECU. Оставлены неперенесёнными; физическую работоспособность не имитировать и не заявлять.
- ViewCNT — вычисление в комментариях оригинала; нет активной процедуры подсчёта для самостоятельного восстановления.

## 2.6.0 — ворота релиза

- База 2.5.0 принята пользователем 13/13; 126/126 исходных групп. SHA-256 базы c67af024b6f4d53847fc21ca13841a196908f1eb1c78369e4f6619ae6007af2f.
- 132/132 (126 прежних + 6 новых): все 4 формата и 3 служебные метки, побайтовый исходник, фактическая карта DFM, окно 600 и край записей, временные метки, курсор/deltaX/условная линейка A, валидация, независимость просмотра и OscPlayback, реальные обработчики UI с DOM-двойниками, масштаб 200%, ошибки и гонки загрузки.
- Синтаксис JS/CJS, локальные ресурсы HTML, неизменный набор JS-модулей, предыдущие примеры, Link_Unit.js SHA-256 476edbd4a1f2bd217622f6ae036daa59d38d915ba0d15ec20ba0d53f27a76c8d и целостность архива проверены; CAN.js/OfflineModes.js неизменны.
- Один итоговый ZIP 2.6.0. В реальном Chromium не проверено: исполняемый файл отсутствует. Необходима ручная браузерная проверка file://. Демонстрационные файлы синтетические; линейка A не является проверкой тормозной системы или датчика.

## 2.7.0 — ворота релиза

- База 2.6.0 принята пользователем 14/14; 132/132 исходных групп. SHA-256 базы 728a253e0da82015ebe98240c10ba42fbd72caa756c41ba4761eb2caf30df709.
- 139/139 групп (132 прежние + 7 новых): суммы BE16/BE24, отсутствие данных/ошибки/границы, явная база и readonly, 768 строк, RAM RamStart/org/ds и символы с суффиксом, буквальный Const db и CP1251, фактические DOM Gdump/MotoGrid/Label68/116/293, локальные обработчики, race-защита дампа/карты/Const, оригинальная копия и прежний raw editor.
- Имена процедур и компонентов сохранены в пределах автономной области: CheckSUM_DumpMOT сравнивает исходную сумму (не выполняет запись Delphi); LoadMotoRAM используется в Gdump, не в аппаратном выборе MotoGridOss; LoadMotoEEPROM не переписывает последнюю сумму; Button15 экспортирует оригинал, а не создаёт новое содержимое Const. GetMotoRomCheckSum, LoadATMELInc, Dump_SKU_CFG, аппаратные побочные эффекты и генерация программных файлов остаются неперенесёнными. Реальный расширенный синтаксис ASM/INC не подтверждён; заявлена ограниченная грамматика README.
- Проверены синтаксис JS/CJS, локальные ссылки HTML, набор JS-модулей и предыдущие примеры, Link_Unit.js SHA-256 476edbd4a1f2bd217622f6ae036daa59d38d915ba0d15ec20ba0d53f27a76c8d и итоговый ZIP. Иные модели, формы DFM и диагностические файлы не изменены.
- Только один итоговый ZIP. Реальная браузерная приёмка необходима; исполняемый файл Chromium отсутствует. Синтетические файлы и суммы не свидетельствуют о работоспособности реального ECU.

## 2.8.0 — ворота релиза

- База 2.7.0 принята пользователем 14/14; 139/139 исходных групп. SHA-256 базы 7dd00b4111975cee289996740b54eac13aecf25d091b8f5cda1a65bc2960d192.
- 145/145 (139 прежних + 6 новых): EQU/комментарии, независимые метки RAM, HEX, Windows-1251, неверные INC; S19 S0/S1/S5/S6/S9, длины и суммы строк, проверка перекрытий/границ, сумма целых S1 по Program_Start, большие/неполные файлы, действительные DOM-ветви и обработчики с двойниками, независимость, оригинальная копия INC, очистка и защита от гонок.
- Частичный перенос LoadATMELInc и GetMotoRomCheckSum реализован только для локальных файлов; реальное расширенное ASM/INC не подтверждено. Label69DblClick — локальный выбор файла. ATMEL_EPROMSetEditText, ATMEL_EPROMEnter, адресация аппаратных каналов RAM_adr, создание BAK и программирование не перенесены. Отсутствие подходящих S1 не считается нулевой суммой. Проверки суммы не удостоверяют данные реального ECU.
- Проверены синтаксис, локальные ссылки HTML, набор JS-модулей и прежние примеры. Link_Unit.js SHA-256 476edbd4a1f2bd217622f6ae036daa59d38d915ba0d15ec20ba0d53f27a76c8d; исключённые модули не добавлены.
- Только итоговый ZIP. Реальная браузерная приёмка необходима: исполняемый файл Chromium отсутствует.

## 2.9.0 — ворота релиза

- База 2.8.0 принята пользователем 15/15; 145/145 исходных групп. SHA-256 базы 7898f3c18f644287424c15ca5e8bdc41b7461a1ec2fe4815b263555e3e6dbdde.
- 150/150 (145 прежних + 5 новых): исходные границы роторов и колёс, отсутствующие и повреждённые данные, отдельная проверка Edit175, декодирование и покрытие области, ветвь Tip_Block, явный/default SpeedConst, неизменность байтов, различение objConfig, Config_Fail и сумма, паритет 768 строк, фактические обработчики модального окна с DOM-двойниками, поиск, сброс и гонки загрузки.
- Dump_SKU_CFG — частичный перенос только шести проверок. Полное кодирование полей, запись новых байтов, вычисление даты/идентификаторов, обновление контрольной суммы, DumpMOTcopy и Button1Click не реализованы. Исправлена проверка третьего диаметра в автономном валидаторе (в Delphi повторно проверяется Edit22). reviewSKU_CFG использует прежний декодер View_SKU_CFG и не меняет поля Form1 или сессию. 365 байт — охват диапазона, не доказательство корректности/безопасности всей конфигурации.
- Проверены синтаксис JS/CJS, локальные ресурсы HTML, набор модулей и прежние примеры. Link_Unit.js SHA-256 476edbd4a1f2bd217622f6ae036daa59d38d915ba0d15ec20ba0d53f27a76c8d. Исключённые модули не добавлены.
- Только итоговый ZIP. Исполняемый файл Chromium отсутствует; реальная браузерная приёмка необходима. Все новые файлы синтетические.

## 3.0.0 — ворота релиза

- База 2.9.0 принята пользователем 15/15; 150/150 исходных групп. SHA-256 базы 5e6b0bf2b9072a178678bbd0e19393ef0252ade006a7a5968bdc98c75b67928b.
- 157/157 (150 прежних + 7 новых): таблица разрешённых команд, размеры старых/новых пакетов, однобазовые буферы, эхо и разбиение ответов, 8N1 и последовательность BREAK с искусственными часами, ключи и явный fallback, ошибки открытия/тайм-аут/неверный/лишний ответ, disconnect, гонки выбора/закрытия, фактические UI-обработчики с двойниками; изоляция симулятора.
- Link_Unit.js изменён по новому указанию пользователя, реализован только ComAdapter=2 (экспериментальный стендовый транспорт чтения). Полный протокол, драйвер, реальный ECU и точность физического 5-baud сигнала не подтверждены. Сырые произвольные отправки и аппаратная запись закрыты; WiFiAdapter исключён, сетевых мостов нет. Com2_Init, Winsock-имена — недействующие функции. TFormISO использует реальный транспорт только при явной инъекции стендовой панели.
- Синтаксис JS/CJS, локальные ссылки HTML, прежние примеры, исключённые модули, целостность ZIP проверены. Сборка не подтверждает безопасность тормозной системы. Браузерная и стендовая приёмка требуется.

## 3.1.0 — ворота релиза

- База 3.0.0: пользователь подтвердил 14/14 пунктов, включая реальный USB/COM стенд.
- Link_Unit.js SHA-256: 18e1c6a4e5f8925219820a98b74d226bcecf7dd6cc365193865ee922bfdd7a34 (без изменений).
- 161/161 групп: прежние 157 и четыре новых (валидация v2; round trip, изоляция и неполный ответ; T1/T2 и остановка; UI ChoicePort/BtnStart/BtnStop, экспорт, FormError и сброс).
- Нет запуска установленного Chromium (отсутствует исполняемый файл), аппаратный доступ отсутствует. Не считать 3.1.0 принятой на стенде до подтверждения пользователя.
- Снимок v2 ограничен опрошенными активными ошибками; нет EEPROM/конфигурации/истории. Все аппаратные операции записи остаются недоступными. WiFiAdapter исключён. Только итоговый архив.

## 3.2.0 — ворота релиза

- База 3.1.0 (161/161 автоматических групп); стенд 3.0.0 принят, 3.1.0 отдельно не подтверждена.
- Link_Unit.js неизменный SHA-256 18e1c6a4e5f8925219820a98b74d226bcecf7dd6cc365193865ee922bfdd7a34.
- 165/165: четыре новые группы — строгий формат v3, смещение -1 и история; 180 адресованных запросов, симулятор, короткие ответы и отмена; эксклюзивное полное чтение, пауза/возобновление и сброс; фактические UI-обработчики с двойниками.
- Tip_Block 8/9/10, строго 1024 EEPROM + 400 wire RAM. Отсутствуют подмена непрочитанных байтов, аппаратная запись и ложное подтверждение неизвестной конфигурации. Legacy 6 в режиме v2.
- Исполняемый Chromium отсутствует, аппаратный стенд недоступен. 3.2.0 требует пользовательской проверки.

## 3.3.0 — ворота релиза

- База 3.2.0, 165/165 автоматических групп; стенд 3.0.0 принят, 3.1.0–3.2.0 отдельно не подтверждён.
- Link_Unit.js неизменный SHA-256 18e1c6a4e5f8925219820a98b74d226bcecf7dd6cc365193865ee922bfdd7a34.
- 171/171: шесть новых групп — v4 и динамические метаданные/история; SKU review; отказ при некорректных указателях, изменённой таблице и коротком ответе; точный план 249 запросов для фикстуры и симулятор; T1/T2 отмена/пауза; фактические UI-обработчики.
- FFF8 (последние два байта) вместо запрещённого FFFE — проверенный автоматическими тестами способ, не подтверждён на физическом ECU. Только CPU21 и проверенные границы. Нет аппаратной записи.
- Исполняемый Chromium и реальный стенд недоступны; требуется проверка пользователем.

## 3.4.0

- База 3.3.0: 171 группа; приёмка 3.0.0 подтверждена пользователем, 3.1.0–3.4.0 отдельно на стенде не подтверждены.
- 176/176 групп: 5 новых — строгий декодер/исходные подписи/времена; точные 185/255 запросов и имитатор; отказ на неполном ответе/недопустимых указателях; T1/T2 пауза/отмена/сброс; реальные UI-обработчики с имитированным транспортом.
- Link_Unit.js не изменён. Физические команды только чтения, WiFi и исключённые модули не добавлены. CRC отображается как сохранённая сумма, а не результат проверки ROM.
- Исполняемый Chromium и физический ECU недоступны. Требуется ручная браузерная и стендовая проверка.

## 3.5.0

- База 3.4.0, 176 групп; 181/181 автоматических групп (5 новых: декодер и отображение, точные 8 запросов и имитатор, некорректные указатели/короткий ответ/отмена, отдельный замороженный проход T1/T2, реальные UI-обработчики с имитированным транспортом).
- Link_Unit.js не изменён, только ранее разрешённые команды чтения. Нет WiFi, исключённых модулей или команд записи. Реальный браузер и оборудование не проверены; более консервативные legacy-проверки могут ограничить поддержку некоторых карт.

## 3.6.0

- База 3.5.0, 181 группа. 186/186 автоматических групп (5 новых: декодирование и исходные поля, точный план чтения и имитатор, отказ на повреждённом ответе и перекрытии в обоих порядках, T1/T2 независимые отсчёты, реальные UI-обработчики с имитированным транспортом).
- Link_Unit.js побайтно сохранён. Нет WiFi, исключённых модулей, записи или передачи кадров CAN. Физическая приёмка и браузерный запуск не проверены. При несовместимой legacy-карте дополнительные запросы не выполняются.

## 3.7.0

- База 3.6.0, 186 групп; 191/191 автоматических групп (5 новых: декодирование VDC/UTIL/AGS и legacy-формул, точные 6 запросов и два ответа общего Test_VAR7 в имитаторе, частичный ответ и обратный порядок перекрытий, T1/T2 независимо обновляемые секции, реальные UI-обработчики с имитированным транспортом).
- Link_Unit.js побайтно сохранён; физический COM использует прежние команды чтения. Нет WiFi, исключённых модулей, записи или управления. Браузер и стенд требуют отдельной проверки.

## 3.8.0

- База 3.7.0, 191 группа; 196/196 автоматических групп. Пять новых: точные формулы и поля SenOscRead, планы 5/6 запросов и комбинированный имитатор, частичный ответ/отмена и обратный порядок пересечений, T1/T2 разовое независимое чтение/повтор/остановка, реальные UI-обработчики с имитированным транспортом.
- Link_Unit.js побайтно сохранён. Никаких новых команд кроме прежнего RAM read; нет аппаратных тестов, записи, WiFi или исключённых модулей. Chromium недоступен (исполняемый файл отсутствует), физический стенд не проверен.

## 3.9.0

- База 3.8.0, 196 групп; 201/201 автоматических групп. Пять новых: исходные кадры, поля и строгий формат истории; ограниченный буфер, точный план 5/6 и отмена; повторная офлайн-имитация без подмены истории; T1/T2 циклическое чтение, пауза в двух состояниях, продолжение, остановка/ошибка; UI-обработчики и экспорт.
- Link_Unit.js побайтно сохранён. Транспорт и список допустимых команд не изменены. Нет реального стенда и работоспособного Chromium в среде тестов.

## 4.0.0

- База 3.9.0, 201 группа; 207/207 автоматических групп. Шесть новых: декодер, источники и приоритет времени; точный план 3 RAM-запросов/общие окна/имитатор; частичный ответ и обратный порядок перекрытий; T1/T2 разовое чтение/повтор/остановка; реальные обработчики UI; представление Form1 и сброс флагов.
- Link_Unit.js побайтно сохранён. Только прежняя команда Moto_RD_RAM, без записи/калибровки/тестирования. Chromium недоступен, аппаратная приёмка не подтверждена.

## 4.1.0

- База 4.0.0, 207 групп; 213/213 автоматических групп (6 новых: раскладка и строгий импорт; точные 2/3 RAM-запроса и независимый повтор общего регистра; неполные ответы/отмена/пересечения; последовательная работа T1/T2; реальные UI-обработчики с mock-транспортом; отображение исходных значений и сброс Form1).
- Link_Unit.js сохранён побайтно. Новых команд нет; запуск PCB-тестов, запись, управление, калибровка, WiFi и исключённые модули не добавлены. Реальное оборудование и браузер не проверены.

## 4.2.0

- База 4.1.0, 213 групп; 219/219 автоматических групп (6 новых: 32 позиции и отсутствующий legacy-блок, точный 4/3 RAM-план и комбинированный имитатор, неполные ответы/отмена/пересечения, T1/T2 повтор, Form1 представление и сброс, UI-обработчики и экспорт с предыдущими секциями).
- Link_Unit.js неизменён побайтно; только прежняя Moto_RD_RAM. Браузер и физическое оборудование не проверены. Нет записи, калибровки, аппаратных тестов, WiFi и исключённых модулей.

## 4.3.0

- База 4.2.0, 219 групп; 225/225 автоматических групп (6 новых: индексы трёх массивов и строгий импорт, точный план 8 чтений и имитатор, поздний неполный ответ/отмена/пересечения, T1/T2 повтор/ограничение профиля, Form1 представление, реальные UI-обработчики с mock-транспортом и экспортом).
- Только прежняя Moto_RD_RAM; Link_Unit.js побайтно сохранён. Нет передачи CAN, управления, записи, калибровки, WiFi, исключённых модулей. Браузер и физический стенд не проверены.

## 4.4.0

- База 4.3.0, 225 групп; 231/231 автоматических групп (6 новых: CRC/PA-раскладка, профильная/строгая валидация и identity fallback; точные 1/2 RAM-ответа и раздельный имитатор; неполный ответ, отмена и пересечения; T1/T2 повтор; исходные Programmer-компоненты/блокировка/сброс; реальный UI-обработчик с mock-транспортом и экспортом).
- Link_Unit.js побайтно сохранён. Периферийные FPROT/MCGTRM намеренно не читаются. Программирование, запись, тесты, WiFi и ранее исключённые модули не добавлены. Браузер и физический стенд не проверены.

## 4.5.0

- База 4.4.0, 231 группы; 234/234 автоматических групп (3 новые: полный последовательный проход/точные запросы/фазы/байты/времена/офлайн-повтор, legacy-проверка до дополнительных запросов и отмена/ошибка, исключительное T1/T2 чтение и сброс; расширен существующий UI-тест для liveComplete и экспорта).
- Координатор не добавляет новых адресов, транспортных команд, схемы JSON или аппаратных действий. Link_Unit.js неизменён. Реальный браузер, физический USB/COM и стенд не проверены.

## 4.6.0

- База 4.5.0, 234 группы; 237/237 автоматических групп (3 новые: исходные поля PrepRep и принятые примеры, активные/полные/legacy, маски и отдельные CRC/времена; безопасный HTML и имя файла, неизменность источника; реальные обработчики формы, экспорт/принтер mock и сброс/ограничение источников).
- FormProtocol — пассивный HTML-отчёт, адаптация Word/OLE к file://. Не выполняются первичная/окончательная проверка и авторизация. INI не изменяется. Link_Unit.js побайтно неизменён; никаких новых транспортных команд и исключённых модулей. Реальные браузер, принтер и стенд не проверены.

## 4.7.0

Form1.ButtonXBR1Click: 320 декларативных строк Word_Row, оригинальные имена, подписи, единицы и последовательность. HTML вместо Word/OLE/CFG.docx; другой ButtonXBR1Click не перенесён. Отсутствующие данные и неверный ItemIndex не заменяются DFM-значениями. Двойная строка 232 сохранена, Edit65 не подставляется из формы. Только анализ DumpMOT, без новых команд или операций записи. Автоматический тест в Node VM; ручная браузерная проверка требуется.

## 4.8.0

Form1.Button39Click — локальная адаптация первоначального копирования/загрузки DumpMOT. Сравнение A/B, 1–768 байт, 768 строк ASM, явные пропуски, общий профиль, checksum/Config_Fail, HTML. Ни принятый снимок, ни форма, ни INI не перезаписываются. DumpMOTcopy_to_DumpMOT, аппаратная запись и генерация изменённого дампа не реализованы.

База 4.7.0: 240 групп; 243/243 успешных (3 новые). Синтаксис, HTML, неизменность Link_Unit.js и ZIP проверены; реальный браузер/стенд не проверены.

## 4.9.0

Button26Click — пассивная адаптация исходного Form6 Dump Flash. Сохранённая память, адресные области и селекторы проверяются существующими декодерами. Motdump отображает только имеющиеся данные; 16 байт в строке, 256 в странице. Экспорт BIN и отдельного каталога JSON. Не запускается Form6.bReadClick, не производится Flash/RAM/EEPROM-чтение или запись, не открываются произвольные адреса. Другие аппаратные кнопки закрыты.

База 4.8.0: 243 группы; 246/246 успешных (3 новые), 45 файлов снимков. Синтаксис, HTML, неизменность Link_Unit.js и ZIP проверены; реальный браузер/стенд не проверены.

## 5.0.0

LoadFileCar / FileCarName / ComboBox3: перенос выбора локальных профилей для существующей автономной модели. Поиск каталога Delphi заменён file picker; выбор из INI и явный экспорт INI, сброс модели при смене профиля. Расчётный код и аппаратные функции не изменены.

## 5.1.0

Chart1ClickLegend: все 24 позиции TeeChart, выбор групп, скрытие/возврат линий, общие состояния и оси. Алгоритм модели и транспорт неизменны.

## 5.2.0

PolyBtnClick / Button33Click: общий жизненный цикл офлайн-расчёта, синхронные кнопки, проверка параметров, индикация фаз, отмена и защита от устаревших результатов. Аппаратная часть PolyBtnClick не перенесена.

## 5.3.0

LoadABSIniFile / SaveABSIniFile (глобальные процедуры Delphi): реализован только фрагмент [Poly] и [Poly_Enable]. Все 24 оригинальных имени Series, локальные настройки, синхронизация Edit32/ComboBox1/ComboBox2 с Chart1, независимый экспорт INI. MaxSizeOnRun — значение для совместимости, автоматическая максимизация не реализована. Аппаратных вызовов нет.

## 5.4.0

LoadABSIniFile / SaveABSIniFile: только локальные семь секций настроек осциллографов и RoadTest, 107 значений. Три отдельные маски видимости, 24 цвета, метаданные адресов и селекторов. Системный TColor сохраняется числом; прямой RGB преобразуется точно. Label56Click и аппаратные операции не переносились. 261/261 групп автоматических тестов, включая демонстрационную запись, переходы форматов, тестовый DOM и CP1251. Реальная браузерная/стендовая приёмка ожидается.

## 5.5.0

Label56Click / ColorDialog1 — все 24 исходных Label, двойной щелчок, дополнительная клавиатурная навигация, точный RGB и отмена. Изменяется одна локальная цветовая настройка, обновляются OscBox и RoadTestBox без сброса данных, экспортируется TColor в OSC_Color. Ветвь аппаратного DrawGrid при Com_Connected_F не переносилась. 264/264 автоматических групп, включая оригинальную карту DFM, обработчики и Canvas в тестовом контексте. Ручная браузерная/стендовая приёмка ожидается.

## 5.6.0

Локальные каталоги Selector_Oss / Selector_Oss_Old / RoadTest_VAR, профиль Delphi по Tip_Block и ручной просмотр, условная видимость Road, изменение только двух Sel_OSC значений. Сохранение исходных названий. Вызовы DownLoadOscAddress и аппаратная часть PageControl1Change не переносились. 267/267 групп тестов (включая тестовый DOM и CP1251); ручная браузерная/стендовая приёмка ожидается.

## 5.7.0

Локальная карта Motorola с существующим LoadMotoRAM, исходными 24 Edit, Panel8, MotoGridOss и четырьмя процедурами. Адреса меняются только в локальном OSC_Address, не в записи и не на ECU. Файл выбирается вручную; ATMEL и Update OSC Adr не активированы. 270/270 групп тестов. Реальная браузерная/стендовая приёмка ожидается.

## 5.8.0

RAM_adr, Edit18/Edit19, Edit14Click и Select: локальный выбор числового ATMEL-адреса из общего INC-парсера, только OSC_Address_AT1. Исходный INC не изменяется. Motorola независима, Button3/rg3 не активированы. Новая аппаратная логика не добавлена. Ручная браузерная/стендовая приёмка ожидается.

273/273 групп автоматических тестов, включая регрессию 5.7.0 и три новые группы.

## 5.9.0

rg1Click — 9 номинальных диаметров; Edit343Click — чистая геометрическая формула в TyreGeometry.js. Edit27Click, Edit22Click, Edit175Click — ограниченный локальный перенос с валидацией источника. Новые события ввода и кнопка не выполняют аппаратных действий. 276/276 групп автоматических тестов; ручная приёмка ожидается.

## 6.0.0

SensOsc_Check: подробное локальное представление проверяемых слов, исходных порогов и результата из того же расчёта, что Edit425. Фильтры и CSV являются только просмотром сохранённых/прочитанных отсчётов. 279/279 групп автоматических тестов. Ручная приёмка ожидается.

## 6.1.0

Просмотр исторических отсчётов SensOsc_Check использует прежние пороги и формулы, не меняя текущего результата Edit425, графика, источника или транспорта. Точные уже сохранённые времена v3/v4 и сведения о вытеснении экспортируются только при наличии. 282/282 групп автоматических тестов (три новые). Ручная браузерная и стендовая приёмка ожидается.

## 6.2.0

Локальные итоги всех сохранённых отсчётов SS_Check по тому же алгоритму, что текущие 20/30 строк; первый/последний False, первое неизвестное сравнение и CSV. Смена источника закрывает устаревшую сводку; вычисление по истории не инициирует транспорт. 285/285 групп тестов; реальная браузерная и стендовая приёмка ожидается.

## 6.3.0

Button81Click/Button41Click: пассивный просмотр сохранённых CFG AGS/SAS через Motdump. Секторы v1 представлены только реальными фрагментами; абсолютный адрес и неизвестные байты не реконструируются, отдельная PGM_CRC не смешивается с сектором. 288/288 групп автоматических тестов (3 новые); реальная браузерная и стендовая приёмка ожидается.

## 6.3.1 — USB/COM Break received

Точечное исправление Link_Unit.js по предоставленному захвату: явно снимаются RTS/DTR до 5-бодовой последовательности; приём не создаётся до её завершения; очистка RX через cancel и восстановление ожидаемого остаточного BreakError только до 72 02. После идентификации нефатальные ошибки Web Serial по-прежнему останавливают сессию приложения. Нативное управление DCB и абсолютное аппаратное время не гарантируются. Стендовая проверка COM4 ожидается.

Автоматическая регрессия: 291/291 групп, включая три новые группы USB/COM; целостность архива и синтаксис проверены.


## 6.3.2 — USB/COM STATUS_ACCESS_VIOLATION

По новому захвату подтверждены CLR_RTS/CLR_DTR; код 0 в JS отличается от кода 10 в Delphi. Начальный codinit=10, безопасное чтение значений из INI без подстановки нуля при недостающем ключе. Убрана временная отмена нового RX-потока до TX; реализовано чтение с отбрасыванием остатков и ограниченным восстановлением reader только в 200 мс до 72 02. Протокол/состав разрешённых команд неизменны. Это не гарантия исправления нативной аварии; браузер и физический COM4 предстоит повторно проверить.

Автоматическая регрессия 6.3.2: 292/292 групп (три обновлённые группы USB/COM и одна новая относительно 6.3.1; все остальные сохранены). Проверки синтаксиса JS, локальных ссылок и целостности архива пройдены.


## 6.3.3 — USB/COM, LinkRead timeout

В реальном захвате 6.3.2 виден только эхо-ответ 72 02, нет трёх ключевых байт. Реализованы 20 мс перед логическим LinkRead (на каждый разрешённый запрос), абсолютные целевые отметки Send5Baud, отчёт о длительностях и частичном ответе. Прежнее отбрасывание остатков RX и ограниченная обработка BreakError только до TX сохранены, физическое время драйвера не гарантируется; отсутствие ответа ЭБУ после исправления требует проверки на стенде.

Автоматическая регрессия 6.3.3: 295/295 групп (292 прежних + 3 новых). Проверка синтаксиса JS, локальных ссылок и целостности архива пройдена.


## 6.3.4 — данные формы после соединения

Стенд 6.3.3: успешная идентификация, отсутствие автоматического DefConfigLoad / DumpATLoad и применения конфигурации к вкладкам. Реализованы автоматическое базовое чтение, поэтапная публикация, начальный разовый отсчёт поддерживаемых групп, пропуск неверных предварительных адресных планов и обратимое отображение конфигурации в ComponentState. Тест заголовка использует 40 байт реального захвата с 2B00; остальное — синтетические данные существующего fixture. Проверка FFF8 и остальных безопасных диапазонов сохраняется. Аппаратная проверка 6.3.4 не выполнена.

Автоматическая регрессия 6.3.4: 300/300 групп (295 прежних + 5 новых); синтаксис JS, локальные ссылки и целостность архива проверены. Link_Unit.js побайтно сохранён.


## 6.3.5 — исправление запроса вектора запуска

Стенд 6.3.4: ошибочный FFF8 → 4E80 → остановка по Adress_Ident. Подтверждённая команда Delphi 6F FF FE 00 → 6F FF FE 00 2B 00 50 00 C0 00 E0 00 80. Исправлен адрес, извлечение Program_Start, транспортная граница и обработка v4 (старый FFF8 и новый FFFE). В тесте реальный префикс ответа и заголовка, оставшиеся байты — синтетический fixture; проверены 249 запросов после идентификации, приём секций, replay и отклонение неверной сигнатуры. Не подставляется фиксированный 2B00. 302/302 тестовых группы, все 300 прежних без потерь. Синтаксис JS и целостность архива проверены. Реальный ECU и браузер file:// текущей версии требуют ручной проверки.

    
## 6.4.0 — опрос по активной вкладке

6.3.5 подтверждена пользователем на стенде (все 10 пунктов). В 6.4.0 используются проверенные планы чтения и те же T1/T2, физический транспорт побайтно неизменен. Стратегия явного opt-in после фиксированного снимка; обновление по группам с раздельными timestamps, без смешивания времени базового снимка и новых ошибок. Проверены точные планы на синтетических снимках v3/v4, смена вкладки, сериализация, пауза, остановка, отказ транспорта, UI-проводка и восстановление конфигурации. Реального COM4 в среде нет. Попытка Chromium file:// не выполнена: отсутствует бинарный файл Chromium. Требуется ручная проверка браузера и стенда.

Автоматическая регрессия: 305/305 групп (302 прежних + 3 новых), синтаксис всех JS, локальные ссылки и целостность итогового ZIP проверены.

    
## 6.4.1 — ожидание перед опросом датчиков

Пользователь уточнил STATUS_PENDING на COM4 до нажатия «Начать опрос датчиков». Захват содержит 117.472 с между записью ожидающего чтения и TX 6F 03 38 00; получено только эхо. Программная пауза T1 подтверждена; тайм-аут самого ЭБУ не доказан. Добавлена проверка соединения через ранее разрешённый 6D с полным ответом, без параллельных запросов и изменения сохранённого снимка. 6F 0338 не изменялся: по уточнению пользователя это первый запрос SenOscRead (Wheel0_Speed, динамический указатель из Adress_Ident[63..64]). Предыдущая проверка «idle без любых TX» обновлена: в idle нет RAM/EEPROM-запросов, есть один 6D. Проверка физического COM4 и file:// на реальном браузере ожидается.

Автоматическая регрессия: 307/307 групп (305 прежних, проверка idle адаптирована к keepalive, + 2 новые); синтаксис JS, локальные ссылки, неизменность Link_Unit.js и целостность ZIP проверены.


## 6.5.0 — частота опроса и развёртка датчиков

6.4.1 принята пользователем на COM4 по всем семи пунктам 28.12.2026. 6.5.0 оптимизирует только планирование полного SenOscRead, добавляет измерение фактической частоты/длительности и фиксированную развёртку PaintBox2; параметры протокола и запреты сохранены. Проверены расчёт периода/overrun/сброс, границы 256-позиционной развёртки, предыдущие офлайн-снимки, выбор периода/статистика в UI, сохранение полного JSON без презентационных полей, последовательные запросы и сохранение keepalive на паузе. Тест UI использует исполняемые оригинальные обработчики с имитацией DOM и симулятором ЭБУ, не реальный браузер.

Автоматическая регрессия: 310/310 групп (307 прежних + 3 новые); 205 уникальных HTML ID, 47 локальных ссылок, синтаксис всех JS; Link_Unit.js, Link_Processor.js, Com_Thread.js и Screen_Thread.js побайтно совпадают с 6.4.1. Реальный COM4 и браузер file:// в этой среде недоступны; требуется ручная приёмка фактической частоты, отображения, подключения и длительной работы. Целевой период 250 мс и шкала 0–512 / 256 позиций — выбранная адаптация, а не заявленная полная эквивалентность Delphi.


## 6.6.0 — OscRead USB/COM

Основание: полная ручная приёмка 6.5.0 и явное разрешение пользователя расширить Link_Unit.js ровно командой Moto_OscFrame (0x63). Проверка диффа транспорта: добавлена одна запись разрешённых команд и ветвь фиксированного числа каналов 20/24, count byte и длины ответа. Остальные методы и инициализация не изменены. Команды 0x62 и вторичного CPU 0xE3 запрещены. Профиль 6/CPU21 требует принятого полного снимка v4, 8/9/10 — v3. Все пять новых групп тестов используют синтетические данные, включая имитацию Web Serial, строгие длины/эхо, обрыв/ошибку, сохранение целого кадра, сохранённый неизменный JSON, T1/T2, keepalive, паузу/очистку, переключение source и реальный код обработчиков DOM/canvas, экспорт/импорт 20/24. Для устойчивости прежнего теста экранного цикла фиксированное ожидание 15/150 мс заменено ограниченным ожиданием того же результата; проверка коалесцирования, одного цикла и отсутствия ошибок сохранена. 315/315 групп: 310 прежних и 5 новых. 212 уникальных HTML ID, 47 проверенных локальных ссылок; все JS прошли node --check. Com_Thread.js, Screen_Thread.js, DiagnosticSnapshot.js, ECUSensorRead.js, ECUPagePoll.js и OscIni.js побайтно сохранены. Архив проверен на целостность. Браузерный smoke-test file:// попытка не выполнена (chromium launcher имеется, бинарный /usr/lib/chromium/chromium отсутствует); COM4 недоступен. Требуется действительная приёмка на стенде, особенно длина/содержимое 0x63 без предварительного 0x62. Возможна необходимость дальнейшей сверки только при наличии реального захвата. Не утверждается аппаратная высокочастотная эквивалентность Delphi. Целевой период 100 мс, лимит 100000 кадров, сохранение пауз и unmarked BIN с ручным выбором 20/24 — проектные решения этой версии.


## 6.7.0 — RoadTestBox USB/COM
Полная ручная приёмка 6.6.0 (включая TX 63 14, RX 23 байта, сохранение и автономное воспроизведение 20 каналов) подтверждена пользователем. Delphi Button6Click перед регистрацией вызывает DownLoadOscAddress, что потребовало бы неприемлемого без отдельного согласования 0x62; вместо этого 6.7.0 использует пассивную уже принятую команду OscRead. TRoadLiveReview непосредственно читает массив полных кадров TOscRecording, скользящее окно 600 кадров в процессе опроса, после паузы просмотр с первого кадра. Независимые источник файла и курсоры; настройки каналов/цветов/меток общие для двух источников RoadTestBox. Button6 включает/продолжает или ставит на паузу существующую сессию, Button7 сохраняет только полные кадры на паузе либо исходный локальный файл, Button8 по-прежнему открывает локальные записи. Новых команд и потоков не добавлено. Link_Unit.js, Link_Processor.js, LiveDiagnostic.js, Com_Thread.js, Screen_Thread.js, Forms.js и mainABSdiag.js побайтно совпадают с 6.6.0. 317/317 групп тестов (315 прежних + 2 новые: логика 20/24 каналов и исполняемые производственные UI-обработчики с имитацией COM/DOM/canvas), синтаксис всех JS, 212 уникальных HTML ID, 47 локальных ссылок, архив из 136 файлов проверены. Физический COM4 и исполняемый Chromium в этой среде недоступны; необходима ручная приёмка file:// и стенда. Это пассивная дорожная регистрация существующего монитора, а не полная аппаратная процедура RoadTest Delphi; CAN-осциллограф и 0x62 не реализованы.


## 6.8.0 — CAN-монитор USB/COM
Основание: полная приёмка 6.7.0 и отдельное согласие пользователя, предоставившего реальную трассу 42-байтовой команды 62 (12 адресов, 17 нулей), 43-байтового ответа с 22 и двух кадров 63 14 (20 байтов + 80). Точная копия запроса из трассы проверена на адресе 02EB в тесте; в работающем приложении используется валидированный динамический указатель Adress_Ident[59..60]. Узкий путь 62 в Link_Unit.js требует legacy-профиль, источник DownLoadCANAddress, точную перестановку адресов и нулевой хвост; нет произвольной команды записи. 63 в CAN проверяет статус 80 в TFormISO, в обычном режиме не меняется. T1/T2, RoadTest.js, Forms.js, mainABSdiag.js, DiagnosticSnapshot.js и прежние планы диагностики сохранены. Новый режим хранит отдельные CAN-кадры, одно конфигурирование в сессии, паузу/keepalive, запрет на смешивание и явное подтверждение внешнего восстановления обычного монитора после отключения. BIN — существующая структура CAN 28 байтов (4 + 20 + 4 нуля), без маркера, выбор формата 20. 322/322 групп (317 прежних и 5 новых): точная трасса, Web Serial с фрагментацией и ошибками, декодирование и файл, реальный T1/T2 с симулятором, исполняемые UI-обработчики и Canvas/DOM. Синтаксис всех JS, 215 уникальных HTML ID, 47 локальных ссылок; целостность архива, 136 файлов. Физического COM4 и бинарного Chromium в среде нет, поэтому требуется ручная проверка на стенде и file://. Не заявляется восстановление исходных адресов монитора в ЭБУ или полноценный захват CAN-шины; восстановление выполняет пользователь извне, флаг блокировки живёт только в текущей странице. CAN COM ограничен Tip_Block=6/CPU21.


## 6.9.0 — DownLoadOscAddress / обычная карта монитора
Основание: 6.8.0 принята пользователем (20/20) и явное разрешение на расширение 62 с конкретным захватом Delphi/COM4. 42 байта (62 + 20 адресов high/low + 00), 43 байта эхо + 22, затем 63 14 / 23 байта со статусом 80. Никакой 70; Road_Sel_Adr не изменяется. Карта INI строго ограничена диапазоном 0080–18FF, карта COM4 выбирается явно, дополнительно сверяется Road_Sel_Adr из заголовка. Проверка указателя не идентифицирует прошивку, пользователь должен выбрать свою карту. Транспортное расширение ограничено 62; обычный пассивный режим и прежние чтения сохранены. T1/T2 — единственная последовательная цепочка; раздельные записи с проверкой ключа карты, без повторной 62 на паузе, с восстановлением при смене режимов, остановкой при ошибке. 326/326 групп (322 прежних + 4 новых): точная трасса и границы, Web Serial mock, T1/T2, производственные UI-обработчики. Синтаксис JS/CJS, 218 уникальных HTML ID, 47 локальных ссылок; Com_Thread.js, Screen_Thread.js, RoadTest.js, CAN.js, Forms.js, mainABSdiag.js, DiagnosticSnapshot.js побайтно совпадают с 6.8.0. Физический COM4 и исполняемый Chromium недоступны; необходима ручная проверка на стенде. Не утверждается полная аппаратная эквивалентность Delphi, поскольку 70 намеренно исключена. Флаг состояния карты не переживает перезагрузку страницы.


## 6.9.1 — Button10Click
В ответ на трассу COM4 с полным 63 14 без 62 проверено исходное Delphi: Button10Click в Paused переходит в Running и вызывает DownLoadOscAddress. 6.9.0 передавала 62 лишь при неподтверждённой/изменённой карте; возможен также выбранный пассивный режим. Точную причину конкретной трассы по её фрагменту установить нельзя. В 6.9.1 только StartOscRead(true) из Button10 принудительно, однократно при запуске, повторяет уже разрешённую 62 (при явно выбранной карте), без снятия проверок профиля и карты записи. Прежние StartOscRead() сохранены. В OscPage показаны явные источник и карта, общие с боковой панелью. 327/327 групп, новые тесты выполняют реальные обработчики и T1/T2 с имитацией транспорта, проверяют первый 62, повтор после паузы, отсутствие 62 на следующих кадрах и отказ без 63 при неправильном ACK. COM4 и исполняемый браузер недоступны; требуется ручная приёмка. Link_Unit.js и Link_Processor.js побайтно совпадают с 6.9.0, не добавлена ни одна команда, 70 по-прежнему запрещена.


## 6.9.2 — стабилизация мониторных переходов
6.9.1 принята пользователем (10/10). По результатам анализа оригинального Button6Click и общих COM-записей добавлены синхронизированная карта монитора в RoadTestPage и однократное повторное конфигурирование явно выбранной карты при Button6 Start Test. Link_Unit.js, Link_Processor.js, Com_Thread.js, Screen_Thread.js, RoadTest.js, CAN.js, Forms.js, mainABSdiag.js, DiagnosticSnapshot.js и OscIni.js побайтно сохранены; 0x70 остаётся исключена. 328/328 групп (327 прежних + 1 новая): три фактических UI-обработчика с общим T1/T2 проверены в одной сессии, включая ожидающий ACK CAN, запрет старта/сохранения другого монитора, восстановление обычной карты, повторный Button6, содержимое отдельных BIN, неизменённые локальные записи, отказ от старого подтверждения и сохранение после отключения. Синтаксис, 218 уникальных HTML ID, 47 локальных ссылок, 136 файлов ZIP и целостность проверены. Физический COM4 и браузерная приёмка не проводились; нужна ручная проверка переходов на стенде. Изменение поведения Button6 относится только к явно выбранной и разрешённой обычной карте; пассивный режим и CAN Button28 сохранены.


## 7.0.0 — Update OSC Adr
6.9.2: пользователь подтвердил 16/16. Перенесена часть оригинального Button3Click, которую позволяет ранее принятая 62, без селекторной команды 70. Явный выбор локальных 20 адресов INI (0080–18FF), полный снимок Tip_Block=6, контроль готовности и ключа записи, один T1, T2 возвращает состояние idle после ACK, нет вызовов 63 или Begin записи при применении. Сохраняются обычная/CAN записи, очистка только развёртки, отказ при конфликте карты. Button3 разрешена лишь в Motorola Panel8; новый/ATMEL/офлайн и активный обмен блокируют. 330/330 тестов (328 прежних + 2 новые): точная команда и ACK через имитатор, keepalive, переход с CAN, конфликт, обрыв/поздний ответ, реальные UI-обработчики и scoped-доступность. Дополнительный INI из трассы пользователя — опциональный, для того же стендового блока/ПО. Link_Unit.js, Link_Processor.js, Com_Thread.js, Screen_Thread.js, RoadTest.js, CAN.js, Forms.js, mainABSdiag.js, OscIni.js и DiagnosticSnapshot.js без изменений. Отсутствует поддержка 70, ATMEL и новых аппаратных команд; COM4 и реальная браузерная приёмка ещё не проверены.

## 7.1.0 — карта каналов COM
7.0.0 вручную принята (15/15). Новый вспомогательный просмотр разделяет локальные INI, выбранный план 62, последний достоверный ACK и карту первого полного кадра. Обычная запись фиксирует массив адресов только при фактическом успешном Append; выдача копий, очистка и новое соединение сбрасывают метаданные, отключение и смена монитора сохраняют запись. CAN показывает проверенный указатель и реальные 12 смещений без предположений о последних восьми байтах. Не заявляется карта адресов автономного BIN или пассивного монитора без ACK. 331/331 групп (330 прежних + 1 новая, расширен интеграционный тест контроллера 7.0.0). Проверены отдельные план/ACK/запись, пассивная запись, CAN-переход, очистка, потеря связи, поздний ACK, вывод HEX/DEC и обновление таблиц. Link_Unit.js, Link_Processor.js, Com_Thread.js, Screen_Thread.js, Forms.js, mainABSdiag.js, DiagnosticSnapshot.js, RoadTest.js и CAN.js побайтно неизменны. Никаких новых команд, 70 отсутствует; BIN неизменён. Синтаксис JS/CJS и локальные ссылки проверены. Физический COM4 и исполняемый Chromium отсутствуют, требуется ручная проверка file:// и стенда.

## 7.2.0 — паспорт BIN
7.1.0 вручную принята (15/15). В дополнение к неизменённому BIN создаётся необязательный JSON схемы ABS_Diag_RecordMap v1, который хранит тип, формат, число кадров, длину, имя BIN, SHA-256 и адреса первого полного кадра либо null. Контроль совпадения BIN по встроенному Web Crypto; формат/размер проверяются до хеша. Сведения из паспорта не являются подтверждением текущего ЭБУ или подписью данных, не меняют INI, выбранный план или команды монитора. Два независимых паспорта привязаны к конкретным локальным файлам; неверная замена, смена файла/формата и удаление сбрасывают связь, запоздавшая асинхронная проверка не публикуется. Экспортируется отдельный JSON только при наличии полного BIN текущей записи на паузе/после отключения; BIN сохраняется штатно. 333/333 групп тестов (331 прежняя + 2 новые), включая известный вектор SHA-256, несовпадающие байты одинаковой длины, обычную и CAN запись, формат 24 неизвестных адресов, валидацию метаданных, реальные UI-обработчики, поздний импорт и раздельный столбец. Контроллер LiveDiagnostic.js, Link_Unit.js, Link_Processor.js, Com_Thread.js, Screen_Thread.js, RoadTest.js, CAN.js и OscIni.js побайтно неизменны. Никаких новых команд COM, 70 исключена. Требуется ручная приёмка на COM4 и проверка Web Crypto в браузере через file://.

## 7.3.0 — CSV измерений
7.2.0 вручную принята (15/15). Добавлен отдельный RecordCSV.js: 4 явных экспорта из окна карты (обычный COM, обычный BIN, CAN COM, CAN BIN), CSV UTF-8 BOM, разделитель ;, CRLF, кадры 1..N, точный TimerSynch_raw и Time_ms (пусто для утраченной первой метки Delphi), признак маркера, полный набор байтов 12/16/20/24 или CAN Raw1–Raw24 + ID и D0–D7 согласно существующему декодеру. Адресный суффикс только от карты записи COM либо привязанного паспорта, с указанием источника. Не зависит от текущего INI, плана, развёртки, выбора каналов и CAN ID. Снимок COM на паузе/после отключения, файл независимо; защита от поздней публикации заменённого BIN/паспорта. Порции 2048 кадров, предел CSV 500000, исходные BIN и паспорта не изменены. 335/335 групп (333 прежние + 2 новые): точные байты, временные метки, маркеры, форматы, CAN ID/D0–D7, карта/паспорт/unknown, порционная обработка, реальные 4 UI-обработчика, пауза и сброс источника. Дополнительная прогонка шести штатных примеров: 240/41/41/721 кадров обычных записей 12/16/20/24, 61/61 кадр CAN 20/24, число строк совпадает. Link_Unit.js, Link_Processor.js, LiveDiagnostic.js, Com_Thread.js, Screen_Thread.js, OscIni.js, RecordMap.js, RoadTest.js, CAN.js побайтно прежние. 239 уникальных ID, 49 локальных ссылок, все JS/CJS синтаксически проверены. Нет новых COM-команд, 70 исключена. Нужна ручная приёмка file:// и COM4; реального стенда в среде нет.

## 7.4.0 — локальные имена RAM
7.3.0 вручную принята (16/16). Новый MonitorSymbols.js сопоставляет точные байтовые адреса с именами из прежнего LoadMotoRAM, в том числе многобайтные суффиксы; отображение в независимых колонках карты и подсказках OscBox/RoadTestBox/CANOssBox. INC общий с Motorola Panel8, Gdump независим; при ошибке, очистке и смене INC старая аннотация исчезает, запоздавшее чтение не применяется. CAN Graph использует фактические Raw-индексы декодера, неизвестные карты не дополняются догадками. 337/337 групп (335 прежних + 2 новые, также расширены существующие реальные DOM-тесты). Проверены точные адреса и пробелы карты, многобайтные имена, совпадение колонки и подсказки, независимое происхождение, Raw/Graph, фактические загрузчик/очистка/ошибка/поздний результат, сброс и неизменённые настройки. Добавлен синтетический INC, не карта реального блока. Все JS/CJS синтаксически проверены, 242 уникальных ID, 50 локальных ссылок. Link_Unit.js, Link_Processor.js, LiveDiagnostic.js, Com_Thread.js, Screen_Thread.js, dump.js, RoadTest.js, CAN.js, OscIni.js, RecordMap.js, RecordCSV.js, Forms.js и mainABSdiag.js побайтно неизменны. Ни одной новой команды; 70 исключена; имена не меняют BIN/CSV/JSON, INI, конфигурацию или измерения. Локальная карта не удостоверяет соответствие прошивки. Физический COM4 и браузер через file:// не проверены, необходима ручная приёмка.
