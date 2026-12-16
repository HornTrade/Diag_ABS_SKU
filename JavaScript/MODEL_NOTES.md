# Model — analysis of Poly_Unit.pas (lines 303–692)

- State initialized by StartPolygon: vehicle parameters, pressure coefficients, dt, cikl, wheel arrays and road coefficients.
- Two branches controlled by ABS_Poly; inputs include MKL and OSS1..OSS6.
- UI dependencies: CheckBox48, Edit46 (grade), Edit47 (wheel correction), ShowMessage.
- Timing: QueryPerformanceCounter, StartF, StopF, freq, TimeF.
- Outputs/state: W1..W4, pressure, qt, mas_gt, QueryStop, Poly_Abort_F.
- Limit at i=6000. Preserve stopping behavior and numeric precision.
- Next: extract explicit state and inputs, then compare reference traces from Delphi. Model is not implemented in this release.

createModelState() allocates independent wheel arrays and stop flags only; it does not initialize vehicle parameters or execute Model.
