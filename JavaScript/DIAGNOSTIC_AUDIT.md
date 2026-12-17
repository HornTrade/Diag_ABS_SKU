# 0.6.7 — Diagnostic audit

| Command | Code | Status |
|---|---|---|
| Moto_ReadActiveErrors | 0x6D | Queued snapshot |
| Read_Additive_Errors | 0x75 | Queued snapshot, Tip_Block > 3 |
| Moto_ReadATEEPROM | 0x6B | Eight-byte reads |
| Moto_RD_RAM | 0x6F | Explicit DumpMOTLoad range, queued |
| Moto_Ident | 0x72 | Not implemented: response layout and adapter-dependent identification require verification |

DumpMOTLoad follows the address calculation in Link_Processor.pas, including +0x8000 for Tip_Block >= 8. Caller supplies the range and offset. Unlike Delphi, partial blocks are rejected, unfilled prefix is null, and no DumpFlash mutation occurs. Adapter 4 handling is not implemented. This API is tested with a mock only; not wired to the browser simulator or real device. Identification still uses supplied DumpMOT or identification fields.

ViewError and FormError share errorAvailability. Page indices 0 and 1 allow snapshot polling; 2–8 idle. No unsupported commands are dispatched. Closing the last overlay restores DataSheet mode. In-flight reads are not aborted; results are suppressed while idle. Screen cycle remains a latest-snapshot consumer. Full Delphi mode dispatch is not implemented.

No physical writes, no hardware or browser validation. Link_Unit.js unchanged.
