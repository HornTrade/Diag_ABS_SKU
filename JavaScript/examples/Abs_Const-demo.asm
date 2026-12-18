; Синтетические константы, не настройки реального ECU
        org $1000
        db 1T,2T,3T
Mass_End
TestBytes db 4T,5T,6T ; Тестовые байты
TestROM db $00,$01,$02 ; Сохранённая сумма ROM
TestSum db 0T,0T,24T ; Сумма области
EEPROM_End
