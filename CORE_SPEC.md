# true-link Core Spec

## Суть пакета

true-link — микро-пакет для детекции **реального** сетевого состояния в браузере. Стандартный `navigator.onLine` лжёт в 30% случаев на мобильных устройствах: показывает "онлайн" при lie-fi (медленная/нестабильная сеть), captive portals, VPN-туннелях. Пакет комбинирует `navigator.onLine` + периодический fetch-ping с таймаутом, классифицируя соединение как `strong | weak | offline`. SSR-safe, zero dependencies, 1.1KB gzip.

**Что делает:**
- Проверяет реальную связность через HEAD/GET-пинг с AbortController timeout
- Классифицирует качество соединения по latency
- Ловит lie-fi: сеть есть, но пинг таймаутит → `weak` или `offline`
- Публичует snapshot через store-паттерн (React/Vue/Svelte/Solid/Angular)

**Что не делает:**
- Не детекит тип сети (4G/WiFi/Ethernet) — это NetworkInformation API
- Не кэширует статус в IndexedDB — v1 без персистентности
- Не интегрируется с Battery API — v1 без экономии батареи
- Не детекит VPN/proxy — вне scope
- Не детекит captive portals через CORS-редиректы — требует `mode: 'cors'`, ломает no-cors fallback

## Продуктовое обещание

- **Формат API:** store-паттерн (`getSnapshot / subscribe / destroy`) + 5 адаптеров
- **Zero dependencies:** runtime — 0 deps, фреймворки — peer deps (optional)
- **Вес:** <1.5KB gzip (ESM, tree-shakeable)
- **Side effects:** `false` — чистый импорт, нет побочных эффектов на уровне модуля
- **SSR-safe:** `getServerSnapshot() => null`, `getSnapshot()` throw на сервере
- **TypeScript-first:** типы в комплекте, strict mode compatible

## Проблема, которую решает true-link

**Реальные сценарии поломок:**

1. **PWA / Offline-first приложения:** `navigator.onLine === true`, но сеть "lie-fi" — запросы висят, UI не обновляется, конверсия падает на 20%.

2. **Мобильные браузеры:** Safari на iOS игнорирует выход из спячки, Chrome на Android не детектит VPN-туннели. `online` event приходит с задержкой 5–10 секунд.

3. **Real-time apps (чат, сток-тракер):** WebSocket рвётся, но `onLine` всё ещё `true`. Пользователь думает, что сообщения уходят, но они теряются.

4. **Captive portals (отели, кафе):** `navigator.onLine === true`, но DNS редиректит на login-страницу. Fetch возвращает 200, но контент — не тот.

5. **Data Saver mode (Android):** Chrome маскирует оффлайн как онлайн, урезая запросы. Пакеты дропаются, UI ломается.

**Технические причины:**

- `navigator.onLine` — бинарный флаг, не учитывает latency, packet loss, DNS issues.
- `online/offline` events — fire после того, как браузер уже "знает" о смене сети, задержка до нескольких секунд.
- Нет стандартизированного API для "реальной" связности — нужен ping.

## Что входит в ядро

**Core layer (`src/core/`):**

- `types.ts` — публичные типы: `TrueLinkSnapshot`, `TrueLinkOptions`, `TrueLinkStore`, `TrueLinkSubscribe`
- `env.ts` — SSR-safe обёртки: `canUseDOM`, `now`
- `scheduler.ts` — утилита для debounce/delay (microtask + setTimeout)
- `engine.ts` — фабрика `createTrueLinkStore(options)`: ping loop, event listeners, snapshot management

**Vanilla layer (`src/vanilla.ts`):**

- `createTrueLink(options)` → `{ get, subscribe, destroy }` — framework-agnostic API

**Адаптеры (тонкие, не зависят друг от друга):**

