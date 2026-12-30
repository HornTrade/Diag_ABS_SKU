; SYNTHETIC test names only, NOT an ECU firmware map.
; Do not apply these example names/addresses to the ECU.
RamStart equ $0960
        org RamStart
TEST_BUFFER ds 8T
TEST_BYTE_0968 ds 1T
TEST_GROUP ds 14T
        RamEnd:
