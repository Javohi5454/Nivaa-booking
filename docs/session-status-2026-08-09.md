# Статус сессии на 2026-08-09 (для возобновления завтра)

## Что сделано и закоммичено (коммит 94d8f13)
Backend полностью готов и провалидирован (Codex):
- Сид: 18 ресторанов, 6 кухонь, 117 столов (apps/api/src/shared/demo-catalog.ts)
- GET /v1/cuisines
- GET /v1/bookings?phone= (upcoming/past)
- POST /v1/bookings/:id/cancel — guest-cancel по phone+cancelToken вместе
- tableId и durationMinutes в CreateHoldDto, реально влияют на hold
- Таймзона: apps/api/src/shared/booking-time.ts, парсер локального времени
  (Asia/Tashkent по умолчанию), используется и в bookings, и в restaurants.availability
- OpenAPI и apps/web/lib/api/schema.ts синхронизированы
- npm run typecheck:api, lint:api, test, build:api — все зелёные

Codex начал фронтенд-проброс, но остановился по лимиту сразу после:
- apps/web/src/hooks/use-booking.ts — добавлены поля timezone/durationMinutes/tableId
  в тип (только тип, использование НЕ прокинуто дальше)

## Что сделано, но НЕ закоммичено на момент остановки Cline
Cline начал правки (после Codex) — клавиатурное управление столиками в
admin/floor-plan (стрелки для перемещения выделенного стола), файл где-то
в apps/web/app/admin/floor-plan/page.tsx или FloorPlanViewer.tsx.
13 files +597 -221 в незакоммиченном diff на момент остановки.
ПРОВЕРИТЬ: закоммичено ли это первым делом при возобновлении (см. команды выше).

## Что НЕ сделано (следующие шаги по плану)
Из docs/redesign-plan-approved.md, порядок:
1. [ЧАСТИЧНО] Сид — готов
2. [ЧАСТИЧНО] Бэкенд-эндпоинты — готовы; фронт их ещё не использует полностью:
   - BookingPanel.tsx отправляет UTC-строку, НЕ передаёт выбранный tableId/duration
   - use-availability.ts НЕ передаёт timezone/durationMinutes в запрос
   - Это была явная ФУНКЦИОНАЛЬНАЯ проблема из фазы 1 аудита, не косметика —
     приоритет закрыть в первую очередь
3. [НЕ НАЧАТО] Гостевая часть: главная → /restaurants → /restaurants/[id] → BookingPanel
   (визуальный редизайн по докам плана, разделы 1-4)
4. [НЕ НАЧАТО] Новые страницы: /cuisines/[slug], /bookings
5. [ЧАСТИЧНО] Админка: Cline начал floor-plan (клавиатурное управление),
   остальное (dashboard, login, единый визуальный язык столиков) не начато
6. [НЕ НАЧАТО] Финальный гейт DoD

## Известные технические детали, которые нашли агенты по пути
- Floor/Hall/Zone в Prisma НЕ имеют уникального ключа по имени — только индексы;
  upsert для них невозможен, используется findFirst → update/create (см.
  apps/api/src/shared/demo-catalog.ts)
- Skill-файлы .agents/skills и .claude/skills идентичны по содержимому
  (.claude — симлинки на .agents), можно ссылаться на любой из путей
- dump.rdb и mnt/ попали в git по случайности — стоит добавить в .gitignore
  при следующей возможности, они не должны версионироваться