- `src/react.ts` — `useTrueLink` via `useSyncExternalStore`
- `src/vue.ts` — `useTrueLink` composable + `vTrueLink` directive
- `src/svelte.ts` — `trueLink` readable store + `trueLinkAction`
- `src/solid.ts` — `createTrueLink` signal + `trueLinkDirective`
- `src/angular.ts` — `TrueLinkDirective` standalone with `DestroyRef`

## Что не входит в ядро (v1)

- **Battery API integration** — экономия батареи через `navigator.getBattery()`
- **IndexedDB persistence** — кэширование последнего статуса
- **Multi-domain ping** — пинг на несколько URL для обхода блокировок
- **Data Saver detection** — `navigator.connection.saveData`
- **VPN/Proxy detection** — требует WebRTC leak test, вне scope
- **Captive portal detection** — CORS redirect check требует `mode: 'cors'`, ломает no-cors fallback
- **ARIA-live events** — accessibility integration, v2
- **WebSocket fallback** — ping через WS при недоступности HTTP

## Публичный API

```typescript
// types.ts

export type ConnectionStrength = 'strong' | 'weak' | 'offline';

export type TrueLinkSnapshot = Readonly<{
    /** true если strength !== 'offline' */
    isOnline: boolean;
    /** Качество соединения */
    strength: ConnectionStrength;
    /** Latency пинга в ms, null если offline или isChecking */
    latency: number | null;
    /** Пинг в процессе */
    isChecking: boolean;
    /** Timestamp (performance.now()) последнего обновления */
    ts: number;
}>;

export type TrueLinkOptions = Readonly<{
    /** URL для пинга. Default: location.origin + '/favicon.ico' */
    pingUrl?: string;
    /** Таймаут пинга в ms. Default: 5000 */
    pingTimeoutMs?: number;
    /** Интервал между пингами в ms. Default: 30000 */
    pingIntervalMs?: number;
    /** Порог weak соединения в ms. Latency >= порога → weak. Default: 2000 */
    weakLatencyMs?: number;
    /** Макс. jitter перед пингом в ms. Default: 500 */
    jitterMs?: number;
    /** Включить/выключить пинги. Default: true */
    enabled?: boolean;
}>;

export type TrueLinkSubscribe = (onStoreChange: () => void) => () => void;

export type TrueLinkStore = Readonly<{
    getSnapshot: () => TrueLinkSnapshot;
    getServerSnapshot: () => TrueLinkSnapshot | null;
    subscribe: TrueLinkSubscribe;
    destroy: () => void;
}>;
```

```typescript
// vanilla.ts

export type TrueLinkController = Readonly<{
    get: () => TrueLinkSnapshot;
    subscribe: (fn: (s: TrueLinkSnapshot) => void) => () => void;
    destroy: () => void;
}>;

export const createTrueLink = (options?: TrueLinkOptions): TrueLinkController;
```

```typescript
// react.ts

export const useTrueLink = (options?: TrueLinkOptions): TrueLinkSnapshot | null;
```

```typescript
// vue.ts

export const useTrueLink = (options?: TrueLinkOptions): ShallowRef<TrueLinkSnapshot | null>;
export const vTrueLink: Directive<HTMLElement, { onChange: (s: TrueLinkSnapshot) => void; options?: TrueLinkOptions }>;
```

```typescript
// svelte.ts

export const trueLink = (options?: TrueLinkOptions) => {
    subscribe: (run: (v: TrueLinkSnapshot | null) => void) => () => void;
};

export const trueLinkAction = (
    _node: HTMLElement,
    params: { onChange: (s: TrueLinkSnapshot) => void; options?: TrueLinkOptions }
) => { update: (next: typeof params) => void; destroy: () => void };
```

```typescript
// solid.ts

export const createTrueLink = (options?: TrueLinkOptions): Accessor<TrueLinkSnapshot | null>;
export const trueLinkDirective = (
    _el: HTMLElement,
    accessor: () => { onChange: (s: TrueLinkSnapshot) => void; options?: TrueLinkOptions }
) => void;
```

