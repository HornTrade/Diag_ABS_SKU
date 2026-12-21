# 0.7.7 — Mode audit

Original ComThread / ScreenRefreshThread branches (from Delphi source excerpts):

- 0: information, lamp, CAN, PCB; current simulator diagnostic polling only.
- 1: active/additional errors, lamp, PCB; diagnostic polling and error display implemented, lamp/PCB pending.
- 2: polygon speed commands and phase synchronization; offline cooperative calculation only, no speed commands.
- 3: road recording/emulation/PWM; offline timestamp playback only, no ECU commands.
- 4: test subpages, CAN/AGS/TCO; not implemented in cycle.
- 5: oscilloscope; excluded module, no polling.
- 6: EEPROM/programming; no automatic programming.
- 7: configuration; explicit simulated RAM read, no automatic polling.
- 8: programmer; no automatic programming.

T1 retains diagnostic/idle dispatch from 0.6.7. Offline model and road playback have independent cooperative scheduling; they are not a full port of T1/T2. No physical connection is claimed. Event inventory is static, not a functional test.

## Этап 1.1.4
Сравнение Com_Thread.pas подтверждает девять основных ветвей (0–8), включая восемь подстраниц тестирования (0–7). В JS сохраняется опрос 0/1, прочие страницы idle. При смене страницы UI инвалидирует поколение ComThread и очищает ожидающий снимок T2. Устаревший результат или ошибка не публикуются; текущая операция не прерывается. RAMMOTLoad/CalibrState остаются явными операциями, не добавляются в цикл без соответствующих обработчиков и данных. Физические команды не добавлены.

## 1.1.0
ScreenRefreshThread.Invalidate очищает ожидающий снимок; исключение в fnView останавливает T1/T2 через обработчик ошибки. Поддерживаются только диагностические страницы 0/1; остальные ветви оригинального Screen_Thread.pas не перенесены полностью.

## 2.0.0 — режим измерений

Ветки 0/1 остаются диагностическими. Для PageIndex=4 при явном objMeasurements в JSON разрешён локальный цикл `measurements`: повторная обработка одного сохранённого снимка, не опрос оборудования и не эмуляция временного ряда. Старый снимок без раздела оставляет ветку 4 idle. Ветки 2/3/5/6/7/8 не меняются; независимые модель и дорожная запись сохранены. Смена основной страницы инвалидирует T1/T2 как раньше. Обе VDC-подстраницы обновляются из одной копии измерений и не включают физические тестовые команды, лампы, PCB, TCO или калибровку. Полный перенос всех восьми подстраниц тестов не заявляется.

## 2.1.0 — дополнение read-only PageIndex=4

Цикл измерений 2.0.0 дополняется только отображением CANfindOsc/CANVAROsc/CAN_TCO_Osc из objMeasurements. «Тягач VDC» и «Body Controller» показывают один и тот же сохранённый снимок; аппаратный поиск PGN не имитируется как реальный, режимы и поколение T1/T2 не меняются. Остальные ветви original Screen_Thread.pas, включая VDCTestVAROsc, остаются частично не перенесёнными.

## 2.2.0 — ConfigOsc в цикле

PageIndex=4 расширен VDCTestVAROsc. PageIndex=7 при наличии явной VDCTestVAR1, Test_VAR6 или Test_VAR7 в objMeasurements читает тот же сохранённый снимок в режиме config-measurements. Без соответствующих ответов ветвь 7 остаётся idle. Повторный диагностический опрос не вызывает synchronizeConfiguration; локальные правки конфигурации сохраняются. Только явное чтение конфигурации восстанавливает исходные настройки. Режимы 2/3/5/6/8, поколения T1/T2, дорожная запись и модель не изменены. Физических CAN/RAM-транзакций нет.


## 2.4.0 — OscPage (PageIndex=5)

Цикл диагностического имитатора для PageIndex=5 по-прежнему idle. Вместо физического OscRead действует самостоятельный локальный OscPlayback, источник — выбранный FileFrame дорожной записи, не CAN/ECU. TimerSynch учитывается относительно первого кадра. Paused, закрытие окна, смена формата/файла и завершение прекращают отсчёт; «Очистить» сбрасывает только развёртку, «Сначала» сбрасывает позицию и ставит на паузу. Старое текстовое воспроизведение сохраняется отдельно. Физические режимы и авторизация не менялись.

## 2.5.0 — CAN Osc

CANPlayback в CAN.js не использует ComThread/ScreenRefreshThread, диагностический снимок, RoadTest_Flag или команды ECU. CANOsc_Read/CANOsc — делегирование локальной модели чтения сохранённых кадров; Button28 — запуск/пауза, Button27 — Raw/Graph, Button29 — копия исходного файла. При уходе с TabSheet11 или закрытии TabSheet4 таймер останавливается. Формат/файл сбрасывают модель независимо от дорожной записи. CANUSB недоступен; Graph001 не перенесён. Старая ветка имитатора PageIndex=4 не изменена.

## 2.6.0 — RoadTestPage (PageIndex=3)

RoadReview представляет статическое окно над тем же неизменяемым массивом кадров, который передан OscPlayback и текстовому RoadPlayback. Не запускает RoadTest_Flag, RoadEmul_Flag, аппаратные команды или T1/T2. ScrollBar1, Edit38, CheckBox R1–R24, метки и линейка — независимое локальное состояние. Button8/7 — загрузка и скачивание исходных байтов; маркеры Delphi нормализуются только для просмотра/времени воспроизведения. Смена файла/формата сбрасывает дорожные представления; CAN и диагностический снимок независимы. Button6/9/31 отключены; CheckBox227 остаётся локальным переключателем GroupBox187. Линейка A является условной геометрической оценкой, не измерением физической величины.

## 2.7.0 — пассивные RAM/EEPROM файлы

DumpInspection и функции разбора/проверки в dump.js работают над локальной копией независимо от сессии и T1/T2. Прежний TDumpEditor остаётся явным отдельным режимом raw. Button13 открывает DumpForm, Button14/15 работают с отдельным неизменяемым ASM-источником. Сохранение пассивных дампов и Const — побайтная копия, без вычисления новых контрольных байтов, записи конфигурации, чтения устройства или обращения к физическому ECU. RAM-словарь показан в Gdump, а не используется для настройки адресов осциллографа; оригинальная аппаратная панель остаётся недоступна. При изменении типа или закрытии дампа сбрасываются сохранённые данные/имена; отдельное закрытие Const не затрагивает другие представления.

## 2.8.0 — пассивные ATMEL INC и S19

Новые просмотры работают исключительно с выбранными локальными файлами независимо от T1/T2, EEPROM Const, диагностического снимка и осциллографов. LoadATMELInc выделяет словари; не наполняет аппаратную RAM_adr, не назначает переменные адресов и не пишет INC. GetMotoRomCheckSum не читает ECU, не изменяет S19 или Const; сравнивает сумму локального S19 с сохранённой суммой ROM. Program_Start определяется пользователем, не угадывается. PageIndex=6 остаётся idle; аппаратные команды и защита отключены.
