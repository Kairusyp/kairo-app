/**
 * storage.js — Изолированный слой хранения данных и облачной синхронизации (Supabase).
 *
 * Все операции чтения и записи задач, привычек, фокуса и настроек проходят
 * исключительно через window.PlannerStorage.
 *
 * Архитектура offline-first:
 * 1. Любое изменение мгновенно записывается в localStorage (0 мс задержки UI).
 * 2. Если пользователь вошёл в аккаунт Supabase, изменённые разделы
 *    ('tasks', 'habits', 'focus', 'settings') отправляются в таблицу
 *    public.planner_data с небольшим debounce (400 мс) через upsert.
 * 3. Подписка Supabase Realtime (postgres_changes) мгновенно подтягивает
 *    изменения с других устройств без перезагрузки страницы.
 * 4. При возвращении на вкладку (visibilitychange) и восстановлении сети (online)
 *    автоматически отправляются накопленные офлайн-изменения и подтягиваются свежие данные.
 */

(function (global) {
  'use strict';

  // ==================== НАСТРОЙКИ SUPABASE ====================

  const SUPABASE_URL = 'https://zswoeagumqpodcidfeeb.supabase.co';
  const SUPABASE_ANON_KEY = 'sb_publishable_JC52HcVYHGzaBbnf5BNgZQ_e8ItkTPP';
  const CLOUD_TABLE = 'planner_data';
  const SUBSCRIPTIONS_TABLE = 'user_subscriptions';
  const YOOKASSA_FUNCTION_NAME = 'rapid-handler';
  const VALID_CHECKOUT_PLANS = ['month', 'year', 'lifetime'];
  const SYNC_DEBOUNCE_MS = 1200;
  const LOCAL_WRITE_DEBOUNCE_MS = 120;

  const CLOUD_SECTIONS = ['tasks', 'habits', 'focus', 'settings', 'goals', 'countdowns'];

  const STORAGE_KEYS = {
    TASKS: 'planer_v1_tasks',
    HABITS: 'planer_v1_habits',
    FOCUS: 'planer_v1_focus',
    PREFS: 'planer_v1_prefs',
    GOALS: 'planer_v1_goals',
    COUNTDOWNS: 'planer_v1_countdowns',
    TOMBSTONES: 'planer_v1_tombstones',
    PENDING_SYNC: 'planer_v1_pending_sync',
    LAST_SYNC_AT: 'planer_v1_last_sync_at'
  };

  try {
    if (global.localStorage) global.localStorage.removeItem('planer_v1_dev_sandbox_v1');
    if (global.sessionStorage) global.sessionStorage.removeItem('planer_v1_dev_sandbox_v1');
  } catch (err) {}

  const VALID_PRIORITIES = ['none', 'high', 'medium', 'low'];
  const VALID_REPEATS = ['none', 'daily', 'weekdays', 'weekly', 'monthly', 'yearly'];
  const VALID_TASK_STATUSES = ['active', 'cancelled', 'rescheduled'];
  const VALID_REMINDERS = ['none', '0', '5', '15', '30', '60', '1440'];
  const VALID_GOAL_PERIODS = ['week', 'month'];
  const VALID_GOAL_MODES = ['check', 'count'];
  const VALID_COUNTDOWN_MODES = ['days', 'days_hours', 'full'];
  const VALID_COUNTDOWN_ICONS = [
    'graduation', 'tree', 'plane', 'cake', 'rocket', 'dumbbell',
    'mountain', 'heart', 'music', 'gift', 'code', 'coffee',
    'rings', 'sun', 'star', 'trophy', 'home', 'car',
    'book', 'flag', 'camera', 'umbrella', 'wallet', 'moon'
  ];
  const ALL_DAYS_OF_WEEK = [0, 1, 2, 3, 4, 5, 6]; // 0 = Пн ... 6 = Вс
  const VALID_CANDLE_TIERS = [
    // Обычные (5)
    'classic_wax', 'honey_cinnamon', 'lavender', 'matcha', 'sea_salt',
    // Редкие (3)
    'ice_crystal', 'rose_quartz', 'amber_lantern',
    // Эпические (3)
    'obsidian_gold', 'amethyst', 'aurora',
    // Новогодние лимитированные (3)
    'ny_spruce', 'ny_gingerbread', 'ny_frost_crystal',
    // Секретные (4 — сначала достижение, потом покупка за Искры)
    'night_owl', 'early_bird', 'marathoner', 'week_of_fire',
    // Эксклюзивная коллекция Kairo Pro (5)
    'pro_sakura_lantern', 'pro_astral_crystal', 'pro_plasma_heart',
    'pro_northern_crown', 'pro_solar_eclipse',
    // Эксклюзивная легендарная свеча «Меценат»
    'patron_gold'
  ];

  const SECRET_CANDLE_IDS = ['night_owl', 'early_bird', 'marathoner', 'week_of_fire'];
  const PRO_EXCLUSIVE_CANDLE_IDS = [
    'pro_sakura_lantern', 'pro_astral_crystal', 'pro_plasma_heart',
    'pro_northern_crown', 'pro_solar_eclipse'
  ];
  const PATRON_CANDLE_IDS = ['patron_gold'];
  const DAILY_ADS_LIMIT = 5;

  const CANDLE_PRICES = {
    classic_wax: 0,
    honey_cinnamon: 60,
    lavender: 110,
    matcha: 160,
    sea_salt: 200,
    ice_crystal: 260,
    rose_quartz: 340,
    amber_lantern: 420,
    obsidian_gold: 540,
    amethyst: 680,
    aurora: 860,
    ny_spruce: 600,
    ny_gingerbread: 780,
    ny_frost_crystal: 1080,
    night_owl: 320,
    early_bird: 320,
    marathoner: 520,
    week_of_fire: 750,
    pro_sakura_lantern: 0,
    pro_astral_crystal: 0,
    pro_plasma_heart: 0,
    pro_northern_crown: 0,
    pro_solar_eclipse: 0,
    patron_gold: 0
  };

  const VALID_STOPWATCH_TIERS = [
    'sw_classic',
    'sw_amber_beacon',
    'sw_crystal_lantern',
    'sw_astral_torch',
    'sw_ny_star'
  ];

  const STOPWATCH_PRICES = {
    sw_classic: 0,
    sw_amber_beacon: 180,
    sw_crystal_lantern: 480,
    sw_astral_torch: 900,
    sw_ny_star: 1440
  };

  const VALID_RANK_EFFECTS = [
    'none', 'spark', 'ember', 'flame', 'luminary', 'keeper', 'lantern',
    'torch', 'beacon', 'star', 'pulsar', 'supernova', 'quasar', 'patron_aura'
  ];

  const LEGACY_CANDLE_MAP = {
    tealight: 'classic_wax',
    classic: 'honey_cinnamon',
    frosted: 'ice_crystal',
    crystal: 'obsidian_gold',
    astral: 'aurora'
  };

  function mapCandleId(rawId) {
    const key = String(rawId || '');
    if (VALID_CANDLE_TIERS.includes(key)) return key;
    if (LEGACY_CANDLE_MAP[key]) return LEGACY_CANDLE_MAP[key];
    return 'classic_wax';
  }

  function mapStopwatchId(rawId) {
    const key = String(rawId || '');
    return VALID_STOPWATCH_TIERS.includes(key) ? key : 'sw_classic';
  }

  // Уникальный ID текущей вкладки, чтобы не применять повторно собственные Realtime-события
  const DEVICE_ID = generateId();

  function generateId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  function nowISO() {
    return new Date().toISOString();
  }

  const memoryFallback = Object.create(null);

  function isQuotaError(err) {
    if (!err) return false;
    return err.name === 'QuotaExceededError' ||
      err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      err.code === 22 ||
      err.code === 1014;
  }

  function compactStorageForQuota() {
    try {
      const rawTombs = global.localStorage.getItem(STORAGE_KEYS.TOMBSTONES);
      if (rawTombs) {
        const parsed = JSON.parse(rawTombs);
        if (Array.isArray(parsed) && parsed.length > 40) {
          global.localStorage.setItem(STORAGE_KEYS.TOMBSTONES, JSON.stringify(parsed.slice(-40)));
        }
      }
      global.localStorage.removeItem('planer_v1_fired_reminders');
    } catch (e) {
      // ignore cleanup errors
    }
  }

  const pendingLocalWrites = new Map();

  function persistLocalNow(key, value) {
    try {
      if (!global.localStorage) return false;
      global.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      if (isQuotaError(err)) {
        compactStorageForQuota();
        try {
          global.localStorage.setItem(key, JSON.stringify(value));
          return true;
        } catch (retryErr) {
          console.warn('[PlannerStorage] Квота localStorage переполнена, данные сохранены в память сессии:', key);
          return false;
        }
      }
      console.warn('[PlannerStorage] Ошибка записи localStorage (режим памяти):', key, err);
      return false;
    }
  }

  const localAdapter = {
    read(key, fallback) {
      if (pendingLocalWrites.has(key)) {
        const pendingVal = pendingLocalWrites.get(key).value;
        return pendingVal !== null && pendingVal !== undefined ? pendingVal : fallback;
      }
      try {
        if (!global.localStorage) {
          return key in memoryFallback ? memoryFallback[key] : fallback;
        }
        const raw = global.localStorage.getItem(key);
        if (raw === null || raw === undefined || raw === '') {
          return key in memoryFallback ? memoryFallback[key] : fallback;
        }
        const parsed = JSON.parse(raw);
        if (parsed !== null && parsed !== undefined) {
          memoryFallback[key] = parsed;
          return parsed;
        }
        return fallback;
      } catch (err) {
        console.warn('[PlannerStorage] Ошибка чтения localStorage:', key, err);
        return key in memoryFallback ? memoryFallback[key] : fallback;
      }
    },

    write(key, value, opts) {
      memoryFallback[key] = value;
      const existing = pendingLocalWrites.get(key);
      if (existing && existing.timerId) {
        clearTimeout(existing.timerId);
      }
      const immediate = Boolean(opts && opts.immediate) || typeof setTimeout !== 'function';
      if (immediate) {
        pendingLocalWrites.delete(key);
        return persistLocalNow(key, value);
      }
      const entry = {
        value: value,
        timerId: setTimeout(function () {
          pendingLocalWrites.delete(key);
          persistLocalNow(key, entry.value);
        }, LOCAL_WRITE_DEBOUNCE_MS)
      };
      pendingLocalWrites.set(key, entry);
      return true;
    },

    flush() {
      if (pendingLocalWrites.size === 0) return;
      const entries = Array.from(pendingLocalWrites.entries());
      pendingLocalWrites.clear();
      for (let i = 0; i < entries.length; i++) {
        const key = entries[i][0];
        const entry = entries[i][1];
        if (entry.timerId) clearTimeout(entry.timerId);
        persistLocalNow(key, entry.value);
      }
    }
  };

  if (typeof global.addEventListener === 'function') {
    global.addEventListener('pagehide', function () { localAdapter.flush(); });
    global.addEventListener('beforeunload', function () { localAdapter.flush(); });
  }
  if (typeof global.document !== 'undefined' && global.document && typeof global.document.addEventListener === 'function') {
    global.document.addEventListener('visibilitychange', function () {
      if (global.document.hidden) {
        localAdapter.flush();
      }
    });
  }

  function isPlainObject(val) {
    return Boolean(val) && typeof val === 'object' && !Array.isArray(val);
  }

  function stableHashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36) + ':' + str.length;
  }

  function hashSectionPayload(section, payload) {
    try {
      if (!payload || typeof payload !== 'object') return 'empty';
      if (section === 'tasks' || section === 'habits' || section === 'goals' || section === 'countdowns') {
        return stableHashString(JSON.stringify(Array.isArray(payload.items) ? payload.items : payload));
      }
      // Исключаем летучие метаданные (deviceId, syncedAt, updatedAt) из хэша сравнения
      const clone = Object.assign({}, payload);
      delete clone.deviceId;
      delete clone.syncedAt;
      delete clone.updatedAt;
      return stableHashString(JSON.stringify(clone));
    } catch (err) {
      return String(Date.now());
    }
  }

  const listeners = new Set();
  const syncListeners = new Set();

  function emitChange(entity, action, payload) {
    listeners.forEach(function (fn) {
      try {
        fn({ entity: entity, action: action, payload: payload, timestamp: nowISO() });
      } catch (err) {
        console.error('[PlannerStorage] Ошибка подписчика:', err);
      }
    });
  }

  function recordTombstone(entity, id) {
    const raw = localAdapter.read(STORAGE_KEYS.TOMBSTONES, []);
    const cutoffIso = new Date(Date.now() - 60 * 86400000).toISOString();
    const tombstones = (Array.isArray(raw) ? raw : []).filter(function (item) {
      return isPlainObject(item) && (!item.deletedAt || item.deletedAt >= cutoffIso);
    });
    tombstones.push({
      entity: entity,
      id: id,
      deletedAt: nowISO()
    });
    localAdapter.write(STORAGE_KEYS.TOMBSTONES, tombstones.slice(-250));
  }

  function sanitizeDateArray(arr) {
    if (!Array.isArray(arr)) return [];
    const unique = new Set();
    arr.forEach(function (item) {
      if (typeof item === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item)) {
        unique.add(item);
      }
    });
    return Array.from(unique).sort();
  }

  function sanitizeDaysOfWeek(arr) {
    if (!Array.isArray(arr) || arr.length === 0) return ALL_DAYS_OF_WEEK.slice();
    const set = new Set();
    arr.forEach(function (d) {
      const n = Number(d);
      if (Number.isInteger(n) && n >= 0 && n <= 6) set.add(n);
    });
    if (set.size === 0) return ALL_DAYS_OF_WEEK.slice();
    return Array.from(set).sort(function (a, b) { return a - b; });
  }

  function sanitizeRescheduledTo(raw) {
    if (!raw || typeof raw !== 'object' || !raw.date) return null;
    const hasTime = Boolean(raw.hasTime);
    return {
      date: String(raw.date),
      hasTime: hasTime,
      startTime: hasTime && raw.startTime ? String(raw.startTime) : null,
      endTime: hasTime && raw.endTime ? String(raw.endTime) : null
    };
  }

  function sanitizeDateStatuses(raw) {
    if (!raw || typeof raw !== 'object') return {};
    const out = {};
    Object.keys(raw).forEach(function (dateKey) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return;
      const entry = raw[dateKey];
      if (!entry || typeof entry !== 'object') return;
      if (entry.status === 'cancelled') {
        out[dateKey] = { status: 'cancelled' };
      } else if (entry.status === 'rescheduled') {
        out[dateKey] = {
          status: 'rescheduled',
          rescheduledTo: sanitizeRescheduledTo(entry.rescheduledTo)
        };
      }
    });
    return out;
  }

  function sanitizeSubtasks(raw) {
    if (!Array.isArray(raw)) return [];
    const seen = new Set();
    const out = [];
    raw.forEach(function (item) {
      if (!item || typeof item !== 'object') return;
      const title = String(item.title || '').trim().slice(0, 140);
      if (!title) return;
      let id = item.id ? String(item.id) : generateId();
      if (seen.has(id)) id = generateId();
      seen.add(id);
      out.push({
        id: id,
        title: title,
        completed: Boolean(item.completed)
      });
    });
    return out;
  }

  function sanitizeReminder(raw, fallback) {
    const fb = VALID_REMINDERS.includes(String(fallback)) ? String(fallback) : 'none';
    if (raw === null || raw === undefined || raw === '') return fb;
    const str = String(raw);
    return VALID_REMINDERS.includes(str) ? str : fb;
  }

  function sanitizeRepeatDays(arr) {
    if (!Array.isArray(arr) || arr.length === 0) return null;
    const set = new Set();
    arr.forEach(function (val) {
      const n = Number(val);
      if (Number.isInteger(n) && n >= 0 && n <= 6) {
        set.add(n);
      }
    });
    if (set.size === 0) return null;
    return Array.from(set).sort(function (a, b) { return a - b; });
  }

  function sanitizeRepeatInterval(val) {
    const n = Math.round(Number(val));
    if (!Number.isFinite(n) || n < 1) return 1;
    return Math.min(12, n);
  }

  function sanitizeDateString(val) {
    if (typeof val !== 'string') return null;
    const trimmed = val.trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : null;
  }

  function sanitizeTimeString(val) {
    if (typeof val !== 'string') return null;
    const trimmed = val.trim();
    return /^\d{2}:\d{2}$/.test(trimmed) ? trimmed : null;
  }

  function normalizeTask(input, existing) {
    const timestamp = nowISO();
    const hasTime = Boolean(input.hasTime);
    const startTime = hasTime && input.startTime ? String(input.startTime) : null;
    const endTime = hasTime && input.endTime ? String(input.endTime) : null;

    const rawPriority = input.priority !== undefined
      ? input.priority
      : (existing ? existing.priority : 'medium');
    const priority = VALID_PRIORITIES.includes(rawPriority) ? rawPriority : 'medium';

    const rawRepeat = input.repeat !== undefined
      ? input.repeat
      : (existing ? existing.repeat : 'none');
    const repeat = VALID_REPEATS.includes(rawRepeat) ? rawRepeat : 'none';

    const rawRepeatDays = input.repeatDays !== undefined
      ? input.repeatDays
      : (existing ? existing.repeatDays : null);
    const repeatDays = repeat === 'weekly' ? sanitizeRepeatDays(rawRepeatDays) : null;

    const rawRepeatInterval = input.repeatInterval !== undefined
      ? input.repeatInterval
      : (existing ? existing.repeatInterval : 1);
    const repeatInterval = repeat === 'weekly' ? sanitizeRepeatInterval(rawRepeatInterval) : 1;

    const rawRepeatEndDate = input.repeatEndDate !== undefined
      ? input.repeatEndDate
      : (existing ? existing.repeatEndDate : null);
    const repeatEndDate = repeat !== 'none' ? sanitizeDateString(rawRepeatEndDate) : null;

    const completedDates = input.completedDates !== undefined
      ? sanitizeDateArray(input.completedDates)
      : sanitizeDateArray(existing ? existing.completedDates : []);

    const rawStatus = input.status !== undefined
      ? input.status
      : (existing ? existing.status : 'active');
    const status = VALID_TASK_STATUSES.includes(rawStatus) ? rawStatus : 'active';

    const rescheduledTo = status === 'rescheduled'
      ? sanitizeRescheduledTo(input.rescheduledTo !== undefined ? input.rescheduledTo : (existing && existing.rescheduledTo))
      : null;

    const dateStatuses = input.dateStatuses !== undefined
      ? sanitizeDateStatuses(input.dateStatuses)
      : sanitizeDateStatuses(existing ? existing.dateStatuses : {});

    const subtasks = input.subtasks !== undefined
      ? sanitizeSubtasks(input.subtasks)
      : sanitizeSubtasks(existing ? existing.subtasks : []);

    const reminder = input.reminder !== undefined
      ? sanitizeReminder(input.reminder, 'none')
      : sanitizeReminder(existing ? existing.reminder : 'none', 'none');

    return {
      id: existing ? existing.id : (input.id || generateId()),
      title: String(input.title || '').trim(),
      date: String(input.date || ''),
      hasTime: hasTime,
      startTime: startTime,
      endTime: endTime,
      color: String(input.color || (existing && existing.color) || 'blue'),
      priority: priority,
      repeat: repeat,
      repeatDays: repeatDays,
      repeatInterval: repeatInterval,
      repeatEndDate: repeatEndDate,
      reminder: reminder,
      status: status,
      rescheduledTo: rescheduledTo,
      dateStatuses: dateStatuses,
      subtasks: subtasks,
      completed: input.completed !== undefined
        ? Boolean(input.completed)
        : (existing ? Boolean(existing.completed) : false),
      completedDates: completedDates,
      createdAt: existing ? existing.createdAt : (input.createdAt || timestamp),
      updatedAt: timestamp
    };
  }

  function hydrateTask(raw) {
    const src = isPlainObject(raw) ? raw : {};
    const status = VALID_TASK_STATUSES.includes(src.status) ? src.status : 'active';
    const repeat = VALID_REPEATS.includes(src.repeat) ? src.repeat : 'none';
    return Object.assign(
      {
        id: generateId(),
        title: '',
        date: '',
        hasTime: false,
        startTime: null,
        endTime: null,
        color: 'blue',
        priority: 'medium',
        repeat: 'none',
        repeatDays: null,
        repeatInterval: 1,
        repeatEndDate: null,
        reminder: 'none',
        status: 'active',
        rescheduledTo: null,
        dateStatuses: {},
        subtasks: [],
        completed: false,
        completedDates: []
      },
      src,
      {
        id: src.id ? String(src.id) : generateId(),
        title: String(src.title || '').trim(),
        date: typeof src.date === 'string' ? src.date : '',
        priority: VALID_PRIORITIES.includes(src.priority) ? src.priority : 'medium',
        repeat: repeat,
        repeatDays: repeat === 'weekly' ? sanitizeRepeatDays(src.repeatDays) : null,
        repeatInterval: repeat === 'weekly' ? sanitizeRepeatInterval(src.repeatInterval) : 1,
        repeatEndDate: repeat !== 'none' ? sanitizeDateString(src.repeatEndDate) : null,
        reminder: sanitizeReminder(src.reminder, 'none'),
        status: status,
        rescheduledTo: status === 'rescheduled' ? sanitizeRescheduledTo(src.rescheduledTo) : null,
        dateStatuses: sanitizeDateStatuses(src.dateStatuses),
        subtasks: sanitizeSubtasks(src.subtasks),
        completedDates: sanitizeDateArray(src.completedDates)
      }
    );
  }

  function normalizeGoal(input, existing) {
    const timestamp = nowISO();
    const rawPeriodType = input.periodType !== undefined
      ? input.periodType
      : (existing ? existing.periodType : 'week');
    const periodType = VALID_GOAL_PERIODS.includes(rawPeriodType) ? rawPeriodType : 'week';

    const rawPeriodKey = input.periodKey !== undefined
      ? String(input.periodKey || '')
      : (existing ? String(existing.periodKey || '') : '');
    const periodKey = periodType === 'month'
      ? (/^\d{4}-\d{2}$/.test(rawPeriodKey) ? rawPeriodKey : nowISO().slice(0, 7))
      : (/^\d{4}-\d{2}-\d{2}$/.test(rawPeriodKey) ? rawPeriodKey : nowISO().slice(0, 10));

    const rawMode = input.mode !== undefined
      ? input.mode
      : (existing ? existing.mode : 'check');
    const mode = VALID_GOAL_MODES.includes(rawMode) ? rawMode : 'check';

    let targetCount = 1;
    let currentCount = 0;
    let completed = false;

    if (mode === 'count') {
      const rawTarget = Number(input.targetCount !== undefined ? input.targetCount : (existing ? existing.targetCount : 5));
      targetCount = Number.isFinite(rawTarget) ? Math.max(2, Math.min(9999, Math.round(rawTarget))) : 5;
      const rawCurrent = Number(input.currentCount !== undefined ? input.currentCount : (existing ? existing.currentCount : 0));
      currentCount = Number.isFinite(rawCurrent) ? Math.max(0, Math.min(targetCount, Math.round(rawCurrent))) : 0;
      completed = input.completed !== undefined && input.currentCount === undefined
        ? Boolean(input.completed)
        : currentCount >= targetCount;
      if (completed && currentCount < targetCount && input.completed === true && input.currentCount === undefined) {
        currentCount = targetCount;
      }
    } else {
      completed = input.completed !== undefined
        ? Boolean(input.completed)
        : (existing ? Boolean(existing.completed) : false);
      targetCount = 1;
      currentCount = completed ? 1 : 0;
    }

    const rawCategory = input.category !== undefined
      ? input.category
      : (existing ? existing.category : '');
    const rawNote = input.note !== undefined
      ? input.note
      : (existing ? existing.note : '');

    return {
      id: existing ? existing.id : (input.id || generateId()),
      title: String(input.title || '').trim().slice(0, 140),
      periodType: periodType,
      periodKey: periodKey,
      category: String(rawCategory || '').trim().slice(0, 40),
      color: String(input.color || (existing && existing.color) || 'blue'),
      mode: mode,
      targetCount: targetCount,
      currentCount: currentCount,
      completed: Boolean(completed),
      note: String(rawNote || '').trim().slice(0, 300),
      createdAt: existing ? existing.createdAt : (input.createdAt || timestamp),
      updatedAt: timestamp
    };
  }

  function hydrateGoal(raw) {
    const src = isPlainObject(raw) ? raw : {};
    const periodType = VALID_GOAL_PERIODS.includes(src.periodType) ? src.periodType : 'week';
    const mode = VALID_GOAL_MODES.includes(src.mode) ? src.mode : 'check';
    const targetCount = mode === 'count'
      ? Math.max(2, Math.min(9999, Math.round(Number(src.targetCount) || 5)))
      : 1;
    const rawCurrent = Math.round(Number(src.currentCount) || 0);
    const currentCount = mode === 'count'
      ? Math.max(0, Math.min(targetCount, rawCurrent))
      : (src.completed ? 1 : 0);
    const completed = mode === 'count' ? (currentCount >= targetCount) : Boolean(src.completed);

    return {
      id: src.id ? String(src.id) : generateId(),
      title: String(src.title || '').trim().slice(0, 140),
      periodType: periodType,
      periodKey: typeof src.periodKey === 'string' ? src.periodKey : '',
      category: typeof src.category === 'string' ? src.category.trim().slice(0, 40) : '',
      color: String(src.color || 'blue'),
      mode: mode,
      targetCount: targetCount,
      currentCount: currentCount,
      completed: completed,
      note: typeof src.note === 'string' ? src.note.trim().slice(0, 300) : '',
      createdAt: src.createdAt || nowISO(),
      updatedAt: src.updatedAt || src.createdAt || nowISO()
    };
  }

  function normalizeCountdown(input, existing) {
    const timestamp = nowISO();
    const targetDate = sanitizeDateString(input.targetDate !== undefined ? input.targetDate : (existing && existing.targetDate)) || nowISO().slice(0, 10);
    const hasTime = input.hasTime !== undefined ? Boolean(input.hasTime) : Boolean(existing && existing.hasTime);
    const rawTime = input.targetTime !== undefined ? input.targetTime : (existing ? existing.targetTime : null);
    const targetTime = hasTime ? (sanitizeTimeString(rawTime) || '00:00') : null;

    const rawMode = input.displayMode !== undefined
      ? input.displayMode
      : (existing ? existing.displayMode : 'days');
    const displayMode = VALID_COUNTDOWN_MODES.includes(rawMode) ? rawMode : 'days';

    const rawIcon = input.icon !== undefined
      ? input.icon
      : (existing ? existing.icon : 'star');
    const icon = VALID_COUNTDOWN_ICONS.includes(rawIcon) ? rawIcon : 'star';

    const pinned = input.pinned !== undefined
      ? Boolean(input.pinned)
      : Boolean(existing && existing.pinned);

    return {
      id: existing ? existing.id : (input.id || generateId()),
      title: String(input.title || '').trim().slice(0, 140),
      targetDate: targetDate,
      hasTime: hasTime,
      targetTime: targetTime,
      displayMode: displayMode,
      icon: icon,
      color: String(input.color || (existing && existing.color) || 'blue'),
      pinned: pinned,
      createdAt: existing ? existing.createdAt : (input.createdAt || timestamp),
      updatedAt: timestamp
    };
  }

  function hydrateCountdown(raw) {
    const src = isPlainObject(raw) ? raw : {};
    const targetDate = sanitizeDateString(src.targetDate) || nowISO().slice(0, 10);
    const hasTime = Boolean(src.hasTime);
    return {
      id: src.id ? String(src.id) : generateId(),
      title: String(src.title || '').trim().slice(0, 140),
      targetDate: targetDate,
      hasTime: hasTime,
      targetTime: hasTime ? (sanitizeTimeString(src.targetTime) || '00:00') : null,
      displayMode: VALID_COUNTDOWN_MODES.includes(src.displayMode) ? src.displayMode : 'days',
      icon: VALID_COUNTDOWN_ICONS.includes(src.icon) ? src.icon : 'star',
      color: String(src.color || 'blue'),
      pinned: Boolean(src.pinned),
      createdAt: src.createdAt || nowISO(),
      updatedAt: src.updatedAt || src.createdAt || nowISO()
    };
  }

  function normalizeHabit(input, existing) {
    const timestamp = nowISO();
    const rawCompletions = input.completions !== undefined
      ? input.completions
      : (existing && existing.completions ? existing.completions : {});

    const cleanCompletions = {};
    if (rawCompletions && typeof rawCompletions === 'object') {
      Object.keys(rawCompletions).forEach(function (dateKey) {
        if (rawCompletions[dateKey]) {
          cleanCompletions[dateKey] = true;
        }
      });
    }

    const daysOfWeek = input.daysOfWeek !== undefined
      ? sanitizeDaysOfWeek(input.daysOfWeek)
      : sanitizeDaysOfWeek(existing ? existing.daysOfWeek : ALL_DAYS_OF_WEEK);

    return {
      id: existing ? existing.id : (input.id || generateId()),
      name: String(input.name || '').trim(),
      emoji: String(input.emoji || (existing && existing.emoji) || '✨'),
      color: String(input.color || (existing && existing.color) || 'emerald'),
      daysOfWeek: daysOfWeek,
      completions: cleanCompletions,
      createdAt: existing ? existing.createdAt : (input.createdAt || timestamp),
      updatedAt: timestamp
    };
  }

  function hydrateHabit(raw) {
    const src = isPlainObject(raw) ? raw : {};
    return Object.assign(
      {
        id: generateId(),
        name: '',
        emoji: '✨',
        color: 'emerald',
        completions: {},
        daysOfWeek: ALL_DAYS_OF_WEEK.slice()
      },
      src,
      {
        id: src.id ? String(src.id) : generateId(),
        name: String(src.name || '').trim(),
        completions: isPlainObject(src.completions) ? src.completions : {},
        daysOfWeek: sanitizeDaysOfWeek(src.daysOfWeek)
      }
    );
  }

  function sanitizeFocusSessions(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    raw.forEach(function (item) {
      if (!item || typeof item !== 'object') return;
      const status = item.status === 'extinguished' ? 'extinguished' : 'completed';
      const durationMinutes = Math.max(1, Math.min(720, Math.round(Number(item.durationMinutes) || 1)));
      const plannedMinutes = Math.max(1, Math.min(720, Math.round(Number(item.plannedMinutes) || durationMinutes)));
      const source = item.source === 'stopwatch' ? 'stopwatch' : 'pomodoro';
      const stopwatchId = source === 'stopwatch' ? mapStopwatchId(item.stopwatchId) : null;
      const dateKey = typeof item.dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.dateKey)
        ? item.dateKey
        : nowISO().slice(0, 10);
      out.push({
        id: item.id ? String(item.id) : generateId(),
        dateKey: dateKey,
        status: status,
        source: source,
        stopwatchId: stopwatchId,
        durationMinutes: durationMinutes,
        plannedMinutes: plannedMinutes,
        candleTierId: source === 'stopwatch' ? null : mapCandleId(item.candleTierId),
        taskId: item.taskId ? String(item.taskId) : null,
        taskTitle: item.taskTitle ? String(item.taskTitle).slice(0, 140) : null,
        endedAt: item.endedAt ? String(item.endedAt) : nowISO()
      });
    });
    return out.slice(-360);
  }

  function sanitizeTaskMinutes(raw) {
    if (!raw || typeof raw !== 'object') return {};
    const entries = [];
    Object.keys(raw).forEach(function (taskId) {
      const n = Math.round(Number(raw[taskId]) || 0);
      if (taskId && n > 0) {
        entries.push([String(taskId), n]);
      }
    });
    const capped = entries.length > 300 ? entries.slice(-300) : entries;
    const out = {};
    capped.forEach(function (pair) {
      out[pair[0]] = pair[1];
    });
    return out;
  }

  function sanitizeSoundMixer(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    function clampVol(v) {
      const n = Math.round(Number(v) || 0);
      return Math.max(0, Math.min(100, n));
    }
    return {
      crackle: clampVol(src.crackle),
      rain: clampVol(src.rain),
      brown: clampVol(src.brown),
      wind: clampVol(src.wind),
      onlyDuringTimer: src.onlyDuringTimer !== false,
      sfxEnabled: src.sfxEnabled !== false
    };
  }

  function dateKeyShift(dateKey, deltaDays) {
    const parts = String(dateKey).split('-').map(Number);
    const d = new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1, 12, 0, 0, 0);
    d.setDate(d.getDate() + deltaDays);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function hasSevenDayFocusStreak(sessions, endDateKey) {
    const completedDays = new Set();
    (sessions || []).forEach(function (s) {
      if (s && s.status === 'completed' && s.dateKey) {
        completedDays.add(s.dateKey);
      }
    });
    for (let i = 0; i < 7; i++) {
      if (!completedDays.has(dateKeyShift(endDateKey, -i))) {
        return false;
      }
    }
    return true;
  }

  function sanitizeOwnedList(rawList, validList, mapper, requiredId) {
    const out = [];
    const seen = new Set();
    if (requiredId && validList.includes(requiredId)) {
      out.push(requiredId);
      seen.add(requiredId);
    }
    if (Array.isArray(rawList)) {
      rawList.forEach(function (item) {
        const mapped = mapper(item);
        if (validList.includes(mapped) && !seen.has(mapped)) {
          out.push(mapped);
          seen.add(mapped);
        }
      });
    }
    return out;
  }

  function hydrateFocus(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const totalMinutes = Math.max(0, parseInt(src.totalMinutes, 10) || 0);
    const xp = Math.max(totalMinutes, parseInt(src.xp, 10) || 0);
    const unlockedRaw = src.unlockedCandles && typeof src.unlockedCandles === 'object'
      ? src.unlockedCandles
      : {};
    const cleanUnlocked = {};

    Object.keys(unlockedRaw).forEach(function (rawKey) {
      const entry = unlockedRaw[rawKey];
      if (!entry || !entry.unlocked) return;
      const mapped = mapCandleId(rawKey);
      if (!cleanUnlocked[mapped]) {
        cleanUnlocked[mapped] = {
          unlocked: true,
          unlockedAt: String(entry.unlockedAt || nowISO()),
          durationMinutes: Number(entry.durationMinutes) || 0
        };
      }
    });

    // Стартовая базовая свеча всегда открыта и куплена
    if (!cleanUnlocked.classic_wax) {
      cleanUnlocked.classic_wax = {
        unlocked: true,
        unlockedAt: src.updatedAt || '2026-01-01T00:00:00.000Z',
        durationMinutes: 0
      };
    }

    const cleanOwnedCandles = sanitizeOwnedList(src.ownedCandles, VALID_CANDLE_TIERS, mapCandleId, 'classic_wax');
    // Мягкая совместимость для старых аккаунтов, где активная свеча была выбрана до появления магазина
    if (!Array.isArray(src.ownedCandles) && src.selectedCandleId) {
      const legacySelected = mapCandleId(src.selectedCandleId);
      if (cleanUnlocked[legacySelected] && !cleanOwnedCandles.includes(legacySelected)) {
        cleanOwnedCandles.push(legacySelected);
      }
    }

    let selectedCandleId = mapCandleId(src.selectedCandleId || 'classic_wax');
    if (!cleanOwnedCandles.includes(selectedCandleId)) {
      selectedCandleId = 'classic_wax';
    }

    const cleanOwnedStopwatches = sanitizeOwnedList(
      src.ownedStopwatches,
      VALID_STOPWATCH_TIERS,
      mapStopwatchId,
      'sw_classic'
    );
    let activeStopwatchId = mapStopwatchId(src.activeStopwatchId || 'sw_classic');
    if (!cleanOwnedStopwatches.includes(activeStopwatchId)) {
      activeStopwatchId = 'sw_classic';
    }

    const lastMin = Number(src.lastMinutes);
    const lastBreak = Number(src.lastBreakMinutes);
    const lastCycles = Number(src.lastCycles);
    const cleanSessions = sanitizeFocusSessions(src.sessions);
    const completedFromSessions = cleanSessions.filter(function (s) {
      return s && s.status === 'completed';
    }).length;
    const totalSessions = Math.max(
      0,
      parseInt(src.totalSessions, 10) || 0,
      parseInt(src.sessionsCompleted, 10) || 0,
      completedFromSessions
    );

    const rawSwMins = parseInt(src.stopwatchMinutes, 10);
    const rawSwSess = parseInt(src.stopwatchSessions, 10);
    const stopwatchMinutes = Number.isFinite(rawSwMins) && rawSwMins >= 0 ? rawSwMins : 0;
    const stopwatchSessions = Number.isFinite(rawSwSess) && rawSwSess >= 0 ? rawSwSess : 0;

    const rawPomoMins = parseInt(src.pomodoroMinutes, 10);
    const rawPomoSess = parseInt(src.pomodoroSessions, 10);
    const pomodoroMinutes = Number.isFinite(rawPomoMins) && rawPomoMins >= 0
      ? rawPomoMins
      : Math.max(0, totalMinutes - stopwatchMinutes);
    const pomodoroSessions = Number.isFinite(rawPomoSess) && rawPomoSess >= 0
      ? rawPomoSess
      : Math.max(0, totalSessions - stopwatchSessions);

    const rawCurrency = Number(src.focusCurrency);
    const focusCurrency = Number.isFinite(rawCurrency)
      ? Math.max(0, Math.min(9999999, Math.round(rawCurrency)))
      : 0;
    const rawTotalEarned = Number(src.totalEarnedCurrency);
    const totalEarnedCurrency = Number.isFinite(rawTotalEarned)
      ? Math.max(focusCurrency, Math.min(9999999, Math.round(rawTotalEarned)))
      : focusCurrency;

    return {
      totalSessions: totalSessions,
      totalMinutes: totalMinutes,
      xp: xp,
      pomodoroMinutes: pomodoroMinutes,
      pomodoroSessions: pomodoroSessions,
      stopwatchMinutes: stopwatchMinutes,
      stopwatchSessions: stopwatchSessions,
      focusCurrency: focusCurrency,
      focusCurrencyMigrated: Boolean(src.focusCurrencyMigrated),
      totalEarnedCurrency: totalEarnedCurrency,
      selectedCandleId: selectedCandleId,
      ownedCandles: cleanOwnedCandles,
      ownedStopwatches: cleanOwnedStopwatches,
      activeStopwatchId: activeStopwatchId,
      lastMinutes: Number.isFinite(lastMin) && lastMin >= 30 && lastMin <= 180 ? Math.round(lastMin) : 30,
      lastBreakMinutes: Number.isFinite(lastBreak) && lastBreak >= 1 && lastBreak <= 60 ? Math.round(lastBreak) : 5,
      lastCycles: Number.isFinite(lastCycles) && lastCycles >= 1 && lastCycles <= 8 ? Math.round(lastCycles) : 1,
      unlockedCandles: cleanUnlocked,
      sessions: cleanSessions,
      taskMinutes: sanitizeTaskMinutes(src.taskMinutes),
      soundMixer: sanitizeSoundMixer(src.soundMixer),
      updatedAt: src.updatedAt || null
    };
  }

  const VALID_ACCENTS = ['classic', 'ice', 'amber', 'emerald', 'lavender'];
  const VALID_GLASS_STYLES = ['standard', 'airy', 'dense'];
  const VALID_DENSITIES = ['standard', 'compact'];
  const VALID_THEMES = [
    'none', 'midnight', 'aurora', 'obsidian_gold', 'deep_ocean',
    'sakura_neon', 'cozy_graphite', 'lavender_mist', 'new_year',
    'deep_space', 'neon_rain', 'emerald_forest', 'sunset_amber'
  ];
  const VALID_CARD_STYLES = ['liquid', 'crystal', 'capsule', 'minimal', 'winter'];
  const VALID_APP_ICONS = [
    'classic', 'dark_crystal', 'new_year', 'gold', 'neon', 'minimal',
    'sakura', 'aurora', 'space', 'obsidian', 'neon_rain', 'patron'
  ];

  function clampCalendarZoom(val) {
    if (val === null || val === undefined || val === '') return 1;
    const num = Number(val);
    if (!Number.isFinite(num)) return 1;
    const clamped = Math.max(0.65, Math.min(1.6, num));
    return Math.round(clamped * 100) / 100;
  }

  function clampMonthZoom(val) {
    if (val === null || val === undefined || val === '') return 1;
    const num = Number(val);
    if (!Number.isFinite(num)) return 1;
    return Math.round(Math.max(0.65, Math.min(1.5, num)) * 100) / 100;
  }

  function clampPercent(val, fallback) {
    if (val === null || val === undefined || val === '') return fallback;
    const num = Number(val);
    if (!Number.isFinite(num)) return fallback;
    return Math.max(0, Math.min(100, Math.round(num)));
  }

  function sanitizeIsoDate(val) {
    if (typeof val !== 'string') return null;
    const trimmed = val.trim();
    if (!trimmed) return null;
    const ms = Date.parse(trimmed);
    return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
  }

  function getLocalDateKeyNow() {
    const d = new Date();
    return d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
  }

  function hydratePrefs(raw) {
    const src = isPlainObject(raw) ? raw : {};
    const rawFocusCurrency = Number(src.focusCurrency);
    const rawAdsWatched = Number(src.daily_ads_watched);
    const redeemedList = Array.isArray(src.redeemed_promos)
      ? Array.from(new Set(src.redeemed_promos.map(function (c) { return String(c || '').trim().toUpperCase(); }).filter(Boolean))).slice(0, 40)
      : [];
    return {
      activeSection: ['calendar', 'habits', 'focus', 'stats', 'countdown'].includes(src.activeSection) ? src.activeSection : 'calendar',
      calendarView: ['month', 'week', '3day', 'day'].includes(src.calendarView) ? src.calendarView : 'week',
      soundEnabled: src.soundEnabled !== false,
      accent: VALID_ACCENTS.includes(src.accent) ? src.accent : 'classic',
      glassStyle: VALID_GLASS_STYLES.includes(src.glassStyle) ? src.glassStyle : 'standard',
      calendarDensity: VALID_DENSITIES.includes(src.calendarDensity) ? src.calendarDensity : 'standard',
      notificationsEnabled: Boolean(src.notificationsEnabled),
      defaultReminder: sanitizeReminder(src.defaultReminder, '15'),
      theme: VALID_THEMES.includes(src.theme) ? src.theme : 'midnight',
      cardStyle: VALID_CARD_STYLES.includes(src.cardStyle) ? src.cardStyle : 'liquid',
      appIcon: VALID_APP_ICONS.includes(src.appIcon) ? src.appIcon : 'classic',
      calendarZoom: clampCalendarZoom(src.calendarZoom),
      monthZoom: clampMonthZoom(src.monthZoom),
      hideHabitsInMonth: Boolean(src.hideHabitsInMonth),
      showTaskPriority: src.showTaskPriority !== false,
      seasonalEffects: src.seasonalEffects !== false,
      smoothMode: Boolean(src.smoothMode),
      profileName: typeof src.profileName === 'string' ? src.profileName.trim().slice(0, 32) : '',
      profileAvatar: typeof src.profileAvatar === 'string' && src.profileAvatar.trim()
        ? src.profileAvatar.trim().slice(0, 8)
        : '',
      masterVolume: clampPercent(src.masterVolume, 100),
      uiVolume: clampPercent(src.uiVolume, 100),
      timerVolume: clampPercent(src.timerVolume, 100),
      ambientVolume: clampPercent(src.ambientVolume, 100),
      onboardingDismissed: Boolean(src.onboardingDismissed),
      lastSeenVersion: typeof src.lastSeenVersion === 'string' ? src.lastSeenVersion.trim().slice(0, 24) : '',
      activeRankEffect: VALID_RANK_EFFECTS.includes(src.activeRankEffect) ? src.activeRankEffect : 'none',
      focusCurrency: Number.isFinite(rawFocusCurrency)
        ? Math.max(0, Math.min(9999999, Math.round(rawFocusCurrency)))
        : 0,
      // Статусы монетизации Kairo Pro, Меценат и буста Искр (синхронизируются с Supabase)
      is_pro: Boolean(src.is_pro),
      pro_until: sanitizeIsoDate(src.pro_until),
      pro_plan: ['month', 'year', 'lifetime'].includes(src.pro_plan) ? src.pro_plan : null,
      pro_source: ['subscription', 'promo'].includes(src.pro_source) ? src.pro_source : null,
      trial_used: Boolean(src.trial_used),
      is_patron: Boolean(src.is_patron),
      spark_boost_until: sanitizeIsoDate(src.spark_boost_until),
      daily_ads_watched: Number.isFinite(rawAdsWatched) ? Math.max(0, Math.min(20, Math.floor(rawAdsWatched))) : 0,
      daily_ads_date: sanitizeDateString(src.daily_ads_date),
      redeemed_promos: redeemedList
    };
  }

  // ==================== ОБЛАЧНЫЙ СЛОЙ SUPABASE ====================

  const cloud = {
    client: null,
    user: null,
    status: 'local', // 'local' | 'syncing' | 'synced' | 'offline' | 'error'
    lastError: null,
    lastSyncedAt: localAdapter.read(STORAGE_KEYS.LAST_SYNC_AT, null),
    realtimeChannel: null,
    debounceTimer: null,
    initialized: false,
    isPulling: false,
    subscription: null,
    subscriptionLoaded: false,
    pendingSections: new Set(localAdapter.read(STORAGE_KEYS.PENDING_SYNC, [])),
    sectionVersions: { tasks: 0, habits: 0, focus: 0, settings: 0, goals: 0, countdowns: 0 },
    lastSyncedHashes: {}
  };

  function isNavigatorOnline() {
    return typeof navigator === 'undefined' || navigator.onLine !== false;
  }

  function persistPendingSections() {
    localAdapter.write(STORAGE_KEYS.PENDING_SYNC, Array.from(cloud.pendingSections));
  }

  function getSyncSnapshotState() {
    return {
      status: cloud.status,
      user: cloud.user ? { id: cloud.user.id, email: cloud.user.email } : null,
      lastSyncedAt: cloud.lastSyncedAt,
      lastError: cloud.lastError,
      online: isNavigatorOnline(),
      pendingCount: cloud.pendingSections.size,
      sdkReady: Boolean(cloud.client)
    };
  }

  function emitSyncState() {
    const snap = getSyncSnapshotState();
    syncListeners.forEach(function (fn) {
      try {
        fn(snap);
      } catch (err) {
        console.error('[PlannerStorage] Ошибка подписчика синхронизации:', err);
      }
    });
  }

  function setCloudStatus(nextStatus, errMsg) {
    cloud.status = nextStatus;
    cloud.lastError = errMsg || null;
    emitSyncState();
  }

  function translateAuthError(error) {
    const msg = String((error && error.message) || error || '').toLowerCase();
    if (!msg) return 'Произошла ошибка. Попробуйте ещё раз.';
    if (msg.includes('invalid login credentials')) return 'Неверный email или пароль.';
    if (msg.includes('email not confirmed')) return 'Подтвердите email по ссылке из письма, затем войдите.';
    if (msg.includes('user already registered') || msg.includes('already been registered')) {
      return 'Аккаунт с таким email уже зарегистрирован.';
    }
    if (msg.includes('password should be at least') || msg.includes('weak password')) {
      return 'Пароль должен содержать не менее 6 символов.';
    }
    if (msg.includes('unable to validate email') || msg.includes('invalid email') || msg.includes('valid email')) {
      return 'Введите корректный адрес электронной почты.';
    }
    if (msg.includes('rate limit') || msg.includes('too many requests')) {
      return 'Слишком много попыток. Подождите минуту и попробуйте снова.';
    }
    if (msg.includes('network') || msg.includes('failed to fetch') || msg.includes('fetch')) {
      return 'Нет подключения к серверу. Проверьте интернет.';
    }
    return 'Ошибка авторизации: ' + ((error && error.message) || 'неизвестная ошибка');
  }

  function buildSectionPayload(section) {
    const ts = nowISO();
    if (section === 'tasks') {
      return {
        items: PlannerStorage.getTasks(),
        updatedAt: ts,
        deviceId: DEVICE_ID
      };
    }
    if (section === 'habits') {
      return {
        items: PlannerStorage.getHabits(),
        updatedAt: ts,
        deviceId: DEVICE_ID
      };
    }
    if (section === 'focus') {
      return Object.assign({}, PlannerStorage.getFocusData(), {
        updatedAt: ts,
        deviceId: DEVICE_ID
      });
    }
    if (section === 'settings') {
      return Object.assign({}, PlannerStorage.getPrefs(), {
        updatedAt: ts,
        deviceId: DEVICE_ID
      });
    }
    if (section === 'goals') {
      return {
        items: PlannerStorage.getGoals(),
        updatedAt: ts,
        deviceId: DEVICE_ID
      };
    }
    if (section === 'countdowns') {
      return {
        items: PlannerStorage.getCountdowns(),
        updatedAt: ts,
        deviceId: DEVICE_ID
      };
    }
    return null;
  }

  function hasLocalDataForSection(section) {
    if (section === 'tasks') return PlannerStorage.getTasks().length > 0;
    if (section === 'habits') return PlannerStorage.getHabits().length > 0;
    if (section === 'goals') return PlannerStorage.getGoals().length > 0;
    if (section === 'countdowns') return PlannerStorage.getCountdowns().length > 0;
    if (section === 'focus') {
      const f = PlannerStorage.getFocusData();
      return f.totalSessions > 0 || f.totalMinutes > 0 || Object.keys(f.unlockedCandles || {}).length > 0;
    }
    if (section === 'settings') {
      return Boolean(localAdapter.read(STORAGE_KEYS.PREFS, null));
    }
    return false;
  }

  function applyCloudRowToLocal(section, payload) {
    if (!payload) return false;

    if (section === 'tasks') {
      const items = Array.isArray(payload) ? payload : (Array.isArray(payload.items) ? payload.items : null);
      if (!items) return false;
      const clean = items.filter(isPlainObject).map(hydrateTask);
      localAdapter.write(STORAGE_KEYS.TASKS, clean);
      cloud.lastSyncedHashes.tasks = hashSectionPayload('tasks', { items: clean });
      return true;
    }

    if (section === 'habits') {
      const items = Array.isArray(payload) ? payload : (Array.isArray(payload.items) ? payload.items : null);
      if (!items) return false;
      const clean = items.filter(isPlainObject).map(hydrateHabit);
      localAdapter.write(STORAGE_KEYS.HABITS, clean);
      cloud.lastSyncedHashes.habits = hashSectionPayload('habits', { items: clean });
      return true;
    }

    if (section === 'goals') {
      const items = Array.isArray(payload) ? payload : (Array.isArray(payload.items) ? payload.items : null);
      if (!items) return false;
      const clean = items.filter(isPlainObject).map(hydrateGoal);
      localAdapter.write(STORAGE_KEYS.GOALS, clean);
      cloud.lastSyncedHashes.goals = hashSectionPayload('goals', { items: clean });
      return true;
    }

    if (section === 'countdowns') {
      const items = Array.isArray(payload) ? payload : (Array.isArray(payload.items) ? payload.items : null);
      if (!items) return false;
      const clean = items.filter(isPlainObject).map(hydrateCountdown);
      localAdapter.write(STORAGE_KEYS.COUNTDOWNS, clean);
      cloud.lastSyncedHashes.countdowns = hashSectionPayload('countdowns', { items: clean });
      return true;
    }

    if (section === 'focus') {
      if (typeof payload !== 'object') return false;
      const clean = hydrateFocus(payload);
      localAdapter.write(STORAGE_KEYS.FOCUS, clean);
      cloud.lastSyncedHashes.focus = hashSectionPayload('focus', clean);
      return true;
    }

    if (section === 'settings') {
      if (typeof payload !== 'object') return false;
      const clean = hydratePrefs(payload);
      localAdapter.write(STORAGE_KEYS.PREFS, clean);
      cloud.lastSyncedHashes.settings = hashSectionPayload('settings', clean);
      return true;
    }

    return false;
  }

  function markSyncSuccess() {
    cloud.lastSyncedAt = nowISO();
    localAdapter.write(STORAGE_KEYS.LAST_SYNC_AT, cloud.lastSyncedAt);
    setCloudStatus('synced', null);
  }

  /**
   * Умная отправка разделов в public.planner_data через upsert (user_id, section):
   * - Сравнивает FNV-1a хэш данных, чтобы не слать дубликаты при неизменённом состоянии.
   * - Отслеживает ревизии (sectionVersions), чтобы правки во время полёта запроса никогда не терялись.
   */
  async function pushSectionsToCloud(sections, options) {
    if (!cloud.client || !cloud.user) return false;
    const opts = options || {};
    const list = Array.from(new Set(sections)).filter(function (s) {
      return CLOUD_SECTIONS.includes(s);
    });
    if (list.length === 0) return true;

    if (!isNavigatorOnline()) {
      list.forEach(function (s) { cloud.pendingSections.add(s); });
      persistPendingSections();
      setCloudStatus('offline', 'Нет подключения к интернету');
      return false;
    }

    const ts = nowISO();
    const rows = [];
    const sentVersions = {};
    const sentHashes = {};
    const unchangedSections = [];

    list.forEach(function (section) {
      const payload = buildSectionPayload(section);
      const hash = hashSectionPayload(section, payload);
      if (!opts.force && cloud.lastSyncedHashes[section] && cloud.lastSyncedHashes[section] === hash) {
        unchangedSections.push(section);
        return;
      }
      sentVersions[section] = cloud.sectionVersions[section] || 0;
      sentHashes[section] = hash;
      rows.push({
        user_id: cloud.user.id,
        section: section,
        payload: payload,
        updated_at: ts
      });
    });

    unchangedSections.forEach(function (s) {
      cloud.pendingSections.delete(s);
    });

    if (rows.length === 0) {
      persistPendingSections();
      setCloudStatus('synced', null);
      return true;
    }

    setCloudStatus('syncing', null);

    try {
      const res = await cloud.client
        .from(CLOUD_TABLE)
        .upsert(rows, { onConflict: 'user_id,section' });

      if (res.error) {
        throw res.error;
      }

      let hasNewerInFlightEdits = false;
      rows.forEach(function (row) {
        const s = row.section;
        if ((cloud.sectionVersions[s] || 0) === sentVersions[s]) {
          cloud.pendingSections.delete(s);
          cloud.lastSyncedHashes[s] = sentHashes[s];
        } else {
          // Пока запрос летел, пользователь успел сделать новую правку — оставляем в очереди!
          cloud.pendingSections.add(s);
          hasNewerInFlightEdits = true;
        }
      });

      persistPendingSections();
      if (hasNewerInFlightEdits) {
        if (cloud.debounceTimer) clearTimeout(cloud.debounceTimer);
        cloud.debounceTimer = setTimeout(function () {
          cloud.debounceTimer = null;
          const toSend = Array.from(cloud.pendingSections);
          if (toSend.length > 0) pushSectionsToCloud(toSend);
        }, SYNC_DEBOUNCE_MS);
      } else {
        markSyncSuccess();
      }
      return true;
    } catch (err) {
      console.warn('[PlannerStorage] Ошибка отправки в облако:', err);
      rows.forEach(function (row) { cloud.pendingSections.add(row.section); });
      persistPendingSections();
      setCloudStatus(isNavigatorOnline() ? 'error' : 'offline', (err && err.message) || 'Ошибка синхронизации');
      return false;
    }
  }

  function flushPendingCloudSync() {
    if (!cloud.client || !cloud.user || !isNavigatorOnline()) return;
    if (cloud.debounceTimer) {
      clearTimeout(cloud.debounceTimer);
      cloud.debounceTimer = null;
    }
    const toSend = Array.from(cloud.pendingSections);
    if (toSend.length > 0) {
      pushSectionsToCloud(toSend);
    }
  }

  function scheduleCloudPush(section) {
    if (!CLOUD_SECTIONS.includes(section)) return;
    cloud.sectionVersions[section] = (cloud.sectionVersions[section] || 0) + 1;
    if (!cloud.user || !cloud.client) return;

    cloud.pendingSections.add(section);
    persistPendingSections();

    if (!isNavigatorOnline()) {
      setCloudStatus('offline', 'Офлайн — изменения отправятся при появлении сети');
      return;
    }

    setCloudStatus('syncing', null);
    if (cloud.debounceTimer) clearTimeout(cloud.debounceTimer);
    cloud.debounceTimer = setTimeout(function () {
      cloud.debounceTimer = null;
      const toSend = Array.from(cloud.pendingSections);
      if (toSend.length > 0) {
        pushSectionsToCloud(toSend);
      }
    }, SYNC_DEBOUNCE_MS);
  }

  /**
   * Загрузка данных из Supabase.
   * - При первом входе (если в облаке пусто) автоматически выгружает локальные данные в облако.
   * - Если в облаке уже есть данные — применяет их в localStorage и уведомляет UI.
   */
  async function pullFromCloud(options) {
    const opts = options || {};
    if (!cloud.client || !cloud.user) return false;
    if (cloud.isPulling) return false;

    if (!isNavigatorOnline()) {
      setCloudStatus('offline', 'Нет подключения к интернету');
      return false;
    }

    cloud.isPulling = true;
    setCloudStatus('syncing', null);

    try {
      // Сначала отправим накопленные офлайн-изменения (если не запрошена первичная миграция)
      if (!opts.isInitialLogin && cloud.pendingSections.size > 0) {
        const flushed = await pushSectionsToCloud(Array.from(cloud.pendingSections));
        if (!flushed) {
          cloud.isPulling = false;
          return false;
        }
      }

      const res = await cloud.client
        .from(CLOUD_TABLE)
        .select('section, payload, updated_at')
        .eq('user_id', cloud.user.id);

      if (res.error) {
        throw res.error;
      }

      const rows = Array.isArray(res.data) ? res.data : [];

      if (rows.length === 0) {
        // Облако пустое — автоматически загружаем локальные данные в облако, чтобы ничего не пропало
        const hasAnyLocal = CLOUD_SECTIONS.some(hasLocalDataForSection);
        if (hasAnyLocal || opts.uploadIfEmpty) {
          cloud.isPulling = false;
          await pushSectionsToCloud(CLOUD_SECTIONS);
          return true;
        }
        markSyncSuccess();
        return true;
      }

      // В облаке уже есть данные — подтягиваем в localStorage
      const presentSections = new Set();
      let updatedAny = false;

      rows.forEach(function (row) {
        if (!row || !CLOUD_SECTIONS.includes(row.section)) return;
        presentSections.add(row.section);
        // Никогда не затираем раздел, если по нему есть неотправленные локальные правки
        if (cloud.pendingSections.has(row.section)) return;
        if (applyCloudRowToLocal(row.section, row.payload)) {
          updatedAny = true;
        }
      });

      // Если каких-то разделов ещё нет в облаке, но локально они есть — догрузим их
      const missingInCloud = CLOUD_SECTIONS.filter(function (s) {
        return !presentSections.has(s) && hasLocalDataForSection(s);
      });
      if (missingInCloud.length > 0) {
        cloud.isPulling = false;
        await pushSectionsToCloud(missingInCloud);
      } else {
        markSyncSuccess();
      }

      if (updatedAny) {
        emitChange('cloud', 'pull', { sections: Array.from(presentSections) });
      }
      return true;
    } catch (err) {
      console.warn('[PlannerStorage] Ошибка загрузки из облака:', err);
      setCloudStatus(isNavigatorOnline() ? 'error' : 'offline', (err && err.message) || 'Не удалось загрузить данные');
      return false;
    } finally {
      cloud.isPulling = false;
    }
  }

  const DEFAULT_YOOKASSA_RETURN_URL = 'https://kairusyp.github.io/kairo-app/';

  function resolveYooKassaReturnUrl(returnUrl) {
    const raw = typeof returnUrl === 'string' && returnUrl.trim()
      ? returnUrl.trim()
      : (global.location && typeof global.location.origin === 'string' ? global.location.origin.trim() : '');
    if (!/^https:\/\//i.test(raw)) {
      return DEFAULT_YOOKASSA_RETURN_URL;
    }
    if (/^https:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]|(?:[^/?#]+\.)?local|(?:[^/?#]+\.)?netlify\.app|(?:[^/?#]+\.)?workers\.dev)(:\d+)?(\/|$|\?|#)/i.test(raw)) {
      return DEFAULT_YOOKASSA_RETURN_URL;
    }
    return raw;
  }

  function evaluateSubscriptionActive(row, nowMs) {
    if (!row || typeof row !== 'object') return false;
    if (row.is_pro !== true) return false;
    if (row.expires_at === null || row.expires_at === undefined || row.expires_at === '') {
      return true;
    }
    const expiresMs = new Date(row.expires_at).getTime();
    const refNow = Number.isFinite(nowMs) ? nowMs : Date.now();
    return Number.isFinite(expiresMs) && expiresMs > refNow;
  }

  function applySubscriptionRowToLocal(row) {
    cloud.subscription = row && typeof row === 'object' ? Object.assign({}, row) : null;
    cloud.subscriptionLoaded = true;

    const prevPrefs = PlannerStorage.getPrefs();
    const wasActive = PlannerStorage.isProActive(prevPrefs);
    const subActive = evaluateSubscriptionActive(cloud.subscription);
    let changed = false;

    if (subActive) {
      const nextUntil = sanitizeIsoDate(cloud.subscription.expires_at);
      const rawPlan = String(cloud.subscription.plan || '').trim().toLowerCase();
      const nextPlan = ['month', 'year', 'lifetime'].includes(rawPlan)
        ? rawPlan
        : (nextUntil === null ? 'lifetime' : (prevPrefs.pro_plan || null));
      const grantPatron = nextPlan === 'lifetime' || cloud.subscription.is_patron === true;
      const nextPrefs = hydratePrefs(Object.assign({}, prevPrefs, {
        is_pro: true,
        pro_until: nextUntil,
        pro_plan: nextPlan,
        pro_source: 'subscription',
        is_patron: grantPatron ? true : prevPrefs.is_patron
      }));

      changed = (
        prevPrefs.is_pro !== nextPrefs.is_pro ||
        prevPrefs.pro_until !== nextPrefs.pro_until ||
        prevPrefs.pro_plan !== nextPrefs.pro_plan ||
        prevPrefs.is_patron !== nextPrefs.is_patron
      );
      localAdapter.write(STORAGE_KEYS.PREFS, nextPrefs);

      if (grantPatron) {
        const curFocus = PlannerStorage.getFocusData();
        if (!curFocus.ownedCandles.includes('patron_gold')) {
          const updatedFocus = Object.assign({}, curFocus, {
            ownedCandles: curFocus.ownedCandles.concat(['patron_gold']),
            updatedAt: nowISO()
          });
          localAdapter.write(STORAGE_KEYS.FOCUS, updatedFocus);
          changed = true;
        }
      }
    } else if (cloud.subscription) {
      // В таблице user_subscriptions есть строка, но подписка неактивна / истекла.
      // Не затираем отдельно активированный рабочий промокод, если источник был 'promo'.
      const hasActivePromo = prevPrefs.pro_source === 'promo' && PlannerStorage.isProActive(prevPrefs);
      if (!hasActivePromo) {
        const nextUntil = sanitizeIsoDate(cloud.subscription.expires_at);
        const rawPlan = String(cloud.subscription.plan || '').trim().toLowerCase();
        const nextPlan = ['month', 'year', 'lifetime'].includes(rawPlan) ? rawPlan : null;
        const nextPrefs = hydratePrefs(Object.assign({}, prevPrefs, {
          is_pro: false,
          pro_until: nextUntil,
          pro_plan: nextPlan,
          pro_source: 'subscription'
        }));
        changed = (
          prevPrefs.is_pro !== nextPrefs.is_pro ||
          prevPrefs.pro_until !== nextPrefs.pro_until ||
          prevPrefs.pro_plan !== nextPrefs.pro_plan
        );
        localAdapter.write(STORAGE_KEYS.PREFS, nextPrefs);
      }
    }

    const isNowActive = PlannerStorage.isProActive();
    const justActivated = !wasActive && isNowActive;
    emitChange('subscription', 'updated', {
      active: isNowActive,
      justActivated: justActivated,
      changed: changed,
      row: cloud.subscription
    });
    if (changed || justActivated) {
      emitChange('cloud', 'subscription', { section: 'settings', active: isNowActive });
    }
    return {
      ok: true,
      active: isNowActive,
      justActivated: justActivated,
      changed: changed,
      row: cloud.subscription
    };
  }

  async function fetchUserSubscription() {
    if (!cloud.client || !cloud.user) {
      return { ok: false, active: PlannerStorage.isProActive(), justActivated: false, row: cloud.subscription };
    }
    if (!isNavigatorOnline()) {
      return { ok: false, offline: true, active: PlannerStorage.isProActive(), justActivated: false, row: cloud.subscription };
    }
    try {
      const res = await cloud.client
        .from(SUBSCRIPTIONS_TABLE)
        .select('*')
        .eq('user_id', cloud.user.id)
        .maybeSingle();

      if (res.error) {
        console.warn('[PlannerStorage] Ошибка проверки user_subscriptions:', res.error);
        return {
          ok: false,
          error: res.error.message || 'Не удалось проверить статус подписки',
          active: PlannerStorage.isProActive(),
          justActivated: false,
          row: cloud.subscription
        };
      }
      return applySubscriptionRowToLocal(res.data || null);
    } catch (err) {
      console.warn('[PlannerStorage] Исключение при проверке user_subscriptions:', err);
      return {
        ok: false,
        error: (err && err.message) || 'Не удалось проверить статус подписки',
        active: PlannerStorage.isProActive(),
        justActivated: false,
        row: cloud.subscription
      };
    }
  }

  function unsubscribeRealtime() {
    if (cloud.realtimeChannel && cloud.client) {
      try {
        cloud.client.removeChannel(cloud.realtimeChannel);
      } catch (err) {
        // ignore
      }
    }
    cloud.realtimeChannel = null;
  }

  function subscribeRealtime(userId) {
    unsubscribeRealtime();
    if (!cloud.client || !userId) return;

    try {
      cloud.realtimeChannel = cloud.client
        .channel('planner-data-' + userId)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: CLOUD_TABLE,
            filter: 'user_id=eq.' + userId
          },
          function (change) {
            const row = change && change.new;
            if (!row || !CLOUD_SECTIONS.includes(row.section)) return;
            // Пропускаем собственные события из этой же вкладки
            if (row.payload && row.payload.deviceId === DEVICE_ID) return;
            // Если по этому разделу висит локальная неотправленная правка — не затираем её
            if (cloud.pendingSections.has(row.section)) return;

            if (applyCloudRowToLocal(row.section, row.payload)) {
              cloud.lastSyncedAt = nowISO();
              localAdapter.write(STORAGE_KEYS.LAST_SYNC_AT, cloud.lastSyncedAt);
              setCloudStatus('synced', null);
              emitChange('cloud', 'realtime', { section: row.section });
            }
          }
        )
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: SUBSCRIPTIONS_TABLE,
            filter: 'user_id=eq.' + userId
          },
          function (change) {
            const subRow = change && (change.new || null);
            if (change && change.eventType === 'DELETE') {
              applySubscriptionRowToLocal({ is_pro: false, expires_at: null, plan: null });
            } else if (subRow) {
              applySubscriptionRowToLocal(subRow);
            }
          }
        )
        .subscribe();
    } catch (err) {
      console.warn('[PlannerStorage] Не удалось подключить Realtime:', err);
    }
  }

  function handleUserSession(session, isInitialLogin) {
    const nextUser = session && session.user ? session.user : null;
    const prevUserId = cloud.user ? cloud.user.id : null;
    const nextUserId = nextUser ? nextUser.id : null;

    cloud.user = nextUser;

    if (!nextUser) {
      unsubscribeRealtime();
      cloud.subscription = null;
      cloud.subscriptionLoaded = false;
      const curPrefs = PlannerStorage.getPrefs();
      if (curPrefs.pro_source === 'subscription') {
        localAdapter.write(STORAGE_KEYS.PREFS, hydratePrefs(Object.assign({}, curPrefs, {
          is_pro: false,
          pro_until: null,
          pro_plan: null,
          pro_source: null
        })));
        emitChange('subscription', 'signed_out', { active: false, row: null });
      }
      if (cloud.debounceTimer) {
        clearTimeout(cloud.debounceTimer);
        cloud.debounceTimer = null;
      }
      cloud.pendingSections.clear();
      persistPendingSections();
      setCloudStatus('local', null);
      return;
    }

    if (prevUserId !== nextUserId) {
      subscribeRealtime(nextUser.id);
      pullFromCloud({ isInitialLogin: Boolean(isInitialLogin), uploadIfEmpty: true });
      fetchUserSubscription();
    } else {
      fetchUserSubscription();
      emitSyncState();
    }
  }

  function initCloudSync() {
    if (cloud.initialized) return;
    cloud.initialized = true;

    if (!global.supabase || typeof global.supabase.createClient !== 'function') {
      setCloudStatus('local', null);
      return;
    }

    try {
      cloud.client = global.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      });
    } catch (err) {
      console.warn('[PlannerStorage] Ошибка инициализации Supabase:', err);
      setCloudStatus('local', null);
      return;
    }

    // Проверяем активную сессию при старте
    cloud.client.auth.getSession().then(function (res) {
      const session = res && res.data ? res.data.session : null;
      handleUserSession(session, true);
    }).catch(function () {
      setCloudStatus(isNavigatorOnline() ? 'local' : 'offline', null);
    });

    // Подписка на события авторизации
    cloud.client.auth.onAuthStateChange(function (event, session) {
      if (event === 'SIGNED_IN') {
        handleUserSession(session, true);
      } else if (event === 'SIGNED_OUT') {
        handleUserSession(null, false);
      } else if (event === 'TOKEN_REFRESHED' && session) {
        cloud.user = session.user;
        emitSyncState();
      }
    });

    // При сворачивании/закрытии вкладки сразу отправляем отложенный батч, а при возврате — подтягиваем свежие данные и подписку
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', function () {
        if (!cloud.user) return;
        if (document.visibilityState === 'hidden') {
          flushPendingCloudSync();
        } else if (document.visibilityState === 'visible') {
          pullFromCloud({ force: false });
          fetchUserSubscription();
        }
      });
    }

    if (typeof global.addEventListener === 'function') {
      global.addEventListener('focus', function () {
        if (cloud.user) {
          fetchUserSubscription();
        }
      });
      global.addEventListener('pagehide', function () {
        flushPendingCloudSync();
      });
    }

    // Автоматическая синхронизация при восстановлении интернета
    if (typeof global.addEventListener === 'function') {
      global.addEventListener('online', function () {
        if (cloud.user) {
          pullFromCloud({ force: false });
          fetchUserSubscription();
        } else {
          setCloudStatus('local', null);
        }
      });
      global.addEventListener('offline', function () {
        if (cloud.user) {
          setCloudStatus('offline', 'Нет подключения к интернету');
        }
      });
    }
  }

  // ==================== ПУБЛИЧНЫЙ API PlannerStorage ====================

  const PlannerStorage = {
    subscribe(listener) {
      if (typeof listener === 'function') {
        listeners.add(listener);
      }
      return function unsubscribe() {
        listeners.delete(listener);
      };
    },

    subscribeSync(listener) {
      if (typeof listener === 'function') {
        syncListeners.add(listener);
        try {
          listener(getSyncSnapshotState());
        } catch (err) {
          console.error('[PlannerStorage] Ошибка подписчика синхронизации:', err);
        }
      }
      return function unsubscribe() {
        syncListeners.delete(listener);
      };
    },

    initCloud: initCloudSync,

    getSyncState: getSyncSnapshotState,

    async signIn(email, password) {
      if (!cloud.client) {
        return { ok: false, error: 'Модуль облачной синхронизации недоступен (нет подключения к сети).' };
      }
      try {
        const res = await cloud.client.auth.signInWithPassword({
          email: String(email || '').trim(),
          password: String(password || '')
        });
        if (res.error) {
          return { ok: false, error: translateAuthError(res.error) };
        }
        handleUserSession(res.data.session, true);
        return { ok: true, user: res.data.user };
      } catch (err) {
        return { ok: false, error: translateAuthError(err) };
      }
    },

    async signUp(email, password) {
      if (!cloud.client) {
        return { ok: false, error: 'Модуль облачной синхронизации недоступен (нет подключения к сети).' };
      }
      try {
        const res = await cloud.client.auth.signUp({
          email: String(email || '').trim(),
          password: String(password || '')
        });
        if (res.error) {
          return { ok: false, error: translateAuthError(res.error) };
        }
        if (res.data && res.data.session) {
          handleUserSession(res.data.session, true);
          return { ok: true, needsConfirmation: false, user: res.data.user };
        }
        return { ok: true, needsConfirmation: true, user: res.data ? res.data.user : null };
      } catch (err) {
        return { ok: false, error: translateAuthError(err) };
      }
    },

    async signOut() {
      if (!cloud.client) {
        handleUserSession(null, false);
        return { ok: true };
      }
      try {
        // Попробуем доотправить несохранённые правки перед выходом
        if (cloud.user && cloud.pendingSections.size > 0 && isNavigatorOnline()) {
          await pushSectionsToCloud(Array.from(cloud.pendingSections));
        }
        await cloud.client.auth.signOut();
        handleUserSession(null, false);
        return { ok: true };
      } catch (err) {
        handleUserSession(null, false);
        return { ok: false, error: translateAuthError(err) };
      }
    },

    async syncNow() {
      if (!cloud.client || !cloud.user) return false;
      if (cloud.debounceTimer) {
        clearTimeout(cloud.debounceTimer);
        cloud.debounceTimer = null;
      }
      if (cloud.pendingSections.size > 0) {
        const pushed = await pushSectionsToCloud(Array.from(cloud.pendingSections));
        if (!pushed) return false;
      }
      const pulled = await pullFromCloud({ force: true, uploadIfEmpty: true });
      await fetchUserSubscription();
      return pulled;
    },

    isSignedIn() {
      return Boolean(cloud.user);
    },

    getCurrentUser() {
      return cloud.user || null;
    },

    evaluateSubscriptionActive(row, nowMs) {
      return evaluateSubscriptionActive(row, nowMs);
    },

    applySubscriptionRow(row) {
      return applySubscriptionRowToLocal(row);
    },

    refreshUserSubscription() {
      return fetchUserSubscription();
    },

    getCachedSubscription() {
      return cloud.subscription;
    },

    resolveYooKassaReturnUrl(returnUrl) {
      return resolveYooKassaReturnUrl(returnUrl);
    },

    async createYooKassaCheckout(plan, returnUrl) {
      const normalizedPlan = String(plan || '').trim().toLowerCase();
      if (!VALID_CHECKOUT_PLANS.includes(normalizedPlan)) {
        return { ok: false, error: 'Неподдерживаемый тариф: ' + normalizedPlan };
      }
      if (!cloud.client) {
        return { ok: false, error: 'Нет подключения к серверу оплаты. Проверьте интернет.' };
      }
      if (!isNavigatorOnline()) {
        return { ok: false, error: 'Нет подключения к интернету' };
      }

      let activeUser = cloud.user;
      if (!activeUser && cloud.client.auth && typeof cloud.client.auth.getSession === 'function') {
        try {
          const sessRes = await cloud.client.auth.getSession();
          const sess = sessRes && sessRes.data ? sessRes.data.session : null;
          if (sess && sess.user) {
            cloud.user = sess.user;
            activeUser = sess.user;
          }
        } catch (err) {}
      }

      if (!activeUser) {
        return {
          ok: false,
          requiresAuth: true,
          error: 'Для оформления Kairo Pro войдите в аккаунт'
        };
      }

      const resolvedReturnUrl = resolveYooKassaReturnUrl(returnUrl);

      try {
        const res = await cloud.client.functions.invoke(YOOKASSA_FUNCTION_NAME, {
          body: {
            plan: normalizedPlan,
            return_url: resolvedReturnUrl
          }
        });

        if (res && res.error) {
          let errMsg = res.error.message || 'Не удалось создать платёж';
          if (res.error.context && typeof res.error.context.json === 'function') {
            try {
              const ctxBody = await res.error.context.json();
              if (ctxBody && (ctxBody.error || ctxBody.message)) {
                errMsg = String(ctxBody.error || ctxBody.message);
              }
            } catch (parseErr) {}
          }
          return { ok: false, error: errMsg };
        }

        let payload = res ? res.data : null;
        if (typeof payload === 'string') {
          try {
            payload = JSON.parse(payload);
          } catch (e) {}
        }

        const confirmationUrl = payload && (
          payload.confirmation_url ||
          payload.confirmationUrl ||
          (payload.confirmation && payload.confirmation.confirmation_url)
        );

        if (typeof confirmationUrl !== 'string' || !/^https?:\/\//i.test(confirmationUrl)) {
          return {
            ok: false,
            error: (payload && (payload.error || payload.message)) || 'Сервер не вернул ссылку на оплату'
          };
        }

        return {
          ok: true,
          plan: normalizedPlan,
          confirmation_url: confirmationUrl,
          payment_id: (payload && (payload.payment_id || payload.id)) || null
        };
      } catch (err) {
        return {
          ok: false,
          error: (err && err.message) || 'Ошибка при создании платежа ЮKassa'
        };
      }
    },

    // ==================== ЗАДАЧИ ====================

    getTasks() {
      const items = localAdapter.read(STORAGE_KEYS.TASKS, []);
      return Array.isArray(items) ? items.filter(isPlainObject).map(hydrateTask) : [];
    },

    getTaskById(id) {
      return this.getTasks().find(function (t) { return t.id === id; }) || null;
    },

    getTasksByDate(dateKey) {
      return this.getTasks().filter(function (t) { return t.date === dateKey; });
    },

    getTasksInRange(startDateKey, endDateKey) {
      return this.getTasks().filter(function (t) {
        return t.date >= startDateKey && t.date <= endDateKey;
      });
    },

    saveTask(taskInput) {
      const tasks = this.getTasks();
      const idx = taskInput.id
        ? tasks.findIndex(function (t) { return t.id === taskInput.id; })
        : -1;

      const existing = idx >= 0 ? tasks[idx] : null;
      const saved = normalizeTask(taskInput, existing);

      if (idx >= 0) {
        tasks[idx] = saved;
      } else {
        tasks.push(saved);
      }

      localAdapter.write(STORAGE_KEYS.TASKS, tasks);
      emitChange('task', existing ? 'update' : 'create', saved);
      scheduleCloudPush('tasks');
      return saved;
    },

    toggleTaskCompleted(id, occurrenceDate) {
      const tasks = this.getTasks();
      const idx = tasks.findIndex(function (t) { return t.id === id; });
      if (idx < 0) return null;

      const current = tasks[idx];
      let updated;

      if (current.repeat && current.repeat !== 'none' && occurrenceDate) {
        const set = new Set(sanitizeDateArray(current.completedDates));
        const nextStatuses = Object.assign({}, sanitizeDateStatuses(current.dateStatuses));
        if (set.has(occurrenceDate)) {
          set.delete(occurrenceDate);
        } else {
          set.add(occurrenceDate);
          delete nextStatuses[occurrenceDate];
        }
        updated = Object.assign({}, current, {
          completedDates: Array.from(set).sort(),
          dateStatuses: nextStatuses,
          updatedAt: nowISO()
        });
      } else {
        const nextCompleted = !current.completed;
        updated = Object.assign({}, current, {
          completed: nextCompleted,
          status: nextCompleted ? 'active' : current.status,
          rescheduledTo: nextCompleted ? null : current.rescheduledTo,
          updatedAt: nowISO()
        });
      }

      tasks[idx] = updated;
      localAdapter.write(STORAGE_KEYS.TASKS, tasks);
      emitChange('task', 'update', updated);
      scheduleCloudPush('tasks');
      return updated;
    },

    /**
     * Переключение статуса «Отменилось» (cancelled <-> active).
     * Для повторяющихся задач статус хранится отдельно по дате в `dateStatuses`.
     */
    toggleTaskCancelled(id, occurrenceDate) {
      const tasks = this.getTasks();
      const idx = tasks.findIndex(function (t) { return t.id === id; });
      if (idx < 0) return null;

      const current = tasks[idx];
      let updated;

      if (current.repeat && current.repeat !== 'none' && occurrenceDate) {
        const nextStatuses = Object.assign({}, sanitizeDateStatuses(current.dateStatuses));
        const isAlreadyCancelled = nextStatuses[occurrenceDate] && nextStatuses[occurrenceDate].status === 'cancelled';
        const nextCompleted = new Set(sanitizeDateArray(current.completedDates));

        if (isAlreadyCancelled) {
          delete nextStatuses[occurrenceDate];
        } else {
          nextStatuses[occurrenceDate] = { status: 'cancelled' };
          nextCompleted.delete(occurrenceDate);
        }

        updated = Object.assign({}, current, {
          dateStatuses: nextStatuses,
          completedDates: Array.from(nextCompleted).sort(),
          updatedAt: nowISO()
        });
      } else {
        const isAlreadyCancelled = current.status === 'cancelled';
        updated = Object.assign({}, current, {
          status: isAlreadyCancelled ? 'active' : 'cancelled',
          rescheduledTo: null,
          completed: isAlreadyCancelled ? current.completed : false,
          updatedAt: nowISO()
        });
      }

      tasks[idx] = updated;
      localAdapter.write(STORAGE_KEYS.TASKS, tasks);
      emitChange('task', 'update', updated);
      scheduleCloudPush('tasks');
      return updated;
    },

    /**
     * Возвращает отменённую или перенесённую задачу в обычное активное состояние.
     */
    restoreTaskStatus(id, occurrenceDate) {
      const tasks = this.getTasks();
      const idx = tasks.findIndex(function (t) { return t.id === id; });
      if (idx < 0) return null;

      const current = tasks[idx];
      let updated;

      if (current.repeat && current.repeat !== 'none' && occurrenceDate) {
        const nextStatuses = Object.assign({}, sanitizeDateStatuses(current.dateStatuses));
        delete nextStatuses[occurrenceDate];
        updated = Object.assign({}, current, {
          dateStatuses: nextStatuses,
          updatedAt: nowISO()
        });
      } else {
        updated = Object.assign({}, current, {
          status: 'active',
          rescheduledTo: null,
          updatedAt: nowISO()
        });
      }

      tasks[idx] = updated;
      localAdapter.write(STORAGE_KEYS.TASKS, tasks);
      emitChange('task', 'update', updated);
      scheduleCloudPush('tasks');
      return updated;
    },

    /**
     * Перенос задачи на новую дату/время:
     * 1) Исходная запись (или конкретная дата повтора) остаётся на месте со статусом 'rescheduled' и ссылкой `rescheduledTo`.
     * 2) На новом дне создаётся обычная полноценная активная задача со всеми параметрами.
     * Обе записи сохраняются и синхронизируются с Supabase за один проход.
     */
    rescheduleTask(id, occurrenceDate, target) {
      const tasks = this.getTasks();
      const idx = tasks.findIndex(function (t) { return t.id === id; });
      if (idx < 0 || !target || !target.date) return null;

      const current = tasks[idx];
      const hasTime = Boolean(target.hasTime);
      const targetMeta = {
        date: String(target.date),
        hasTime: hasTime,
        startTime: hasTime && target.startTime ? String(target.startTime) : null,
        endTime: hasTime && target.endTime ? String(target.endTime) : null
      };

      const ts = nowISO();
      let updatedOriginal;

      if (current.repeat && current.repeat !== 'none' && occurrenceDate) {
        const nextStatuses = Object.assign({}, sanitizeDateStatuses(current.dateStatuses));
        nextStatuses[occurrenceDate] = {
          status: 'rescheduled',
          rescheduledTo: targetMeta
        };
        const nextCompleted = new Set(sanitizeDateArray(current.completedDates));
        nextCompleted.delete(occurrenceDate);

        updatedOriginal = Object.assign({}, current, {
          dateStatuses: nextStatuses,
          completedDates: Array.from(nextCompleted).sort(),
          updatedAt: ts
        });
      } else {
        updatedOriginal = Object.assign({}, current, {
          status: 'rescheduled',
          rescheduledTo: targetMeta,
          completed: false,
          updatedAt: ts
        });
      }

      const copiedSubtasks = sanitizeSubtasks(current.subtasks).map(function (st) {
        return {
          id: generateId(),
          title: st.title,
          completed: Boolean(st.completed)
        };
      });

      const newTask = normalizeTask({
        title: current.title,
        date: targetMeta.date,
        hasTime: targetMeta.hasTime,
        startTime: targetMeta.startTime,
        endTime: targetMeta.endTime,
        color: current.color,
        priority: current.priority,
        repeat: 'none',
        repeatDays: null,
        repeatInterval: 1,
        repeatEndDate: null,
        reminder: sanitizeReminder(current.reminder, 'none'),
        status: 'active',
        subtasks: copiedSubtasks,
        completed: false
      }, null);

      tasks[idx] = updatedOriginal;
      tasks.push(newTask);

      localAdapter.write(STORAGE_KEYS.TASKS, tasks);
      emitChange('task', 'reschedule', { original: updatedOriginal, created: newTask });
      scheduleCloudPush('tasks');

      return { original: updatedOriginal, created: newTask };
    },

    setTaskCompletedOnDate(id, occurrenceDate, isCompleted) {
      const tasks = this.getTasks();
      const idx = tasks.findIndex(function (t) { return t.id === id; });
      if (idx < 0) return null;

      const current = tasks[idx];
      let updated;

      if (current.repeat && current.repeat !== 'none' && occurrenceDate) {
        const set = new Set(sanitizeDateArray(current.completedDates));
        if (isCompleted) {
          set.add(occurrenceDate);
        } else {
          set.delete(occurrenceDate);
        }
        updated = Object.assign({}, current, {
          completedDates: Array.from(set).sort(),
          updatedAt: nowISO()
        });
      } else {
        updated = Object.assign({}, current, {
          completed: Boolean(isCompleted),
          updatedAt: nowISO()
        });
      }

      tasks[idx] = updated;
      localAdapter.write(STORAGE_KEYS.TASKS, tasks);
      emitChange('task', 'update', updated);
      scheduleCloudPush('tasks');
      return updated;
    },

    deleteTask(id) {
      const tasks = this.getTasks();
      const nextTasks = tasks.filter(function (t) { return t.id !== id; });
      if (nextTasks.length === tasks.length) return false;

      localAdapter.write(STORAGE_KEYS.TASKS, nextTasks);
      // Очищаем привязанные минуты фокуса удалённой задачи, чтобы JSON не раздувался
      const rawFocus = localAdapter.read(STORAGE_KEYS.FOCUS, null);
      if (rawFocus && isPlainObject(rawFocus.taskMinutes) && rawFocus.taskMinutes[id]) {
        const nextTaskMins = Object.assign({}, rawFocus.taskMinutes);
        delete nextTaskMins[id];
        localAdapter.write(STORAGE_KEYS.FOCUS, Object.assign({}, rawFocus, { taskMinutes: nextTaskMins }));
      }
      recordTombstone('task', id);
      emitChange('task', 'delete', { id: id });
      scheduleCloudPush('tasks');
      return true;
    },

    /**
     * Мгновенно переключает статус отдельной подзадачи (без изменения статуса основной задачи),
     * сохраняет в localStorage и отправляет в Supabase.
     */
    toggleTaskSubtask(taskId, subtaskId) {
      const tasks = this.getTasks();
      const idx = tasks.findIndex(function (t) { return t.id === taskId; });
      if (idx < 0) return null;

      const current = tasks[idx];
      const list = sanitizeSubtasks(current.subtasks);
      let toggledSubtask = null;

      const nextList = list.map(function (st) {
        if (st.id === subtaskId) {
          toggledSubtask = {
            id: st.id,
            title: st.title,
            completed: !st.completed
          };
          return toggledSubtask;
        }
        return st;
      });

      if (!toggledSubtask) return null;

      const updated = Object.assign({}, current, {
        subtasks: nextList,
        updatedAt: nowISO()
      });

      tasks[idx] = updated;
      localAdapter.write(STORAGE_KEYS.TASKS, tasks);
      emitChange('task', 'update', updated);
      scheduleCloudPush('tasks');
      return { task: updated, subtask: toggledSubtask };
    },

    /**
     * Добавляет подзадачу прямо в существующую задачу и синхронизирует с Supabase.
     */
    addTaskSubtask(taskId, title) {
      const cleanTitle = String(title || '').trim().slice(0, 140);
      if (!cleanTitle) return null;

      const tasks = this.getTasks();
      const idx = tasks.findIndex(function (t) { return t.id === taskId; });
      if (idx < 0) return null;

      const current = tasks[idx];
      const nextList = sanitizeSubtasks(current.subtasks);
      const created = {
        id: generateId(),
        title: cleanTitle,
        completed: false
      };
      nextList.push(created);

      const updated = Object.assign({}, current, {
        subtasks: nextList,
        updatedAt: nowISO()
      });

      tasks[idx] = updated;
      localAdapter.write(STORAGE_KEYS.TASKS, tasks);
      emitChange('task', 'update', updated);
      scheduleCloudPush('tasks');
      return { task: updated, subtask: created };
    },

    /**
     * Удаляет подзадачу из существующей задачи и синхронизирует с Supabase.
     */
    deleteTaskSubtask(taskId, subtaskId) {
      const tasks = this.getTasks();
      const idx = tasks.findIndex(function (t) { return t.id === taskId; });
      if (idx < 0) return null;

      const current = tasks[idx];
      const list = sanitizeSubtasks(current.subtasks);
      const nextList = list.filter(function (st) { return st.id !== subtaskId; });
      if (nextList.length === list.length) return null;

      const updated = Object.assign({}, current, {
        subtasks: nextList,
        updatedAt: nowISO()
      });

      tasks[idx] = updated;
      localAdapter.write(STORAGE_KEYS.TASKS, tasks);
      emitChange('task', 'update', updated);
      scheduleCloudPush('tasks');
      return updated;
    },

    // ==================== ПРИВЫЧКИ ====================

    getHabits() {
      const items = localAdapter.read(STORAGE_KEYS.HABITS, []);
      return Array.isArray(items) ? items.filter(isPlainObject).map(hydrateHabit) : [];
    },

    getHabitById(id) {
      return this.getHabits().find(function (h) { return h.id === id; }) || null;
    },

    saveHabit(habitInput) {
      const habits = this.getHabits();
      const idx = habitInput.id
        ? habits.findIndex(function (h) { return h.id === habitInput.id; })
        : -1;

      const existing = idx >= 0 ? habits[idx] : null;
      const saved = normalizeHabit(habitInput, existing);

      if (idx >= 0) {
        habits[idx] = saved;
      } else {
        habits.push(saved);
      }

      localAdapter.write(STORAGE_KEYS.HABITS, habits);
      emitChange('habit', existing ? 'update' : 'create', saved);
      scheduleCloudPush('habits');
      return saved;
    },

    toggleHabitDate(habitId, dateKey) {
      const habits = this.getHabits();
      const idx = habits.findIndex(function (h) { return h.id === habitId; });
      if (idx < 0) return null;

      const habit = habits[idx];
      const nextCompletions = Object.assign({}, habit.completions || {});
      if (nextCompletions[dateKey]) {
        delete nextCompletions[dateKey];
      } else {
        nextCompletions[dateKey] = true;
      }

      const updated = Object.assign({}, habit, {
        completions: nextCompletions,
        updatedAt: nowISO()
      });

      habits[idx] = updated;
      localAdapter.write(STORAGE_KEYS.HABITS, habits);
      emitChange('habit', 'update', updated);
      scheduleCloudPush('habits');
      return updated;
    },

    deleteHabit(id) {
      const habits = this.getHabits();
      const nextHabits = habits.filter(function (h) { return h.id !== id; });
      if (nextHabits.length === habits.length) return false;

      localAdapter.write(STORAGE_KEYS.HABITS, nextHabits);
      recordTombstone('habit', id);
      emitChange('habit', 'delete', { id: id });
      scheduleCloudPush('habits');
      return true;
    },

    // ==================== ФОКУС И КОЛЛЕКЦИЯ СВЕЧЕЙ ====================

    getFocusData() {
      const data = hydrateFocus(localAdapter.read(STORAGE_KEYS.FOCUS, null));
      const rawPrefs = localAdapter.read(STORAGE_KEYS.PREFS, null);
      if (rawPrefs) {
        const prefs = hydratePrefs(rawPrefs);
        const proActive = this.isProActive(prefs);
        if (proActive) {
          PRO_EXCLUSIVE_CANDLE_IDS.forEach(function (cid) {
            if (!data.ownedCandles.includes(cid)) {
              data.ownedCandles = data.ownedCandles.concat([cid]);
            }
          });
        }
        if (prefs.is_patron === true && !data.ownedCandles.includes('patron_gold')) {
          data.ownedCandles = data.ownedCandles.concat(['patron_gold']);
        }
      }
      return data;
    },

    saveFocusLastMinutes(minutes) {
      return this.saveFocusSettings({ focusMinutes: minutes });
    },

    saveFocusSettings(settings) {
      const s = settings || {};
      const current = this.getFocusData();
      const focusMin = s.focusMinutes !== undefined
        ? Math.max(30, Math.min(180, Math.round(Number(s.focusMinutes) || 30)))
        : current.lastMinutes;
      const breakMin = s.breakMinutes !== undefined
        ? Math.max(1, Math.min(60, Math.round(Number(s.breakMinutes) || 5)))
        : current.lastBreakMinutes;
      const cycles = s.cycles !== undefined
        ? Math.max(1, Math.min(8, Math.round(Number(s.cycles) || 1)))
        : current.lastCycles;

      const updated = Object.assign({}, current, {
        lastMinutes: focusMin,
        lastBreakMinutes: breakMin,
        lastCycles: cycles,
        updatedAt: nowISO()
      });
      localAdapter.write(STORAGE_KEYS.FOCUS, updated);
      emitChange('focus', 'update', updated);
      scheduleCloudPush('focus');
      return updated;
    },

    saveFocusCandle(candleId) {
      const current = this.getFocusData();
      const mapped = mapCandleId(candleId);
      if (!Array.isArray(current.ownedCandles) || !current.ownedCandles.includes(mapped)) {
        return current;
      }
      const updated = Object.assign({}, current, {
        selectedCandleId: mapped,
        updatedAt: nowISO()
      });
      localAdapter.write(STORAGE_KEYS.FOCUS, updated);
      emitChange('focus', 'update', updated);
      scheduleCloudPush('focus');
      return updated;
    },

    getCandlePrice(candleId) {
      const mapped = mapCandleId(candleId);
      return Number(CANDLE_PRICES[mapped] || 0);
    },

    isSecretCandle(candleId) {
      return SECRET_CANDLE_IDS.includes(mapCandleId(candleId));
    },

    getStopwatchPrice(swId) {
      const mapped = mapStopwatchId(swId);
      return Number(STOPWATCH_PRICES[mapped] || 0);
    },

    migrateFocusEconomyIfNeeded() {
      const current = this.getFocusData();
      if (current.focusCurrencyMigrated) {
        return { migrated: false, granted: 0, data: current };
      }
      const prefs = this.getPrefs();
      const granted = Math.max(
        0,
        Number(current.focusCurrency) || 0,
        Number(prefs.focusCurrency) || 0,
        Number(current.totalMinutes) || 0
      );
      const updated = Object.assign({}, current, {
        focusCurrency: granted,
        focusCurrencyMigrated: true,
        totalEarnedCurrency: Math.max(Number(current.totalEarnedCurrency) || 0, granted),
        updatedAt: nowISO()
      });
      localAdapter.write(STORAGE_KEYS.FOCUS, updated);
      if (prefs.focusCurrency !== granted) {
        const nextPrefs = hydratePrefs(Object.assign({}, prefs, { focusCurrency: granted }));
        localAdapter.write(STORAGE_KEYS.PREFS, nextPrefs);
        scheduleCloudPush('settings');
      }
      emitChange('focus', 'economy_migrated', { focus: updated, granted: granted });
      scheduleCloudPush('focus');
      return { migrated: true, granted: granted, data: updated };
    },

    purchaseFocusCandle(candleId) {
      const rawKey = String(candleId || '');
      if (!VALID_CANDLE_TIERS.includes(rawKey)) {
        return { ok: false, error: 'Неизвестная свеча' };
      }
      const current = this.getFocusData();
      if (current.ownedCandles.includes(rawKey)) {
        return { ok: false, error: 'Свеча уже в коллекции', data: current };
      }
      if (PATRON_CANDLE_IDS.includes(rawKey)) {
        return { ok: false, requiresPatron: true, error: 'Свеча «Меценат» открывается со статусом Меценат или Kairo Pro Навсегда', data: current };
      }
      if (PRO_EXCLUSIVE_CANDLE_IDS.includes(rawKey) && !this.isProActive()) {
        return { ok: false, requiresPro: true, error: 'Эта эксклюзивная свеча открывается с подпиской Kairo Pro', data: current };
      }
      if (SECRET_CANDLE_IDS.includes(rawKey)) {
        const unlocked = current.unlockedCandles && current.unlockedCandles[rawKey] && current.unlockedCandles[rawKey].unlocked;
        if (!unlocked) {
          return { ok: false, error: 'Сначала выполните скрытое достижение', data: current };
        }
      }
      const price = Number(CANDLE_PRICES[rawKey] || 0);
      if (current.focusCurrency < price) {
        return {
          ok: false,
          error: 'Недостаточно Искр фокуса',
          missing: price - current.focusCurrency,
          data: current
        };
      }
      const nextCurrency = current.focusCurrency - price;
      const nextOwned = current.ownedCandles.concat([rawKey]);
      const updated = Object.assign({}, current, {
        focusCurrency: nextCurrency,
        focusCurrencyMigrated: true,
        ownedCandles: nextOwned,
        selectedCandleId: rawKey,
        updatedAt: nowISO()
      });
      localAdapter.write(STORAGE_KEYS.FOCUS, updated);
      const prefs = this.getPrefs();
      localAdapter.write(STORAGE_KEYS.PREFS, hydratePrefs(Object.assign({}, prefs, { focusCurrency: nextCurrency })));
      emitChange('focus', 'candle_purchased', { focus: updated, candleId: rawKey, price: price });
      scheduleCloudPush('focus');
      scheduleCloudPush('settings');
      return { ok: true, candleId: rawKey, price: price, data: updated };
    },

    saveActiveStopwatch(swId) {
      const current = this.getFocusData();
      const mapped = mapStopwatchId(swId);
      if (!Array.isArray(current.ownedStopwatches) || !current.ownedStopwatches.includes(mapped)) {
        return current;
      }
      const updated = Object.assign({}, current, {
        activeStopwatchId: mapped,
        updatedAt: nowISO()
      });
      localAdapter.write(STORAGE_KEYS.FOCUS, updated);
      emitChange('focus', 'update', updated);
      scheduleCloudPush('focus');
      return updated;
    },

    purchaseStopwatch(swId) {
      const rawKey = String(swId || '');
      if (!VALID_STOPWATCH_TIERS.includes(rawKey)) {
        return { ok: false, error: 'Неизвестная модель секундомера' };
      }
      const current = this.getFocusData();
      if (current.ownedStopwatches.includes(rawKey)) {
        return { ok: false, error: 'Секундомер уже в коллекции', data: current };
      }
      const price = Number(STOPWATCH_PRICES[rawKey] || 0);
      if (current.focusCurrency < price) {
        return {
          ok: false,
          error: 'Недостаточно Искр фокуса',
          missing: price - current.focusCurrency,
          data: current
        };
      }
      const nextCurrency = current.focusCurrency - price;
      const nextOwned = current.ownedStopwatches.concat([rawKey]);
      const updated = Object.assign({}, current, {
        focusCurrency: nextCurrency,
        focusCurrencyMigrated: true,
        ownedStopwatches: nextOwned,
        activeStopwatchId: rawKey,
        updatedAt: nowISO()
      });
      localAdapter.write(STORAGE_KEYS.FOCUS, updated);
      const prefs = this.getPrefs();
      localAdapter.write(STORAGE_KEYS.PREFS, hydratePrefs(Object.assign({}, prefs, { focusCurrency: nextCurrency })));
      emitChange('focus', 'stopwatch_purchased', { focus: updated, stopwatchId: rawKey, price: price });
      scheduleCloudPush('focus');
      scheduleCloudPush('settings');
      return { ok: true, stopwatchId: rawKey, price: price, data: updated };
    },

    saveFocusMixer(partialMixer) {
      const current = this.getFocusData();
      const nextMixer = sanitizeSoundMixer(Object.assign({}, current.soundMixer, partialMixer));
      const updated = Object.assign({}, current, {
        soundMixer: nextMixer,
        updatedAt: nowISO()
      });
      localAdapter.write(STORAGE_KEYS.FOCUS, updated);
      emitChange('focus', 'update', updated);
      scheduleCloudPush('focus');
      return updated;
    },

    recordCompletedFocusSession(durationMinutes, candleId, meta) {
      const opts = meta && typeof meta === 'object' ? meta : {};
      const rawNum = Number(durationMinutes);
      const current = this.getFocusData();
      if (!Number.isFinite(rawNum) || rawNum < 1) {
        return { ok: false, skipped: true, data: current, earnedCurrency: 0, newlyUnlockedCandleId: null, newlyUnlockedCandleIds: [] };
      }
      const mins = Math.min(720, Math.floor(rawNum));
      const isStopwatch = opts.source === 'stopwatch';
      const source = isStopwatch ? 'stopwatch' : 'pomodoro';
      const nextUnlocked = Object.assign({}, current.unlockedCandles);
      const nextTaskMinutes = Object.assign({}, current.taskMinutes || {});
      const nowDate = opts.completedAt ? new Date(opts.completedAt) : new Date();
      const timestamp = nowDate.toISOString();
      const dateKey = opts.dateKey || (
        nowDate.getFullYear() + '-' +
        String(nowDate.getMonth() + 1).padStart(2, '0') + '-' +
        String(nowDate.getDate()).padStart(2, '0')
      );
      const burnedCandleId = isStopwatch ? null : mapCandleId(candleId || current.selectedCandleId || 'classic_wax');
      const usedStopwatchId = isStopwatch ? mapStopwatchId(opts.stopwatchId || current.activeStopwatchId || 'sw_classic') : null;
      const nextTotalMinutes = current.totalMinutes + mins;
      const nextXp = (current.xp || current.totalMinutes) + mins;
      const activePrefs = this.getPrefs();
      const boostActive = this.isSparkBoostActive(activePrefs);
      const earnedSparks = this.calculateFocusSparksReward(mins, boostActive);
      const nextCurrency = Math.min(9999999, (current.focusCurrency || 0) + earnedSparks);
      const nextTotalEarnedCurrency = Math.min(9999999, (current.totalEarnedCurrency || 0) + earnedSparks);

      if (opts.taskId) {
        const tid = String(opts.taskId);
        nextTaskMinutes[tid] = (Number(nextTaskMinutes[tid]) || 0) + mins;
      }

      const sessionEntry = {
        id: generateId(),
        dateKey: dateKey,
        status: 'completed',
        source: source,
        stopwatchId: usedStopwatchId,
        durationMinutes: mins,
        plannedMinutes: Math.max(mins, Math.min(720, Math.round(Number(opts.plannedMinutes) || mins))),
        candleTierId: burnedCandleId,
        taskId: opts.taskId ? String(opts.taskId) : null,
        taskTitle: opts.taskTitle ? String(opts.taskTitle).slice(0, 140) : null,
        endedAt: timestamp
      };

      const nextSessions = (current.sessions || []).concat([sessionEntry]).slice(-360);
      const newlyUnlockedIds = [];

      function unlockSecretIfNeeded(id) {
        if (!SECRET_CANDLE_IDS.includes(id)) return;
        if (!nextUnlocked[id]) {
          // Разблокировка секретной свечи открывает её в магазине, но не выдаёт бесплатно в ownedCandles
          nextUnlocked[id] = {
            unlocked: true,
            unlockedAt: timestamp,
            durationMinutes: mins
          };
          newlyUnlockedIds.push(id);
        }
      }

      // Секретные свечи за достижения (работают как для Помодоро, так и для Секундомера)
      const localHour = nowDate.getHours();
      const localMinsOfDay = localHour * 60 + nowDate.getMinutes();

      // «Ночная сова»: 00:00 – 05:00
      if (localHour >= 0 && localHour < 5) {
        unlockSecretIfNeeded('night_owl');
      }
      // «Ранняя пташка»: 05:00 – 08:30
      if (localMinsOfDay >= 300 && localMinsOfDay <= 510) {
        unlockSecretIfNeeded('early_bird');
      }
      // «Марафонец»: 4+ завершённые сессии за один день
      const completedTodayCount = nextSessions.filter(function (s) {
        return s.status === 'completed' && s.dateKey === dateKey;
      }).length;
      if (completedTodayCount >= 4) {
        unlockSecretIfNeeded('marathoner');
      }
      // «Неделя огня»: 7 дней подряд с хотя бы одной завершённой сессией
      if (hasSevenDayFocusStreak(nextSessions, dateKey)) {
        unlockSecretIfNeeded('week_of_fire');
      }

      const newlyUnlockedCandleId = newlyUnlockedIds.length > 0 ? newlyUnlockedIds[0] : null;

      const updated = Object.assign({}, current, {
        totalSessions: current.totalSessions + 1,
        totalMinutes: nextTotalMinutes,
        xp: nextXp,
        pomodoroMinutes: current.pomodoroMinutes + (isStopwatch ? 0 : mins),
        pomodoroSessions: current.pomodoroSessions + (isStopwatch ? 0 : 1),
        stopwatchMinutes: current.stopwatchMinutes + (isStopwatch ? mins : 0),
        stopwatchSessions: current.stopwatchSessions + (isStopwatch ? 1 : 0),
        focusCurrency: nextCurrency,
        focusCurrencyMigrated: true,
        totalEarnedCurrency: Math.max(nextTotalEarnedCurrency, nextCurrency),
        unlockedCandles: nextUnlocked,
        sessions: nextSessions,
        taskMinutes: nextTaskMinutes,
        updatedAt: timestamp
      });

      localAdapter.write(STORAGE_KEYS.FOCUS, updated);
      const prefs = this.getPrefs();
      if (prefs.focusCurrency !== nextCurrency) {
        localAdapter.write(STORAGE_KEYS.PREFS, hydratePrefs(Object.assign({}, prefs, { focusCurrency: nextCurrency })));
        scheduleCloudPush('settings');
      }
      emitChange('focus', 'session_complete', {
        focus: updated,
        session: sessionEntry,
        earnedCurrency: earnedSparks,
        boostApplied: boostActive,
        newlyUnlockedCandleId: newlyUnlockedCandleId,
        newlyUnlockedCandleIds: newlyUnlockedIds
      });
      scheduleCloudPush('focus');

      return {
        ok: true,
        data: updated,
        session: sessionEntry,
        earnedCurrency: earnedSparks,
        boostApplied: boostActive,
        newlyUnlockedCandleId: newlyUnlockedCandleId,
        newlyUnlockedCandleIds: newlyUnlockedIds
      };
    },

    /**
     * Записывает прерванную сессию (после ≥ 1 минуты работы) на «Полку света» как потухшую (XP и Искры не начисляются).
     */
    recordExtinguishedFocusSession(elapsedMinutes, plannedMinutes, candleId, meta) {
      const opts = meta && typeof meta === 'object' ? meta : {};
      const mins = Math.max(1, Math.min(720, Math.round(Number(elapsedMinutes) || 1)));
      const planned = Math.max(mins, Math.min(720, Math.round(Number(plannedMinutes) || mins)));
      const current = this.getFocusData();
      const nextTaskMinutes = Object.assign({}, current.taskMinutes || {});
      const timestamp = nowISO();

      if (opts.taskId) {
        const tid = String(opts.taskId);
        nextTaskMinutes[tid] = (Number(nextTaskMinutes[tid]) || 0) + mins;
      }

      const sessionEntry = {
        id: generateId(),
        dateKey: opts.dateKey || timestamp.slice(0, 10),
        status: 'extinguished',
        source: 'pomodoro',
        stopwatchId: null,
        durationMinutes: mins,
        plannedMinutes: planned,
        candleTierId: mapCandleId(candleId || current.selectedCandleId || 'classic_wax'),
        taskId: opts.taskId ? String(opts.taskId) : null,
        taskTitle: opts.taskTitle ? String(opts.taskTitle).slice(0, 140) : null,
        endedAt: timestamp
      };

      const nextSessions = (current.sessions || []).concat([sessionEntry]).slice(-360);

      const updated = Object.assign({}, current, {
        sessions: nextSessions,
        taskMinutes: nextTaskMinutes,
        updatedAt: timestamp
      });

      localAdapter.write(STORAGE_KEYS.FOCUS, updated);
      emitChange('focus', 'session_extinguished', {
        focus: updated,
        session: sessionEntry
      });
      scheduleCloudPush('focus');
      return { data: updated, session: sessionEntry };
    },

    // ==================== НАСТРОЙКИ UI ====================

    getPrefs() {
      return hydratePrefs(localAdapter.read(STORAGE_KEYS.PREFS, {}));
    },

    savePrefs(partialPrefs) {
      const next = hydratePrefs(Object.assign({}, this.getPrefs(), partialPrefs));
      localAdapter.write(STORAGE_KEYS.PREFS, next);
      scheduleCloudPush('settings');
      return next;
    },

    // ==================== ЦЕЛИ НА НЕДЕЛЮ И МЕСЯЦ ====================

    getGoals() {
      const raw = localAdapter.read(STORAGE_KEYS.GOALS, []);
      if (!Array.isArray(raw)) return [];
      return raw.filter(isPlainObject).map(hydrateGoal);
    },

    getGoalById(id) {
      return this.getGoals().find(function (g) { return g.id === id; }) || null;
    },

    saveGoal(input) {
      const goals = this.getGoals();
      const idx = input && input.id ? goals.findIndex(function (g) { return g.id === input.id; }) : -1;
      let saved;
      if (idx >= 0) {
        saved = normalizeGoal(input, goals[idx]);
        goals[idx] = saved;
      } else {
        saved = normalizeGoal(input || {}, null);
        goals.push(saved);
      }
      localAdapter.write(STORAGE_KEYS.GOALS, goals);
      emitChange('goal', idx >= 0 ? 'update' : 'create', saved);
      scheduleCloudPush('goals');
      return saved;
    },

    deleteGoal(id) {
      const goals = this.getGoals();
      const next = goals.filter(function (g) { return g.id !== id; });
      if (next.length === goals.length) return false;
      localAdapter.write(STORAGE_KEYS.GOALS, next);
      recordTombstone('goal', id);
      emitChange('goal', 'delete', { id: id });
      scheduleCloudPush('goals');
      return true;
    },

    toggleGoalCompleted(id) {
      const goals = this.getGoals();
      const idx = goals.findIndex(function (g) { return g.id === id; });
      if (idx < 0) return null;
      const current = goals[idx];
      const nextCompleted = !current.completed;
      const nextCurrentCount = current.mode === 'count'
        ? (nextCompleted ? current.targetCount : 0)
        : (nextCompleted ? 1 : 0);
      const updated = Object.assign({}, current, {
        completed: nextCompleted,
        currentCount: nextCurrentCount,
        updatedAt: nowISO()
      });
      goals[idx] = updated;
      localAdapter.write(STORAGE_KEYS.GOALS, goals);
      emitChange('goal', 'update', updated);
      scheduleCloudPush('goals');
      return updated;
    },

    stepGoalProgress(id, delta) {
      const goals = this.getGoals();
      const idx = goals.findIndex(function (g) { return g.id === id; });
      if (idx < 0) return null;
      const current = goals[idx];
      if (current.mode !== 'count') {
        return this.toggleGoalCompleted(id);
      }
      const nextCount = Math.max(0, Math.min(current.targetCount, (current.currentCount || 0) + (Math.round(Number(delta)) || 0)));
      const nextCompleted = nextCount >= current.targetCount;
      const updated = Object.assign({}, current, {
        currentCount: nextCount,
        completed: nextCompleted,
        updatedAt: nowISO()
      });
      goals[idx] = updated;
      localAdapter.write(STORAGE_KEYS.GOALS, goals);
      emitChange('goal', 'update', updated);
      scheduleCloudPush('goals');
      return updated;
    },

    // ==================== ОТСЧЁТЫ (COUNTDOWN) ====================

    getCountdowns() {
      const raw = localAdapter.read(STORAGE_KEYS.COUNTDOWNS, []);
      if (!Array.isArray(raw)) return [];
      return raw.filter(isPlainObject).map(hydrateCountdown);
    },

    getCountdownById(id) {
      return this.getCountdowns().find(function (c) { return c.id === id; }) || null;
    },

    saveCountdown(input) {
      const items = this.getCountdowns();
      const idx = input && input.id ? items.findIndex(function (c) { return c.id === input.id; }) : -1;
      const saved = normalizeCountdown(input || {}, idx >= 0 ? items[idx] : null);
      if (idx >= 0) {
        items[idx] = saved;
      } else {
        items.push(saved);
      }
      if (saved.pinned) {
        const ts = nowISO();
        for (let i = 0; i < items.length; i++) {
          if (items[i].id !== saved.id && items[i].pinned) {
            items[i] = Object.assign({}, items[i], { pinned: false, updatedAt: ts });
          }
        }
      }
      localAdapter.write(STORAGE_KEYS.COUNTDOWNS, items);
      emitChange('countdown', idx >= 0 ? 'update' : 'create', saved);
      scheduleCloudPush('countdowns');
      return saved;
    },

    toggleCountdownPinned(id) {
      const items = this.getCountdowns();
      const idx = items.findIndex(function (c) { return c.id === id; });
      if (idx < 0) return null;
      const nextPinned = !items[idx].pinned;
      const ts = nowISO();
      const nextItems = items.map(function (c) {
        if (c.id === id) {
          return Object.assign({}, c, { pinned: nextPinned, updatedAt: ts });
        }
        if (nextPinned && c.pinned) {
          return Object.assign({}, c, { pinned: false, updatedAt: ts });
        }
        return c;
      });
      localAdapter.write(STORAGE_KEYS.COUNTDOWNS, nextItems);
      const updated = nextItems[idx];
      emitChange('countdown', 'update', updated);
      scheduleCloudPush('countdowns');
      return updated;
    },

    repeatCountdownNextYear(id) {
      const items = this.getCountdowns();
      const idx = items.findIndex(function (c) { return c.id === id; });
      if (idx < 0) return null;
      const current = items[idx];
      const parts = String(current.targetDate || nowISO().slice(0, 10)).split('-').map(Number);
      const nextYear = (parts[0] || new Date().getFullYear()) + 1;
      const month = parts[1] || 1;
      const maxDay = new Date(nextYear, month, 0).getDate();
      const day = Math.min(parts[2] || 1, maxDay);
      const nextDate = String(nextYear).padStart(4, '0') + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0');

      const updated = Object.assign({}, current, {
        targetDate: nextDate,
        updatedAt: nowISO()
      });
      items[idx] = updated;
      localAdapter.write(STORAGE_KEYS.COUNTDOWNS, items);
      emitChange('countdown', 'update', updated);
      scheduleCloudPush('countdowns');
      return updated;
    },

    deleteCountdown(id) {
      const items = this.getCountdowns();
      const next = items.filter(function (c) { return c.id !== id; });
      if (next.length === items.length) return false;
      localAdapter.write(STORAGE_KEYS.COUNTDOWNS, next);
      recordTombstone('countdown', id);
      emitChange('countdown', 'delete', { id: id });
      scheduleCloudPush('countdowns');
      return true;
    },

    // ==================== ЭКСПОРТ / ИМПОРТ СНИМКА ====================

    exportSnapshot() {
      return {
        version: '1.2.0',
        exportedAt: nowISO(),
        tasks: this.getTasks(),
        habits: this.getHabits(),
        goals: this.getGoals(),
        countdowns: this.getCountdowns(),
        focus: this.getFocusData(),
        prefs: this.getPrefs(),
        tombstones: localAdapter.read(STORAGE_KEYS.TOMBSTONES, [])
      };
    },

    importSnapshot(snapshot) {
      if (!isPlainObject(snapshot)) {
        throw new Error('Файл не является корректной резервной копией Kairo.');
      }

      const hasTasks = Array.isArray(snapshot.tasks);
      const hasHabits = Array.isArray(snapshot.habits);
      const hasGoals = Array.isArray(snapshot.goals);
      const hasCountdowns = Array.isArray(snapshot.countdowns);
      const hasFocus = isPlainObject(snapshot.focus);
      const hasPrefs = isPlainObject(snapshot.prefs);

      if (!hasTasks && !hasHabits && !hasGoals && !hasCountdowns && !hasFocus && !hasPrefs) {
        throw new Error('В резервной копии не найдены разделы Kairo.');
      }

      let importedTasksCount = 0;
      let importedHabitsCount = 0;
      let importedGoalsCount = 0;
      let importedCountdownsCount = 0;

      if (hasTasks) {
        const localMap = new Map(this.getTasks().map(function (t) { return [t.id, t]; }));
        snapshot.tasks.forEach(function (remote) {
          if (!remote || !remote.id) return;
          const hydrated = hydrateTask(remote);
          const local = localMap.get(hydrated.id);
          if (!local || (hydrated.updatedAt && hydrated.updatedAt >= (local.updatedAt || ''))) {
            localMap.set(hydrated.id, hydrated);
          }
          importedTasksCount += 1;
        });
        localAdapter.write(STORAGE_KEYS.TASKS, Array.from(localMap.values()));
        scheduleCloudPush('tasks');
      }

      if (hasHabits) {
        const localMap = new Map(this.getHabits().map(function (h) { return [h.id, h]; }));
        snapshot.habits.forEach(function (remote) {
          if (!remote || !remote.id) return;
          const hydrated = hydrateHabit(remote);
          const local = localMap.get(hydrated.id);
          if (!local || (hydrated.updatedAt && hydrated.updatedAt >= (local.updatedAt || ''))) {
            localMap.set(hydrated.id, hydrated);
          }
          importedHabitsCount += 1;
        });
        localAdapter.write(STORAGE_KEYS.HABITS, Array.from(localMap.values()));
        scheduleCloudPush('habits');
      }

      if (hasGoals) {
        const localMap = new Map(this.getGoals().map(function (g) { return [g.id, g]; }));
        snapshot.goals.forEach(function (remote) {
          if (!remote || !remote.id) return;
          const hydrated = hydrateGoal(remote);
          const local = localMap.get(hydrated.id);
          if (!local || (hydrated.updatedAt && hydrated.updatedAt >= (local.updatedAt || ''))) {
            localMap.set(hydrated.id, hydrated);
          }
          importedGoalsCount += 1;
        });
        localAdapter.write(STORAGE_KEYS.GOALS, Array.from(localMap.values()));
        scheduleCloudPush('goals');
      }

      if (hasCountdowns) {
        const localMap = new Map(this.getCountdowns().map(function (c) { return [c.id, c]; }));
        snapshot.countdowns.forEach(function (remote) {
          if (!remote || !remote.id) return;
          const hydrated = hydrateCountdown(remote);
          const local = localMap.get(hydrated.id);
          if (!local || (hydrated.updatedAt && hydrated.updatedAt >= (local.updatedAt || ''))) {
            localMap.set(hydrated.id, hydrated);
          }
          importedCountdownsCount += 1;
        });
        localAdapter.write(STORAGE_KEYS.COUNTDOWNS, Array.from(localMap.values()));
        scheduleCloudPush('countdowns');
      }

      if (hasFocus) {
        const localFocus = this.getFocusData();
        const remoteFocus = hydrateFocus(snapshot.focus);
        const mergedUnlocked = Object.assign({}, localFocus.unlockedCandles);
        VALID_CANDLE_TIERS.forEach(function (tierId) {
          const rEntry = remoteFocus.unlockedCandles[tierId];
          if (rEntry && !mergedUnlocked[tierId]) {
            mergedUnlocked[tierId] = rEntry;
          }
        });
        const mergedOwnedCandles = sanitizeOwnedList(
          (localFocus.ownedCandles || []).concat(remoteFocus.ownedCandles || []),
          VALID_CANDLE_TIERS,
          mapCandleId,
          'classic_wax'
        );
        const mergedOwnedStopwatches = sanitizeOwnedList(
          (localFocus.ownedStopwatches || []).concat(remoteFocus.ownedStopwatches || []),
          VALID_STOPWATCH_TIERS,
          mapStopwatchId,
          'sw_classic'
        );
        const remoteIsNewer = Boolean(remoteFocus.updatedAt && remoteFocus.updatedAt > (localFocus.updatedAt || ''));
        const nextCurrency = Math.max(localFocus.focusCurrency || 0, remoteFocus.focusCurrency || 0);
        const mergedFocus = hydrateFocus({
          totalSessions: Math.max(localFocus.totalSessions, remoteFocus.totalSessions),
          totalMinutes: Math.max(localFocus.totalMinutes, remoteFocus.totalMinutes),
          xp: Math.max(localFocus.xp || 0, remoteFocus.xp || 0),
          pomodoroMinutes: Math.max(localFocus.pomodoroMinutes || 0, remoteFocus.pomodoroMinutes || 0),
          pomodoroSessions: Math.max(localFocus.pomodoroSessions || 0, remoteFocus.pomodoroSessions || 0),
          stopwatchMinutes: Math.max(localFocus.stopwatchMinutes || 0, remoteFocus.stopwatchMinutes || 0),
          stopwatchSessions: Math.max(localFocus.stopwatchSessions || 0, remoteFocus.stopwatchSessions || 0),
          focusCurrency: nextCurrency,
          focusCurrencyMigrated: Boolean(localFocus.focusCurrencyMigrated || remoteFocus.focusCurrencyMigrated),
          totalEarnedCurrency: Math.max(localFocus.totalEarnedCurrency || 0, remoteFocus.totalEarnedCurrency || 0, nextCurrency),
          ownedCandles: mergedOwnedCandles,
          ownedStopwatches: mergedOwnedStopwatches,
          activeStopwatchId: remoteIsNewer
            ? (remoteFocus.activeStopwatchId || localFocus.activeStopwatchId || 'sw_classic')
            : (localFocus.activeStopwatchId || remoteFocus.activeStopwatchId || 'sw_classic'),
          selectedCandleId: remoteIsNewer
            ? (remoteFocus.selectedCandleId || localFocus.selectedCandleId || 'classic_wax')
            : (localFocus.selectedCandleId || remoteFocus.selectedCandleId || 'classic_wax'),
          lastMinutes: remoteIsNewer ? remoteFocus.lastMinutes : localFocus.lastMinutes,
          lastBreakMinutes: remoteIsNewer ? remoteFocus.lastBreakMinutes : localFocus.lastBreakMinutes,
          lastCycles: remoteIsNewer ? remoteFocus.lastCycles : localFocus.lastCycles,
          unlockedCandles: mergedUnlocked,
          sessions: sanitizeFocusSessions((localFocus.sessions || []).concat(remoteFocus.sessions || [])),
          taskMinutes: Object.assign({}, localFocus.taskMinutes || {}, remoteFocus.taskMinutes || {}),
          soundMixer: sanitizeSoundMixer(remoteIsNewer ? remoteFocus.soundMixer : localFocus.soundMixer),
          updatedAt: nowISO()
        });
        localAdapter.write(STORAGE_KEYS.FOCUS, mergedFocus);
        scheduleCloudPush('focus');
      }

      if (hasPrefs) {
        const mergedPrefs = hydratePrefs(Object.assign({}, this.getPrefs(), snapshot.prefs));
        localAdapter.write(STORAGE_KEYS.PREFS, mergedPrefs);
        scheduleCloudPush('settings');
      }

      emitChange('sync', 'import', {
        importedAt: nowISO(),
        tasksCount: importedTasksCount,
        habitsCount: importedHabitsCount,
        goalsCount: importedGoalsCount,
        countdownsCount: importedCountdownsCount
      });

      return {
        ok: true,
        tasksCount: importedTasksCount,
        habitsCount: importedHabitsCount,
        goalsCount: importedGoalsCount,
        countdownsCount: importedCountdownsCount
      };
    },

    flushLocalStorage() {
      localAdapter.flush();
    },

    calculateFocusSparksReward(minutes, boostActive) {
      const mins = Math.max(0, Math.min(720, Math.round(Number(minutes) || 0)));
      if (mins <= 0) return 0;
      const isBoosted = typeof boostActive === 'boolean'
        ? boostActive
        : this.isSparkBoostActive();
      return mins * (isBoosted ? 2 : 1);
    },

    // ==================== KAIRO PRO, МЕЦЕНАТ, БУСТ ИСКР, РЕКЛАМА И ПРОМОКОДЫ ====================

    isProActive(prefsObj) {
      const p = prefsObj || this.getPrefs();
      if (!p.is_pro) return false;
      if (!p.pro_until) return true;
      const untilMs = Date.parse(p.pro_until);
      return Number.isFinite(untilMs) && untilMs > Date.now();
    },

    isPatron(prefsObj) {
      const p = prefsObj || this.getPrefs();
      return Boolean(p.is_patron);
    },

    isSparkBoostActive(prefsObj) {
      const p = prefsObj || this.getPrefs();
      if (!p.spark_boost_until) return false;
      const untilMs = Date.parse(p.spark_boost_until);
      return Number.isFinite(untilMs) && untilMs > Date.now();
    },

    getSparkBoostRemainingMs(prefsObj) {
      const p = prefsObj || this.getPrefs();
      if (!p.spark_boost_until) return 0;
      const untilMs = Date.parse(p.spark_boost_until);
      return Number.isFinite(untilMs) ? Math.max(0, untilMs - Date.now()) : 0;
    },

    getDailyAdsState(prefsObj, todayKeyOverride) {
      const p = prefsObj || this.getPrefs();
      const todayKey = todayKeyOverride || getLocalDateKeyNow();
      const watched = p.daily_ads_date === todayKey ? (Number(p.daily_ads_watched) || 0) : 0;
      return {
        watched: watched,
        limit: DAILY_ADS_LIMIT,
        remaining: Math.max(0, DAILY_ADS_LIMIT - watched),
        dateKey: todayKey
      };
    },

    grantSparks(amount) {
      const add = Math.max(0, Math.min(100000, Math.floor(Number(amount) || 0)));
      if (add <= 0) return { ok: false, added: 0, data: this.getFocusData() };
      const current = this.getFocusData();
      const nextCurrency = Math.min(9999999, (current.focusCurrency || 0) + add);
      const nextEarned = Math.min(9999999, Math.max(current.totalEarnedCurrency || 0, current.focusCurrency || 0) + add);
      const updated = Object.assign({}, current, {
        focusCurrency: nextCurrency,
        focusCurrencyMigrated: true,
        totalEarnedCurrency: nextEarned,
        updatedAt: nowISO()
      });
      localAdapter.write(STORAGE_KEYS.FOCUS, updated);
      const prefs = this.getPrefs();
      localAdapter.write(STORAGE_KEYS.PREFS, hydratePrefs(Object.assign({}, prefs, { focusCurrency: nextCurrency })));
      emitChange('focus', 'sparks_granted', { focus: updated, added: add });
      scheduleCloudPush('focus');
      scheduleCloudPush('settings');
      return { ok: true, added: add, balance: nextCurrency, data: updated };
    },

    unlockPatronStatus() {
      const prefs = this.savePrefs({ is_patron: true });
      const current = this.getFocusData();
      if (!current.ownedCandles.includes('patron_gold')) {
        const updated = Object.assign({}, current, {
          ownedCandles: current.ownedCandles.concat(['patron_gold']),
          updatedAt: nowISO()
        });
        localAdapter.write(STORAGE_KEYS.FOCUS, updated);
        emitChange('focus', 'patron_unlocked', { focus: updated });
        scheduleCloudPush('focus');
      }
      return { ok: true, prefs: prefs };
    },

    grantRewardedAdReward(rewardType, todayKeyOverride) {
      const type = String(rewardType || '');
      const prefs = this.getPrefs();
      const adState = this.getDailyAdsState(prefs, todayKeyOverride);

      if (type === 'sparks_25') {
        if (adState.remaining <= 0) {
          return { ok: false, error: 'Дневной лимит просмотров исчерпан (5 из 5). Возвращайтесь завтра!', adState: adState };
        }
        const nextWatched = adState.watched + 1;
        const nextPrefs = this.savePrefs({
          daily_ads_watched: nextWatched,
          daily_ads_date: adState.dateKey
        });
        const grant = this.grantSparks(25);
        return {
          ok: true,
          rewardType: 'sparks_25',
          addedSparks: 25,
          balance: grant.balance,
          adState: this.getDailyAdsState(nextPrefs, adState.dateKey),
          prefs: this.getPrefs()
        };
      }

      if (type === 'spark_boost_1h' || type === 'boost_2x_1h') {
        const currentUntilMs = prefs.spark_boost_until ? Date.parse(prefs.spark_boost_until) : 0;
        const baseMs = Number.isFinite(currentUntilMs) && currentUntilMs > Date.now() ? currentUntilMs : Date.now();
        const nextUntil = new Date(baseMs + 3600000).toISOString();
        const nextPrefs = this.savePrefs({ spark_boost_until: nextUntil });
        return {
          ok: true,
          rewardType: 'spark_boost_1h',
          spark_boost_until: nextUntil,
          prefs: nextPrefs
        };
      }

      return { ok: false, error: 'Неизвестный тип награды' };
    },

    grantPurchaseProduct(productId) {
      const pid = String(productId || '');
      const prefs = this.getPrefs();
      const nowMs = Date.now();

      function extendProDays(days) {
        if (prefs.is_pro && !prefs.pro_until) return null; // Уже Lifetime
        const curUntil = prefs.pro_until ? Date.parse(prefs.pro_until) : 0;
        const base = Number.isFinite(curUntil) && curUntil > nowMs ? curUntil : nowMs;
        return new Date(base + days * 86400000).toISOString();
      }

      if (pid === 'pro_trial_1d') {
        if (prefs.trial_used) {
          return { ok: false, error: 'Пробный доступ за 1 ₽ уже был использован' };
        }
        const nextPrefs = this.savePrefs({
          is_pro: true,
          trial_used: true,
          pro_until: extendProDays(1)
        });
        return { ok: true, productId: pid, message: 'Пробный доступ Kairo Pro активирован на 24 часа!', prefs: nextPrefs };
      }

      if (pid === 'pro_month') {
        const nextPrefs = this.savePrefs({ is_pro: true, pro_until: extendProDays(30) });
        return { ok: true, productId: pid, message: 'Kairo Pro активирован на 1 месяц!', prefs: nextPrefs };
      }

      if (pid === 'pro_year') {
        const nextPrefs = this.savePrefs({ is_pro: true, pro_until: extendProDays(365) });
        return { ok: true, productId: pid, message: 'Kairo Pro активирован на 1 год!', prefs: nextPrefs };
      }

      if (pid === 'pro_lifetime') {
        this.savePrefs({ is_pro: true, pro_until: null, is_patron: true });
        this.unlockPatronStatus();
        return { ok: true, productId: pid, message: 'Kairo Pro Навсегда и статус «Меценат ✦» активированы!', prefs: this.getPrefs() };
      }

      if (pid === 'patron_pack') {
        this.unlockPatronStatus();
        const grant = this.grantSparks(500);
        return {
          ok: true,
          productId: pid,
          addedSparks: 500,
          balance: grant.balance,
          patronGranted: true,
          message: 'Спасибо за поддержку! Статус «Меценат ✦», золотая свеча и +500 ✦ открыты!',
          prefs: this.getPrefs()
        };
      }

      const sparkMap = { sparks_150: 150, sparks_500: 500, sparks_1500: 1500 };
      if (sparkMap[pid]) {
        const res = this.grantSparks(sparkMap[pid]);
        return { ok: true, productId: pid, addedSparks: sparkMap[pid], balance: res.balance, message: 'Зачислено +' + sparkMap[pid] + ' ✦ Искр!' };
      }

      return { ok: false, error: 'Неизвестный товар: ' + pid };
    },

    async redeemPromoCode(rawCode) {
      const code = String(rawCode || '').trim().toUpperCase();
      if (!code || code.length < 3) {
        return { ok: false, error: 'Введите корректный промокод' };
      }
      const prefs = this.getPrefs();
      if (Array.isArray(prefs.redeemed_promos) && prefs.redeemed_promos.includes(code)) {
        return { ok: false, error: 'Этот промокод уже активирован на вашем аккаунте' };
      }
      if (!cloud.client) {
        return { ok: false, error: 'Нет подключения к Supabase для проверки промокода' };
      }
      if (!isNavigatorOnline()) {
        return { ok: false, error: 'Нет подключения к интернету' };
      }

      try {
        const res = await cloud.client
          .from('promo_codes')
          .select('*')
          .eq('code', code)
          .maybeSingle();

        if (res.error) {
          return { ok: false, error: 'Не удалось проверить промокод: ' + (res.error.message || 'ошибка сервера') };
        }
        const row = res.data;
        if (!row) {
          return { ok: false, error: 'Промокод не найден' };
        }
        if (row.is_active === false || row.active === false) {
          return { ok: false, error: 'Промокод неактивен' };
        }
        if (row.expires_at && Date.parse(row.expires_at) <= Date.now()) {
          return { ok: false, error: 'Срок действия промокода истёк' };
        }
        const maxUses = Number(row.max_uses);
        const usesCount = Number(row.uses_count) || 0;
        if (Number.isFinite(maxUses) && maxUses > 0 && usesCount >= maxUses) {
          return { ok: false, error: 'Лимит активаций промокода исчерпан' };
        }

        const applied = this.applyPromoRewardRow(row);
        if (!applied.ok) {
          return applied;
        }

        const nextRedeemed = (this.getPrefs().redeemed_promos || []).concat([code]);
        this.savePrefs({ redeemed_promos: nextRedeemed });

        try {
          if (row.id !== undefined) {
            await cloud.client.from('promo_codes').update({ uses_count: usesCount + 1 }).eq('id', row.id);
          } else {
            await cloud.client.from('promo_codes').update({ uses_count: usesCount + 1 }).eq('code', code);
          }
        } catch (incErr) {}

        return {
          ok: true,
          code: code,
          rewardType: applied.rewardType,
          rewardValue: applied.rewardValue,
          message: applied.message
        };
      } catch (err) {
        return { ok: false, error: 'Ошибка проверки промокода: ' + ((err && err.message) || 'повторите позже') };
      }
    },

    applyPromoRewardRow(row) {
      if (!row || typeof row !== 'object') {
        return { ok: false, error: 'Некорректные данные промокода' };
      }
      const rewardType = String(row.reward_type || row.type || 'pro_days').trim().toLowerCase();
      const rawVal = row.reward_value !== undefined && row.reward_value !== null
        ? row.reward_value
        : (row.value !== undefined && row.value !== null
          ? row.value
          : (row.days !== undefined && row.days !== null ? row.days : row.sparks));
      const numVal = Number(rawVal);
      const hasNumVal = Number.isFinite(numVal) && numVal > 0;
      const nowMs = Date.now();

      const extendProByDays = (days) => {
        const curPrefs = this.getPrefs();
        if (curPrefs.is_pro && !curPrefs.pro_until) return null; // Уже Lifetime
        const curUntil = curPrefs.pro_until ? Date.parse(curPrefs.pro_until) : 0;
        const base = Number.isFinite(curUntil) && curUntil > nowMs ? curUntil : nowMs;
        return new Date(base + days * 86400000).toISOString();
      };

      if (rewardType === 'pro_lifetime' || rewardType === 'lifetime') {
        this.grantPurchaseProduct('pro_lifetime');
        this.savePrefs({ pro_plan: 'lifetime', pro_source: 'promo' });
        return {
          ok: true,
          rewardType: 'pro_lifetime',
          rewardValue: 0,
          message: 'Промокод активирован: Kairo Pro Навсегда + Меценат ✦!'
        };
      }

      if (rewardType === 'patron') {
        this.unlockPatronStatus();
        let bonusSparks = 0;
        if (Number(row.sparks) > 0) {
          bonusSparks = Math.floor(Number(row.sparks));
          this.grantSparks(bonusSparks);
        }
        return {
          ok: true,
          rewardType: 'patron',
          rewardValue: bonusSparks,
          message: bonusSparks > 0
            ? ('Промокод активирован: статус «Меценат ✦» и +' + bonusSparks + ' ✦ Искр!')
            : 'Промокод активирован: статус и свеча «Меценат ✦»!'
        };
      }

      if (rewardType === 'sparks') {
        const sparks = Math.max(1, Math.floor(hasNumVal ? numVal : 50));
        const res = this.grantSparks(sparks);
        return {
          ok: true,
          rewardType: 'sparks',
          rewardValue: sparks,
          balance: res.balance,
          message: 'Промокод активирован: +' + sparks + ' ✦ Искр!'
        };
      }

      if (rewardType === 'pro_month') {
        const days = hasNumVal
          ? (numVal > 12 ? Math.floor(numVal) : Math.max(1, Math.floor(numVal)) * 30)
          : 30;
        const nextUntil = extendProByDays(days);
        this.savePrefs({ is_pro: true, pro_until: nextUntil, pro_plan: 'month', pro_source: 'promo' });
        return {
          ok: true,
          rewardType: 'pro_month',
          rewardValue: days,
          pro_until: nextUntil,
          message: 'Промокод активирован: Kairo Pro на ' + days + ' дн.!'
        };
      }

      if (rewardType === 'pro_year') {
        const days = hasNumVal
          ? (numVal > 10 ? Math.floor(numVal) : Math.max(1, Math.floor(numVal)) * 365)
          : 365;
        const nextUntil = extendProByDays(days);
        this.savePrefs({ is_pro: true, pro_until: nextUntil, pro_plan: 'year', pro_source: 'promo' });
        return {
          ok: true,
          rewardType: 'pro_year',
          rewardValue: days,
          pro_until: nextUntil,
          message: 'Промокод активирован: Kairo Pro на ' + days + ' дн.!'
        };
      }

      const days = Math.max(1, Math.floor(hasNumVal ? numVal : 30));
      const nextUntil = extendProByDays(days);
      this.savePrefs({ is_pro: true, pro_until: nextUntil, pro_source: 'promo' });
      return {
        ok: true,
        rewardType: rewardType || 'pro_days',
        rewardValue: days,
        pro_until: nextUntil,
        message: 'Промокод активирован: Kairo Pro на ' + days + ' дн.!'
      };
    }
  };

  global.PlannerStorage = PlannerStorage;
})(typeof window !== 'undefined' ? window : globalThis);