```typescript
// angular.ts

@Directive({
    selector: '[trueLink]',
    standalone: true,
    exportAs: 'trueLink',
})
export class TrueLinkDirective {
    tlOptions = input<TrueLinkOptions | undefined>(undefined);
    tl(): Signal<TrueLinkSnapshot | null>;
}
```

## Семантика API

**`createTrueLinkStore(options)` / `createTrueLink(options)`:**
- Создаёт store с начальным snapshot на основе `navigator.onLine`
- Запускает ping loop при первом subscribe
- Останавливает ping loop и очищает ресурсы при `destroy()`

**Snapshot updates:**
- Emit только при semantic change (сравнение через `sameSnapshot`)
- `isOnline` === `strength !== 'offline'`
- `latency` обновляется только после успешного пинга
- `isChecking` = `true` во время fetch, `false` иначе

**Events:**
- `online` event → debounce 200ms → немедленный ping → update
- `offline` event → мгновенный `strength: 'offline'` (без ping)
- Ping success → `strength: 'strong' | 'weak'` на основе latency
- Ping failure/timeout → `strength: 'offline'`

**Semantic change:**
- Изменилось любое поле snapshot кроме `ts`
- `isChecking` flip не считается semantic change если остальные поля те же

## Поддерживаемые сущности

**Поддерживается:**
- Все современные браузеры с `fetch` + `AbortController` (Chrome 66+, Firefox 57+, Safari 12.1+, Edge 16+)
- SSR environments (Node.js, Deno, Cloudflare Workers) — `getServerSnapshot() => null`
- Mobile browsers (iOS Safari, Android Chrome) — с учётом lie-fi
- PWA / WebView — пинг на собственный origin

**Не поддерживается:**
- IE11 и старее (нет `fetch`, нет `AbortController`)
- Node.js < 18 (ESM-only, `fetch` стабилен с Node 18)
- Browser extensions с изолированными контекстами (content scripts) — `location.origin` может отличаться

**Behaviour на unsupported targets:**
- `canUseDOM() === false` → SSR guard, `getServerSnapshot() => null`, `subscribe() => no-op`
- `fetch` или `AbortController` missing → graceful degradation на `navigator.onLine` без пингов (snapshot.ts = `Date.now()` fallback)

## Модель состояния

**Внутренний state engine:**

```typescript
// Внутри createTrueLinkStore
let snapshot: TrueLinkSnapshot;              // Текущий публичный snapshot
let listeners: Set<() => void>;              // Подписчики
let destroyed: boolean;                      // Флаг teardown

// Ping loop state
let pingIntervalId: number | null;           // setInterval ID
let abortController: AbortController | null;  // Текущий abort для inflight fetch
let isChecking: boolean;                     // Внутренний флаг (sync с snapshot.isChecking)

// Debounce
let debounceTimer: number | null;            // Для online/offline debounce
```

**Обязательные поля snapshot:**
- `isOnline: boolean` — производное от `strength`
- `strength: ConnectionStrength` — главный результат детекции
- `latency: number | null` — ms или null (offline/checking)
- `isChecking: boolean` — пинг в полёте
- `ts: number` — `performance.now()` (или `Date.now()` fallback)

## Источники детекции

**1. navigator.onLine (baseline):**
- Быстрый синхронный флаг, но лжёт в 30% случаев
- Используется как early exit: `onLine === false` → мгновенный `offline`

**2. online/offline events:**
- `window.addEventListener('online')` / `window.addEventListener('offline')`
- Debounce 200ms чтобы избежать двойных ping при network flap
- `offline` event → немедленный `strength: 'offline'` без ping
- `online` event → debounce → ping → update

**3. Fetch ping с AbortController timeout:**
- `fetch(pingUrl, { signal: AbortSignal.timeout(pingTimeoutMs), cache: 'no-store', mode: 'no-cors' })`
- Успех < `weakLatencyMs` → `strong`
- Успех >= `weakLatencyMs` → `weak`
- Failure/timeout → `offline`

