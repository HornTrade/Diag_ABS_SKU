# 0.1.5

- HTML, CSS и JavaScript вынесены в отдельные файлы: index.html, styles.css, app.js.
- Обычный script src; запуск через file:// без сервера.
- CSS и JavaScript сохранены без изменений.
- Обновлён номер версии в заголовке.
- Браузерная проверка не выполнена.

# 0.1.4

- Ограничены границы текста и полей, нормализованы размеры checkbox/radio.
- Масштаб 75–200% и подгонка по ширине для форм и overlay.
- Изменение высоты основной области и размеров overlay; адаптация к ширине браузера.
- Координаты Delphi и вычислительные функции сохранены.
- Длинные подписи могут обрезаться; требуется визуальная проверка.

# 0.1.3

- Вкладки первого уровня открываются в модальных overlay (`dialog.showModal`) вместо окон браузера.
- Закрытие кнопкой или Escape; DOM и состояние вложенных вкладок сохраняются.
- Вычислительная логика не изменена.
- Проверен синтаксис JavaScript; браузерная проверка не выполнена.

# Changelog

## 0.1.2
- Form1.PageControl1: девять вкладок открываются в отдельных окнах.
- Повторное открытие активирует существующее окно.
- Вложенные вкладки остаются внутри окна; учитывается ActivePage.
- Вычислительные функции не изменены.
- Обработчики диагностики остаются заглушками.


## 0.1.6

- Разделение JavaScript по назначению, без изменения алгоритмов.
- Читаемое форматирование исходников и описаний форм.
- Link_Unit.js зарезервирован; новых функций связи нет.
- Запуск через file://, без сторонних зависимостей.

## 0.1.7
- Trash_Unit.js: HexToByte вынесена в одноимённый модуль Delphi; проверка недопустимого ввода сохранена.
- Link_Unit.js: 12 заглушек публичного интерфейса; обмен с ECU не реализован.
- tests/test.cjs: проверки HEX и поведения заглушек (Node.js нужен только для тестов).
- Интерфейс и остальные вычисления не изменены. Проверка в браузере не выполнялась.

## 0.1.8
- Queue: one-based storage, priority insertion and original Push limit (101 items).
- Poly_Unit: Doroga, MuSl, addP, subP; model and hardware integration pending.
- RoadTest: encoding and decoding four record sizes; live recording pending.
- dump: offline ViewDump table, decimal bytes and hexadecimal addresses.
- Tests expanded. No changes to UI or Link_Unit. Browser not tested.

## 0.1.9
- Offline RoadTest recording lifecycle; fixed 28-byte output, injected millisecond clock.
- Offline TDumpEditor with validated decimal cells and touched-byte tracking.
- Delphi Copy, Pos, mod helpers; initial TForm1 facade in mainABSdiag.js.
- Model dependency notes. No UI or ECU changes; no live recording or automatic disk writes.

## 0.1.10
- Offline Gdump editor and explicit binary downloads.
- Road file import/export for all four record sizes.
- No ECU communication changes.
- Model and additional TForm1 methods deferred.

## 0.1.11
- Added form-scoped event registry and UI dispatch for click/change.
- Ported CAN_SAE; added independent wheel-state factory (Model not implemented).
- OnShow, UnitPath and ChoiceDir changes deferred. No ECU changes.

## 0.1.12
- UnitPath: session-local INI path settings, directory picker integration and cancel/confirm.
- UI: root-form OnCreate (once per session), OnShow and OnClose on form switching.
- Browser directory picker returns a name, not an absolute OS path. No automatic INI disk write.
- Overlay lifecycle, full ChoiceDir port and Model remain pending.
