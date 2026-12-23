# Model — analysis of Poly_Unit.pas (lines 303–692)

- State initialized by StartPolygon: vehicle parameters, pressure coefficients, dt, cikl, wheel arrays and road coefficients.
- Two branches controlled by ABS_Poly; inputs include MKL and OSS1..OSS6.
- UI dependencies: CheckBox48, Edit46 (grade), Edit47 (wheel correction), ShowMessage.
- Timing: QueryPerformanceCounter, StartF, StopF, freq, TimeF.
- Outputs/state: W1..W4, pressure, qt, mas_gt, QueryStop, Poly_Abort_F.
- Limit at i=6000. Preserve stopping behavior and numeric precision.
- Next: extract explicit state and inputs, then compare reference traces from Delphi. Model is not implemented in this release.

createModelState() allocates independent wheel arrays and stop flags only; it does not initialize vehicle parameters or execute Model.

0.1.13: readCarParameters extracts active CarIni.ReadFloat assignments. Missing values default to zero as in Delphi. No validation or simulation is performed by this function.

0.1.14: initializePolygon extracts active initial calculations, preserving the original a/b load distribution. Inputs are explicit numeric values; extra physical checks reject invalid geometry and zero regulator denominator. No Model execution, UI activation, or hardware control.

## 0.1.15
Phase control ported from Poly_Unit.pas. Clock is injected in milliseconds, not QPC ticks. Model is an explicit callback, not implemented. UI flags are state only. .car preview does not initialize or run the model.

## 0.1.16
Ported active ABS_Poly blocks from Model (original lines 325–450): prepareBrakeCycle, updateBrakeWheel, updateWheelDynamics. Caller must provide Ja, Vi, i, MKL and CheckBox48 state. Air deltas retain original overwrite semantics. Uses JS double precision and existing global dt/cikl. Zero vehicle speed is rejected in wheel dynamics. Outer/inner loop, receiver depletion, vehicle integration, graph output and non-ABS branch remain pending. Not validated against Delphi traces; not for vehicle control.

## 0.1.18
ABS branch of Model (Poly_Unit.pas lines 303–510) now runs one external cycle with 100 substeps. Pass Model(0, state, inputs, clock) via a closure to PolygonBreak/Stop/Abort. Inputs: MKL, bCheckBox48, fGrade (percent), nWheelCorrection, OSS1..OSS6. StartF must be initialized by the phase transition. Receiver deltas retain Pascal overwrite semantics. Graph samples retain previous cycle TimeF. Nonpositive speed stops integration early and is clamped to zero; cycle limit uses >=6000. Global dt/cikl and JS Number precision remain. ASR, browser wiring and Delphi trace comparison are pending. Offline simulation only.

## 0.1.19
ASR branch uses OSS1/OSS2 and rear-wheel dynamics. Synthetic tests reach Vend in ABS and exceed V0 in ASR without hitting the cycle limit. Both Model branches now use state-local dt/cikl; standalone addP/subP retain legacy defaults. These tests do not establish physical accuracy or Delphi numerical equivalence. ChartRedraw and UI model execution remain pending.

## 0.1.20
ChartRedraw maps the 24 active Delphi series to independent XY arrays. Missing values are null, not zero. The offline panel runs a bounded Model loop with fixed inputs (MKL=0, OSS1=0, OSS2=225, other OSS=0, road indices=0, weight=0, grade=0). It does not simulate a closed-loop ECU or the complete post-stop phase. Canvas groups separate V, P, J, M, OSS and timing; ASR P/M fields have mixed meanings inherited from the source. Browser rendering and Delphi numerical equivalence remain unverified.

## 0.1.21
PolySBRedraw formats five status values. Offline completion uses i as It; undefined averages are shown as a dash. The polygon overlay uses the original input names and a native canvas; mode and series selection remain in the separate offline panel. Edit47 is used for both Meng and wheel correction as in the original source. Browser layout and numerical parity remain unverified.

0.2.1: Both chart views share visibility and group selection; 24 populated series only. Browser interaction not verified.