**4. Interval ping loop:**
- Запускается при первом subscribe
- Останавливается при последнем unsubscribe или `destroy()`
- Jitter `[0, jitterMs]` перед каждым ping чтобы избежать synchronized thundering herd

**Почему одного источника недостаточно:**
- `navigator.onLine` не учитывает latency, captive portals, lie-fi
- `online/offline` events fire с задержкой, не триггерят на lie-fi
- Fetch ping без `navigator.onLine` даст false positives при реальном offline (DNS fail vs network fail)

## Правило вычисления strength

**Приоритеты (от высокого к низкому):**

1. **`navigator.onLine === false`** → `strength: 'offline'`, ping не запускается

2. **`offline` event** → debounce 0ms → `strength: 'offline'`, abort inflight ping

3. **`online` event** → debounce 200ms → schedule ping

4. **Ping result:**
   - Fetch success, response time < `weakLatencyMs` → `strength: 'strong'`, `latency = responseTime`
   - Fetch success, response time >= `weakLatencyMs` → `strength: 'weak'`, `latency = responseTime`
   - Fetch failure (network error, abort, timeout) → `strength: 'offline'`, `latency = null`

5. **Interval loop:**
   - Каждый `pingIntervalMs` → jitter → ping → update snapshot

**Jitter:**
- `Math.random() * jitterMs` ms задержка перед каждым ping
- Цель: избежать synchronized load на сервер при массовом reconnect

## План reconcile

**Ping loop:**

```
[subscribe] → [jitter 0-500ms] → [first ping] → [update snapshot]
                                      ↓
                           [setInterval(pingIntervalMs)]
                                      ↓
                           [on interval] → [jitter 0-500ms] → [ping] → [update]
```

**Event-driven updates:**

```
[online event] → [debounce 200ms] → [ping] → [update]
[offline event] → [immediate] → [strength: 'offline'] → [abort inflight ping]
```

**Abort handling:**

- Каждый ping создаёт новый `AbortController`
- При `offline` event или `destroy()` — `abortController.abort()`
- Fetch timeout реализован через `AbortSignal.timeout(pingTimeoutMs)` (native API)

**Scheduler:**

- Используется `queueMicrotask` для debounce (не rAF — сеть не привязана к frame)
- `setTimeout` для jitter и interval loop

## Shadow DOM

**Неприменимо.** Network API (`navigator.onLine`, `fetch`) — глобальные, не зависят от Shadow DOM. Web components внутри Shadow DOM используют те же глобальные API.

**Ограничение:** Если `pingUrl` указан как относительный путь, он резолвится относительно `document.baseURI`, не shadow root. Рекомендуется указывать абсолютный URL или использовать default (`location.origin + '/favicon.ico'`).

## SSR

**Стратегия:**

- `canUseDOM()` guard на уровне модуля
- `getServerSnapshot() => null` — явный null для SSR
- `getSnapshot()` в браузере, throw на сервере
- `subscribe()` — no-op на сервере

**Implementation:**

```typescript
if (!canUseDOM()) {
    return {
        getSnapshot: () => { throw new Error('true-link: getSnapshot() called on server. Use getServerSnapshot().'); },
        getServerSnapshot: () => null,
        subscribe: () => () => void 0,
        destroy: () => void 0,
    };
}
```

**React SSR:**
- `useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot)` — корректно работает с SSR hydration

**Vue/Nuxt SSR:**
- `onMounted` hook запускает subscribe
- `shallowRef<TrueLinkSnapshot | null>(store.getServerSnapshot())` — начальный null

**Svelte/SvelteKit:**
- `onMount` lifecycle, store инициализируется на клиенте

**Solid/SolidStart:**
- `createSignal<TrueLinkSnapshot | null>(store.getServerSnapshot())` — работает с SSR

**Angular/SSR:**
- `ngOnInit` lifecycle, `signal<TrueLinkSnapshot | null>(null)` — начальное значение

