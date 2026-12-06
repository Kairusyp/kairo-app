/**
 * widget-sync.js — Синхронизация данных на сегодня с нативным Android-виджетом Glass Planner.
 *
 * Подписывается на публичный API window.PlannerStorage (не изменяя storage.js и логику Supabase)
 * и отправляет актуальный JSON-снимок сегодняшних задач и привычек в Capacitor-плагин WidgetBridge.
 */
(function (global) {
  'use strict';

  var MONTHS_SHORT = [
    'янв.', 'февр.', 'мар.', 'апр.', 'мая', 'июн.',
    'июл.', 'авг.', 'сент.', 'окт.', 'нояб.', 'дек.'
  ];

  var PRIORITY_ORDER = { high: 0, medium: 1, low: 2 };

  var debounceTimer = null;
  var lastPayloadSignature = '';
  var lastDateKey = '';

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function toDateKey(date) {
    return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
  }

  function parseDateKey(key) {
    var parts = String(key || '').split('-').map(Number);
    return new Date(parts[0] || 1970, (parts[1] || 1) - 1, parts[2] || 1, 12, 0, 0, 0);
  }

  function getWeekdayIndexMon(date) {
    return (date.getDay() + 6) % 7;
  }

  function timeToMinutes(timeStr) {
    if (!timeStr) return 0;
    var parts = String(timeStr).split(':').map(Number);
    return (parts[0] || 0) * 60 + (parts[1] || 0);
  }

  function taskOccursOnDate(task, dateKey) {
    if (!task || !task.date) return false;
    if (dateKey < task.date) return false;

    var repeat = task.repeat || 'none';
    if (repeat === 'none') return dateKey === task.date;
    if (repeat === 'daily') return true;

    var targetDate = parseDateKey(dateKey);
    if (repeat === 'weekdays') {
      return getWeekdayIndexMon(targetDate) <= 4;
    }

    var startDate = parseDateKey(task.date);
    if (repeat === 'weekly') {
      return getWeekdayIndexMon(targetDate) === getWeekdayIndexMon(startDate);
    }
    if (repeat === 'monthly') {
      var lastDayOfMonth = new Date(targetDate.getFullYear(), targetDate.getMonth() + 1, 0).getDate();
      var targetDayNum = Math.min(startDate.getDate(), lastDayOfMonth);
      return targetDate.getDate() === targetDayNum;
    }
    return dateKey === task.date;
  }

  function isTaskCompletedOnDate(task, dateKey) {
    if (!task) return false;
    if (task.repeat && task.repeat !== 'none') {
      return Array.isArray(task.completedDates) && task.completedDates.indexOf(dateKey) !== -1;
    }
    return Boolean(task.completed);
  }

  function habitScheduledOnDate(habit, date) {
    var days = Array.isArray(habit.daysOfWeek) && habit.daysOfWeek.length > 0
      ? habit.daysOfWeek
      : [0, 1, 2, 3, 4, 5, 6];
    return days.indexOf(getWeekdayIndexMon(date)) !== -1;
  }

  function buildTodaySnapshot() {
    var Storage = global.PlannerStorage;
    var now = new Date();
    var todayKey = toDateKey(now);
    var dateLabel = now.getDate() + ' ' + MONTHS_SHORT[now.getMonth()];

    var allTasks = Storage && typeof Storage.getTasks === 'function' ? Storage.getTasks() : [];
    var allHabits = Storage && typeof Storage.getHabits === 'function' ? Storage.getHabits() : [];

    var todayTasks = [];
    for (var i = 0; i < allTasks.length; i++) {
      var task = allTasks[i];
      if (!taskOccursOnDate(task, todayKey)) continue;
      todayTasks.push({
        id: String(task.id || ''),
        title: String(task.title || '').trim(),
        hasTime: Boolean(task.hasTime && task.startTime),
        time: task.hasTime && task.startTime ? String(task.startTime) : '',
        endTime: task.hasTime && task.endTime ? String(task.endTime) : '',
        completed: isTaskCompletedOnDate(task, todayKey),
        priority: String(task.priority || 'medium'),
        color: String(task.color || 'blue'),
        createdAt: String(task.createdAt || '')
      });
    }

    // Сначала невыполненные (ближайшие по времени, затем без времени по приоритету), затем выполненные
    todayTasks.sort(function (a, b) {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      if (a.hasTime !== b.hasTime) return a.hasTime ? -1 : 1;
      if (a.hasTime && b.hasTime) {
        var timeDiff = timeToMinutes(a.time) - timeToMinutes(b.time);
        if (timeDiff !== 0) return timeDiff;
      }
      var prioA = PRIORITY_ORDER[a.priority] !== undefined ? PRIORITY_ORDER[a.priority] : 1;
      var prioB = PRIORITY_ORDER[b.priority] !== undefined ? PRIORITY_ORDER[b.priority] : 1;
      if (prioA !== prioB) return prioA - prioB;
      return a.createdAt.localeCompare(b.createdAt);
    });

    var tasksDone = 0;
    var widgetTasks = [];
    for (var j = 0; j < todayTasks.length; j++) {
      if (todayTasks[j].completed) tasksDone++;
      if (widgetTasks.length < 12) {
        widgetTasks.push({
          id: todayTasks[j].id,
          title: todayTasks[j].title,
          time: todayTasks[j].time,
          completed: todayTasks[j].completed,
          priority: todayTasks[j].priority,
          color: todayTasks[j].color
        });
      }
    }

    var habitsTotal = 0;
    var habitsDone = 0;
    for (var k = 0; k < allHabits.length; k++) {
      var habit = allHabits[k];
      if (!habitScheduledOnDate(habit, now)) continue;
      habitsTotal++;
      if (habit.completions && habit.completions[todayKey]) {
        habitsDone++;
      }
    }

    return {
      dateKey: todayKey,
      dateLabel: dateLabel,
      tasksDone: tasksDone,
      tasksTotal: todayTasks.length,
      habitsDone: habitsDone,
      habitsTotal: habitsTotal,
      tasks: widgetTasks
    };
  }

  function getWidgetPlugin() {
    var cap = global.Capacitor;
    if (!cap || !cap.Plugins) return null;
    var plugin = cap.Plugins.WidgetBridge;
    if (!plugin || typeof plugin.updateWidgetData !== 'function') return null;
    return plugin;
  }

  function pushToWidget(force) {
    try {
      var snapshot = buildTodaySnapshot();
      var json = JSON.stringify(snapshot);
      lastDateKey = snapshot.dateKey;

      if (!force && json === lastPayloadSignature) {
        return;
      }
      lastPayloadSignature = json;

      var plugin = getWidgetPlugin();
      if (!plugin) return;

      var result = plugin.updateWidgetData({ data: json });
      if (result && typeof result.catch === 'function') {
        result.catch(function (err) {
          console.warn('[WidgetSync] Не удалось обновить виджет:', err);
        });
      }
    } catch (err) {
      console.warn('[WidgetSync] Ошибка подготовки данных для виджета:', err);
    }
  }

  function schedulePush(immediate) {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
    if (immediate) {
      pushToWidget(false);
      return;
    }
    debounceTimer = setTimeout(function () {
      debounceTimer = null;
      pushToWidget(false);
    }, 120);
  }

  function initWidgetSync() {
    var Storage = global.PlannerStorage;

    if (Storage && typeof Storage.subscribe === 'function') {
      Storage.subscribe(function (evt) {
        if (!evt) {
          schedulePush(false);
          return;
        }
        // Реагируем на задачи, привычки, облачную синхронизацию (Supabase pull/realtime) и импорт
        if (
          evt.entity === 'task' ||
          evt.entity === 'habit' ||
          evt.entity === 'cloud' ||
          evt.entity === 'sync'
        ) {
          schedulePush(false);
        }
      });
    }

    if (Storage && typeof Storage.subscribeSync === 'function') {
      Storage.subscribeSync(function (syncState) {
        if (syncState && syncState.status === 'synced') {
          schedulePush(false);
        }
      });
    }

    if (typeof global.addEventListener === 'function') {
      global.addEventListener('storage', function () {
        schedulePush(false);
      });
      global.addEventListener('focus', function () {
        schedulePush(false);
      });
      global.addEventListener('pagehide', function () {
        pushToWidget(true);
      });
      global.addEventListener('load', function () {
        pushToWidget(true);
      });
    }

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'hidden') {
          pushToWidget(true);
        } else if (document.visibilityState === 'visible') {
          schedulePush(false);
        }
      });
    }

    // Проверка смены календарных суток, если приложение долго открыто
    setInterval(function () {
      var currentKey = toDateKey(new Date());
      if (currentKey !== lastDateKey) {
        pushToWidget(true);
      }
    }, 60000);

    // Первичная отправка данных при запуске
    pushToWidget(true);
  }

  if (typeof document !== 'undefined' && document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initWidgetSync);
  } else {
    initWidgetSync();
  }

  global.PlannerWidgetSync = {
    syncNow: function () {
      pushToWidget(true);
    },
    getSnapshot: buildTodaySnapshot
  };
})(window);
