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