### 0.2.2 Navigation
Wheel zooms around pointer; Shift restricts X, Alt restricts Y. Drag selects a rectangle (applied on release); Shift-drag pans X. Double-click restores automatic bounds. Both charts share a viewport per series group; new calculations clear it. No model changes. Browser interaction remains unverified.

### 0.2.3 measurement
Move pointer for cursor; Ctrl-click sets A, Ctrl-Alt-click sets B (Meta also supported). Clear markers with button. Values interpolate adjacent finite samples only, with no extrapolation. Markers share time coordinates across both charts and groups. ΔY = B − A. Live pan and selection preview use pointer events. Browser interaction remains unverified.

### UnitViewError (0.2.4)
`new TFormError(objData).FormShow()` returns row-major grid data. Supply Tag, Tip_Block, Adr_PassEr_H, Adr_CntErr_H, Adr_TimeErr_H, DumpEPROM (original Pascal indices), Active_Errors_Array, DiagIni, objConfig (checkbox booleans and radio group indices), Image_Err_Num, Const_Image_Err_Old, NumBit_ErrByte for older blocks. Set bOfflineSnapshot=true for explicitly supplied offline data. No hardware reads, writes or busy wait. Missing bytes throw rather than invent values. The UI currently only displays disconnected state; integration with Link_Processor remains pending.

### Link_Processor (0.2.5)
TFormISO.ReadAllError(buf) and ReadAddError(buf, Tip_Block) accept already received, one-based ComBuf responses. They return a detached 27-element Uint16Array of active error masks. The first method only ports the response decoding portion of the Pascal procedure; its EEPROM read loop is deferred. ReadAddError preserves the previous snapshot for Tip_Block <= 3, matching the original conditional. Instantiate a new TFormISO for a new diagnostic session. The caller must verify transport success and response length before supplying a buffer; zero-filled transport buffers cannot establish success. No live ECU integration or writes are implemented.

### 0.2.6 EEPROM read
Transport callback follows Com_Link_Command(command, out, in), returning boolean or Promise<boolean>. Fill indices 1..8; output indices 2/3 hold address high/low. Command 0x6B only. DumpATLoad reads full eight-byte blocks, exclusive stop, 2048-byte buffer. Empty ranges rejected; atomic commit differs from Delphi. ErrorATLoad is direct async, not queued. No timeout, hardware or browser verification. Concurrent direct DumpATLoad calls are not supported.

### Command queue (0.2.7)
Use `ErrorATLoad` or `enqueueCommand(fnProc)` for serialized transactions. `cancelPendingCommands()` rejects waiting promises, not the active transaction. `Com_Busy_F` describes the queue worker; `bTransportBusy` describes physical transport settlement. Timeout rejects the operation without aborting transport; a never-settling transport leaves the queue blocked. Transport must settle only when safe to reuse. Direct low-level calls must not be mixed with queued operations; queue callbacks must not await another queued command. One TFormISO instance per physical connection. Synchronous blocking transport cannot be interrupted by JS timers. TQueue retains its original capacity of 101 waiting entries. No live hardware or browser validation.

## 0.2.8

Snapshot format version 1: see examples/diagnostic-demo.json. ReadAllError and ReadAddError contain 26 and 15 raw bytes (without index zero); DumpEPROM contains 2048 bytes. Explicit configuration and address fields are required. For old blocks NumBit_ErrByte contains 41 entries. Load optional INI separately. Synthetic demo is not a real ECU capture. Live queue-to-form integration remains pending; offline import calls response decoders directly.

## 0.2.9 — диагностическая транзакция

`acquireDiagnosticSnapshot(objISO, objConfig, objIni)` использует один элемент очереди, возвращает проверенные данные TFormError. Команды 0x6D и 0x75 взяты из Link_Unit.pas. Вместо частичного чтения оригинала выполняется полный дамп 2048 байтов (256 запросов), чтобы не выдавать непрочитанные байты за нули. Это не универсальная геометрия EEPROM; применять только к поддерживаемому размеру. Снимок не является атомарным на стороне ЭБУ: значения могут меняться между запросами. Флаг Fl_ATTime означает успешную загрузку, а не наличие соединения. Возвращаемые данные помечены как офлайн-снимок даже при подстановке внешнего транспорта. UI использует только имитатор на основе загруженного JSON; физическое соединение не открывается. Не смешивать прямые вызовы транспорта с очередью. Тайм-аут сохраняет прежнюю блокировку до завершения транспорта.

## 0.3.6
ComThread uses a cooperative asynchronous cycle, 1000 ms after completion; ScreenRefreshThread coalesces completed snapshots every 100 ms. T1/T2 are session-local. Stop suppresses late publication but does not abort the current queued transaction. UI uses only simulator, no real transport. Original page-specific polling, road emulation, programming and real-time priorities are not ported. Browser interaction not verified.

## 0.4.6
Partial main form port: PageControl1Change tracks the original nine page indices but does not dispatch unported communication modes. ViewInfo uses optional explicit objIdentification fields (not inferred from EEPROM). ViewError uses available snapshot configuration, not the full original Sens_Config/Mod_Config/DSC bit masks. No physical communication, browser validation or complete TForm1 equivalence. METHOD_INVENTORY.md is a lexical inventory, including commented declarations. Existing simulator remains page-independent. Error buttons open read-only details; CSS outlines substitute for Delphi glyphs.

## 0.5.7
Optional JSON fields: DumpMOT (59–2048 bytes, separate from DumpEPROM), Tip_CPU (byte). DSCConfigLoad applies legacy defaults for Tip_Block < 8; NumCh_Block inferred from Sens_Config. Explicit DumpMOT fields override supplied identification fields. Mask filtering is applied to ViewError glyphs; direct category detail retains prior configuration checks. Existing checkbox gates remain conservative. No new physical commands, no ECU identification request, no page-dependent scheduling. GroupBox6 caption is computed but not bound to DOM to avoid destroying child controls. Browser and hardware verification pending.

## 0.6.7
See DIAGNOSTIC_AUDIT.md for transport and mode contracts.

## 0.7.7
Offline calculation yields every 20 steps; cancellation suppresses publication, preserving the last completed chart. Road playback displays the latest due frame every 20 ms and may skip intermediate display frames. Configuration read requires a snapshot containing a multiple-of-eight DumpMOT. T1/T2 dispatch remains diagnostic/idle; no physical commands or excluded modules added. Browser testing pending.

### 0.8.7
ComponentBridge maps Text, Checked, ItemIndex, Visible, Enabled and caption writes to mounted DOM controls. Programmatic writes do not synthesize OnChange. Only selected local handlers are ported; ParamChange and hardware-related events remain unimplemented. Cross-page targets must already be mounted. The optional sixth createDiagnosticSession argument is a command callback with the existing one-based buffer contract; the UI still uses the simulator. No Delphi runtime equivalence or browser interaction test has been established.

## 0.9.9
ComponentState is session-local, not a full VCL emulation. Explicit bridge writes and native change events persist; direct DOM writes are not generally captured. ParamChange retains the connection guard and is not registered in UI; no ECU write is enabled by this API. Global diagnostic state consolidation remains incomplete. See RELEASE_AUDIT.md.

## 5.0.0

LoadFileCar separates file parsing/catalog from UI. Explicit profile selection is shared between ComboBox3 and Chart1, with generation-based invalidation of imports and running calculations. Profile validation reuses initializePolygon and does not change model math; synthetic test profiles are not real ECU configuration.

## 5.1.0

Chart1ClickLegend toggles the original 24 LinePen visibility positions; hidden series remain in the legend and in full-group axis bounds. Only visible series contribute to marker readings, all series remain in CSV. No model formula changes.

## 5.2.0

Shared immutable offline options and optional phase progress (700 / 6000 upper loop limits), guarded by generation. Start clears old result; cancel discards incomplete samples. No changes to Poly_Unit.js or calculation formulas. Real elapsed time remains browser-dependent.

## 5.3.0

PolygonIni.js supplies the original [Poly] and [Poly_Enable] subset. Shared live speed and road indices for the two chart entry points; visibility loaded independently of chart data. INI changes to model inputs invalidate pending/completed output; visibility-only changes retain measurements and axes. Model engine unchanged.