## High-DPI и mobile

**Не влияет на логику.** Network API не зависит от DPI, zoom, viewport.

**Мобильные особенности:**

- **iOS Safari:** `online/offline` events могут не fire при выходе из airplane mode. Ping loop компенсирует.
- **Android Chrome:** Data Saver mode может блокировать fetch. `mode: 'no-cors'` минимизирует блокировки.
- **Lie-fi:** Основной target. Ping timeout детектит медленную сеть.

**Рекомендации:**

- Для экономии батареи на мобильных можно увеличить `pingIntervalMs` (default 30000, можно 60000+)
- Для real-time apps (chat, trading) — уменьшить до 10000-15000

## Teardown

**`destroy()` выполняет:**

1. `abortController?.abort()` — отменяет inflight fetch
2. `clearInterval(pingIntervalId)` — останавливает ping loop
3. `clearTimeout(debounceTimer)` — отменяет pending debounce
4. `window.removeEventListener('online', onOnline)`
5. `window.removeEventListener('offline', onOffline)`
6. `listeners.clear()` — очищает подписчиков
7. `destroyed = true` — флаг для защиты от повторных вызовов

**Idempotency:**
- Повторный `destroy()` — no-op, не бросает
- `subscribe()` после `destroy()` — no-op, возвращает `() => {}`

## Ограничения первого релиза

**Точно НЕ в v1:**

1. **Battery API** — `navigator.getBattery()` для экономии пингов на низком заряде
2. **IndexedDB persistence** — кэш последнего статуса для мгновенного ответа
3. **Multi-domain ping** — параллельные пинги на разные домены
4. **Data Saver detection** — `navigator.connection.saveData`
5. **Captive portal detection** — CORS redirect check, требует `mode: 'cors'`
6. **VPN/WebRTC leak detection** — вне scope
7. **WebSocket fallback** — альтернативный транспорт
8. **ARIA-live events** — accessibility integration
9. **Custom ping method** — только `fetch` с `GET`, `HEAD` не используется (не все серверы поддерживают)
10. **Retry/backoff на failure** — в v1 только linear interval, нет exponential backoff

**Честное сужение:**

v1 покрывает 80% use cases: детекция lie-fi, классификация качества соединения, SSR-safe, zero deps. Остальное — v2+ по request.

## Предлагаемая раскладка по файлам каркаса

**`src/core/types.ts`:**
- `ConnectionStrength`, `TrueLinkSnapshot`, `TrueLinkOptions`, `TrueLinkStore`, `TrueLinkSubscribe`

**`src/core/env.ts`:**
- `canUseDOM()`, `now()`

**`src/core/scheduler.ts`:**
- `scheduleDelayed(fn, delay)` — setTimeout wrapper для jitter
- `debounce(fn, delay)` — утилита для online/offline debounce

**`src/core/engine.ts`:**
- `withDefaults(options)` — нормализация опций
- `computeInitialSnapshot()` — начальный snapshot на основе `navigator.onLine`
- `ping(url, timeout)` — fetch с AbortSignal.timeout
- `sameSnapshot(a, b)` — сравнение для anti-noise
- `createTrueLinkStore(options)` — фабрика store

**`src/core/index.ts`:**
- Barrel: re-export types и `createTrueLinkStore`

**`src/vanilla.ts`:**
- `createTrueLink(options)` → `{ get, subscribe, destroy }`

**`src/index.ts`:**
- Root barrel: `export * from core`, `export * as vanilla`, type-only для адаптеров

**Адаптеры:**
- Клон паттернов viewport-truth с заменой типов

## Минимальный алгоритм реализации

1. **`env.ts`:** Скопировать `canUseDOM`, `now` из viewport-truth (без rAF/idle — не нужны)

2. **`types.ts`:** Определить `ConnectionStrength`, `TrueLinkSnapshot`, `TrueLinkOptions`, `TrueLinkStore`

