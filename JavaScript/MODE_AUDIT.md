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
