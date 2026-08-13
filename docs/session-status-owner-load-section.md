# Статус: раздел "Загрузка" owner-дашборда — продолжение после Codex

Codex упёрся в месячный лимит (до 12 сентября 2026), работа переносится
на Cline.

## Что готово и закоммичено ранее
- 7a09cdb feat(owner): add bookings dashboard section
- 8afa9fb feat(owner): add floor plan occupancy view

## Что закоммичено сейчас (WIP, требует доработки)
Backend-часть раздела "Загрузка" (GET /owner/load):
- apps/api/src/modules/owner/dto.ts — OwnerLoadQueryDto
- apps/api/src/modules/owner/owner.controller.ts — маршрут GET /owner/load
- apps/api/src/modules/owner/owner.service.ts — метод load():
  считает occupancy по 30-минутным слотам с 10:00 до 23:00,
  возвращает { restaurant, date, tableCount, peak, slots[] },
  каждый slot: { label, startsAt, occupiedTables, bookingCount, occupancyRate }

## ВАЖНО — технический долг в этом коде, нужно поправить ДО фронтенда
Метод load() считает таймзону хардкодом `+05:00` прямо в строке даты
(`${date}T${hour}:${minute}:00+05:00`), а НЕ через общий парсер
apps/api/src/shared/booking-time.ts (parseBookingStartsAt), который
используется во всех остальных местах проекта (bookings, restaurants
availability). Это расхождение с остальной кодовой базой — приведи
load() к единому парсеру перед тем, как двигаться дальше, иначе будет
два независимых источника логики таймзоны, которые могут разойтись при
будущих изменениях.

## Первым делом при возобновлении (по порядку)
1. Прочитай apps/api/src/shared/booking-time.ts и приведи owner.service.ts
   load() к использованию parseBookingStartsAt/getBookingDurationMinutes
   вместо хардкода +05:00
2. Прогони npm run typecheck:api и npm run lint:api для backend-части
   раздела "Загрузка" — они ещё ни разу не запускались после последней
   правки, могут быть ошибки
3. Реализуй frontend для раздела "Загрузка" в apps/web/app/owner/page.tsx:
   простой bar chart на чистом SVG/CSS (без библиотек — решение уже
   зафиксировано в docs/redesign-plan-approved.md), переиспользуй паттерн
   из /admin/dashboard heatmap. Переключатель дня, подсветка пикового
   слота (уже есть в ответе API как peak)
4. Прогони typecheck:web, lint:web для фронтенд-части
5. Закоммить отдельно от backend-фикса таймзоны (два логических коммита)

## Оставшиеся разделы после "Загрузки" (не начаты)
- Аналитика (KPI, динамика, no-show %)
- Управление меню (read-only заготовка "Меню ещё не подключено")
- Управление персоналом (ЖДЁТ отдельного согласования модели ролей
  OWNER/STAFF — не начинать без явного подтверждения)

## Технический долг общий (не блокирует, но держать в уме)
- dump.rdb постоянно всплывает в git status как dirty, несмотря на
  .gitignore — файл уже отслеживается git с прошлых коммитов. Разово
  почистить: git rm --cached dump.rdb && git commit
- Модель ролей: OWNER_ALLOWED_ROLES сейчас пускает и "owner", и "admin"
  в owner-панель (демо-совместимость, нет отдельной привязки
  User↔Restaurant — берётся первый ACTIVE ресторан тенанта). Это
  временный компромисс, вернуться к этому при реализации раздела
  "Персонал"
