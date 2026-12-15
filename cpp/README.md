# ABS Diag C++ / MFC — 0.1.1 VS2017 (предварительный перенос)

Открыть ABS_Diag.sln в Visual Studio 2017 15.9. Установить Desktop development with C++, MFC v141 (x86/x64), Windows 10 SDK 10.0.17763.0. Выбрать Debug / Win32 и Build. Двойной щелчок по имени формы открывает предварительный просмотр.

Перенесено: 24 ресурсов диалогов (приближённые координаты, плоская иерархия), базовые HEX/CAN/Queue, низкоуровневый COM и TCP транспорт. Транспорт не подключён к интерфейсу. Команды ECU, Com_InitBlock, Com_Link_Command, Send5Baud, Link_Processor, потоки и прикладные обработчики не реализованы. Не является полноценным переносом.

Исходные PAS/DFM сохранены в reference; исходный DPR сохранён для сверки, семь u_* не включены в C++ проект. JSON содержит имена и свойства компонентов, но не все многострочные данные; оригинальные DFM сохраняют их. Кнопки действий отключены. Вкладки, графики, таблицы, картинки и вложенные контейнеры не воспроизведены полностью.

Изменения транспорта: RAII, проверка размеров, TCP read по ссылке вместо ошибочного параметра по значению, отказ от фиктивного успеха записи >13 байт, таймауты, COM10+ путь. TCP connect синхронный; транспорт не потокобезопасен. Требуется проверка протокола и таймингов на стенде. Не подключать к реальной тормозной системе.

Сборка MFC в этой среде невозможна. Проверены только переносимые тесты Core.h через g++.

## Совместимость VS2017

Проект использует ToolsVersion 15.0, v141, C++17. Если SDK 10.0.17763.0 не установлен, выберите установленную версию Windows 10 SDK в свойствах проекта для всех конфигураций. Для очереди используется явный std::lock_guard<std::mutex>. Остальная логика транспорта и ресурсы сохранены без изменений.

Тест: g++ -std=c++17 -Wall -Wextra -pedantic-errors -pthread tests/core.cpp -o core_test && ./core_test. Сборка MSVC/MFC не проверена.


## 0.1.2 UI split
VS2017 v141, SDK 10.0.19041.0. Form1 opens directly. First-level tabs open owned modeless windows; nested tabs use child dialogs. Other forms remain accessible through Other forms menu. RC UTF-16LE BOM, winres.h. Preview only; diagnostic handlers are not implemented. Nonvisual components are not rendered. Layout uses approximate DLU conversion; Windows build and visual testing not performed.


## v0.1.3 — symbolic resource IDs
All dialog and emitted control IDs use original Delphi names in res/resource.h. Numeric values, layout and behavior are unchanged. Control names are scoped by original form (including nested pages of Form1). Windows compilation not verified.
