; Тестовые параметры ATMEL
TestValue EQU 25 ; значение
TestHex equ 0Ah ; HEX
TestExpr EQU (TestValue + 1) ; только текст
;ADR EEPROM
UnusedAddress EQU 03h
;BEGIN_RAM
TEST_RAM_A EQU 10h ; адрес
TEST_RAM_B equ 00FFH ; второй адрес
TEST_RAM_C EQU 20 ; без суффикса
;END_RAM
