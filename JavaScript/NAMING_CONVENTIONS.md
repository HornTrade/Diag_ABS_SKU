# Naming conventions — ABS Diag

## Visual components
Use a lowercase type prefix followed by an English PascalCase purpose. Preserve legacyName and the original Delphi event alias. Names must be unique within each form.

| Type | Prefix |
|---|---|
| Edit / MaskEdit | edt |
| Label | lbl |
| CheckBox | chk |
| RadioButton / RadioGroup | rdo / rg |
| ComboBox | cmb |
| Button / SpeedButton / BitBtn | btn |
| GroupBox / Panel | grp / pnl |
| Memo / ListBox | mem / lst |
| SpinEdit / ProgressBar | spn / prg |
| TrackBar / ScrollBar | trk / scr |
| PageControl / TabSheet | pgc / tab |
| Chart / StatusBar / StringGrid | cht / stb / grd |

Use technical English (ABS, ASR, ESP, CAN, ECU, EEPROM). Add units only when verified. Numeric suffixes are appropriate for actual channels, byte positions or indexed entities, not arbitrary Delphi creation numbers. Do not infer wheel positions or channel numbers from component creation order.

## JavaScript
Use b (boolean), n (integer), f (floating point), str (string), arr (array), obj (object), el (DOM element), fn (function value), map (Map), buf (buffer). Preserve public Delphi routines, protocol fields and mathematical symbols until equivalence is verified. Use descriptive verbs for new functions. Four-space indentation, UTF-8, no runtime libraries.

## Events and verification
Single-component handlers: componentName + Event. Shared handlers: operation-based names. Preserve legacy aliases. Verify against Pascal usage before semantic renames; update Forms.js, UI selectors, event aliases, tests and CSV mappings together. Run all regression tests and classic-script loading tests. Browser verification is separate.

## Audit scope
0.1.28 reports heuristic candidates, not confirmed defects. Component audit includes all 24 form roots. JavaScript audit covers named variable, parameter, function, method and class declarations in runtime JS excluding Forms.js; destructuring bindings and object properties are not individually inventoried. The mapping report records the four discrepancies found before correction. No runtime identifiers were renamed in this release.