3. **`scheduler.ts`:** `scheduleDelayed(fn, delay)` через `setTimeout`

4. **`engine.ts`:**
   - `withDefaults(options)` — нормализация с defaults
   - SSR guard — вернуть SSR-safe store если `!canUseDOM()`
   - `computeInitialSnapshot()` — `navigator.onLine ? { isOnline: true, strength: 'offline', latency: null, isChecking: false, ts } : { ... }`
   - `ping()` — `fetch(url, { signal: AbortSignal.timeout(timeoutMs), cache: 'no-store', mode: 'no-cors' })`
   - `schedulePing()` — jitter через `setTimeout(Math.random() * jitterMs)`, затем `runPing()`
   - `runPing()` — установить `isChecking: true`, запустить fetch, обновить snapshot, `isChecking: false`
   - `onOnline` — debounce 200ms, schedule ping
   - `onOffline` — немедленно `strength: 'offline'`, abort inflight ping
   - `attach()` — добавить listeners, старт interval loop
   - `detach()` — снять listeners, очистить interval
   - `destroy()` — abort, clearInterval, detach, listeners.clear()
   - Return store: `{ getSnapshot, getServerSnapshot, subscribe, destroy }`

5. **`vanilla.ts`:** Обёртка над `createTrueLinkStore`

6. **`index.ts`:** Root barrel

7. **Адаптеры:** Скопировать паттерны viewport-truth, заменить типы

8. **Тесты:** Mock `fetch`, `navigator.onLine`, fake timers

## Набор тестовых сценариев для ядра

**Happy path:**
1. Subscribe → получить initial snapshot (на основе `navigator.onLine`)
2. `online` event → debounce → ping resolves < 2000ms → `strength: 'strong'`
3. `offline` event → immediate `strength: 'offline'`
4. Interval ping → latency > 2000ms → `strength: 'weak'`
5. Unsubscribe → events не вызывают onChange

**Edge cases:**
1. `navigator.onLine === undefined` → fallback на `'online'` (не crash)
2. `fetch` throws (network error) → `strength: 'offline'`
3. `fetch` timeout → `strength: 'offline'`
4. Ping URL возвращает 500 → зависит от `mode: 'no-cors'`: opaque response → success (нужно `mode: 'cors'` для проверки статуса, но v1 использует no-cors)
5. Double `destroy()` → не бросает
6. `subscribe()` после `destroy()` → no-op
7. `getSnapshot()` на сервере → throw

**Cleanup:**
1. `destroy()` → abort inflight fetch, clearInterval, removeEventListeners
2. Все таймеры очищены, listeners пусты

**Non-browser:**
1. `canUseDOM() === false` → `getServerSnapshot() => null`, `subscribe() => no-op`

**Anti-noise:**
1. `sameSnapshot` сравнение — emit только при изменении
2. Jitter — пинги не синхронизированы между инстансами

## Критерий готовности v1

1. **TypeScript:** `npm run typecheck` — зелёный, strict mode, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`
2. **Тесты:** `npm test` — все тесты проходят, покрытие happy path + edge cases
3. **Сборка:** `npm run build` — `dist/` содержит все entry points (core, vanilla, 5 адаптеров)
4. **Docs:** `npm run docs:build` — VitePress собирается без ошибок
5. **ESM:** Все relative imports имеют `.js` расширение, `verbatimModuleSyntax: true`
6. **Zero deps:** `dependencies` пустой, `peerDependencies` — 5 фреймворков (optional)
7. **SSR:** `getServerSnapshot()` возвращает `null`, `getSnapshot()` throw на сервере
8. **Teardown:** `destroy()` отменяет все pending timers, listeners, fetch
9. **Tree-shaking:** `sideEffects: false` в package.json
10. **CI:** GitHub Actions workflow проходит на Node 18/20/22

## Короткая формула идеи

true-link — это `navigator.onLine` + fetch-ping, который не врёт о том, есть ли интернет.