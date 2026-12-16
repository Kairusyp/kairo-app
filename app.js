/**
 * app.js — Основная логика интерфейса календаря-ежедневника и трекера привычек.
 *
 * Все операции чтения и записи данных выполняются строго через window.PlannerStorage.
 */

(function () {
  'use strict';

  const Storage = window.PlannerStorage;
  const APP_VERSION = '1.2.0';
  const PRO_PAYMENTS_ENABLED = true;
  const SPARK_PACKS_ENABLED = false;
  const REWARDED_ADS_ENABLED = false;
  const YOOKASSA_PLAN_MAP = {
    pro_month: 'month',
    pro_year: 'year',
    pro_lifetime: 'lifetime'
  };
  const PENDING_PAYMENT_KEY = 'kairo_pending_payment_v1';
  const KAIRO_TELEGRAM_URL = 'https://t.me/kairo_planner';

  // ==================== КОНСТАНТЫ И ЛОКАЛИЗАЦИЯ ====================

  const COLORS = [
    { id: 'blue', label: 'Синий', css: 'var(--c-blue)' },
    { id: 'teal', label: 'Бирюзовый', css: 'var(--c-teal)' },
    { id: 'emerald', label: 'Зелёный', css: 'var(--c-emerald)' },
    { id: 'amber', label: 'Янтарный', css: 'var(--c-amber)' },
    { id: 'coral', label: 'Коралловый', css: 'var(--c-coral)' },
    { id: 'purple', label: 'Фиолетовый', css: 'var(--c-purple)' },
    { id: 'pink', label: 'Розовый', css: 'var(--c-pink)' },
    { id: 'slate', label: 'Графит', css: 'var(--c-slate)' }
  ];

  const PRIORITIES = {
    none: { id: 'none', label: 'Без важности', shortLabel: '', css: 'rgba(148, 163, 184, 0.5)' },
    high: { id: 'high', label: 'Высокий', shortLabel: 'Выс.', css: 'var(--prio-high)' },
    medium: { id: 'medium', label: 'Средний', shortLabel: 'Сред.', css: 'var(--prio-medium)' },
    low: { id: 'low', label: 'Низкий', shortLabel: 'Низ.', css: 'var(--prio-low)' }
  };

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

  const APP_ICONS = [
    {
      id: 'classic',
      name: 'Классика Liquid Glass',
      bodyTop: '#3b4250',
      bodyMid: '#222630',
      bodyBot: '#171a22',
      rimTop: '#ffffff',
      rimBot: '#c8d6eb',
      accentGlow: 'rgba(220, 232, 248, 0.22)',
      headerOpacity: '0.16',
      checkColor: '#f5f8fe',
      badge: ''
    },
    {
      id: 'dark_crystal',
      name: 'Тёмный кристалл',
      bodyTop: '#1c212c',
      bodyMid: '#0e1118',
      bodyBot: '#07090d',
      rimTop: '#dbeafe',
      rimBot: '#64748b',
      accentGlow: 'rgba(130, 178, 255, 0.22)',
      headerOpacity: '0.12',
      checkColor: '#9ecbff',
      badge: 'crystal'
    },
    {
      id: 'new_year',
      name: 'Новогодняя',
      bodyTop: '#163547',
      bodyMid: '#0d2230',
      bodyBot: '#081520',
      rimTop: '#e6f7ff',
      rimBot: '#ffd670',
      accentGlow: 'rgba(120, 216, 255, 0.3)',
      headerOpacity: '0.2',
      checkColor: '#ffe492',
      badge: 'snowflake'
    },
    {
      id: 'gold',
      name: 'Золото / Сверхновая',
      bodyTop: '#4a3519',
      bodyMid: '#2a1d0d',
      bodyBot: '#191107',
      rimTop: '#fff3c4',
      rimBot: '#f59e0b',
      accentGlow: 'rgba(255, 212, 110, 0.32)',
      headerOpacity: '0.2',
      checkColor: '#ffe28a',
      badge: 'star'
    },
    {
      id: 'neon',
      name: 'Неон / Квазар',
      bodyTop: '#1e2144',
      bodyMid: '#131530',
      bodyBot: '#0b0c1e',
      rimTop: '#7af8ff',
      rimBot: '#c66bff',
      accentGlow: 'rgba(122, 248, 255, 0.3)',
      headerOpacity: '0.2',
      checkColor: '#7af8ff',
      badge: 'spark'
    },
    {
      id: 'minimal',
      name: 'Минимал прозрачная',
      bodyTop: '#ffffff',
      bodyMid: '#ffffff',
      bodyBot: '#dbe4f3',
      rimTop: '#ffffff',
      rimBot: '#ffffff',
      accentGlow: 'rgba(255, 255, 255, 0.14)',
      headerOpacity: '0.14',
      checkColor: '#ffffff',
      isGhost: true,
      badge: ''
    },
    {
      id: 'sakura',
      name: 'Сакура',
      proOnly: true,
      bodyTop: '#5c2648',
      bodyMid: '#37172d',
      bodyBot: '#1f0d1b',
      rimTop: '#ffd6ec',
      rimBot: '#ff7db8',
      accentGlow: 'rgba(255, 134, 194, 0.34)',
      headerOpacity: '0.2',
      checkColor: '#ffc2e2',
      badge: 'petal'
    },
    {
      id: 'aurora',
      name: 'Аврора',
      proOnly: true,
      bodyTop: '#164a54',
      bodyMid: '#182a4c',
      bodyBot: '#141330',
      rimTop: '#7efce0',
      rimBot: '#a78bfa',
      accentGlow: 'rgba(110, 245, 210, 0.32)',
      headerOpacity: '0.2',
      checkColor: '#86fae0',
      badge: 'wave'
    },
    {
      id: 'space',
      name: 'Космос',
      proOnly: true,
      bodyTop: '#1e1f4d',
      bodyMid: '#111232',
      bodyBot: '#070818',
      rimTop: '#c4d4ff',
      rimBot: '#8b5cf6',
      accentGlow: 'rgba(148, 126, 255, 0.34)',
      headerOpacity: '0.18',
      checkColor: '#dce6ff',
      badge: 'orbit'
    },
    {
      id: 'obsidian',
      name: 'Обсидиан',
      proOnly: true,
      bodyTop: '#242228',
      bodyMid: '#141317',
      bodyBot: '#09090b',
      rimTop: '#ffe394',
      rimBot: '#b88228',
      accentGlow: 'rgba(246, 194, 88, 0.3)',
      headerOpacity: '0.14',
      checkColor: '#ffd978',
      badge: 'spark'
    },
    {
      id: 'neon_rain',
      name: 'Неон',
      proOnly: true,
      bodyTop: '#132844',
      bodyMid: '#151536',
      bodyBot: '#0c091e',
      rimTop: '#5ef2ff',
      rimBot: '#ff52c8',
      accentGlow: 'rgba(94, 242, 255, 0.34)',
      headerOpacity: '0.2',
      checkColor: '#6ef6ff',
      badge: 'rain'
    },
    {
      id: 'patron',
      name: 'Меценат',
      patronOnly: true,
      bodyTop: '#6a4814',
      bodyMid: '#3b2609',
      bodyBot: '#1e1204',
      rimTop: '#fff7d4',
      rimBot: '#f5b427',
      accentGlow: 'rgba(255, 218, 106, 0.44)',
      headerOpacity: '0.24',
      checkColor: '#fff0b2',
      badge: 'crown'
    }
  ];

  const PROFILE_AVATARS = [
    '', '✨', '🦊', '🦉', '🌙', '🔥', '🌿', '🎧', '🚀', '❄️', '💎', '🪷', '⚡'
  ];

  const REPEAT_LABELS = {
    none: 'Не повторять',
    daily: 'Каждый день',
    weekdays: 'По будням (Пн–Пт)',
    weekly: 'По неделям (выбрать дни)',
    monthly: 'Каждый месяц',
    yearly: 'Каждый год'
  };

  const COUNTDOWN_ICONS = [
    { id: 'graduation', label: 'Учёба / Экзамен', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10l-10-5-10 5 10 5 10-5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>' },
    { id: 'tree', label: 'Новый год', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 5 10 9 10 4 16 8.5 16 3 21 21 21 15.5 16 20 16 15 10 19 10 12 2"/><line x1="12" y1="21" x2="12" y2="23"/></svg>' },
    { id: 'plane', label: 'Отпуск / Перелёт', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>' },
    { id: 'cake', label: 'День рождения', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8"/><path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1"/><path d="M2 21h20"/><path d="M7 8v3"/><path d="M12 8v3"/><path d="M17 8v3"/><path d="M7 4h.01"/><path d="M12 4h.01"/><path d="M17 4h.01"/></svg>' },
    { id: 'rocket', label: 'Дедлайн / Старт', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/></svg>' },
    { id: 'dumbbell', label: 'Спорт', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5l11 11"/><path d="M21 21l-1-1"/><path d="M3 3l1 1"/><path d="M18 22l4-4"/><path d="M2 6l4-4"/><path d="M3 10l7-7"/><path d="M14 21l7-7"/></svg>' },
    { id: 'mountain', label: 'Путешествие', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3l4 8 5-5 5 15H2L8 3z"/></svg>' },
    { id: 'heart', label: 'Здоровье', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>' },
    { id: 'music', label: 'Концерт', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>' },
    { id: 'gift', label: 'Подарок / Покупка', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 12 20 22 4 22 4 12"/><rect x="2" y="7" width="20" height="5"/><line x1="12" y1="22" x2="12" y2="7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/></svg>' },
    { id: 'code', label: 'Релиз / Код', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>' },
    { id: 'coffee', label: 'Встреча', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/><line x1="14" y1="1" x2="14" y2="4"/></svg>' },
    { id: 'rings', label: 'Свадьба / Годовщина', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="14" r="5"/><circle cx="15" cy="14" r="5"/><path d="M9 6l1.5-2h3L15 6"/></svg>' },
    { id: 'sun', label: 'Выходные / Лето', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="22"/><line x1="4.93" y1="4.93" x2="6.34" y2="6.34"/><line x1="17.66" y1="17.66" x2="19.07" y2="19.07"/><line x1="2" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="22" y2="12"/><line x1="4.93" y1="19.07" x2="6.34" y2="17.66"/><line x1="17.66" y1="6.34" x2="19.07" y2="4.93"/></svg>' },
    { id: 'star', label: 'Важная цель', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>' },
    { id: 'trophy', label: 'Победа / Кубок', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2z"/></svg>' },
    { id: 'home', label: 'Дом / Переезд', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>' },
    { id: 'car', label: 'Поездка / Авто', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 16H9m10 0h3v-3.15a1 1 0 0 0-.84-.99L16 11l-2.7-3.6a1 1 0 0 0-.8-.4H5.24a2 2 0 0 0-1.8 1.1l-.8 1.63A6 6 0 0 0 2 12.42V16h2"/><circle cx="6.5" cy="16.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/></svg>' },
    { id: 'book', label: 'Книга / Курс', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>' },
    { id: 'flag', label: 'Рубеж / Финиш', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>' },
    { id: 'camera', label: 'Фото / Событие', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>' },
    { id: 'umbrella', label: 'Море / Пляж', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M23 12a11.05 11.05 0 0 0-22 0zm-5 7a3 3 0 0 1-6 0v-7"/></svg>' },
    { id: 'wallet', label: 'Финансы', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 7H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z"/><path d="M16 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v2"/><circle cx="17" cy="14" r="1"/></svg>' },
    { id: 'moon', label: 'Вечер / Отдых', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>' }
  ];

  const REMINDER_LABELS = {
    none: 'Нет',
    '0': 'В момент события',
    '5': 'За 5 минут',
    '15': 'За 15 минут',
    '30': 'За 30 минут',
    '60': 'За 1 час',
    '1440': 'За 1 день'
  };

  const FIRED_REMINDERS_KEY = 'planer_v1_fired_reminders';

  const HABIT_EMOJIS = [
    '💧', '🏃', '📚', '🧘', '💪', '🥗', '😴', '✍️',
    '🚶', '🌿', '🎯', '🧠', '☀️', '💊', '🎸', '🧹'
  ];

  const MONTHS_NOM = [
    'январь', 'февраль', 'март', 'апрель', 'май', 'июнь',
    'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'
  ];

  const MONTHS_GEN = [
    'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
    'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'
  ];

  const MONTHS_SHORT = [
    'янв.', 'февр.', 'мар.', 'апр.', 'мая', 'июн.',
    'июл.', 'авг.', 'сент.', 'окт.', 'нояб.', 'дек.'
  ];

  const WEEKDAYS_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
  const WEEKDAYS_FULL = [
    'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'
  ];

  const CHECK_SVG = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
  const CALENDAR_ICON_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="3"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>';
  const SOUND_ON_SVG = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>';
  const SOUND_OFF_SVG = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>';
  const CLOUD_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"></path></svg>';
  const CLOUD_SYNC_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg>';
  const CLOUD_OFF_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22.61 16.95A5 5 0 0 0 18 10h-1.26a8 8 0 0 0-7.05-6M5 5a8 8 0 0 0 4 15h9a5 5 0 0 0 1.7-.3"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>';

  // ==================== ЗВУК ВЫПОЛНЕНИЯ И БЕЗОПАСНАЯ ЧИСТКА WEB AUDIO ====================

  let audioCtx = null;
  let hasUserGesture = false;

  function markUserGesture() {
    hasUserGesture = true;
  }

  function cleanupAudioNodesOnEnd(sourceNode, nodes) {
    if (!sourceNode) return;
    sourceNode.onended = function () {
      sourceNode.onended = null;
      if (Array.isArray(nodes)) {
        nodes.forEach(function (node) {
          if (node && typeof node.disconnect === 'function') {
            try { node.disconnect(); } catch (e) {}
          }
        });
      }
    };
  }

  function safeResumeAudioContext(ctx) {
    if (!ctx || ctx.state !== 'suspended') return;
    try {
      const p = ctx.resume();
      if (p && typeof p.catch === 'function') {
        p.catch(function () {});
      }
    } catch (e) {
      // Игнорируем ограничения политики автозапуска браузера
    }
  }

  function getUiSoundGain() {
    const a = state && state.audio ? state.audio : { master: 100, ui: 100 };
    return Math.max(0, Math.min(1, (a.master / 100) * (a.ui / 100)));
  }

  function getTimerSoundGain() {
    const a = state && state.audio ? state.audio : { master: 100, timer: 100 };
    return Math.max(0, Math.min(1, (a.master / 100) * (a.timer / 100)));
  }

  function getAmbientMasterGain() {
    const a = state && state.audio ? state.audio : { master: 100, ambient: 100 };
    return Math.max(0, Math.min(0.95, 0.92 * (a.master / 100) * (a.ambient / 100)));
  }

  function playCompletionSound(force) {
    if (!force && !state.soundEnabled) return;
    if (!hasUserGesture && !force) return;
    const uiGain = getUiSoundGain();
    if (uiGain <= 0.002) return;
    const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextCtor) return;

    try {
      if (!audioCtx) {
        audioCtx = new AudioContextCtor();
      }
      safeResumeAudioContext(audioCtx);

      const now = audioCtx.currentTime;

      // Чистый мелодичный двойной «динь/поп» в стиле TickTick (B5 -> E6)
      const notes = [
        { freq: 987.77, start: 0, dur: 0.14, gain: 0.11, overtone: 0.018 },
        { freq: 1318.51, start: 0.068, dur: 0.26, gain: 0.14, overtone: 0.022 }
      ];

      notes.forEach(function (n) {
        const osc = audioCtx.createOscillator();
        const overtone = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        const overtoneGain = audioCtx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(n.freq, now + n.start);

        overtone.type = 'triangle';
        overtone.frequency.setValueAtTime(n.freq * 2, now + n.start);

        gainNode.gain.setValueAtTime(0.0001, now + n.start);
        gainNode.gain.exponentialRampToValueAtTime(Math.max(0.0002, n.gain * uiGain), now + n.start + 0.008);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur);

        overtoneGain.gain.setValueAtTime(0.0001, now + n.start);
        overtoneGain.gain.exponentialRampToValueAtTime(Math.max(0.0002, n.overtone * uiGain), now + n.start + 0.006);
        overtoneGain.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur * 0.65);

        osc.connect(gainNode);
        overtone.connect(overtoneGain);
        gainNode.connect(audioCtx.destination);
        overtoneGain.connect(audioCtx.destination);

        cleanupAudioNodesOnEnd(osc, [osc, gainNode]);
        cleanupAudioNodesOnEnd(overtone, [overtone, overtoneGain]);

        osc.start(now + n.start);
        osc.stop(now + n.start + n.dur + 0.02);
        overtone.start(now + n.start);
        overtone.stop(now + n.start + n.dur + 0.02);
      });
    } catch (err) {
      // Игнорируем ограничения автовоспроизведения, если браузер их применил
    }
  }

  let sfxNoiseBuffer = null;

  function ensureSfxAudioContext() {
    const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextCtor) return null;
    if (!audioCtx) {
      audioCtx = new AudioContextCtor();
    }
    if (audioCtx.state === 'suspended') {
      safeResumeAudioContext(audioCtx);
    }
    if (!sfxNoiseBuffer && audioCtx) {
      const len = Math.floor(audioCtx.sampleRate * 1.2);
      const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const data = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.996 * b0 + w * 0.03;
        b1 = 0.984 * b1 + w * 0.032;
        b2 = 0.946 * b2 + w * 0.048;
        data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + w * 0.035) * 1.35));
      }
      sfxNoiseBuffer = buf;
    }
    return audioCtx;
  }

  function isFocusSfxAllowed() {
    return !(state.focus && state.focus.mixer && state.focus.mixer.sfxEnabled === false);
  }

  /**
   * Звук зажигания свечи: короткий сухой чирк спички (~2500Hz, 120мс)
   * + мягкий тёплый «пых» разгорающегося пламени (lowpass ~400Hz, 220мс).
   */
  function playCandleIgniteSound() {
    if (!isFocusSfxAllowed()) return;
    const timerGain = getTimerSoundGain();
    if (timerGain <= 0.002) return;
    try {
      const ctx = ensureSfxAudioContext();
      if (!ctx || !sfxNoiseBuffer) return;
      const now = ctx.currentTime;

      // 1. Сухой чирк спички (bandpass ~2500Hz, ~120ms)
      const strikeSrc = ctx.createBufferSource();
      strikeSrc.buffer = sfxNoiseBuffer;
      const strikeBp = ctx.createBiquadFilter();
      strikeBp.type = 'bandpass';
      strikeBp.frequency.setValueAtTime(2200, now);
      strikeBp.frequency.exponentialRampToValueAtTime(2900, now + 0.09);
      strikeBp.Q.value = 2.1;
      const strikeGain = ctx.createGain();
      strikeGain.gain.setValueAtTime(0.0001, now);
      strikeGain.gain.linearRampToValueAtTime(Math.max(0.0002, 0.14 * timerGain), now + 0.022);
      strikeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.125);
      strikeSrc.connect(strikeBp);
      strikeBp.connect(strikeGain);
      strikeGain.connect(ctx.destination);
      cleanupAudioNodesOnEnd(strikeSrc, [strikeSrc, strikeBp, strikeGain]);
      strikeSrc.start(now, Math.random() * 0.6, 0.14);

      // 2. Мягкий тёплый «пых» пламени (lowpass ~400Hz, ~220ms)
      const puffStart = now + 0.105;
      const puffSrc = ctx.createBufferSource();
      puffSrc.buffer = sfxNoiseBuffer;
      const puffLp = ctx.createBiquadFilter();
      puffLp.type = 'lowpass';
      puffLp.frequency.setValueAtTime(440, puffStart);
      puffLp.frequency.exponentialRampToValueAtTime(240, puffStart + 0.22);
      const puffHp = ctx.createBiquadFilter();
      puffHp.type = 'highpass';
      puffHp.frequency.value = 85;
      const puffGain = ctx.createGain();
      puffGain.gain.setValueAtTime(0.0001, puffStart);
      puffGain.gain.linearRampToValueAtTime(Math.max(0.0002, 0.18 * timerGain), puffStart + 0.048);
      puffGain.gain.exponentialRampToValueAtTime(0.0001, puffStart + 0.225);
      puffSrc.connect(puffHp);
      puffHp.connect(puffLp);
      puffLp.connect(puffGain);
      puffGain.connect(ctx.destination);
      cleanupAudioNodesOnEnd(puffSrc, [puffSrc, puffHp, puffLp, puffGain]);
      puffSrc.start(puffStart, Math.random() * 0.5, 0.26);
    } catch (err) {
      // ignore autoplay restrictions
    }
  }

  /**
   * Звук затухания свечи: тихий мягкий выдох / шипение остывающего фитиля.
   */
  function playCandleExtinguishSound() {
    if (!isFocusSfxAllowed()) return;
    const timerGain = getTimerSoundGain();
    if (timerGain <= 0.002) return;
    try {
      const ctx = ensureSfxAudioContext();
      if (!ctx || !sfxNoiseBuffer) return;
      const now = ctx.currentTime;

      const src = ctx.createBufferSource();
      src.buffer = sfxNoiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1450, now);
      bp.frequency.exponentialRampToValueAtTime(580, now + 0.42);
      bp.Q.value = 1.1;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1850;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(Math.max(0.0002, 0.095 * timerGain), now + 0.045);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.44);

      src.connect(bp);
      bp.connect(lp);
      lp.connect(gain);
      gain.connect(ctx.destination);
      cleanupAudioNodesOnEnd(src, [src, bp, lp, gain]);
      src.start(now, Math.random() * 0.4, 0.48);
    } catch (err) {
      // ignore
    }
  }

  /**
   * Спокойный кристальный звон завершения сессии (эффект тибетской поющей чаши, ~2.6 с).
   */
  function playFocusCompleteSound() {
    if (!isFocusSfxAllowed()) return;
    const timerGain = getTimerSoundGain();
    if (timerGain <= 0.002) return;
    try {
      const ctx = ensureSfxAudioContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      // Тибетская поющая чаша: основной тон + мягкое биение + тёплый и кристальный обертоны
      const partials = [
        { freq: 396.0, gain: 0.11, dur: 2.65, attack: 0.035 },
        { freq: 397.8, gain: 0.065, dur: 2.55, attack: 0.05 },
        { freq: 792.0, gain: 0.042, dur: 2.15, attack: 0.025 },
        { freq: 1188.0, gain: 0.022, dur: 1.65, attack: 0.018 }
      ];

      partials.forEach(function (p) {
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(p.freq, now);

        gainNode.gain.setValueAtTime(0.0001, now);
        gainNode.gain.linearRampToValueAtTime(Math.max(0.0002, p.gain * timerGain), now + p.attack);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, now + p.dur);

        osc.connect(gainNode);
        gainNode.connect(ctx.destination);
        cleanupAudioNodesOnEnd(osc, [osc, gainNode]);
        osc.start(now);
        osc.stop(now + p.dur + 0.05);
      });
    } catch (err) {
      // Игнорируем ограничения автовоспроизведения
    }
  }

  /**
   * Мягкий звук смены фазы (конец фокуса -> перерыв, или конец перерыва -> фокус).
   */
  function playPhaseTransitionSound(nextPhase) {
    if (!isFocusSfxAllowed() || !hasUserGesture) return;
    const timerGain = getTimerSoundGain();
    if (timerGain <= 0.002) return;
    try {
      const ctx = ensureSfxAudioContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      // Переход к перерыву — мягкий расслабляющий спуск (G5 -> D5); возврат к фокусу — бодрый подъём (D5 -> A5)
      const notes = nextPhase === 'break'
        ? [
          { freq: 783.99, start: 0, dur: 0.38, gain: 0.09 },
          { freq: 587.33, start: 0.14, dur: 0.55, gain: 0.095 }
        ]
        : [
          { freq: 587.33, start: 0, dur: 0.32, gain: 0.09 },
          { freq: 880.0, start: 0.13, dur: 0.52, gain: 0.1 }
        ];

      notes.forEach(function (n) {
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(n.freq, now + n.start);
        gainNode.gain.setValueAtTime(0.0001, now + n.start);
        gainNode.gain.exponentialRampToValueAtTime(Math.max(0.0002, n.gain * timerGain), now + n.start + 0.015);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur);
        osc.connect(gainNode);
        gainNode.connect(ctx.destination);
        cleanupAudioNodesOnEnd(osc, [osc, gainNode]);
        osc.start(now + n.start);
        osc.stop(now + n.start + n.dur + 0.03);
      });
    } catch (err) {
      // Игнорируем ограничения автовоспроизведения
    }
  }

  /**
   * Мягкий звон покупки новой свечи или секундомера в магазине.
   */
  function playPurchaseChime() {
    if (!isFocusSfxAllowed() || !hasUserGesture) return;
    const gain = getUiSoundGain();
    if (gain <= 0.002) return;
    try {
      const ctx = ensureSfxAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const notes = [
        { freq: 523.25, start: 0, dur: 0.24, g: 0.075 },
        { freq: 659.25, start: 0.06, dur: 0.28, g: 0.08 },
        { freq: 783.99, start: 0.12, dur: 0.42, g: 0.085 }
      ];
      notes.forEach(function (n) {
        const osc = ctx.createOscillator();
        const gNode = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(n.freq, now + n.start);
        gNode.gain.setValueAtTime(0.0001, now + n.start);
        gNode.gain.linearRampToValueAtTime(Math.max(0.0002, n.g * gain), now + n.start + 0.018);
        gNode.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur);
        osc.connect(gNode);
        gNode.connect(ctx.destination);
        cleanupAudioNodesOnEnd(osc, [osc, gNode]);
        osc.start(now + n.start);
        osc.stop(now + n.start + n.dur + 0.04);
      });
    } catch (err) {
      // ignore
    }
  }

  /**
   * Торжественный процедурный аккорд при повышении уровня (Level Up) с учётом timerVolume / masterVolume.
   */
  function playLevelUpChord() {
    if (!isFocusSfxAllowed() || !hasUserGesture) return;
    const timerGain = getTimerSoundGain();
    if (timerGain <= 0.002) return;
    try {
      const ctx = ensureSfxAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const chord = [
        { freq: 261.63, type: 'triangle', start: 0.00, dur: 1.5, g: 0.075 },
        { freq: 329.63, type: 'sine',     start: 0.06, dur: 1.55, g: 0.085 },
        { freq: 392.00, type: 'sine',     start: 0.12, dur: 1.65, g: 0.09 },
        { freq: 523.25, type: 'sine',     start: 0.18, dur: 1.9,  g: 0.095 },
        { freq: 659.25, type: 'sine',     start: 0.25, dur: 2.1,  g: 0.065 },
        { freq: 783.99, type: 'sine',     start: 0.34, dur: 2.2,  g: 0.05 }
      ];
      chord.forEach(function (n) {
        const osc = ctx.createOscillator();
        const gNode = ctx.createGain();
        osc.type = n.type;
        osc.frequency.setValueAtTime(n.freq, now + n.start);
        gNode.gain.setValueAtTime(0.0001, now + n.start);
        gNode.gain.linearRampToValueAtTime(Math.max(0.0002, n.g * timerGain), now + n.start + 0.04);
        gNode.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur);
        osc.connect(gNode);
        gNode.connect(ctx.destination);
        cleanupAudioNodesOnEnd(osc, [osc, gNode]);
        osc.start(now + n.start);
        osc.stop(now + n.start + n.dur + 0.06);
      });
    } catch (err) {
      // ignore
    }
  }

  // ==================== 12 УРОВНЕЙ ФОКУСА, 18 СВЕЧЕЙ И 5 СЕКУНДОМЕРОВ ====================

  const FOCUS_RANKS = [
    { id: 'spark',     level: 1,  tier: 1, effectTier: 'low',    name: 'Искра',           minXp: 0,    accent: '#ffe39a', glow: 'rgba(255, 224, 140, 0.34)', grad: ['#ffffff', '#ffe28a', '#f59e0b'], effectName: 'Искра рассвета',    effectDesc: 'Мягкое золотистое свечение профиля, ранга и кнопки старта' },
    { id: 'ember',     level: 2,  tier: 1, effectTier: 'low',    name: 'Уголёк',          minXp: 30,   accent: '#ff9659', glow: 'rgba(255, 134, 68, 0.36)',  grad: ['#ffe0a8', '#ff7a36', '#bd3214'], effectName: 'Тёплый уголь',      effectDesc: 'Уютное янтарно-медное сияние вокруг профиля и фокуса' },
    { id: 'flame',     level: 3,  tier: 1, effectTier: 'low',    name: 'Огонёк',          minXp: 120,  accent: '#ffb952', glow: 'rgba(255, 180, 72, 0.38)',  grad: ['#fff9d6', '#ffb738', '#e65100'], effectName: 'Живое тепло',       effectDesc: 'Выразительный огненный контур профиля и клавиши старта' },
    { id: 'luminary',  level: 4,  tier: 2, effectTier: 'mid',    name: 'Светоч',          minXp: 300,  accent: '#f9db92', glow: 'rgba(249, 219, 146, 0.4)',  grad: ['#fffdf0', '#fae090', '#c78524'], effectName: 'Кайма шампань',     effectDesc: 'Светящаяся золотая кайма панелей и ореол активных вкладок' },
    { id: 'keeper',    level: 5,  tier: 2, effectTier: 'mid',    name: 'Хранитель света', minXp: 600,  accent: '#76e8c8', glow: 'rgba(110, 232, 198, 0.4)',  grad: ['#e8fff9', '#6ae6c4', '#16967a'], effectName: 'Изумрудная кайма',  effectDesc: 'Переливающийся мятно-бирюзовый контур ключевых панелей' },
    { id: 'lantern',   level: 6,  tier: 2, effectTier: 'mid',    name: 'Фонарь',          minXp: 1000, accent: '#80ccff', glow: 'rgba(124, 204, 255, 0.42)', grad: ['#eef8ff', '#80ccff', '#2772e8'], effectName: 'Лазурный маячок',   effectDesc: 'Светящиеся сапфировые грани панелей и активных капсул' },
    { id: 'torch',     level: 7,  tier: 3, effectTier: 'high',   name: 'Факел',           minXp: 1600, accent: '#ff8a6b', glow: 'rgba(255, 132, 98, 0.44)',  grad: ['#fff2ba', '#ff8e42', '#d62e49'], effectName: 'Призма пламени',    effectDesc: 'Призматические блики стекла и парящие микро-искры сверху' },
    { id: 'beacon',    level: 8,  tier: 3, effectTier: 'high',   name: 'Маяк',            minXp: 2400, accent: '#92beff', glow: 'rgba(140, 186, 255, 0.46)', grad: ['#f2f8ff', '#92beff', '#4560eb'], effectName: 'Индиго-призма',     effectDesc: 'Глубокий неоново-синий блик по кромкам и сияние навигации' },
    { id: 'star',      level: 9,  tier: 3, effectTier: 'high',   name: 'Звезда',          minXp: 3600, accent: '#d2b2ff', glow: 'rgba(206, 170, 255, 0.48)', grad: ['#ffffff', '#dab8ff', '#824ef5'], effectName: 'Звёздная пыль',     effectDesc: 'Аметистово-серебристые грани и звёздные искры в шапке' },
    { id: 'pulsar',    level: 10, tier: 4, effectTier: 'cosmic', name: 'Пульсар',         minXp: 5200, accent: '#78f5e0', glow: 'rgba(118, 245, 224, 0.52)', grad: ['#ffffff', '#6ef7de', '#7858ff'], effectName: 'Ритм пульсара',     effectDesc: 'Пульсирующая бирюзово-фиолетовая корона и призматические грани' },
    { id: 'supernova', level: 11, tier: 4, effectTier: 'cosmic', name: 'Сверхновая',      minXp: 7200, accent: '#ffd378', glow: 'rgba(255, 206, 114, 0.56)', grad: ['#ffffff', '#ffe078', '#f04a98'], effectName: 'Солнечная корона',  effectDesc: 'Мощная золотисто-фиолетовая корона, лучистые грани и искры' },
    { id: 'quasar',    level: 12, tier: 4, effectTier: 'cosmic', name: 'Квазар',          minXp: 9600, accent: '#f8e2ff', glow: 'rgba(230, 176, 255, 0.62)', grad: ['#ffffff', '#9ef9ff', '#c96bff'], effectName: 'Поток квазара',     effectDesc: 'Космический световой поток, иридисцентные грани и пульс эмблемы' }
  ];

  const PATRON_RANK_EFFECT = {
    id: 'patron_aura',
    level: 13,
    tier: 5,
    effectTier: 'patron',
    patronOnly: true,
    name: 'Меценат ✦',
    minXp: 0,
    accent: '#ffd978',
    glow: 'rgba(255, 214, 102, 0.65)',
    effectName: 'Сияние Мецената ✦',
    effectDesc: 'Переливающаяся золотисто-кристальная рамка, бегущий световой блик и парящие золотые искры'
  };

  const CANDLE_TIERS = [
    // ---- ОБЫЧНЫЕ (5) ----
    {
      id: 'classic_wax',
      category: 'base',
      price: 0,
      name: 'Классический воск',
      rarity: 'common',
      rarityLabel: 'Обычная',
      desc: 'Классический кремовый столбик с мягкими потёками воска и тёплым золотым пламенем',
      unlockHint: 'Выдаётся бесплатно со старта',
      body: ['#cfc2ab', '#fbf4e6', '#b8a88e'],
      waxTop: '#fff7e6',
      waxPool: '#f9d89c',
      drip: '#fff8ea',
      flame: ['#fffbe4', '#ffc44d', '#eb6b1c'],
      flameInner: '#ffffff',
      halo: ['#ffda85', '#ff9b3d'],
      ringColor: '#e8c98a',
      glowCss: 'rgba(245, 194, 102, 0.28)',
      orb1: 'radial-gradient(circle, rgba(226, 182, 108, 0.36) 0%, rgba(126, 86, 38, 0.11) 54%, transparent 75%)',
      orb2: 'radial-gradient(circle, rgba(182, 130, 68, 0.3) 0%, rgba(88, 56, 26, 0.09) 56%, transparent 76%)'
    },
    {
      id: 'honey_cinnamon',
      category: 'base',
      price: 60,
      name: 'Мёд и корица',
      rarity: 'common',
      rarityLabel: 'Обычная',
      desc: 'Рифлёная янтарная стеклянная баночка с медовым оттенком и уютным янтарным огоньком',
      unlockHint: '1 час фокуса',
      body: ['#9e581e', '#eeab4c', '#743a12'],
      waxTop: '#fbd085',
      waxPool: '#ffe2ad',
      flame: ['#fff8d4', '#ffae38', '#d94d14'],
      flameInner: '#fffce8',
      halo: ['#ffc464', '#e87828'],
      ringColor: '#f0b158',
      glowCss: 'rgba(242, 166, 72, 0.32)',
      orb1: 'radial-gradient(circle, rgba(226, 146, 54, 0.38) 0%, rgba(128, 68, 22, 0.12) 54%, transparent 75%)',
      orb2: 'radial-gradient(circle, rgba(176, 94, 38, 0.32) 0%, rgba(92, 46, 18, 0.09) 56%, transparent 76%)'
    },
    {
      id: 'lavender',
      category: 'base',
      price: 110,
      name: 'Лаванда',
      rarity: 'common',
      rarityLabel: 'Обычная',
      desc: 'Высокая стройная конусная свеча в тонком стеклянном подсвечнике с нежно-сиреневым свечением',
      unlockHint: 'Лавандовое спокойствие',
      body: ['#66538d', '#bda7ec', '#4e3c72'],
      waxTop: '#ded0fb',
      waxPool: '#f1e7ff',
      flame: ['#fff7ff', '#f3b8ff', '#a268f0'],
      flameInner: '#ffffff',
      halo: ['#dcb8ff', '#9c6ce8'],
      ringColor: '#bfa4fa',
      glowCss: 'rgba(186, 152, 250, 0.32)',
      orb1: 'radial-gradient(circle, rgba(154, 114, 232, 0.36) 0%, rgba(74, 48, 138, 0.12) 54%, transparent 75%)',
      orb2: 'radial-gradient(circle, rgba(114, 90, 192, 0.3) 0%, rgba(54, 38, 108, 0.09) 56%, transparent 76%)'
    },
    {
      id: 'matcha',
      category: 'base',
      price: 160,
      name: 'Матча',
      rarity: 'common',
      rarityLabel: 'Обычная',
      desc: 'Широкая низкая керамическая чаша в стиле дзен с матовым зелёным воском и спокойным светлым пламенем',
      unlockHint: 'Дзен-баланс',
      body: ['#4d7556', '#9cd19e', '#3a5d43'],
      waxTop: '#c2e8c0',
      waxPool: '#e3f9e0',
      flame: ['#ffffff', '#f5f2b8', '#8ad692'],
      flameInner: '#ffffff',
      halo: ['#d2f5c0', '#64c288'],
      ringColor: '#8ad9a4',
      glowCss: 'rgba(124, 214, 158, 0.28)',
      orb1: 'radial-gradient(circle, rgba(64, 174, 118, 0.34) 0%, rgba(24, 92, 62, 0.11) 54%, transparent 75%)',
      orb2: 'radial-gradient(circle, rgba(96, 168, 114, 0.28) 0%, rgba(36, 84, 54, 0.09) 56%, transparent 76%)'
    },
    {
      id: 'sea_salt',
      category: 'base',
      price: 200,
      name: 'Морская соль',
      rarity: 'common',
      rarityLabel: 'Обычная',
      desc: 'Стеклянный стакан цвета морского бриза с белым воском и прохладным бирюзовым отблеском',
      unlockHint: 'Свежий морской воздух',
      body: ['#367f8c', '#9ee6ee', '#275e6b'],
      waxTop: '#e8fbff',
      waxPool: '#ffffff',
      flame: ['#ffffff', '#9ef5ff', '#38b6d8'],
      flameInner: '#ffffff',
      halo: ['#a8f2ff', '#3bb4d6'],
      ringColor: '#7be0ec',
      glowCss: 'rgba(116, 224, 236, 0.32)',
      orb1: 'radial-gradient(circle, rgba(62, 198, 216, 0.36) 0%, rgba(24, 96, 118, 0.12) 54%, transparent 75%)',
      orb2: 'radial-gradient(circle, rgba(132, 226, 238, 0.28) 0%, rgba(36, 98, 116, 0.09) 56%, transparent 76%)'
    },

    // ---- РЕДКИЕ (3) ----
    {
      id: 'ice_crystal',
      category: 'rare',
      price: 260,
      name: 'Ледяной кристалл',
      rarity: 'rare',
      rarityLabel: 'Редкая',
      desc: 'Гранёная геометрическая ледяная призма с холодным голубым пламенем и ледяным ореолом',
      unlockHint: 'Редкая призма',
      hasStars: true,
      body: ['#285a8f', '#8dd8ff', '#1e426c'],
      waxTop: '#ccf0ff',
      waxPool: '#ecfbff',
      flame: ['#ffffff', '#8ad8ff', '#257eff'],
      flameInner: '#ffffff',
      halo: ['#a6e2ff', '#3592ff'],
      ringColor: '#7ac4ff',
      glowCss: 'rgba(104, 186, 255, 0.38)',
      orb1: 'radial-gradient(circle, rgba(64, 154, 244, 0.38) 0%, rgba(22, 74, 154, 0.12) 54%, transparent 75%)',
      orb2: 'radial-gradient(circle, rgba(102, 188, 252, 0.3) 0%, rgba(34, 88, 164, 0.09) 56%, transparent 76%)'
    },
    {
      id: 'rose_quartz',
      category: 'rare',
      price: 340,
      name: 'Розовый кварц',
      rarity: 'rare',
      rarityLabel: 'Редкая',
      desc: 'Прозрачный гранёный минерал розового кварца с мягким жемчужно-розовым сиянием',
      unlockHint: 'Кристалл гармонии',
      hasStars: true,
      body: ['#9c4674', '#ffadd6', '#6c2c52'],
      waxTop: '#ffe0f0',
      waxPool: '#fff2f9',
      flame: ['#ffffff', '#ffb8e0', '#ec52a4'],
      flameInner: '#ffffff',
      halo: ['#ffc4e6', '#eb5ca8'],
      ringColor: '#ff9ed2',
      glowCss: 'rgba(255, 146, 206, 0.38)',
      orb1: 'radial-gradient(circle, rgba(242, 114, 182, 0.38) 0%, rgba(132, 42, 98, 0.12) 54%, transparent 75%)',
      orb2: 'radial-gradient(circle, rgba(255, 178, 218, 0.28) 0%, rgba(124, 54, 102, 0.09) 56%, transparent 76%)'
    },
    {
      id: 'amber_lantern',
      category: 'rare',
      price: 420,
      name: 'Янтарный светильник',
      rarity: 'rare',
      rarityLabel: 'Редкая',
      desc: 'Латунный каркас с тёплым балтийским янтарём внутри и глубоким медовым лучом',
      unlockHint: '7 часов фокуса',
      hasStars: true,
      body: ['#8e4812', '#f6a844', '#582808'],
      waxTop: '#ffdf9e',
      waxPool: '#fff1c8',
      flame: ['#ffffff', '#ffd068', '#eb6218'],
      flameInner: '#ffffff',
      halo: ['#ffd274', '#e86e20'],
      ringColor: '#f6b856',
      glowCss: 'rgba(246, 178, 76, 0.4)',
      orb1: 'radial-gradient(circle, rgba(242, 158, 56, 0.4) 0%, rgba(136, 68, 18, 0.13) 54%, transparent 75%)',
      orb2: 'radial-gradient(circle, rgba(252, 204, 104, 0.28) 0%, rgba(118, 74, 24, 0.09) 56%, transparent 76%)'
    },

    // ---- ЭПИЧЕСКИЕ (3) ----
    {
      id: 'obsidian_gold',
      category: 'epic',
      price: 540,
      name: 'Обсидиан и золото',
      rarity: 'epic',
      rarityLabel: 'Эпическая',
      desc: 'Тёмный матовый сосуд с тонкими золотыми прожилками кинцуги и ярким золотистым огнём',
      unlockHint: 'Мастерство кинцуги',
      body: ['#141720', '#2b3140', '#0c0e14'],
      waxTop: '#f3d082',
      waxPool: '#ffecb8',
      flame: ['#ffffff', '#ffdc70', '#d9841c'],
      flameInner: '#ffffff',
      halo: ['#ffe28a', '#cf8c26'],
      ringColor: '#ecc56e',
      glowCss: 'rgba(236, 197, 110, 0.36)',
      orb1: 'radial-gradient(circle, rgba(218, 168, 72, 0.36) 0%, rgba(108, 74, 26, 0.12) 54%, transparent 75%)',
      orb2: 'radial-gradient(circle, rgba(72, 84, 118, 0.34) 0%, rgba(28, 34, 54, 0.1) 56%, transparent 76%)'
    },
    {
      id: 'amethyst',
      category: 'epic',
      price: 680,
      name: 'Аметист',
      rarity: 'epic',
      rarityLabel: 'Эпическая',
      desc: 'Свеча в форме необработанного фиолетового кристалла с внутренним неоново-сиреневым свечением',
      unlockHint: 'Кристальная сила',
      hasStars: true,
      body: ['#3a1d68', '#a16ef8', '#251046'],
      waxTop: '#dcbcff',
      waxPool: '#f4e6ff',
      flame: ['#ffffff', '#e69eff', '#843ef7'],
      flameInner: '#ffffff',
      halo: ['#dfabff', '#8a46f5'],
      ringColor: '#c38eff',
      glowCss: 'rgba(186, 128, 255, 0.4)',
      orb1: 'radial-gradient(circle, rgba(144, 86, 232, 0.38) 0%, rgba(62, 28, 128, 0.12) 54%, transparent 75%)',
      orb2: 'radial-gradient(circle, rgba(196, 116, 240, 0.28) 0%, rgba(84, 38, 146, 0.09) 56%, transparent 76%)'
    },
    {
      id: 'aurora',
      category: 'epic',
      price: 860,
      name: 'Северное сияние',
      rarity: 'legendary',
      rarityLabel: 'Эпическая',
      desc: 'Витая скульптурная стеклянная свеча с переливающимся бирюзово-фиолетовым пламенем',
      unlockHint: 'Энергия Авроры',
      hasStars: true,
      body: ['#1b5a63', '#5eecc7', '#5b3c9e'],
      waxTop: '#a4fce4',
      waxPool: '#d8fff4',
      flame: ['#ffffff', '#6ef5cc', '#9c6eff'],
      flameInner: '#f0fffc',
      halo: ['#7ef5d4', '#8e62f2'],
      ringColor: '#76eccb',
      glowCss: 'rgba(118, 236, 203, 0.4)',
      orb1: 'radial-gradient(circle, rgba(58, 208, 168, 0.36) 0%, rgba(24, 104, 96, 0.12) 54%, transparent 75%)',
      orb2: 'radial-gradient(circle, rgba(138, 92, 236, 0.34) 0%, rgba(56, 36, 126, 0.1) 56%, transparent 76%)'
    },

    // ---- НОВОГОДНИЕ ЛИМИТИРОВАННЫЕ (3) ----
    {
      id: 'ny_spruce',
      category: 'holiday',
      holiday: true,
      price: 600,
      name: 'Ёлочная свеча',
      rarity: 'holiday',
      rarityLabel: 'Новый год • Лимит',
      desc: 'Глубокий хвойный столбик с золотой гирляндой, заснеженной кромкой и тёплой звездой огня',
      unlockHint: 'Зимняя лимитированная серия',
      hasStars: true,
      body: ['#0f4438', '#2a8c6c', '#0b2d26'],
      waxTop: '#e8fbf4',
      waxPool: '#fff2cc',
      drip: '#f0fcff',
      flame: ['#ffffff', '#ffe388', '#f59e0b'],
      flameInner: '#ffffff',
      halo: ['#ffe596', '#38c896'],
      ringColor: '#ffd878',
      glowCss: 'rgba(255, 212, 114, 0.38)',
      orb1: 'radial-gradient(circle, rgba(36, 158, 122, 0.38) 0%, rgba(14, 76, 62, 0.12) 54%, transparent 75%)',
      orb2: 'radial-gradient(circle, rgba(246, 188, 78, 0.32) 0%, rgba(124, 78, 22, 0.1) 56%, transparent 76%)'
    },
    {
      id: 'ny_gingerbread',
      category: 'holiday',
      holiday: true,
      price: 780,
      name: 'Пряничный огонёк',
      rarity: 'holiday',
      rarityLabel: 'Новый год • Лимит',
      desc: 'Уютная кружка тёплого пряника с глазурью, палочкой корицы и золотистым пламенем камина',
      unlockHint: 'Зимняя лимитированная серия',
      hasStars: true,
      body: ['#6e3718', '#b86832', '#4a220e'],
      waxTop: '#fff3df',
      waxPool: '#ffe4b4',
      flame: ['#ffffff', '#ffc862', '#e05818'],
      flameInner: '#fffdf2',
      halo: ['#ffd47a', '#eb6b24'],
      ringColor: '#f6bd68',
      glowCss: 'rgba(246, 178, 86, 0.4)',
      orb1: 'radial-gradient(circle, rgba(226, 128, 56, 0.38) 0%, rgba(114, 52, 20, 0.12) 54%, transparent 75%)',
      orb2: 'radial-gradient(circle, rgba(252, 206, 116, 0.3) 0%, rgba(122, 74, 24, 0.09) 56%, transparent 76%)'
    },
    {
      id: 'ny_frost_crystal',
      category: 'holiday',
      holiday: true,
      price: 1080,
      name: 'Морозный бриллиант',
      rarity: 'holiday',
      rarityLabel: 'Новый год • Лимит',
      desc: 'Хрустальный зимний бокал с узором инея, снежными блёстками и морозно-золотым пламенем',
      unlockHint: 'Зимняя лимитированная серия',
      hasStars: true,
      body: ['#24567e', '#8ce0ff', '#163858'],
      waxTop: '#e8f9ff',
      waxPool: '#fff6da',
      flame: ['#ffffff', '#94e4ff', '#ffd56b'],
      flameInner: '#ffffff',
      halo: ['#bfefff', '#ffd26a'],
      ringColor: '#96e4ff',
      glowCss: 'rgba(148, 224, 255, 0.44)',
      orb1: 'radial-gradient(circle, rgba(96, 198, 252, 0.4) 0%, rgba(28, 86, 152, 0.13) 54%, transparent 75%)',
      orb2: 'radial-gradient(circle, rgba(255, 214, 120, 0.3) 0%, rgba(126, 86, 26, 0.1) 56%, transparent 76%)'
    },

    // ---- СЕКРЕТНЫЕ (4 — сначала скрытое достижение, затем покупка за Искры) ----
    {
      id: 'night_owl',
      category: 'secret',
      price: 320,
      name: 'Ночная сова',
      rarity: 'secret',
      rarityLabel: 'Секретная',
      desc: 'Готический ночной фонарь с лунным серебристо-синим пламенем',
      unlockHint: 'Завершите сессию между 00:00 и 05:00',
      hasStars: true,
      body: ['#17203d', '#3e5494', '#0e1428'],
      waxTop: '#c4d6ff',
      waxPool: '#e6eeff',
      flame: ['#ffffff', '#b8d4ff', '#5d7af2'],
      flameInner: '#ffffff',
      halo: ['#bdd4ff', '#5472eb'],
      ringColor: '#98b4ff',
      glowCss: 'rgba(134, 162, 252, 0.38)',
      orb1: 'radial-gradient(circle, rgba(72, 102, 212, 0.38) 0%, rgba(24, 38, 104, 0.12) 54%, transparent 75%)',
      orb2: 'radial-gradient(circle, rgba(128, 148, 224, 0.28) 0%, rgba(42, 54, 114, 0.09) 56%, transparent 76%)'
    },
    {
      id: 'early_bird',
      category: 'secret',
      price: 320,
      name: 'Ранняя пташка',
      rarity: 'secret',
      rarityLabel: 'Секретная',
      desc: 'Округлая рассветная сфера с персиково-золотым свечением',
      unlockHint: 'Завершите сессию между 05:00 и 08:30',
      body: ['#a6504a', '#f9b08e', '#7e3636'],
      waxTop: '#ffd9c2',
      waxPool: '#ffefe3',
      flame: ['#fffdf0', '#ffd27a', '#f26d5c'],
      flameInner: '#ffffff',
      halo: ['#ffd0a4', '#f07c64'],
      ringColor: '#f8b28c',
      glowCss: 'rgba(248, 174, 134, 0.36)',
      orb1: 'radial-gradient(circle, rgba(232, 132, 98, 0.36) 0%, rgba(128, 56, 44, 0.12) 54%, transparent 75%)',
      orb2: 'radial-gradient(circle, rgba(240, 178, 96, 0.28) 0%, rgba(118, 76, 32, 0.09) 56%, transparent 76%)'
    },
    {
      id: 'marathoner',
      category: 'secret',
      price: 520,
      name: 'Марафонец',
      rarity: 'secret',
      rarityLabel: 'Секретная',
      desc: 'Высокий бронзово-стеклянный факел с мощным двойным огнём',
      unlockHint: '4 завершённые сессии за один день',
      hasStars: true,
      body: ['#734326', '#d89b62', '#4c2814'],
      waxTop: '#ffcf9e',
      waxPool: '#ffebd4',
      flame: ['#fffbe6', '#ffaa4a', '#e63956'],
      flameInner: '#ffffff',
      halo: ['#ffaa70', '#e03e58'],
      ringColor: '#f28c6e',
      glowCss: 'rgba(242, 126, 98, 0.38)',
      orb1: 'radial-gradient(circle, rgba(224, 96, 72, 0.36) 0%, rgba(116, 38, 34, 0.12) 54%, transparent 75%)',
      orb2: 'radial-gradient(circle, rgba(232, 152, 78, 0.28) 0%, rgba(116, 66, 26, 0.09) 56%, transparent 76%)'
    },
    {
      id: 'week_of_fire',
      category: 'secret',
      price: 750,
      name: 'Неделя огня',
      rarity: 'secret',
      rarityLabel: 'Секретная',
      desc: 'Огненная чаша-жаровня с ярким пламенем феникса',
      unlockHint: 'Серия 7 дней подряд с завершённой сессией',
      hasStars: true,
      body: ['#4f1e14', '#c95e2c', '#2d100a'],
      waxTop: '#ffe09c',
      waxPool: '#fff3cc',
      flame: ['#ffffff', '#ffe066', '#ff471a'],
      flameInner: '#ffffff',
      halo: ['#ffd868', '#f25222'],
      ringColor: '#ffb84d',
      glowCss: 'rgba(255, 168, 64, 0.44)',
      orb1: 'radial-gradient(circle, rgba(238, 122, 46, 0.4) 0%, rgba(132, 48, 18, 0.13) 54%, transparent 75%)',
      orb2: 'radial-gradient(circle, rgba(244, 184, 72, 0.32) 0%, rgba(124, 80, 22, 0.1) 56%, transparent 76%)'
    },

    // ---- ЭКСКЛЮЗИВНАЯ КОЛЛЕКЦИЯ KAIRO PRO (5) ----
    {
      id: 'pro_sakura_lantern',
      category: 'pro',
      proOnly: true,
      price: 0,
      name: 'Фонарь Сакуры',
      rarity: 'pro',
      rarityLabel: 'Kairo Pro ✦',
      desc: 'Изящный японский стеклянный фонарь с лепестками сакуры внутри и мягким розово-золотым пламенем',
      unlockHint: 'Входит в подписку Kairo Pro ✦',
      hasStars: true,
      body: ['#7e315c', '#f7a0cc', '#4b1a36'],
      waxTop: '#ffe0f0',
      waxPool: '#fff3f9',
      flame: ['#ffffff', '#ffc4e2', '#f45ba2'],
      flameInner: '#ffffff',
      halo: ['#ffd2ea', '#eb62a8'],
      ringColor: '#ff9ece',
      glowCss: 'rgba(255, 148, 206, 0.44)',
      orb1: 'radial-gradient(circle, rgba(246, 122, 186, 0.42) 0%, rgba(128, 42, 92, 0.13) 54%, transparent 75%)',
      orb2: 'radial-gradient(circle, rgba(255, 202, 226, 0.32) 0%, rgba(118, 52, 94, 0.1) 56%, transparent 76%)'
    },
    {
      id: 'pro_astral_crystal',
      category: 'pro',
      proOnly: true,
      price: 0,
      name: 'Астральный кристалл',
      rarity: 'pro',
      rarityLabel: 'Kairo Pro ✦',
      desc: 'Парящий гранёный фиолетово-синий кристалл со звёздным ядром и космическим пламенем',
      unlockHint: 'Входит в подписку Kairo Pro ✦',
      hasStars: true,
      body: ['#282c78', '#8e7dff', '#1a194a'],
      waxTop: '#dcd8ff',
      waxPool: '#f4f2ff',
      flame: ['#ffffff', '#a4c8ff', '#8b5cf6'],
      flameInner: '#ffffff',
      halo: ['#c4d8ff', '#7c4dff'],
      ringColor: '#a89cff',
      glowCss: 'rgba(154, 136, 255, 0.46)',
      orb1: 'radial-gradient(circle, rgba(126, 114, 252, 0.42) 0%, rgba(44, 38, 128, 0.14) 54%, transparent 75%)',
      orb2: 'radial-gradient(circle, rgba(102, 186, 255, 0.34) 0%, rgba(36, 62, 132, 0.1) 56%, transparent 76%)'
    },
    {
      id: 'pro_plasma_heart',
      category: 'pro',
      proOnly: true,
      price: 0,
      name: 'Плазменное сердце',
      rarity: 'pro',
      rarityLabel: 'Kairo Pro ✦',
      desc: 'Неоновая сфера с электрическими дугами, пульсирующим плазменным ядром и цианово-маджентовым огнём',
      unlockHint: 'Входит в подписку Kairo Pro ✦',
      hasStars: true,
      body: ['#143e66', '#4ef2ff', '#5e1a68'],
      waxTop: '#b6fbff',
      waxPool: '#ffffff',
      flame: ['#ffffff', '#6ef6ff', '#ff47c2'],
      flameInner: '#ffffff',
      halo: ['#80f8ff', '#f042ba'],
      ringColor: '#66f2ff',
      glowCss: 'rgba(92, 238, 255, 0.46)',
      orb1: 'radial-gradient(circle, rgba(64, 226, 252, 0.42) 0%, rgba(22, 86, 134, 0.14) 54%, transparent 75%)',
      orb2: 'radial-gradient(circle, rgba(242, 74, 198, 0.34) 0%, rgba(112, 28, 96, 0.11) 56%, transparent 76%)'
    },
    {
      id: 'pro_northern_crown',
      category: 'pro',
      proOnly: true,
      price: 0,
      name: 'Северная корона',
      rarity: 'pro',
      rarityLabel: 'Kairo Pro ✦',
      desc: 'Ледяная хрустальная корона с переливами северного сияния и кристально-бирюзовым пламенем',
      unlockHint: 'Входит в подписку Kairo Pro ✦',
      hasStars: true,
      body: ['#145664', '#72f6de', '#3d3086'],
      waxTop: '#d2fff6',
      waxPool: '#f2fffe',
      flame: ['#ffffff', '#7cfce0', '#7e6bff'],
      flameInner: '#ffffff',
      halo: ['#94fce6', '#6e5ef2'],
      ringColor: '#7cf5dc',
      glowCss: 'rgba(116, 245, 220, 0.44)',
      orb1: 'radial-gradient(circle, rgba(72, 234, 198, 0.4) 0%, rgba(20, 96, 98, 0.13) 54%, transparent 75%)',
      orb2: 'radial-gradient(circle, rgba(128, 96, 248, 0.34) 0%, rgba(48, 36, 124, 0.1) 56%, transparent 76%)'
    },
    {
      id: 'pro_solar_eclipse',
      category: 'pro',
      proOnly: true,
      price: 0,
      name: 'Солнечное затмение',
      rarity: 'pro',
      rarityLabel: 'Kairo Pro ✦',
      desc: 'Обсидиановая сфера в парящей золотой орбите с пылающей солнечной короной',
      unlockHint: 'Входит в подписку Kairo Pro ✦',
      hasStars: true,
      hasPatronSparkles: true,
      body: ['#0a0b12', '#1f2230', '#05060a'],
      waxTop: '#ffd978',
      waxPool: '#fff5cc',
      flame: ['#ffffff', '#ffcf5c', '#f95316'],
      flameInner: '#ffffff',
      halo: ['#ffe084', '#f06418'],
      ringColor: '#ffcb56',
      glowCss: 'rgba(255, 188, 66, 0.48)',
      orb1: 'radial-gradient(circle, rgba(252, 178, 56, 0.44) 0%, rgba(136, 62, 16, 0.14) 54%, transparent 75%)',
      orb2: 'radial-gradient(circle, rgba(255, 224, 134, 0.32) 0%, rgba(92, 54, 18, 0.1) 56%, transparent 76%)'
    },

    // ---- ЭКСКЛЮЗИВ МЕЦЕНАТА (1) ----
    {
      id: 'patron_gold',
      category: 'patron',
      patronOnly: true,
      price: 0,
      name: 'Меценат',
      rarity: 'patron',
      rarityLabel: 'Меценат • Легендарная',
      desc: 'Парящий золотисто-хрустальный обелиск в ажурной золотой оправе с двойным бело-золотым пламенем, лучистым ореолом и орбитой искр',
      unlockHint: 'Награда статуса Меценат ✦',
      hasStars: true,
      hasPatronSparkles: true,
      body: ['#8e6418', '#ffd97a', '#5a3c0a'],
      waxTop: '#fff3c4',
      waxPool: '#fffbe6',
      flame: ['#ffffff', '#ffe47a', '#f59e0b'],
      flameInner: '#ffffff',
      halo: ['#ffea94', '#e8a224'],
      ringColor: '#ffd978',
      glowCss: 'rgba(255, 212, 104, 0.46)',
      orb1: 'radial-gradient(circle, rgba(255, 206, 84, 0.42) 0%, rgba(148, 96, 22, 0.14) 54%, transparent 75%)',
      orb2: 'radial-gradient(circle, rgba(255, 234, 152, 0.34) 0%, rgba(128, 86, 24, 0.1) 56%, transparent 76%)'
    }
  ];

  // ---- КОНФИГУРАЦИЯ KAIRO PRO, МЕЦЕНАТ И КАТАЛОГ ТОВАРОВ ----
  const PRO_THEMES = [
    'aurora', 'obsidian_gold', 'sakura_neon', 'lavender_mist',
    'deep_space', 'neon_rain', 'emerald_forest', 'sunset_amber'
  ];
  const PRO_CARD_STYLES = ['crystal', 'capsule'];
  const PRO_CANDLE_IDS = [
    'pro_sakura_lantern', 'pro_astral_crystal', 'pro_plasma_heart',
    'pro_northern_crown', 'pro_solar_eclipse'
  ];
  const PRO_APP_ICON_IDS = ['sakura', 'aurora', 'space', 'obsidian', 'neon_rain'];
  const PATRON_APP_ICON_IDS = ['patron'];
  const PRO_RANK_EFFECT_IDS = [];

  const PRO_PRODUCTS = {
    pro_trial_1d: {
      id: 'pro_trial_1d',
      title: 'Kairo Pro · Первый день за 1 ₽',
      priceLabel: '1 ₽',
      desc: 'Полный доступ ко всем живым темам, эксклюзивным Pro-свечам, иконкам и глубокой статистике на 24 часа (доступно один раз).'
    },
    pro_month: {
      id: 'pro_month',
      title: 'Kairo Pro · 1 месяц',
      priceLabel: '149 ₽ / мес',
      desc: 'Живые темы с анимациями, эксклюзивные Pro-свечи, тематические иконки и глубокая статистика за 30 дней и год.'
    },
    pro_year: {
      id: 'pro_year',
      title: 'Kairo Pro · 1 год (Выгодно -45%)',
      priceLabel: '990 ₽ / год',
      desc: 'Полный доступ к Kairo Pro на 365 дней с максимальной экономией.'
    },
    pro_lifetime: {
      id: 'pro_lifetime',
      title: 'Kairo Pro · Навсегда (Ранний доступ)',
      priceLabel: '1 490 ₽',
      desc: 'Вечный Kairo Pro без продлений + эксклюзивный статус «Меценат ✦», золотая аура и легендарная свеча.'
    },
    sparks_150: {
      id: 'sparks_150',
      title: 'Горсть Искр (+150 ✦)',
      priceLabel: '49 ₽',
      desc: 'Мгновенное пополнение баланса на 150 Искр фокуса.'
    },
    sparks_500: {
      id: 'sparks_500',
      title: 'Мешок Искр (+500 ✦)',
      priceLabel: '129 ₽',
      desc: 'Мгновенное пополнение баланса на 500 Искр фокуса.'
    },
    sparks_1500: {
      id: 'sparks_1500',
      title: 'Сундук Искр (+1 500 ✦)',
      priceLabel: '299 ₽',
      desc: 'Мгновенное пополнение баланса на 1 500 Искр фокуса.'
    },
    patron_pack: {
      id: 'patron_pack',
      title: 'Статус «Меценат ✦» + 500 Искр',
      priceLabel: '490 ₽',
      desc: 'Поддержка разработки Kairo: золотой бейдж «Меценат ✦», хрустальная аура профиля, легендарная свеча «Меценат» и +500 ✦.'
    }
  };

  // ---- 5 СЕКУНДОМЕРОВ-СВЕЧЕЙ РАЗНОЙ РЕДКОСТИ ----
  const STOPWATCH_TIERS = [
    {
      id: 'sw_classic',
      price: 0,
      name: 'Классическая свеча',
      rarity: 'common',
      rarityLabel: 'Обычный',
      desc: 'Прозрачный лабораторный стеклянный стакан с чистым золотым пламенем отсчёта',
      unlockHint: 'Доступен бесплатно со старта',
      body: ['#a6b6cc', '#e4ecf7', '#7b8ca4'],
      waxTop: '#f5f9ff',
      flame: ['#ffffff', '#ffd06b', '#f28222'],
      flameInner: '#ffffff',
      halo: ['#ffe08a', '#f28c28'],
      ringColor: '#98c4ff',
      glowCss: 'rgba(148, 198, 255, 0.28)',
      orb1: 'radial-gradient(circle, rgba(132, 182, 248, 0.34) 0%, rgba(52, 86, 148, 0.11) 54%, transparent 75%)',
      orb2: 'radial-gradient(circle, rgba(242, 184, 92, 0.26) 0%, rgba(108, 74, 28, 0.08) 56%, transparent 76%)'
    },
    {
      id: 'sw_amber_beacon',
      price: 180,
      name: 'Янтарный маяк',
      rarity: 'uncommon',
      rarityLabel: 'Необычный',
      desc: 'Башня-маяк из тёплого янтарного стекла с медным ободом и устойчивым лучом',
      unlockHint: '3 часа фокуса (180 ✦)',
      body: ['#9e5214', '#f2aa48', '#68300a'],
      waxTop: '#ffe0a2',
      flame: ['#ffffff', '#ffcb5a', '#e85a14'],
      flameInner: '#fffef2',
      halo: ['#ffd070', '#eb6a1a'],
      ringColor: '#f4b854',
      glowCss: 'rgba(244, 178, 72, 0.36)',
      orb1: 'radial-gradient(circle, rgba(240, 158, 52, 0.38) 0%, rgba(134, 68, 18, 0.12) 54%, transparent 75%)',
      orb2: 'radial-gradient(circle, rgba(252, 206, 114, 0.28) 0%, rgba(114, 68, 22, 0.09) 56%, transparent 76%)'
    },
    {
      id: 'sw_crystal_lantern',
      price: 480,
      name: 'Хрустальный фонарь',
      rarity: 'rare',
      rarityLabel: 'Редкий',
      desc: 'Восьмигранный хрустальный фонарь с алмазной огранкой и холодным сапфировым огнём',
      unlockHint: '8 часов фокуса (480 ✦)',
      hasStars: true,
      body: ['#285c94', '#98e2ff', '#1b3e68'],
      waxTop: '#daf5ff',
      flame: ['#ffffff', '#8ee2ff', '#2c7eff'],
      flameInner: '#ffffff',
      halo: ['#a8e8ff', '#3b8eff'],
      ringColor: '#78d0ff',
      glowCss: 'rgba(116, 204, 255, 0.4)',
      orb1: 'radial-gradient(circle, rgba(64, 174, 248, 0.4) 0%, rgba(22, 84, 158, 0.13) 54%, transparent 75%)',
      orb2: 'radial-gradient(circle, rgba(138, 218, 255, 0.3) 0%, rgba(36, 98, 168, 0.09) 56%, transparent 76%)'
    },
    {
      id: 'sw_astral_torch',
      price: 900,
      name: 'Астральный факел',
      rarity: 'epic',
      rarityLabel: 'Эпический',
      desc: 'Астрономический сосуд с кольцами орбиты и двуцветным неоново-фиолетовым пламенем',
      unlockHint: '15 часов фокуса (900 ✦)',
      hasStars: true,
      body: ['#361b66', '#9e6ef8', '#220e44'],
      waxTop: '#e0c6ff',
      flame: ['#ffffff', '#80f6ff', '#9c4eff'],
      flameInner: '#ffffff',
      halo: ['#9beeff', '#9c52ff'],
      ringColor: '#c394ff',
      glowCss: 'rgba(182, 134, 255, 0.44)',
      orb1: 'radial-gradient(circle, rgba(146, 84, 242, 0.4) 0%, rgba(62, 26, 134, 0.13) 54%, transparent 75%)',
      orb2: 'radial-gradient(circle, rgba(96, 224, 244, 0.32) 0%, rgba(36, 92, 138, 0.1) 56%, transparent 76%)'
    },
    {
      id: 'sw_ny_star',
      price: 1440,
      holiday: true,
      name: 'Новогодняя свеча-звезда',
      rarity: 'holiday',
      rarityLabel: 'Легендарный • Новый год',
      desc: 'Хрустальный подсвечник со звездой, золотыми искрами и праздничным ледяным сиянием',
      unlockHint: '24 часа фокуса (1 440 ✦)',
      hasStars: true,
      body: ['#1b4d6e', '#76d8ff', '#122f46'],
      waxTop: '#e8faff',
      flame: ['#ffffff', '#ffe684', '#5cd6ff'],
      flameInner: '#ffffff',
      halo: ['#ffe89e', '#6ad8ff'],
      ringColor: '#ffe088',
      glowCss: 'rgba(255, 222, 128, 0.48)',
      orb1: 'radial-gradient(circle, rgba(102, 206, 255, 0.42) 0%, rgba(28, 92, 152, 0.14) 54%, transparent 75%)',
      orb2: 'radial-gradient(circle, rgba(255, 206, 98, 0.38) 0%, rgba(138, 86, 22, 0.12) 56%, transparent 76%)'
    }
  ];

  const FOCUS_RING_CIRCUMFERENCE = 2 * Math.PI * 126;
  const PLAY_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>';
  const PAUSE_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"></rect><rect x="14" y="4" width="4" height="16" rx="1"></rect></svg>';
  const LOCK_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>';

  // ==================== СОСТОЯНИЕ ПРИЛОЖЕНИЯ ====================

  const prefs = Storage.getPrefs();
  const focusInit = Storage.getFocusData();
  const today = stripTime(new Date());

  const state = {
    activeSection: ['calendar', 'habits', 'focus', 'stats', 'countdown'].includes(prefs.activeSection) ? prefs.activeSection : 'calendar',
    calendarView: ['month', 'week', '3day', 'day'].includes(prefs.calendarView) ? prefs.calendarView : 'week',
    soundEnabled: prefs.soundEnabled !== false,
    lastTodayKey: toDateKey(today),
    currentDate: new Date(today.getTime()),
    miniCalMonth: new Date(today.getFullYear(), today.getMonth(), 1),
    habitsWeekStart: startOfWeekMonday(today),
    selectedTaskColor: 'blue',
    selectedTaskPriority: 'medium',
    editingSubtasks: [],
    selectedHabitColor: 'emerald',
    selectedHabitEmoji: '💧',
    selectedHabitDays: [0, 1, 2, 3, 4, 5, 6],
    openDayModalDate: null,
    habitMonthModalId: null,
    habitMonthDate: new Date(today.getFullYear(), today.getMonth(), 1),
    shouldAutoScrollTimeGrid: true,
    lastCompletedKey: null,
    lastCreatedId: null,
    authMode: 'login', // 'login' | 'register'
    settingsTab: 'profile', // 'profile' | 'appearance' | 'sync' | 'audio' | 'about'
    syncSuccessTimer: null,
    focusTab: 'pomodoro', // 'pomodoro' | 'stopwatch' | 'stats'
    focusShopTab: 'candles', // 'candles' | 'stopwatches'
    focusStatsSource: 'all', // 'all' | 'pomodoro' | 'stopwatch'
    focusStatsPeriod: 7, // 7 | 30 | 365
    focusStatsMetric: 'focus', // 'focus' | 'tasks' | 'habits'
    contextTarget: null, // { taskId, occurrenceDate }
    rescheduleTarget: null, // { taskId, occurrenceDate }
    subtasksPopoverTaskId: null,
    suppressClickUntil: 0,
    appearance: {
      theme: VALID_THEMES.includes(prefs.theme) ? prefs.theme : 'midnight',
      cardStyle: VALID_CARD_STYLES.includes(prefs.cardStyle) ? prefs.cardStyle : 'liquid',
      appIcon: VALID_APP_ICONS.includes(prefs.appIcon) ? prefs.appIcon : 'classic',
      calendarZoom: Math.max(0.65, Math.min(1.6, Number(prefs.calendarZoom) || 1)),
      monthZoom: Math.max(0.65, Math.min(1.5, Number(prefs.monthZoom) || 1)),
      hideHabitsInMonth: Boolean(prefs.hideHabitsInMonth),
      accent: prefs.accent || 'classic',
      glassStyle: prefs.glassStyle || 'standard',
      calendarDensity: prefs.calendarDensity || 'standard',
      showTaskPriority: prefs.showTaskPriority !== false,
      seasonalEffects: prefs.seasonalEffects !== false,
      smoothMode: Boolean(prefs.smoothMode)
    },
    audio: {
      master: Number.isFinite(Number(prefs.masterVolume)) ? prefs.masterVolume : 100,
      ui: Number.isFinite(Number(prefs.uiVolume)) ? prefs.uiVolume : 100,
      timer: Number.isFinite(Number(prefs.timerVolume)) ? prefs.timerVolume : 100,
      ambient: Number.isFinite(Number(prefs.ambientVolume)) ? prefs.ambientVolume : 100
    },
    profile: {
      name: prefs.profileName || '',
      avatar: prefs.profileAvatar || '',
      activeRankEffect: prefs.activeRankEffect || 'none',
      focusCurrency: Number(focusInit.focusCurrency || prefs.focusCurrency) || 0
    },
    notifications: {
      enabled: Boolean(prefs.notificationsEnabled),
      defaultReminder: REMINDER_LABELS[String(prefs.defaultReminder)] ? String(prefs.defaultReminder) : '15'
    },
    datePicker: {
      viewMonth: new Date(today.getFullYear(), today.getMonth(), 1, 12, 0, 0),
      selectedKey: toDateKey(today),
      onSelect: null
    },
    timePicker: {
      hour: 10,
      minute: 0,
      onSelect: null
    },
    focus: {
      focusMinutes: focusInit.lastMinutes || 30,
      breakMinutes: focusInit.lastBreakMinutes || 5,
      cycles: focusInit.lastCycles || 1,
      phase: 'focus', // 'focus' | 'break'
      currentCycle: 1, // 1..cycles (для перерыва: номер перерыва 1..cycles-1)
      phaseTotalMs: (focusInit.lastMinutes || 30) * 60 * 1000,
      remainingMs: (focusInit.lastMinutes || 30) * 60 * 1000,
      status: 'idle', // 'idle' | 'running' | 'paused'
      sessionStartTimestamp: null,
      endTimestamp: null,
      intervalId: null,
      renderedTierId: null,
      selectedCandleId: focusInit.selectedCandleId || 'classic_wax',
      candleCategory: 'all',
      shelfPeriod: 'today',
      shelfVisibleLimit: 24,
      stageOffscreen: false,
      selectedShelfSessionId: null,
      mixer: Object.assign({ crackle: 0, rain: 0, brown: 0, wind: 0, onlyDuringTimer: true, sfxEnabled: true }, focusInit.soundMixer || {}),
      zenMode: false,
      selectedTaskId: null,
      completedTaskOffer: null,
      lastRenderedClock: '',
      lastGallerySig: '',
      lastStopwatchShopSig: '',
      lastShelfSig: '',
      igniteTimer: null,
      extinguishTimer: null,
      pendingCandleUnlockId: null,
      pipWindow: null,
      pipEls: null
    },
    stopwatch: {
      accumulatedMs: 0,
      startTimestamp: null,
      running: false,
      stageOffscreen: false,
      rafId: null,
      saving: false,
      selectedTaskId: null,
      activeStopwatchId: focusInit.activeStopwatchId || 'sw_classic',
      renderedSwId: null,
      igniteTimer: null,
      extinguishTimer: null,
      lastRenderRealMs: 0,
      lastMainText: '',
      lastMsText: '',
      lastEarnedMins: -1,
      laps: [] // [{ lapNumber, splitMs, totalMs }]
    },
    taskRepeat: {
      mode: 'none',
      days: [],
      interval: 1,
      endMode: 'forever',
      endDate: ''
    },
    goals: {
      expanded: false,
      periodType: 'week', // 'week' | 'month'
      weekStart: startOfWeekMonday(today),
      monthDate: new Date(today.getFullYear(), today.getMonth(), 1, 12, 0, 0),
      selectedColor: 'blue',
      selectedMode: 'check',
      selectedPeriodType: 'week'
    },
    countdown: {
      timerId: null,
      selectedIcon: 'star',
      selectedColor: 'blue',
      selectedMode: 'days'
    },
    monetization: {
      preview: { active: false, kind: null, id: null, label: '' },
      pendingPurchaseId: null,
      adTimerId: null,
      adActive: false,
      boostTimerId: null
    },
    renderedSections: { calendar: false, habits: false, focus: false, stats: false, countdown: false },
    dirtySections: { calendar: true, habits: true, focus: true, stats: true, countdown: true }
  };

  // ==================== ССЫЛКИ НА DOM ====================

  const dom = {
    appSplash: document.getElementById('appSplash'),
    appSplashProgress: document.getElementById('appSplashProgress'),
    seasonalSnowCanvas: document.getElementById('seasonalSnowCanvas'),
    onboardingBanner: document.getElementById('onboardingBanner'),
    onboardingAuthBtn: document.getElementById('onboardingAuthBtn'),
    onboardingLocalBtn: document.getElementById('onboardingLocalBtn'),
    onboardingDontShowInput: document.getElementById('onboardingDontShowInput'),
    onboardingCloseBtn: document.getElementById('onboardingCloseBtn'),

    sidebarTodayLabel: document.getElementById('sidebarTodayLabel'),
    sidebarCreateBtn: document.getElementById('sidebarCreateBtn'),
    sidebarCreateLabel: document.getElementById('sidebarCreateLabel'),
    sidebarNav: document.getElementById('sidebarNav'),
    sidebarNavPill: document.getElementById('sidebarNavPill'),
    navTasksTodayBadge: document.getElementById('navTasksTodayBadge'),
    navHabitsTodayBadge: document.getElementById('navHabitsTodayBadge'),
    navFocusCandlesBadge: document.getElementById('navFocusCandlesBadge'),
    navStatsBadge: document.getElementById('navStatsBadge'),
    navCountdownBadge: document.getElementById('navCountdownBadge'),
    sidebarPatronBadge: document.getElementById('sidebarPatronBadge'),
    sidebarGoalsBtn: document.getElementById('sidebarGoalsBtn'),
    sidebarGoalsBadge: document.getElementById('sidebarGoalsBadge'),
    summaryTasksText: document.getElementById('summaryTasksText'),
    summaryTasksBar: document.getElementById('summaryTasksBar'),
    summaryHabitsText: document.getElementById('summaryHabitsText'),
    summaryHabitsBar: document.getElementById('summaryHabitsBar'),

    miniCalTitle: document.getElementById('miniCalTitle'),
    miniCalPrev: document.getElementById('miniCalPrev'),
    miniCalNext: document.getElementById('miniCalNext'),
    miniCalGrid: document.getElementById('miniCalGrid'),

    calendarSection: document.getElementById('calendarSection'),
    habitsSection: document.getElementById('habitsSection'),
    focusSection: document.getElementById('focusSection'),
    countdownSection: document.getElementById('countdownSection'),
    statsSection: document.getElementById('statsSection'),
    statsToolbarSubtitle: document.getElementById('statsToolbarSubtitle'),
    statsScroll: document.getElementById('statsScroll'),
    statsHeroKpiGrid: document.getElementById('statsHeroKpiGrid'),
    statFocusTrend: document.getElementById('statFocusTrend'),
    statStreakBadge: document.getElementById('statStreakBadge'),
    statTasksTrend: document.getElementById('statTasksTrend'),
    statTasksDone: document.getElementById('statTasksDone'),
    statTasksSub: document.getElementById('statTasksSub'),
    statHabitsTrend: document.getElementById('statHabitsTrend'),
    statHabitsRate: document.getElementById('statHabitsRate'),
    statHabitsSub: document.getElementById('statHabitsSub'),
    statCompletedBarFill: document.getElementById('statCompletedBarFill'),
    statsChartMetricSwitch: document.getElementById('statsChartMetricSwitch'),
    statsChartStage: document.getElementById('statsChartStage'),
    statsChartEmptyOverlay: document.getElementById('statsChartEmptyOverlay'),
    statsChartEmptyTitle: document.getElementById('statsChartEmptyTitle'),
    statsStartFirstSessionBtn: document.getElementById('statsStartFirstSessionBtn'),
    statsBalanceRings: document.getElementById('statsBalanceRings'),
    statsBestHoursLabel: document.getElementById('statsBestHoursLabel'),
    statsBestHoursBadge: document.getElementById('statsBestHoursBadge'),
    statsBestHoursChart: document.getElementById('statsBestHoursChart'),
    statsHoursTooltip: document.getElementById('statsHoursTooltip'),
    statsHeatmapGrid: document.getElementById('statsHeatmapGrid'),
    statsHeatmapSummary: document.getElementById('statsHeatmapSummary'),
    statsHeatmapLegend: document.getElementById('statsHeatmapLegend'),
    proStatsHeatmapGate: document.getElementById('proStatsHeatmapGate'),
    proStatsHeatmapUnlockBtn: document.getElementById('proStatsHeatmapUnlockBtn'),
    statsHabitsBreakdown: document.getElementById('statsHabitsBreakdown'),
    proStatsHabitsGate: document.getElementById('proStatsHabitsGate'),
    proStatsHabitsUnlockBtn: document.getElementById('proStatsHabitsUnlockBtn'),

    // Панель целей (внутри календаря)
    goalsPanel: document.getElementById('goalsPanel'),
    goalsPanelToggle: document.getElementById('goalsPanelToggle'),
    goalsBarTitle: document.getElementById('goalsBarTitle'),
    goalsBarCounter: document.getElementById('goalsBarCounter'),
    goalsBarProgressFill: document.getElementById('goalsBarProgressFill'),
    goalsQuickAddBtn: document.getElementById('goalsQuickAddBtn'),
    goalsPanelBody: document.getElementById('goalsPanelBody'),
    goalsPeriodSwitch: document.getElementById('goalsPeriodSwitch'),
    goalsPeriodPill: document.getElementById('goalsPeriodPill'),
    goalsPrevBtn: document.getElementById('goalsPrevBtn'),
    goalsPeriodLabel: document.getElementById('goalsPeriodLabel'),
    goalsNextBtn: document.getElementById('goalsNextBtn'),
    goalsCurrentBtn: document.getElementById('goalsCurrentBtn'),
    goalsList: document.getElementById('goalsList'),

    // Раздел «Отсчёт»
    countdownToolbarSubtitle: document.getElementById('countdownToolbarSubtitle'),
    addCountdownBtn: document.getElementById('addCountdownBtn'),
    countdownHeroSlot: document.getElementById('countdownHeroSlot'),
    countdownActiveBlock: document.getElementById('countdownActiveBlock'),
    countdownActiveCount: document.getElementById('countdownActiveCount'),
    countdownActiveGrid: document.getElementById('countdownActiveGrid'),
    countdownCompletedBlock: document.getElementById('countdownCompletedBlock'),
    countdownCompletedCount: document.getElementById('countdownCompletedCount'),
    countdownCompletedGrid: document.getElementById('countdownCompletedGrid'),
    countdownEmptyState: document.getElementById('countdownEmptyState'),
    countdownEmptyAddBtn: document.getElementById('countdownEmptyAddBtn'),
    mainArea: document.getElementById('mainArea'),
    ptrCapsule: document.getElementById('ptrCapsule'),
    ptrIcon: document.getElementById('ptrIcon'),
    ptrLabel: document.getElementById('ptrLabel'),

    // Раздел «Фокус»
    focusToolbarSubtitle: document.getElementById('focusToolbarSubtitle'),
    focusTabSwitcher: document.getElementById('focusTabSwitcher'),
    focusTabSwitcherPill: document.getElementById('focusTabSwitcherPill'),
    focusCurrencyPill: document.getElementById('focusCurrencyPill'),
    focusHeaderCurrencyVal: document.getElementById('focusHeaderCurrencyVal'),
    focusRankPill: document.getElementById('focusRankPill'),
    focusRankIcon: document.getElementById('focusRankIcon'),
    focusRankName: document.getElementById('focusRankName'),
    focusRankXpText: document.getElementById('focusRankXpText'),
    focusRankProgressBar: document.getElementById('focusRankProgressBar'),
    focusPomodoroPane: document.getElementById('focusPomodoroPane'),
    focusStopwatchPane: document.getElementById('focusStopwatchPane'),
    stopwatchStageCard: document.getElementById('stopwatchStageCard'),
    swWatchWrap: document.getElementById('swWatchWrap'),
    swAmbientGlow: document.getElementById('swAmbientGlow'),
    swDialArc: document.getElementById('swDialArc'),
    swCandleStage: document.getElementById('swCandleStage'),
    swMixerBtn: document.getElementById('swMixerBtn'),
    swPipBtn: document.getElementById('swPipBtn'),
    swOpenShopBtn: document.getElementById('swOpenShopBtn'),
    swCandleRarity: document.getElementById('swCandleRarity'),
    swCandleName: document.getElementById('swCandleName'),
    swCandleHint: document.getElementById('swCandleHint'),
    swTaskLinkWrap: document.getElementById('swTaskLinkWrap'),
    swTaskDropdown: document.getElementById('swTaskDropdown'),
    swTaskInput: document.getElementById('swTaskInput'),
    swTaskTrigger: document.getElementById('swTaskTrigger'),
    swTaskText: document.getElementById('swTaskText'),
    swTaskMinsBadge: document.getElementById('swTaskMinsBadge'),
    swTaskMenu: document.getElementById('swTaskMenu'),
    swStatusLabel: document.getElementById('swStatusLabel'),
    swRewardPreview: document.getElementById('swRewardPreview'),
    swMainTime: document.getElementById('swMainTime'),
    swMsTime: document.getElementById('swMsTime'),
    swStartPauseBtn: document.getElementById('swStartPauseBtn'),
    swStartPauseIcon: document.getElementById('swStartPauseIcon'),
    swStartPauseText: document.getElementById('swStartPauseText'),
    swFinishSaveBtn: document.getElementById('swFinishSaveBtn'),
    swLapBtn: document.getElementById('swLapBtn'),
    swResetBtn: document.getElementById('swResetBtn'),
    swLapsCountBadge: document.getElementById('swLapsCountBadge'),
    swLapsList: document.getElementById('swLapsList'),
    focusCollectionSection: document.getElementById('focusCollectionSection'),
    focusShopSubtitle: document.getElementById('focusShopSubtitle'),
    shopBalanceBadge: document.getElementById('shopBalanceBadge'),
    focusShopTabSwitcher: document.getElementById('focusShopTabSwitcher'),
    focusShopTabPill: document.getElementById('focusShopTabPill'),
    shopCandlesPane: document.getElementById('shopCandlesPane'),
    shopStopwatchesPane: document.getElementById('shopStopwatchesPane'),
    stopwatchesCollectionGrid: document.getElementById('stopwatchesCollectionGrid'),
    focusStatsPane: document.getElementById('focusStatsPane'),
    focusStatsSourceSwitch: document.getElementById('focusStatsSourceSwitch'),
    focusStatsSourcePill: document.getElementById('focusStatsSourcePill'),
    focusStatsPeriodSwitch: document.getElementById('focusStatsPeriodSwitch'),
    focusStatsChartWrap: document.getElementById('focusStatsChartWrap'),
    focusStatsTooltip: document.getElementById('focusStatsTooltip'),
    focusStatsChartSummary: document.getElementById('focusStatsChartSummary'),
    focusStatsTopTasks: document.getElementById('focusStatsTopTasks'),
    statTotalTime: document.getElementById('statTotalTime'),
    statTotalBreakdown: document.getElementById('statTotalBreakdown'),
    statTodayTime: document.getElementById('statTodayTime'),
    statWeekMonthTime: document.getElementById('statWeekMonthTime'),
    statSessionsCount: document.getElementById('statSessionsCount'),
    statAvgMaxSession: document.getElementById('statAvgMaxSession'),
    statStreaks: document.getElementById('statStreaks'),
    statBestStreak: document.getElementById('statBestStreak'),
    statEarnedSparks: document.getElementById('statEarnedSparks'),
    statCurrentBalance: document.getElementById('statCurrentBalance'),
    statFavoriteItem: document.getElementById('statFavoriteItem'),
    statFavoriteSub: document.getElementById('statFavoriteSub'),
    focusStatSessions: document.getElementById('focusStatSessions'),
    focusStatMinutes: document.getElementById('focusStatMinutes'),
    focusScroll: document.getElementById('focusScroll'),
    focusStageCard: document.getElementById('focusStageCard'),
    focusMixerBtn: document.getElementById('focusMixerBtn'),
    focusPipBtn: document.getElementById('focusPipBtn'),
    focusZenBtn: document.getElementById('focusZenBtn'),
    focusZenBtnText: document.getElementById('focusZenBtnText'),
    focusTaskLinkWrap: document.getElementById('focusTaskLinkWrap'),
    focusTaskDropdown: document.getElementById('focusTaskDropdown'),
    focusTaskInput: document.getElementById('focusTaskInput'),
    focusTaskTrigger: document.getElementById('focusTaskTrigger'),
    focusTaskText: document.getElementById('focusTaskText'),
    focusTaskMinsBadge: document.getElementById('focusTaskMinsBadge'),
    focusTaskMenu: document.getElementById('focusTaskMenu'),
    focusTaskCompleteBanner: document.getElementById('focusTaskCompleteBanner'),
    focusTaskCompleteText: document.getElementById('focusTaskCompleteText'),
    focusCompleteTaskBtn: document.getElementById('focusCompleteTaskBtn'),
    focusCompleteDismissBtn: document.getElementById('focusCompleteDismissBtn'),
    focusShelfCard: document.getElementById('focusShelfCard'),
    focusShelfSubtitle: document.getElementById('focusShelfSubtitle'),
    shelfPeriodSwitch: document.getElementById('shelfPeriodSwitch'),
    focusShelfTrack: document.getElementById('focusShelfTrack'),
    focusShelfInspector: document.getElementById('focusShelfInspector'),
    candleCategoryTabs: document.getElementById('candleCategoryTabs'),
    focusMixerPopover: document.getElementById('focusMixerPopover'),
    focusMixerStatusText: document.getElementById('focusMixerStatusText'),
    focusMixerMuteAllBtn: document.getElementById('focusMixerMuteAllBtn'),
    focusMixerClose: document.getElementById('focusMixerClose'),
    mixerCrackleRange: document.getElementById('mixerCrackleRange'),
    mixerCrackleVal: document.getElementById('mixerCrackleVal'),
    mixerRainRange: document.getElementById('mixerRainRange'),
    mixerRainVal: document.getElementById('mixerRainVal'),
    mixerBrownRange: document.getElementById('mixerBrownRange'),
    mixerBrownVal: document.getElementById('mixerBrownVal'),
    mixerWindRange: document.getElementById('mixerWindRange'),
    mixerWindVal: document.getElementById('mixerWindVal'),
    mixerOnlyDuringTimer: document.getElementById('mixerOnlyDuringTimer'),
    mixerSfxEnabled: document.getElementById('mixerSfxEnabled'),
    focusCandleRarity: document.getElementById('focusCandleRarity'),
    focusCandleName: document.getElementById('focusCandleName'),
    focusCandleHint: document.getElementById('focusCandleHint'),
    focusRingFill: document.getElementById('focusRingFill'),
    focusCandleStage: document.getElementById('focusCandleStage'),
    focusTimeDisplay: document.getElementById('focusTimeDisplay'),
    focusStatusLabel: document.getElementById('focusStatusLabel'),
    focusDurationControls: document.getElementById('focusDurationControls'),
    focusPresets: document.getElementById('focusPresets'),
    focusCustomMinutes: document.getElementById('focusCustomMinutes'),
    focusBreakCard: document.getElementById('focusBreakCard'),
    focusBreakNote: document.getElementById('focusBreakNote'),
    focusBreakPresets: document.getElementById('focusBreakPresets'),
    focusCustomBreak: document.getElementById('focusCustomBreak'),
    focusCyclesDec: document.getElementById('focusCyclesDec'),
    focusCyclesInc: document.getElementById('focusCyclesInc'),
    focusCyclesValue: document.getElementById('focusCyclesValue'),
    focusCyclesUnit: document.getElementById('focusCyclesUnit'),
    focusSummaryTotal: document.getElementById('focusSummaryTotal'),
    focusSummaryBreakdown: document.getElementById('focusSummaryBreakdown'),
    focusSummaryWindow: document.getElementById('focusSummaryWindow'),
    focusSummaryPhaseHint: document.getElementById('focusSummaryPhaseHint'),
    focusStartPauseBtn: document.getElementById('focusStartPauseBtn'),
    focusStartPauseIcon: document.getElementById('focusStartPauseIcon'),
    focusStartPauseText: document.getElementById('focusStartPauseText'),
    focusSkipBreakBtn: document.getElementById('focusSkipBreakBtn'),
    focusResetBtn: document.getElementById('focusResetBtn'),
    candlesCollectionGrid: document.getElementById('candlesCollectionGrid'),

    // Модалка поздравления свечи
    candleUnlockModalBackdrop: document.getElementById('candleUnlockModalBackdrop'),
    candleUnlockEyebrow: document.getElementById('candleUnlockEyebrow'),
    candleUnlockStage: document.getElementById('candleUnlockStage'),
    candleUnlockRarity: document.getElementById('candleUnlockRarity'),
    candleUnlockTitle: document.getElementById('candleUnlockTitle'),
    candleUnlockDesc: document.getElementById('candleUnlockDesc'),
    candleUnlockCloseBtn: document.getElementById('candleUnlockCloseBtn'),

    // Модалка «Путь фокуса» (все 11 уровней)
    focusRanksModalBackdrop: document.getElementById('focusRanksModalBackdrop'),
    focusRanksModalSubtitle: document.getElementById('focusRanksModalSubtitle'),
    focusRanksModalClose: document.getElementById('focusRanksModalClose'),
    focusRanksList: document.getElementById('focusRanksList'),

    // Единый центр настроек, профиля и синхронизации
    settingsModalBackdrop: document.getElementById('settingsModalBackdrop'),
    settingsModalClose: document.getElementById('settingsModalClose'),
    settingsTabs: document.getElementById('settingsTabs'),
    profilePreviewAvatar: document.getElementById('profilePreviewAvatar'),
    profileNameInput: document.getElementById('profileNameInput'),
    profileAvatarGrid: document.getElementById('profileAvatarGrid'),
    profileRankCard: document.getElementById('profileRankCard'),
    profileRankLevel: document.getElementById('profileRankLevel'),
    profileRankIcon: document.getElementById('profileRankIcon'),
    profileRankName: document.getElementById('profileRankName'),
    profileRankMeta: document.getElementById('profileRankMeta'),
    profileRankBarFill: document.getElementById('profileRankBarFill'),
    profileOpenRanksBtn: document.getElementById('profileOpenRanksBtn'),
    profileTotalMinsVal: document.getElementById('profileTotalMinsVal'),
    profileCurrencyVal: document.getElementById('profileCurrencyVal'),
    profileActiveEffectLabel: document.getElementById('profileActiveEffectLabel'),
    profileDisableEffectBtn: document.getElementById('profileDisableEffectBtn'),
    profileRankEffectsGrid: document.getElementById('profileRankEffectsGrid'),

    // Полноэкранный Level Up оверлей
    levelUpOverlay: document.getElementById('levelUpOverlay'),
    levelUpCanvas: document.getElementById('levelUpCanvas'),
    levelUpEyebrow: document.getElementById('levelUpEyebrow'),
    levelUpOldIcon: document.getElementById('levelUpOldIcon'),
    levelUpNewIcon: document.getElementById('levelUpNewIcon'),
    levelUpRankTitle: document.getElementById('levelUpRankTitle'),
    levelUpRankTier: document.getElementById('levelUpRankTier'),
    levelUpEffectBox: document.getElementById('levelUpEffectBox'),
    levelUpEffectTitle: document.getElementById('levelUpEffectTitle'),
    levelUpEffectDesc: document.getElementById('levelUpEffectDesc'),
    levelUpApplyEffectBtn: document.getElementById('levelUpApplyEffectBtn'),
    levelUpCloseBtn: document.getElementById('levelUpCloseBtn'),

    // Монетизация: Kairo Pro, Меценат, Магазин Искр, Rewarded Ads, Превью и Статистика
    focusBoostBadge: document.getElementById('focusBoostBadge'),
    focusCurrencyPlusBtn: document.getElementById('focusCurrencyPlusBtn'),
    focusOpenCollectionBtn: document.getElementById('focusOpenCollectionBtn'),
    focusCollectionBtnThumb: document.getElementById('focusCollectionBtnThumb'),
    focusCollectionBtnCandleName: document.getElementById('focusCollectionBtnCandleName'),
    focusCollectionCountBadge: document.getElementById('focusCollectionCountBadge'),
    candleShopModalBackdrop: document.getElementById('candleShopModalBackdrop'),
    candleShopModalClose: document.getElementById('candleShopModalClose'),
    shopBalanceTrigger: document.getElementById('shopBalanceTrigger'),
    sparksShopModalBackdrop: document.getElementById('sparksShopModalBackdrop'),
    sparksShopModalClose: document.getElementById('sparksShopModalClose'),
    sparksModalBalanceVal: document.getElementById('sparksModalBalanceVal'),
    sparksModalBoostBadge: document.getElementById('sparksModalBoostBadge'),
    shopBoostBadge: document.getElementById('shopBoostBadge'),
    sparkTopupSection: document.getElementById('sparkTopupSection'),
    shopOpenProBtn: document.getElementById('shopOpenProBtn'),
    shopPatronPackBtn: document.getElementById('shopPatronPackBtn'),
    rewardedAdsSection: document.getElementById('rewardedAdsSection'),
    adRewardSparksBtn: document.getElementById('adRewardSparksBtn'),
    adRewardSparksMeta: document.getElementById('adRewardSparksMeta'),
    adRewardBoostBtn: document.getElementById('adRewardBoostBtn'),
    adRewardBoostMeta: document.getElementById('adRewardBoostMeta'),
    proStatsChartGate: document.getElementById('proStatsChartGate'),
    proStatsChartGateTitle: document.getElementById('proStatsChartGateTitle'),
    proStatsChartGateDesc: document.getElementById('proStatsChartGateDesc'),
    proStatsChartUnlockBtn: document.getElementById('proStatsChartUnlockBtn'),
    proStatsTasksGate: document.getElementById('proStatsTasksGate'),
    proStatsTasksUnlockBtn: document.getElementById('proStatsTasksUnlockBtn'),
    settingsOpenProBtn: document.getElementById('settingsOpenProBtn'),
    profileMainCard: document.getElementById('profileMainCard'),
    profilePatronBadge: document.getElementById('profilePatronBadge'),
    profileProCard: document.getElementById('profileProCard'),
    profileProStatusTitle: document.getElementById('profileProStatusTitle'),
    profileProStatusMeta: document.getElementById('profileProStatusMeta'),
    profileOpenProBtn: document.getElementById('profileOpenProBtn'),
    proPreviewBar: document.getElementById('proPreviewBar'),
    proPreviewLabel: document.getElementById('proPreviewLabel'),
    proPreviewUnlockBtn: document.getElementById('proPreviewUnlockBtn'),
    proPreviewExitBtn: document.getElementById('proPreviewExitBtn'),
    proModalBackdrop: document.getElementById('proModalBackdrop'),
    proModalClose: document.getElementById('proModalClose'),
    proModalBadge: document.getElementById('proModalBadge'),
    proModalTitle: document.getElementById('proModalTitle'),
    proModalSubtitle: document.getElementById('proModalSubtitle'),
    proPlansGrid: document.getElementById('proPlansGrid'),
    proPlanTrialCard: document.getElementById('proPlanTrialCard'),
    proCheckStatusBtn: document.getElementById('proCheckStatusBtn'),
    proPromoInput: document.getElementById('proPromoInput'),
    proPromoApplyBtn: document.getElementById('proPromoApplyBtn'),
    proPromoFeedback: document.getElementById('proPromoFeedback'),
    rewardedAdModalBackdrop: document.getElementById('rewardedAdModalBackdrop'),
    rewardedAdTitle: document.getElementById('rewardedAdTitle'),
    rewardedAdSubtitle: document.getElementById('rewardedAdSubtitle'),
    rewardedAdCountdown: document.getElementById('rewardedAdCountdown'),
    rewardedAdProgressBar: document.getElementById('rewardedAdProgressBar'),
    rewardedAdCloseBtn: document.getElementById('rewardedAdCloseBtn'),
    authSignedOutView: document.getElementById('authSignedOutView'),
    authSignedInView: document.getElementById('authSignedInView'),
    authModeTabs: document.getElementById('authModeTabs'),
    authModePill: document.getElementById('authModePill'),
    authForm: document.getElementById('authForm'),
    authEmailInput: document.getElementById('authEmailInput'),
    authPasswordInput: document.getElementById('authPasswordInput'),
    authError: document.getElementById('authError'),
    authInfo: document.getElementById('authInfo'),
    authSubmitBtn: document.getElementById('authSubmitBtn'),
    authUserAvatar: document.getElementById('authUserAvatar'),
    authUserEmail: document.getElementById('authUserEmail'),
    authModalSyncStatus: document.getElementById('authModalSyncStatus'),
    authLastSyncText: document.getElementById('authLastSyncText'),
    authSignedInError: document.getElementById('authSignedInError'),
    authSyncNowBtn: document.getElementById('authSyncNowBtn'),
    authSignOutBtn: document.getElementById('authSignOutBtn'),

    themePicker: document.getElementById('themePicker'),
    appIconPicker: document.getElementById('appIconPicker'),
    appFaviconLink: document.getElementById('appFaviconLink'),
    cardStylePicker: document.getElementById('cardStylePicker'),
    accentPicker: document.getElementById('accentPicker'),
    glassStylePicker: document.getElementById('glassStylePicker'),
    glassStylePill: document.getElementById('glassStylePill'),
    densityPicker: document.getElementById('densityPicker'),
    densityPill: document.getElementById('densityPill'),
    settingsShowPriorityInput: document.getElementById('settingsShowPriorityInput'),
    settingsSeasonalEffectsInput: document.getElementById('settingsSeasonalEffectsInput'),
    settingsSmoothModeInput: document.getElementById('settingsSmoothModeInput'),
    settingsResetThemeBtn: document.getElementById('settingsResetThemeBtn'),
    sidebarBrandRankBadge: document.getElementById('sidebarBrandRankBadge'),
    appearancePreviewMeta: document.getElementById('appearancePreviewMeta'),
    nyGarlandBar: document.getElementById('nyGarlandBar'),

    settingsSyncModeBadge: document.getElementById('settingsSyncModeBadge'),
    settingsSyncEmail: document.getElementById('settingsSyncEmail'),
    settingsLastSyncLabel: document.getElementById('settingsLastSyncLabel'),
    settingsPendingLabel: document.getElementById('settingsPendingLabel'),
    settingsExportJsonBtn: document.getElementById('settingsExportJsonBtn'),
    settingsImportJsonBtn: document.getElementById('settingsImportJsonBtn'),
    settingsImportJsonInput: document.getElementById('settingsImportJsonInput'),

    volMasterRange: document.getElementById('volMasterRange'),
    volMasterValue: document.getElementById('volMasterValue'),
    volUiRange: document.getElementById('volUiRange'),
    volUiValue: document.getElementById('volUiValue'),
    volUiTestBtn: document.getElementById('volUiTestBtn'),
    volTimerRange: document.getElementById('volTimerRange'),
    volTimerValue: document.getElementById('volTimerValue'),
    volAmbientRange: document.getElementById('volAmbientRange'),
    volAmbientValue: document.getElementById('volAmbientValue'),

    notifSettingsGroup: document.getElementById('notifSettingsGroup'),
    notifEnabledInput: document.getElementById('notifEnabledInput'),
    notifStatusBadge: document.getElementById('notifStatusBadge'),
    notifDefaultWrap: document.getElementById('notifDefaultWrap'),
    notifDefaultReminderDropdown: document.getElementById('notifDefaultReminderDropdown'),
    notifDefaultReminderInput: document.getElementById('notifDefaultReminderInput'),
    notifDefaultReminderTrigger: document.getElementById('notifDefaultReminderTrigger'),
    notifDefaultReminderText: document.getElementById('notifDefaultReminderText'),
    notifDefaultReminderMenu: document.getElementById('notifDefaultReminderMenu'),

    settingsOpenWhatsNewBtn: document.getElementById('settingsOpenWhatsNewBtn'),
    settingsTelegramLink: document.getElementById('settingsTelegramLink'),
    whatsNewModalBackdrop: document.getElementById('whatsNewModalBackdrop'),
    whatsNewCloseBtn: document.getElementById('whatsNewCloseBtn'),
    whatsNewActionBtn: document.getElementById('whatsNewActionBtn'),

    // Контекстное меню и модалка переноса задачи
    taskContextMenu: document.getElementById('taskContextMenu'),
    subtasksPopover: document.getElementById('subtasksPopover'),
    subtasksPopoverTitle: document.getElementById('subtasksPopoverTitle'),
    subtasksPopoverCounter: document.getElementById('subtasksPopoverCounter'),
    subtasksPopoverClose: document.getElementById('subtasksPopoverClose'),
    subtasksPopoverList: document.getElementById('subtasksPopoverList'),
    subtasksPopoverInput: document.getElementById('subtasksPopoverInput'),
    subtasksPopoverAddBtn: document.getElementById('subtasksPopoverAddBtn'),
    ctxCancelBtn: document.getElementById('ctxCancelBtn'),
    ctxCancelIcon: document.getElementById('ctxCancelIcon'),
    ctxCancelLabel: document.getElementById('ctxCancelLabel'),
    ctxRescheduleBtn: document.getElementById('ctxRescheduleBtn'),
    ctxEditBtn: document.getElementById('ctxEditBtn'),
    ctxDeleteBtn: document.getElementById('ctxDeleteBtn'),
    rescheduleModalBackdrop: document.getElementById('rescheduleModalBackdrop'),
    rescheduleTaskTitle: document.getElementById('rescheduleTaskTitle'),
    rescheduleModalClose: document.getElementById('rescheduleModalClose'),
    rescheduleForm: document.getElementById('rescheduleForm'),
    rescheduleDateInput: document.getElementById('rescheduleDateInput'),
    rescheduleDateTrigger: document.getElementById('rescheduleDateTrigger'),
    rescheduleDateTriggerText: document.getElementById('rescheduleDateTriggerText'),
    rescheduleQuickDates: document.getElementById('rescheduleQuickDates'),
    rescheduleAllDayInput: document.getElementById('rescheduleAllDayInput'),
    rescheduleTimeFields: document.getElementById('rescheduleTimeFields'),
    rescheduleStartTimeInput: document.getElementById('rescheduleStartTimeInput'),
    rescheduleStartTimeTrigger: document.getElementById('rescheduleStartTimeTrigger'),
    rescheduleStartTimeText: document.getElementById('rescheduleStartTimeText'),
    rescheduleEndTimeInput: document.getElementById('rescheduleEndTimeInput'),
    rescheduleEndTimeTrigger: document.getElementById('rescheduleEndTimeTrigger'),
    rescheduleEndTimeText: document.getElementById('rescheduleEndTimeText'),
    rescheduleFormError: document.getElementById('rescheduleFormError'),
    rescheduleCancelBtn: document.getElementById('rescheduleCancelBtn'),

    // Кастомные стеклянные пикеры даты и времени
    glassDatePickerBackdrop: document.getElementById('glassDatePickerBackdrop'),
    datePickerTitle: document.getElementById('datePickerTitle'),
    datePickerClose: document.getElementById('datePickerClose'),
    datePickerTodayBtn: document.getElementById('datePickerTodayBtn'),
    datePickerTomorrowBtn: document.getElementById('datePickerTomorrowBtn'),
    datePickerPrevMonth: document.getElementById('datePickerPrevMonth'),
    datePickerMonthLabel: document.getElementById('datePickerMonthLabel'),
    datePickerNextMonth: document.getElementById('datePickerNextMonth'),
    datePickerGrid: document.getElementById('datePickerGrid'),

    glassTimePickerBackdrop: document.getElementById('glassTimePickerBackdrop'),
    timePickerTitle: document.getElementById('timePickerTitle'),
    timePickerPreview: document.getElementById('timePickerPreview'),
    timePickerClose: document.getElementById('timePickerClose'),
    timePickerHours: document.getElementById('timePickerHours'),
    timePickerMinutes: document.getElementById('timePickerMinutes'),
    timePickerQuick: document.getElementById('timePickerQuick'),
    timePickerCancelBtn: document.getElementById('timePickerCancelBtn'),
    timePickerConfirmBtn: document.getElementById('timePickerConfirmBtn'),

    calendarPeriodTitle: document.getElementById('calendarPeriodTitle'),
    calendarPeriodSubtitle: document.getElementById('calendarPeriodSubtitle'),
    calPrevBtn: document.getElementById('calPrevBtn'),
    calTodayBtn: document.getElementById('calTodayBtn'),
    calNextBtn: document.getElementById('calNextBtn'),
    calZoomControls: document.getElementById('calZoomControls'),
    calZoomOutBtn: document.getElementById('calZoomOutBtn'),
    calZoomResetBtn: document.getElementById('calZoomResetBtn'),
    calZoomInBtn: document.getElementById('calZoomInBtn'),
    calAddTaskBtn: document.getElementById('calAddTaskBtn'),
    viewSwitcher: document.getElementById('viewSwitcher'),
    viewSwitcherPill: document.getElementById('viewSwitcherPill'),
    calendarContainer: document.getElementById('calendarContainer'),
    mobileBottomNav: document.getElementById('mobileBottomNav'),
    mobileNavPill: document.getElementById('mobileNavPill'),

    habitsWeekLabel: document.getElementById('habitsWeekLabel'),
    habitsPrevWeekBtn: document.getElementById('habitsPrevWeekBtn'),
    habitsThisWeekBtn: document.getElementById('habitsThisWeekBtn'),
    habitsNextWeekBtn: document.getElementById('habitsNextWeekBtn'),
    addHabitBtn: document.getElementById('addHabitBtn'),
    habitsStatToday: document.getElementById('habitsStatToday'),
    habitsStatWeek: document.getElementById('habitsStatWeek'),
    habitsStatStreak: document.getElementById('habitsStatStreak'),
    habitsList: document.getElementById('habitsList'),

    mobileCreateBtn: document.getElementById('mobileCreateBtn'),

    // Модалка задачи
    taskModalBackdrop: document.getElementById('taskModalBackdrop'),
    taskModalTitle: document.getElementById('taskModalTitle'),
    taskModalClose: document.getElementById('taskModalClose'),
    taskForm: document.getElementById('taskForm'),
    taskIdInput: document.getElementById('taskIdInput'),
    taskOccurrenceDateInput: document.getElementById('taskOccurrenceDateInput'),
    taskTitleInput: document.getElementById('taskTitleInput'),
    taskDateInput: document.getElementById('taskDateInput'),
    taskDateTrigger: document.getElementById('taskDateTrigger'),
    taskDateTriggerText: document.getElementById('taskDateTriggerText'),
    taskRepeatDropdown: document.getElementById('taskRepeatDropdown'),
    taskRepeatInput: document.getElementById('taskRepeatInput'),
    taskRepeatTrigger: document.getElementById('taskRepeatTrigger'),
    taskRepeatText: document.getElementById('taskRepeatText'),
    taskRepeatMenu: document.getElementById('taskRepeatMenu'),
    taskRepeatAdvanced: document.getElementById('taskRepeatAdvanced'),
    taskRepeatWeeklyWrap: document.getElementById('taskRepeatWeeklyWrap'),
    taskRepeatDaysPicker: document.getElementById('taskRepeatDaysPicker'),
    taskRepeatIntervalDec: document.getElementById('taskRepeatIntervalDec'),
    taskRepeatIntervalVal: document.getElementById('taskRepeatIntervalVal'),
    taskRepeatIntervalInc: document.getElementById('taskRepeatIntervalInc'),
    taskRepeatEndWrap: document.getElementById('taskRepeatEndWrap'),
    taskRepeatEndMode: document.getElementById('taskRepeatEndMode'),
    taskRepeatEndDateWrap: document.getElementById('taskRepeatEndDateWrap'),
    taskRepeatEndDateInput: document.getElementById('taskRepeatEndDateInput'),
    taskRepeatEndDateTrigger: document.getElementById('taskRepeatEndDateTrigger'),
    taskRepeatEndDateText: document.getElementById('taskRepeatEndDateText'),
    taskRepeatSummary: document.getElementById('taskRepeatSummary'),
    taskPriorityGroup: document.getElementById('taskPriorityGroup'),
    taskHasTimeInput: document.getElementById('taskHasTimeInput'),
    taskTimeFields: document.getElementById('taskTimeFields'),
    taskStartTimeInput: document.getElementById('taskStartTimeInput'),
    taskStartTimeTrigger: document.getElementById('taskStartTimeTrigger'),
    taskStartTimeText: document.getElementById('taskStartTimeText'),
    taskEndTimeInput: document.getElementById('taskEndTimeInput'),
    taskEndTimeTrigger: document.getElementById('taskEndTimeTrigger'),
    taskEndTimeText: document.getElementById('taskEndTimeText'),
    taskReminderDropdown: document.getElementById('taskReminderDropdown'),
    taskReminderInput: document.getElementById('taskReminderInput'),
    taskReminderTrigger: document.getElementById('taskReminderTrigger'),
    taskReminderText: document.getElementById('taskReminderText'),
    taskReminderMenu: document.getElementById('taskReminderMenu'),
    taskSubtasksGroup: document.getElementById('taskSubtasksGroup'),
    taskSubtasksCounter: document.getElementById('taskSubtasksCounter'),
    taskSubtaskInput: document.getElementById('taskSubtaskInput'),
    taskSubtaskAddBtn: document.getElementById('taskSubtaskAddBtn'),
    taskSubtasksList: document.getElementById('taskSubtasksList'),
    taskColorPicker: document.getElementById('taskColorPicker'),
    taskCompletedGroup: document.getElementById('taskCompletedGroup'),
    taskCompletedInput: document.getElementById('taskCompletedInput'),
    taskCompletedLabel: document.getElementById('taskCompletedLabel'),
    taskFormError: document.getElementById('taskFormError'),
    taskDeleteBtn: document.getElementById('taskDeleteBtn'),
    taskCancelBtn: document.getElementById('taskCancelBtn'),

    // Модалка дня
    dayModalBackdrop: document.getElementById('dayModalBackdrop'),
    dayModalTitle: document.getElementById('dayModalTitle'),
    dayModalSubtitle: document.getElementById('dayModalSubtitle'),
    dayModalClose: document.getElementById('dayModalClose'),
    dayModalList: document.getElementById('dayModalList'),
    dayModalOpenDayBtn: document.getElementById('dayModalOpenDayBtn'),
    dayModalAddTaskBtn: document.getElementById('dayModalAddTaskBtn'),

    // Модалка привычки
    habitModalBackdrop: document.getElementById('habitModalBackdrop'),
    habitModalTitle: document.getElementById('habitModalTitle'),
    habitModalClose: document.getElementById('habitModalClose'),
    habitForm: document.getElementById('habitForm'),
    habitIdInput: document.getElementById('habitIdInput'),
    habitNameInput: document.getElementById('habitNameInput'),
    habitDaysGrid: document.getElementById('habitDaysGrid'),
    habitCustomEmoji: document.getElementById('habitCustomEmoji'),
    habitEmojiGrid: document.getElementById('habitEmojiGrid'),
    habitColorPicker: document.getElementById('habitColorPicker'),
    habitFormError: document.getElementById('habitFormError'),
    habitDeleteBtn: document.getElementById('habitDeleteBtn'),
    habitCancelBtn: document.getElementById('habitCancelBtn'),

    // Модалка привычки за месяц
    habitMonthModalBackdrop: document.getElementById('habitMonthModalBackdrop'),
    habitMonthEmoji: document.getElementById('habitMonthEmoji'),
    habitMonthName: document.getElementById('habitMonthName'),
    habitMonthSchedule: document.getElementById('habitMonthSchedule'),
    habitMonthClose: document.getElementById('habitMonthClose'),
    habitMonthPrev: document.getElementById('habitMonthPrev'),
    habitMonthNext: document.getElementById('habitMonthNext'),
    habitMonthTitle: document.getElementById('habitMonthTitle'),
    habitMonthTodayBtn: document.getElementById('habitMonthTodayBtn'),
    habitMonthStatDone: document.getElementById('habitMonthStatDone'),
    habitMonthStatPct: document.getElementById('habitMonthStatPct'),
    habitMonthStatStreak: document.getElementById('habitMonthStatStreak'),
    habitMonthGrid: document.getElementById('habitMonthGrid'),

    // Модалка цели
    goalModalBackdrop: document.getElementById('goalModalBackdrop'),
    goalModalTitle: document.getElementById('goalModalTitle'),
    goalModalClose: document.getElementById('goalModalClose'),
    goalForm: document.getElementById('goalForm'),
    goalIdInput: document.getElementById('goalIdInput'),
    goalTitleInput: document.getElementById('goalTitleInput'),
    goalPeriodTypeGroup: document.getElementById('goalPeriodTypeGroup'),
    goalModeGroup: document.getElementById('goalModeGroup'),
    goalCountFields: document.getElementById('goalCountFields'),
    goalCurrentCountInput: document.getElementById('goalCurrentCountInput'),
    goalTargetCountInput: document.getElementById('goalTargetCountInput'),
    goalCategoryInput: document.getElementById('goalCategoryInput'),
    goalCategoryChips: document.getElementById('goalCategoryChips'),
    goalColorPicker: document.getElementById('goalColorPicker'),
    goalNoteInput: document.getElementById('goalNoteInput'),
    goalFormError: document.getElementById('goalFormError'),
    goalDeleteBtn: document.getElementById('goalDeleteBtn'),
    goalCancelBtn: document.getElementById('goalCancelBtn'),

    // Модалка отсчёта
    countdownModalBackdrop: document.getElementById('countdownModalBackdrop'),
    countdownModalTitle: document.getElementById('countdownModalTitle'),
    countdownModalClose: document.getElementById('countdownModalClose'),
    countdownForm: document.getElementById('countdownForm'),
    countdownIdInput: document.getElementById('countdownIdInput'),
    countdownTitleInput: document.getElementById('countdownTitleInput'),
    countdownDateInput: document.getElementById('countdownDateInput'),
    countdownDateTrigger: document.getElementById('countdownDateTrigger'),
    countdownDateTriggerText: document.getElementById('countdownDateTriggerText'),
    countdownHasTimeInput: document.getElementById('countdownHasTimeInput'),
    countdownTimeWrap: document.getElementById('countdownTimeWrap'),
    countdownTimeInput: document.getElementById('countdownTimeInput'),
    countdownTimeTrigger: document.getElementById('countdownTimeTrigger'),
    countdownTimeText: document.getElementById('countdownTimeText'),
    countdownDisplayModeGroup: document.getElementById('countdownDisplayModeGroup'),
    countdownIconGrid: document.getElementById('countdownIconGrid'),
    countdownColorPicker: document.getElementById('countdownColorPicker'),
    countdownPinnedInput: document.getElementById('countdownPinnedInput'),
    countdownFormError: document.getElementById('countdownFormError'),
    countdownDeleteBtn: document.getElementById('countdownDeleteBtn'),
    countdownCancelBtn: document.getElementById('countdownCancelBtn'),

    toastContainer: document.getElementById('toastContainer')
  };

  // ==================== УТИЛИТЫ ДАТЫ, ВРЕМЕНИ И ДАННЫХ ====================

  function stripTime(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0, 0);
  }

  function pad2(num) {
    return String(num).padStart(2, '0');
  }

  function toDateKey(date) {
    return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
  }

  function parseDateKey(key) {
    const parts = String(key).split('-').map(Number);
    return new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1, 12, 0, 0, 0);
  }

  function addDays(date, days) {
    const next = new Date(date.getTime());
    next.setDate(next.getDate() + days);
    return stripTime(next);
  }

  /**
   * Индекс дня недели: 0 = Пн, ..., 6 = Вс.
   */
  function getWeekdayIndexMon(date) {
    return (date.getDay() + 6) % 7;
  }

  function startOfWeekMonday(date) {
    return addDays(stripTime(date), -getWeekdayIndexMon(date));
  }

  function isSameDay(a, b) {
    return a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate();
  }

  function getTodayKey() {
    return toDateKey(new Date());
  }

  function capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  function pluralize(count, forms) {
    const abs = Math.abs(count) % 100;
    const mod10 = abs % 10;
    if (abs > 10 && abs < 20) return forms[2];
    if (mod10 > 1 && mod10 < 5) return forms[1];
    if (mod10 === 1) return forms[0];
    return forms[2];
  }

  function timeToMinutes(timeStr) {
    if (!timeStr) return 0;
    const parts = String(timeStr).split(':').map(Number);
    return (parts[0] || 0) * 60 + (parts[1] || 0);
  }

  function minutesToTime(totalMinutes) {
    const clamped = Math.max(0, Math.min(23 * 60 + 55, totalMinutes));
    const h = Math.floor(clamped / 60);
    const m = clamped % 60;
    return pad2(h) + ':' + pad2(m);
  }

  function formatDuration(mins) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h > 0 && m > 0) return h + ' ч ' + m + ' мин';
    if (h > 0) return h + ' ч';
    return m + ' мин';
  }

  function getColorCss(colorId) {
    const found = COLORS.find(function (c) { return c.id === colorId; });
    return found ? found.css : 'var(--c-blue)';
  }

  function getPriorityCss(priorityId) {
    return (PRIORITIES[priorityId] || PRIORITIES.medium).css;
  }

  function getPriorityLabel(priorityId) {
    return (PRIORITIES[priorityId] || PRIORITIES.medium).label;
  }

  function createPriorityBadge(priorityId, compact) {
    const key = PRIORITIES[priorityId] ? priorityId : 'medium';
    if (key === 'none') return null;

    const badge = document.createElement('span');
    badge.className = 'task-priority-badge prio-' + key + (compact ? ' is-compact' : '');
    const meta = PRIORITIES[key];
    badge.title = 'Важность: ' + meta.label;
    badge.setAttribute('aria-label', 'Важность: ' + meta.label);

    let iconSvg = '';
    if (key === 'high') {
      iconSvg = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10.5L8 6.5L12 10.5"/><path d="M4 6.5L8 2.5L12 6.5"/></svg>';
    } else if (key === 'medium') {
      iconSvg = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5L8 5.5L12 9.5"/></svg>';
    } else {
      iconSvg = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6.5L8 10.5L12 6.5"/></svg>';
    }

    if (compact) {
      badge.innerHTML = iconSvg;
    } else {
      badge.innerHTML = iconSvg + '<span>' + meta.shortLabel + '</span>';
    }
    return badge;
  }

  function formatRangeHeading(startDate, endDate) {
    const sameMonth = startDate.getMonth() === endDate.getMonth() &&
      startDate.getFullYear() === endDate.getFullYear();
    const sameYear = startDate.getFullYear() === endDate.getFullYear();

    if (sameMonth) {
      return startDate.getDate() + ' – ' + endDate.getDate() + ' ' +
        MONTHS_GEN[endDate.getMonth()] + ' ' + endDate.getFullYear();
    }
    if (sameYear) {
      return startDate.getDate() + ' ' + MONTHS_SHORT[startDate.getMonth()] + ' – ' +
        endDate.getDate() + ' ' + MONTHS_SHORT[endDate.getMonth()] + ' ' + endDate.getFullYear();
    }
    return startDate.getDate() + ' ' + MONTHS_SHORT[startDate.getMonth()] + ' ' + startDate.getFullYear() +
      ' – ' + endDate.getDate() + ' ' + MONTHS_SHORT[endDate.getMonth()] + ' ' + endDate.getFullYear();
  }

  function formatFullDay(date) {
    const wd = WEEKDAYS_FULL[getWeekdayIndexMon(date)];
    return wd + ', ' + date.getDate() + ' ' + MONTHS_GEN[date.getMonth()] + ' ' + date.getFullYear();
  }

  function formatShortDate(date) {
    return date.getDate() + ' ' + MONTHS_GEN[date.getMonth()];
  }

  function getHourHeightPx() {
    const rootStyle = getComputedStyle(document.documentElement);
    const basePx = parseFloat(rootStyle.getPropertyValue('--hour-base').trim());
    const zoomVal = parseFloat(rootStyle.getPropertyValue('--calendar-zoom').trim());
    if (Number.isFinite(basePx) && basePx > 0) {
      const z = Number.isFinite(zoomVal) && zoomVal > 0
        ? zoomVal
        : ((state.appearance && state.appearance.calendarZoom) || 1);
      return Math.round(basePx * z * 1000) / 1000;
    }
    const slot = dom.calendarContainer && dom.calendarContainer.querySelector('.hour-slot');
    if (slot) {
      const rectH = slot.getBoundingClientRect().height;
      if (Number.isFinite(rectH) && rectH > 0) return rectH;
    }
    return 60;
  }

  // ==================== ЛОГИКА ЦИКЛИЧНЫХ ЗАДАЧ И ПРИВЫЧЕК ====================

  function taskOccursOnDate(task, dateKey) {
    if (!task || !task.date) return false;
    if (dateKey < task.date) return false;

    const repeat = task.repeat || 'none';
    if (repeat === 'none') return dateKey === task.date;
    if (task.repeatEndDate && dateKey > task.repeatEndDate) return false;
    if (repeat === 'daily') return true;

    const targetDate = parseDateKey(dateKey);
    if (repeat === 'weekdays') {
      return getWeekdayIndexMon(targetDate) <= 4;
    }

    const startDate = parseDateKey(task.date);
    if (repeat === 'weekly') {
      const targetWd = getWeekdayIndexMon(targetDate);
      const hasCustomDays = Array.isArray(task.repeatDays) && task.repeatDays.length > 0;
      const matchesDay = hasCustomDays
        ? task.repeatDays.includes(targetWd)
        : (targetWd === getWeekdayIndexMon(startDate));
      if (!matchesDay) return false;

      const interval = Math.max(1, Math.min(12, Math.round(Number(task.repeatInterval) || 1)));
      if (interval === 1) return true;

      const startMon = startOfWeekMonday(startDate);
      const targetMon = startOfWeekMonday(targetDate);
      const weekDiff = Math.round((targetMon.getTime() - startMon.getTime()) / (7 * 86400000));
      return weekDiff >= 0 && (weekDiff % interval === 0);
    }

    if (repeat === 'monthly') {
      const lastDayOfMonth = new Date(targetDate.getFullYear(), targetDate.getMonth() + 1, 0).getDate();
      const targetDayNum = Math.min(startDate.getDate(), lastDayOfMonth);
      return targetDate.getDate() === targetDayNum;
    }

    if (repeat === 'yearly') {
      if (targetDate.getMonth() !== startDate.getMonth()) return false;
      const lastDayOfMonth = new Date(targetDate.getFullYear(), targetDate.getMonth() + 1, 0).getDate();
      const targetDayNum = Math.min(startDate.getDate(), lastDayOfMonth);
      return targetDate.getDate() === targetDayNum;
    }

    return dateKey === task.date;
  }

  function formatTaskRepeatLabel(task) {
    if (!task || !task.repeat || task.repeat === 'none') return REPEAT_LABELS.none;
    let base = REPEAT_LABELS[task.repeat] || 'Повтор';
    if (task.repeat === 'weekly') {
      const days = Array.isArray(task.repeatDays) && task.repeatDays.length > 0
        ? task.repeatDays
        : (task.date ? [getWeekdayIndexMon(parseDateKey(task.date))] : []);
      const daysStr = days.map(function (i) { return WEEKDAYS_SHORT[i]; }).join(', ');
      const interval = Math.max(1, Math.min(12, Math.round(Number(task.repeatInterval) || 1)));
      if (interval === 1) {
        base = daysStr ? ('Каждую неделю: ' + daysStr) : 'Каждую неделю';
      } else {
        const mod10 = interval % 10;
        const mod100 = interval % 100;
        const unit = (mod10 === 1 && mod100 !== 11)
          ? 'неделю'
          : (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14) ? 'недели' : 'недель');
        base = 'Каждые ' + interval + ' ' + unit + (daysStr ? (': ' + daysStr) : '');
      }
    }
    if (task.repeatEndDate) {
      const endD = parseDateKey(task.repeatEndDate);
      base += ' • до ' + endD.getDate() + ' ' + MONTHS_SHORT[endD.getMonth()] + ' ' + endD.getFullYear();
    }
    return base;
  }

  function isTaskCompletedOnDate(task, dateKey) {
    if (!task) return false;
    const st = getTaskStatusOnDate(task, dateKey);
    if (st.status !== 'active') return false;
    if (task.repeat && task.repeat !== 'none') {
      return Array.isArray(task.completedDates) && task.completedDates.includes(dateKey);
    }
    return Boolean(task.completed);
  }

  function getTaskStatusOnDate(task, dateKey) {
    if (!task) return { status: 'active', rescheduledTo: null };
    if (task.repeat && task.repeat !== 'none') {
      const entry = task.dateStatuses && task.dateStatuses[dateKey];
      if (entry && entry.status === 'cancelled') {
        return { status: 'cancelled', rescheduledTo: null };
      }
      if (entry && entry.status === 'rescheduled') {
        return { status: 'rescheduled', rescheduledTo: entry.rescheduledTo || null };
      }
      return { status: 'active', rescheduledTo: null };
    }
    if (task.status === 'cancelled') {
      return { status: 'cancelled', rescheduledTo: null };
    }
    if (task.status === 'rescheduled') {
      return { status: 'rescheduled', rescheduledTo: task.rescheduledTo || null };
    }
    return { status: 'active', rescheduledTo: null };
  }

  function formatRescheduledLabel(rescheduledTo, fromDateKey) {
    if (!rescheduledTo || !rescheduledTo.date) return '→ перенесено';
    if (rescheduledTo.date === fromDateKey) {
      return rescheduledTo.hasTime && rescheduledTo.startTime
        ? ('→ ' + rescheduledTo.startTime)
        : '→ весь день';
    }
    const d = parseDateKey(rescheduledTo.date);
    const datePart = d.getDate() + ' ' + MONTHS_SHORT[d.getMonth()];
    if (rescheduledTo.hasTime && rescheduledTo.startTime) {
      return '→ ' + datePart + ', ' + rescheduledTo.startTime;
    }
    return '→ ' + datePart;
  }

  function isClickSuppressed() {
    return Date.now() < state.suppressClickUntil;
  }

  /**
   * Вешает открытие контекстного меню:
   * - ПК: правый клик мыши (contextmenu)
   * - Телефон/планшет: долгое удержание пальца (~450 мс) без вызова обычного клика
   */
  function bindTaskContextTrigger(el, task, occurrenceDate) {
    el.addEventListener('contextmenu', function (ev) {
      if (ev.target.closest('.task-subtasks-badge, .card-subtasks, .card-subtask-item, .card-subtask-check')) return;
      ev.preventDefault();
      ev.stopPropagation();
      openTaskContextMenu(task, occurrenceDate, ev.clientX, ev.clientY);
    });

    let holdTimer = null;
    let startX = 0;
    let startY = 0;
    let openedByHold = false;

    el.addEventListener('touchstart', function (ev) {
      if (ev.touches.length !== 1) return;
      if (ev.target.closest('.task-check-btn, .task-status-badge, .task-subtasks-badge, .card-subtasks, .card-subtask-item, .card-subtask-check')) return;
      const t = ev.touches[0];
      startX = t.clientX;
      startY = t.clientY;
      openedByHold = false;
      clearTimeout(holdTimer);

      holdTimer = setTimeout(function () {
        openedByHold = true;
        state.suppressClickUntil = Date.now() + 650;
        if (typeof navigator.vibrate === 'function') {
          try { navigator.vibrate(18); } catch (e) {}
        }
        openTaskContextMenu(task, occurrenceDate, startX, startY);
      }, 450);
    }, { passive: true });

    el.addEventListener('touchmove', function (ev) {
      if (!holdTimer || ev.touches.length !== 1) return;
      const t = ev.touches[0];
      if (Math.abs(t.clientX - startX) > 10 || Math.abs(t.clientY - startY) > 10) {
        clearTimeout(holdTimer);
        holdTimer = null;
      }
    }, { passive: true });

    function cancelHold(ev) {
      if (holdTimer) {
        clearTimeout(holdTimer);
        holdTimer = null;
      }
      if (openedByHold && ev && ev.cancelable) {
        ev.preventDefault();
      }
      openedByHold = false;
    }

    el.addEventListener('touchend', cancelHold, { passive: true });
    el.addEventListener('touchcancel', cancelHold, { passive: true });
  }

  function createTaskLeadControl(task, dateKey, statusInfo, isDone, justChecked, isSmall, onAfterToggle) {
    if (statusInfo.status === 'cancelled') {
      const badge = document.createElement('button');
      badge.type = 'button';
      badge.className = 'task-status-badge is-cancelled' + (isSmall ? ' task-status-badge-sm' : '');
      badge.textContent = '✕';
      badge.title = 'Отменилось — нажмите, чтобы вернуть в активные';
      badge.setAttribute('aria-label', 'Отменилось. Вернуть в активные');
      badge.addEventListener('click', function (ev) {
        ev.stopPropagation();
        Storage.toggleTaskCancelled(task.id, dateKey);
        renderAll();
        if (onAfterToggle) onAfterToggle();
        showToast('Задача возвращена в активные');
      });
      return badge;
    }

    if (statusInfo.status === 'rescheduled') {
      const badge = document.createElement('button');
      badge.type = 'button';
      badge.className = 'task-status-badge is-rescheduled' + (isSmall ? ' task-status-badge-sm' : '');
      badge.textContent = '→';
      badge.title = 'Перенесено (' + formatRescheduledLabel(statusInfo.rescheduledTo, dateKey) + ')';
      badge.setAttribute('aria-label', 'Задача перенесена');
      badge.addEventListener('click', function (ev) {
        ev.stopPropagation();
        const rect = badge.getBoundingClientRect();
        openTaskContextMenu(task, dateKey, rect.left, rect.bottom + 6);
      });
      return badge;
    }

    const checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'task-check-btn' +
      (isSmall ? ' task-check-btn-sm' : '') +
      (isDone ? ' checked' : '') +
      (justChecked ? ' just-checked' : '');
    checkBtn.innerHTML = CHECK_SVG;
    checkBtn.setAttribute('aria-label', isDone ? 'Снять отметку выполнения' : 'Отметить выполненной');
    checkBtn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      toggleTaskWithSound(task, dateKey);
      renderAll();
      if (onAfterToggle) onAfterToggle();
    });
    return checkBtn;
  }

  function openTaskContextMenu(task, occurrenceDate, clientX, clientY) {
    state.contextTarget = { taskId: task.id, occurrenceDate: occurrenceDate };
    const st = getTaskStatusOnDate(task, occurrenceDate);

    if (st.status === 'cancelled') {
      dom.ctxCancelBtn.classList.add('is-restore');
      dom.ctxCancelIcon.textContent = '↺';
      dom.ctxCancelLabel.textContent = 'Вернуть задачу';
    } else if (st.status === 'rescheduled') {
      dom.ctxCancelBtn.classList.add('is-restore');
      dom.ctxCancelIcon.textContent = '↺';
      dom.ctxCancelLabel.textContent = 'Снять перенос';
    } else {
      dom.ctxCancelBtn.classList.remove('is-restore');
      dom.ctxCancelIcon.textContent = '✕';
      dom.ctxCancelLabel.textContent = 'Отменилось';
    }

    const menu = dom.taskContextMenu;
    menu.hidden = false;
    menu.style.left = '0px';
    menu.style.top = '0px';

    const rect = menu.getBoundingClientRect();
    const pad = 12;
    const x = Math.max(pad, Math.min(clientX, window.innerWidth - rect.width - pad));
    const y = Math.max(pad, Math.min(clientY, window.innerHeight - rect.height - pad));

    menu.style.left = x + 'px';
    menu.style.top = y + 'px';
  }

  function closeTaskContextMenu() {
    if (!dom.taskContextMenu.hidden) {
      dom.taskContextMenu.hidden = true;
    }
    state.contextTarget = null;
  }

  function openRescheduleModal(task, occurrenceDate) {
    state.rescheduleTarget = { taskId: task.id, occurrenceDate: occurrenceDate };
    dom.rescheduleTaskTitle.textContent = task.title;
    dom.rescheduleFormError.hidden = true;
    dom.rescheduleFormError.textContent = '';

    // По умолчанию подставляем следующий день (завтра относительно события)
    const baseDate = parseDateKey(occurrenceDate || task.date || getTodayKey());
    const tomorrowDate = addDays(baseDate, 1);
    setPickerDateValue(dom.rescheduleDateInput, dom.rescheduleDateTriggerText, toDateKey(tomorrowDate));

    const isAllDay = !task.hasTime;
    dom.rescheduleAllDayInput.checked = isAllDay;
    dom.rescheduleTimeFields.hidden = isAllDay;

    const startStr = task.hasTime && task.startTime ? task.startTime : '10:00';
    const endStr = task.hasTime && task.endTime ? task.endTime : '11:00';
    setPickerTimeValue(dom.rescheduleStartTimeInput, dom.rescheduleStartTimeText, startStr);
    setPickerTimeValue(dom.rescheduleEndTimeInput, dom.rescheduleEndTimeText, endStr);

    showModalBackdrop(dom.rescheduleModalBackdrop);
  }

  function closeRescheduleModal() {
    hideModalBackdrop(dom.rescheduleModalBackdrop, function () {
      state.rescheduleTarget = null;
    });
  }

  function handleRescheduleSubmit(ev) {
    ev.preventDefault();
    if (!state.rescheduleTarget) return;

    const newDate = dom.rescheduleDateInput.value;
    const isAllDay = dom.rescheduleAllDayInput.checked;

    if (!newDate) {
      dom.rescheduleFormError.textContent = 'Выберите новую дату.';
      dom.rescheduleFormError.hidden = false;
      return;
    }

    let startTime = null;
    let endTime = null;
    if (!isAllDay) {
      startTime = normalizeTimeString(dom.rescheduleStartTimeInput.value);
      endTime = normalizeTimeString(dom.rescheduleEndTimeInput.value);
      if (timeToMinutes(endTime) <= timeToMinutes(startTime)) {
        dom.rescheduleFormError.textContent = 'Время окончания должно быть позже времени начала.';
        dom.rescheduleFormError.hidden = false;
        return;
      }
    }

    const res = Storage.rescheduleTask(
      state.rescheduleTarget.taskId,
      state.rescheduleTarget.occurrenceDate,
      {
        date: newDate,
        hasTime: !isAllDay,
        startTime: startTime,
        endTime: endTime
      }
    );

    closeRescheduleModal();
    if (res && res.created) {
      markJustCreated(res.created.id);
      renderAll();
      const d = parseDateKey(newDate);
      showToast('Перенесено на ' + d.getDate() + ' ' + MONTHS_GEN[d.getMonth()] +
        (!isAllDay && startTime ? (', ' + startTime) : ''));
    }
  }

  function escapeHtml(str) {
    return String(str === null || str === undefined ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function buildTaskDayIndex(allTasks) {
    const byDate = new Map();
    const repeating = [];
    (allTasks || []).forEach(function (task) {
      if (!task || !task.date) return;
      if (task.repeat && task.repeat !== 'none') {
        const startDate = parseDateKey(task.date);
        const startWd = getWeekdayIndexMon(startDate);
        const daysSet = new Set(
          Array.isArray(task.repeatDays) && task.repeatDays.length > 0 ? task.repeatDays : [startWd]
        );
        const interval = Math.max(1, Math.min(12, Math.round(Number(task.repeatInterval) || 1)));
        const startWeekMonMs = startOfWeekMonday(startDate).getTime();
        repeating.push({
          task: task,
          repeat: task.repeat,
          startDateStr: task.date,
          endDateStr: task.repeatEndDate || null,
          startDay: startDate.getDate(),
          startMonth: startDate.getMonth(),
          daysSet: daysSet,
          interval: interval,
          startWeekMonMs: startWeekMonMs
        });
      } else {
        let bucket = byDate.get(task.date);
        if (!bucket) {
          bucket = [];
          byDate.set(task.date, bucket);
        }
        bucket.push(task);
      }
    });
    return { byDate: byDate, repeating: repeating };
  }

  function repeatingEntryOccursOnDate(entry, dateKey, targetDate, targetWd, targetDay, targetMonth, targetLastDay, targetWeekMonMs) {
    if (dateKey < entry.startDateStr) return false;
    if (entry.endDateStr && dateKey > entry.endDateStr) return false;
    const rep = entry.repeat;
    if (rep === 'daily') return true;
    if (rep === 'weekdays') return targetWd <= 4;
    if (rep === 'weekly') {
      if (!entry.daysSet.has(targetWd)) return false;
      if (entry.interval === 1) return true;
      const weekDiff = Math.round((targetWeekMonMs - entry.startWeekMonMs) / (7 * 86400000));
      return weekDiff >= 0 && (weekDiff % entry.interval === 0);
    }
    if (rep === 'monthly') {
      return targetDay === Math.min(entry.startDay, targetLastDay);
    }
    if (rep === 'yearly') {
      return targetMonth === entry.startMonth && targetDay === Math.min(entry.startDay, targetLastDay);
    }
    return dateKey === entry.startDateStr;
  }

  function getExpandedTasksFromIndex(index, dateKey) {
    const direct = index.byDate.get(dateKey);
    const matched = direct ? direct.slice() : [];
    const repList = index.repeating;
    if (repList.length > 0) {
      const targetDate = parseDateKey(dateKey);
      const targetWd = getWeekdayIndexMon(targetDate);
      const targetDay = targetDate.getDate();
      const targetMonth = targetDate.getMonth();
      const targetLastDay = new Date(targetDate.getFullYear(), targetMonth + 1, 0).getDate();
      const targetWeekMonMs = startOfWeekMonday(targetDate).getTime();

      for (let i = 0; i < repList.length; i++) {
        const entry = repList[i];
        if (repeatingEntryOccursOnDate(entry, dateKey, targetDate, targetWd, targetDay, targetMonth, targetLastDay, targetWeekMonMs)) {
          matched.push(entry.task);
        }
      }
    }
    return matched.length > 1 ? sortDayTasks(matched) : matched;
  }

  function getExpandedTasksForDate(dateKey, allTasks) {
    const source = allTasks || Storage.getTasks();
    return sortDayTasks(
      source.filter(function (task) {
        return taskOccursOnDate(task, dateKey);
      })
    );
  }

  function habitScheduledOnDate(habit, date) {
    const days = Array.isArray(habit.daysOfWeek) && habit.daysOfWeek.length > 0
      ? habit.daysOfWeek
      : [0, 1, 2, 3, 4, 5, 6];
    return days.includes(getWeekdayIndexMon(date));
  }

  function getHabitsForDate(date, allHabits) {
    const source = allHabits || Storage.getHabits();
    return source.filter(function (habit) {
      return habitScheduledOnDate(habit, date);
    });
  }

  function formatHabitSchedule(daysOfWeek) {
    const days = Array.isArray(daysOfWeek) && daysOfWeek.length > 0
      ? daysOfWeek.slice().sort(function (a, b) { return a - b; })
      : [0, 1, 2, 3, 4, 5, 6];
    if (days.length === 7) return 'Каждый день';
    if (days.join(',') === '0,1,2,3,4') return 'По будням (Пн–Пт)';
    if (days.join(',') === '5,6') return 'По выходным (Сб–Вс)';
    return days.map(function (i) { return WEEKDAYS_SHORT[i]; }).join(', ');
  }

  let lastCompletedClearTimer = null;
  let lastCreatedClearTimer = null;

  function markJustCompleted(key) {
    state.lastCompletedKey = key;
    if (lastCompletedClearTimer) clearTimeout(lastCompletedClearTimer);
    lastCompletedClearTimer = setTimeout(function () {
      state.lastCompletedKey = null;
    }, 560);
  }

  function markJustCreated(id) {
    state.lastCreatedId = id;
    if (lastCreatedClearTimer) clearTimeout(lastCreatedClearTimer);
    lastCreatedClearTimer = setTimeout(function () {
      state.lastCreatedId = null;
    }, 600);
  }

  function triggerRankCompleteSpark() {
    if (!state.profile || state.profile.activeRankEffect !== 'quasar') return;
    if (state.appearance && state.appearance.smoothMode) return;
    if (typeof document === 'undefined' || !document.body) return;
    const active = document.activeElement;
    let cx = Math.round((window.innerWidth || 1024) * 0.5);
    let cy = Math.round((window.innerHeight || 768) * 0.35);
    if (active && typeof active.getBoundingClientRect === 'function' && active !== document.body) {
      const rect = active.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        cx = Math.round(rect.left + Math.min(24, rect.width * 0.5));
        cy = Math.round(rect.top + rect.height * 0.5);
      }
    }
    const spark = document.createElement('span');
    spark.className = 'rank-complete-spark';
    spark.setAttribute('aria-hidden', 'true');
    spark.style.left = cx + 'px';
    spark.style.top = cy + 'px';
    document.body.appendChild(spark);
    setTimeout(function () {
      if (spark.parentNode) spark.parentNode.removeChild(spark);
    }, 320);
  }

  function toggleTaskWithSound(task, occurrenceDate) {
    const wasDone = isTaskCompletedOnDate(task, occurrenceDate);
    Storage.toggleTaskCompleted(task.id, occurrenceDate);
    if (!wasDone) {
      markJustCompleted('task:' + task.id + ':' + occurrenceDate);
      playCompletionSound();
      triggerRankCompleteSpark();
    }
  }

  function toggleHabitWithSound(habit, dateKey) {
    const wasDone = Boolean(habit.completions && habit.completions[dateKey]);
    Storage.toggleHabitDate(habit.id, dateKey);
    if (!wasDone) {
      markJustCompleted('habit:' + habit.id + ':' + dateKey);
      playCompletionSound();
      triggerRankCompleteSpark();
    }
  }

  // ==================== УВЕДОМЛЕНИЯ (TOAST) И ПЛАВНЫЕ МОДАЛКИ ====================

  const modalCloseTimers = new WeakMap();

  function showModalBackdrop(backdrop) {
    if (!backdrop) return;
    const pending = modalCloseTimers.get(backdrop);
    if (pending) {
      clearTimeout(pending);
      modalCloseTimers.delete(backdrop);
    }
    backdrop.classList.remove('is-closing');
    backdrop.hidden = false;
  }

  function hideModalBackdrop(backdrop, onHidden) {
    if (!backdrop || backdrop.hidden) {
      if (onHidden) onHidden();
      return;
    }
    const pending = modalCloseTimers.get(backdrop);
    if (pending) clearTimeout(pending);

    backdrop.classList.add('is-closing');
    const timerId = setTimeout(function () {
      backdrop.classList.remove('is-closing');
      backdrop.hidden = true;
      modalCloseTimers.delete(backdrop);
      if (onHidden) onHidden();
    }, 215);
    modalCloseTimers.set(backdrop, timerId);
  }

  /**
   * Плавное скольжение стеклянной капсулы (Liquid Glass Pill) через GPU transform.
   * Чтение и запись разделены по фазам в syncAllSlidingPills — 0 Layout Thrashing.
   */
  function syncAllSlidingPills(instant) {
    requestAnimationFrame(function () {
      const targets = [
        [dom.sidebarNav, dom.sidebarNavPill, '.nav-item.active'],
        [dom.viewSwitcher, dom.viewSwitcherPill, '.segment-btn.active'],
        [dom.mobileBottomNav, dom.mobileNavPill, '.mobile-nav-btn.active'],
        [dom.focusTabSwitcher, dom.focusTabSwitcherPill, '.segment-btn.active'],
        [dom.focusShopTabSwitcher, dom.focusShopTabPill, '.segment-btn.active'],
        [dom.focusStatsSourceSwitch, dom.focusStatsSourcePill, '.segment-btn.active']
      ];
      if (state.goals && state.goals.expanded && dom.goalsPeriodSwitch && dom.goalsPeriodPill) {
        targets.push([dom.goalsPeriodSwitch, dom.goalsPeriodPill, '.segment-btn.active']);
      }
      if (dom.settingsModalBackdrop && !dom.settingsModalBackdrop.hidden) {
        if (state.settingsTab === 'appearance') {
          targets.push([dom.glassStylePicker, dom.glassStylePill, '.appearance-seg-btn.active']);
          targets.push([dom.densityPicker, dom.densityPill, '.appearance-seg-btn.active']);
        } else if (state.settingsTab === 'profile' && dom.authSignedOutView && !dom.authSignedOutView.hidden) {
          targets.push([dom.authModeTabs, dom.authModePill, '.auth-mode-btn.active']);
        }
      }

      // Фаза 1: ТОЛЬКО чтение геометрии (один общий layout pass)
      const measurements = [];
      for (let i = 0; i < targets.length; i++) {
        const container = targets[i][0];
        const pill = targets[i][1];
        const selector = targets[i][2];
        if (!container || !pill) continue;
        const activeBtn = container.querySelector(selector);
        if (!activeBtn) continue;
        const cW = container.offsetWidth;
        const bW = activeBtn.offsetWidth;
        if (cW === 0 || bW === 0) continue;
        measurements.push({
          pill: pill,
          w: bW,
          h: activeBtn.offsetHeight,
          x: activeBtn.offsetLeft,
          y: activeBtn.offsetTop
        });
      }

      if (measurements.length === 0) return;

      // Фаза 2: ТОЛЬКО запись стилей (без принудительных reflow внутри цикла)
      for (let i = 0; i < measurements.length; i++) {
        const m = measurements[i];
        if (instant) m.pill.classList.add('no-transition');
        m.pill.style.width = m.w + 'px';
        m.pill.style.height = m.h + 'px';
        m.pill.style.transform = 'translate3d(' + m.x + 'px, ' + m.y + 'px, 0)';
        m.pill.classList.add('is-ready');
      }

      if (instant) {
        requestAnimationFrame(function () {
          for (let i = 0; i < measurements.length; i++) {
            measurements[i].pill.classList.remove('no-transition');
          }
        });
      }
    });
  }

  function animateCalendarTransition(direction) {
    const child = dom.calendarContainer.firstElementChild;
    if (!child) return;
    child.classList.remove('calendar-animate-in', 'calendar-animate-next', 'calendar-animate-prev');
    void child.offsetWidth;
    if (direction === 1) {
      child.classList.add('calendar-animate-next');
    } else if (direction === -1) {
      child.classList.add('calendar-animate-prev');
    } else {
      child.classList.add('calendar-animate-in');
    }
  }

  function openExternalUrl(url) {
    const target = String(url || '').trim();
    if (!/^https?:\/\//i.test(target)) return;
    if (window.kairoDesktop && typeof window.kairoDesktop.openExternal === 'function') {
      window.kairoDesktop.openExternal(target);
      return;
    }
    if (window.KairoAndroidNotifications && typeof window.KairoAndroidNotifications.openExternalUrl === 'function') {
      if (typeof window.KairoAndroidNotifications.isNative === 'function' && window.KairoAndroidNotifications.isNative()) {
        window.KairoAndroidNotifications.openExternalUrl(target);
        return;
      }
    }
    const cap = window.Capacitor;
    const bridge = cap && cap.Plugins ? cap.Plugins.WidgetBridge : null;
    if (cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform() && bridge && typeof bridge.openExternalUrl === 'function') {
      bridge.openExternalUrl({ url: target }).catch(function () {
        window.open(target, '_blank', 'noopener,noreferrer');
      });
      return;
    }
    window.open(target, '_blank', 'noopener,noreferrer');
  }

  function showToast(message, options) {
    const opts = options && typeof options === 'object' ? options : {};
    const el = document.createElement('div');
    el.className = 'toast' + (opts.actionLabel ? ' toast-with-action' : '');

    const textSpan = document.createElement('span');
    textSpan.className = 'toast-message';
    textSpan.textContent = message;
    el.appendChild(textSpan);

    let removed = false;
    function dismiss() {
      if (removed) return;
      removed = true;
      el.style.opacity = '0';
      el.style.transform = 'translateY(6px)';
      el.style.transition = 'opacity 180ms ease, transform 180ms ease';
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 200);
    }

    if (opts.actionLabel && typeof opts.onAction === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'toast-action-btn';
      btn.textContent = opts.actionLabel;
      btn.addEventListener('click', function () {
        opts.onAction();
        dismiss();
      });
      el.appendChild(btn);
    }

    dom.toastContainer.appendChild(el);
    const ttl = Number(opts.durationMs) > 0 ? Number(opts.durationMs) : (opts.actionLabel ? 4800 : 2200);
    setTimeout(dismiss, ttl);
  }

  function showPaymentsComingSoonToast(customMessage) {
    showToast(
      customMessage || 'Оформление Pro откроется совсем скоро. Следите за запуском и промокодами в Telegram-канале @kairo_planner',
      {
        durationMs: 5200,
        actionLabel: 'Открыть @kairo_planner ↗',
        onAction: function () {
          openExternalUrl(KAIRO_TELEGRAM_URL);
        }
      }
    );
  }

  // ==================== АККАУНТ, ПРОФИЛЬ, ЕДИНЫЕ НАСТРОЙКИ И СИНХРОНИЗАЦИЯ ====================

  function formatLastSynced(isoStr) {
    if (!isoStr) return 'Ещё не синхронизировано';
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return 'Синхронизировано';
    const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
    if (diffSec < 30) return 'Только что';
    const timeStr = pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    if (isSameDay(d, new Date())) {
      return 'Сегодня в ' + timeStr;
    }
    return d.getDate() + ' ' + MONTHS_SHORT[d.getMonth()] + ' в ' + timeStr;
  }

  function formatExactTimestamp(isoStr) {
    if (!isoStr) return 'ещё не выполнялась';
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return 'неизвестно';
    return d.getDate() + ' ' + MONTHS_SHORT[d.getMonth()] + ' в ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
  }

  function getSyncStatusMeta(syncState) {
    const st = syncState && syncState.status ? syncState.status : 'local';
    const pendingCount = syncState && Number.isFinite(syncState.pendingCount) ? syncState.pendingCount : 0;
    const exactTime = formatExactTimestamp(syncState && syncState.lastSyncedAt);

    if (!syncState || !syncState.user) {
      return {
        status: syncState && !syncState.online ? 'offline' : 'local',
        label: syncState && !syncState.online ? 'Офлайн' : 'Локально',
        icon: syncState && !syncState.online ? CLOUD_OFF_SVG : CLOUD_SVG,
        tooltip: 'Локальный режим — нажмите, чтобы войти и включить синхронизацию (Ctrl+Shift+S)'
      };
    }
    if (st === 'syncing') {
      return {
        status: 'syncing',
        label: 'Синхронизация...',
        icon: CLOUD_SYNC_SVG,
        tooltip: 'Идёт синхронизация с облаком...'
      };
    }
    if (st === 'offline') {
      return {
        status: 'offline',
        label: 'Офлайн',
        icon: CLOUD_OFF_SVG,
        tooltip: 'Нет сети — изменения сохранены локально и отправятся автоматически'
      };
    }
    if (st === 'error') {
      return {
        status: 'error',
        label: 'Ошибка',
        icon: CLOUD_OFF_SVG,
        tooltip: 'Ошибка синхронизации — нажмите, чтобы повторить (Ctrl+Shift+S)'
      };
    }
    if (pendingCount > 0) {
      return {
        status: 'pending',
        label: 'Есть изменения',
        icon: CLOUD_SYNC_SVG,
        tooltip: 'Ожидает отправки изменений: ' + pendingCount + ' · Последнее сохранение: ' + exactTime + ' · Нажмите для синхронизации (Ctrl+Shift+S)'
      };
    }
    return {
      status: 'synced',
      label: 'Синхронизировано',
      icon: CLOUD_SVG,
      tooltip: 'Облако активно (' + syncState.user.email + ') · Сохранено: ' + exactTime + ' · Нажмите или Ctrl+Shift+S'
    };
  }

  function getResolvedProfileMeta(syncState) {
    const s = syncState || Storage.getSyncState();
    const rawName = state.profile && state.profile.name ? state.profile.name.trim() : '';
    const email = s && s.user && s.user.email ? s.user.email : '';
    const fallbackName = email ? email.split('@')[0] : 'Гость Kairo';
    const displayName = rawName || fallbackName || 'Гость Kairo';
    const customAvatar = state.profile && state.profile.avatar ? state.profile.avatar.trim() : '';
    const words = displayName.split(/\s+/).filter(Boolean);
    const monogram = words.length >= 2
      ? (words[0].charAt(0) + words[1].charAt(0)).toUpperCase()
      : displayName.slice(0, 1).toUpperCase() || 'K';
    return {
      displayName: displayName,
      avatarText: customAvatar || monogram,
      isEmoji: Boolean(customAvatar)
    };
  }

  function renderProfileChips(focusData, syncState) {
    const profileMeta = getResolvedProfileMeta(syncState);
    const data = focusData || Storage.getFocusData();
    const info = getFocusRankProgress(data.xp || data.totalMinutes || 0);

    document.querySelectorAll('[data-profile-avatar]').forEach(function (el) {
      el.textContent = profileMeta.avatarText;
    });
    document.querySelectorAll('[data-profile-name]').forEach(function (el) {
      el.textContent = profileMeta.displayName;
    });
    document.querySelectorAll('[data-profile-rank-name]').forEach(function (el) {
      el.textContent = info.current.name;
    });
    document.querySelectorAll('[data-profile-rank-icon]').forEach(function (el) {
      el.innerHTML = buildRankIconSvg(info.current.id, 'chip-rank-' + info.current.id, { locked: false });
    });
  }

  function getRankById(rankId) {
    if (rankId === 'patron_aura') return PATRON_RANK_EFFECT;
    return FOCUS_RANKS.find(function (r) { return r.id === rankId; }) || null;
  }

  function applyRankEffect(effectId, focusData, instantSwitch) {
    const data = focusData || Storage.getFocusData();
    const xp = data.xp || data.totalMinutes || 0;
    const rank = effectId && effectId !== 'none' ? getRankById(effectId) : null;
    const isUnlocked = rank
      ? (rank.patronOnly ? isPatronUnlocked() : (xp >= rank.minXp))
      : false;
    const resolvedId = isUnlocked ? rank.id : 'none';
    state.profile.activeRankEffect = resolvedId;

    const root = document.documentElement;
    const prevId = root.getAttribute('data-rank-effect') || 'none';
    const nextBadgeText = (isUnlocked && rank.level >= 4)
      ? ((rank.level >= 11 ? '👑 ' : (rank.level >= 7 ? '✦ ' : '◆ ')) + rank.name)
      : '';
    const nextBadgeHidden = !nextBadgeText;

    const badgeNeedsUpdate = dom.sidebarBrandRankBadge && (
      dom.sidebarBrandRankBadge.hidden !== nextBadgeHidden ||
      dom.sidebarBrandRankBadge.textContent !== nextBadgeText
    );
    if (prevId === resolvedId && !badgeNeedsUpdate) {
      return resolvedId;
    }

    function applyDomMutations() {
      if (resolvedId === 'none') {
        root.removeAttribute('data-rank-effect');
        root.removeAttribute('data-rank-fx');
        root.removeAttribute('data-rank-tier');
        root.removeAttribute('data-rank-level');
      } else {
        root.setAttribute('data-rank-effect', resolvedId);
        root.setAttribute('data-rank-fx', resolvedId);
        root.setAttribute('data-rank-tier', rank.effectTier || 'low');
        root.setAttribute('data-rank-level', String(rank.level));
      }
      if (dom.sidebarBrandRankBadge) {
        dom.sidebarBrandRankBadge.hidden = nextBadgeHidden;
        dom.sidebarBrandRankBadge.textContent = nextBadgeText;
      }
    }

    if (instantSwitch !== false && prevId !== resolvedId) {
      withInstantThemeSwitch(applyDomMutations);
    } else {
      applyDomMutations();
    }
    return resolvedId;
  }

  function syncProfileRankEffectCards(appliedEffectId, xp) {
    const activeRankObj = appliedEffectId !== 'none' ? getRankById(appliedEffectId) : null;
    if (dom.profileActiveEffectLabel) {
      dom.profileActiveEffectLabel.textContent = activeRankObj
        ? ('Активен: «' + activeRankObj.effectName + '» — ' + activeRankObj.effectDesc)
        : 'Эффект отключён · Выберите любой открытый эффект своего уровня';
    }
    if (dom.profileDisableEffectBtn) {
      dom.profileDisableEffectBtn.hidden = appliedEffectId === 'none';
    }
    if (!dom.profileRankEffectsGrid) return;
    const hasPatron = isPatronUnlocked();
    dom.profileRankEffectsGrid.querySelectorAll('.rank-effect-card').forEach(function (card) {
      const rankId = card.getAttribute('data-rank-card-id');
      const rank = getRankById(rankId);
      if (!rank) return;
      const isPatronEffect = Boolean(rank.patronOnly);
      const needsPatron = isPatronEffect && !hasPatron;
      const unlocked = isPatronEffect ? hasPatron : (xp >= rank.minXp);
      const isActive = appliedEffectId === rank.id;
      card.classList.toggle('active', isActive);
      card.classList.toggle('is-locked', !unlocked);
      card.classList.toggle('is-patron-effect', isPatronEffect);
      card.classList.toggle('is-pro-locked', needsPatron);
      card.setAttribute('aria-checked', String(isActive));
      const sw = card.querySelector('.rank-effect-swatch');
      if (sw) {
        sw.textContent = unlocked ? (isActive ? '✓' : '✦') : (isPatronEffect ? '✦' : '🔒');
      }
      const tierEl = card.querySelector('.rank-effect-tier');
      if (tierEl) {
        tierEl.textContent = isPatronEffect
          ? (hasPatron ? 'Эксклюзив Мецената ✦' : '✦ Статус Меценат')
          : (xp >= rank.minXp ? ('Ур. ' + rank.level + ' · ' + rank.name) : formatRankThreshold(rank.minXp));
      }
      const previewBtn = card.querySelector('.rank-effect-preview-chip');
      if (previewBtn) {
        previewBtn.hidden = !needsPatron;
      }
    });
  }

  function renderProfileUI(focusData, syncState) {
    const profileMeta = getResolvedProfileMeta(syncState);
    const data = focusData || Storage.getFocusData();
    const xp = data.xp || data.totalMinutes || 0;
    const info = getFocusRankProgress(xp);
    const activeCurrency = Number(data.focusCurrency) || 0;
    state.profile.focusCurrency = activeCurrency;
    const appliedEffectId = applyRankEffect(state.profile.activeRankEffect, data);

    if (dom.profilePreviewAvatar) {
      dom.profilePreviewAvatar.textContent = profileMeta.avatarText;
    }
    if (dom.profileNameInput && document.activeElement !== dom.profileNameInput) {
      dom.profileNameInput.value = state.profile.name || '';
    }
    if (dom.profileAvatarGrid) {
      dom.profileAvatarGrid.innerHTML = '';
      PROFILE_AVATARS.forEach(function (av) {
        const btn = document.createElement('button');
        btn.type = 'button';
        const isActive = (state.profile.avatar || '') === av;
        btn.className = 'profile-avatar-option' + (isActive ? ' active' : '');
        btn.setAttribute('role', 'radio');
        btn.setAttribute('aria-checked', String(isActive));
        btn.title = av ? ('Аватар ' + av) : 'Монограмма по имени';
        btn.textContent = av || profileMeta.displayName.slice(0, 1).toUpperCase() || 'K';
        btn.addEventListener('click', function () {
          state.profile.avatar = av;
          Storage.savePrefs({ profileAvatar: av });
          renderProfileUI(null, Storage.getSyncState());
          renderProfileChips(null, Storage.getSyncState());
        });
        dom.profileAvatarGrid.appendChild(btn);
      });
    }

    if (dom.profileRankIcon) {
      dom.profileRankIcon.innerHTML = buildRankIconSvg(info.current.id, 'prof-rank-' + info.current.id, { locked: false });
    }
    if (dom.profileRankLevel) {
      dom.profileRankLevel.textContent = 'Путь Фокуса · Уровень ' + info.current.level + ' из ' + FOCUS_RANKS.length;
    }
    if (dom.profileRankName) {
      dom.profileRankName.textContent = info.current.name;
    }
    if (dom.profileRankBarFill) {
      dom.profileRankBarFill.style.width = info.pct + '%';
    }
    if (dom.profileRankMeta) {
      dom.profileRankMeta.textContent = info.next
        ? (formatNumberSpaced(info.xp) + ' / ' + formatNumberSpaced(info.next.minXp) + ' мин до уровня «' + info.next.name + '»')
        : (formatNumberSpaced(info.xp) + ' мин · Высший уровень достигнут');
    }
    if (dom.profileTotalMinsVal) {
      dom.profileTotalMinsVal.textContent = formatFocusMinutesTotal(data.totalMinutes || 0);
    }
    if (dom.profileCurrencyVal) {
      dom.profileCurrencyVal.textContent = '✦ ' + formatNumberSpaced(activeCurrency);
    }

    const activeRankObj = appliedEffectId !== 'none' ? getRankById(appliedEffectId) : null;
    syncProfileRankEffectCards(appliedEffectId, xp);

    if (dom.profileRankEffectsGrid) {
      const allEffects = FOCUS_RANKS.concat([PATRON_RANK_EFFECT]);
      if (dom.profileRankEffectsGrid.childElementCount !== allEffects.length) {
        dom.profileRankEffectsGrid.innerHTML = '';
        const hasPatron = isPatronUnlocked();
        const frag = document.createDocumentFragment();
        allEffects.forEach(function (rank) {
          const isPatronEffect = Boolean(rank.patronOnly);
          const needsPatron = isPatronEffect && !hasPatron;
          const unlocked = isPatronEffect ? hasPatron : (xp >= rank.minXp);
          const isActive = appliedEffectId === rank.id;
          const card = document.createElement('button');
          card.type = 'button';
          card.className = 'rank-effect-card' +
            (isActive ? ' active' : '') +
            (!unlocked ? ' is-locked' : '') +
            (isPatronEffect ? ' is-patron-effect' : '') +
            (needsPatron ? ' is-pro-locked' : '');
          card.style.setProperty('--eff-color', rank.accent);
          card.setAttribute('data-rank-card-id', rank.id);
          card.setAttribute('role', 'radio');
          card.setAttribute('aria-checked', String(isActive));
          card.title = unlocked
            ? (rank.effectName + ': ' + rank.effectDesc)
            : (isPatronEffect
              ? ('Эксклюзив статуса Меценат ✦ · ' + rank.effectDesc)
              : ('Откроется бесплатно на уровне «' + rank.name + '» (' + formatRankThreshold(rank.minXp) + ')'));

          card.innerHTML =
            '<span class="rank-effect-swatch" aria-hidden="true">' + (unlocked ? (isActive ? '✓' : '✦') : (isPatronEffect ? '✦' : '🔒')) + '</span>' +
            '<span class="rank-effect-meta">' +
              '<span class="rank-effect-name">' + escapeHtml(rank.effectName) + '</span>' +
              '<span class="rank-effect-tier">' + escapeHtml(isPatronEffect ? (hasPatron ? 'Эксклюзив Мецената ✦' : '✦ Статус Меценат') : (xp >= rank.minXp ? ('Ур. ' + rank.level + ' · ' + rank.name) : formatRankThreshold(rank.minXp))) + '</span>' +
              (isPatronEffect ? '<span class="pro-preview-chip rank-effect-preview-chip" data-preview-rank="' + escapeHtml(rank.id) + '" role="button" tabindex="0"' + (needsPatron ? '' : ' hidden') + '>Посмотреть превью</span>' : '') +
            '</span>';

          const previewChip = card.querySelector('.rank-effect-preview-chip');
          if (previewChip) {
            previewChip.addEventListener('click', function (ev) {
              ev.stopPropagation();
              startProPreview('rankEffect', rank.id, 'Аура «' + rank.effectName + '»');
            });
            previewChip.addEventListener('keydown', function (ev) {
              if (ev.key === 'Enter' || ev.key === ' ') {
                ev.preventDefault();
                ev.stopPropagation();
                startProPreview('rankEffect', rank.id, 'Аура «' + rank.effectName + '»');
              }
            });
          }

          card.addEventListener('click', function () {
            if (isPatronEffect && !isPatronUnlocked()) {
              handlePurchase('patron_pack');
              return;
            }
            const latestFocus = Storage.getFocusData();
            const latestXp = latestFocus.xp || latestFocus.totalMinutes || 0;
            if (!isPatronEffect && latestXp < rank.minXp) {
              const left = Math.max(1, rank.minXp - latestXp);
              showToast('До эффекта «' + rank.effectName + '» осталось ' + formatNumberSpaced(left) + ' мин фокуса');
              return;
            }
            clearProPreview(true);
            const nextId = state.profile.activeRankEffect === rank.id ? 'none' : rank.id;
            Storage.savePrefs({ activeRankEffect: nextId });
            const nextApplied = applyRankEffect(nextId, latestFocus, true);
            syncProfileRankEffectCards(nextApplied, latestXp);
            renderProfileChips(latestFocus, Storage.getSyncState());
            showToast(nextId === 'none' ? 'Ранговый эффект отключён' : ('Применён эффект «' + rank.effectName + '»'));
          });
          frag.appendChild(card);
        });
        dom.profileRankEffectsGrid.appendChild(frag);
      } else {
        syncProfileRankEffectCards(appliedEffectId, xp);
      }
    }

    renderMonetizationUI();
    renderProfileChips(data, syncState);
  }

  function renderOnboardingBanner(syncState) {
    if (!dom.onboardingBanner) return;
    const s = syncState || Storage.getSyncState();
    const p = Storage.getPrefs();
    const shouldShow = !s.user && !p.onboardingDismissed;
    dom.onboardingBanner.hidden = !shouldShow;
  }

  function dismissOnboarding(persistForever) {
    if (dom.onboardingBanner) {
      dom.onboardingBanner.hidden = true;
    }
    if (persistForever || (dom.onboardingDontShowInput && dom.onboardingDontShowInput.checked)) {
      Storage.savePrefs({ onboardingDismissed: true });
    }
  }

  function renderSyncStatusUI(syncState) {
    const s = syncState || Storage.getSyncState();
    const meta = getSyncStatusMeta(s);

    document.querySelectorAll('[data-sync-capsule]').forEach(function (btn) {
      btn.setAttribute('data-sync-status', meta.status);
      btn.title = meta.tooltip;
      const iconEl = btn.querySelector('.sync-icon');
      const textEl = btn.querySelector('.sync-text');
      if (iconEl) iconEl.innerHTML = meta.icon;
      if (textEl) textEl.textContent = meta.label;
    });

    const signedIn = Boolean(s.user);
    if (dom.authSignedOutView) dom.authSignedOutView.hidden = signedIn;
    if (dom.authSignedInView) dom.authSignedInView.hidden = !signedIn;

    if (signedIn) {
      const email = s.user.email || '';
      if (dom.authUserEmail) dom.authUserEmail.textContent = email;
      if (dom.authUserAvatar) dom.authUserAvatar.textContent = email ? email.charAt(0).toUpperCase() : 'U';
      if (dom.authModalSyncStatus) {
        dom.authModalSyncStatus.textContent = meta.label;
        dom.authModalSyncStatus.setAttribute('data-status', meta.status);
      }
      if (dom.authLastSyncText) dom.authLastSyncText.textContent = formatLastSynced(s.lastSyncedAt);
      if (dom.authSyncNowBtn) dom.authSyncNowBtn.disabled = meta.status === 'syncing';
      if (dom.authSignedInError) {
        if (s.lastError && meta.status === 'error') {
          dom.authSignedInError.textContent = s.lastError;
          dom.authSignedInError.hidden = false;
        } else {
          dom.authSignedInError.hidden = true;
        }
      }
    } else if (dom.authSyncNowBtn) {
      dom.authSyncNowBtn.disabled = true;
    }

    if (dom.settingsSyncModeBadge) {
      dom.settingsSyncModeBadge.textContent = signedIn ? meta.label : 'Локально';
      dom.settingsSyncModeBadge.setAttribute('data-state', signedIn && meta.status === 'synced' ? 'on' : 'off');
    }
    if (dom.settingsSyncEmail) {
      dom.settingsSyncEmail.textContent = signedIn ? (s.user.email || 'Аккаунт') : 'Локальный режим (без входа)';
    }
    if (dom.settingsLastSyncLabel) {
      dom.settingsLastSyncLabel.textContent = formatLastSynced(s.lastSyncedAt);
    }
    if (dom.settingsPendingLabel) {
      dom.settingsPendingLabel.textContent = String(s.pendingCount || 0);
    }

    renderProfileChips(null, s);
    renderOnboardingBanner(s);
  }

  async function triggerQuickCloudSync() {
    const s = Storage.getSyncState();
    if (!s || !s.user) {
      openSettingsModal('profile');
      showToast('Войдите в аккаунт для облачной синхронизации');
      return false;
    }
    const ok = await Storage.syncNow();
    renderSyncStatusUI(Storage.getSyncState());
    if (ok) {
      if (state.syncSuccessTimer) clearTimeout(state.syncSuccessTimer);
      document.querySelectorAll('[data-sync-capsule]').forEach(function (btn) {
        btn.classList.add('is-just-synced');
      });
      state.syncSuccessTimer = setTimeout(function () {
        document.querySelectorAll('[data-sync-capsule]').forEach(function (btn) {
          btn.classList.remove('is-just-synced');
        });
        state.syncSuccessTimer = null;
      }, 1600);
      showToast('Данные синхронизированы с облаком');
    } else {
      showToast('Не удалось синхронизировать');
    }
    return ok;
  }

  function setSettingsTab(tabId) {
    const validTabs = ['profile', 'appearance', 'sync', 'audio', 'about'];
    const nextTab = validTabs.includes(tabId) ? tabId : 'profile';
    state.settingsTab = nextTab;

    if (dom.settingsTabs) {
      dom.settingsTabs.querySelectorAll('[data-settings-tab]').forEach(function (btn) {
        const active = btn.getAttribute('data-settings-tab') === nextTab;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', String(active));
      });
    }

    if (dom.settingsModalBackdrop) {
      dom.settingsModalBackdrop.querySelectorAll('[data-settings-panel]').forEach(function (panel) {
        const active = panel.getAttribute('data-settings-panel') === nextTab;
        panel.hidden = !active;
        panel.classList.toggle('active', active);
      });
    }

    if (nextTab === 'profile') {
      renderProfileUI(null, Storage.getSyncState());
    } else if (nextTab === 'sync') {
      renderSyncStatusUI(Storage.getSyncState());
    } else if (nextTab === 'audio') {
      renderAudioControls();
      renderNotificationSettingsUI();
    }

    syncAllSlidingPills(true);
  }

  function openSettingsModal(tabId) {
    closeTaskContextMenu();
    closeSubtasksPopover();
    closeFocusMixerPopover();
    if (dom.authError) dom.authError.hidden = true;
    if (dom.authInfo) dom.authInfo.hidden = true;
    if (dom.authSignedInError) dom.authSignedInError.hidden = true;

    setSettingsTab(tabId || state.settingsTab || 'profile');
    renderSyncStatusUI(Storage.getSyncState());
    if (Storage.isSignedIn && Storage.isSignedIn() && typeof Storage.refreshUserSubscription === 'function') {
      Storage.refreshUserSubscription();
    }
    renderAudioControls();
    renderNotificationSettingsUI();
    showModalBackdrop(dom.settingsModalBackdrop);
    syncAllSlidingPills(true);
  }

  function closeSettingsModal() {
    closeAllGlassDropdowns();
    hideModalBackdrop(dom.settingsModalBackdrop);
  }

  function openWhatsNewModal() {
    showModalBackdrop(dom.whatsNewModalBackdrop);
  }

  function closeWhatsNewModal() {
    hideModalBackdrop(dom.whatsNewModalBackdrop);
    Storage.savePrefs({ lastSeenVersion: APP_VERSION });
  }

  function maybeShowWhatsNewModal() {
    const p = Storage.getPrefs();
    if (p.lastSeenVersion !== APP_VERSION) {
      openWhatsNewModal();
    }
  }

  function hideAppSplash() {
    if (!dom.appSplash || dom.appSplash.hidden) return;
    if (dom.appSplashProgress) {
      dom.appSplashProgress.style.width = '100%';
    }
    setTimeout(function () {
      if (!dom.appSplash) return;
      dom.appSplash.classList.add('is-hidden');
      setTimeout(function () {
        if (dom.appSplash) dom.appSplash.hidden = true;
        maybeShowWhatsNewModal();
      }, 290);
    }, 90);
  }

  function applyAudioPrefs(nextPrefs) {
    const p = nextPrefs || Storage.getPrefs();
    state.audio.master = Number.isFinite(Number(p.masterVolume)) ? Math.max(0, Math.min(100, Math.round(Number(p.masterVolume)))) : 100;
    state.audio.ui = Number.isFinite(Number(p.uiVolume)) ? Math.max(0, Math.min(100, Math.round(Number(p.uiVolume)))) : 100;
    state.audio.timer = Number.isFinite(Number(p.timerVolume)) ? Math.max(0, Math.min(100, Math.round(Number(p.timerVolume)))) : 100;
    state.audio.ambient = Number.isFinite(Number(p.ambientVolume)) ? Math.max(0, Math.min(100, Math.round(Number(p.ambientVolume)))) : 100;
    renderAudioControls();
    if (typeof AmbientMixer !== 'undefined' && AmbientMixer && typeof AmbientMixer.sync === 'function') {
      AmbientMixer.sync();
    }
  }

  function renderAudioControls() {
    if (dom.volMasterRange) dom.volMasterRange.value = String(state.audio.master);
    if (dom.volMasterValue) dom.volMasterValue.textContent = state.audio.master + '%';
    if (dom.volUiRange) dom.volUiRange.value = String(state.audio.ui);
    if (dom.volUiValue) dom.volUiValue.textContent = state.audio.ui + '%';
    if (dom.volTimerRange) dom.volTimerRange.value = String(state.audio.timer);
    if (dom.volTimerValue) dom.volTimerValue.textContent = state.audio.timer + '%';
    if (dom.volAmbientRange) dom.volAmbientRange.value = String(state.audio.ambient);
    if (dom.volAmbientValue) dom.volAmbientValue.textContent = state.audio.ambient + '%';
  }

  function exportBackupJson() {
    try {
      const snapshot = Storage.exportSnapshot();
      const json = JSON.stringify(snapshot, null, 2);
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'kairo-backup-' + getTodayKey() + '.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 1000);
      showToast('Резервная копия JSON сохранена');
    } catch (err) {
      showToast('Не удалось экспортировать данные');
    }
  }

  async function handleImportBackupFile(file) {
    if (!file) return;
    try {
      const rawText = await file.text();
      const parsed = JSON.parse(rawText);
      const res = Storage.importSnapshot(parsed);
      const nextPrefs = Storage.getPrefs();
      state.soundEnabled = nextPrefs.soundEnabled !== false;
      state.profile.name = nextPrefs.profileName || '';
      state.profile.avatar = nextPrefs.profileAvatar || '';
      state.profile.focusCurrency = Number(nextPrefs.focusCurrency) || 0;
      renderSoundButtons();
      applyAppearanceSettings(nextPrefs, true);
      applyAudioPrefs(nextPrefs);
      applyNotificationPrefs(nextPrefs);

      const nextFocus = Storage.getFocusData();
      state.focus.selectedCandleId = nextFocus.selectedCandleId || 'classic_wax';
      state.focus.mixer = Object.assign({ crackle: 0, rain: 0, brown: 0, wind: 0, onlyDuringTimer: true, sfxEnabled: true }, nextFocus.soundMixer || {});
      state.focus.lastGallerySig = '';
      state.focus.lastShelfSig = '';

      renderAll();
      renderFocusSection();
      renderProfileUI(nextFocus, Storage.getSyncState());
      renderSyncStatusUI(Storage.getSyncState());
      syncRemindersSchedule();

      const tCount = res && Number.isFinite(res.tasksCount) ? res.tasksCount : 0;
      const hCount = res && Number.isFinite(res.habitsCount) ? res.habitsCount : 0;
      showToast('Импорт выполнен: задач ' + tCount + ', привычек ' + hCount);
    } catch (err) {
      showToast((err && err.message) ? err.message : 'Некорректный JSON-файл резервной копии');
    }
  }

  function setAuthMode(mode) {
    state.authMode = mode === 'register' ? 'register' : 'login';
    if (dom.authModeTabs) {
      dom.authModeTabs.querySelectorAll('[data-auth-mode]').forEach(function (btn) {
        const active = btn.getAttribute('data-auth-mode') === state.authMode;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', String(active));
      });
    }
    if (dom.authSubmitBtn) {
      dom.authSubmitBtn.textContent = state.authMode === 'register' ? 'Создать аккаунт' : 'Войти';
    }
    if (dom.authPasswordInput) {
      dom.authPasswordInput.setAttribute('autocomplete', state.authMode === 'register' ? 'new-password' : 'current-password');
    }
    if (dom.authError) dom.authError.hidden = true;
    if (dom.authInfo) dom.authInfo.hidden = true;
    renderSyncStatusUI(Storage.getSyncState());
    syncAllSlidingPills(false);
  }

  function openAuthModal() {
    openSettingsModal('profile');
  }

  function closeAuthModal() {
    closeSettingsModal();
  }

  async function handleAuthFormSubmit(ev) {
    ev.preventDefault();
    const email = dom.authEmailInput.value.trim();
    const password = dom.authPasswordInput.value;

    dom.authError.hidden = true;
    dom.authInfo.hidden = true;

    if (!email || !email.includes('@')) {
      dom.authError.textContent = 'Введите корректный email.';
      dom.authError.hidden = false;
      dom.authEmailInput.focus();
      return;
    }

    if (!password || password.length < 6) {
      dom.authError.textContent = 'Пароль должен содержать не менее 6 символов.';
      dom.authError.hidden = false;
      dom.authPasswordInput.focus();
      return;
    }

    const prevLabel = dom.authSubmitBtn.textContent;
    dom.authSubmitBtn.disabled = true;
    dom.authSubmitBtn.textContent = state.authMode === 'register' ? 'Создание...' : 'Вход...';

    try {
      const res = state.authMode === 'register'
        ? await Storage.signUp(email, password)
        : await Storage.signIn(email, password);

      if (!res.ok) {
        dom.authError.textContent = res.error || 'Не удалось выполнить вход.';
        dom.authError.hidden = false;
        return;
      }

      if (res.needsConfirmation) {
        dom.authInfo.textContent = 'Регистрация прошла успешно! Проверьте почту и перейдите по ссылке подтверждения, затем войдите в аккаунт.';
        dom.authInfo.hidden = false;
        dom.authPasswordInput.value = '';
        return;
      }

      dom.authPasswordInput.value = '';
      showToast(state.authMode === 'register' ? 'Аккаунт создан и подключён к облаку' : 'Вход выполнен');
      renderSyncStatusUI(Storage.getSyncState());
      renderProfileUI(null, Storage.getSyncState());
    } finally {
      dom.authSubmitBtn.disabled = false;
      dom.authSubmitBtn.textContent = prevLabel;
    }
  }

  function applyRemoteCloudChanges() {
    // Обновляем локальное состояние настроек и фокуса из свежих облачных данных
    const nextPrefs = Storage.getPrefs();
    const nextFocus = Storage.getFocusData();
    state.soundEnabled = nextPrefs.soundEnabled !== false;
    state.profile.name = nextPrefs.profileName || '';
    state.profile.avatar = nextPrefs.profileAvatar || '';
    state.profile.activeRankEffect = nextPrefs.activeRankEffect || 'none';
    state.profile.focusCurrency = Number(nextFocus.focusCurrency || nextPrefs.focusCurrency) || 0;
    renderSoundButtons();
    applyAppearanceSettings(nextPrefs, false);
    applyAudioPrefs(nextPrefs);
    applyNotificationPrefs(nextPrefs);
    applyRankEffect(state.profile.activeRankEffect, nextFocus);
    renderMonetizationUI();
    renderProfileUI(nextFocus, Storage.getSyncState());

    state.focus.selectedCandleId = nextFocus.selectedCandleId || 'classic_wax';
    state.stopwatch.activeStopwatchId = nextFocus.activeStopwatchId || 'sw_classic';
    state.focus.mixer = Object.assign({ crackle: 0, rain: 0, brown: 0, wind: 0, onlyDuringTimer: true, sfxEnabled: true }, nextFocus.soundMixer || {});
    renderFocusStats(nextFocus);
    if (state.focus.status === 'idle') {
      state.focus.focusMinutes = nextFocus.lastMinutes || 30;
      state.focus.breakMinutes = nextFocus.lastBreakMinutes || 5;
      state.focus.cycles = nextFocus.lastCycles || 1;
      state.focus.phaseTotalMs = state.focus.focusMinutes * 60 * 1000;
      state.focus.remainingMs = state.focus.phaseTotalMs;
    }

    syncMixerUiControls();
    renderAll();
    renderGoalsPanel();
    if (state.activeSection === 'countdown') {
      renderCountdownSection();
    }
    syncCountdownTicker();
    syncRemindersSchedule();
  }

  // ==================== СТЕКЛЯННЫЕ ВЫПАДАЮЩИЕ СПИСКИ И НАПОМИНАНИЯ ====================

  const reminderTimers = [];
  let cachedUpcomingReminders = [];

  function getReminderLabel(val) {
    const key = val === null || val === undefined ? 'none' : String(val);
    return REMINDER_LABELS[key] || REMINDER_LABELS.none;
  }

  function setGlassDropdownValue(dropdownEl, inputEl, textEl, menuEl, value) {
    const rawVal = value === null || value === undefined ? '' : String(value);
    const options = menuEl ? Array.from(menuEl.querySelectorAll('.glass-dropdown-option')) : [];
    let matchedOpt = null;
    for (let i = 0; i < options.length; i++) {
      if (options[i].getAttribute('data-value') === rawVal) {
        matchedOpt = options[i];
        break;
      }
    }
    if (!matchedOpt && options.length > 0) {
      matchedOpt = options[0];
    }

    const val = matchedOpt
      ? (matchedOpt.getAttribute('data-value') || 'none')
      : (REMINDER_LABELS[rawVal] ? rawVal : (REPEAT_LABELS[rawVal] ? rawVal : 'none'));

    if (inputEl) inputEl.value = val;
    if (textEl) {
      if (matchedOpt) {
        textEl.textContent = matchedOpt.textContent.trim();
      } else if (REPEAT_LABELS[val]) {
        textEl.textContent = REPEAT_LABELS[val];
      } else {
        textEl.textContent = getReminderLabel(val);
      }
    }
    if (menuEl) {
      options.forEach(function (opt) {
        const sel = opt.getAttribute('data-value') === val;
        opt.classList.toggle('selected', sel);
        opt.setAttribute('aria-selected', String(sel));
      });
    }
    return val;
  }

  function closeAllGlassDropdowns(exceptDropdown) {
    document.querySelectorAll('.glass-dropdown.is-open').forEach(function (dd) {
      if (exceptDropdown && dd === exceptDropdown) return;
      dd.classList.remove('is-open');
      const trig = dd.querySelector('.glass-dropdown-trigger');
      const menu = dd.querySelector('.glass-dropdown-menu');
      if (trig) trig.setAttribute('aria-expanded', 'false');
      if (menu) {
        menu.hidden = true;
        menu.classList.remove('open-upward');
      }
    });
  }

  function toggleGlassDropdown(dropdownEl, triggerEl, menuEl) {
    if (!dropdownEl || !menuEl) return;
    const willOpen = menuEl.hidden;
    closeAllGlassDropdowns(willOpen ? dropdownEl : null);

    if (!willOpen) {
      dropdownEl.classList.remove('is-open');
      if (triggerEl) triggerEl.setAttribute('aria-expanded', 'false');
      menuEl.hidden = true;
      menuEl.classList.remove('open-upward');
      return;
    }

    dropdownEl.classList.add('is-open');
    if (triggerEl) triggerEl.setAttribute('aria-expanded', 'true');
    menuEl.classList.remove('open-upward');
    menuEl.hidden = false;

    const trigRect = triggerEl ? triggerEl.getBoundingClientRect() : dropdownEl.getBoundingClientRect();
    const spaceBelow = window.innerHeight - trigRect.bottom - 14;
    const spaceAbove = trigRect.top - 14;
    if (spaceBelow < 210 && spaceAbove > spaceBelow) {
      menuEl.classList.add('open-upward');
    }
  }

  function bindGlassDropdown(dropdownEl, inputEl, triggerEl, textEl, menuEl, onChange) {
    if (!dropdownEl || !triggerEl || !menuEl) return;
    triggerEl.addEventListener('click', function (ev) {
      ev.stopPropagation();
      toggleGlassDropdown(dropdownEl, triggerEl, menuEl);
    });

    menuEl.querySelectorAll('.glass-dropdown-option').forEach(function (opt) {
      opt.addEventListener('click', function (ev) {
        ev.stopPropagation();
        const nextVal = setGlassDropdownValue(dropdownEl, inputEl, textEl, menuEl, opt.getAttribute('data-value'));
        closeAllGlassDropdowns();
        if (typeof onChange === 'function') {
          onChange(nextVal);
        }
      });
    });
  }

  function getBrowserNotificationPermission() {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    return window.Notification.permission || 'default';
  }

  function applyNotificationPrefs(nextPrefs) {
    const p = nextPrefs || Storage.getPrefs();
    state.notifications.enabled = Boolean(p.notificationsEnabled);
    state.notifications.defaultReminder = REMINDER_LABELS[String(p.defaultReminder)]
      ? String(p.defaultReminder)
      : '15';
    renderNotificationSettingsUI();
  }

  function renderNotificationSettingsUI() {
    const perm = getBrowserNotificationPermission();
    const isBlocked = perm === 'denied';
    const isOn = Boolean(state.notifications.enabled) && !isBlocked;

    if (dom.notifEnabledInput) {
      dom.notifEnabledInput.checked = isOn;
    }
    if (dom.notifStatusBadge) {
      if (isBlocked) {
        dom.notifStatusBadge.textContent = 'Заблокированы';
        dom.notifStatusBadge.setAttribute('data-state', 'blocked');
      } else if (isOn) {
        dom.notifStatusBadge.textContent = 'Вкл';
        dom.notifStatusBadge.setAttribute('data-state', 'on');
      } else {
        dom.notifStatusBadge.textContent = 'Выкл';
        dom.notifStatusBadge.setAttribute('data-state', 'off');
      }
    }
    if (dom.notifDefaultWrap) {
      dom.notifDefaultWrap.classList.toggle('is-disabled', !isOn);
    }
    setGlassDropdownValue(
      dom.notifDefaultReminderDropdown,
      dom.notifDefaultReminderInput,
      dom.notifDefaultReminderText,
      dom.notifDefaultReminderMenu,
      state.notifications.defaultReminder
    );
  }

  async function handleNotificationToggleChange() {
    if (!dom.notifEnabledInput) return;
    const wantsEnabled = Boolean(dom.notifEnabledInput.checked);

    if (wantsEnabled) {
      const perm = getBrowserNotificationPermission();
      if (perm === 'denied') {
        state.notifications.enabled = false;
        Storage.savePrefs({ notificationsEnabled: false });
        renderNotificationSettingsUI();
        showToast('Уведомления заблокированы — разрешите их в настройках браузера');
        return;
      }
      if (perm === 'default' && typeof window.Notification.requestPermission === 'function') {
        try {
          const result = await window.Notification.requestPermission();
          if (result !== 'granted') {
            state.notifications.enabled = false;
            Storage.savePrefs({ notificationsEnabled: false });
            renderNotificationSettingsUI();
            showToast('Разрешение на уведомления не выдано');
            return;
          }
        } catch (err) {
          state.notifications.enabled = false;
          Storage.savePrefs({ notificationsEnabled: false });
          renderNotificationSettingsUI();
          return;
        }
      }
    }

    state.notifications.enabled = wantsEnabled;
    Storage.savePrefs({ notificationsEnabled: wantsEnabled });
    renderNotificationSettingsUI();
    syncRemindersSchedule();
    showToast(wantsEnabled ? 'Уведомления включены' : 'Уведомления отключены');
  }

  function stableReminderNumericId(key) {
    let hash = 2166136261;
    const str = String(key || '');
    for (let i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0) % 2147483000 + 1;
  }

  function readFiredRemindersMap() {
    try {
      const raw = window.localStorage.getItem(FIRED_REMINDERS_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (err) {
      return {};
    }
  }

  function markReminderFired(key) {
    try {
      const map = readFiredRemindersMap();
      map[key] = Date.now();
      const entries = Object.entries(map).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 300);
      const compact = {};
      entries.forEach(function (pair) { compact[pair[0]] = pair[1]; });
      window.localStorage.setItem(FIRED_REMINDERS_KEY, JSON.stringify(compact));
    } catch (err) {
      // ignore storage quota issues
    }
  }

  function formatReminderBody(task, offsetMinutes) {
    const timePart = task.hasTime && task.startTime
      ? (task.startTime + (task.endTime ? ('–' + task.endTime) : ''))
      : 'Весь день';
    if (offsetMinutes === 0) return 'Сейчас · ' + timePart;
    if (offsetMinutes === 1440) return 'Завтра · ' + timePart;
    if (offsetMinutes === 60) return 'Через 1 час · ' + timePart;
    return 'Через ' + offsetMinutes + ' мин · ' + timePart;
  }

  function computeUpcomingReminders(horizonDays) {
    const daysAhead = Number.isFinite(horizonDays) ? horizonDays : 14;
    const allTasks = Storage.getTasks();
    const nowMs = Date.now();
    const graceMs = 2 * 60 * 1000;
    const todayBase = stripTime(new Date());
    const firedMap = readFiredRemindersMap();
    const results = [];

    for (let offsetDay = 0; offsetDay <= daysAhead; offsetDay++) {
      const d = addDays(todayBase, offsetDay);
      const dateKey = toDateKey(d);
      const dayTasks = getExpandedTasksForDate(dateKey, allTasks);

      dayTasks.forEach(function (task) {
        if (!task.reminder || task.reminder === 'none') return;
        const offsetMin = parseInt(task.reminder, 10);
        if (!Number.isFinite(offsetMin) || offsetMin < 0) return;

        const st = getTaskStatusOnDate(task, dateKey);
        if (st.status !== 'active') return;
        if (isTaskCompletedOnDate(task, dateKey)) return;

        let hh = 9;
        let mm = 0;
        if (task.hasTime && task.startTime) {
          const parts = String(task.startTime).split(':').map(Number);
          hh = Number.isFinite(parts[0]) ? parts[0] : 9;
          mm = Number.isFinite(parts[1]) ? parts[1] : 0;
        }
        const eventDate = new Date(d.getFullYear(), d.getMonth(), d.getDate(), hh, mm, 0, 0);
        const eventAtMs = eventDate.getTime();
        const triggerAtMs = eventAtMs - (offsetMin * 60 * 1000);

        if (triggerAtMs < nowMs - graceMs) return;

        const key = task.id + ':' + dateKey + ':' + task.reminder;
        if (firedMap[key]) return;

        results.push({
          key: key,
          numericId: stableReminderNumericId(key),
          taskId: task.id,
          occurrenceDate: dateKey,
          title: task.title,
          body: formatReminderBody(task, offsetMin),
          eventAt: new Date(eventAtMs).toISOString(),
          triggerAt: new Date(triggerAtMs).toISOString(),
          triggerAtMs: triggerAtMs,
          offsetMinutes: offsetMin,
          hasTime: Boolean(task.hasTime),
          startTime: task.startTime || null,
          endTime: task.endTime || null
        });
      });
    }

    results.sort(function (a, b) { return a.triggerAtMs - b.triggerAtMs; });
    return results;
  }

  function fireLocalWebReminder(rem) {
    if (!rem || !state.notifications.enabled) return;
    const firedMap = readFiredRemindersMap();
    if (firedMap[rem.key]) return;

    // Убеждаемся, что задача всё ещё существует, активна и не выполнена
    const task = Storage.getTaskById(rem.taskId);
    if (!task || task.reminder === 'none') return;
    if (getTaskStatusOnDate(task, rem.occurrenceDate).status !== 'active') return;
    if (isTaskCompletedOnDate(task, rem.occurrenceDate)) return;

    markReminderFired(rem.key);

    if (getBrowserNotificationPermission() === 'granted') {
      try {
        const notif = new window.Notification(rem.title, {
          body: rem.body,
          icon: './icon-192.png',
          badge: './icon-192.png',
          tag: rem.key
        });
        notif.onclick = function () {
          try { window.focus(); } catch (e) {}
          state.currentDate = parseDateKey(rem.occurrenceDate);
          switchSection('calendar');
          notif.close();
        };
      } catch (err) {
        // Fallback на тост ниже
      }
    }

    if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
      playCompletionSound();
      showToast('🔔 ' + rem.title + ' · ' + rem.body);
    }
  }

  function clearScheduledWebReminderTimers() {
    while (reminderTimers.length > 0) {
      clearTimeout(reminderTimers.pop());
    }
  }

  function checkDueReminders() {
    if (!state.notifications.enabled || cachedUpcomingReminders.length === 0) return;
    const nowMs = Date.now();
    let firedAny = false;
    for (let i = 0; i < cachedUpcomingReminders.length; i++) {
      const rem = cachedUpcomingReminders[i];
      if (rem.triggerAtMs > nowMs + 1500) break; // отсортировано по triggerAtMs
      fireLocalWebReminder(rem);
      firedAny = true;
    }
    if (firedAny) {
      cachedUpcomingReminders = cachedUpcomingReminders.filter(function (r) {
        return r.triggerAtMs > nowMs + 1500;
      });
    }
  }

  /**
   * Пересобирает расписание локальных веб-напоминаний и отправляет событие
   * `planner-reminders-updated` для внешней интеграции (например, Capacitor на Android).
   */
  function syncRemindersSchedule() {
    clearScheduledWebReminderTimers();
    const upcoming = state.notifications.enabled ? computeUpcomingReminders(14) : [];
    cachedUpcomingReminders = upcoming;

    if (state.notifications.enabled) {
      const nowMs = Date.now();
      const maxWindowMs = 24 * 60 * 60 * 1000;
      upcoming.forEach(function (rem) {
        const delay = rem.triggerAtMs - nowMs;
        if (delay <= 1500) {
          fireLocalWebReminder(rem);
        } else if (delay <= maxWindowMs) {
          const tid = setTimeout(function () {
            fireLocalWebReminder(rem);
          }, delay);
          reminderTimers.push(tid);
        }
      });
    }

    // Точка интеграции для нативных фоновых пушей (Capacitor Android LocalNotifications и др.)
    try {
      window.dispatchEvent(new CustomEvent('planner-reminders-updated', {
        detail: {
          enabled: Boolean(state.notifications.enabled),
          defaultReminder: state.notifications.defaultReminder,
          reminders: upcoming,
          updatedAt: new Date().toISOString()
        }
      }));
    } catch (err) {
      // ignore if CustomEvent unsupported
    }
  }

  window.KairoReminders = {
    getUpcoming: function (horizonDays) {
      return state.notifications.enabled ? computeUpcomingReminders(horizonDays || 14) : [];
    },
    isEnabled: function () {
      return Boolean(state.notifications.enabled);
    },
    resync: syncRemindersSchedule
  };

  // ==================== НАСТРОЙКИ ВНЕШНЕГО ВИДА, ТЕМ И СЕЗОННОГО СНЕГОПАДА ====================

  const THEME_LABELS = {
    none: 'Без темы',
    midnight: 'Полночь',
    aurora: 'Аврора',
    obsidian_gold: 'Обсидиан',
    deep_ocean: 'Океан',
    sakura_neon: 'Сакура',
    cozy_graphite: 'Графит',
    lavender_mist: 'Лаванда',
    new_year: 'Новогодняя ночь',
    deep_space: 'Глубокий космос',
    neon_rain: 'Неоновый дождь',
    emerald_forest: 'Изумрудный лес',
    sunset_amber: 'Закатный янтарь'
  };

  const ANIMATED_EFFECT_THEMES = [
    'new_year', 'sakura_neon', 'aurora', 'obsidian_gold', 'lavender_mist',
    'deep_space', 'neon_rain', 'emerald_forest', 'sunset_amber'
  ];

  const GLASS_LABELS = {
    airy: 'Кристалл',
    standard: 'Матовое',
    dense: 'Тонированное'
  };

  const CARD_STYLE_LABELS = {
    liquid: 'Жидкое стекло',
    crystal: 'Кристальный контур',
    capsule: 'Мягкая капсула',
    minimal: 'Минимализм',
    winter: 'Новогодние карточки'
  };

  const SnowfallController = (function () {
    let rafId = null;
    let active = false;
    let currentEffect = 'none';
    let farFlakes = [];
    let nearFlakes = [];
    let particles = [];
    let meteors = [];
    let sprites = Object.create(null);
    let width = 0;
    let height = 0;
    let dpr = 1;
    let lastTime = 0;
    let elapsedSec = 0;

    function createBokehSprite(innerColor, outerColor, size) {
      if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
      const s = size || 32;
      const sprite = document.createElement('canvas');
      sprite.width = s;
      sprite.height = s;
      const sctx = sprite.getContext('2d');
      if (!sctx || typeof sctx.createRadialGradient !== 'function') return null;
      const c = s / 2;
      const grad = sctx.createRadialGradient(c, c, 1, c, c, c);
      grad.addColorStop(0, innerColor);
      grad.addColorStop(0.5, outerColor);
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      sctx.fillStyle = grad;
      sctx.fillRect(0, 0, s, s);
      return sprite;
    }

    function ensureSprites() {
      if (!sprites.ice) sprites.ice = createBokehSprite('rgba(232, 248, 255, 0.95)', 'rgba(182, 232, 255, 0.34)');
      if (!sprites.gold) sprites.gold = createBokehSprite('rgba(255, 234, 174, 0.9)', 'rgba(255, 202, 114, 0.28)');
      if (!sprites.lavender) sprites.lavender = createBokehSprite('rgba(224, 198, 255, 0.92)', 'rgba(168, 126, 255, 0.32)');
      if (!sprites.emerald) sprites.emerald = createBokehSprite('rgba(138, 252, 202, 0.92)', 'rgba(54, 206, 148, 0.32)');
      if (!sprites.amber) sprites.amber = createBokehSprite('rgba(255, 212, 134, 0.72)', 'rgba(246, 132, 68, 0.22)', 64);
      if (!sprites.rose) sprites.rose = createBokehSprite('rgba(255, 186, 146, 0.65)', 'rgba(236, 98, 118, 0.18)', 64);
    }

    function initParticlesForEffect(canvas, effectName) {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth || 1024;
      height = window.innerHeight || 768;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ensureSprites();

      const isMobile = width < 640;
      farFlakes = [];
      nearFlakes = [];
      particles = [];
      meteors = [];

      if (effectName === 'new_year') {
        const farCount = isMobile ? 16 : 24;
        const nearCount = isMobile ? 24 : 38;
        for (let i = 0; i < farCount; i++) {
          farFlakes.push({
            x: Math.random() * width,
            y: Math.random() * height,
            r: 4.5 + Math.random() * 5.2,
            speedY: 8 + Math.random() * 8,
            driftAmp: 10 + Math.random() * 12,
            phase: Math.random() * Math.PI * 2,
            alpha: 0.14 + Math.random() * 0.16,
            warm: i % 4 === 0
          });
        }
        for (let i = 0; i < nearCount; i++) {
          nearFlakes.push({
            x: Math.random() * width,
            y: Math.random() * height,
            r: 1.0 + Math.random() * 1.45,
            speedY: 22 + Math.random() * 20,
            driftAmp: 8 + Math.random() * 11,
            phase: Math.random() * Math.PI * 2,
            alpha: 0.44 + Math.random() * 0.4
          });
        }
      } else if (effectName === 'sakura_neon') {
        const count = isMobile ? 18 : 30;
        for (let i = 0; i < count; i++) {
          particles.push({
            x: Math.random() * width,
            y: Math.random() * height,
            rx: 4.5 + Math.random() * 4.5,
            ry: 2.5 + Math.random() * 2.5,
            vx: -10 - Math.random() * 14,
            vy: 18 + Math.random() * 18,
            rot: Math.random() * Math.PI * 2,
            rotSpeed: (Math.random() - 0.5) * 1.6,
            phase: Math.random() * Math.PI * 2,
            alpha: 0.28 + Math.random() * 0.34,
            tint: i % 3 === 0 ? '255,212,232' : '255,156,204'
          });
        }
      } else if (effectName === 'obsidian_gold') {
        const count = isMobile ? 22 : 36;
        for (let i = 0; i < count; i++) {
          particles.push({
            x: Math.random() * width,
            y: Math.random() * height,
            r: 1.5 + Math.random() * 3.0,
            vy: -(16 + Math.random() * 26),
            driftAmp: 12 + Math.random() * 16,
            phase: Math.random() * Math.PI * 2,
            alpha: 0.28 + Math.random() * 0.46
          });
        }
      } else if (effectName === 'lavender_mist' || effectName === 'emerald_forest') {
        const count = isMobile ? 18 : 28;
        for (let i = 0; i < count; i++) {
          particles.push({
            x: Math.random() * width,
            y: Math.random() * height,
            r: 5 + Math.random() * 7,
            vx: (Math.random() - 0.5) * 14,
            vy: (Math.random() - 0.5) * 12,
            phase: Math.random() * Math.PI * 2,
            pulseSpeed: 1.1 + Math.random() * 1.3,
            gold: effectName === 'emerald_forest' && i % 3 === 0
          });
        }
      } else if (effectName === 'deep_space') {
        const count = isMobile ? 36 : 64;
        for (let i = 0; i < count; i++) {
          particles.push({
            x: Math.random() * width,
            y: Math.random() * height,
            r: 0.7 + Math.random() * 1.4,
            phase: Math.random() * Math.PI * 2,
            twinkle: 1.2 + Math.random() * 2.2,
            tint: i % 5 === 0 ? '186,214,255' : (i % 7 === 0 ? '214,186,255' : '255,255,255')
          });
        }
        meteors = [{ active: false, cooldown: 2.2, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0.8 }];
      } else if (effectName === 'neon_rain') {
        const count = isMobile ? 28 : 48;
        for (let i = 0; i < count; i++) {
          particles.push({
            x: Math.random() * width,
            y: Math.random() * height,
            len: 26 + Math.random() * 44,
            vy: 190 + Math.random() * 170,
            vx: -26 - Math.random() * 18,
            alpha: 0.16 + Math.random() * 0.24,
            magenta: i % 3 === 0
          });
        }
      } else if (effectName === 'sunset_amber') {
        const count = isMobile ? 12 : 18;
        for (let i = 0; i < count; i++) {
          particles.push({
            x: Math.random() * width,
            y: Math.random() * height,
            r: 18 + Math.random() * 34,
            vx: (Math.random() - 0.5) * 9,
            vy: -(4 + Math.random() * 9),
            phase: Math.random() * Math.PI * 2,
            alpha: 0.14 + Math.random() * 0.22,
            rose: i % 3 === 0
          });
        }
      }
    }

    function stop() {
      active = false;
      currentEffect = 'none';
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      const canvas = dom.seasonalSnowCanvas;
      if (canvas) {
        const ctx2d = canvas.getContext('2d');
        if (ctx2d) ctx2d.clearRect(0, 0, canvas.width, canvas.height);
        canvas.hidden = true;
      }
    }

    function drawAuroraWaves(ctx2d) {
      const bands = [
        { yBase: height * 0.2, amp: 28, freq: 0.0028, speed: 0.45, color: 'rgba(66, 234, 198, 0.13)', h: 150 },
        { yBase: height * 0.34, amp: 34, freq: 0.0022, speed: -0.35, color: 'rgba(136, 108, 255, 0.12)', h: 170 },
        { yBase: height * 0.14, amp: 22, freq: 0.0034, speed: 0.6, color: 'rgba(92, 196, 255, 0.1)', h: 120 }
      ];
      for (let b = 0; b < bands.length; b++) {
        const band = bands[b];
        const grad = ctx2d.createLinearGradient(0, band.yBase - band.h * 0.5, 0, band.yBase + band.h);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(0.45, band.color);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx2d.fillStyle = grad;
        ctx2d.beginPath();
        ctx2d.moveTo(0, band.yBase + band.h);
        for (let x = 0; x <= width + 40; x += 40) {
          const y = band.yBase + Math.sin(x * band.freq + elapsedSec * band.speed + b) * band.amp;
          ctx2d.lineTo(x, y);
        }
        ctx2d.lineTo(width, band.yBase + band.h);
        ctx2d.closePath();
        ctx2d.fill();
      }
    }

    function step(ts) {
      if (!active || document.hidden) {
        rafId = null;
        return;
      }
      const canvas = dom.seasonalSnowCanvas;
      if (!canvas) {
        stop();
        return;
      }
      const ctx2d = canvas.getContext('2d');
      if (!ctx2d) {
        stop();
        return;
      }
      const dt = lastTime ? Math.min(0.05, (ts - lastTime) / 1000) : 0.016;
      lastTime = ts;
      elapsedSec += dt;

      ctx2d.save();
      ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx2d.clearRect(0, 0, width, height);

      if (currentEffect === 'new_year') {
        for (let i = 0; i < farFlakes.length; i++) {
          const fl = farFlakes[i];
          fl.y += fl.speedY * dt;
          fl.phase += dt * 0.55;
          const x = fl.x + Math.sin(fl.phase) * fl.driftAmp;
          if (fl.y > height + 14) {
            fl.y = -14;
            fl.x = Math.random() * width;
          }
          const sprite = fl.warm ? sprites.gold : sprites.ice;
          if (sprite) {
            ctx2d.globalAlpha = fl.alpha;
            ctx2d.drawImage(sprite, x - fl.r, fl.y - fl.r, fl.r * 2, fl.r * 2);
          }
        }
        ctx2d.globalAlpha = 1;
        for (let i = 0; i < nearFlakes.length; i++) {
          const fl = nearFlakes[i];
          fl.y += fl.speedY * dt;
          fl.phase += dt * 1.05;
          const x = fl.x + Math.sin(fl.phase) * fl.driftAmp;
          if (fl.y > height + 8) {
            fl.y = -8;
            fl.x = Math.random() * width;
          }
          ctx2d.beginPath();
          ctx2d.arc(x, fl.y, fl.r, 0, Math.PI * 2);
          ctx2d.fillStyle = 'rgba(238, 249, 255, ' + fl.alpha + ')';
          ctx2d.fill();
        }
      } else if (currentEffect === 'sakura_neon') {
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.phase += dt * 1.1;
          p.x += (p.vx + Math.sin(p.phase) * 14) * dt;
          p.y += p.vy * dt;
          p.rot += p.rotSpeed * dt;
          if (p.y > height + 16 || p.x < -20) {
            p.y = -12;
            p.x = Math.random() * (width + 120);
          }
          ctx2d.save();
          ctx2d.translate(p.x, p.y);
          ctx2d.rotate(p.rot);
          ctx2d.fillStyle = 'rgba(' + p.tint + ',' + p.alpha + ')';
          ctx2d.beginPath();
          ctx2d.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
          ctx2d.fill();
          ctx2d.restore();
        }
      } else if (currentEffect === 'aurora') {
        drawAuroraWaves(ctx2d);
      } else if (currentEffect === 'obsidian_gold') {
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.y += p.vy * dt;
          p.phase += dt * 1.25;
          const x = p.x + Math.sin(p.phase) * p.driftAmp;
          if (p.y < -14) {
            p.y = height + 14;
            p.x = Math.random() * width;
          }
          const sp = sprites.gold;
          if (sp) {
            ctx2d.globalAlpha = p.alpha * (0.65 + 0.35 * Math.sin(p.phase * 1.7));
            ctx2d.drawImage(sp, x - p.r * 2.2, p.y - p.r * 2.2, p.r * 4.4, p.r * 4.4);
          }
        }
      } else if (currentEffect === 'lavender_mist' || currentEffect === 'emerald_forest') {
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.phase += dt * p.pulseSpeed;
          if (p.x < -16) p.x = width + 16;
          if (p.x > width + 16) p.x = -16;
          if (p.y < -16) p.y = height + 16;
          if (p.y > height + 16) p.y = -16;
          const sp = currentEffect === 'lavender_mist'
            ? sprites.lavender
            : (p.gold ? sprites.gold : sprites.emerald);
          if (sp) {
            ctx2d.globalAlpha = 0.22 + 0.42 * (0.5 + 0.5 * Math.sin(p.phase));
            ctx2d.drawImage(sp, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
          }
        }
      } else if (currentEffect === 'deep_space') {
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.phase += dt * p.twinkle;
          const alpha = 0.22 + 0.65 * (0.5 + 0.5 * Math.sin(p.phase));
          ctx2d.beginPath();
          ctx2d.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx2d.fillStyle = 'rgba(' + p.tint + ',' + alpha.toFixed(2) + ')';
          ctx2d.fill();
        }
        const m = meteors[0];
        if (m) {
          if (!m.active) {
            m.cooldown -= dt;
            if (m.cooldown <= 0) {
              m.active = true;
              m.life = 0;
              m.maxLife = 0.65 + Math.random() * 0.35;
              m.x = width * (0.2 + Math.random() * 0.75);
              m.y = height * (0.04 + Math.random() * 0.28);
              m.vx = -(380 + Math.random() * 220);
              m.vy = 180 + Math.random() * 140;
            }
          } else {
            m.life += dt;
            m.x += m.vx * dt;
            m.y += m.vy * dt;
            const prog = m.life / m.maxLife;
            if (prog >= 1) {
              m.active = false;
              m.cooldown = 3.2 + Math.random() * 4.5;
            } else {
              const alpha = Math.sin(prog * Math.PI) * 0.85;
              const grad = ctx2d.createLinearGradient(m.x, m.y, m.x - m.vx * 0.14, m.y - m.vy * 0.14);
              grad.addColorStop(0, 'rgba(232, 244, 255, ' + alpha.toFixed(2) + ')');
              grad.addColorStop(1, 'rgba(148, 178, 255, 0)');
              ctx2d.strokeStyle = grad;
              ctx2d.lineWidth = 1.8;
              ctx2d.beginPath();
              ctx2d.moveTo(m.x, m.y);
              ctx2d.lineTo(m.x - m.vx * 0.14, m.y - m.vy * 0.14);
              ctx2d.stroke();
            }
          }
        }
      } else if (currentEffect === 'neon_rain') {
        ctx2d.lineWidth = 1.2;
        ctx2d.lineCap = 'round';
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.y > height + p.len) {
            p.y = -p.len;
            p.x = Math.random() * (width + 120);
          }
          ctx2d.strokeStyle = p.magenta
            ? ('rgba(255, 86, 206, ' + p.alpha + ')')
            : ('rgba(94, 242, 255, ' + p.alpha + ')');
          ctx2d.beginPath();
          ctx2d.moveTo(p.x, p.y);
          ctx2d.lineTo(p.x - p.vx * 0.11, p.y - p.len);
          ctx2d.stroke();
        }
      } else if (currentEffect === 'sunset_amber') {
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.phase += dt * 0.7;
          if (p.y < -p.r * 2) {
            p.y = height + p.r;
            p.x = Math.random() * width;
          }
          const sp = p.rose ? sprites.rose : sprites.amber;
          if (sp) {
            ctx2d.globalAlpha = p.alpha * (0.7 + 0.3 * Math.sin(p.phase));
            ctx2d.drawImage(sp, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
          }
        }
      }

      ctx2d.restore();
      rafId = requestAnimationFrame(step);
    }

    function sync(themeOrBool, enabledFlag) {
      let targetEffect = 'none';
      if (typeof themeOrBool === 'boolean') {
        targetEffect = themeOrBool ? 'new_year' : 'none';
      } else if (typeof themeOrBool === 'string') {
        const allow = enabledFlag !== false;
        targetEffect = (allow && ANIMATED_EFFECT_THEMES.includes(themeOrBool)) ? themeOrBool : 'none';
      }
      const canvas = dom.seasonalSnowCanvas;
      if (!canvas || targetEffect === 'none') {
        stop();
        return;
      }
      const changed = currentEffect !== targetEffect;
      currentEffect = targetEffect;
      active = true;
      canvas.hidden = false;
      if (changed || width !== window.innerWidth) {
        initParticlesForEffect(canvas, targetEffect);
      }
      if (!document.hidden && !modalPaused && !rafId) {
        lastTime = 0;
        rafId = requestAnimationFrame(step);
      }
    }

    function handleResize() {
      if (!active || !dom.seasonalSnowCanvas) return;
      initParticlesForEffect(dom.seasonalSnowCanvas, currentEffect);
    }

    let modalPaused = false;

    function onVisibilityChange(isHidden) {
      if (isHidden || modalPaused) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      } else if (active && !rafId) {
        lastTime = 0;
        rafId = requestAnimationFrame(step);
      }
    }

    function setModalPaused(paused) {
      modalPaused = Boolean(paused);
      if (modalPaused) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      } else if (active && !document.hidden && !rafId) {
        lastTime = 0;
        rafId = requestAnimationFrame(step);
      }
    }

    return {
      sync: sync,
      handleResize: handleResize,
      onVisibilityChange: onVisibilityChange,
      setModalPaused: setModalPaused,
      getActiveEffect: function () { return currentEffect; }
    };
  })();

  function withInstantThemeSwitch(fn) {
    const root = document.documentElement;
    root.classList.add('theme-switching');
    try {
      fn();
    } finally {
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            root.classList.remove('theme-switching');
          });
        });
      } else {
        root.classList.remove('theme-switching');
      }
    }
  }

  function openAppearancePopover() {
    openSettingsModal('appearance');
  }

  function closeAppearancePopover() {
    // Плавная панель заменена на Единый центр настроек; оставлено для совместимости вызовов
  }

  function toggleAppearancePopover() {
    openSettingsModal('appearance');
  }

  function getAppIconPreset(iconId) {
    return APP_ICONS.find(function (ic) { return ic.id === iconId; }) || APP_ICONS[0];
  }

  function buildAppIconSvg(iconId, uidPrefix) {
    const ic = getAppIconPreset(iconId);
    const uid = String(uidPrefix || 'logo').replace(/[^a-zA-Z0-9_-]/g, '') + '-' + ic.id;
    const bodyOpacity = ic.isGhost ? '0.16' : '0.94';
    const midOpacity = ic.isGhost ? '0.09' : '0.9';
    const botOpacity = ic.isGhost ? '0.12' : '0.92';
    let badgeSvg = '';
    if (ic.badge === 'snowflake') {
      badgeSvg = '<g transform="translate(358 148)" stroke="' + ic.checkColor + '" stroke-width="10" stroke-linecap="round">' +
        '<line x1="-18" y1="0" x2="18" y2="0"/><line x1="0" y1="-18" x2="0" y2="18"/>' +
        '<line x1="-13" y1="-13" x2="13" y2="13"/><line x1="-13" y1="13" x2="13" y2="-13"/></g>';
    } else if (ic.badge === 'star' || ic.badge === 'spark') {
      badgeSvg = '<path d="M362 128 L368 146 L386 152 L368 158 L362 176 L356 158 L338 152 L356 146 Z" fill="' + ic.checkColor + '" opacity="0.92"/>';
    } else if (ic.badge === 'crystal') {
      badgeSvg = '<polygon points="362,130 382,152 362,174 342,152" fill="' + ic.checkColor + '" fill-opacity="0.28" stroke="' + ic.checkColor + '" stroke-width="6"/>';
    } else if (ic.badge === 'petal') {
      badgeSvg = '<g transform="translate(360 150)" fill="' + ic.checkColor + '" fill-opacity="0.88"><ellipse cx="0" cy="-10" rx="8" ry="14" transform="rotate(-18)"/><ellipse cx="10" cy="4" rx="7" ry="12" transform="rotate(42)"/></g>';
    } else if (ic.badge === 'wave') {
      badgeSvg = '<path d="M332 156 Q348 134 364 154 T394 148" stroke="' + ic.checkColor + '" stroke-width="9" stroke-linecap="round" fill="none"/>';
    } else if (ic.badge === 'orbit') {
      badgeSvg = '<g transform="translate(362 152)"><ellipse cx="0" cy="0" rx="22" ry="9" transform="rotate(-24)" stroke="' + ic.checkColor + '" stroke-width="6" fill="none"/><circle cx="0" cy="0" r="6" fill="' + ic.checkColor + '"/></g>';
    } else if (ic.badge === 'rain') {
      badgeSvg = '<g stroke="' + ic.checkColor + '" stroke-width="8" stroke-linecap="round"><line x1="348" y1="134" x2="338" y2="164"/><line x1="368" y1="130" x2="358" y2="168"/><line x1="386" y1="138" x2="378" y2="164"/></g>';
    } else if (ic.badge === 'crown') {
      badgeSvg = '<path d="M336 168 L342 138 L354 152 L362 132 L370 152 L382 138 L388 168 Z" fill="' + ic.checkColor + '" fill-opacity="0.92"/>';
    }

    return '<svg class="app-logo-svg" viewBox="0 0 512 512" fill="none" xmlns="http://www.w3.org/2000/svg">' +
      '<defs>' +
        '<linearGradient id="' + uid + '-body" x1="14%" y1="8%" x2="88%" y2="94%">' +
          '<stop offset="0%" stop-color="' + ic.bodyTop + '" stop-opacity="' + bodyOpacity + '"/>' +
          '<stop offset="52%" stop-color="' + ic.bodyMid + '" stop-opacity="' + midOpacity + '"/>' +
          '<stop offset="100%" stop-color="' + ic.bodyBot + '" stop-opacity="' + botOpacity + '"/>' +
        '</linearGradient>' +
        '<linearGradient id="' + uid + '-rim" x1="12%" y1="8%" x2="88%" y2="94%">' +
          '<stop offset="0%" stop-color="' + ic.rimTop + '" stop-opacity="0.82"/>' +
          '<stop offset="48%" stop-color="' + ic.rimTop + '" stop-opacity="0.28"/>' +
          '<stop offset="100%" stop-color="' + ic.rimBot + '" stop-opacity="0.58"/>' +
        '</linearGradient>' +
        '<linearGradient id="' + uid + '-sheen" x1="0%" y1="0%" x2="100%" y2="100%">' +
          '<stop offset="0%" stop-color="#ffffff" stop-opacity="0.34"/>' +
          '<stop offset="55%" stop-color="#ffffff" stop-opacity="0"/>' +
        '</linearGradient>' +
        '<linearGradient id="' + uid + '-tab" x1="0%" y1="0%" x2="0%" y2="100%">' +
          '<stop offset="0%" stop-color="#ffffff"/>' +
          '<stop offset="100%" stop-color="' + ic.rimBot + '"/>' +
        '</linearGradient>' +
      '</defs>' +
      '<rect x="76" y="110" width="360" height="338" rx="74" fill="url(#' + uid + '-body)" stroke="url(#' + uid + '-rim)" stroke-width="10"/>' +
      '<path d="M80 184 C80 144, 112 114, 150 114 H362 C400 114, 432 144, 432 184 V208 H80 V184 Z" fill="#ffffff" fill-opacity="' + ic.headerOpacity + '"/>' +
      '<line x1="82" y1="208" x2="430" y2="208" stroke="' + ic.rimTop + '" stroke-opacity="0.26" stroke-width="5"/>' +
      '<path d="M150 114 H322 L152 292 C114 290, 80 262, 80 224 V184 C80 144, 112 114, 150 114 Z" fill="url(#' + uid + '-sheen)"/>' +
      '<rect x="160" y="64" width="36" height="86" rx="18" fill="url(#' + uid + '-tab)"/>' +
      '<rect x="316" y="64" width="36" height="86" rx="18" fill="url(#' + uid + '-tab)"/>' +
      badgeSvg +
      '<path d="M178 324 L234 378 L340 268" stroke="' + ic.checkColor + '" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/>' +
    '</svg>';
  }

  function renderAppIconPickerUI(selectedId) {
    if (!dom.appIconPicker) return;
    const hasPro = isProUnlocked();
    const hasPatron = isPatronUnlocked();
    if (dom.appIconPicker.childElementCount !== APP_ICONS.length) {
      dom.appIconPicker.innerHTML = '';
      const frag = document.createDocumentFragment();
      APP_ICONS.forEach(function (ic) {
        const isLockedPro = Boolean(ic.proOnly && !hasPro);
        const isLockedPatron = Boolean(ic.patronOnly && !hasPatron);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'app-icon-card' +
          (ic.id === selectedId ? ' active' : '') +
          (isLockedPro || isLockedPatron ? ' is-locked-icon' : '');
        btn.setAttribute('data-app-icon', ic.id);
        if (ic.proOnly) btn.setAttribute('data-pro-only', 'true');
        if (ic.patronOnly) btn.setAttribute('data-patron-only', 'true');
        btn.setAttribute('role', 'radio');
        btn.setAttribute('aria-checked', String(ic.id === selectedId));
        btn.innerHTML =
          (ic.proOnly ? '<span class="pro-pill">✦ Pro</span>' : '') +
          (ic.patronOnly ? '<span class="patron-badge icon-patron-pill"' + (hasPatron ? ' hidden' : '') + '>✦ Меценат</span>' : '') +
          '<span class="app-icon-preview" aria-hidden="true">' + buildAppIconSvg(ic.id, 'pick-' + ic.id) + '</span>' +
          '<span class="app-icon-name">' + escapeHtml(ic.name) + '</span>' +
          ((ic.proOnly || ic.patronOnly)
            ? '<span class="pro-preview-chip icon-preview-chip" data-preview-app-icon="' + escapeHtml(ic.id) + '" role="button" tabindex="0"' + ((isLockedPro || isLockedPatron) ? '' : ' hidden') + '>Посмотреть превью</span>'
            : '');

        const previewChip = btn.querySelector('.icon-preview-chip');
        if (previewChip) {
          const triggerPreview = function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            startProPreview('appIcon', ic.id, 'Иконка «' + ic.name + '»');
          };
          previewChip.addEventListener('click', triggerPreview);
          previewChip.addEventListener('keydown', function (ev) {
            if (ev.key === 'Enter' || ev.key === ' ') triggerPreview(ev);
          });
        }

        btn.addEventListener('click', function () {
          if (ic.patronOnly && !isPatronUnlocked()) {
            handlePurchase('patron_pack');
            return;
          }
          if (ic.proOnly && !isProUnlocked()) {
            openProModal('appIcon', 'Иконка «' + ic.name + '»');
            return;
          }
          clearProPreview(true);
          Storage.savePrefs({ appIcon: ic.id });
          const applyRes = applyAppIcon(ic.id, true);
          if (applyRes && applyRes.nativePromise) {
            applyRes.nativePromise.then(function (ok) {
              if (ok) {
                showToast('Ярлык «' + ic.name + '» обновлён на рабочем столе (лаунчер может обновить иконку через пару секунд)');
              } else {
                showToast('Иконка «' + ic.name + '» применена в приложении, но лаунчер не смог обновить ярлык');
              }
            });
          } else if (applyRes && applyRes.nativeSwitched) {
            showToast('Ярлык «' + ic.name + '» обновлён на рабочем столе (лаунчер может обновить иконку через пару секунд)');
          } else {
            showToast('Иконка «' + ic.name + '» применена');
          }
        });
        frag.appendChild(btn);
      });
      dom.appIconPicker.appendChild(frag);
    } else {
      dom.appIconPicker.querySelectorAll('[data-app-icon]').forEach(function (btn) {
        const id = btn.getAttribute('data-app-icon');
        const ic = getAppIconPreset(id);
        const active = id === selectedId;
        const locked = Boolean((ic.proOnly && !hasPro) || (ic.patronOnly && !hasPatron));
        btn.classList.toggle('active', active);
        btn.classList.toggle('is-locked-icon', locked);
        btn.setAttribute('aria-checked', String(active));
        const chip = btn.querySelector('.icon-preview-chip');
        if (chip) chip.hidden = !locked;
        const patPill = btn.querySelector('.icon-patron-pill');
        if (patPill) patPill.hidden = hasPatron;
      });
    }
  }

  function getNativeAppIconPlugin() {
    if (typeof window === 'undefined') return null;
    const cap = window.Capacitor;
    if (!cap || typeof cap.isNativePlatform !== 'function' || !cap.isNativePlatform()) {
      return null;
    }
    const plugin = cap.Plugins && cap.Plugins.AppIcon;
    return plugin && typeof plugin.setIcon === 'function' ? plugin : null;
  }

  function canUseAppIcon(iconId) {
    const ic = getAppIconPreset(iconId);
    if (!ic) return false;
    if (ic.patronOnly && !isPatronUnlocked()) return false;
    if (ic.proOnly && !isProUnlocked()) return false;
    return true;
  }

  function applyAppIcon(iconId, notifyNative) {
    let resolved = VALID_APP_ICONS.includes(iconId) ? iconId : 'classic';
    if (notifyNative && !canUseAppIcon(resolved)) {
      return { iconId: state.appearance.appIcon || 'classic', blocked: true, nativeSwitched: false, nativePromise: null };
    }
    state.appearance.appIcon = resolved;

    if (typeof document !== 'undefined') {
      document.querySelectorAll('[data-app-logo]').forEach(function (slot, idx) {
        slot.innerHTML = buildAppIconSvg(resolved, 'slot-' + idx);
      });
      const favEl = dom.appFaviconLink || document.getElementById('appFaviconLink');
      if (favEl) {
        if (resolved === 'classic') {
          favEl.setAttribute('type', 'image/png');
          favEl.setAttribute('href', './favicon-32x32.png');
        } else {
          favEl.setAttribute('type', 'image/svg+xml');
          favEl.setAttribute('href', 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(buildAppIconSvg(resolved, 'fav')));
        }
      }
    }

    renderAppIconPickerUI(resolved);

    if (notifyNative && typeof window !== 'undefined') {
      const capPlugin = getNativeAppIconPlugin();
      if (capPlugin) {
        const nativePromise = capPlugin.setIcon({ iconId: resolved })
          .then(function (res) {
            return Boolean(res && res.ok !== false);
          })
          .catch(function (err) {
            console.warn('[AppIcon] Не удалось сменить нативную иконку через AppIconPlugin:', err);
            if (window.KairoNativeIcon && typeof window.KairoNativeIcon.setIcon === 'function') {
              try {
                window.KairoNativeIcon.setIcon(resolved);
                return true;
              } catch (e2) {}
            }
            return false;
          });
        return { iconId: resolved, blocked: false, nativeSwitched: true, nativePromise: nativePromise };
      }

      if (window.KairoNativeIcon && typeof window.KairoNativeIcon.setIcon === 'function') {
        try {
          window.KairoNativeIcon.setIcon(resolved);
          return { iconId: resolved, blocked: false, nativeSwitched: true, nativePromise: null };
        } catch (e) {
          console.warn('[AppIcon] Не удалось сменить иконку через KairoNativeIcon:', e);
        }
      }
    }
    return { iconId: resolved, blocked: false, nativeSwitched: false, nativePromise: null };
  }

  function syncNativeAppIconOnStartup() {
    const capPlugin = getNativeAppIconPlugin();
    if (!capPlugin || typeof capPlugin.getActiveIcon !== 'function') return;
    capPlugin.getActiveIcon().then(function (res) {
      const nativeId = res && VALID_APP_ICONS.includes(res.iconId) ? res.iconId : 'classic';
      const savedId = VALID_APP_ICONS.includes(state.appearance.appIcon) ? state.appearance.appIcon : 'classic';
      const allowedSaved = canUseAppIcon(savedId) ? savedId : 'classic';
      if (allowedSaved !== savedId) {
        Storage.savePrefs({ appIcon: allowedSaved });
        applyAppIcon(allowedSaved, true);
      } else if (nativeId !== allowedSaved && canUseAppIcon(nativeId)) {
        // Сохраняем соответствие с фактическим ярлыком на Android
        state.appearance.appIcon = nativeId;
        applyAppIcon(nativeId, false);
      }
    }).catch(function () {
      // Игнорируем на неподдерживаемых окружениях
    });
  }

  function clampCalendarZoomValue(val) {
    const num = Number(val);
    if (!Number.isFinite(num)) return 1;
    const clamped = Math.max(0.65, Math.min(1.6, num));
    return Math.round(clamped * 100) / 100;
  }

  function repositionTimeGridForZoom() {
    if (!dom.calendarContainer) return;
    const grid = dom.calendarContainer.querySelector('.time-body-grid');
    if (!grid) return;
    const hourHeight = getHourHeightPx();
    grid.querySelectorAll('.timed-task[data-start-min]').forEach(function (card) {
      const sMin = Number(card.getAttribute('data-start-min'));
      const eMin = Number(card.getAttribute('data-end-min'));
      if (Number.isFinite(sMin) && Number.isFinite(eMin)) {
        const startHours = sMin / 60;
        const durHours = (eMin - sMin) / 60;
        const heightPx = Math.max(24, durHours * hourHeight - 2);
        card.style.top = 'calc(var(--hour-height) * ' + startHours + ')';
        card.style.height = 'max(24px, calc(var(--hour-height) * ' + durHours + ' - 2px))';
        card.classList.toggle('compact', heightPx < 38);
      }
    });
    updateNowIndicator();
  }

  function applyCalendarZoom(zoomVal, opts) {
    const o = opts || {};
    const z = clampCalendarZoomValue(zoomVal);
    state.appearance.calendarZoom = z;

    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.style.setProperty('--calendar-zoom', String(z));
      document.documentElement.style.setProperty('--week-col-zoom', '1');
    }
    syncCalZoomControls();
    repositionTimeGridForZoom();
    if (o.persist) {
      Storage.savePrefs({ calendarZoom: z });
    }
    return z;
  }

  function clampMonthZoomValue(val) {
    const num = Number(val);
    if (!Number.isFinite(num)) return 1;
    return Math.round(Math.max(0.65, Math.min(1.5, num)) * 100) / 100;
  }

  function syncCalZoomControls() {
    const isMonth = state.calendarView === 'month';
    const z = isMonth ? (state.appearance.monthZoom || 1) : (state.appearance.calendarZoom || 1);
    const max = isMonth ? 1.5 : 1.6;
    if (dom.calZoomResetBtn) dom.calZoomResetBtn.textContent = Math.round(z * 100) + '%';
    if (dom.calZoomOutBtn) dom.calZoomOutBtn.disabled = z <= 0.65;
    if (dom.calZoomInBtn) dom.calZoomInBtn.disabled = z >= max;
  }

  function applyMonthZoom(zoomVal, opts) {
    const o = opts || {};
    const z = clampMonthZoomValue(zoomVal);
    state.appearance.monthZoom = z;
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.style.setProperty('--month-zoom', String(z));
    }
    syncCalZoomControls();
    if (o.persist) {
      Storage.savePrefs({ monthZoom: z });
    }
    return z;
  }

  function syncHideHabitsToggle() {
    const btn = document.getElementById('monthHideHabitsBtn');
    if (!btn) return;
    const hidden = Boolean(state.appearance.hideHabitsInMonth);
    btn.hidden = state.calendarView !== 'month';
    btn.classList.toggle('is-off', hidden);
    btn.setAttribute('aria-pressed', String(hidden));
    btn.title = hidden ? 'Показать привычки в месяце' : 'Скрыть привычки в месяце';
  }

  function applyAppearanceSettings(nextPrefs, shouldRerenderCalendar, instantSwitch) {
    const p = nextPrefs || Storage.getPrefs();
    const theme = VALID_THEMES.includes(p.theme) ? p.theme : 'midnight';
    const cardStyle = VALID_CARD_STYLES.includes(p.cardStyle) ? p.cardStyle : 'liquid';
    const accent = ['classic', 'ice', 'amber', 'emerald', 'lavender'].includes(p.accent)
      ? p.accent
      : 'classic';
    const glassStyle = ['standard', 'airy', 'dense'].includes(p.glassStyle)
      ? p.glassStyle
      : 'standard';
    const density = ['standard', 'compact'].includes(p.calendarDensity)
      ? p.calendarDensity
      : 'standard';
    const showTaskPriority = p.showTaskPriority !== false;
    const seasonalEffects = p.seasonalEffects !== false;
    const smoothMode = Boolean(p.smoothMode);
    const appIcon = VALID_APP_ICONS.includes(p.appIcon) ? p.appIcon : 'classic';
    const calendarZoom = clampCalendarZoomValue(p.calendarZoom);

    const prevDensity = state.appearance.calendarDensity;
    state.appearance.theme = theme;
    state.appearance.cardStyle = cardStyle;
    state.appearance.appIcon = appIcon;
    state.appearance.calendarZoom = calendarZoom;
    state.appearance.monthZoom = clampMonthZoomValue(p.monthZoom);
    state.appearance.hideHabitsInMonth = Boolean(p.hideHabitsInMonth);
    state.appearance.accent = accent;
    state.appearance.glassStyle = glassStyle;
    state.appearance.calendarDensity = density;
    state.appearance.showTaskPriority = showTaskPriority;
    state.appearance.seasonalEffects = seasonalEffects;
    state.appearance.smoothMode = smoothMode;

    function applyAttrs() {
      const root = document.documentElement;
      root.setAttribute('data-theme', theme);
      root.setAttribute('data-card-style', cardStyle);
      root.setAttribute('data-seasonal-effects', String(seasonalEffects));
      if (smoothMode) {
        root.setAttribute('data-smooth-mode', 'true');
      } else {
        root.removeAttribute('data-smooth-mode');
      }

      if (showTaskPriority) {
        root.removeAttribute('data-hide-priority');
      } else {
        root.setAttribute('data-hide-priority', 'true');
      }

      if (accent === 'classic') {
        root.removeAttribute('data-accent');
      } else {
        root.setAttribute('data-accent', accent);
      }

      if (glassStyle === 'standard') {
        root.removeAttribute('data-glass');
      } else {
        root.setAttribute('data-glass', glassStyle);
      }

      if (density === 'standard') {
        root.removeAttribute('data-density');
      } else {
        root.setAttribute('data-density', density);
      }
    }

    if (instantSwitch) {
      withInstantThemeSwitch(applyAttrs);
    } else {
      applyAttrs();
    }

    if (dom.themePicker) {
      dom.themePicker.querySelectorAll('[data-theme]').forEach(function (btn) {
        const active = btn.getAttribute('data-theme') === theme;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-checked', String(active));
      });
    }

    if (dom.cardStylePicker) {
      dom.cardStylePicker.querySelectorAll('[data-card-style]').forEach(function (btn) {
        const active = btn.getAttribute('data-card-style') === cardStyle;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-checked', String(active));
      });
    }

    if (dom.accentPicker) {
      dom.accentPicker.querySelectorAll('[data-accent]').forEach(function (btn) {
        const active = btn.getAttribute('data-accent') === accent;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-checked', String(active));
      });
    }

    if (dom.glassStylePicker) {
      dom.glassStylePicker.querySelectorAll('[data-glass-style]').forEach(function (btn) {
        const active = btn.getAttribute('data-glass-style') === glassStyle;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-checked', String(active));
      });
    }

    if (dom.densityPicker) {
      dom.densityPicker.querySelectorAll('[data-density]').forEach(function (btn) {
        const active = btn.getAttribute('data-density') === density;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-checked', String(active));
      });
    }

    if (dom.settingsShowPriorityInput) {
      dom.settingsShowPriorityInput.checked = showTaskPriority;
    }
    if (dom.settingsSeasonalEffectsInput) {
      dom.settingsSeasonalEffectsInput.checked = seasonalEffects;
    }
    if (dom.settingsSmoothModeInput) {
      dom.settingsSmoothModeInput.checked = smoothMode;
    }
    if (dom.settingsResetThemeBtn) {
      dom.settingsResetThemeBtn.disabled = theme === 'none';
    }
    if (dom.appearancePreviewMeta) {
      dom.appearancePreviewMeta.textContent =
        (THEME_LABELS[theme] || theme) +
        ' · ' +
        (GLASS_LABELS[glassStyle] || glassStyle) +
        ' · ' +
        (CARD_STYLE_LABELS[cardStyle] || cardStyle);
    }

    SnowfallController.sync(theme, seasonalEffects && !smoothMode);
    applyAppIcon(appIcon, false);
    applyCalendarZoom(calendarZoom, { persist: false });
    applyMonthZoom(state.appearance.monthZoom, { persist: false });
    syncHideHabitsToggle();
    syncAllSlidingPills(false);

    if (shouldRerenderCalendar && prevDensity !== density && state.activeSection === 'calendar') {
      renderCalendar();
    } else if (shouldRerenderCalendar && prevDensity !== density) {
      repositionTimeGridForZoom();
    }
  }

  function setAppearancePref(partial) {
    const saved = Storage.savePrefs(partial);
    applyAppearanceSettings(saved, true, true);
  }

  // ==================== МОНЕТИЗАЦИЯ: KAIRO PRO, ПРЕВЬЮ, МЕЦЕНАТ, ИСКРЫ И РЕКЛАМА ====================

  function isProUnlocked() {
    return typeof Storage.isProActive === 'function' ? Storage.isProActive() : false;
  }

  function isPatronUnlocked() {
    return typeof Storage.isPatron === 'function' ? Storage.isPatron() : false;
  }

  function formatBoostCountdown(ms) {
    const totalSec = Math.max(0, Math.ceil((Number(ms) || 0) / 1000));
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return pad2(mins) + ':' + pad2(secs);
  }

  function formatShortRuDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.getDate() + ' ' + MONTHS_SHORT[d.getMonth()] + ' ' + d.getFullYear();
  }

  function restoreNonPreviewVisuals() {
    const p = Storage.getPrefs();
    const f = Storage.getFocusData();
    document.documentElement.removeAttribute('data-patron-preview');
    applyAppearanceSettings(p, false, true);
    applyRankEffect(p.activeRankEffect || 'none', f, true);
    renderMonetizationUI();
    state.focus.renderedTierId = null;
    if (state.activeSection === 'focus') {
      updateFocusTimerVisuals();
    } else if (state.activeSection === 'stats') {
      renderFocusStatistics(f);
    }
  }

  function clearProPreview(silent) {
    const wasActive = Boolean(state.monetization.preview.active);
    state.monetization.preview = { active: false, kind: null, id: null, label: '' };
    if (dom.proPreviewBar) {
      dom.proPreviewBar.hidden = true;
    }
    if (wasActive) {
      restoreNonPreviewVisuals();
      if (!silent) {
        showToast('Режим предпросмотра завершён');
      }
    }
  }

  function startProPreview(kind, id, label) {
    if (!kind || !id) return;
    if (state.monetization.preview.active) {
      restoreNonPreviewVisuals();
    }
    state.monetization.preview = {
      active: true,
      kind: kind,
      id: id,
      label: label || id
    };

    const root = document.documentElement;
    if (kind === 'theme') {
      withInstantThemeSwitch(function () {
        root.setAttribute('data-theme', id);
      });
      SnowfallController.sync(id, state.appearance.seasonalEffects && !state.appearance.smoothMode);
      if (dom.appearancePreviewMeta) {
        dom.appearancePreviewMeta.textContent = (THEME_LABELS[id] || id) + ' · Превью Kairo Pro';
      }
    } else if (kind === 'cardStyle') {
      withInstantThemeSwitch(function () {
        root.setAttribute('data-card-style', id);
      });
      if (dom.appearancePreviewMeta) {
        dom.appearancePreviewMeta.textContent = (THEME_LABELS[state.appearance.theme] || '') + ' · ' + (CARD_STYLE_LABELS[id] || id) + ' · Превью';
      }
    } else if (kind === 'appIcon') {
      applyAppIcon(id, false);
    } else if (kind === 'rankEffect') {
      const rank = getRankById(id);
      if (rank) {
        withInstantThemeSwitch(function () {
          root.setAttribute('data-rank-effect', rank.id);
          root.setAttribute('data-rank-fx', rank.id);
          root.setAttribute('data-rank-tier', rank.effectTier || 'mid');
          root.setAttribute('data-rank-level', String(rank.level));
          if (rank.id === 'patron_aura') {
            root.setAttribute('data-patron-preview', 'true');
            if (dom.profilePatronBadge) dom.profilePatronBadge.hidden = false;
            if (dom.sidebarPatronBadge) dom.sidebarPatronBadge.hidden = false;
          }
        });
      }
    } else if (kind === 'candle') {
      if (dom.candleShopModalBackdrop && !dom.candleShopModalBackdrop.hidden) {
        closeCandleShopModal();
      }
      if (state.activeSection !== 'focus') {
        switchSection('focus');
      }
      if (state.focusTab !== 'pomodoro') {
        setFocusTab('pomodoro');
      }
      state.focus.renderedTierId = null;
      updateFocusTimerVisuals();
      if (dom.focusScroll && typeof dom.focusScroll.scrollTo === 'function') {
        dom.focusScroll.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else if (kind === 'statsDemo') {
      if (state.activeSection !== 'stats') {
        switchSection('stats');
      }
      if (state.focusStatsPeriod === 7) {
        state.focusStatsPeriod = 30;
      }
      renderFocusStatistics();
    }

    if (dom.proPreviewBar) {
      if (dom.proPreviewLabel) {
        dom.proPreviewLabel.textContent = 'Превью: ' + (label || id) + ' (не сохраняется)';
      }
      if (dom.proPreviewUnlockBtn) {
        const isPatronItem = id === 'patron_gold' || id === 'patron_aura' || id === 'patron';
        dom.proPreviewUnlockBtn.textContent = isPatronItem ? 'Получить «Меценат ✦»' : 'Открыть с Kairo Pro';
      }
      dom.proPreviewBar.hidden = false;
    }
    showToast('Включено живое превью «' + (label || id) + '»');
  }

  function syncBoostTimerTick() {
    const remaining = typeof Storage.getSparkBoostRemainingMs === 'function'
      ? Storage.getSparkBoostRemainingMs()
      : 0;
    const active = remaining > 0;
    const text = active ? ('✦ x2 · ' + formatBoostCountdown(remaining)) : '';

    if (dom.focusBoostBadge) {
      dom.focusBoostBadge.hidden = !active;
      if (active) dom.focusBoostBadge.textContent = text;
    }
    if (dom.shopBoostBadge) {
      dom.shopBoostBadge.hidden = !active;
      if (active) dom.shopBoostBadge.textContent = text;
    }
    if (dom.sparksModalBoostBadge) {
      dom.sparksModalBoostBadge.hidden = !active;
      if (active) dom.sparksModalBoostBadge.textContent = text;
    }
    if (dom.adRewardBoostMeta) {
      dom.adRewardBoostMeta.textContent = active
        ? ('Активен x2 · осталось ' + formatBoostCountdown(remaining))
        : 'Удваивает награду в Помодоро и Секундомере';
    }

    if (active && !state.monetization.boostTimerId) {
      state.monetization.boostTimerId = setInterval(function () {
        if (document.hidden) return;
        const left = Storage.getSparkBoostRemainingMs();
        if (left <= 0) {
          clearInterval(state.monetization.boostTimerId);
          state.monetization.boostTimerId = null;
          renderMonetizationUI();
          return;
        }
        const label = '✦ x2 · ' + formatBoostCountdown(left);
        if (dom.focusBoostBadge) dom.focusBoostBadge.textContent = label;
        if (dom.shopBoostBadge) dom.shopBoostBadge.textContent = label;
        if (dom.sparksModalBoostBadge) dom.sparksModalBoostBadge.textContent = label;
        if (dom.adRewardBoostMeta) {
          dom.adRewardBoostMeta.textContent = 'Активен x2 · осталось ' + formatBoostCountdown(left);
        }
      }, 1000);
    } else if (!active && state.monetization.boostTimerId) {
      clearInterval(state.monetization.boostTimerId);
      state.monetization.boostTimerId = null;
    }
  }

  function openCandleShopModal(initialTab, initialCategory) {
    if (initialTab === 'candles' || initialTab === 'stopwatches') {
      state.focusShopTab = initialTab;
    }
    if (initialCategory) {
      state.focus.candleCategory = initialCategory;
    }
    if (SnowfallController && typeof SnowfallController.setModalPaused === 'function') {
      SnowfallController.setModalPaused(true);
    }
    renderFocusSection();
    renderMonetizationUI();
    showModalBackdrop(dom.candleShopModalBackdrop);
    requestAnimationFrame(function () {
      syncAllSlidingPills(true);
    });
  }

  function closeCandleShopModal() {
    hideModalBackdrop(dom.candleShopModalBackdrop);
    if (SnowfallController && typeof SnowfallController.setModalPaused === 'function') {
      SnowfallController.setModalPaused(false);
    }
  }

  function openSparksShopModal() {
    renderFocusStats();
    renderMonetizationUI();
    showModalBackdrop(dom.sparksShopModalBackdrop);
  }

  function closeSparksShopModal() {
    hideModalBackdrop(dom.sparksShopModalBackdrop);
  }

  function renderMonetizationUI() {
    const prefs = Storage.getPrefs();
    const isPro = isProUnlocked();
    const isPatron = isPatronUnlocked();
    const root = document.documentElement;

    root.setAttribute('data-pro', isPro ? 'true' : 'false');
    root.setAttribute('data-patron', isPatron ? 'true' : 'false');

    const patronVisualOn = isPatron || root.getAttribute('data-patron-preview') === 'true';
    if (dom.profilePatronBadge) {
      dom.profilePatronBadge.hidden = !patronVisualOn;
    }
    if (dom.sidebarPatronBadge) {
      dom.sidebarPatronBadge.hidden = !patronVisualOn;
    }
    renderAppIconPickerUI(state.appearance.appIcon || 'classic');

    if (dom.profileProStatusTitle && dom.profileProStatusMeta && dom.profileOpenProBtn) {
      if (isPro) {
        const planLabels = { month: 'Месяц', year: 'Год', lifetime: 'Навсегда' };
        const planTag = prefs.pro_plan && planLabels[prefs.pro_plan] ? ('Тариф: ' + planLabels[prefs.pro_plan] + ' · ') : '';
        const untilLabel = prefs.pro_until ? ('до ' + formatShortRuDate(prefs.pro_until)) : 'навсегда';
        dom.profileProStatusTitle.textContent = isPatron ? 'Kairo Pro · Меценат ✦' : 'Kairo Pro активен ✦';
        dom.profileProStatusMeta.textContent = planTag + 'Все темы, свечи, 12 эффектов рангов и глубокая статистика открыты (' + untilLabel + ')';
        dom.profileOpenProBtn.textContent = 'Управление Pro';
      } else {
        dom.profileProStatusTitle.textContent = isPatron ? 'Меценат ✦ · Базовый доступ' : 'Kairo · Базовый доступ';
        dom.profileProStatusMeta.textContent = 'Откройте все темы, свечи, 12 эффектов рангов и статистику за 30 дней и год';
        dom.profileOpenProBtn.textContent = 'Открыть Kairo Pro ✦';
      }
    }

    if (dom.proPlanTrialCard) {
      dom.proPlanTrialCard.hidden = PRO_PAYMENTS_ENABLED || Boolean(prefs.trial_used);
    }

    if (dom.shopPatronPackBtn) {
      const priceEl = dom.shopPatronPackBtn.querySelector('.spark-pack-price');
      if (priceEl) {
        priceEl.textContent = isPatron ? 'Активен ✦' : '490 ₽';
      }
      dom.shopPatronPackBtn.classList.toggle('is-patron-owned', isPatron);
    }

    // Оплата Kairo Pro через ЮKassa (тарифы month / year / lifetime), а неподключённые пакеты Искр и реклама — в режиме «Скоро»
    const paymentsComingSoon = !PRO_PAYMENTS_ENABLED;
    const sparksComingSoon = !SPARK_PACKS_ENABLED;
    const proSoonBadge = document.getElementById('proComingSoonBadge');
    const sparksSoonBadge = document.getElementById('sparksComingSoonBadge');
    const adsSoonBadge = document.getElementById('adsComingSoonBadge');
    const proSoonBtn = document.getElementById('proComingSoonBtn');
    const proPlansGrid = document.getElementById('proPlansGrid');
    if (proSoonBadge) proSoonBadge.hidden = !paymentsComingSoon;
    if (sparksSoonBadge) sparksSoonBadge.hidden = !sparksComingSoon;
    if (proSoonBtn) proSoonBtn.hidden = !paymentsComingSoon || isPro;
    if (proPlansGrid) proPlansGrid.classList.toggle('has-3-plans', PRO_PAYMENTS_ENABLED);

    document.querySelectorAll('.pro-plan-card[data-purchase-product]').forEach(function (card) {
      const pid = card.getAttribute('data-purchase-product');
      const isYooPlan = Boolean(YOOKASSA_PLAN_MAP[pid]);
      const showSoon = paymentsComingSoon || !isYooPlan;
      card.classList.toggle('is-coming-soon', showSoon);
      let pill = card.querySelector('.coming-soon-plan-cta');
      if (showSoon) {
        if (!pill) {
          pill = document.createElement('span');
          pill.className = 'coming-soon-plan-cta';
          card.appendChild(pill);
        }
        pill.textContent = 'Скоро в продаже';
        pill.classList.remove('is-live-pay');
        pill.hidden = false;
      } else {
        if (!pill) {
          pill = document.createElement('span');
          pill.className = 'coming-soon-plan-cta';
          card.appendChild(pill);
        }
        const isCurrentPlan = isPro && (
          (pid === 'pro_lifetime' && !prefs.pro_until) ||
          (prefs.pro_plan && YOOKASSA_PLAN_MAP[pid] === prefs.pro_plan)
        );
        pill.textContent = isCurrentPlan ? 'Активный тариф ✦' : 'Оплатить через ЮKassa →';
        pill.classList.add('is-live-pay');
        pill.hidden = false;
      }
    });

    document.querySelectorAll('.spark-pack-card[data-purchase-product]').forEach(function (card) {
      const isOwnedPatron = card.id === 'shopPatronPackBtn' && isPatron;
      const showSoon = sparksComingSoon && !isOwnedPatron;
      card.classList.toggle('is-coming-soon', showSoon);
      let pill = card.querySelector('.coming-soon-plan-cta');
      if (showSoon) {
        if (!pill) {
          pill = document.createElement('span');
          pill.className = 'coming-soon-plan-cta';
          pill.textContent = 'Скоро в продаже';
          card.appendChild(pill);
        }
        pill.hidden = false;
      } else if (pill) {
        pill.hidden = true;
      }
    });

    const hasNativeAdsSdk = Boolean(window.KairoNativeAds && typeof window.KairoNativeAds.showRewarded === 'function');
    const adsComingSoon = !REWARDED_ADS_ENABLED && !hasNativeAdsSdk;
    if (adsSoonBadge) adsSoonBadge.hidden = !adsComingSoon;

    const ads = typeof Storage.getDailyAdsState === 'function'
      ? Storage.getDailyAdsState()
      : { watched: 0, limit: 5, remaining: 5 };
    if (dom.adRewardSparksBtn) {
      dom.adRewardSparksBtn.disabled = !adsComingSoon && ads.remaining <= 0;
      dom.adRewardSparksBtn.classList.toggle('is-coming-soon', adsComingSoon);
      const ctaEl = dom.adRewardSparksBtn.querySelector('.rewarded-ad-cta');
      if (ctaEl) ctaEl.textContent = adsComingSoon ? 'Скоро' : 'Смотреть';
    }
    if (dom.adRewardBoostBtn) {
      dom.adRewardBoostBtn.classList.toggle('is-coming-soon', adsComingSoon);
      const ctaEl = dom.adRewardBoostBtn.querySelector('.rewarded-ad-cta');
      if (ctaEl) ctaEl.textContent = adsComingSoon ? 'Скоро' : 'Активировать';
    }
    if (dom.adRewardSparksMeta) {
      dom.adRewardSparksMeta.textContent = adsComingSoon
        ? 'Начисление Искр за просмотр скоро откроется'
        : (ads.remaining > 0
          ? ('Осталось ' + ads.remaining + ' из ' + ads.limit + ' сегодня')
          : ('Дневной лимит ' + ads.limit + '/' + ads.limit + ' исчерпан · вернитесь завтра'));
    }

    syncBoostTimerTick();
    if (adsComingSoon && dom.adRewardBoostMeta && !Storage.isSparkBoostActive()) {
      dom.adRewardBoostMeta.textContent = 'Удвоение Искр за просмотр скоро откроется';
    }
  }

  function openProModal(reason, itemName) {
    renderMonetizationUI();
    if (Storage.isSignedIn && Storage.isSignedIn() && typeof Storage.refreshUserSubscription === 'function') {
      Storage.refreshUserSubscription();
    }
    if (dom.proPromoFeedback) {
      dom.proPromoFeedback.hidden = true;
      dom.proPromoFeedback.textContent = '';
      dom.proPromoFeedback.className = 'pro-promo-feedback';
    }
    if (dom.proModalSubtitle) {
      const prefs = Storage.getPrefs();
      if (isProUnlocked()) {
        const untilLabel = prefs.pro_until ? ('до ' + formatShortRuDate(prefs.pro_until)) : 'навсегда';
        dom.proModalSubtitle.textContent = 'Ваша подписка Kairo Pro активна (' + untilLabel + '). Вы можете продлить или перейти на тариф Навсегда';
      } else if (itemName) {
        dom.proModalSubtitle.textContent = '«' + itemName + '» доступно с Kairo Pro — выберите удобный тариф или активируйте промокод';
      } else {
        dom.proModalSubtitle.textContent = 'Максимум эстетики, глубокая аналитика фокуса и поддержка независимой разработки';
      }
    }
    showModalBackdrop(dom.proModalBackdrop);
  }

  function closeProModal() {
    hideModalBackdrop(dom.proModalBackdrop);
  }

  function completePurchaseGrant(productId) {
    const res = Storage.grantPurchaseProduct(productId);
    if (!res || !res.ok) {
      showToast((res && res.error) || 'Не удалось завершить покупку');
      return;
    }
    closeProModal();
    clearProPreview(true);
    playPurchaseChime();
    state.focus.lastGallerySig = '';
    state.focus.lastStopwatchShopSig = '';
    renderMonetizationUI();
    renderFocusSection();
    renderProfileUI(Storage.getFocusData(), Storage.getSyncState());
    if (state.activeSection === 'stats') {
      renderFocusStatistics(Storage.getFocusData());
    }
    showToast(res.message || 'Покупка успешно активирована ✦');
  }

  function savePendingPaymentMarker(plan) {
    try {
      const prefs = Storage.getPrefs ? Storage.getPrefs() : {};
      window.localStorage.setItem(PENDING_PAYMENT_KEY, JSON.stringify({
        plan: String(plan || ''),
        ts: Date.now(),
        hadPro: isProUnlocked(),
        prevUntil: prefs.pro_until || null,
        prevPlan: prefs.pro_plan || null
      }));
    } catch (err) {}
  }

  function readPendingPaymentMarker() {
    try {
      const raw = window.localStorage.getItem(PENDING_PAYMENT_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.ts) return null;
      // Актуально в течение 20 минут после перехода к оплате
      if (Date.now() - Number(parsed.ts) > 20 * 60 * 1000) {
        window.localStorage.removeItem(PENDING_PAYMENT_KEY);
        return null;
      }
      return parsed;
    } catch (err) {
      return null;
    }
  }

  function clearPendingPaymentMarker() {
    try {
      window.localStorage.removeItem(PENDING_PAYMENT_KEY);
    } catch (err) {}
  }

  function notifySubscriptionActivatedUI() {
    clearPendingPaymentMarker();
    closeProModal();
    clearProPreview(true);
    playPurchaseChime();
    state.focus.lastGallerySig = '';
    state.focus.lastStopwatchShopSig = '';
    renderMonetizationUI();
    renderFocusSection();
    renderProfileUI(Storage.getFocusData(), Storage.getSyncState());
    if (state.activeSection === 'stats') {
      renderFocusStatistics(Storage.getFocusData());
    }
    showToast('Спасибо! Подписка Kairo Pro успешно активирована ✦', { durationMs: 4200 });
  }

  let pendingPaymentRetryTimers = [];
  function schedulePendingPaymentChecks() {
    pendingPaymentRetryTimers.forEach(function (id) { clearTimeout(id); });
    pendingPaymentRetryTimers = [];
    if (!readPendingPaymentMarker()) return;
    if (typeof Storage.refreshUserSubscription !== 'function') return;

    const runCheck = function () {
      const marker = readPendingPaymentMarker();
      if (!marker) return;
      if (!Storage.isSignedIn || !Storage.isSignedIn()) return;
      Storage.refreshUserSubscription().then(function (res) {
        if (!res || !res.active || !readPendingPaymentMarker()) return;
        const prefs = Storage.getPrefs();
        const upgraded = Boolean(
          res.justActivated ||
          res.changed ||
          !marker.hadPro ||
          prefs.pro_until !== (marker.prevUntil || null) ||
          prefs.pro_plan !== (marker.prevPlan || null)
        );
        if (upgraded) {
          notifySubscriptionActivatedUI();
        }
      });
    };

    runCheck();
    pendingPaymentRetryTimers.push(setTimeout(runCheck, 2500));
    pendingPaymentRetryTimers.push(setTimeout(runCheck, 6000));
    pendingPaymentRetryTimers.push(setTimeout(runCheck, 12000));
  }

  async function handleManualSubscriptionCheck() {
    if (!Storage.isSignedIn || !Storage.isSignedIn()) {
      closeProModal();
      openSettingsModal('profile');
      showToast('Войдите в аккаунт, чтобы проверить статус подписки', { durationMs: 4200 });
      if (dom.authEmailInput) {
        setTimeout(function () {
          try { dom.authEmailInput.focus(); } catch (e) {}
        }, 120);
      }
      return;
    }

    const btn = dom.proCheckStatusBtn;
    const labelEl = btn ? btn.querySelector('.pro-check-status-label') : null;
    const prevLabel = labelEl ? labelEl.textContent : '';
    if (btn) {
      if (btn.disabled) return;
      btn.disabled = true;
      btn.classList.add('is-checking');
      if (labelEl) labelEl.textContent = 'Проверяем статус…';
    }

    try {
      if (typeof Storage.refreshUserSubscription !== 'function') {
        showToast('Проверка подписки временно недоступна');
        return;
      }
      const marker = readPendingPaymentMarker();
      const res = await Storage.refreshUserSubscription();

      renderMonetizationUI();
      renderProfileUI(Storage.getFocusData(), Storage.getSyncState());
      if (state.activeSection === 'focus') renderFocusSection();
      if (state.activeSection === 'stats') renderFocusStatistics(Storage.getFocusData());
      if (dom.proModalSubtitle && isProUnlocked()) {
        const curPrefs = Storage.getPrefs();
        const untilLabel = curPrefs.pro_until ? ('до ' + formatShortRuDate(curPrefs.pro_until)) : 'навсегда';
        dom.proModalSubtitle.textContent = 'Ваша подписка Kairo Pro активна (' + untilLabel + '). Вы можете продлить или перейти на тариф Навсегда';
      }

      if (!res || !res.ok) {
        showToast((res && res.error) || 'Не удалось обновить статус. Проверьте интернет', { durationMs: 4200 });
        return;
      }

      if (res.active) {
        const curPrefs = Storage.getPrefs();
        const upgraded = Boolean(
          res.justActivated ||
          res.changed ||
          (marker && (!marker.hadPro || curPrefs.pro_until !== (marker.prevUntil || null) || curPrefs.pro_plan !== (marker.prevPlan || null)))
        );
        if (upgraded) {
          notifySubscriptionActivatedUI();
        } else {
          const untilText = curPrefs.pro_until ? ('до ' + formatShortRuDate(curPrefs.pro_until)) : 'навсегда';
          showToast('Статус обновлён: Kairo Pro активен (' + untilText + ') ✦', { durationMs: 3600 });
        }
        return;
      }

      showToast(
        'Оплата пока не подтверждена. Если вы только что оплатили, подождите 5–10 секунд и нажмите ещё раз',
        { durationMs: 4800 }
      );
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.classList.remove('is-checking');
        if (labelEl && prevLabel) labelEl.textContent = prevLabel;
      }
    }
  }

  function setPlanCardsCheckoutLoading(activeProductId) {
    const busy = Boolean(activeProductId);
    document.querySelectorAll('.pro-plan-card[data-purchase-product]').forEach(function (card) {
      const pid = card.getAttribute('data-purchase-product');
      const isCurrent = busy && pid === activeProductId;
      card.disabled = busy;
      card.classList.toggle('is-checkout-loading', isCurrent);
      const pill = card.querySelector('.coming-soon-plan-cta');
      if (pill && isCurrent) {
        pill.textContent = 'Переход к оплате…';
      }
    });
    if (!busy) {
      renderMonetizationUI();
    }
  }

  function openCheckoutUrl(confirmationUrl) {
    const isElectron = Boolean(window.kairoDesktop && typeof window.kairoDesktop.openExternal === 'function');
    const isNativeCapacitor = Boolean(
      window.Capacitor &&
      typeof window.Capacitor.isNativePlatform === 'function' &&
      window.Capacitor.isNativePlatform()
    );

    if (isElectron || isNativeCapacitor) {
      openExternalUrl(confirmationUrl);
      showToast(
        'Страница оплаты ЮKassa открыта в браузере. После оплаты вернитесь в Kairo — подписка активируется автоматически',
        { durationMs: 5500 }
      );
      return;
    }

    window.location.href = confirmationUrl;
  }

  async function handlePurchase(productId) {
    const product = PRO_PRODUCTS[productId];
    if (!product) {
      showToast('Неизвестный товар');
      return;
    }

    const yooPlan = YOOKASSA_PLAN_MAP[productId];

    // Пакеты Искр / Меценат / неподключённые товары — аккуратный режим «Скоро»
    if (!yooPlan) {
      if (!SPARK_PACKS_ENABLED) {
        showPaymentsComingSoonToast('Пакеты Искр и набор «Меценат» откроются совсем скоро. Следите за новостями в @kairo_planner');
        return;
      }
    }

    if (!PRO_PAYMENTS_ENABLED) {
      showPaymentsComingSoonToast();
      return;
    }

    if (yooPlan) {
      if (state.monetization.checkoutInFlight) return;

      // 1. Проверяем авторизацию в Supabase
      if (!Storage.isSignedIn || !Storage.isSignedIn()) {
        closeProModal();
        openSettingsModal('profile');
        showToast('Для оформления Kairo Pro войдите в аккаунт или зарегистрируйтесь', { durationMs: 4200 });
        if (dom.authEmailInput) {
          setTimeout(function () {
            try { dom.authEmailInput.focus(); } catch (e) {}
          }, 120);
        }
        return;
      }

      // 2. Вызываем Supabase Edge Function rapid-handler (ЮKassa)
      state.monetization.checkoutInFlight = true;
      setPlanCardsCheckoutLoading(productId);
      try {
        const returnUrl = /^https?:$/i.test(window.location.protocol)
          ? new URL('./', window.location.href).href
          : window.location.origin;
        const res = await Storage.createYooKassaCheckout(yooPlan, returnUrl);
        if (!res || !res.ok) {
          if (res && res.requiresAuth) {
            closeProModal();
            openSettingsModal('profile');
            showToast('Войдите в аккаунт, чтобы оформить Kairo Pro', { durationMs: 4200 });
          } else {
            showToast((res && res.error) || 'Не удалось создать платёж ЮKassa. Попробуйте позже', { durationMs: 4200 });
          }
          return;
        }

        // 3. Сохраняем маркер ожидания оплаты и открываем confirmation_url
        savePendingPaymentMarker(yooPlan);
        openCheckoutUrl(res.confirmation_url);
      } finally {
        state.monetization.checkoutInFlight = false;
        setPlanCardsCheckoutLoading(null);
      }
      return;
    }

    if (productId === 'pro_trial_1d' && Storage.getPrefs().trial_used) {
      showToast('Пробный день за 1 ₽ уже был использован');
      renderMonetizationUI();
      return;
    }

    // Нативный мост для Android (RuStore Pay SDK)
    if (window.KairoRuStorePay && typeof window.KairoRuStorePay.purchase === 'function') {
      Promise.resolve(window.KairoRuStorePay.purchase(productId))
        .then(function (result) {
          if (result && result.ok) {
            completePurchaseGrant(productId);
          } else if (result && result.cancelled) {
            showToast('Оплата отменена');
          } else {
            showToast((result && result.error) || 'Платёж не завершён');
          }
        })
        .catch(function () {
          showToast('Ошибка связи с RuStore Pay');
        });
      return;
    }

    showPaymentsComingSoonToast();
  }

  async function handlePromoRedeem() {
    if (!dom.proPromoInput || !dom.proPromoApplyBtn) return;
    const raw = dom.proPromoInput.value.trim();
    if (!raw) {
      if (dom.proPromoFeedback) {
        dom.proPromoFeedback.hidden = false;
        dom.proPromoFeedback.className = 'pro-promo-feedback is-error';
        dom.proPromoFeedback.textContent = 'Введите промокод.';
      }
      return;
    }
    const prevLabel = dom.proPromoApplyBtn.textContent;
    dom.proPromoApplyBtn.disabled = true;
    dom.proPromoApplyBtn.textContent = 'Проверка…';
    if (dom.proPromoFeedback) {
      dom.proPromoFeedback.hidden = true;
    }
    try {
      const res = await Storage.redeemPromoCode(raw);
      if (dom.proPromoFeedback) {
        dom.proPromoFeedback.hidden = false;
        dom.proPromoFeedback.className = 'pro-promo-feedback ' + (res.ok ? 'is-success' : 'is-error');
        dom.proPromoFeedback.textContent = res.ok ? (res.message || 'Промокод активирован!') : (res.error || 'Недействительный промокод.');
      }
      if (res.ok) {
        dom.proPromoInput.value = '';
        clearProPreview(true);
        playPurchaseChime();
        state.focus.lastGallerySig = '';
        renderMonetizationUI();
        renderFocusSection();
        renderProfileUI(null, Storage.getSyncState());
        if (state.activeSection === 'stats') renderFocusStatistics();
        showToast(res.message || 'Промокод успешно активирован!');
      }
    } finally {
      dom.proPromoApplyBtn.disabled = false;
      dom.proPromoApplyBtn.textContent = prevLabel;
    }
  }

  function closeRewardedAdModal() {
    if (state.monetization.adTimerId) {
      clearInterval(state.monetization.adTimerId);
      state.monetization.adTimerId = null;
    }
    state.monetization.adActive = false;
    hideModalBackdrop(dom.rewardedAdModalBackdrop);
  }

  function finishRewardedAdGrant(rewardType) {
    const res = Storage.grantRewardedAdReward(rewardType);
    if (!res || !res.ok) {
      showToast((res && res.error) || 'Не удалось выдать награду');
      return;
    }
    playPurchaseChime();
    state.focus.lastGallerySig = '';
    state.focus.lastStopwatchShopSig = '';
    renderMonetizationUI();
    renderFocusSection();
    renderProfileUI(res.focus || Storage.getFocusData(), Storage.getSyncState());
    if (rewardType === 'spark_boost_1h' || rewardType === 'boost_2x_1h') {
      showToast('Бонус x2 к Искрам активирован на 1 час ⚡');
    } else {
      showToast('Награда получена: +25 Искр фокуса ✦');
    }
  }

  function showRewardedAd(rewardType) {
    const normalizedType = rewardType === 'boost_2x_1h' ? 'spark_boost_1h' : rewardType;
    if (state.monetization.adActive) return;

    const hasNativeAdsSdk = Boolean(window.KairoNativeAds && typeof window.KairoNativeAds.showRewarded === 'function');
    if (!REWARDED_ADS_ENABLED && !hasNativeAdsSdk) {
      showPaymentsComingSoonToast('Бесплатные Искры и бонус x2 за рекламу откроются совсем скоро. Следите за обновлениями и промокодами в @kairo_planner');
      return;
    }

    if (normalizedType === 'sparks_25') {
      const ads = Storage.getDailyAdsState();
      if (ads.remaining <= 0) {
        showToast('Дневной лимит просмотров (5/5) исчерпан — возвращайтесь завтра');
        renderMonetizationUI();
        return;
      }
    }

    // Нативный мост для Android (Yandex Ads / AdMob Rewarded)
    if (window.KairoNativeAds && typeof window.KairoNativeAds.showRewarded === 'function') {
      state.monetization.adActive = true;
      Promise.resolve(window.KairoNativeAds.showRewarded(normalizedType))
        .then(function (result) {
          state.monetization.adActive = false;
          if (result && result.rewarded) {
            finishRewardedAdGrant(normalizedType);
          } else {
            showToast('Просмотр прерван — награда не начислена');
          }
        })
        .catch(function () {
          state.monetization.adActive = false;
          showToast('Реклама сейчас недоступна, попробуйте позже');
        });
      return;
    }

    // Аккуратная 3-секундная тестовая модалка в стиле Liquid Glass
    state.monetization.adActive = true;
    if (dom.rewardedAdTitle) {
      dom.rewardedAdTitle.textContent = normalizedType === 'spark_boost_1h'
        ? 'Активируем бонус x2 на 1 час…'
        : 'Получаем +25 Искр фокуса…';
    }
    if (dom.rewardedAdSubtitle) {
      dom.rewardedAdSubtitle.textContent = 'Тестовый режим Rewarded Ad · дождитесь окончания отсчёта';
    }
    let secondsLeft = 3;
    if (dom.rewardedAdCountdown) dom.rewardedAdCountdown.textContent = String(secondsLeft);
    if (dom.rewardedAdProgressBar) dom.rewardedAdProgressBar.style.width = '8%';
    showModalBackdrop(dom.rewardedAdModalBackdrop);

    const startedAt = Date.now();
    const durationMs = 3000;
    if (state.monetization.adTimerId) {
      clearInterval(state.monetization.adTimerId);
      state.monetization.adTimerId = null;
    }
    state.monetization.adTimerId = setInterval(function () {
      const elapsed = Date.now() - startedAt;
      const pct = Math.min(100, Math.round((elapsed / durationMs) * 100));
      const left = Math.max(0, Math.ceil((durationMs - elapsed) / 1000));
      if (dom.rewardedAdProgressBar) dom.rewardedAdProgressBar.style.width = pct + '%';
      if (dom.rewardedAdCountdown) dom.rewardedAdCountdown.textContent = String(left);
      if (elapsed >= durationMs) {
        closeRewardedAdModal();
        finishRewardedAdGrant(normalizedType);
      }
    }, 100);
  }

  // ==================== ЗВУКОВАЯ КНОПКА В ШАПКЕ ====================

  function renderSoundButtons() {
    document.querySelectorAll('[data-sound-toggle]').forEach(function (btn) {
      btn.innerHTML = state.soundEnabled ? SOUND_ON_SVG : SOUND_OFF_SVG;
      btn.classList.toggle('muted', !state.soundEnabled);
      btn.setAttribute('aria-pressed', String(state.soundEnabled));
      btn.title = state.soundEnabled ? 'Звук выполнения: вкл' : 'Звук выполнения: выкл';
    });
  }

  function toggleSoundEnabled() {
    state.soundEnabled = !state.soundEnabled;
    Storage.savePrefs({ soundEnabled: state.soundEnabled });
    renderSoundButtons();
    if (state.soundEnabled) {
      playCompletionSound(true);
      showToast('Звук выполнения включён');
    } else {
      showToast('Звук выполнения выключен');
    }
  }

  // ==================== КАСТОМНЫЕ СТЕКЛЯННЫЕ ПИКЕРЫ ДАТЫ И ВРЕМЕНИ ====================

  function normalizeTimeString(timeStr) {
    const parts = String(timeStr || '10:00').split(':');
    const hh = Math.max(0, Math.min(23, parseInt(parts[0], 10) || 0));
    const mm = Math.max(0, Math.min(59, parseInt(parts[1], 10) || 0));
    return pad2(hh) + ':' + pad2(mm);
  }

  function formatPickerDateLabel(dateKey) {
    if (!dateKey) return 'Выбрать дату';
    const d = parseDateKey(dateKey);
    const nowDate = stripTime(new Date());
    const todayKey = toDateKey(nowDate);
    const tomorrowKey = toDateKey(addDays(nowDate, 1));
    const shortPart = d.getDate() + ' ' + MONTHS_SHORT[d.getMonth()];
    if (dateKey === todayKey) return 'Сегодня, ' + shortPart;
    if (dateKey === tomorrowKey) return 'Завтра, ' + shortPart;
    const wd = WEEKDAYS_SHORT[getWeekdayIndexMon(d)];
    if (d.getFullYear() === nowDate.getFullYear()) {
      return wd + ', ' + shortPart;
    }
    return shortPart + ' ' + d.getFullYear();
  }

  function setPickerDateValue(inputEl, textEl, dateKey) {
    const key = dateKey || getTodayKey();
    if (inputEl) inputEl.value = key;
    if (textEl) textEl.textContent = formatPickerDateLabel(key);
  }

  function setPickerTimeValue(inputEl, textEl, timeStr) {
    const norm = normalizeTimeString(timeStr);
    if (inputEl) inputEl.value = norm;
    if (textEl) textEl.textContent = norm;
  }

  function ensureEndTimeAfterStart(startInputEl, endInputEl, endTextEl) {
    const startMin = timeToMinutes(startInputEl.value);
    const endMin = timeToMinutes(endInputEl.value);
    if (endMin <= startMin) {
      const nextEnd = Math.min(23 * 60 + 55, startMin + 60);
      const eh = Math.floor(nextEnd / 60);
      const em = Math.floor((nextEnd % 60) / 5) * 5;
      setPickerTimeValue(endInputEl, endTextEl, pad2(eh) + ':' + pad2(em));
    }
  }

  function openGlassDatePicker(options) {
    const opts = options || {};
    const initialKey = opts.value || getTodayKey();
    const parsed = parseDateKey(initialKey);

    state.datePicker.selectedKey = initialKey;
    state.datePicker.viewMonth = new Date(parsed.getFullYear(), parsed.getMonth(), 1, 12, 0, 0);
    state.datePicker.onSelect = typeof opts.onSelect === 'function' ? opts.onSelect : null;

    dom.datePickerTitle.textContent = opts.title || 'Выбор даты';
    renderGlassDatePicker();
    showModalBackdrop(dom.glassDatePickerBackdrop);
  }

  function closeGlassDatePicker() {
    hideModalBackdrop(dom.glassDatePickerBackdrop, function () {
      state.datePicker.onSelect = null;
    });
  }

  function selectGlassDateAndClose(dateKey) {
    const cb = state.datePicker.onSelect;
    state.datePicker.selectedKey = dateKey;
    closeGlassDatePicker();
    if (cb) cb(dateKey);
  }

  function renderGlassDatePicker() {
    const vm = state.datePicker.viewMonth;
    const year = vm.getFullYear();
    const month = vm.getMonth();
    const todayKey = getTodayKey();
    const tomorrowKey = toDateKey(addDays(stripTime(new Date()), 1));

    dom.datePickerMonthLabel.textContent = capitalize(MONTHS_NOM[month]) + ' ' + year;
    dom.datePickerTodayBtn.classList.toggle('active', state.datePicker.selectedKey === todayKey);
    dom.datePickerTomorrowBtn.classList.toggle('active', state.datePicker.selectedKey === tomorrowKey);

    const firstOfMonth = new Date(year, month, 1, 12, 0, 0);
    const startOffset = getWeekdayIndexMon(firstOfMonth);
    const startGrid = addDays(firstOfMonth, -startOffset);

    const frag = document.createDocumentFragment();
    for (let i = 0; i < 42; i++) {
      const cellDate = addDays(startGrid, i);
      const key = toDateKey(cellDate);
      const inMonth = cellDate.getMonth() === month;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'date-picker-day' +
        (!inMonth ? ' outside' : '') +
        (key === todayKey ? ' today' : '') +
        (key === state.datePicker.selectedKey ? ' selected' : '');
      btn.textContent = String(cellDate.getDate());
      btn.setAttribute('aria-label', formatFullDay(cellDate));
      btn.setAttribute('aria-pressed', String(key === state.datePicker.selectedKey));
      btn.addEventListener('click', function () {
        selectGlassDateAndClose(key);
      });
      frag.appendChild(btn);
    }

    dom.datePickerGrid.innerHTML = '';
    dom.datePickerGrid.appendChild(frag);
  }

  function openGlassTimePicker(options) {
    const opts = options || {};
    const norm = normalizeTimeString(opts.value || '10:00');
    const parts = norm.split(':').map(Number);

    state.timePicker.hour = parts[0];
    state.timePicker.minute = parts[1];
    state.timePicker.onSelect = typeof opts.onSelect === 'function' ? opts.onSelect : null;

    dom.timePickerTitle.textContent = opts.title || 'Выбор времени';
    renderGlassTimePicker(true);
    showModalBackdrop(dom.glassTimePickerBackdrop);
  }

  function closeGlassTimePicker() {
    hideModalBackdrop(dom.glassTimePickerBackdrop, function () {
      state.timePicker.onSelect = null;
    });
  }

  function scrollSelectedOptionIntoView(container, selector) {
    if (!container) return;
    requestAnimationFrame(function () {
      const active = container.querySelector(selector);
      if (!active) return;
      const targetTop = active.offsetTop - (container.clientHeight / 2) + (active.offsetHeight / 2);
      container.scrollTop = Math.max(0, targetTop);
    });
  }

  function updateTimePickerPreview() {
    const current = pad2(state.timePicker.hour) + ':' + pad2(state.timePicker.minute);
    dom.timePickerPreview.textContent = current;
    if (dom.timePickerQuick) {
      dom.timePickerQuick.querySelectorAll('[data-quick-time]').forEach(function (btn) {
        btn.classList.toggle('active', btn.getAttribute('data-quick-time') === current);
      });
    }
  }

  function renderGlassTimePicker(shouldScroll) {
    updateTimePickerPreview();

    // Часы 00..23
    const hourFrag = document.createDocumentFragment();
    for (let h = 0; h < 24; h++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isSelected = h === state.timePicker.hour;
      btn.className = 'time-picker-option' + (isSelected ? ' selected' : '');
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', String(isSelected));
      btn.dataset.hour = String(h);
      btn.textContent = pad2(h);
      btn.addEventListener('click', function () {
        state.timePicker.hour = h;
        dom.timePickerHours.querySelectorAll('.time-picker-option').forEach(function (el) {
          const sel = Number(el.dataset.hour) === h;
          el.classList.toggle('selected', sel);
          el.setAttribute('aria-selected', String(sel));
        });
        updateTimePickerPreview();
      });
      hourFrag.appendChild(btn);
    }
    dom.timePickerHours.innerHTML = '';
    dom.timePickerHours.appendChild(hourFrag);

    // Минуты: шаг 5 минут + сохранение нестандартного значения (если задача была создана с другими минутами)
    const minutesList = [];
    for (let m = 0; m < 60; m += 5) {
      minutesList.push(m);
    }
    if (!minutesList.includes(state.timePicker.minute)) {
      minutesList.push(state.timePicker.minute);
      minutesList.sort(function (a, b) { return a - b; });
    }

    const minFrag = document.createDocumentFragment();
    minutesList.forEach(function (m) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isSelected = m === state.timePicker.minute;
      btn.className = 'time-picker-option' + (isSelected ? ' selected' : '');
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', String(isSelected));
      btn.dataset.minute = String(m);
      btn.textContent = pad2(m);
      btn.addEventListener('click', function () {
        state.timePicker.minute = m;
        dom.timePickerMinutes.querySelectorAll('.time-picker-option').forEach(function (el) {
          const sel = Number(el.dataset.minute) === m;
          el.classList.toggle('selected', sel);
          el.setAttribute('aria-selected', String(sel));
        });
        updateTimePickerPreview();
      });
      minFrag.appendChild(btn);
    });
    dom.timePickerMinutes.innerHTML = '';
    dom.timePickerMinutes.appendChild(minFrag);

    if (shouldScroll) {
      scrollSelectedOptionIntoView(dom.timePickerHours, '.time-picker-option.selected');
      scrollSelectedOptionIntoView(dom.timePickerMinutes, '.time-picker-option.selected');
    }
  }

  function renderColorPicker(container, selectedId, onSelect) {
    container.innerHTML = '';
    COLORS.forEach(function (color) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'color-swatch' + (color.id === selectedId ? ' selected' : '');
      btn.style.setProperty('--swatch-color', color.css);
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(color.id === selectedId));
      btn.setAttribute('aria-label', color.label);
      btn.title = color.label;
      btn.addEventListener('click', function () {
        onSelect(color.id);
      });
      container.appendChild(btn);
    });
  }

  function renderPriorityButtons() {
    dom.taskPriorityGroup.querySelectorAll('.priority-btn').forEach(function (btn) {
      const selected = btn.getAttribute('data-priority') === state.selectedTaskPriority;
      btn.classList.toggle('selected', selected);
      btn.setAttribute('aria-checked', String(selected));
    });
  }

  function getSubtasksProgress(task) {
    if (!task || !Array.isArray(task.subtasks) || task.subtasks.length === 0) return null;
    const total = task.subtasks.length;
    let done = 0;
    for (let i = 0; i < total; i++) {
      if (task.subtasks[i] && task.subtasks[i].completed) done++;
    }
    return {
      done: done,
      total: total,
      allDone: done === total
    };
  }

  /**
   * Точечное O(1) обновление чекбоксов и бейджей подзадач прямо в DOM календаря
   * без тяжёлой перерисовки всей сетки и потери позиции скролла.
   */
  function updateSubtaskUiInPlace(task, subtaskId) {
    if (!task) return;
    const prog = getSubtasksProgress(task);
    const toggled = Array.isArray(task.subtasks)
      ? task.subtasks.find(function (st) { return st.id === subtaskId; })
      : null;

    if (dom.calendarContainer) {
      if (toggled) {
        dom.calendarContainer
          .querySelectorAll('.card-subtask-item')
          .forEach(function (el) {
            if (el.dataset.taskId === task.id && el.dataset.subtaskId === subtaskId) {
              el.classList.toggle('completed', Boolean(toggled.completed));
              el.setAttribute('aria-pressed', String(Boolean(toggled.completed)));
            }
          });
      }

      if (prog) {
        dom.calendarContainer
          .querySelectorAll('.task-subtasks-badge')
          .forEach(function (badge) {
            if (badge.dataset.subtaskBadgeTask !== task.id) return;
            badge.classList.toggle('is-complete', prog.allDone);
            const labelSpan = badge.firstElementChild;
            if (labelSpan) {
              labelSpan.textContent = '✓ ' + prog.done + '/' + prog.total;
            }
            badge.title = 'Подзадачи: ' + prog.done + ' из ' + prog.total + ' · Нажмите для быстрого чеклиста';
            badge.setAttribute('aria-label', 'Подзадачи: выполнено ' + prog.done + ' из ' + prog.total);
          });
      }
    }

    if (state.subtasksPopoverTaskId === task.id && dom.subtasksPopover && !dom.subtasksPopover.hidden) {
      renderSubtasksPopoverContent();
    }
    if (state.openDayModalDate && !dom.dayModalBackdrop.hidden) {
      renderDayModalContent(state.openDayModalDate);
    }
  }

  function toggleSubtaskInline(taskId, subtaskId) {
    const res = Storage.toggleTaskSubtask(taskId, subtaskId);
    if (!res) return;
    if (res.subtask && res.subtask.completed) {
      playCompletionSound();
      triggerRankCompleteSpark();
    }
    updateSubtaskUiInPlace(res.task, subtaskId);
  }

  let subtasksPopoverCloseTimer = null;

  function positionSubtasksPopover(anchorEl) {
    const pop = dom.subtasksPopover;
    if (!pop) return;
    const pad = 12;
    const popW = Math.min(304, window.innerWidth - pad * 2);
    const estH = pop.offsetHeight || 260;

    if (anchorEl && typeof anchorEl.getBoundingClientRect === 'function') {
      const rect = anchorEl.getBoundingClientRect();
      let left = rect.left;
      if (left + popW > window.innerWidth - pad) {
        left = window.innerWidth - popW - pad;
      }
      left = Math.max(pad, left);

      let top = rect.bottom + 8;
      if (top + estH > window.innerHeight - pad) {
        const above = rect.top - estH - 8;
        top = above >= pad ? above : Math.max(pad, window.innerHeight - estH - pad);
      }

      pop.style.left = Math.round(left) + 'px';
      pop.style.top = Math.round(top) + 'px';
    } else {
      pop.style.left = Math.max(pad, Math.round((window.innerWidth - popW) / 2)) + 'px';
      pop.style.top = '96px';
    }
  }

  function renderSubtasksPopoverContent() {
    if (!state.subtasksPopoverTaskId || !dom.subtasksPopover) return;
    const task = Storage.getTaskById(state.subtasksPopoverTaskId);
    if (!task) {
      closeSubtasksPopover();
      return;
    }

    const list = Array.isArray(task.subtasks) ? task.subtasks : [];
    const total = list.length;
    const done = list.filter(function (st) { return st.completed; }).length;

    dom.subtasksPopoverTitle.textContent = task.title;
    dom.subtasksPopoverCounter.textContent = '✓ ' + done + '/' + total;
    dom.subtasksPopoverCounter.classList.toggle('is-complete', total > 0 && done === total);

    dom.subtasksPopoverList.innerHTML = '';
    if (total === 0) {
      const empty = document.createElement('div');
      empty.className = 'subtasks-popover-empty';
      empty.textContent = 'Подзадач пока нет — добавьте ниже.';
      dom.subtasksPopoverList.appendChild(empty);
      return;
    }

    const frag = document.createDocumentFragment();
    list.forEach(function (st) {
      const row = document.createElement('div');
      row.className = 'subtask-row' + (st.completed ? ' completed' : '');

      const checkBtn = document.createElement('button');
      checkBtn.type = 'button';
      checkBtn.className = 'task-check-btn' + (st.completed ? ' checked' : '');
      checkBtn.innerHTML = CHECK_SVG;
      checkBtn.setAttribute('aria-label', st.completed ? 'Снять отметку с подзадачи' : 'Отметить подзадачу выполненной');
      checkBtn.addEventListener('click', function () {
        toggleSubtaskInline(task.id, st.id);
      });

      const titleBtn = document.createElement('button');
      titleBtn.type = 'button';
      titleBtn.className = 'subtask-title-btn';
      titleBtn.textContent = st.title;
      titleBtn.addEventListener('click', function () {
        toggleSubtaskInline(task.id, st.id);
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'subtask-remove-btn';
      delBtn.title = 'Удалить подзадачу';
      delBtn.setAttribute('aria-label', 'Удалить подзадачу');
      delBtn.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
      delBtn.addEventListener('click', function () {
        Storage.deleteTaskSubtask(task.id, st.id);
        renderAll();
      });

      row.appendChild(checkBtn);
      row.appendChild(titleBtn);
      row.appendChild(delBtn);
      frag.appendChild(row);
    });

    dom.subtasksPopoverList.appendChild(frag);
  }

  function openSubtasksPopover(taskId, anchorEl) {
    const pop = dom.subtasksPopover;
    if (!pop) return;

    // Повторный клик по бейджу той же задачи плавно закрывает поповер
    if (!pop.hidden && !pop.classList.contains('is-closing') && state.subtasksPopoverTaskId === taskId) {
      closeSubtasksPopover();
      return;
    }

    if (subtasksPopoverCloseTimer) {
      clearTimeout(subtasksPopoverCloseTimer);
      subtasksPopoverCloseTimer = null;
    }

    closeTaskContextMenu();
    closeAppearancePopover();
    state.subtasksPopoverTaskId = taskId;
    if (dom.subtasksPopoverInput) dom.subtasksPopoverInput.value = '';
    renderSubtasksPopoverContent();

    pop.classList.remove('is-closing');
    pop.hidden = false;
    positionSubtasksPopover(anchorEl);
    requestAnimationFrame(function () {
      positionSubtasksPopover(anchorEl);
    });
  }

  function closeSubtasksPopover() {
    const pop = dom.subtasksPopover;
    if (!pop || pop.hidden) {
      state.subtasksPopoverTaskId = null;
      return;
    }
    if (subtasksPopoverCloseTimer) clearTimeout(subtasksPopoverCloseTimer);
    pop.classList.add('is-closing');
    subtasksPopoverCloseTimer = setTimeout(function () {
      pop.classList.remove('is-closing');
      pop.hidden = true;
      state.subtasksPopoverTaskId = null;
      subtasksPopoverCloseTimer = null;
    }, 170);
  }

  function addSubtaskFromPopover() {
    if (!state.subtasksPopoverTaskId || !dom.subtasksPopoverInput) return;
    const text = dom.subtasksPopoverInput.value.trim();
    if (!text) return;
    const res = Storage.addTaskSubtask(state.subtasksPopoverTaskId, text);
    if (res) {
      dom.subtasksPopoverInput.value = '';
      renderAll();
      dom.subtasksPopoverInput.focus();
    }
  }

  function createSubtasksBadge(task, isSmall) {
    const prog = getSubtasksProgress(task);
    if (!prog) return null;
    const badge = document.createElement('button');
    badge.type = 'button';
    badge.className = 'task-subtasks-badge' +
      (prog.allDone ? ' is-complete' : '') +
      (isSmall ? ' is-sm' : '');
    badge.dataset.subtaskBadgeTask = task.id;
    badge.innerHTML = '<span>✓ ' + prog.done + '/' + prog.total + '</span>' +
      (isSmall ? '' : '<span class="task-subtasks-caret" aria-hidden="true">▾</span>');
    badge.title = 'Подзадачи: ' + prog.done + ' из ' + prog.total + ' · Нажмите для быстрого чеклиста';
    badge.setAttribute('aria-label', 'Подзадачи: выполнено ' + prog.done + ' из ' + prog.total);
    return badge;
  }

  function createInlineSubtasksBlock(task, maxVisible) {
    if (!task || !Array.isArray(task.subtasks) || task.subtasks.length === 0 || maxVisible < 1) {
      return null;
    }

    const list = task.subtasks;
    const visibleCount = Math.min(list.length, maxVisible);
    const remaining = list.length - visibleCount;

    const block = document.createElement('div');
    block.className = 'card-subtasks';

    for (let i = 0; i < visibleCount; i++) {
      const st = list[i];
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'card-subtask-item' + (st.completed ? ' completed' : '');
      row.dataset.taskId = task.id;
      row.dataset.subtaskId = st.id;
      row.title = st.title;
      row.setAttribute('aria-pressed', String(Boolean(st.completed)));

      const check = document.createElement('span');
      check.className = 'card-subtask-check';
      check.setAttribute('aria-hidden', 'true');
      check.innerHTML = CHECK_SVG;

      const text = document.createElement('span');
      text.className = 'card-subtask-text';
      text.textContent = st.title;

      row.appendChild(check);
      row.appendChild(text);
      block.appendChild(row);
    }

    if (remaining > 0) {
      const moreBtn = document.createElement('button');
      moreBtn.type = 'button';
      moreBtn.className = 'card-subtasks-more';
      moreBtn.dataset.subtaskMoreTask = task.id;
      moreBtn.textContent = '+' + remaining + ' ещё';
      moreBtn.title = 'Открыть все подзадачи';
      block.appendChild(moreBtn);
    }

    return block;
  }

  /**
   * Делегирование событий для всех inline-подзадач и бейджей прогресса в календаре
   * (одна пара слушателей в capture-фазе вместо сотен обработчиков на каждый рендер).
   */
  function bindCalendarSubtaskDelegation() {
    if (!dom.calendarContainer) return;

    function stopIfSubtaskTarget(ev) {
      if (ev.target && ev.target.closest('.card-subtask-item, .task-subtasks-badge, .card-subtasks-more, .card-subtasks')) {
        ev.stopPropagation();
      }
    }

    dom.calendarContainer.addEventListener('mousedown', stopIfSubtaskTarget, true);
    dom.calendarContainer.addEventListener('pointerdown', stopIfSubtaskTarget, true);
    dom.calendarContainer.addEventListener('touchstart', stopIfSubtaskTarget, { capture: true, passive: true });
    dom.calendarContainer.addEventListener('contextmenu', stopIfSubtaskTarget, true);

    dom.calendarContainer.addEventListener('click', function (ev) {
      const subItem = ev.target && ev.target.closest('.card-subtask-item');
      if (subItem) {
        ev.stopPropagation();
        toggleSubtaskInline(subItem.dataset.taskId, subItem.dataset.subtaskId);
        return;
      }

      const badge = ev.target && ev.target.closest('.task-subtasks-badge');
      if (badge) {
        ev.stopPropagation();
        openSubtasksPopover(badge.dataset.subtaskBadgeTask, badge);
        return;
      }

      const moreBtn = ev.target && ev.target.closest('.card-subtasks-more');
      if (moreBtn) {
        ev.stopPropagation();
        openSubtasksPopover(moreBtn.dataset.subtaskMoreTask, moreBtn);
        return;
      }

      if (ev.target && ev.target.closest('.card-subtasks')) {
        ev.stopPropagation();
      }
    }, true);
  }

  function makeSubtaskLocalId() {
    return 'st_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  function renderTaskSubtasksEditor() {
    const items = state.editingSubtasks || [];
    const total = items.length;
    const done = items.filter(function (st) { return st.completed; }).length;

    if (dom.taskSubtasksCounter) {
      dom.taskSubtasksCounter.hidden = total === 0;
      dom.taskSubtasksCounter.textContent = '✓ ' + done + '/' + total;
      dom.taskSubtasksCounter.classList.toggle('is-complete', total > 0 && done === total);
    }

    if (!dom.taskSubtasksList) return;
    dom.taskSubtasksList.innerHTML = '';

    const frag = document.createDocumentFragment();
    items.forEach(function (item) {
      const row = document.createElement('div');
      row.className = 'subtask-row' + (item.completed ? ' completed' : '');

      const checkBtn = document.createElement('button');
      checkBtn.type = 'button';
      checkBtn.className = 'task-check-btn' + (item.completed ? ' checked' : '');
      checkBtn.innerHTML = CHECK_SVG;
      checkBtn.setAttribute('aria-label', item.completed ? 'Снять отметку с подзадачи' : 'Отметить подзадачу выполненной');
      checkBtn.addEventListener('click', function () {
        item.completed = !item.completed;
        if (item.completed) {
          playCompletionSound();
        }
        renderTaskSubtasksEditor();
      });

      const titleBtn = document.createElement('button');
      titleBtn.type = 'button';
      titleBtn.className = 'subtask-title-btn';
      titleBtn.textContent = item.title;
      titleBtn.addEventListener('click', function () {
        item.completed = !item.completed;
        if (item.completed) {
          playCompletionSound();
        }
        renderTaskSubtasksEditor();
      });

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'subtask-remove-btn';
      removeBtn.title = 'Удалить подзадачу';
      removeBtn.setAttribute('aria-label', 'Удалить подзадачу');
      removeBtn.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
      removeBtn.addEventListener('click', function () {
        state.editingSubtasks = state.editingSubtasks.filter(function (st) {
          return st.id !== item.id;
        });
        renderTaskSubtasksEditor();
      });

      row.appendChild(checkBtn);
      row.appendChild(titleBtn);
      row.appendChild(removeBtn);
      frag.appendChild(row);
    });

    dom.taskSubtasksList.appendChild(frag);
  }

  function addSubtaskFromInput(keepFocus) {
    if (!dom.taskSubtaskInput) return false;
    const text = dom.taskSubtaskInput.value.trim();
    if (!text) return false;
    state.editingSubtasks.push({
      id: makeSubtaskLocalId(),
      title: text.slice(0, 140),
      completed: false
    });
    dom.taskSubtaskInput.value = '';
    renderTaskSubtasksEditor();
    if (keepFocus) {
      dom.taskSubtaskInput.focus();
    }
    return true;
  }

  function renderEmojiGrid() {
    dom.habitEmojiGrid.innerHTML = '';
    HABIT_EMOJIS.forEach(function (emoji) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'emoji-btn' + (emoji === state.selectedHabitEmoji ? ' selected' : '');
      btn.textContent = emoji;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(emoji === state.selectedHabitEmoji));
      btn.addEventListener('click', function () {
        state.selectedHabitEmoji = emoji;
        dom.habitCustomEmoji.value = emoji;
        renderEmojiGrid();
      });
      dom.habitEmojiGrid.appendChild(btn);
    });
  }

  function renderHabitDaysPicker() {
    dom.habitDaysGrid.innerHTML = '';
    WEEKDAYS_SHORT.forEach(function (label, idx) {
      const isSelected = state.selectedHabitDays.includes(idx);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'weekday-pill' + (isSelected ? ' selected' : '');
      btn.textContent = label;
      btn.setAttribute('aria-pressed', String(isSelected));
      btn.title = WEEKDAYS_FULL[idx];
      btn.addEventListener('click', function () {
        const set = new Set(state.selectedHabitDays);
        if (set.has(idx)) {
          set.delete(idx);
        } else {
          set.add(idx);
        }
        state.selectedHabitDays = Array.from(set).sort(function (a, b) { return a - b; });
        dom.habitFormError.hidden = true;
        renderHabitDaysPicker();
      });
      dom.habitDaysGrid.appendChild(btn);
    });
  }

  // ==================== НАВИГАЦИЯ РАЗДЕЛОВ ====================

  function markSectionsDirty(sections) {
    const list = Array.isArray(sections) ? sections : ['calendar', 'habits', 'focus', 'countdown'];
    list.forEach(function (sec) {
      if (state.dirtySections && Object.prototype.hasOwnProperty.call(state.dirtySections, sec)) {
        state.dirtySections[sec] = true;
      }
    });
  }

  function switchSection(section) {
    const valid = ['calendar', 'habits', 'focus', 'stats', 'countdown'].includes(section) ? section : 'calendar';
    const prev = state.activeSection;
    if (
      valid === prev &&
      state.renderedSections[valid] &&
      !state.dirtySections[valid]
    ) {
      return;
    }

    if (valid !== 'focus') {
      if (state.focus.zenMode) setFocusZenMode(false);
      closeFocusMixerPopover();
    }
    state.activeSection = valid;
    if (typeof AmbientMixer !== 'undefined' && AmbientMixer && AmbientMixer.sync) {
      AmbientMixer.sync();
    }
    if (valid !== prev) {
      Storage.savePrefs({ activeSection: valid });
    }

    const isCal = valid === 'calendar';
    const isHabits = valid === 'habits';
    const isFocus = valid === 'focus';
    const isStats = valid === 'stats';
    const isCountdown = valid === 'countdown';

    dom.calendarSection.hidden = !isCal;
    dom.calendarSection.classList.toggle('active', isCal);
    dom.habitsSection.hidden = !isHabits;
    dom.habitsSection.classList.toggle('active', isHabits);
    dom.focusSection.hidden = !isFocus;
    dom.focusSection.classList.toggle('active', isFocus);
    if (dom.statsSection) {
      dom.statsSection.hidden = !isStats;
      dom.statsSection.classList.toggle('active', isStats);
    }
    if (dom.countdownSection) {
      dom.countdownSection.hidden = !isCountdown;
      dom.countdownSection.classList.toggle('active', isCountdown);
    }

    document.querySelectorAll('[data-section]').forEach(function (btn) {
      const active = btn.getAttribute('data-section') === valid;
      btn.classList.toggle('active', active);
      if (active) {
        btn.setAttribute('aria-current', 'page');
      } else {
        btn.removeAttribute('aria-current');
      }
    });

    if (isHabits) {
      dom.sidebarCreateLabel.textContent = 'Новая привычка';
    } else if (isCountdown) {
      dom.sidebarCreateLabel.textContent = 'Новый отсчёт';
    } else {
      dom.sidebarCreateLabel.textContent = 'Новая задача';
    }

    if (dom.mobileCreateBtn) {
      const showMobileFab = isCal || isHabits || isCountdown;
      dom.mobileCreateBtn.hidden = !showMobileFab;
      const fabLabel = isHabits
        ? 'Новая привычка'
        : (isCountdown ? 'Новый отсчёт' : 'Новая задача');
      dom.mobileCreateBtn.setAttribute('aria-label', fabLabel);
      dom.mobileCreateBtn.title = fabLabel;
    }

    if (!state.renderedSections[valid] || state.dirtySections[valid]) {
      if (isCal) {
        state.shouldAutoScrollTimeGrid = true;
        renderGoalsPanel();
        renderCalendar();
      } else if (isHabits) {
        renderHabits();
      } else if (isFocus) {
        renderFocusSection();
        if (state.focusTab === 'stopwatch') {
          renderStopwatchLaps();
          updateStopwatchDisplay(false);
        }
      } else if (isStats) {
        renderFocusStatistics();
      } else if (isCountdown) {
        renderCountdownSection();
      }
      state.renderedSections[valid] = true;
      state.dirtySections[valid] = false;
    } else if (isCal) {
      updateNowIndicator();
    }

    syncCountdownTicker();
    syncAllSlidingPills(false);
  }

  function setCalendarView(view) {
    state.calendarView = view;
    Storage.savePrefs({ calendarView: view });
    state.shouldAutoScrollTimeGrid = true;

    dom.viewSwitcher.querySelectorAll('.segment-btn').forEach(function (btn) {
      const active = btn.getAttribute('data-view') === view;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    renderCalendar();
    animateCalendarTransition(0);
    syncAllSlidingPills(false);
  }

  function navigateCalendar(direction) {
    const d = state.currentDate;
    if (state.calendarView === 'month') {
      state.currentDate = new Date(d.getFullYear(), d.getMonth() + direction, 1, 12, 0, 0);
    } else if (state.calendarView === 'week') {
      state.currentDate = addDays(d, direction * 7);
    } else if (state.calendarView === '3day') {
      state.currentDate = addDays(d, direction * 3);
    } else {
      state.currentDate = addDays(d, direction);
    }

    state.miniCalMonth = new Date(state.currentDate.getFullYear(), state.currentDate.getMonth(), 1);
    renderAll();
    animateCalendarTransition(direction);
  }

  function goToTodayCalendar() {
    state.currentDate = stripTime(new Date());
    state.miniCalMonth = new Date(state.currentDate.getFullYear(), state.currentDate.getMonth(), 1);
    state.shouldAutoScrollTimeGrid = true;
    renderAll();
    animateCalendarTransition(0);
  }

  // ==================== БОКОВАЯ ПАНЕЛЬ И МИНИ-КАЛЕНДАРЬ ====================

  function renderSidebarSummary() {
    const now = new Date();
    const todayDate = stripTime(now);
    const todayKey = toDateKey(todayDate);
    const wdShort = WEEKDAYS_SHORT[getWeekdayIndexMon(now)];
    dom.sidebarTodayLabel.textContent = wdShort + ', ' + now.getDate() + ' ' + MONTHS_GEN[now.getMonth()];

    // Сводка задач за сегодня (учитываем активные задачи, не отменённые и не перенесённые)
    const todayTasks = getExpandedTasksForDate(todayKey).filter(function (t) {
      return getTaskStatusOnDate(t, todayKey).status === 'active';
    });
    const doneTasks = todayTasks.filter(function (t) { return isTaskCompletedOnDate(t, todayKey); }).length;
    const totalTasks = todayTasks.length;
    const taskPct = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

    dom.navTasksTodayBadge.textContent = String(totalTasks);
    dom.summaryTasksText.textContent = doneTasks + ' из ' + totalTasks;
    dom.summaryTasksBar.style.width = taskPct + '%';

    // Сводка запланированных на сегодня привычек
    const todayHabits = getHabitsForDate(todayDate);
    const doneHabits = todayHabits.filter(function (h) { return Boolean(h.completions && h.completions[todayKey]); }).length;
    const totalHabits = todayHabits.length;
    const habitPct = totalHabits > 0 ? Math.round((doneHabits / totalHabits) * 100) : 0;

    dom.navHabitsTodayBadge.textContent = doneHabits + '/' + totalHabits;
    dom.summaryHabitsText.textContent = doneHabits + ' из ' + totalHabits;
    dom.summaryHabitsBar.style.width = habitPct + '%';

    // Бейдж открытых свечей в «Фокусе»
    const focusData = Storage.getFocusData();
    const ownedCount = Array.isArray(focusData.ownedCandles) ? focusData.ownedCandles.length : 1;
    if (dom.navFocusCandlesBadge) {
      dom.navFocusCandlesBadge.textContent = ownedCount + '/' + CANDLE_TIERS.length;
    }
    if (dom.navStatsBadge) {
      const stQuick = computeFocusStatistics(focusData, 'all', 7, todayKey);
      dom.navStatsBadge.textContent = stQuick.currentStreak > 0 ? ('🔥 ' + stQuick.currentStreak) : (stQuick.todayMinutes + 'м');
    }

    // Бейдж предстоящих событий в «Отсчёте»
    if (dom.navCountdownBadge) {
      const allCd = Storage.getCountdowns();
      const nowMs = Date.now();
      const activeCd = allCd.filter(function (c) {
        return computeCountdownDiff(c, nowMs).status !== 'completed';
      }).length;
      dom.navCountdownBadge.textContent = String(activeCd);
    }

    // Бейдж целей текущей недели в сайдбаре
    if (dom.sidebarGoalsBadge) {
      const weekKey = toDateKey(startOfWeekMonday(todayDate));
      const weekGoals = Storage.getGoals().filter(function (g) {
        return g.periodType === 'week' && g.periodKey === weekKey;
      });
      const doneWeekGoals = weekGoals.filter(function (g) { return g.completed; }).length;
      dom.sidebarGoalsBadge.textContent = doneWeekGoals + '/' + weekGoals.length;
    }
  }

  function renderMiniCalendar() {
    const year = state.miniCalMonth.getFullYear();
    const month = state.miniCalMonth.getMonth();
    dom.miniCalTitle.textContent = capitalize(MONTHS_NOM[month]) + ' ' + year;

    const firstOfMonth = new Date(year, month, 1, 12, 0, 0);
    const startGrid = startOfWeekMonday(firstOfMonth);
    const todayKey = getTodayKey();
    const selectedKey = toDateKey(state.currentDate);
    const taskIndex = buildTaskDayIndex(Storage.getTasks());

    const frag = document.createDocumentFragment();
    for (let i = 0; i < 42; i++) {
      const cellDate = addDays(startGrid, i);
      const key = toDateKey(cellDate);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mini-cal-day';
      btn.textContent = String(cellDate.getDate());

      if (cellDate.getMonth() !== month) btn.classList.add('outside');
      if (key === selectedKey) btn.classList.add('selected');
      if (key === todayKey) btn.classList.add('today');

      const hasAnyTask = getExpandedTasksFromIndex(taskIndex, key).length > 0;
      if (hasAnyTask) btn.classList.add('has-tasks');

      btn.addEventListener('click', function () {
        state.currentDate = cellDate;
        state.miniCalMonth = new Date(cellDate.getFullYear(), cellDate.getMonth(), 1);
        if (state.activeSection !== 'calendar') {
          switchSection('calendar');
        } else {
          renderAll();
        }
      });

      frag.appendChild(btn);
    }

    dom.miniCalGrid.innerHTML = '';
    dom.miniCalGrid.appendChild(frag);
  }

  // ==================== РЕНДЕР КАЛЕНДАРЯ ====================

  function sortDayTasks(tasks) {
    const prioOrder = { high: 0, medium: 1, low: 2 };
    return tasks.slice().sort(function (a, b) {
      if (a.hasTime !== b.hasTime) return a.hasTime ? 1 : -1;
      if (a.hasTime && b.hasTime) {
        const diff = timeToMinutes(a.startTime) - timeToMinutes(b.startTime);
        if (diff !== 0) return diff;
      }
      const pDiff = (prioOrder[a.priority] ?? 1) - (prioOrder[b.priority] ?? 1);
      if (pDiff !== 0) return pDiff;
      return (a.createdAt || '').localeCompare(b.createdAt || '');
    });
  }

  function renderCalendar() {
    if (dom.calendarSection) {
      dom.calendarSection.setAttribute('data-cal-view', state.calendarView);
    }
    dom.viewSwitcher.querySelectorAll('.segment-btn').forEach(function (btn) {
      const active = btn.getAttribute('data-view') === state.calendarView;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    if (dom.calZoomControls) {
      dom.calZoomControls.hidden = false;
    }
    syncCalZoomControls();
    syncHideHabitsToggle();

    if (state.calendarView === 'month') {
      renderMonthView();
    } else if (state.calendarView === 'week') {
      const monday = startOfWeekMonday(state.currentDate);
      const days = [];
      for (let i = 0; i < 7; i++) days.push(addDays(monday, i));
      dom.calendarPeriodTitle.textContent = formatRangeHeading(days[0], days[6]);
      dom.calendarPeriodSubtitle.textContent = 'Неделя (Пн–Вс)';
      renderTimeGridView(days, 'week');
    } else if (state.calendarView === '3day') {
      const days = [
        stripTime(state.currentDate),
        addDays(state.currentDate, 1),
        addDays(state.currentDate, 2)
      ];
      dom.calendarPeriodTitle.textContent = formatRangeHeading(days[0], days[2]);
      dom.calendarPeriodSubtitle.textContent = '3 дня';
      renderTimeGridView(days, '3day');
    } else {
      const day = stripTime(state.currentDate);
      dom.calendarPeriodTitle.textContent = formatFullDay(day);
      dom.calendarPeriodSubtitle.textContent = isSameDay(day, new Date()) ? 'Сегодня' : '';
      renderTimeGridView([day], 'day');
    }
  }

  // ---------- РЕЖИМ: МЕСЯЦ ----------

  function renderMonthView() {
    const year = state.currentDate.getFullYear();
    const month = state.currentDate.getMonth();
    dom.calendarPeriodTitle.textContent = capitalize(MONTHS_NOM[month]) + ' ' + year;
    dom.calendarPeriodSubtitle.textContent = '';

    const firstOfMonth = new Date(year, month, 1, 12, 0, 0);
    const lastOfMonth = new Date(year, month + 1, 0, 12, 0, 0);
    const startGrid = startOfWeekMonday(firstOfMonth);
    const endGrid = addDays(startOfWeekMonday(lastOfMonth), 6);

    const totalDays = Math.round((endGrid - startGrid) / 86400000) + 1;
    const todayKey = getTodayKey();
    const allTasks = Storage.getTasks();
    const allHabits = Storage.getHabits();
    const taskIndex = buildTaskDayIndex(allTasks);

    const viewEl = document.createElement('div');
    viewEl.className = 'month-view';

    const weekdaysRow = document.createElement('div');
    weekdaysRow.className = 'month-weekdays';
    WEEKDAYS_SHORT.forEach(function (wd, idx) {
      const span = document.createElement('div');
      span.className = 'month-weekday' + (idx >= 5 ? ' weekend' : '');
      span.textContent = wd;
      weekdaysRow.appendChild(span);
    });
    viewEl.appendChild(weekdaysRow);

    const gridEl = document.createElement('div');
    gridEl.className = 'month-grid';

    const isMobileCompact = typeof window !== 'undefined' && window.innerWidth <= 600;
    const maxVisibleItems = isMobileCompact ? 3 : 3;

    for (let i = 0; i < totalDays; i++) {
      const cellDate = addDays(startGrid, i);
      const dateKey = toDateKey(cellDate);
      const dayTasks = getExpandedTasksFromIndex(taskIndex, dateKey);
      const dayHabits = state.appearance.hideHabitsInMonth ? [] : getHabitsForDate(cellDate, allHabits);
      const totalItems = dayTasks.length + dayHabits.length;
      const cellCap = (isMobileCompact && totalItems > 3) ? 2 : maxVisibleItems;

      const cell = document.createElement('div');
      cell.className = 'month-cell';
      if (cellDate.getMonth() !== month) cell.classList.add('outside');
      if (dateKey === todayKey) cell.classList.add('today');

      const header = document.createElement('div');
      header.className = 'month-cell-header';

      const numSpan = document.createElement('span');
      numSpan.className = 'month-day-num';
      numSpan.textContent = String(cellDate.getDate());
      header.appendChild(numSpan);

      if (totalItems > 0) {
        const countSpan = document.createElement('span');
        countSpan.className = 'month-cell-count';
        countSpan.textContent = String(totalItems);
        header.appendChild(countSpan);
      }

      cell.appendChild(header);

      const listEl = document.createElement('div');
      listEl.className = 'month-tasks';

      let renderedCount = 0;

      // Сначала задачи
      dayTasks.forEach(function (task) {
        if (renderedCount >= cellCap) return;
        renderedCount++;

        const statusInfo = getTaskStatusOnDate(task, dateKey);
        const isDone = isTaskCompletedOnDate(task, dateKey);
        const justChecked = state.lastCompletedKey === ('task:' + task.id + ':' + dateKey);
        const pill = document.createElement('div');
        pill.className = 'month-task-pill' +
          (isDone ? ' completed' : '') +
          (statusInfo.status === 'cancelled' ? ' is-cancelled' : '') +
          (statusInfo.status === 'rescheduled' ? ' is-rescheduled' : '') +
          (state.lastCreatedId === task.id ? ' just-created' : '');
        pill.style.setProperty('--task-color', getColorCss(task.color));
        pill.title = (task.hasTime ? task.startTime + '–' + task.endTime + ' ' : '') +
          task.title +
          (statusInfo.status === 'cancelled' ? ' · Отменилось' : '') +
          (statusInfo.status === 'rescheduled' ? (' · ' + formatRescheduledLabel(statusInfo.rescheduledTo, dateKey)) : '') +
          (task.priority && task.priority !== 'none' ? (' · Важность: ' + getPriorityLabel(task.priority)) : '');

        const leadCtrl = createTaskLeadControl(task, dateKey, statusInfo, isDone, justChecked, true);
        pill.appendChild(leadCtrl);

        if (task.hasTime && task.startTime) {
          const timeSpan = document.createElement('span');
          timeSpan.className = 'month-task-time';
          timeSpan.textContent = task.startTime;
          pill.appendChild(timeSpan);
        }

        const titleSpan = document.createElement('span');
        titleSpan.className = 'month-task-title';
        titleSpan.textContent = task.title;
        pill.appendChild(titleSpan);

        const monthPrioBadge = createPriorityBadge(task.priority, true);
        if (monthPrioBadge) {
          pill.appendChild(monthPrioBadge);
        }

        const monthSubBadge = createSubtasksBadge(task, true);
        if (monthSubBadge) {
          pill.appendChild(monthSubBadge);
        }

        if (statusInfo.status === 'rescheduled') {
          const movedSpan = document.createElement('span');
          movedSpan.className = 'task-moved-note';
          movedSpan.textContent = formatRescheduledLabel(statusInfo.rescheduledTo, dateKey);
          pill.appendChild(movedSpan);
        } else if (task.repeat && task.repeat !== 'none') {
          const repSpan = document.createElement('span');
          repSpan.className = 'task-repeat-icon';
          repSpan.textContent = '↻';
          repSpan.title = formatTaskRepeatLabel(task);
          pill.appendChild(repSpan);
        }

        bindTaskContextTrigger(pill, task, dateKey);

        pill.addEventListener('click', function (ev) {
          ev.stopPropagation();
          if (ev.target.closest('.task-subtasks-badge, .card-subtasks')) return;
          if (isClickSuppressed()) return;
          openTaskModal({ task: task, occurrenceDate: dateKey });
        });

        listEl.appendChild(pill);
      });

      // Затем запланированные на этот день недели привычки
      dayHabits.forEach(function (habit) {
        if (renderedCount >= cellCap) return;
        renderedCount++;

        const isDone = Boolean(habit.completions && habit.completions[dateKey]);
        const justChecked = state.lastCompletedKey === ('habit:' + habit.id + ':' + dateKey);
        const pill = document.createElement('div');
        pill.className = 'month-habit-pill' +
          (isDone ? ' completed' : '') +
          (state.lastCreatedId === habit.id ? ' just-created' : '');
        pill.style.setProperty('--habit-color', getColorCss(habit.color));
        pill.title = 'Привычка: ' + habit.name;

        const checkBtn = document.createElement('button');
        checkBtn.type = 'button';
        checkBtn.className = 'task-check-btn task-check-btn-sm task-check-btn-round' + (isDone ? ' checked' : '') + (justChecked ? ' just-checked' : '');
        checkBtn.innerHTML = CHECK_SVG;
        checkBtn.setAttribute('aria-label', isDone ? 'Снять выполнение привычки' : 'Отметить привычку выполненной');
        checkBtn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          toggleHabitWithSound(habit, dateKey);
          renderAll();
        });
        pill.appendChild(checkBtn);

        const emojiSpan = document.createElement('span');
        emojiSpan.className = 'month-habit-emoji';
        emojiSpan.textContent = habit.emoji || '✨';
        pill.appendChild(emojiSpan);

        const titleSpan = document.createElement('span');
        titleSpan.className = 'month-task-title';
        titleSpan.textContent = habit.name;
        pill.appendChild(titleSpan);

        pill.addEventListener('click', function (ev) {
          ev.stopPropagation();
          openHabitMonthModal(habit.id, cellDate);
        });

        listEl.appendChild(pill);
      });

      if (totalItems > cellCap) {
        const moreEl = document.createElement('div');
        moreEl.className = 'month-more';
        moreEl.textContent = isMobileCompact
          ? ('+' + (totalItems - cellCap))
          : ('+' + (totalItems - cellCap) + ' ещё');
        listEl.appendChild(moreEl);
      }

      cell.appendChild(listEl);

      cell.addEventListener('click', function () {
        openDayModal(dateKey);
      });

      gridEl.appendChild(cell);
    }

    viewEl.appendChild(gridEl);
    attachMonthPinchZoom(gridEl);
    dom.calendarContainer.innerHTML = '';
    dom.calendarContainer.appendChild(viewEl);
  }

  // ---------- РЕЖИМЫ: ДЕНЬ / 3 ДНЯ / НЕДЕЛЯ + DRAG-TO-CREATE ----------

  function layoutTimedTasks(timedTasks) {
    const items = timedTasks.map(function (task) {
      const startMin = timeToMinutes(task.startTime);
      let endMin = timeToMinutes(task.endTime);
      if (endMin <= startMin) endMin = Math.min(startMin + 30, 1440);
      return {
        task: task,
        startMin: startMin,
        endMin: endMin,
        col: 0,
        colCount: 1
      };
    });

    items.sort(function (a, b) {
      if (a.startMin !== b.startMin) return a.startMin - b.startMin;
      return (b.endMin - b.startMin) - (a.endMin - a.startMin);
    });

    const clusters = [];
    let currentCluster = [];
    let clusterEnd = -1;

    items.forEach(function (item) {
      if (currentCluster.length === 0 || item.startMin < clusterEnd) {
        currentCluster.push(item);
        clusterEnd = Math.max(clusterEnd, item.endMin);
      } else {
        clusters.push(currentCluster);
        currentCluster = [item];
        clusterEnd = item.endMin;
      }
    });
    if (currentCluster.length > 0) clusters.push(currentCluster);

    clusters.forEach(function (cluster) {
      const colEnds = [];
      cluster.forEach(function (item) {
        let placedCol = -1;
        for (let c = 0; c < colEnds.length; c++) {
          if (colEnds[c] <= item.startMin) {
            placedCol = c;
            break;
          }
        }
        if (placedCol === -1) {
          placedCol = colEnds.length;
          colEnds.push(item.endMin);
        } else {
          colEnds[placedCol] = item.endMin;
        }
        item.col = placedCol;
      });
      const totalCols = colEnds.length;
      cluster.forEach(function (item) {
        item.colCount = totalCols;
      });
    });

    return items;
  }

  /**
   * Выделение интервала времени перетягиванием мышью или пальцем (шаг 15 минут).
   * - Мышь: зажатие ЛКМ + протяжка вниз/вверх мгновенно рисует стеклянный блок.
   * - Сенсорный экран: короткое удержание (~200 мс) + протяжка выделяет интервал,
   *   обычный свайп прокручивает сетку, быстрый тап создаёт задачу на выбранный час.
   */
  function attachDragToCreate(dayCol, dateKey) {
    const STEP_MIN = 15;
    const MAX_END_MIN = 23 * 60 + 55;

    function clientYToMinutes(clientY, roundMode, cachedRect) {
      const rect = cachedRect || dayCol.getBoundingClientRect();
      const relY = Math.max(0, Math.min(rect.height, clientY - rect.top));
      const hourHeight = getHourHeightPx();
      const rawMinutes = (relY / hourHeight) * 60;
      const fn = roundMode === 'round' ? Math.round : Math.floor;
      return Math.max(0, Math.min(1440, fn(rawMinutes / STEP_MIN) * STEP_MIN));
    }

    function updatePreviewEl(previewEl, startMin, endMin) {
      const hourHeight = getHourHeightPx();
      const clampedEnd = Math.min(MAX_END_MIN, Math.max(startMin + STEP_MIN, endMin));
      const topPx = (startMin / 60) * hourHeight;
      const heightPx = Math.max(22, ((clampedEnd - startMin) / 60) * hourHeight);

      previewEl.style.top = topPx + 'px';
      previewEl.style.height = heightPx + 'px';

      const startStr = minutesToTime(startMin);
      const endStr = minutesToTime(clampedEnd);
      const durMins = clampedEnd - startMin;

      previewEl.innerHTML =
        '<span class="drag-create-label">' + startStr + ' – ' + endStr + '</span>' +
        (heightPx >= 40 ? '<span class="drag-create-duration">' + formatDuration(durMins) + '</span>' : '');
    }

    dayCol.addEventListener('pointerdown', function (downEv) {
      if (downEv.pointerType === 'mouse' && downEv.button !== 0) return;
      if (downEv.target.closest('.timed-task') || downEv.target.closest('.task-check-btn')) return;
      if (state.isPinchingCalendar) return;

      const isTouch = downEv.pointerType === 'touch';
      const pointerId = downEv.pointerId;
      const startClientX = downEv.clientX;
      const startClientY = downEv.clientY;
      // Кэшируем геометрию колонки один раз на pointerdown, чтобы избежать 60+ reflow/с при протяжке
      const colRect = dayCol.getBoundingClientRect();
      const anchorMin = Math.min(1425, clientYToMinutes(startClientY, 'floor', colRect));

      let isDragging = false;
      let touchCancelled = false;
      let holdTimer = null;
      let previewEl = null;
      let rangeStart = anchorMin;
      let rangeEnd = Math.min(MAX_END_MIN, anchorMin + 60);

      function beginDragVisual(initialEndMin) {
        isDragging = true;
        rangeStart = anchorMin;
        rangeEnd = Math.min(MAX_END_MIN, Math.max(anchorMin + STEP_MIN, initialEndMin));
        dayCol.classList.add('dragging-active');
        previewEl = document.createElement('div');
        previewEl.className = 'drag-create-preview';
        updatePreviewEl(previewEl, rangeStart, rangeEnd);
        dayCol.appendChild(previewEl);
        if (isTouch && typeof navigator.vibrate === 'function') {
          try { navigator.vibrate(15); } catch (e) {}
        }
      }

      function computeRangeFromY(clientY) {
        const currentMin = clientYToMinutes(clientY, 'round', colRect);
        if (currentMin >= anchorMin) {
          rangeStart = anchorMin;
          rangeEnd = Math.min(MAX_END_MIN, Math.max(anchorMin + STEP_MIN, currentMin));
        } else {
          rangeStart = Math.max(0, currentMin);
          rangeEnd = Math.min(MAX_END_MIN, Math.max(rangeStart + STEP_MIN, anchorMin + STEP_MIN));
        }
        if (previewEl) {
          updatePreviewEl(previewEl, rangeStart, rangeEnd);
        }
      }

      function onTouchMoveGuard(ev) {
        if (isDragging) {
          ev.preventDefault();
        }
      }

      function onPointerMove(moveEv) {
        if (moveEv.pointerId !== pointerId) return;
        if (state.isPinchingCalendar) {
          touchCancelled = true;
          clearTimeout(holdTimer);
          cleanup();
          return;
        }
        const dx = Math.abs(moveEv.clientX - startClientX);
        const dy = Math.abs(moveEv.clientY - startClientY);

        if (isTouch) {
          if (!isDragging) {
            // Если палец сдвинулся до срабатывания удержания — это обычный скролл
            if (dx > 10 || dy > 10) {
              touchCancelled = true;
              clearTimeout(holdTimer);
              cleanup();
            }
            return;
          }
          computeRangeFromY(moveEv.clientY);
        } else {
          if (!isDragging && dy >= 5) {
            beginDragVisual(anchorMin + STEP_MIN);
          }
          if (isDragging) {
            computeRangeFromY(moveEv.clientY);
          }
        }
      }

      function onPointerUp(upEv) {
        if (upEv.pointerId !== pointerId) return;
        clearTimeout(holdTimer);
        const didDrag = isDragging;
        const finalStart = rangeStart;
        const finalEnd = rangeEnd;
        const wasCancelled = touchCancelled;
        cleanup();

        if (wasCancelled) return;

        if (didDrag) {
          openTaskModal({
            date: dateKey,
            hasTime: true,
            startTime: minutesToTime(finalStart),
            endTime: minutesToTime(finalEnd)
          });
        } else {
          // Короткий клик/тап по слоту -> задача на выбранный час (длительность 1 час)
          const clickedHour = Math.floor(anchorMin / 60);
          const startStr = pad2(clickedHour) + ':00';
          const endStr = clickedHour < 23 ? pad2(clickedHour + 1) + ':00' : '23:55';
          openTaskModal({
            date: dateKey,
            hasTime: true,
            startTime: startStr,
            endTime: endStr
          });
        }
      }

      function onPointerCancel(cancelEv) {
        if (cancelEv.pointerId !== pointerId) return;
        clearTimeout(holdTimer);
        cleanup();
      }

      function cleanup() {
        dayCol.classList.remove('dragging-active');
        if (previewEl && previewEl.parentNode) {
          previewEl.parentNode.removeChild(previewEl);
        }
        previewEl = null;
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerCancel);
        window.removeEventListener('touchmove', onTouchMoveGuard);
      }

      if (isTouch) {
        holdTimer = setTimeout(function () {
          if (!touchCancelled) {
            beginDragVisual(anchorMin + 60);
          }
        }, 200);
        window.addEventListener('touchmove', onTouchMoveGuard, { passive: false });
      }

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerCancel);
    });
  }

  function renderTimeGridView(days, viewName) {
    const prevScrollEl = dom.calendarContainer.querySelector('.time-body-scroll');
    const savedScrollTop = prevScrollEl ? prevScrollEl.scrollTop : null;

    const todayKey = getTodayKey();
    const hourHeight = getHourHeightPx();
    const allTasks = Storage.getTasks();
    const allHabits = Storage.getHabits();
    const taskIndex = buildTaskDayIndex(allTasks);

    const untimedByDate = new Map();
    const timedByDate = new Map();
    const habitsByDate = new Map();

    days.forEach(function (day) {
      const key = toDateKey(day);
      const expanded = getExpandedTasksFromIndex(taskIndex, key);
      untimedByDate.set(key, expanded.filter(function (t) { return !t.hasTime; }));
      timedByDate.set(key, expanded.filter(function (t) { return t.hasTime; }));
      habitsByDate.set(key, getHabitsForDate(day, allHabits));
    });

    const shell = document.createElement('div');
    shell.className = 'time-grid-shell';

    const inner = document.createElement('div');
    inner.className = 'time-grid-inner view-' + viewName;
    inner.style.setProperty('--day-count', String(days.length));

    // 1. Шапка дней
    const headerRow = document.createElement('div');
    headerRow.className = 'time-header-row';

    const corner = document.createElement('div');
    corner.className = 'time-gutter-corner';
    corner.textContent = '24ч';
    headerRow.appendChild(corner);

    days.forEach(function (day) {
      const key = toDateKey(day);
      const colHead = document.createElement('div');
      colHead.className = 'day-col-header' + (key === todayKey ? ' today' : '');
      colHead.title = 'Перейти к дню: ' + formatFullDay(day);

      const wdEl = document.createElement('span');
      wdEl.className = 'day-col-weekday';
      wdEl.textContent = WEEKDAYS_SHORT[getWeekdayIndexMon(day)];

      const numEl = document.createElement('span');
      numEl.className = 'day-col-number';
      numEl.textContent = String(day.getDate());

      colHead.appendChild(wdEl);
      colHead.appendChild(numEl);

      colHead.addEventListener('click', function () {
        if (state.calendarView !== 'day') {
          state.currentDate = day;
          setCalendarView('day');
        }
      });

      headerRow.appendChild(colHead);
    });

    inner.appendChild(headerRow);

    // 2. Верхний блок задач «без времени» + привычек на день
    const allDayRow = document.createElement('div');
    allDayRow.className = 'allday-row';

    const allDayGutter = document.createElement('div');
    allDayGutter.className = 'allday-gutter';
    allDayGutter.textContent = 'Весь день';
    allDayRow.appendChild(allDayGutter);

    days.forEach(function (day) {
      const key = toDateKey(day);
      const cell = document.createElement('div');
      cell.className = 'allday-cell';
      cell.title = 'Нажмите, чтобы добавить задачу без времени';

      const untimed = untimedByDate.get(key) || [];
      const dayHabits = habitsByDate.get(key) || [];

      if (untimed.length === 0 && dayHabits.length === 0) {
        const hint = document.createElement('span');
        hint.className = 'allday-empty-hint';
        hint.textContent = '+ задача';
        cell.appendChild(hint);
      } else {
        // Задачи без времени
        untimed.forEach(function (task) {
          const statusInfo = getTaskStatusOnDate(task, key);
          const isDone = isTaskCompletedOnDate(task, key);
          const justChecked = state.lastCompletedKey === ('task:' + task.id + ':' + key);
          const hasSubtasks = Array.isArray(task.subtasks) && task.subtasks.length > 0;
          const card = document.createElement('div');
          card.className = 'allday-task' +
            (hasSubtasks ? ' has-subtasks' : '') +
            (isDone ? ' completed' : '') +
            (statusInfo.status === 'cancelled' ? ' is-cancelled' : '') +
            (statusInfo.status === 'rescheduled' ? ' is-rescheduled' : '') +
            (state.lastCreatedId === task.id ? ' just-created' : '');
          card.style.setProperty('--task-color', getColorCss(task.color));
          card.title = task.title +
            (statusInfo.status === 'cancelled' ? ' · Отменилось' : '') +
            (statusInfo.status === 'rescheduled' ? (' · ' + formatRescheduledLabel(statusInfo.rescheduledTo, key)) : '') +
            (task.priority && task.priority !== 'none' ? (' · Важность: ' + getPriorityLabel(task.priority)) : '');

          const leadCtrl = createTaskLeadControl(task, key, statusInfo, isDone, justChecked, false);

          const titleEl = document.createElement('span');
          titleEl.className = 'task-card-title';
          titleEl.textContent = task.title;

          const headContainer = hasSubtasks ? document.createElement('div') : card;
          if (hasSubtasks) {
            headContainer.className = 'allday-task-head';
          }

          headContainer.appendChild(leadCtrl);
          headContainer.appendChild(titleEl);

          const allDayPrioBadge = createPriorityBadge(task.priority, true);
          if (allDayPrioBadge) {
            headContainer.appendChild(allDayPrioBadge);
          }

          const allDaySubBadge = createSubtasksBadge(task, false);
          if (allDaySubBadge) {
            headContainer.appendChild(allDaySubBadge);
          }

          if (statusInfo.status === 'rescheduled') {
            const movedSpan = document.createElement('span');
            movedSpan.className = 'task-moved-note';
            movedSpan.textContent = formatRescheduledLabel(statusInfo.rescheduledTo, key);
            headContainer.appendChild(movedSpan);
          } else if (task.repeat && task.repeat !== 'none') {
            const repSpan = document.createElement('span');
            repSpan.className = 'task-repeat-icon';
            repSpan.textContent = '↻';
            repSpan.title = formatTaskRepeatLabel(task);
            headContainer.appendChild(repSpan);
          }

          if (hasSubtasks) {
            card.appendChild(headContainer);
            const inlineSubBlock = createInlineSubtasksBlock(task, viewName === 'day' ? 4 : 3);
            if (inlineSubBlock) {
              card.appendChild(inlineSubBlock);
            }
          }

          bindTaskContextTrigger(card, task, key);

          card.addEventListener('click', function (ev) {
            ev.stopPropagation();
            if (ev.target.closest('.task-subtasks-badge, .card-subtasks')) return;
            if (isClickSuppressed()) return;
            openTaskModal({ task: task, occurrenceDate: key });
          });

          cell.appendChild(card);
        });

        // Привычки, запланированные на этот день недели
        dayHabits.forEach(function (habit) {
          const isDone = Boolean(habit.completions && habit.completions[key]);
          const justChecked = state.lastCompletedKey === ('habit:' + habit.id + ':' + key);
          const hCard = document.createElement('div');
          hCard.className = 'allday-habit' +
            (isDone ? ' completed' : '') +
            (state.lastCreatedId === habit.id ? ' just-created' : '');
          hCard.style.setProperty('--habit-color', getColorCss(habit.color));
          hCard.title = 'Привычка: ' + habit.name;

          const checkBtn = document.createElement('button');
          checkBtn.type = 'button';
          checkBtn.className = 'task-check-btn task-check-btn-round' + (isDone ? ' checked' : '') + (justChecked ? ' just-checked' : '');
          checkBtn.innerHTML = CHECK_SVG;
          checkBtn.setAttribute('aria-label', isDone ? 'Снять выполнение привычки' : 'Отметить привычку выполненной');
          checkBtn.addEventListener('click', function (ev) {
            ev.stopPropagation();
            toggleHabitWithSound(habit, key);
            renderAll();
          });

          const emojiEl = document.createElement('span');
          emojiEl.className = 'cal-habit-emoji';
          emojiEl.textContent = habit.emoji || '✨';

          const titleEl = document.createElement('span');
          titleEl.className = 'task-card-title';
          titleEl.textContent = habit.name;

          hCard.appendChild(checkBtn);
          hCard.appendChild(emojiEl);
          hCard.appendChild(titleEl);

          hCard.addEventListener('click', function (ev) {
            ev.stopPropagation();
            openHabitMonthModal(habit.id, day);
          });

          cell.appendChild(hCard);
        });
      }

      cell.addEventListener('click', function () {
        openTaskModal({ date: key, hasTime: false });
      });

      allDayRow.appendChild(cell);
    });

    inner.appendChild(allDayRow);

    // 3. Почасовая сетка 00:00–23:00
    const bodyScroll = document.createElement('div');
    bodyScroll.className = 'time-body-scroll';

    const bodyGrid = document.createElement('div');
    bodyGrid.className = 'time-body-grid';

    const gutter = document.createElement('div');
    gutter.className = 'time-gutter';
    for (let h = 0; h < 24; h++) {
      const label = document.createElement('div');
      label.className = 'hour-label' + (h === 0 ? ' hour-label-first' : '');
      label.setAttribute('data-hour', String(h));
      const labelText = document.createElement('span');
      labelText.className = 'hour-label-text';
      labelText.textContent = pad2(h) + ':00';
      label.appendChild(labelText);
      gutter.appendChild(label);
    }

    const hasTodayInView = days.some(function (d) { return toDateKey(d) === todayKey; });
    if (hasTodayInView) {
      const nowBadge = document.createElement('span');
      nowBadge.className = 'now-time-badge';
      nowBadge.id = 'nowTimeBadge';
      gutter.appendChild(nowBadge);
    }

    bodyGrid.appendChild(gutter);

    days.forEach(function (day) {
      const key = toDateKey(day);
      const isToday = key === todayKey;

      const dayCol = document.createElement('div');
      dayCol.className = 'day-column' + (isToday ? ' today' : '');
      dayCol.dataset.date = key;

      for (let h = 0; h < 24; h++) {
        const slot = document.createElement('div');
        slot.className = 'hour-slot';
        slot.dataset.hour = String(h);
        slot.title = 'Нажмите или потяните, чтобы создать задачу с ' + pad2(h) + ':00';
        dayCol.appendChild(slot);
      }

      // Подключаем выделение интервала перетягиванием (Drag-to-create) и клик
      attachDragToCreate(dayCol, key);

      if (isToday) {
        const nowLine = document.createElement('div');
        nowLine.className = 'now-indicator';
        nowLine.id = 'nowIndicatorLine';
        dayCol.appendChild(nowLine);
      }

      // Задачи по времени
      const laidOut = layoutTimedTasks(timedByDate.get(key) || []);
      laidOut.forEach(function (item) {
        const task = item.task;
        const statusInfo = getTaskStatusOnDate(task, key);
        const isDone = isTaskCompletedOnDate(task, key);
        const startHours = item.startMin / 60;
        const durHours = (item.endMin - item.startMin) / 60;
        const rawHeight = durHours * hourHeight - 2;
        const heightPx = Math.max(24, rawHeight);

        const justChecked = state.lastCompletedKey === ('task:' + task.id + ':' + key);
        const card = document.createElement('div');
        card.className = 'timed-task' +
          (isDone ? ' completed' : '') +
          (statusInfo.status === 'cancelled' ? ' is-cancelled' : '') +
          (statusInfo.status === 'rescheduled' ? ' is-rescheduled' : '') +
          (heightPx < 38 ? ' compact' : '') +
          (state.lastCreatedId === task.id ? ' just-created' : '');
        card.style.setProperty('--task-color', getColorCss(task.color));
        card.setAttribute('data-start-min', String(item.startMin));
        card.setAttribute('data-end-min', String(item.endMin));
        card.style.top = 'calc(var(--hour-height) * ' + startHours + ')';
        card.style.height = 'max(24px, calc(var(--hour-height) * ' + durHours + ' - 2px))';
        card.style.left = 'calc(' + ((item.col / item.colCount) * 100) + '% + 3px)';
        card.style.width = 'calc(' + ((1 / item.colCount) * 100) + '% - 6px)';
        card.title = task.title + ' (' + task.startTime + '–' + task.endTime + ')' +
          (statusInfo.status === 'cancelled' ? ' · Отменилось' : '') +
          (statusInfo.status === 'rescheduled' ? (' · ' + formatRescheduledLabel(statusInfo.rescheduledTo, key)) : '') +
          (task.priority && task.priority !== 'none' ? (' · Важность: ' + getPriorityLabel(task.priority)) : '');

        const leadCtrl = createTaskLeadControl(task, key, statusInfo, isDone, justChecked, heightPx < 34);

        const content = document.createElement('div');
        content.className = 'timed-task-content';

        const titleEl = document.createElement('span');
        titleEl.className = 'task-card-title';
        titleEl.textContent = task.title;

        const timeEl = document.createElement('span');
        timeEl.className = 'task-card-time';
        timeEl.textContent = task.startTime + '–' + task.endTime +
          (task.repeat && task.repeat !== 'none' ? ' ↻' : '');

        content.appendChild(titleEl);

        const durationMins = item.endMin - item.startMin;
        const timedPrioBadge = createPriorityBadge(task.priority, durationMins < 75 || heightPx < 54);
        const timedSubBadge = createSubtasksBadge(task, heightPx < 42);
        if (timedSubBadge || timedPrioBadge) {
          const metaRow = document.createElement('div');
          metaRow.className = 'timed-task-meta-row';
          metaRow.appendChild(timeEl);
          if (timedPrioBadge) metaRow.appendChild(timedPrioBadge);
          if (timedSubBadge) metaRow.appendChild(timedSubBadge);
          content.appendChild(metaRow);
        } else {
          content.appendChild(timeEl);
        }

        if (statusInfo.status === 'rescheduled') {
          const movedSpan = document.createElement('span');
          movedSpan.className = 'task-moved-note';
          movedSpan.textContent = formatRescheduledLabel(statusInfo.rescheduledTo, key);
          content.appendChild(movedSpan);
        }

        // Inline-подзадачи прямо внутри карточки, если хватает высоты (обычно от ~1.5 часов и выше)
        if (Array.isArray(task.subtasks) && task.subtasks.length > 0 && durationMins >= 75 && heightPx >= 78) {
          const reservedHeaderPx = statusInfo.status === 'rescheduled' ? 68 : 48;
          const maxInline = Math.min(4, Math.max(1, Math.floor((heightPx - reservedHeaderPx) / 20)));
          const inlineTimedSubtasks = createInlineSubtasksBlock(task, maxInline);
          if (inlineTimedSubtasks) {
            content.appendChild(inlineTimedSubtasks);
          }
        }

        card.appendChild(leadCtrl);
        card.appendChild(content);

        bindTaskContextTrigger(card, task, key);

        card.addEventListener('click', function (ev) {
          ev.stopPropagation();
          if (ev.target.closest('.task-subtasks-badge, .card-subtasks')) return;
          if (isClickSuppressed()) return;
          openTaskModal({ task: task, occurrenceDate: key });
        });

        dayCol.appendChild(card);
      });

      bodyGrid.appendChild(dayCol);
    });

    bodyScroll.appendChild(bodyGrid);
    inner.appendChild(bodyScroll);
    shell.appendChild(inner);

    attachCalendarPinchZoom(bodyScroll);

    dom.calendarContainer.innerHTML = '';
    dom.calendarContainer.appendChild(shell);

    // Жёстко компенсируем ширину вертикального скроллбара для идеального выравнивания колонок
    function syncTimeGridScrollbarGutter() {
      const sbWidth = Math.max(0, bodyScroll.offsetWidth - bodyScroll.clientWidth);
      inner.style.setProperty('--time-sb-width', sbWidth + 'px');
    }
    syncTimeGridScrollbarGutter();
    requestAnimationFrame(syncTimeGridScrollbarGutter);

    updateNowIndicator();

    if (state.shouldAutoScrollTimeGrid) {
      state.shouldAutoScrollTimeGrid = false;
      requestAnimationFrame(function () {
        const now = new Date();
        const currentMinutes = now.getHours() * 60 + now.getMinutes();
        const targetY = Math.max(0, (currentMinutes / 60 - 2) * hourHeight);
        bodyScroll.scrollTop = targetY;
      });
    } else if (savedScrollTop !== null) {
      bodyScroll.scrollTop = savedScrollTop;
    }
  }

  function attachMonthPinchZoom(scrollEl) {
    if (!scrollEl) return;
    let active = false;
    let startDist = 0;
    let startZoom = 1;
    let rafPending = false;
    let ratio = 1;

    function dist(t) {
      return Math.hypot(t[1].clientX - t[0].clientX, t[1].clientY - t[0].clientY);
    }
    function frame() {
      rafPending = false;
      if (active) applyMonthZoom(startZoom * ratio, { persist: false });
    }
    function onMove(ev) {
      if (!active || !ev.touches || ev.touches.length !== 2) return;
      ev.preventDefault();
      ratio = dist(ev.touches) / startDist;
      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(frame);
      }
    }
    function finish(ev) {
      if (!active || (ev.touches && ev.touches.length >= 2)) return;
      active = false;
      state.isPinchingCalendar = false;
      scrollEl.removeEventListener('touchmove', onMove);
      Storage.savePrefs({ monthZoom: state.appearance.monthZoom });
    }
    scrollEl.addEventListener('touchstart', function (ev) {
      if (ev.touches && ev.touches.length === 2) {
        active = true;
        state.isPinchingCalendar = true;
        startDist = Math.max(12, dist(ev.touches));
        startZoom = state.appearance.monthZoom || 1;
        ratio = 1;
        scrollEl.addEventListener('touchmove', onMove, { passive: false });
      }
    }, { passive: true });
    scrollEl.addEventListener('touchend', finish, { passive: true });
    scrollEl.addEventListener('touchcancel', finish, { passive: true });
  }

  function attachCalendarPinchZoom(scrollEl) {
    if (!scrollEl) return;
    let pinchActive = false;
    let startDist = 0;
    let startZoom = state.appearance.calendarZoom || 1;
    let startHourH = getHourHeightPx();
    let anchorContentY = 0;
    let anchorClientY = 0;
    let rafPending = false;
    let pendingScaleRatio = 1;

    function touchDist(t1, t2) {
      return Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
    }

    function applyPinchFrame() {
      rafPending = false;
      if (!pinchActive) return;
      const nextZoom = applyCalendarZoom(startZoom * pendingScaleRatio, { persist: false });
      const newHourH = getHourHeightPx();
      if (startHourH > 0 && newHourH > 0) {
        const rect = scrollEl.getBoundingClientRect();
        const relMidY = anchorClientY - rect.top;
        scrollEl.scrollTop = Math.max(0, anchorContentY * (newHourH / startHourH) - relMidY);
      }
      return nextZoom;
    }

    let pinchMoveBound = false;
    function onPinchTouchMove(ev) {
      if (!pinchActive || !ev.touches || ev.touches.length !== 2) return;
      ev.preventDefault();
      const dist = touchDist(ev.touches[0], ev.touches[1]);
      pendingScaleRatio = dist / startDist;
      anchorClientY = (ev.touches[0].clientY + ev.touches[1].clientY) * 0.5;
      if (!rafPending) {
        rafPending = true;
        if (typeof requestAnimationFrame === 'function') {
          requestAnimationFrame(applyPinchFrame);
        } else {
          applyPinchFrame();
        }
      }
    }

    scrollEl.addEventListener('touchstart', function (ev) {
      if (ev.touches && ev.touches.length === 2) {
        pinchActive = true;
        state.isPinchingCalendar = true;
        startDist = Math.max(12, touchDist(ev.touches[0], ev.touches[1]));
        startZoom = state.appearance.calendarZoom || 1;
        startHourH = getHourHeightPx();
        const rect = scrollEl.getBoundingClientRect();
        anchorClientY = (ev.touches[0].clientY + ev.touches[1].clientY) * 0.5;
        anchorContentY = scrollEl.scrollTop + (anchorClientY - rect.top);
        if (!pinchMoveBound) {
          pinchMoveBound = true;
          scrollEl.addEventListener('touchmove', onPinchTouchMove, { passive: false });
        }
      }
    }, { passive: true });

    function finishPinch(ev) {
      if (!pinchActive) return;
      if (!ev.touches || ev.touches.length < 2) {
        pinchActive = false;
        state.isPinchingCalendar = false;
        if (pinchMoveBound) {
          pinchMoveBound = false;
          scrollEl.removeEventListener('touchmove', onPinchTouchMove);
        }
        Storage.savePrefs({ calendarZoom: state.appearance.calendarZoom });
      }
    }

    scrollEl.addEventListener('touchend', finishPinch, { passive: true });
    scrollEl.addEventListener('touchcancel', finishPinch, { passive: true });
  }

  function updateNowIndicator() {
    const line = document.getElementById('nowIndicatorLine');
    const badge = document.getElementById('nowTimeBadge');
    if (!line && !badge) return;

    const now = new Date();
    const minutes = now.getHours() * 60 + now.getMinutes();
    const hours = minutes / 60;
    const topCss = 'calc(var(--hour-height) * ' + hours + ')';

    if (line) {
      line.style.top = topCss;
    }
    if (badge) {
      badge.style.top = topCss;
      badge.textContent = pad2(now.getHours()) + ':' + pad2(now.getMinutes());
    }
  }

  // ==================== ТРЕКЕР ПРИВЫЧЕК ====================

  /**
   * Подсчёт текущей серии привычки с учётом выбранных дней недели:
   * незапланированные дни отдыха не прерывают серию.
   */
  function calculateHabitStreak(habit) {
    const completions = habit.completions || {};
    const nowDay = stripTime(new Date());
    const todayKey = toDateKey(nowDay);

    let streak = 0;
    let cursor = nowDay;

    // Если сегодня запланированный день и ещё не отмечен, проверяем со вчерашнего дня
    if (habitScheduledOnDate(habit, nowDay) && !completions[todayKey]) {
      cursor = addDays(nowDay, -1);
    }

    for (let step = 0; step < 3650; step++) {
      const key = toDateKey(cursor);
      const scheduled = habitScheduledOnDate(habit, cursor);

      if (completions[key]) {
        streak++;
      } else if (scheduled) {
        break;
      }
      cursor = addDays(cursor, -1);
    }

    return streak;
  }

  function renderHabits() {
    const habits = Storage.getHabits();
    const weekDays = [];
    for (let i = 0; i < 7; i++) {
      weekDays.push(addDays(state.habitsWeekStart, i));
    }

    const nowDate = stripTime(new Date());
    const todayKey = toDateKey(nowDate);
    const currentWeekMonday = startOfWeekMonday(nowDate);
    const isCurrentWeek = isSameDay(state.habitsWeekStart, currentWeekMonday);

    dom.habitsWeekLabel.textContent = formatRangeHeading(weekDays[0], weekDays[6]) +
      (isCurrentWeek ? ' · Текущая неделя' : '');

    // Общая статистика с учётом расписания дней недели
    let todayScheduledCount = 0;
    let todayDoneCount = 0;
    let totalWeekDone = 0;
    let totalWeekScheduled = 0;
    let bestStreak = 0;

    habits.forEach(function (habit) {
      const comp = habit.completions || {};
      if (habitScheduledOnDate(habit, nowDate)) {
        todayScheduledCount++;
        if (comp[todayKey]) todayDoneCount++;
      }

      weekDays.forEach(function (d) {
        const dKey = toDateKey(d);
        if (habitScheduledOnDate(habit, d)) {
          totalWeekScheduled++;
          if (comp[dKey]) totalWeekDone++;
        }
      });

      const st = calculateHabitStreak(habit);
      if (st > bestStreak) bestStreak = st;
    });

    const avgWeekPct = totalWeekScheduled > 0
      ? Math.round((totalWeekDone / totalWeekScheduled) * 100)
      : 0;

    dom.habitsStatToday.textContent = todayDoneCount + ' / ' + todayScheduledCount;
    dom.habitsStatWeek.textContent = avgWeekPct + '%';
    dom.habitsStatStreak.textContent = bestStreak + ' ' + pluralize(bestStreak, ['день', 'дня', 'дней']);

    dom.habitsList.innerHTML = '';

    if (habits.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state glass-panel';
      empty.innerHTML =
        '<div class="empty-state-icon">✨</div>' +
        '<h3>Пока нет привычек</h3>' +
        '<p>Добавьте первую привычку, выберите нужные дни недели и отслеживайте её прямо в календаре и по месяцам.</p>';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-primary';
      btn.textContent = '+ Добавить привычку';
      btn.addEventListener('click', function () {
        openHabitModal(null);
      });
      empty.appendChild(btn);
      dom.habitsList.appendChild(empty);
      return;
    }

    habits.forEach(function (habit, habitIdx) {
      const comp = habit.completions || {};
      const streak = calculateHabitStreak(habit);
      const scheduledInWeek = weekDays.filter(function (d) { return habitScheduledOnDate(habit, d); });
      const doneInWeek = scheduledInWeek.filter(function (d) { return Boolean(comp[toDateKey(d)]); }).length;
      const denom = scheduledInWeek.length || 7;
      const weekPct = Math.round((doneInWeek / denom) * 100);
      const doneToday = Boolean(comp[todayKey]);

      const card = document.createElement('article');
      card.className = 'habit-card glass-panel' + (state.lastCreatedId === habit.id ? ' just-created' : '');
      card.style.setProperty('--habit-color', getColorCss(habit.color));
      card.style.setProperty('--stagger-i', String(Math.min(habitIdx, 6)));

      const topRow = document.createElement('div');
      topRow.className = 'habit-card-top';

      const identity = document.createElement('div');
      identity.className = 'habit-identity';

      const emojiBadge = document.createElement('div');
      emojiBadge.className = 'habit-emoji-badge';
      emojiBadge.textContent = habit.emoji || '✨';

      const info = document.createElement('div');
      info.className = 'habit-info';

      const nameEl = document.createElement('h3');
      nameEl.className = 'habit-name';
      nameEl.textContent = habit.name;

      const metrics = document.createElement('div');
      metrics.className = 'habit-metrics';

      const streakChip = document.createElement('span');
      streakChip.className = 'metric-chip metric-chip-streak';
      streakChip.textContent = '🔥 Серия: ' + streak + ' ' + pluralize(streak, ['день', 'дня', 'дней']);

      const pctChip = document.createElement('span');
      pctChip.className = 'metric-chip metric-chip-pct';
      pctChip.textContent = 'За неделю: ' + weekPct + '% (' + doneInWeek + '/' + denom + ')';

      const scheduleChip = document.createElement('span');
      scheduleChip.className = 'metric-chip';
      scheduleChip.textContent = formatHabitSchedule(habit.daysOfWeek);

      metrics.appendChild(streakChip);
      metrics.appendChild(pctChip);
      metrics.appendChild(scheduleChip);

      info.appendChild(nameEl);
      info.appendChild(metrics);

      identity.appendChild(emojiBadge);
      identity.appendChild(info);

      // Кнопки управления привычкой
      const actions = document.createElement('div');
      actions.className = 'habit-actions';

      const todayBtn = document.createElement('button');
      todayBtn.type = 'button';
      todayBtn.className = 'habit-today-btn' + (doneToday ? ' done' : '');
      todayBtn.innerHTML = (doneToday ? CHECK_SVG : '') + '<span>Сегодня</span>';
      todayBtn.title = doneToday ? 'Снять отметку за сегодня' : 'Отметить выполнение за сегодня';
      todayBtn.addEventListener('click', function () {
        toggleHabitWithSound(habit, todayKey);
        renderAll();
      });

      const monthBtn = document.createElement('button');
      monthBtn.type = 'button';
      monthBtn.className = 'habit-month-btn';
      monthBtn.innerHTML = CALENDAR_ICON_SVG + '<span>Месяц</span>';
      monthBtn.title = 'Календарь привычки за месяц';
      monthBtn.addEventListener('click', function () {
        openHabitMonthModal(habit.id, new Date());
      });

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'icon-btn';
      editBtn.title = 'Редактировать привычку';
      editBtn.setAttribute('aria-label', 'Редактировать привычку');
      editBtn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>';
      editBtn.addEventListener('click', function () {
        openHabitModal(habit);
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'icon-btn';
      delBtn.title = 'Удалить привычку';
      delBtn.setAttribute('aria-label', 'Удалить привычку');
      delBtn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path></svg>';
      delBtn.addEventListener('click', function () {
        if (window.confirm('Удалить привычку «' + habit.name + '»?')) {
          Storage.deleteHabit(habit.id);
          renderAll();
          showToast('Привычка удалена');
        }
      });

      actions.appendChild(todayBtn);
      actions.appendChild(monthBtn);
      actions.appendChild(editBtn);
      actions.appendChild(delBtn);

      topRow.appendChild(identity);
      topRow.appendChild(actions);

      const bar = document.createElement('div');
      bar.className = 'habit-progress-bar';
      const fill = document.createElement('div');
      fill.className = 'habit-progress-fill';
      fill.style.width = weekPct + '%';
      bar.appendChild(fill);

      // Сетка 7 дней недели (Пн–Вс)
      const weekGrid = document.createElement('div');
      weekGrid.className = 'habit-week-grid';

      weekDays.forEach(function (d, idx) {
        const dKey = toDateKey(d);
        const isChecked = Boolean(comp[dKey]);
        const isTodayCell = dKey === todayKey;
        const isScheduled = habitScheduledOnDate(habit, d);
        const justChecked = state.lastCompletedKey === ('habit:' + habit.id + ':' + dKey);

        const dayBtn = document.createElement('button');
        dayBtn.type = 'button';
        dayBtn.className = 'habit-day-btn' +
          (isChecked ? ' checked' : '') +
          (justChecked ? ' just-checked' : '') +
          (isTodayCell ? ' today' : '') +
          (!isScheduled ? ' off-day' : '');
        dayBtn.setAttribute('aria-pressed', String(isChecked));
        dayBtn.title = WEEKDAYS_FULL[idx] + ', ' + d.getDate() + ' ' + MONTHS_GEN[d.getMonth()] +
          (isScheduled ? '' : ' (не запланирован)');

        dayBtn.innerHTML =
          '<span class="habit-day-wd">' + WEEKDAYS_SHORT[idx] + '</span>' +
          '<span class="habit-day-num">' + d.getDate() + '</span>' +
          '<span class="habit-day-circle">' + CHECK_SVG + '</span>';

        dayBtn.addEventListener('click', function () {
          toggleHabitWithSound(habit, dKey);
          renderAll();
        });

        weekGrid.appendChild(dayBtn);
      });

      card.appendChild(topRow);
      card.appendChild(bar);
      card.appendChild(weekGrid);
      dom.habitsList.appendChild(card);
    });
  }

  // ==================== МОДАЛЬНОЕ ОКНО: ПРИВЫЧКА ЗА МЕСЯЦ ====================

  function openHabitMonthModal(habitId, referenceDate) {
    const habit = Storage.getHabitById(habitId);
    if (!habit) return;
    const ref = referenceDate ? stripTime(referenceDate) : stripTime(new Date());
    state.habitMonthModalId = habitId;
    state.habitMonthDate = new Date(ref.getFullYear(), ref.getMonth(), 1, 12, 0, 0);
    renderHabitMonthModal();
    showModalBackdrop(dom.habitMonthModalBackdrop);
  }

  function closeHabitMonthModal() {
    hideModalBackdrop(dom.habitMonthModalBackdrop, function () {
      state.habitMonthModalId = null;
    });
  }

  function renderHabitMonthModal() {
    if (!state.habitMonthModalId) return;
    const habit = Storage.getHabitById(state.habitMonthModalId);
    if (!habit) {
      closeHabitMonthModal();
      return;
    }

    const colorCss = getColorCss(habit.color);
    const modalEl = dom.habitMonthModalBackdrop.querySelector('.modal-habit-month');
    modalEl.style.setProperty('--habit-color', colorCss);

    dom.habitMonthEmoji.textContent = habit.emoji || '✨';
    dom.habitMonthName.textContent = habit.name;
    dom.habitMonthSchedule.textContent = formatHabitSchedule(habit.daysOfWeek);

    const year = state.habitMonthDate.getFullYear();
    const month = state.habitMonthDate.getMonth();
    dom.habitMonthTitle.textContent = capitalize(MONTHS_NOM[month]) + ' ' + year;

    const firstOfMonth = new Date(year, month, 1, 12, 0, 0);
    const lastOfMonth = new Date(year, month + 1, 0, 12, 0, 0);
    const startGrid = startOfWeekMonday(firstOfMonth);
    const endGrid = addDays(startOfWeekMonday(lastOfMonth), 6);
    const totalCells = Math.round((endGrid - startGrid) / 86400000) + 1;

    const todayKey = getTodayKey();
    const comp = habit.completions || {};

    // Статистика за отображаемый месяц
    let scheduledInMonth = 0;
    let completedInMonth = 0;
    const daysInMonth = lastOfMonth.getDate();

    for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
      const d = new Date(year, month, dayNum, 12, 0, 0);
      const key = toDateKey(d);
      const isSched = habitScheduledOnDate(habit, d);
      if (isSched) scheduledInMonth++;
      if (comp[key]) completedInMonth++;
    }

    const pct = scheduledInMonth > 0
      ? Math.min(100, Math.round((completedInMonth / scheduledInMonth) * 100))
      : 0;
    const streak = calculateHabitStreak(habit);

    dom.habitMonthStatDone.textContent = completedInMonth + ' / ' + scheduledInMonth;
    dom.habitMonthStatPct.textContent = pct + '%';
    dom.habitMonthStatStreak.textContent = streak + ' ' + pluralize(streak, ['день', 'дня', 'дней']);

    const frag = document.createDocumentFragment();
    for (let i = 0; i < totalCells; i++) {
      const cellDate = addDays(startGrid, i);
      const key = toDateKey(cellDate);
      const inMonth = cellDate.getMonth() === month;
      const isScheduled = habitScheduledOnDate(habit, cellDate);
      const isDone = Boolean(comp[key]);
      const isTodayCell = key === todayKey;
      const justChecked = state.lastCompletedKey === ('habit:' + habit.id + ':' + key);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'habit-month-cell' +
        (!inMonth ? ' outside' : '') +
        (isScheduled ? ' scheduled' : '') +
        (isDone ? ' completed' : '') +
        (justChecked ? ' just-checked' : '') +
        (isTodayCell ? ' today' : '');
      btn.setAttribute('aria-pressed', String(isDone));
      btn.title = formatFullDay(cellDate) + (isDone ? ' · Выполнено' : (isScheduled ? ' · Запланировано' : ' · День отдыха'));

      btn.innerHTML = '<span>' + cellDate.getDate() + '</span>' +
        (isDone ? '<span class="habit-month-check">' + CHECK_SVG + '</span>' : '');

      btn.addEventListener('click', function () {
        toggleHabitWithSound(habit, key);
        renderAll();
        renderHabitMonthModal();
      });

      frag.appendChild(btn);
    }

    dom.habitMonthGrid.innerHTML = '';
    dom.habitMonthGrid.appendChild(frag);
  }

  // ==================== МОДАЛЬНОЕ ОКНО: ЗАДАЧА ====================

  function renderTaskRepeatControls() {
    const rep = state.taskRepeat;
    setGlassDropdownValue(
      dom.taskRepeatDropdown,
      dom.taskRepeatInput,
      dom.taskRepeatText,
      dom.taskRepeatMenu,
      rep.mode
    );

    const hasRepeat = rep.mode !== 'none';
    if (rep.mode === 'weekly' && (!Array.isArray(rep.days) || rep.days.length === 0)) {
      const baseDateStr = (dom.taskDateInput && dom.taskDateInput.value) || getTodayKey();
      rep.days = [getWeekdayIndexMon(parseDateKey(baseDateStr))];
    }
    if (dom.taskRepeatAdvanced) dom.taskRepeatAdvanced.hidden = !hasRepeat;
    if (dom.taskRepeatWeeklyWrap) dom.taskRepeatWeeklyWrap.hidden = rep.mode !== 'weekly';

    if (dom.taskRepeatDaysPicker) {
      dom.taskRepeatDaysPicker.querySelectorAll('[data-repeat-day]').forEach(function (btn) {
        const dIdx = Number(btn.getAttribute('data-repeat-day'));
        const active = rep.days.includes(dIdx);
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
    }

    if (dom.taskRepeatIntervalVal) {
      dom.taskRepeatIntervalVal.textContent = rep.interval <= 1
        ? 'Каждую неделю'
        : ('Каждые ' + rep.interval + ' ' + pluralize(rep.interval, ['неделю', 'недели', 'недель']));
    }
    if (dom.taskRepeatIntervalDec) dom.taskRepeatIntervalDec.disabled = rep.interval <= 1;
    if (dom.taskRepeatIntervalInc) dom.taskRepeatIntervalInc.disabled = rep.interval >= 12;

    if (dom.taskRepeatEndMode) {
      dom.taskRepeatEndMode.querySelectorAll('[data-end-mode]').forEach(function (btn) {
        const active = btn.getAttribute('data-end-mode') === rep.endMode;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-checked', String(active));
      });
    }

    const showEndPicker = hasRepeat && rep.endMode === 'until';
    if (dom.taskRepeatEndDateWrap) dom.taskRepeatEndDateWrap.hidden = !showEndPicker;
    if (showEndPicker && dom.taskRepeatEndDateInput && dom.taskRepeatEndDateText) {
      if (!rep.endDate) {
        const baseDate = dom.taskDateInput.value ? parseDateKey(dom.taskDateInput.value) : stripTime(new Date());
        rep.endDate = toDateKey(addDays(baseDate, 28));
      }
      setPickerDateValue(dom.taskRepeatEndDateInput, dom.taskRepeatEndDateText, rep.endDate);
    }

    if (dom.taskRepeatSummary && hasRepeat) {
      const previewTask = {
        date: dom.taskDateInput.value || getTodayKey(),
        repeat: rep.mode,
        repeatDays: rep.mode === 'weekly' ? rep.days : null,
        repeatInterval: rep.mode === 'weekly' ? rep.interval : 1,
        repeatEndDate: rep.endMode === 'until' ? rep.endDate : null
      };
      dom.taskRepeatSummary.textContent = formatTaskRepeatLabel(previewTask);
    }
  }

  function openTaskModal(options) {
    const opts = options || {};
    const task = opts.task || null;
    dom.taskFormError.hidden = true;
    dom.taskFormError.textContent = '';

    if (task) {
      const occDate = opts.occurrenceDate || task.date;
      const isDone = isTaskCompletedOnDate(task, occDate);

      dom.taskModalTitle.textContent = 'Редактировать задачу';
      dom.taskIdInput.value = task.id;
      dom.taskOccurrenceDateInput.value = occDate;
      dom.taskTitleInput.value = task.title;
      setPickerDateValue(dom.taskDateInput, dom.taskDateTriggerText, task.date);

      const taskRep = task.repeat || 'none';
      const defaultWd = getWeekdayIndexMon(parseDateKey(task.date));
      const hasCustomDays = Array.isArray(task.repeatDays) && task.repeatDays.length > 0;
      state.taskRepeat = {
        mode: taskRep,
        days: hasCustomDays ? task.repeatDays.slice() : [defaultWd],
        interval: Math.max(1, Math.min(12, Math.round(Number(task.repeatInterval) || 1))),
        endMode: task.repeatEndDate ? 'until' : 'forever',
        endDate: task.repeatEndDate || '',
        daysTouched: taskRep === 'weekly' && hasCustomDays
      };

      state.selectedTaskPriority = task.priority || 'medium';
      dom.taskHasTimeInput.checked = Boolean(task.hasTime);
      dom.taskTimeFields.hidden = !task.hasTime;
      setPickerTimeValue(dom.taskStartTimeInput, dom.taskStartTimeText, task.startTime || '10:00');
      setPickerTimeValue(dom.taskEndTimeInput, dom.taskEndTimeText, task.endTime || '11:00');
      setGlassDropdownValue(
        dom.taskReminderDropdown,
        dom.taskReminderInput,
        dom.taskReminderText,
        dom.taskReminderMenu,
        task.reminder || 'none'
      );
      state.selectedTaskColor = task.color || 'blue';
      state.editingSubtasks = Array.isArray(task.subtasks)
        ? task.subtasks.map(function (st) {
          return { id: st.id || makeSubtaskLocalId(), title: st.title, completed: Boolean(st.completed) };
        })
        : [];
      dom.taskCompletedGroup.hidden = false;
      dom.taskCompletedInput.checked = isDone;
      dom.taskCompletedLabel.textContent = (task.repeat && task.repeat !== 'none')
        ? 'Выполнена за ' + formatShortDate(parseDateKey(occDate))
        : 'Задача выполнена';
      dom.taskDeleteBtn.hidden = false;
    } else {
      const defaultDate = opts.date || toDateKey(state.currentDate);
      const hasTime = Boolean(opts.hasTime);
      const now = new Date();
      const nextHour = Math.min(22, now.getHours() + 1);
      const defaultStart = opts.startTime || (pad2(nextHour) + ':00');
      const defaultEnd = opts.endTime || (pad2(Math.min(23, nextHour + 1)) + ':00');

      dom.taskModalTitle.textContent = 'Новая задача';
      dom.taskIdInput.value = '';
      dom.taskOccurrenceDateInput.value = defaultDate;
      dom.taskTitleInput.value = '';
      setPickerDateValue(dom.taskDateInput, dom.taskDateTriggerText, defaultDate);

      state.taskRepeat = {
        mode: 'none',
        days: [getWeekdayIndexMon(parseDateKey(defaultDate))],
        interval: 1,
        endMode: 'forever',
        endDate: '',
        daysTouched: false
      };

      state.selectedTaskPriority = 'medium';
      dom.taskHasTimeInput.checked = hasTime;
      dom.taskTimeFields.hidden = !hasTime;
      setPickerTimeValue(dom.taskStartTimeInput, dom.taskStartTimeText, defaultStart);
      setPickerTimeValue(dom.taskEndTimeInput, dom.taskEndTimeText, defaultEnd);
      const initialReminder = state.notifications.enabled
        ? state.notifications.defaultReminder
        : 'none';
      setGlassDropdownValue(
        dom.taskReminderDropdown,
        dom.taskReminderInput,
        dom.taskReminderText,
        dom.taskReminderMenu,
        initialReminder
      );
      state.selectedTaskColor = 'blue';
      state.editingSubtasks = [];
      dom.taskCompletedGroup.hidden = true;
      dom.taskCompletedInput.checked = false;
      dom.taskCompletedLabel.textContent = 'Задача выполнена';
      dom.taskDeleteBtn.hidden = true;
    }

    if (dom.taskSubtaskInput) {
      dom.taskSubtaskInput.value = '';
    }
    renderTaskRepeatControls();
    renderTaskSubtasksEditor();
    renderPriorityButtons();

    function handleTaskColorSelect(colorId) {
      state.selectedTaskColor = colorId;
      renderColorPicker(dom.taskColorPicker, state.selectedTaskColor, handleTaskColorSelect);
    }
    renderColorPicker(dom.taskColorPicker, state.selectedTaskColor, handleTaskColorSelect);

    showModalBackdrop(dom.taskModalBackdrop);
    setTimeout(function () {
      dom.taskTitleInput.focus();
    }, 45);
  }

  function closeTaskModal() {
    closeAllGlassDropdowns();
    hideModalBackdrop(dom.taskModalBackdrop);
  }

  function handleTaskFormSubmit(ev) {
    ev.preventDefault();
    const title = dom.taskTitleInput.value.trim();
    const date = dom.taskDateInput.value;
    const repeat = (dom.taskRepeatInput && dom.taskRepeatInput.value) || 'none';
    const hasTime = dom.taskHasTimeInput.checked;

    if (!title) {
      dom.taskFormError.textContent = 'Введите название задачи.';
      dom.taskFormError.hidden = false;
      dom.taskTitleInput.focus();
      return;
    }

    if (!date) {
      dom.taskFormError.textContent = 'Выберите дату.';
      dom.taskFormError.hidden = false;
      return;
    }

    let repeatDays = null;
    let repeatInterval = 1;
    let repeatEndDate = null;

    if (repeat !== 'none') {
      if (repeat === 'weekly') {
        repeatDays = state.taskRepeat.days && state.taskRepeat.days.length > 0
          ? state.taskRepeat.days.slice()
          : [getWeekdayIndexMon(parseDateKey(date))];
        repeatInterval = Math.max(1, Math.min(12, Math.round(Number(state.taskRepeat.interval) || 1)));
      }
      if (state.taskRepeat.endMode === 'until') {
        repeatEndDate = (dom.taskRepeatEndDateInput && dom.taskRepeatEndDateInput.value) || state.taskRepeat.endDate || '';
        if (!repeatEndDate || repeatEndDate < date) {
          dom.taskFormError.textContent = 'Дата окончания повтора не может быть раньше даты начала задачи.';
          dom.taskFormError.hidden = false;
          return;
        }
      }
    }

    let startTime = null;
    let endTime = null;

    if (hasTime) {
      startTime = normalizeTimeString(dom.taskStartTimeInput.value);
      endTime = normalizeTimeString(dom.taskEndTimeInput.value);
      if (timeToMinutes(endTime) <= timeToMinutes(startTime)) {
        dom.taskFormError.textContent = 'Время окончания должно быть позже времени начала.';
        dom.taskFormError.hidden = false;
        return;
      }
    }

    const id = dom.taskIdInput.value || undefined;
    const occDate = dom.taskOccurrenceDateInput.value || date;
    const existing = id ? Storage.getTaskById(id) : null;
    const wasCompletedBefore = existing ? isTaskCompletedOnDate(existing, occDate) : false;

    // Если пользователь набрал текст новой подзадачи и сразу нажал «Сохранить», добавим её автоматически
    addSubtaskFromInput(false);

    const saved = Storage.saveTask({
      id: id,
      title: title,
      date: date,
      repeat: repeat,
      repeatDays: repeatDays,
      repeatInterval: repeatInterval,
      repeatEndDate: repeatEndDate,
      reminder: dom.taskReminderInput ? (dom.taskReminderInput.value || 'none') : 'none',
      priority: state.selectedTaskPriority,
      hasTime: hasTime,
      startTime: startTime,
      endTime: endTime,
      color: state.selectedTaskColor,
      subtasks: state.editingSubtasks.slice()
    });

    if (id) {
      const nextDone = dom.taskCompletedInput.checked;
      Storage.setTaskCompletedOnDate(saved.id, occDate, nextDone);
      if (!wasCompletedBefore && nextDone) {
        markJustCompleted('task:' + saved.id + ':' + occDate);
        playCompletionSound();
      }
    } else {
      markJustCreated(saved.id);
    }

    closeTaskModal();
    renderAll();

    if (state.openDayModalDate && !dom.dayModalBackdrop.hidden) {
      renderDayModalContent(state.openDayModalDate);
    }

    showToast(id ? 'Задача обновлена' : 'Задача добавлена');
  }

  // ==================== МОДАЛЬНОЕ ОКНО: ПРОСМОТР ДНЯ ====================

  function openDayModal(dateKey) {
    state.openDayModalDate = dateKey;
    renderDayModalContent(dateKey);
    showModalBackdrop(dom.dayModalBackdrop);
  }

  function renderDayModalContent(dateKey) {
    const date = parseDateKey(dateKey);
    const tasks = getExpandedTasksForDate(dateKey);
    const habits = getHabitsForDate(date);

    dom.dayModalTitle.textContent = formatFullDay(date);
    const parts = [tasks.length + ' ' + pluralize(tasks.length, ['задача', 'задачи', 'задач'])];
    if (habits.length > 0) {
      parts.push(habits.length + ' ' + pluralize(habits.length, ['привычка', 'привычки', 'привычек']));
    }
    dom.dayModalSubtitle.textContent = parts.join(' · ');

    dom.dayModalList.innerHTML = '';
    if (tasks.length === 0 && habits.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'day-modal-empty';
      empty.textContent = 'На этот день пока нет задач и привычек.';
      dom.dayModalList.appendChild(empty);
      return;
    }

    if (habits.length > 0) {
      const hLabel = document.createElement('div');
      hLabel.className = 'day-modal-section-label';
      hLabel.textContent = 'Привычки';
      dom.dayModalList.appendChild(hLabel);

      habits.forEach(function (habit) {
        const isDone = Boolean(habit.completions && habit.completions[dateKey]);
        const justChecked = state.lastCompletedKey === ('habit:' + habit.id + ':' + dateKey);
        const row = document.createElement('div');
        row.className = 'day-modal-habit' + (isDone ? ' completed' : '');
        row.style.setProperty('--habit-color', getColorCss(habit.color));

        const checkBtn = document.createElement('button');
        checkBtn.type = 'button';
        checkBtn.className = 'task-check-btn task-check-btn-round' + (isDone ? ' checked' : '') + (justChecked ? ' just-checked' : '');
        checkBtn.innerHTML = CHECK_SVG;
        checkBtn.setAttribute('aria-label', isDone ? 'Снять выполнение привычки' : 'Отметить привычку выполненной');
        checkBtn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          toggleHabitWithSound(habit, dateKey);
          renderAll();
          renderDayModalContent(dateKey);
        });

        const emojiEl = document.createElement('span');
        emojiEl.className = 'cal-habit-emoji';
        emojiEl.style.fontSize = '17px';
        emojiEl.textContent = habit.emoji || '✨';

        const info = document.createElement('div');
        info.className = 'day-modal-item-info';

        const titleEl = document.createElement('span');
        titleEl.className = 'day-modal-item-title';
        titleEl.textContent = habit.name;

        const metaEl = document.createElement('span');
        metaEl.className = 'day-modal-item-meta';
        metaEl.textContent = 'Привычка · ' + formatHabitSchedule(habit.daysOfWeek);

        info.appendChild(titleEl);
        info.appendChild(metaEl);

        row.appendChild(checkBtn);
        row.appendChild(emojiEl);
        row.appendChild(info);

        row.addEventListener('click', function () {
          openHabitMonthModal(habit.id, date);
        });

        dom.dayModalList.appendChild(row);
      });
    }

    if (tasks.length > 0) {
      if (habits.length > 0) {
        const tLabel = document.createElement('div');
        tLabel.className = 'day-modal-section-label';
        tLabel.textContent = 'Задачи';
        dom.dayModalList.appendChild(tLabel);
      }

      tasks.forEach(function (task) {
        const statusInfo = getTaskStatusOnDate(task, dateKey);
        const isDone = isTaskCompletedOnDate(task, dateKey);
        const justChecked = state.lastCompletedKey === ('task:' + task.id + ':' + dateKey);
        const row = document.createElement('div');
        row.className = 'day-modal-item' +
          (isDone ? ' completed' : '') +
          (statusInfo.status === 'cancelled' ? ' is-cancelled' : '') +
          (statusInfo.status === 'rescheduled' ? ' is-rescheduled' : '');
        row.style.setProperty('--task-color', getColorCss(task.color));

        const leadCtrl = createTaskLeadControl(task, dateKey, statusInfo, isDone, justChecked, false, function () {
          renderDayModalContent(dateKey);
        });

        const info = document.createElement('div');
        info.className = 'day-modal-item-info';

        const titleEl = document.createElement('span');
        titleEl.className = 'day-modal-item-title';
        titleEl.textContent = task.title;

        const metaParts = [
          task.hasTime ? (task.startTime + ' – ' + task.endTime) : 'Весь день'
        ];
        if (task.priority && task.priority !== 'none') {
          metaParts.push(getPriorityLabel(task.priority) + ' приоритет');
        }
        const subProg = getSubtasksProgress(task);
        if (subProg) {
          metaParts.push('✓ ' + subProg.done + '/' + subProg.total);
        }
        if (task.reminder && task.reminder !== 'none') {
          metaParts.push('🔔 ' + getReminderLabel(task.reminder));
        }
        if (statusInfo.status === 'cancelled') {
          metaParts.push('✕ Отменилось');
        } else if (statusInfo.status === 'rescheduled') {
          metaParts.push('Перенесено ' + formatRescheduledLabel(statusInfo.rescheduledTo, dateKey));
        }
        if (task.repeat && task.repeat !== 'none') {
          metaParts.push('↻ ' + formatTaskRepeatLabel(task));
        }

        const metaEl = document.createElement('span');
        metaEl.className = 'day-modal-item-meta';
        metaEl.textContent = metaParts.join(' · ');

        info.appendChild(titleEl);
        info.appendChild(metaEl);

        row.appendChild(leadCtrl);
        row.appendChild(info);

        const dayPrioBadge = createPriorityBadge(task.priority, false);
        if (dayPrioBadge) {
          row.appendChild(dayPrioBadge);
        }

        bindTaskContextTrigger(row, task, dateKey);

        row.addEventListener('click', function () {
          if (isClickSuppressed()) return;
          openTaskModal({ task: task, occurrenceDate: dateKey });
        });

        dom.dayModalList.appendChild(row);
      });
    }
  }

  function closeDayModal() {
    hideModalBackdrop(dom.dayModalBackdrop, function () {
      state.openDayModalDate = null;
    });
  }

  // ==================== МОДАЛЬНОЕ ОКНО: ПРИВЫЧКА ====================

  function openHabitModal(habit) {
    dom.habitFormError.hidden = true;
    dom.habitFormError.textContent = '';

    if (habit) {
      dom.habitModalTitle.textContent = 'Редактировать привычку';
      dom.habitIdInput.value = habit.id;
      dom.habitNameInput.value = habit.name;
      state.selectedHabitDays = Array.isArray(habit.daysOfWeek) && habit.daysOfWeek.length > 0
        ? habit.daysOfWeek.slice()
        : [0, 1, 2, 3, 4, 5, 6];
      state.selectedHabitEmoji = habit.emoji || '✨';
      dom.habitCustomEmoji.value = state.selectedHabitEmoji;
      state.selectedHabitColor = habit.color || 'emerald';
      dom.habitDeleteBtn.hidden = false;
    } else {
      dom.habitModalTitle.textContent = 'Новая привычка';
      dom.habitIdInput.value = '';
      dom.habitNameInput.value = '';
      state.selectedHabitDays = [0, 1, 2, 3, 4, 5, 6];
      state.selectedHabitEmoji = '💧';
      dom.habitCustomEmoji.value = '💧';
      state.selectedHabitColor = 'emerald';
      dom.habitDeleteBtn.hidden = true;
    }

    renderHabitDaysPicker();
    renderEmojiGrid();
    function handleHabitColorSelect(colorId) {
      state.selectedHabitColor = colorId;
      renderColorPicker(dom.habitColorPicker, state.selectedHabitColor, handleHabitColorSelect);
    }
    renderColorPicker(dom.habitColorPicker, state.selectedHabitColor, handleHabitColorSelect);

    showModalBackdrop(dom.habitModalBackdrop);
    setTimeout(function () {
      dom.habitNameInput.focus();
    }, 45);
  }

  function closeHabitModal() {
    hideModalBackdrop(dom.habitModalBackdrop);
  }

  function handleHabitFormSubmit(ev) {
    ev.preventDefault();
    const name = dom.habitNameInput.value.trim();
    const emoji = (dom.habitCustomEmoji.value.trim() || state.selectedHabitEmoji || '✨');

    if (!name) {
      dom.habitFormError.textContent = 'Введите название привычки.';
      dom.habitFormError.hidden = false;
      dom.habitNameInput.focus();
      return;
    }

    if (!state.selectedHabitDays || state.selectedHabitDays.length === 0) {
      dom.habitFormError.textContent = 'Выберите хотя бы один день недели.';
      dom.habitFormError.hidden = false;
      return;
    }

    const id = dom.habitIdInput.value || undefined;
    const savedHabit = Storage.saveHabit({
      id: id,
      name: name,
      emoji: emoji,
      color: state.selectedHabitColor,
      daysOfWeek: state.selectedHabitDays.slice()
    });
    if (!id && savedHabit) {
      markJustCreated(savedHabit.id);
    }

    closeHabitModal();
    renderAll();
    showToast(id ? 'Привычка обновлена' : 'Привычка добавлена');
  }

  // ==================== РАЗДЕЛ «ФОКУС»: XP, 12 СВЕЧЕЙ, ПОЛКА СВЕТА, МИКШЕР ====================

  function getCandleTierById(candleId) {
    return CANDLE_TIERS.find(function (t) { return t.id === candleId; }) || CANDLE_TIERS[0];
  }

  function getActiveCandlePreset() {
    if (state.monetization.preview.active && state.monetization.preview.kind === 'candle' && state.monetization.preview.id) {
      return getCandleTierById(state.monetization.preview.id);
    }
    return getCandleTierById(state.focus.selectedCandleId || 'classic_wax');
  }

  function getFocusRankProgress(xpRaw) {
    const xp = Math.max(0, Math.round(Number(xpRaw) || 0));
    let current = FOCUS_RANKS[0];
    let next = FOCUS_RANKS[1] || null;
    for (let i = 0; i < FOCUS_RANKS.length; i++) {
      if (xp >= FOCUS_RANKS[i].minXp) {
        current = FOCUS_RANKS[i];
        next = FOCUS_RANKS[i + 1] || null;
      }
    }
    const pct = next
      ? Math.max(0, Math.min(100, Math.round(((xp - current.minXp) / (next.minXp - current.minXp)) * 100)))
      : 100;
    return { xp: xp, current: current, next: next, pct: pct };
  }

  function formatNumberSpaced(n) {
    return String(Math.max(0, Math.round(Number(n) || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }

  function formatRankThreshold(minXp) {
    const mins = Math.max(0, Math.round(Number(minXp) || 0));
    if (mins === 0) return '0 мин • Старт';
    const minsStr = formatNumberSpaced(mins) + ' мин';
    if (mins < 60) {
      const h = (mins / 60).toFixed(1).replace('.', ',');
      return minsStr + ' • ' + h + ' ч';
    }
    const hrs = mins / 60;
    const hrsStr = Number.isInteger(hrs)
      ? formatNumberSpaced(hrs)
      : hrs.toFixed(1).replace('.', ',');
    return minsStr + ' • ' + hrsStr + ' ч';
  }

  /**
   * 12 детализированных векторных SVG-эмблем уровней фокуса (viewBox 64×64,
   * с явным нарастанием величия, детализации и сияния от 1-го до 12-го ранга).
   */
  function buildRankIconSvg(rankId, uid, options) {
    const opts = options || {};
    const locked = Boolean(opts.locked);
    const rank = FOCUS_RANKS.find(function (r) { return r.id === rankId; }) || FOCUS_RANKS[0];
    const tier = rank.tier || 1;
    const g0 = locked ? '#c6d0e2' : rank.grad[0];
    const g1 = locked ? '#8490a8' : rank.grad[1];
    const g2 = locked ? '#4a5368' : rank.grad[2];
    const glowOp = locked ? '0.1' : (tier === 1 ? '0.36' : (tier === 2 ? '0.46' : (tier === 3 ? '0.56' : '0.68')));
    const hiOp = locked ? '0.35' : '0.96';

    // Нарастающее обрамление по тирам (1: чистое сияние -> 2: стеклянное кольцо -> 3: двойной герб -> 4: небесная астролябия)
    let auraFrame = '';
    if (tier === 2) {
      auraFrame =
        '<circle cx="32" cy="32" r="25.5" fill="rgba(255,255,255,0.035)" stroke="url(#' + uid + '-g)" stroke-width="1.2" opacity="' + (locked ? '0.28' : '0.56') + '"/>' +
        '<circle cx="32" cy="32" r="22.5" stroke="rgba(255,255,255,0.22)" stroke-width="0.7" opacity="' + (locked ? '0.16' : '0.45') + '"/>';
    } else if (tier === 3) {
      auraFrame =
        '<circle cx="32" cy="32" r="27" fill="rgba(255,255,255,0.04)" stroke="url(#' + uid + '-g)" stroke-width="1.4" opacity="' + (locked ? '0.3' : '0.72') + '"/>' +
        '<circle cx="32" cy="32" r="23.4" stroke="url(#' + uid + '-g)" stroke-width="0.9" stroke-dasharray="3.5 3" opacity="' + (locked ? '0.22' : '0.55') + '"/>' +
        '<polygon points="32,3.2 34.4,6.4 32,9.2 29.6,6.4" fill="' + g0 + '" opacity="' + (locked ? '0.3' : '0.88') + '"/>' +
        '<polygon points="32,54.8 34.4,57.6 32,60.8 29.6,57.6" fill="' + g1 + '" opacity="' + (locked ? '0.24' : '0.74') + '"/>';
    } else if (tier === 4) {
      auraFrame =
        '<circle cx="32" cy="32" r="28.2" fill="rgba(255,255,255,0.045)" stroke="url(#' + uid + '-g)" stroke-width="1.55" opacity="' + (locked ? '0.32' : '0.85') + '"/>' +
        '<circle cx="32" cy="32" r="24.5" stroke="' + g0 + '" stroke-width="0.85" stroke-dasharray="2 3.5" opacity="' + (locked ? '0.24' : '0.68') + '"/>' +
        '<path d="M32 2 L34.2 6.8 L32 8.8 L29.8 6.8 Z M32 62 L34.2 57.2 L32 55.2 L29.8 57.2 Z M2 32 L6.8 29.8 L8.8 32 L6.8 34.2 Z M62 32 L57.2 29.8 L55.2 32 L57.2 34.2 Z" fill="' + g0 + '" opacity="' + (locked ? '0.3' : '0.92') + '"/>';
    }

    let shape = '';
    switch (rank.id) {
      case 'spark':
        // 1. Искра — чистая изящная искра-звёздочка с нежной пылинкой света
        shape =
          '<path d="M32 14 C33.5 25, 39 30.5, 50 32 C39 33.5, 33.5 39, 32 50 C30.5 39, 25 33.5, 14 32 C25 30.5, 30.5 25, 32 14 Z" fill="url(#' + uid + '-g)" stroke="rgba(255,255,255,0.65)" stroke-width="0.9"/>' +
          '<path d="M32 21 C32.8 27.5, 36.5 31.2, 43 32 C36.5 32.8, 32.8 36.5, 32 43 C31.2 36.5, 27.5 32.8, 21 32 C27.5 31.2, 31.2 27.5, 32 21 Z" fill="#ffffff" opacity="' + hiOp + '"/>' +
          '<circle cx="44" cy="20" r="1.9" fill="' + g0 + '" opacity="0.82"/>';
        break;

      case 'ember':
        // 2. Уголёк — тлеющий гранёный кристалл-уголёк с огненными прожилками и искрами
        shape =
          '<polygon points="32,12 49,23 44.5,45.5 32,53 19.5,45.5 15,23" fill="url(#' + uid + '-g)" stroke="rgba(255,255,255,0.4)" stroke-width="1.1"/>' +
          '<polygon points="32,12 49,23 32,30 15,23" fill="rgba(255,255,255,0.24)"/>' +
          '<polygon points="32,30 49,23 44.5,45.5 32,53" fill="rgba(0,0,0,0.18)"/>' +
          '<path d="M23 32 L32 28.5 L40.5 34.5 M32 28.5 L31.2 44.5 M27 40 L31.5 37.5" stroke="' + g0 + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" opacity="' + hiOp + '"/>' +
          '<circle cx="23" cy="14" r="1.6" fill="' + g0 + '" opacity="0.8"/>' +
          '<circle cx="45" cy="15" r="1.3" fill="' + g1 + '" opacity="0.72"/>';
        break;

      case 'flame':
        // 3. Огонёк — скульптурное двухслойное пламя с тёплым ядром
        shape =
          '<path d="M33.2 10.5 C43.5 22.5, 48.5 33, 45.2 43.2 C42.6 50.6, 37.6 54, 32 54 C23.2 54, 17.5 47.6, 18.4 39 C19.2 31.4, 24.4 25.6, 26.2 21 C27.2 24.4, 29.2 26.2, 30.8 26.4 C28.6 20.4, 30.2 14.8, 33.2 10.5 Z" fill="url(#' + uid + '-g)" stroke="rgba(255,255,255,0.45)" stroke-width="1"/>' +
          '<path d="M32 28 C37.8 35.4, 38.6 43.8, 32 49.2 C25.4 43.8, 26.2 35.4, 32 28 Z" fill="' + g0 + '" opacity="' + hiOp + '"/>' +
          '<path d="M32 37 C34.6 40.8, 34.8 45.4, 32 47.6 C29.2 45.4, 29.4 40.8, 32 37 Z" fill="#ffffff" opacity="' + hiOp + '"/>';
        break;

      case 'luminary':
        // 4. Светоч — сияющая свеча с лучами света в тонкой стеклянной оправе
        shape =
          '<path d="M32 10.5 C36.8 16.5, 37.2 22.4, 32 26 C26.8 22.4, 27.2 16.5, 32 10.5 Z" fill="url(#' + uid + '-g)"/>' +
          '<path d="M32 16 C34 19, 34.2 22.2, 32 24.2 C29.8 22.2, 30 19, 32 16 Z" fill="#ffffff" opacity="' + hiOp + '"/>' +
          '<line x1="32" y1="26" x2="32" y2="29.5" stroke="rgba(255,255,255,0.75)" stroke-width="1.6" stroke-linecap="round"/>' +
          '<rect x="23.5" y="29.5" width="17" height="20.5" rx="4.2" fill="url(#' + uid + '-g)" fill-opacity="0.88" stroke="rgba(255,255,255,0.52)" stroke-width="1.1"/>' +
          '<path d="M26 31.5 C26 36, 28 39, 29.2 39 C30.4 39, 30.4 35, 30.8 31.5 Z" fill="#ffffff" opacity="0.52"/>' +
          '<ellipse cx="32" cy="50.5" rx="13.5" ry="3" fill="rgba(255,255,255,0.28)" stroke="rgba(255,255,255,0.45)" stroke-width="0.9"/>' +
          '<path d="M18.5 20.5 L13.5 18.2 M45.5 20.5 L50.5 18.2 M21 13.5 L17.5 10 M43 13.5 L46.5 10" stroke="' + g0 + '" stroke-width="1.5" stroke-linecap="round" opacity="' + (locked ? '0.3' : '0.86') + '"/>';
        break;

      case 'keeper':
        // 5. Хранитель света — гранёный хрустальный щит с пылающим сердцем внутри
        shape =
          '<path d="M32 10.5 L49.5 17.5 V32.2 C49.5 43.2, 42 50.6, 32 54.8 C22 50.6, 14.5 43.2, 14.5 32.2 V17.5 Z" fill="url(#' + uid + '-g)" fill-opacity="0.24" stroke="url(#' + uid + '-g)" stroke-width="2" stroke-linejoin="round"/>' +
          '<path d="M32 10.5 L49.5 17.5 V32.2 C49.5 43.2, 42 50.6, 32 54.8 Z" fill="rgba(255,255,255,0.08)"/>' +
          '<path d="M32 15.2 L45.2 20.6 V32 C45.2 40.4, 39.4 46.2, 32 49.6 C24.6 46.2, 18.8 40.4, 18.8 32 V20.6 Z" stroke="rgba(255,255,255,0.34)" stroke-width="0.9"/>' +
          '<path d="M32 20.5 C38.2 27.6, 38.8 36.2, 32 42.2 C25.2 36.2, 25.8 27.6, 32 20.5 Z" fill="url(#' + uid + '-g)"/>' +
          '<path d="M32 28.5 C35 32.2, 35.2 37.2, 32 40 C28.8 37.2, 29 32.2, 32 28.5 Z" fill="#ffffff" opacity="' + hiOp + '"/>';
        break;

      case 'lantern':
        // 6. Фонарь — архитектурный стеклянный фонарь с куполом и 6 лучами света
        shape =
          '<path d="M27 14.5 C27 10.8, 37 10.8, 37 14.5" stroke="' + g0 + '" stroke-width="1.8" stroke-linecap="round"/>' +
          '<path d="M21 20 L32 13.8 L43 20 Z" fill="url(#' + uid + '-g)" stroke="rgba(255,255,255,0.5)" stroke-width="0.9"/>' +
          '<path d="M22.5 20 H41.5 L44.2 45.2 H19.8 Z" fill="url(#' + uid + '-g)" fill-opacity="0.22" stroke="url(#' + uid + '-g)" stroke-width="1.8" stroke-linejoin="round"/>' +
          '<line x1="27.5" y1="20.5" x2="26.5" y2="45" stroke="rgba(255,255,255,0.34)" stroke-width="1"/>' +
          '<line x1="36.5" y1="20.5" x2="37.5" y2="45" stroke="rgba(255,255,255,0.34)" stroke-width="1"/>' +
          '<rect x="18.5" y="45.2" width="27" height="4.8" rx="2.4" fill="url(#' + uid + '-g)"/>' +
          '<circle cx="32" cy="32.5" r="7.5" fill="url(#' + uid + '-bg)"/>' +
          '<path d="M32 24.5 C36 29.5, 36.2 35.5, 32 39 C27.8 35.5, 28 29.5, 32 24.5 Z" fill="' + g0 + '"/>' +
          '<circle cx="32" cy="33" r="2.6" fill="#ffffff" opacity="' + hiOp + '"/>' +
          '<path d="M11 32.5 H16.5 M47.5 32.5 H53 M13 23.5 L18 26.2 M51 23.5 L46 26.2 M13 41.5 L18 38.8 M51 41.5 L46 38.8" stroke="' + g0 + '" stroke-width="1.5" stroke-linecap="round" opacity="' + (locked ? '0.28' : '0.88') + '"/>';
        break;

      case 'torch':
        // 7. Факел — триумфальный олимпийский факел с крылатой чашей и мощным пламенем
        shape =
          '<path d="M24 22 C20 26.5, 21.5 33, 27 34.5 M40 22 C44 26.5, 42.5 33, 37 34.5" stroke="' + g1 + '" stroke-width="1.7" stroke-linecap="round" opacity="0.72"/>' +
          '<path d="M32 9 C40.5 14.8, 43.8 22, 41 29.5 C38.8 33.4, 35.4 34.8, 32 34.8 C25.6 34.8, 21.8 29.8, 23.6 22.4 C24.8 18, 28.4 14.4, 32 9 Z" fill="url(#' + uid + '-g)" stroke="rgba(255,255,255,0.45)" stroke-width="0.9"/>' +
          '<path d="M32 17.5 C36.2 22.4, 36.8 28.5, 32 32.5 C27.2 28.5, 27.8 22.4, 32 17.5 Z" fill="' + g0 + '" opacity="' + hiOp + '"/>' +
          '<path d="M32 23.5 C34 26.4, 34.2 29.8, 32 31.4 C29.8 29.8, 30 26.4, 32 23.5 Z" fill="#ffffff" opacity="' + hiOp + '"/>' +
          '<path d="M20.5 34.2 H43.5 L38.6 41.6 H25.4 Z" fill="url(#' + uid + '-g)" stroke="rgba(255,255,255,0.55)" stroke-width="1.1"/>' +
          '<rect x="24.5" y="41.4" width="15" height="2.8" rx="1.4" fill="#ffffff" opacity="0.58"/>' +
          '<path d="M27.2 44.2 H36.8 L34.6 55.5 H29.4 Z" fill="url(#' + uid + '-g)" fill-opacity="0.9" stroke="rgba(255,255,255,0.4)" stroke-width="0.9"/>' +
          '<line x1="32" y1="45" x2="32" y2="54.5" stroke="rgba(255,255,255,0.45)" stroke-width="1.1"/>';
        break;

      case 'beacon':
        // 8. Маяк — кристальная башня маяка с широкими расходящимися лучами света
        shape =
          '<polygon points="32,21 6.5,12.5 6.5,29.5" fill="url(#' + uid + '-g)" opacity="' + (locked ? '0.14' : '0.38') + '"/>' +
          '<polygon points="32,21 57.5,12.5 57.5,29.5" fill="url(#' + uid + '-g)" opacity="' + (locked ? '0.14' : '0.38') + '"/>' +
          '<path d="M26 28.5 H38 L42 52.5 H22 Z" fill="url(#' + uid + '-g)" fill-opacity="0.86" stroke="rgba(255,255,255,0.52)" stroke-width="1.1"/>' +
          '<path d="M24.6 36.5 H39.4 M23.3 44.5 H40.7" stroke="rgba(255,255,255,0.36)" stroke-width="1.4"/>' +
          '<rect x="24.5" y="18.2" width="15" height="10.2" rx="2" fill="' + g0 + '" stroke="url(#' + uid + '-g)" stroke-width="1.4"/>' +
          '<circle cx="32" cy="23.2" r="3.4" fill="#ffffff" opacity="' + hiOp + '"/>' +
          '<path d="M23.5 18.2 L32 11 L40.5 18.2 Z" fill="url(#' + uid + '-g)" stroke="rgba(255,255,255,0.55)" stroke-width="0.9"/>' +
          '<path d="M16 53.2 C22 50.8, 28 55.2, 32 53.2 C36 51.2, 42 55.2, 48 53.2" stroke="' + g0 + '" stroke-width="1.8" stroke-linecap="round" opacity="0.78"/>';
        break;

      case 'star':
        // 9. Звезда — царственная 8-лучевая гранёная звезда с ореолом и звёздной россыпью
        shape =
          '<circle cx="32" cy="32" r="17.5" stroke="' + g0 + '" stroke-width="1.1" stroke-dasharray="2.5 3.5" opacity="' + (locked ? '0.26' : '0.68') + '"/>' +
          '<path d="M32 15.5 L35.2 28.8 L48.5 32 L35.2 35.2 L32 48.5 L28.8 35.2 L15.5 32 L28.8 28.8 Z" transform="rotate(45 32 32)" fill="url(#' + uid + '-g)" opacity="0.62"/>' +
          '<path d="M32 8.5 L37.2 26.8 L55.5 32 L37.2 37.2 L32 55.5 L26.8 37.2 L8.5 32 L26.8 26.8 Z" fill="url(#' + uid + '-g)" stroke="rgba(255,255,255,0.68)" stroke-width="1"/>' +
          '<path d="M32 8.5 L37.2 26.8 L32 32 Z M55.5 32 L37.2 37.2 L32 32 Z M32 55.5 L26.8 37.2 L32 32 Z M8.5 32 L26.8 26.8 L32 32 Z" fill="rgba(255,255,255,0.34)"/>' +
          '<circle cx="32" cy="32" r="5" fill="#ffffff" opacity="' + hiOp + '"/>' +
          '<circle cx="17" cy="17" r="1.7" fill="' + g0 + '"/>' +
          '<circle cx="48" cy="18" r="1.4" fill="' + g0 + '"/>' +
          '<circle cx="46" cy="48" r="1.7" fill="' + g1 + '"/>';
        break;

      case 'pulsar':
        // 10. Пульсар — нейтронное ядро с двумя скрещёнными энергетическими орбитами и полярными лучами
        shape =
          '<line x1="32" y1="6.5" x2="32" y2="57.5" stroke="url(#' + uid + '-g)" stroke-width="2" stroke-linecap="round" opacity="' + (locked ? '0.28' : '0.74') + '"/>' +
          '<ellipse cx="32" cy="32" rx="23.5" ry="9" transform="rotate(-30 32 32)" stroke="url(#' + uid + '-g)" stroke-width="2.1" fill="none" opacity="0.92"/>' +
          '<ellipse cx="32" cy="32" rx="23.5" ry="9" transform="rotate(30 32 32)" stroke="url(#' + uid + '-g)" stroke-width="2.1" fill="none" opacity="0.76"/>' +
          '<ellipse cx="32" cy="32" rx="15" ry="5.6" transform="rotate(-30 32 32)" stroke="#ffffff" stroke-width="0.9" fill="none" opacity="0.46"/>' +
          '<circle cx="32" cy="32" r="9.2" fill="url(#' + uid + '-g)" stroke="rgba(255,255,255,0.65)" stroke-width="1.1"/>' +
          '<circle cx="32" cy="32" r="4.6" fill="#ffffff" opacity="' + hiOp + '"/>' +
          '<circle cx="51" cy="21" r="2.6" fill="' + g0 + '" stroke="#ffffff" stroke-width="0.7"/>' +
          '<circle cx="13" cy="43" r="2.4" fill="' + g1 + '" stroke="#ffffff" stroke-width="0.7"/>' +
          '<circle cx="14" cy="21" r="1.8" fill="' + g0 + '"/>';
        break;

      case 'supernova':
        // 11. Сверхновая — многослойный космический взрыв с 16 лучами короны и ударной волной
        shape =
          '<circle cx="32" cy="32" r="20.5" stroke="url(#' + uid + '-g)" stroke-width="1.6" opacity="' + (locked ? '0.28' : '0.78') + '"/>' +
          '<circle cx="32" cy="32" r="15" fill="url(#' + uid + '-bg)" stroke="' + g0 + '" stroke-width="1" stroke-dasharray="3 2.5" opacity="0.72"/>' +
          '<path d="M32 6 L35.8 23.8 L50.4 13.6 L40.2 28.2 L58 32 L40.2 35.8 L50.4 50.4 L35.8 40.2 L32 58 L28.2 40.2 L13.6 50.4 L23.8 35.8 L6 32 L23.8 28.2 L13.6 13.6 L28.2 23.8 Z" fill="url(#' + uid + '-g)" stroke="rgba(255,255,255,0.68)" stroke-width="0.9"/>' +
          '<path d="M32 14 L34.6 27.6 L48 32 L34.6 36.4 L32 50 L29.4 36.4 L16 32 L29.4 27.6 Z" fill="' + g0 + '" opacity="0.88"/>' +
          '<circle cx="32" cy="32" r="7.5" fill="#ffffff" opacity="' + hiOp + '"/>' +
          '<circle cx="18" cy="14" r="1.6" fill="#ffffff" opacity="0.85"/>' +
          '<circle cx="49" cy="17" r="1.8" fill="' + g0 + '"/>' +
          '<circle cx="15" cy="48" r="1.5" fill="' + g0 + '"/>';
        break;

      case 'quasar':
      default:
        // 12. Квазар — вершина пути: релятивистские джеты, аккреционный диск, алмазное ядро и небесная корона
        shape =
          '<path d="M32 3.5 L36.5 27.5 L32 32 L27.5 27.5 Z M32 60.5 L36.5 36.5 L32 32 L27.5 36.5 Z" fill="url(#' + uid + '-g)" opacity="' + (locked ? '0.35' : '0.95') + '"/>' +
          '<path d="M4.5 32 L26.5 28.5 L32 32 L26.5 35.5 Z M59.5 32 L37.5 28.5 L32 32 L37.5 35.5 Z" fill="url(#' + uid + '-g)" opacity="' + (locked ? '0.26' : '0.78') + '"/>' +
          '<ellipse cx="32" cy="32" rx="25" ry="9.8" transform="rotate(-18 32 32)" fill="none" stroke="url(#' + uid + '-g)" stroke-width="2.4" opacity="0.94"/>' +
          '<ellipse cx="32" cy="32" rx="19.5" ry="7.4" transform="rotate(-18 32 32)" fill="none" stroke="#ffffff" stroke-width="1.1" opacity="0.68"/>' +
          '<polygon points="32,16.5 44,32 32,47.5 20,32" fill="url(#' + uid + '-g)" stroke="#ffffff" stroke-width="1.2"/>' +
          '<polygon points="32,21.5 39.2,32 32,42.5 24.8,32" fill="#ffffff" opacity="' + hiOp + '"/>' +
          '<circle cx="32" cy="32" r="4.2" fill="' + g1 + '" opacity="0.88"/>' +
          '<circle cx="32" cy="32" r="2.2" fill="#ffffff"/>' +
          '<path d="M13.5 14 L15 17.5 L18.5 19 L15 20.5 L13.5 24 L12 20.5 L8.5 19 L12 17.5 Z" fill="#ffffff" opacity="' + (locked ? '0.3' : '0.92') + '"/>' +
          '<path d="M50.5 40 L51.8 43 L54.8 44.3 L51.8 45.6 L50.5 48.6 L49.2 45.6 L46.2 44.3 L49.2 43 Z" fill="' + g0 + '" opacity="' + (locked ? '0.3' : '0.92') + '"/>';
        break;
    }

    return (
      '<svg class="rank-icon-svg rank-tier-' + tier + (locked ? ' is-locked' : '') + '" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<defs>' +
          '<radialGradient id="' + uid + '-bg" cx="50%" cy="50%" r="50%">' +
            '<stop offset="0%" stop-color="' + g0 + '" stop-opacity="' + glowOp + '"/>' +
            '<stop offset="48%" stop-color="' + g1 + '" stop-opacity="' + (locked ? '0.06' : '0.24') + '"/>' +
            '<stop offset="82%" stop-color="' + g2 + '" stop-opacity="0.06"/>' +
            '<stop offset="100%" stop-color="' + g2 + '" stop-opacity="0"/>' +
          '</radialGradient>' +
          '<linearGradient id="' + uid + '-g" x1="12%" y1="6%" x2="88%" y2="94%">' +
            '<stop offset="0%" stop-color="' + g0 + '"/>' +
            '<stop offset="50%" stop-color="' + g1 + '"/>' +
            '<stop offset="100%" stop-color="' + g2 + '"/>' +
          '</linearGradient>' +
        '</defs>' +
        '<circle cx="32" cy="32" r="30.5" fill="url(#' + uid + '-bg)"/>' +
        auraFrame +
        shape +
      '</svg>'
    );
  }

  function renderFocusRankBadge(focusData) {
    if (!dom.focusRankName) return;
    const data = focusData || Storage.getFocusData();
    const info = getFocusRankProgress(data.xp || data.totalMinutes || 0);
    if (dom.focusRankIcon) {
      dom.focusRankIcon.innerHTML = buildRankIconSvg(info.current.id, 'hdr-rank-' + info.current.id, { locked: false });
      dom.focusRankIcon.style.setProperty('--rank-glow', info.current.glow);
      dom.focusRankIcon.style.setProperty('--rank-accent', info.current.accent);
    }
    dom.focusRankName.textContent = info.current.name;
    dom.focusRankXpText.textContent = info.next
      ? (formatNumberSpaced(info.xp) + ' / ' + formatNumberSpaced(info.next.minXp) + ' мин')
      : (formatNumberSpaced(info.xp) + ' мин · Макс');
    dom.focusRankProgressBar.style.width = info.pct + '%';
    if (dom.focusRankPill) {
      dom.focusRankPill.style.setProperty('--rank-accent', info.current.accent);
      dom.focusRankPill.title = info.next
        ? (info.current.name + ' · До уровня «' + info.next.name + '»: ' + formatNumberSpaced(info.next.minXp - info.xp) + ' мин · Нажмите, чтобы открыть все уровни')
        : (info.current.name + ' · Высший уровень достигнут! Нажмите, чтобы открыть путь фокуса');
    }
    renderProfileChips(data, Storage.getSyncState());
  }

  function renderFocusRanksModal(focusData) {
    if (!dom.focusRanksList) return;
    const data = focusData || Storage.getFocusData();
    const info = getFocusRankProgress(data.xp || data.totalMinutes || 0);
    const totalHours = (info.xp / 60);
    const totalHoursLabel = info.xp >= 60
      ? (Number.isInteger(totalHours) ? formatNumberSpaced(totalHours) : totalHours.toFixed(1).replace('.', ',')) + ' ч'
      : '0 ч';

    if (dom.focusRanksModalSubtitle) {
      dom.focusRanksModalSubtitle.textContent =
        'Текущий: ' + info.current.name + ' · ' + formatNumberSpaced(info.xp) + ' мин (' + totalHoursLabel + ')';
    }

    dom.focusRanksList.innerHTML = '';
    const frag = document.createDocumentFragment();

    FOCUS_RANKS.forEach(function (rank, idx) {
      const isCurrent = rank.id === info.current.id;
      const isCompleted = info.xp >= rank.minXp && !isCurrent;
      const isLocked = info.xp < rank.minXp;

      const item = document.createElement('div');
      item.className = 'focus-rank-item glass-subpanel rank-tier-' + (rank.tier || 1) +
        (isCurrent ? ' is-current' : '') +
        (isCompleted ? ' is-completed' : '') +
        (isLocked ? ' is-locked' : '');
      item.style.setProperty('--rank-accent', rank.accent);
      item.style.setProperty('--rank-glow', rank.glow);

      const iconWrap = document.createElement('div');
      iconWrap.className = 'focus-rank-item-icon';
      iconWrap.innerHTML = buildRankIconSvg(rank.id, 'modal-rank-' + rank.id, { locked: isLocked });
      if (isLocked) {
        const lockMini = document.createElement('span');
        lockMini.className = 'focus-rank-item-lock';
        lockMini.setAttribute('aria-hidden', 'true');
        lockMini.innerHTML = LOCK_SVG;
        iconWrap.appendChild(lockMini);
      }

      const content = document.createElement('div');
      content.className = 'focus-rank-item-content';

      const head = document.createElement('div');
      head.className = 'focus-rank-item-head';

      const titleWrap = document.createElement('div');
      titleWrap.className = 'focus-rank-item-title-wrap';

      const numBadge = document.createElement('span');
      numBadge.className = 'focus-rank-item-num';
      numBadge.textContent = String(idx + 1);

      const nameEl = document.createElement('strong');
      nameEl.className = 'focus-rank-item-name';
      nameEl.textContent = rank.name;

      titleWrap.appendChild(numBadge);
      titleWrap.appendChild(nameEl);

      const statusBadge = document.createElement('span');
      if (isCurrent) {
        statusBadge.className = 'focus-rank-status-pill is-current';
        statusBadge.textContent = 'Текущий';
      } else if (isCompleted) {
        statusBadge.className = 'focus-rank-status-pill is-completed';
        statusBadge.innerHTML = CHECK_SVG + '<span>Получено</span>';
      } else {
        statusBadge.className = 'focus-rank-status-pill is-locked';
        statusBadge.textContent = formatRankThreshold(rank.minXp);
      }

      head.appendChild(titleWrap);
      head.appendChild(statusBadge);
      content.appendChild(head);

      const meta = document.createElement('div');
      meta.className = 'focus-rank-item-meta';
      if (isCurrent) {
        if (info.next) {
          const remain = Math.max(0, info.next.minXp - info.xp);
          meta.textContent = 'Порог: ' + formatRankThreshold(rank.minXp) + ' · Осталось ' + formatNumberSpaced(remain) + ' мин до «' + info.next.name + '»';
        } else {
          meta.textContent = 'Высший уровень достигнут! Вы провели в фокусе ' + formatNumberSpaced(info.xp) + ' мин.';
        }
      } else if (isCompleted) {
        meta.textContent = 'Порог пройден: ' + formatRankThreshold(rank.minXp);
      } else {
        const remain = Math.max(0, rank.minXp - info.xp);
        meta.textContent = 'Цель: ' + formatRankThreshold(rank.minXp) + ' · Осталось ' + formatNumberSpaced(remain) + ' мин';
      }
      content.appendChild(meta);

      if (isCurrent) {
        const progWrap = document.createElement('div');
        progWrap.className = 'focus-rank-item-progress';
        progWrap.innerHTML =
          '<div class="focus-rank-item-track"><div class="focus-rank-item-fill" style="width:' + info.pct + '%"></div></div>' +
          '<span class="focus-rank-item-pct">' + info.pct + '%</span>';
        content.appendChild(progWrap);
      }

      item.appendChild(iconWrap);
      item.appendChild(content);
      frag.appendChild(item);
    });

    dom.focusRanksList.appendChild(frag);
  }

  function openFocusRanksModal() {
    if (!dom.focusRanksModalBackdrop) return;
    closeFocusMixerPopover();
    closeAppearancePopover();
    renderFocusRanksModal();
    showModalBackdrop(dom.focusRanksModalBackdrop);
  }

  function closeFocusRanksModal() {
    if (!dom.focusRanksModalBackdrop) return;
    hideModalBackdrop(dom.focusRanksModalBackdrop);
  }

  function getFocusSessionPlan() {
    const f = state.focus;
    const totalFocusMins = f.focusMinutes * f.cycles;
    const breakCount = Math.max(0, f.cycles - 1);
    const totalBreakMins = f.breakMinutes * breakCount;
    const totalSessionMins = totalFocusMins + totalBreakMins;
    return {
      focusMinutes: f.focusMinutes,
      breakMinutes: f.breakMinutes,
      cycles: f.cycles,
      breakCount: breakCount,
      totalFocusMins: totalFocusMins,
      totalBreakMins: totalBreakMins,
      totalSessionMins: totalSessionMins
    };
  }

  function formatClock24(timestampMs) {
    const d = new Date(timestampMs);
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  /**
   * Вычисляет оставшееся время всей многоцикловой сессии в миллисекундах
   * (с учётом текущей фазы, пауз и пропущенных перерывов).
   */
  function getRemainingTotalSessionMs() {
    const f = state.focus;
    const plan = getFocusSessionPlan();
    if (f.status === 'idle') {
      return plan.totalSessionMins * 60 * 1000;
    }

    const focusMs = f.focusMinutes * 60 * 1000;
    const breakMs = f.breakMinutes * 60 * 1000;

    if (f.phase === 'focus') {
      const remainingFutureCycles = Math.max(0, f.cycles - f.currentCycle);
      // После каждого незавершённого цикла кроме последнего идёт перерыв
      return f.remainingMs + (remainingFutureCycles * focusMs) + (remainingFutureCycles * breakMs);
    }

    // Фаза перерыва: currentCycle = номер перерыва (1..cycles-1)
    const remainingFutureFocusCycles = Math.max(0, f.cycles - f.currentCycle);
    const remainingFutureBreaks = Math.max(0, (f.cycles - 1) - f.currentCycle);
    return f.remainingMs + (remainingFutureFocusCycles * focusMs) + (remainingFutureBreaks * breakMs);
  }

  /**
   * Общий прогресс прогорания свечи по всем фокус-циклам сессии (0..1).
   */
  function getOverallFocusBurnProgress() {
    const f = state.focus;
    const totalFocusMs = f.focusMinutes * f.cycles * 60 * 1000;
    if (totalFocusMs <= 0 || f.status === 'idle') return 0;

    const focusMs = f.focusMinutes * 60 * 1000;
    let completedFocusMs = 0;
    if (f.phase === 'focus') {
      completedFocusMs = ((f.currentCycle - 1) * focusMs) + Math.max(0, focusMs - f.remainingMs);
    } else {
      // Во время перерыва уже пройдено currentCycle фокус-циклов
      completedFocusMs = f.currentCycle * focusMs;
    }
    return Math.max(0, Math.min(1, completedFocusMs / totalFocusMs));
  }

  function updateFocusSummaryBar() {
    const f = state.focus;
    const plan = getFocusSessionPlan();

    dom.focusSummaryTotal.textContent = 'Всего: ' + formatFocusMinutesTotal(plan.totalSessionMins);
    if (plan.breakCount > 0) {
      dom.focusSummaryBreakdown.textContent = plan.totalFocusMins + ' мин фокус • ' + plan.totalBreakMins + ' мин перерывы';
    } else {
      dom.focusSummaryBreakdown.textContent = plan.totalFocusMins + ' мин фокус • без перерывов';
    }

    const nowMs = Date.now();
    const startMs = (f.status !== 'idle' && f.sessionStartTimestamp) ? f.sessionStartTimestamp : nowMs;
    const endMs = nowMs + getRemainingTotalSessionMs();

    dom.focusSummaryWindow.textContent = 'Начало: ' + formatClock24(startMs) + ' → Конец: ' + formatClock24(endMs);

    if (f.status === 'idle') {
      if (plan.cycles > 1) {
        dom.focusSummaryPhaseHint.textContent = plan.cycles + ' ' +
          pluralize(plan.cycles, ['цикл', 'цикла', 'циклов']) + ' по ' + plan.focusMinutes +
          ' мин • перерыв ' + plan.breakMinutes + ' мин';
      } else {
        dom.focusSummaryPhaseHint.textContent = '1 цикл фокуса · без перерыва';
      }
    } else if (f.status === 'paused') {
      dom.focusSummaryPhaseHint.textContent = 'На паузе · время окончания сдвигается';
    } else if (f.phase === 'break') {
      dom.focusSummaryPhaseHint.textContent = 'Перерыв ' + f.currentCycle + ' из ' + (f.cycles - 1);
    } else {
      dom.focusSummaryPhaseHint.textContent = 'Цикл ' + f.currentCycle + ' из ' + f.cycles + ' • Фокус';
    }
  }

  function formatFocusMinutesTotal(totalMins) {
    const mins = Math.max(0, Math.round(totalMins || 0));
    if (mins < 60) return mins + ' мин';
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? (h + ' ч ' + m + ' мин') : (h + ' ч');
  }

  function formatTimerClock(ms) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return pad2(mins) + ':' + pad2(secs);
  }

  function formatUnlockDate(isoStr) {
    if (!isoStr) return '';
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return '';
    return d.getDate() + ' ' + MONTHS_SHORT[d.getMonth()] + ' ' + d.getFullYear();
  }

  /**
   * Загадочный тёмный силуэт с «?» для ещё не открытых секретных свечей (без спойлеров формы).
   */
  function buildSecretSilhouetteSvg(uid) {
    return (
      '<svg class="candle-svg candle-secret-silhouette" viewBox="0 0 160 185" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<defs>' +
          '<radialGradient id="' + uid + '-mist" cx="50%" cy="46%" r="50%">' +
            '<stop offset="0%" stop-color="#c084fc" stop-opacity="0.28"/>' +
            '<stop offset="56%" stop-color="#818cf8" stop-opacity="0.1"/>' +
            '<stop offset="100%" stop-color="#818cf8" stop-opacity="0"/>' +
          '</radialGradient>' +
          '<linearGradient id="' + uid + '-sil" x1="0%" y1="0%" x2="100%" y2="100%">' +
            '<stop offset="0%" stop-color="rgba(34, 38, 56, 0.92)"/>' +
            '<stop offset="50%" stop-color="rgba(18, 20, 32, 0.96)"/>' +
            '<stop offset="100%" stop-color="rgba(10, 12, 22, 0.98)"/>' +
          '</linearGradient>' +
          '<linearGradient id="' + uid + '-q" x1="0%" y1="0%" x2="0%" y2="100%">' +
            '<stop offset="0%" stop-color="#f5e1ff"/>' +
            '<stop offset="100%" stop-color="#a78bfa"/>' +
          '</linearGradient>' +
        '</defs>' +
        '<circle cx="80" cy="88" r="64" fill="url(#' + uid + '-mist)"/>' +
        '<ellipse cx="80" cy="164" rx="42" ry="7" fill="rgba(0,0,0,0.46)"/>' +
        '<path d="M80 28 C89 44, 89 58, 80 65 C71 58, 71 44, 80 28 Z" fill="rgba(192, 132, 252, 0.14)" stroke="rgba(224, 190, 255, 0.34)" stroke-width="1.2" stroke-dasharray="3 3"/>' +
        '<path d="M52 78 C52 72, 108 72, 108 78 L113 152 C113 160, 47 160, 47 152 Z" fill="url(#' + uid + '-sil)" stroke="rgba(216, 180, 254, 0.32)" stroke-width="1.3"/>' +
        '<ellipse cx="80" cy="77" rx="28" ry="6" fill="rgba(28, 32, 48, 0.92)" stroke="rgba(216, 180, 254, 0.32)" stroke-width="1.1"/>' +
        '<circle cx="80" cy="117" r="20" fill="rgba(167, 139, 250, 0.14)" stroke="rgba(224, 190, 255, 0.36)" stroke-width="1.2"/>' +
        '<text x="80" y="126" text-anchor="middle" font-size="27" font-weight="700" font-family="system-ui, -apple-system, sans-serif" fill="url(#' + uid + '-q)">?</text>' +
        '<circle cx="48" cy="54" r="1.8" fill="rgba(232, 196, 255, 0.55)"/>' +
        '<circle cx="114" cy="48" r="1.5" fill="rgba(192, 180, 255, 0.5)"/>' +
        '<circle cx="118" cy="102" r="1.4" fill="rgba(232, 196, 255, 0.4)"/>' +
      '</svg>'
    );
  }

  /**
   * 12 визуально уникальных векторных SVG-свечей (форма, подсвечник, текстура и пламя, 60 FPS GPU).
   */
  function buildCandleSvg(candleId, uid, options) {
    const opts = options || {};
    if (opts.secretLocked) {
      return buildSecretSilhouetteSvg(uid);
    }

    const preset = getCandleTierById(candleId);
    const lit = Boolean(opts.lit);
    const paused = Boolean(opts.paused);
    const isThumb = Boolean(opts.isThumbnail);
    const progress = Math.max(0, Math.min(1, Number(opts.progress) || 0));
    const cls = 'candle-svg' + (isThumb ? ' candle-svg-thumb' : '') + (lit ? ' is-lit' : '') + (paused ? ' is-paused' : '');

    // Индивидуальная геометрия пламени, фитиля и таяния для каждой из 12 форм
    let flameTopY = 20;
    let wickTopY = 60;
    let wickBotY = 71;
    let haloCy = 48;
    let meltScale = 0.58;
    let meltDrop = 46;
    let shadowRx = 44;
    let vesselBackSvg = '';
    let bodyInnerSvg = '';
    let vesselFrontSvg = '';
    let customFlameSvg = null;

    switch (preset.id) {
      case 'classic_wax':
        // Классический кремовый столбик на аккуратном блюдце с мягкими потёками и оплывом воска
        flameTopY = 18; wickTopY = 58; wickBotY = 70; haloCy = 46; meltScale = 0.62; meltDrop = 52; shadowRx = 46;
        vesselBackSvg =
          '<ellipse cx="80" cy="162" rx="44" ry="7.5" fill="rgba(255,244,224,0.12)" stroke="rgba(255,244,224,0.28)" stroke-width="1.2"/>' +
          '<ellipse class="candle-wax-puddle" cx="80" cy="160.5" rx="34" ry="5.5" fill="' + preset.waxPool + '"/>';
        bodyInnerSvg =
          '<g class="candle-burn-body">' +
            '<rect x="52" y="68" width="56" height="92" rx="10" fill="url(#' + uid + '-body)" stroke="rgba(255,255,255,0.3)" stroke-width="1"/>' +
            '<ellipse cx="80" cy="69" rx="28" ry="7.5" fill="' + preset.waxTop + '"/>' +
            '<ellipse cx="80" cy="69.6" rx="17" ry="4.5" fill="' + preset.waxPool + '" opacity="0.74"/>' +
            '<path d="M55 71 C55 85, 59 98, 62 98 C65 98, 65 83, 66 74 Z" fill="' + preset.drip + '" opacity="0.92"/>' +
            '<path d="M71 74 C71 83, 74 90, 76 90 C78 90, 78 81, 79 75 Z" fill="' + preset.drip + '" opacity="0.76"/>' +
            '<path d="M97 72 C97 89, 100 105, 103 105 C106 105, 106 86, 107 72 Z" fill="' + preset.drip + '" opacity="0.86"/>' +
            '<path class="candle-wax-drip" d="M62 75 C62 83, 65 88, 65 92 C65 94, 62 95, 61 92 C60 88, 62 83, 62 75 Z" fill="' + preset.drip + '"/>' +
            '<path class="candle-wax-drip candle-wax-drip-2" d="M93 74 C93 82, 96 88, 96 92 C96 94, 93 95, 92 92 C91 88, 93 82, 93 74 Z" fill="' + preset.drip + '"/>' +
          '</g>';
        vesselFrontSvg =
          '<path d="M38 160 C44 168, 116 168, 122 160" stroke="rgba(255,244,224,0.42)" stroke-width="1.4" stroke-linecap="round"/>';
        break;

      case 'sea_salt':
        // Стакан цвета морского бриза с белым воском и кристаллами соли
        flameTopY = 26; wickTopY = 66; wickBotY = 78; haloCy = 54; meltScale = 0.56; meltDrop = 40; shadowRx = 44;
        vesselBackSvg =
          '<path d="M46 76 H114 L108 156 C108 162, 52 162, 52 156 Z" fill="rgba(56, 182, 208, 0.16)" stroke="rgba(164, 240, 248, 0.4)" stroke-width="1.3"/>';
        bodyInnerSvg =
          '<g class="candle-burn-body">' +
            '<path d="M49 84 H111 L106 154 C106 158, 54 158, 54 154 Z" fill="url(#' + uid + '-body)"/>' +
            '<ellipse cx="80" cy="84.5" rx="31" ry="6" fill="' + preset.waxTop + '" opacity="0.94"/>' +
          '</g>';
        vesselFrontSvg =
          '<path d="M46 76 H114 L108 156 C108 162, 52 162, 52 156 Z" fill="url(#' + uid + '-glass)" stroke="rgba(176, 244, 252, 0.52)" stroke-width="1.35"/>' +
          '<polygon points="56,144 62,138 68,145 61,150" fill="rgba(236, 252, 255, 0.55)"/>' +
          '<polygon points="94,136 101,132 104,139 97,143" fill="rgba(236, 252, 255, 0.5)"/>' +
          '<path d="M51 118 C68 124, 92 114, 109 120" stroke="rgba(218, 252, 255, 0.36)" stroke-width="1.3" stroke-linecap="round"/>';
        break;

      case 'rose_quartz':
        // Гранёный розовый кварц с перламутровыми гранями
        flameTopY = 18; wickTopY = 58; wickBotY = 70; haloCy = 46; meltScale = 0.54; meltDrop = 42; shadowRx = 44;
        vesselBackSvg =
          '<polygon points="50,158 43,108 58,74 102,74 117,108 110,158" fill="rgba(255, 166, 214, 0.16)" stroke="rgba(255, 206, 234, 0.45)" stroke-width="1.3"/>';
        bodyInnerSvg =
          '<g class="candle-burn-body">' +
            '<polygon points="58,78 102,78 112,110 104,154 56,154 48,110" fill="url(#' + uid + '-body)"/>' +
            '<polygon points="58,78 80,72 102,78 80,84" fill="' + preset.waxTop + '"/>' +
          '</g>';
        vesselFrontSvg =
          '<polygon points="54,75 106,75 117,109 109,158 51,158 43,109" fill="url(#' + uid + '-glass)" stroke="rgba(255, 212, 238, 0.62)" stroke-width="1.3"/>' +
          '<polyline points="68,75 64,112 72,158" stroke="rgba(255, 234, 248, 0.42)" stroke-width="1.1" fill="none"/>' +
          '<polyline points="92,75 96,112 88,158" stroke="rgba(255, 234, 248, 0.42)" stroke-width="1.1" fill="none"/>' +
          '<line x1="43" y1="109" x2="117" y2="109" stroke="rgba(255, 224, 244, 0.34)" stroke-width="1"/>';
        break;

      case 'amber_lantern':
        // Латунный светильник с тёплым янтарным стеклом
        flameTopY = 52; wickTopY = 92; wickBotY = 104; haloCy = 80; meltScale = 0.5; meltDrop = 24; shadowRx = 42;
        vesselBackSvg =
          '<rect x="50" y="64" width="60" height="92" rx="12" fill="rgba(242, 162, 54, 0.2)" stroke="url(#' + uid + '-gold)" stroke-width="1.4"/>';
        bodyInnerSvg =
          '<g class="candle-burn-body">' +
            '<rect x="62" y="102" width="36" height="48" rx="6" fill="url(#' + uid + '-body)"/>' +
            '<ellipse cx="80" cy="102.5" rx="18" ry="4" fill="' + preset.waxTop + '"/>' +
          '</g>';
        vesselFrontSvg =
          '<circle cx="80" cy="20" r="6.5" stroke="url(#' + uid + '-gold)" stroke-width="1.8"/>' +
          '<path d="M46 64 C54 44, 68 32, 80 28 C92 32, 106 44, 114 64 Z" fill="rgba(48, 28, 12, 0.88)" stroke="url(#' + uid + '-gold)" stroke-width="1.5"/>' +
          '<rect x="50" y="64" width="60" height="90" rx="12" fill="url(#' + uid + '-glass)" opacity="0.55"/>' +
          '<line x1="60" y1="64" x2="60" y2="154" stroke="url(#' + uid + '-gold)" stroke-width="2"/>' +
          '<line x1="100" y1="64" x2="100" y2="154" stroke="url(#' + uid + '-gold)" stroke-width="2"/>' +
          '<rect x="44" y="153" width="72" height="9" rx="4.5" fill="url(#' + uid + '-gold)"/>';
        break;

      case 'ny_spruce':
        // Хвойная новогодняя свеча с золотой лентой, снежной кромкой и звёздным огнём
        flameTopY = 18; wickTopY = 58; wickBotY = 70; haloCy = 46; meltScale = 0.58; meltDrop = 46; shadowRx = 46;
        vesselBackSvg =
          '<ellipse cx="80" cy="161" rx="44" ry="7" fill="rgba(220, 246, 255, 0.14)" stroke="rgba(255, 218, 136, 0.45)" stroke-width="1.2"/>' +
          '<ellipse class="candle-wax-puddle" cx="80" cy="159.5" rx="33" ry="5" fill="' + preset.waxPool + '"/>';
        bodyInnerSvg =
          '<g class="candle-burn-body">' +
            '<rect x="52" y="68" width="56" height="90" rx="10" fill="url(#' + uid + '-body)" stroke="rgba(196, 244, 224, 0.35)" stroke-width="1"/>' +
            '<ellipse cx="80" cy="69" rx="28" ry="7" fill="' + preset.waxTop + '"/>' +
            '<path d="M52 72 C56 80, 62 74, 68 81 C74 74, 82 82, 88 74 C94 82, 102 74, 108 72 L108 69 C98 63, 62 63, 52 69 Z" fill="' + preset.drip + '" opacity="0.92"/>' +
            '<path d="M52 96 Q80 112 108 94" stroke="url(#' + uid + '-gold)" stroke-width="2.4" fill="none"/>' +
            '<path d="M52 126 Q80 142 108 124" stroke="url(#' + uid + '-gold)" stroke-width="2.4" fill="none"/>' +
            '<circle cx="66" cy="103" r="3.4" fill="#ff5e78"/><circle cx="94" cy="102" r="3.4" fill="#ffd56b"/>' +
            '<circle cx="80" cy="134" r="3.6" fill="#78d8ff"/>' +
          '</g>';
        vesselFrontSvg =
          '<path d="M40 159 C46 167, 114 167, 120 159" stroke="url(#' + uid + '-gold)" stroke-width="1.6" stroke-linecap="round"/>';
        break;

      case 'ny_gingerbread':
        // Пряничная кружка-свеча с глазурью и палочкой корицы
        flameTopY = 26; wickTopY = 66; wickBotY = 78; haloCy = 54; meltScale = 0.5; meltDrop = 34; shadowRx = 44;
        vesselBackSvg =
          '<path d="M112 94 C132 94, 132 134, 112 134" fill="none" stroke="rgba(222, 146, 86, 0.72)" stroke-width="7" stroke-linecap="round"/>' +
          '<rect x="46" y="76" width="68" height="82" rx="14" fill="rgba(128, 64, 28, 0.36)" stroke="rgba(255, 224, 186, 0.46)" stroke-width="1.3"/>';
        bodyInnerSvg =
          '<g class="candle-burn-body">' +
            '<rect x="50" y="84" width="60" height="70" rx="10" fill="url(#' + uid + '-body)"/>' +
            '<ellipse cx="80" cy="84" rx="30" ry="6" fill="' + preset.waxTop + '"/>' +
            '<rect x="92" y="64" width="6" height="26" rx="2.5" transform="rotate(14 95 77)" fill="#8c441e" stroke="rgba(255, 206, 152, 0.5)" stroke-width="0.8"/>' +
          '</g>';
        vesselFrontSvg =
          '<rect x="46" y="76" width="68" height="82" rx="14" fill="url(#' + uid + '-glass)" opacity="0.32" stroke="rgba(255, 232, 206, 0.56)" stroke-width="1.3"/>' +
          '<path d="M46 84 C52 94, 60 85, 67 95 C74 85, 84 95, 92 86 C100 95, 108 86, 114 84 L114 78 C114 74, 46 74, 46 78 Z" fill="#fff3e2" opacity="0.92"/>' +
          '<circle cx="64" cy="118" r="2.6" fill="#fff2dc" opacity="0.75"/><circle cx="96" cy="122" r="2.6" fill="#fff2dc" opacity="0.75"/>' +
          '<path d="M72 126 Q80 134 88 126" stroke="#fff2dc" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.8"/>';
        break;

      case 'ny_frost_crystal':
        // Морозный хрустальный бокал с узором инея и золотисто-ледяным пламенем
        flameTopY = 14; wickTopY = 54; wickBotY = 66; haloCy = 42; meltScale = 0.52; meltDrop = 38; shadowRx = 40;
        vesselBackSvg =
          '<polygon points="48,70 112,70 100,124 60,124" fill="rgba(136, 224, 255, 0.16)" stroke="rgba(220, 246, 255, 0.55)" stroke-width="1.3"/>';
        bodyInnerSvg =
          '<g class="candle-burn-body">' +
            '<polygon points="53,75 107,75 97,120 63,120" fill="url(#' + uid + '-body)"/>' +
            '<ellipse cx="80" cy="75" rx="27" ry="5.5" fill="' + preset.waxTop + '"/>' +
          '</g>';
        vesselFrontSvg =
          '<polygon points="48,70 112,70 100,124 60,124" fill="url(#' + uid + '-glass)" stroke="rgba(226, 248, 255, 0.72)" stroke-width="1.4"/>' +
          '<path d="M75 124 L73 152 C64 155, 52 158, 52 162 H108 C108 158, 96 155, 87 152 L85 124 Z" fill="url(#' + uid + '-glass)" stroke="rgba(226, 248, 255, 0.56)" stroke-width="1.3"/>' +
          '<path d="M80 86 V108 M71 91 L89 103 M89 91 L71 103" stroke="rgba(255, 250, 232, 0.72)" stroke-width="1.4" stroke-linecap="round"/>';
        break;

      case 'honey_cinnamon':
        // Рифлёная янтарная стеклянная баночка с медовым воском и уютным янтарным огоньком
        flameTopY = 30; wickTopY = 70; wickBotY = 82; haloCy = 58; meltScale = 0.56; meltDrop = 36; shadowRx = 45;
        vesselBackSvg =
          '<path d="M48 76 C44 82, 42 90, 42 98 L44 152 C44 160, 116 160, 116 152 L118 98 C118 90, 116 82, 112 76 Z" fill="rgba(218, 134, 42, 0.18)" stroke="rgba(255, 206, 134, 0.36)" stroke-width="1.3"/>';
        bodyInnerSvg =
          '<g class="candle-burn-body">' +
            '<path d="M47 88 L113 88 L111 151 C111 156, 49 156, 49 151 Z" fill="url(#' + uid + '-body)"/>' +
            '<ellipse cx="80" cy="88.5" rx="33" ry="6.2" fill="' + preset.waxTop + '" opacity="0.92"/>' +
            '<ellipse cx="80" cy="89" rx="18" ry="3.4" fill="' + preset.waxPool + '" opacity="0.78"/>' +
          '</g>';
        vesselFrontSvg =
          '<path d="M48 76 C44 82, 42 90, 42 98 L44 152 C44 160, 116 160, 116 152 L118 98 C118 90, 116 82, 112 76 Z" fill="url(#' + uid + '-glass)" stroke="rgba(255, 214, 150, 0.45)" stroke-width="1.3"/>' +
          '<rect x="47" y="70" width="66" height="8.5" rx="4.2" fill="rgba(255, 216, 154, 0.22)" stroke="rgba(255, 224, 174, 0.52)" stroke-width="1.2"/>' +
          '<line x1="56" y1="84" x2="57" y2="155" stroke="rgba(255, 224, 170, 0.28)" stroke-width="1.4" stroke-linecap="round"/>' +
          '<line x1="68" y1="82" x2="68.5" y2="156" stroke="rgba(255, 224, 170, 0.24)" stroke-width="1.4" stroke-linecap="round"/>' +
          '<line x1="80" y1="82" x2="80" y2="157" stroke="rgba(255, 224, 170, 0.22)" stroke-width="1.4" stroke-linecap="round"/>' +
          '<line x1="92" y1="82" x2="91.5" y2="156" stroke="rgba(255, 224, 170, 0.24)" stroke-width="1.4" stroke-linecap="round"/>' +
          '<line x1="104" y1="84" x2="103" y2="155" stroke="rgba(255, 224, 170, 0.28)" stroke-width="1.4" stroke-linecap="round"/>' +
          '<path d="M44 134 C66 139, 94 139, 116 134" stroke="rgba(132, 64, 22, 0.45)" stroke-width="3" stroke-linecap="round"/>';
        break;

      case 'lavender':
        // Высокая стройная конусная свеча в тонком стеклянном подсвечнике
        flameTopY = 10; wickTopY = 48; wickBotY = 58; haloCy = 36; meltScale = 0.58; meltDrop = 40; shadowRx = 34;
        vesselBackSvg =
          '<ellipse cx="80" cy="128" rx="22" ry="5" fill="rgba(224, 210, 255, 0.14)" stroke="rgba(232, 220, 255, 0.36)" stroke-width="1.1"/>';
        bodyInnerSvg =
          '<g class="candle-burn-body">' +
            '<path d="M71 58 L89 58 L93 128 C93 130, 67 130, 67 128 Z" fill="url(#' + uid + '-body)" stroke="rgba(255,255,255,0.3)" stroke-width="0.9"/>' +
            '<ellipse cx="80" cy="58.2" rx="9" ry="2.6" fill="' + preset.waxTop + '"/>' +
            '<path class="candle-wax-drip" d="M73 61 C73 69, 75 74, 75 78 C75 80, 72.5 80, 72 78 C71.5 74, 73 69, 73 61 Z" fill="' + preset.waxTop + '"/>' +
          '</g>';
        vesselFrontSvg =
          '<path d="M58 127 C62 135, 74 136, 76 141 L75 154 C68 156, 56 158, 56 161 C56 165, 104 165, 104 161 C104 158, 92 156, 85 154 L84 141 C86 136, 98 135, 102 127 Z" fill="url(#' + uid + '-glass)" stroke="rgba(234, 220, 255, 0.48)" stroke-width="1.25"/>' +
          '<ellipse cx="80" cy="127" rx="22" ry="4.5" fill="none" stroke="rgba(244, 232, 255, 0.56)" stroke-width="1.2"/>' +
          '<circle cx="80" cy="145" r="4.2" fill="rgba(220, 198, 255, 0.25)" stroke="rgba(240, 226, 255, 0.52)" stroke-width="1"/>';
        break;

      case 'matcha':
        // Широкая низкая керамическая чаша в стиле дзен с матовым зелёным воском
        flameTopY = 58; wickTopY = 96; wickBotY = 107; haloCy = 84; meltScale = 0.42; meltDrop = 16; shadowRx = 52;
        vesselBackSvg =
          '<ellipse cx="80" cy="112" rx="52" ry="12" fill="rgba(46, 56, 50, 0.55)" stroke="rgba(220, 238, 222, 0.34)" stroke-width="1.3"/>';
        bodyInnerSvg =
          '<g class="candle-burn-body">' +
            '<path d="M34 114 L126 114 C122 142, 108 152, 80 152 C52 152, 38 142, 34 114 Z" fill="url(#' + uid + '-body)"/>' +
            '<ellipse cx="80" cy="113" rx="46" ry="9.5" fill="' + preset.waxTop + '"/>' +
            '<ellipse cx="80" cy="113.5" rx="26" ry="5" fill="' + preset.waxPool + '" opacity="0.76"/>' +
          '</g>';
        vesselFrontSvg =
          '<path d="M28 112 C28 144, 48 160, 80 160 C112 160, 132 144, 132 112 C122 122, 102 124, 80 124 C58 124, 38 122, 28 112 Z" fill="url(#' + uid + '-ceramic)" stroke="rgba(218, 236, 220, 0.36)" stroke-width="1.3"/>' +
          '<path d="M58 159 L61 164 H99 L102 159" fill="rgba(26, 34, 30, 0.85)" stroke="rgba(205, 224, 210, 0.28)" stroke-width="1.1"/>' +
          '<path d="M36 124 C56 132, 104 132, 124 124" stroke="rgba(206, 235, 210, 0.28)" stroke-width="1.1" stroke-linecap="round"/>';
        break;

      case 'ice_crystal':
        // Гранёная геометрическая ледяная призма с холодным голубым пламенем
        flameTopY = 18; wickTopY = 58; wickBotY = 70; haloCy = 46; meltScale = 0.56; meltDrop = 46; shadowRx = 44;
        vesselBackSvg =
          '<polygon points="56,74 104,74 118,108 106,158 54,158 42,108" fill="rgba(130, 206, 255, 0.14)" stroke="rgba(206, 240, 255, 0.42)" stroke-width="1.3"/>';
        bodyInnerSvg =
          '<g class="candle-burn-body">' +
            '<polygon points="59,80 101,80 112,110 102,154 58,154 48,110" fill="url(#' + uid + '-body)"/>' +
            '<polygon points="59,80 80,74 101,80 80,86" fill="' + preset.waxTop + '" opacity="0.9"/>' +
          '</g>';
        vesselFrontSvg =
          '<polygon points="56,74 104,74 118,108 106,158 54,158 42,108" fill="url(#' + uid + '-glass)" stroke="rgba(210, 242, 255, 0.6)" stroke-width="1.35"/>' +
          '<polyline points="56,74 68,108 54,158" stroke="rgba(230, 248, 255, 0.45)" stroke-width="1.1" fill="none"/>' +
          '<polyline points="104,74 92,108 106,158" stroke="rgba(230, 248, 255, 0.38)" stroke-width="1.1" fill="none"/>' +
          '<line x1="42" y1="108" x2="118" y2="108" stroke="rgba(230, 248, 255, 0.34)" stroke-width="1"/>' +
          '<polygon points="68,108 80,84 92,108 80,148" fill="rgba(255,255,255,0.12)" stroke="rgba(236,250,255,0.34)" stroke-width="0.9"/>';
        break;

      case 'obsidian_gold':
        // Тёмный матовый сосуд с тонкими золотыми прожилками кинцуги и ярким золотистым огнём
        flameTopY = 26; wickTopY = 66; wickBotY = 78; haloCy = 54; meltScale = 0.52; meltDrop = 36; shadowRx = 45;
        vesselBackSvg =
          '<path d="M44 78 L116 78 L110 156 C110 162, 50 162, 50 156 Z" fill="#12151e" stroke="rgba(238, 198, 110, 0.46)" stroke-width="1.3"/>';
        bodyInnerSvg =
          '<g class="candle-burn-body">' +
            '<rect x="49" y="84" width="62" height="68" rx="8" fill="url(#' + uid + '-body)"/>' +
            '<ellipse cx="80" cy="84.5" rx="31" ry="6" fill="' + preset.waxTop + '" opacity="0.88"/>' +
          '</g>';
        vesselFrontSvg =
          '<path d="M44 78 L116 78 L110 156 C110 162, 50 162, 50 156 Z" fill="rgba(16, 19, 28, 0.86)" stroke="rgba(244, 206, 118, 0.48)" stroke-width="1.35"/>' +
          '<ellipse cx="80" cy="78.5" rx="36" ry="6.2" fill="none" stroke="url(#' + uid + '-gold)" stroke-width="2"/>' +
          '<path d="M50 96 L66 108 L60 124 L74 139 L69 158" stroke="url(#' + uid + '-gold)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<path d="M66 108 L86 103 L99 116 L112 112" stroke="url(#' + uid + '-gold)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<path d="M99 116 L90 135 L103 148" stroke="url(#' + uid + '-gold)" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<path d="M44 78 L116 78 L110 156 C110 162, 50 162, 50 156 Z" fill="url(#' + uid + '-glass)" opacity="0.48"/>';
        break;

      case 'amethyst':
        // Свеча в форме необработанного фиолетового кристалла с внутренним неоново-сиреневым свечением
        flameTopY = 20; wickTopY = 60; wickBotY = 72; haloCy = 48; meltScale = 0.54; meltDrop = 40; shadowRx = 48;
        vesselBackSvg =
          '<polygon points="40,156 36,112 49,88 60,104 60,156" fill="rgba(128, 72, 232, 0.45)" stroke="rgba(220, 184, 255, 0.42)" stroke-width="1.1"/>' +
          '<polygon points="120,156 124,106 111,84 100,102 100,156" fill="rgba(104, 54, 206, 0.48)" stroke="rgba(220, 184, 255, 0.42)" stroke-width="1.1"/>';
        bodyInnerSvg =
          '<g class="candle-burn-body">' +
            '<polygon points="56,74 80,66 104,74 108,154 52,154" fill="url(#' + uid + '-body)"/>' +
            '<polygon points="56,74 80,66 104,74 80,82" fill="' + preset.waxTop + '" opacity="0.92"/>' +
          '</g>';
        vesselFrontSvg =
          '<polygon points="48,158 42,116 54,96 68,118 66,158" fill="rgba(156, 102, 248, 0.34)" stroke="rgba(232, 204, 255, 0.56)" stroke-width="1.2"/>' +
          '<polygon points="112,158 118,114 105,92 92,118 94,158" fill="rgba(136, 80, 238, 0.36)" stroke="rgba(232, 204, 255, 0.56)" stroke-width="1.2"/>' +
          '<polygon points="62,159 64,104 80,88 96,104 98,159" fill="url(#' + uid + '-glass)" stroke="rgba(238, 214, 255, 0.64)" stroke-width="1.3"/>' +
          '<line x1="80" y1="88" x2="80" y2="158" stroke="rgba(244, 224, 255, 0.42)" stroke-width="1.1"/>';
        break;

      case 'aurora':
        // Витая скульптурная стеклянная свеча с переливающимся бирюзово-фиолетовым пламенем
        flameTopY = 16; wickTopY = 56; wickBotY = 67; haloCy = 44; meltScale = 0.58; meltDrop = 48; shadowRx = 42;
        vesselBackSvg =
          '<ellipse cx="80" cy="118" rx="54" ry="13" transform="rotate(-14 80 118)" stroke="' + preset.ringColor + '" stroke-width="1.2" opacity="0.5"/>';
        bodyInnerSvg =
          '<g class="candle-burn-body">' +
            '<path d="M58 68 C50 82, 66 96, 56 112 C48 126, 66 142, 56 158 L104 158 C112 142, 96 126, 104 112 C112 96, 96 82, 102 68 Z" fill="url(#' + uid + '-body)" stroke="rgba(216, 255, 246, 0.52)" stroke-width="1.2"/>' +
            '<ellipse cx="80" cy="68.5" rx="22" ry="5.5" fill="' + preset.waxTop + '" opacity="0.92"/>' +
            '<path d="M59 84 C74 78, 88 90, 102 82" stroke="rgba(255,255,255,0.46)" stroke-width="1.5" stroke-linecap="round"/>' +
            '<path d="M56 108 C72 100, 88 114, 104 106" stroke="rgba(164, 252, 228, 0.52)" stroke-width="1.6" stroke-linecap="round"/>' +
            '<path d="M58 132 C74 124, 88 138, 104 130" stroke="rgba(202, 176, 255, 0.55)" stroke-width="1.6" stroke-linecap="round"/>' +
          '</g>';
        vesselFrontSvg =
          '<ellipse cx="80" cy="159" rx="28" ry="5.5" fill="rgba(148, 242, 220, 0.16)" stroke="rgba(216, 255, 246, 0.45)" stroke-width="1.2"/>';
        break;

      case 'night_owl':
        // Готический ночной фонарь с лунным серебристо-синим пламенем
        flameTopY = 58; wickTopY = 96; wickBotY = 107; haloCy = 84; meltScale = 0.52; meltDrop = 24; shadowRx = 42;
        vesselBackSvg =
          '<path d="M46 66 L114 66 L108 156 L52 156 Z" fill="rgba(24, 34, 68, 0.44)" stroke="rgba(176, 198, 255, 0.36)" stroke-width="1.3"/>';
        bodyInnerSvg =
          '<g class="candle-burn-body">' +
            '<rect x="64" y="106" width="32" height="46" rx="5" fill="url(#' + uid + '-body)"/>' +
            '<ellipse cx="80" cy="106.5" rx="16" ry="3.8" fill="' + preset.waxTop + '"/>' +
          '</g>';
        vesselFrontSvg =
          '<circle cx="80" cy="18" r="6" stroke="rgba(196, 214, 255, 0.62)" stroke-width="1.6"/>' +
          '<path d="M42 66 C50 42, 66 28, 80 24 C94 28, 110 42, 118 66 Z" fill="rgba(20, 26, 48, 0.9)" stroke="rgba(190, 210, 255, 0.54)" stroke-width="1.3"/>' +
          '<path d="M54 152 V86 C54 74, 80 68, 80 68 C80 68, 106 74, 106 86 V152" stroke="rgba(196, 216, 255, 0.52)" stroke-width="1.5" fill="none"/>' +
          '<line x1="46" y1="66" x2="52" y2="156" stroke="rgba(196, 216, 255, 0.62)" stroke-width="2.2"/>' +
          '<line x1="114" y1="66" x2="108" y2="156" stroke="rgba(196, 216, 255, 0.62)" stroke-width="2.2"/>' +
          '<rect x="44" y="152" width="72" height="9" rx="4" fill="rgba(22, 28, 52, 0.92)" stroke="rgba(190, 210, 255, 0.54)" stroke-width="1.2"/>' +
          '<path d="M84 44 A6.5 6.5 0 1 0 84 56 A4.8 4.8 0 1 1 84 44 Z" fill="rgba(226, 238, 255, 0.9)"/>';
        break;

      case 'early_bird':
        // Округлая рассветная сфера с персиково-золотым свечением
        flameTopY = 26; wickTopY = 66; wickBotY = 78; haloCy = 54; meltScale = 0.48; meltDrop = 30; shadowRx = 42;
        vesselBackSvg =
          '<circle cx="80" cy="116" r="46" fill="rgba(246, 168, 136, 0.16)" stroke="rgba(255, 224, 200, 0.42)" stroke-width="1.3"/>';
        bodyInnerSvg =
          '<g class="candle-burn-body">' +
            '<path d="M40 100 C36 126, 52 156, 80 156 C108 156, 124 126, 120 100 Z" fill="url(#' + uid + '-body)"/>' +
            '<ellipse cx="80" cy="100" rx="40" ry="8" fill="' + preset.waxTop + '" opacity="0.9"/>' +
          '</g>';
        vesselFrontSvg =
          '<path d="M52 78 C36 92, 32 120, 44 140 C54 156, 68 162, 80 162 C92 162, 106 156, 116 140 C128 120, 124 92, 108 78" fill="url(#' + uid + '-glass)" stroke="rgba(255, 226, 202, 0.54)" stroke-width="1.35"/>' +
          '<ellipse cx="80" cy="78" rx="28" ry="6" fill="none" stroke="rgba(255, 236, 218, 0.62)" stroke-width="1.3"/>' +
          '<path d="M48 134 C66 126, 94 126, 112 134" stroke="rgba(255, 236, 200, 0.46)" stroke-width="1.3" stroke-linecap="round"/>' +
          '<circle cx="80" cy="126" r="7" fill="rgba(255, 240, 204, 0.32)"/>';
        break;

      case 'marathoner':
        // Высокий бронзово-стеклянный факел с мощным двойным огнём
        flameTopY = 12; wickTopY = 60; wickBotY = 72; haloCy = 44; meltScale = 0.42; meltDrop = 16; shadowRx = 30;
        vesselBackSvg =
          '<path d="M48 70 H112 L96 106 H64 Z" fill="rgba(218, 152, 92, 0.18)" stroke="rgba(255, 212, 160, 0.44)" stroke-width="1.3"/>';
        bodyInnerSvg =
          '<g class="candle-burn-body">' +
            '<path d="M55 76 H105 L94 102 H66 Z" fill="url(#' + uid + '-body)"/>' +
            '<ellipse cx="80" cy="76" rx="25" ry="5" fill="' + preset.waxTop + '"/>' +
          '</g>';
        vesselFrontSvg =
          '<path d="M48 70 H112 L96 106 H64 Z" fill="url(#' + uid + '-glass)" stroke="url(#' + uid + '-gold)" stroke-width="1.4"/>' +
          '<ellipse cx="80" cy="70" rx="32" ry="6" fill="none" stroke="url(#' + uid + '-gold)" stroke-width="1.6"/>' +
          '<rect x="63" y="105" width="34" height="6" rx="3" fill="url(#' + uid + '-gold)"/>' +
          '<path d="M68 111 H92 L87 156 H73 Z" fill="url(#' + uid + '-body)" stroke="rgba(255, 214, 166, 0.42)" stroke-width="1.1"/>' +
          '<line x1="76" y1="114" x2="77" y2="153" stroke="rgba(255, 232, 198, 0.32)" stroke-width="1.2"/>' +
          '<line x1="84" y1="114" x2="83" y2="153" stroke="rgba(255, 232, 198, 0.32)" stroke-width="1.2"/>' +
          '<path d="M60 156 H100 L104 163 H56 Z" fill="url(#' + uid + '-gold)" opacity="0.9"/>';
        customFlameSvg =
          '<g class="candle-flame-group">' +
            '<path d="M71 22 C79 34, 80 50, 72 60 C62 52, 62 34, 71 22 Z" fill="url(#' + uid + '-flame)" opacity="0.88"/>' +
            '<path d="M89 22 C98 34, 98 52, 88 60 C80 50, 81 34, 89 22 Z" fill="url(#' + uid + '-flame)" opacity="0.88"/>' +
            '<path d="M80 10 C94 30, 94 54, 80 62 C66 54, 66 30, 80 10 Z" fill="url(#' + uid + '-flame)"/>' +
            '<path class="candle-flame-inner" d="M80 28 C87 39, 87 53, 80 58 C73 53, 73 39, 80 28 Z" fill="' + preset.flameInner + '"/>' +
          '</g>';
        break;

      case 'pro_sakura_lantern':
        // 1. «Фонарь Сакуры» — высокий шестиугольный японский фонарь сёдзи с крышей-пагодой и веткой сакуры
        flameTopY = 50; wickTopY = 86; wickBotY = 98; haloCy = 74; meltScale = 0.42; meltDrop = 16; shadowRx = 44;
        vesselBackSvg =
          '<circle cx="80" cy="108" r="54" fill="url(#' + uid + '-halo)" opacity="0.34"/>' +
          '<path d="M52 70 L60 66 H100 L108 70 L112 146 L96 154 H64 L48 146 Z" fill="rgba(255,168,214,0.22)" stroke="#4c2032" stroke-width="1.5"/>' +
          '<path d="M40 152 L54 146 H106 L120 152 L114 160 H46 Z" fill="#2d1422" stroke="url(#' + uid + '-gold)" stroke-width="1.3"/>';
        bodyInnerSvg =
          '<g class="candle-burn-body">' +
            '<polygon points="56,74 104,74 107,144 94,150 66,150 53,144" fill="url(#' + uid + '-body)" opacity="0.88"/>' +
            '<radialGradient id="' + uid + '-shoji" cx="50%" cy="46%" r="54%">' +
              '<stop offset="0%" stop-color="#fff0f7" stop-opacity="0.92"/>' +
              '<stop offset="52%" stop-color="#ffadd6" stop-opacity="0.62"/>' +
              '<stop offset="100%" stop-color="#8b2b5a" stop-opacity="0.24"/>' +
            '</radialGradient>' +
            '<polygon points="56,74 104,74 107,144 94,150 66,150 53,144" fill="url(#' + uid + '-shoji)"/>' +
          '</g>';
        vesselFrontSvg =
          '<path d="M80 26 L84 36 H76 Z" fill="url(#' + uid + '-gold)"/>' +
          '<path d="M26 66 Q52 54 80 38 Q108 54 134 66 Q116 70 108 72 H52 Q44 70 26 66 Z" fill="#26111e" stroke="url(#' + uid + '-gold)" stroke-width="1.5" stroke-linejoin="round"/>' +
          '<path d="M36 69 Q80 61 124 69 L114 75 H46 Z" fill="#461b33" stroke="#ffbedf" stroke-width="1.1"/>' +
          '<polygon points="52,72 108,72 112,146 96,154 64,154 48,146" fill="url(#' + uid + '-glass)" stroke="#3b172a" stroke-width="2.2"/>' +
          '<path d="M64 72 L65 154 M96 72 L95 154 M50 102 H110 M49 128 H111" stroke="#3b172a" stroke-width="1.6"/>' +
          '<path d="M64 72 L65 154 M96 72 L95 154" stroke="url(#' + uid + '-gold)" stroke-width="0.7" opacity="0.7"/>' +
          '<path d="M52 136 Q68 124 78 116 Q88 108 104 94 M76 117 Q84 122 96 120" stroke="#361426" stroke-width="1.9" stroke-linecap="round" fill="none"/>' +
          '<circle cx="72" cy="119" r="3.4" fill="#ffe6f3"/><circle cx="88" cy="106" r="3.8" fill="#ffb8dc"/><circle cx="98" cy="96" r="3.2" fill="#fff2f8"/><circle cx="93" cy="121" r="3" fill="#ffc8e4"/>';
        customFlameSvg =
          '<g class="candle-flame-group">' +
            '<path d="M80 54 C91 67, 91 84, 80 90 C69 84, 69 67, 80 54 Z" fill="url(#' + uid + '-flame)"/>' +
            '<path class="candle-flame-inner" d="M80 65 C85 73, 85 83, 80 87 C75 83, 75 73, 80 65 Z" fill="#ffffff"/>' +
          '</g>';
        break;

      case 'pro_astral_crystal':
        // 2. «Астральный кристалл» — парящий вертикальный гранёный алмазный октаэдр над лунным кольцом-подставкой
        flameTopY = 6; wickTopY = 44; wickBotY = 56; haloCy = 30; meltScale = 0.48; meltDrop = 18; shadowRx = 36;
        vesselBackSvg =
          '<circle cx="80" cy="102" r="56" fill="url(#' + uid + '-halo)" opacity="0.4"/>' +
          '<path d="M50 156 A32 10 0 1 0 110 156 A26 7 0 1 1 50 156 Z" fill="rgba(182,196,255,0.68)"/>' +
          '<ellipse cx="80" cy="158" rx="34" ry="6.2" fill="none" stroke="rgba(166,154,255,0.75)" stroke-width="1.5"/>';
        bodyInnerSvg =
          '<g class="candle-burn-body">' +
            '<polygon points="80,54 114,102 80,150 46,102" fill="url(#' + uid + '-body)"/>' +
            '<polygon points="80,54 114,102 80,108" fill="rgba(218,224,255,0.42)"/>' +
            '<polygon points="80,54 46,102 80,108" fill="rgba(116,108,238,0.45)"/>' +
            '<polygon points="80,150 114,102 80,108" fill="rgba(68,54,178,0.62)"/>' +
            '<polygon points="80,150 46,102 80,108" fill="rgba(148,132,255,0.36)"/>' +
            '<circle cx="80" cy="102" r="16" fill="url(#' + uid + '-halo)" opacity="0.72"/>' +
          '</g>';
        vesselFrontSvg =
          '<polygon points="80,54 114,102 80,150 46,102" fill="url(#' + uid + '-glass)" stroke="#dcd8ff" stroke-width="1.6" stroke-linejoin="round"/>' +
          '<path d="M80 54 V150 M46 102 L80 108 L114 102 M63 78 L80 108 L97 78 M63 126 L80 108 L97 126" stroke="rgba(232,238,255,0.52)" stroke-width="1.1"/>' +
          '<polygon points="80,86 84,98 96,102 84,106 80,118 76,106 64,102 76,98" fill="#ffffff"/>' +
          '<circle cx="64" cy="86" r="1.7" fill="#a8dcff"/><circle cx="98" cy="118" r="1.7" fill="#e6c8ff"/>';
        customFlameSvg =
          '<g class="candle-flame-group">' +
            '<path d="M80 6 C94 23, 94 42, 80 48 C66 42, 66 23, 80 6 Z" fill="url(#' + uid + '-flame)"/>' +
            '<polygon points="80,16 83.5,27 93,31 83.5,35 80,45 76.5,35 67,31 76.5,27" fill="#ffffff"/>' +
          '</g>';
        break;

      case 'pro_plasma_heart':
        // 3. «Плазменное сердце» — футуристичная прозрачная цилиндрическая колба с металлическими кольцами и парящей плазменной сферой
        flameTopY = 8; wickTopY = 48; wickBotY = 60; haloCy = 34; meltScale = 0.4; meltDrop = 14; shadowRx = 42;
        vesselBackSvg =
          '<circle cx="80" cy="110" r="52" fill="url(#' + uid + '-halo)" opacity="0.4"/>' +
          '<rect x="52" y="64" width="56" height="88" rx="8" fill="rgba(34,218,255,0.12)" stroke="rgba(128,246,255,0.5)" stroke-width="1.4"/>' +
          '<rect x="46" y="148" width="68" height="12" rx="5" fill="#18233a" stroke="#76f4ff" stroke-width="1.4"/>' +
          '<rect x="48" y="60" width="64" height="10" rx="4" fill="#18233a" stroke="#76f4ff" stroke-width="1.4"/>';
        bodyInnerSvg =
          '<g class="candle-burn-body">' +
            '<radialGradient id="' + uid + '-plasma" cx="44%" cy="40%" r="58%">' +
              '<stop offset="0%" stop-color="#ffffff"/>' +
              '<stop offset="35%" stop-color="#6ef6ff"/>' +
              '<stop offset="72%" stop-color="#ff48c8"/>' +
              '<stop offset="100%" stop-color="#4e1878" stop-opacity="0.2"/>' +
            '</radialGradient>' +
            '<circle cx="80" cy="108" r="24" fill="url(#' + uid + '-plasma)"/>' +
            '<ellipse cx="80" cy="108" rx="28" ry="9" transform="rotate(-24 80 108)" fill="none" stroke="#88faff" stroke-width="1.5"/>' +
            '<ellipse cx="80" cy="108" rx="28" ry="9" transform="rotate(24 80 108)" fill="none" stroke="#ff76dc" stroke-width="1.5"/>' +
          '</g>';
        vesselFrontSvg =
          '<rect x="52" y="64" width="56" height="88" rx="8" fill="url(#' + uid + '-glass)" stroke="rgba(164,250,255,0.78)" stroke-width="1.4"/>' +
          '<path d="M56 106 L65 101 L71 108 L64 116 M104 106 L95 101 L89 109 L97 116 M74 74 L80 84 L86 74 M74 142 L80 132 L86 142" stroke="#96fcff" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>' +
          '<line x1="52" y1="65" x2="108" y2="65" stroke="#ff6ad4" stroke-width="1.8"/>' +
          '<line x1="52" y1="154" x2="108" y2="154" stroke="#6ef6ff" stroke-width="1.8"/>' +
          '<line x1="60" y1="70" x2="60" y2="146" stroke="rgba(255,255,255,0.28)" stroke-width="2" stroke-linecap="round"/>';
        customFlameSvg =
          '<g class="candle-flame-group">' +
            '<path d="M80 8 C96 24, 96 44, 80 52 C64 44, 64 24, 80 8 Z" fill="url(#' + uid + '-flame)"/>' +
            '<path class="candle-flame-inner" d="M80 20 C87 31, 87 43, 80 48 C73 43, 73 31, 80 20 Z" fill="#ffffff"/>' +
          '</g>';
        break;

      case 'pro_northern_crown':
        // 4. «Северная корона» — высокая многогранная ледяная колонна-айсберг с острыми пиками и северным сиянием внутри
        flameTopY = 10; wickTopY = 52; wickBotY = 66; haloCy = 36; meltScale = 0.5; meltDrop = 24; shadowRx = 42;
        vesselBackSvg =
          '<circle cx="80" cy="104" r="54" fill="url(#' + uid + '-halo)" opacity="0.38"/>' +
          '<polygon points="48,158 42,96 50,66 62,84 72,58 80,76 89,54 99,82 110,64 118,96 112,158" fill="rgba(104,244,224,0.18)" stroke="rgba(182,255,248,0.72)" stroke-width="1.4" stroke-linejoin="round"/>';
        bodyInnerSvg =
          '<g class="candle-burn-body">' +
            '<polygon points="52,155 47,96 54,72 64,88 73,65 80,80 89,62 98,86 107,70 113,96 108,155" fill="url(#' + uid + '-body)"/>' +
            '<path d="M48 112 Q68 96 86 112 T112 106 L110 128 Q90 138 72 122 T49 128 Z" fill="rgba(118,255,222,0.52)"/>' +
            '<path d="M50 130 Q72 116 90 132 T110 126 L108 148 Q86 156 52 148 Z" fill="rgba(148,118,255,0.46)"/>' +
          '</g>';
        vesselFrontSvg =
          '<polygon points="48,158 42,96 50,66 62,84 72,58 80,76 89,54 99,82 110,64 118,96 112,158" fill="url(#' + uid + '-glass)" stroke="#d8fffb" stroke-width="1.5" stroke-linejoin="round"/>' +
          '<path d="M50 66 L58 156 M72 58 L74 156 M89 54 L88 156 M110 64 L102 156" stroke="rgba(232,255,252,0.5)" stroke-width="1.15"/>' +
          '<polygon points="46,158 114,158 122,163 38,163" fill="rgba(164,248,255,0.34)" stroke="rgba(220,255,255,0.68)" stroke-width="1.1"/>';
        customFlameSvg =
          '<g class="candle-flame-group">' +
            '<path d="M80 8 C94 26, 94 48, 80 56 C66 48, 66 26, 80 8 Z" fill="url(#' + uid + '-flame)"/>' +
            '<path class="candle-flame-inner" d="M80 22 C86 33, 86 46, 80 52 C74 46, 74 33, 80 22 Z" fill="#ffffff"/>' +
          '</g>';
        break;

      case 'pro_solar_eclipse':
        // 5. «Солнечное затмение» — чёрный обсидиановый диск/сфера над тонким золотым шпилем-подставкой с солнечной короной и протуберанцами
        flameTopY = 6; wickTopY = 46; wickBotY = 58; haloCy = 30; meltScale = 0.35; meltDrop = 10; shadowRx = 34;
        vesselBackSvg =
          '<radialGradient id="' + uid + '-corona" cx="50%" cy="50%" r="50%">' +
            '<stop offset="48%" stop-color="#fff4c4" stop-opacity="0.98"/>' +
            '<stop offset="62%" stop-color="#ffbe3b" stop-opacity="0.82"/>' +
            '<stop offset="80%" stop-color="#f95316" stop-opacity="0.34"/>' +
            '<stop offset="100%" stop-color="#f95316" stop-opacity="0"/>' +
          '</radialGradient>' +
          '<circle cx="80" cy="96" r="54" fill="url(#' + uid + '-corona)"/>' +
          '<path d="M40 82 Q30 70 46 64 M120 82 Q132 72 116 62 M44 114 Q32 126 50 128 M116 114 Q128 126 110 128" stroke="#ffd268" stroke-width="2" stroke-linecap="round" fill="none" opacity="0.88"/>' +
          '<path d="M77 132 L80 158 L83 132 Z" fill="url(#' + uid + '-gold)"/>' +
          '<ellipse cx="80" cy="160" rx="22" ry="4.5" fill="url(#' + uid + '-gold)"/>' +
          '<path d="M62 128 Q80 138 98 128" fill="none" stroke="url(#' + uid + '-gold)" stroke-width="2" stroke-linecap="round"/>';
        bodyInnerSvg =
          '<g class="candle-burn-body">' +
            '<circle cx="80" cy="96" r="29" fill="#07080d" stroke="#ffe596" stroke-width="2.4"/>' +
          '</g>';
        vesselFrontSvg =
          '<circle cx="80" cy="96" r="29" fill="url(#' + uid + '-glass)" opacity="0.55"/>' +
          '<circle cx="80" cy="96" r="30.5" fill="none" stroke="#fff6d4" stroke-width="1.3"/>' +
          '<circle cx="104" cy="76" r="3.4" fill="#ffffff"/>' +
          '<path d="M104 66 V86 M94 76 H114" stroke="#fff4cc" stroke-width="1.4" stroke-linecap="round"/>';
        customFlameSvg =
          '<g class="candle-flame-group">' +
            '<path d="M80 6 C96 24, 96 44, 80 51 C64 44, 64 24, 80 6 Z" fill="url(#' + uid + '-flame)"/>' +
            '<path class="candle-flame-inner" d="M80 18 C87 30, 87 42, 80 47 C73 42, 73 30, 80 18 Z" fill="#ffffff"/>' +
          '</g>';
        break;

      case 'patron_gold':
        // 6. «Меценат» (Легендарная) — вытянутый парящий золотисто-хрустальный обелиск в ажурной золотой короне-оправе (никакой чаши!)
        flameTopY = 2; wickTopY = 46; wickBotY = 58; haloCy = 28; meltScale = 0.44; meltDrop = 16; shadowRx = 36;
        vesselBackSvg =
          '<circle cx="80" cy="92" r="60" fill="url(#' + uid + '-halo)" opacity="0.46"/>' +
          '<ellipse class="candle-patron-orbit" cx="80" cy="108" rx="52" ry="13" transform="rotate(-14 80 108)" fill="none" stroke="url(#' + uid + '-gold)" stroke-width="1.6" stroke-dasharray="6 4"/>' +
          '<ellipse cx="80" cy="162" rx="26" ry="5" fill="rgba(255,218,112,0.24)" stroke="url(#' + uid + '-gold)" stroke-width="1.6"/>' +
          '<polygon points="80,150 92,160 80,164 68,160" fill="url(#' + uid + '-gold)"/>';
        bodyInnerSvg =
          '<g class="candle-burn-body">' +
            '<polygon points="80,54 94,68 90,136 80,150 70,136 66,68" fill="url(#' + uid + '-body)"/>' +
            '<polygon points="80,54 94,68 80,78 66,68" fill="#fff6d4"/>' +
            '<polygon points="80,78 94,68 90,136 80,150" fill="rgba(255,222,126,0.34)"/>' +
          '</g>';
        vesselFrontSvg =
          '<polygon points="80,54 94,68 90,136 80,150 70,136 66,68" fill="url(#' + uid + '-glass)" stroke="url(#' + uid + '-gold)" stroke-width="1.9" stroke-linejoin="round"/>' +
          '<path d="M58 78 L65 62 L73 72 L80 56 L87 72 L95 62 L102 78" fill="none" stroke="url(#' + uid + '-gold)" stroke-width="2" stroke-linejoin="round"/>' +
          '<path d="M58 78 L62 134 L80 152 L98 134 L102 78" fill="none" stroke="url(#' + uid + '-gold)" stroke-width="1.35"/>' +
          '<path d="M58 78 L66 68 M102 78 L94 68 M60 106 L68 102 M100 106 L92 102 M62 134 L70 136 M98 134 L90 136" stroke="url(#' + uid + '-gold)" stroke-width="1.2"/>' +
          '<path d="M80 54 V150 M66 68 L80 78 L94 68" stroke="rgba(255,252,232,0.68)" stroke-width="1.2"/>' +
          '<polygon points="80,92 84,102 92,106 84,110 80,120 76,110 68,106 76,102" fill="#ffffff"/>' +
          '<circle cx="44" cy="116" r="2.4" fill="#ffe694"/><circle cx="116" cy="98" r="2.2" fill="#fff7d2"/>';
        customFlameSvg =
          '<g class="candle-flame-group">' +
            '<path d="M80 2 C98 22, 98 44, 80 52 C62 44, 62 22, 80 2 Z" fill="url(#' + uid + '-flame)"/>' +
            '<path class="candle-flame-inner" d="M80 13 C90 27, 90 42, 80 48 C70 42, 70 27, 80 13 Z" fill="#fff8d4"/>' +
            '<path class="candle-flame-inner" d="M80 23 C85 32, 85 41, 80 45 C75 41, 75 32, 80 23 Z" fill="#ffffff"/>' +
          '</g>';
        break;

      case 'week_of_fire':
      default:
        // Огненная чаша-жаровня с ярким пламенем феникса
        flameTopY = 20; wickTopY = 76; wickBotY = 88; haloCy = 56; meltScale = 0.36; meltDrop = 14; shadowRx = 52;
        vesselBackSvg =
          '<ellipse cx="80" cy="96" rx="50" ry="10" fill="rgba(255, 138, 46, 0.24)" stroke="url(#' + uid + '-gold)" stroke-width="1.3"/>';
        bodyInnerSvg =
          '<g class="candle-burn-body">' +
            '<path d="M36 98 L124 98 C118 128, 102 138, 80 138 C58 138, 42 128, 36 98 Z" fill="url(#' + uid + '-body)"/>' +
            '<ellipse cx="80" cy="97" rx="44" ry="8" fill="' + preset.waxTop + '" opacity="0.9"/>' +
          '</g>';
        vesselFrontSvg =
          '<path d="M28 96 C30 128, 50 144, 80 144 C110 144, 130 128, 132 96 C120 106, 102 108, 80 108 C58 108, 40 106, 28 96 Z" fill="#1e1414" fill-opacity="0.92" stroke="url(#' + uid + '-gold)" stroke-width="1.45"/>' +
          '<path d="M46 116 L54 128 M64 118 L68 134 M80 119 V136 M96 118 L92 134 M114 116 L106 128" stroke="url(#' + uid + '-flame)" stroke-width="2" stroke-linecap="round" opacity="0.88"/>' +
          '<path d="M56 142 L48 162 H62 L68 144 M104 142 L112 162 H98 L92 144 M74 144 L72 162 H88 L86 144" fill="#231614" stroke="url(#' + uid + '-gold)" stroke-width="1.2" stroke-linejoin="round"/>';
        customFlameSvg =
          '<g class="candle-flame-group">' +
            '<path d="M58 40 C68 50, 72 68, 66 80 C52 74, 48 56, 58 40 Z" fill="url(#' + uid + '-flame)" opacity="0.86"/>' +
            '<path d="M102 40 C112 56, 108 74, 94 80 C88 68, 92 50, 102 40 Z" fill="url(#' + uid + '-flame)" opacity="0.86"/>' +
            '<path d="M80 18 C96 40, 96 68, 80 82 C64 68, 64 40, 80 18 Z" fill="url(#' + uid + '-flame)"/>' +
            '<path class="candle-flame-inner" d="M80 38 C88 52, 88 68, 80 76 C72 68, 72 52, 80 38 Z" fill="' + preset.flameInner + '"/>' +
          '</g>';
        break;
    }

    const styleAttr = 'style="--burn-progress:' + progress.toFixed(4) +
      ';--melt-scale:' + meltScale + ';--melt-drop:' + meltDrop + 'px"';

    const igniteBurst =
      '<g class="candle-ignite-burst">' +
        '<circle cx="80" cy="' + haloCy + '" r="16" fill="' + preset.halo[0] + '" fill-opacity="0.34"/>' +
        '<line x1="80" y1="' + (haloCy - 24) + '" x2="80" y2="' + (haloCy - 13) + '" stroke="' + preset.flame[0] + '" stroke-width="2" stroke-linecap="round"/>' +
        '<line x1="59" y1="' + (haloCy - 12) + '" x2="68" y2="' + (haloCy - 5) + '" stroke="' + preset.flame[1] + '" stroke-width="1.8" stroke-linecap="round"/>' +
        '<line x1="101" y1="' + (haloCy - 12) + '" x2="92" y2="' + (haloCy - 5) + '" stroke="' + preset.flame[1] + '" stroke-width="1.8" stroke-linecap="round"/>' +
        '<line x1="63" y1="' + (haloCy + 10) + '" x2="71" y2="' + (haloCy + 4) + '" stroke="' + preset.halo[0] + '" stroke-width="1.5" stroke-linecap="round"/>' +
        '<line x1="97" y1="' + (haloCy + 10) + '" x2="89" y2="' + (haloCy + 4) + '" stroke="' + preset.halo[0] + '" stroke-width="1.5" stroke-linecap="round"/>' +
      '</g>';

    const patronSparklesSvg = (!isThumb && preset.hasPatronSparkles)
      ? '<circle class="candle-spark-patron" cx="48" cy="64" r="2.4" fill="#fff3b8"/>' +
        '<circle class="candle-spark-patron candle-spark-patron-2" cx="112" cy="58" r="2.2" fill="#ffd970"/>' +
        '<circle class="candle-spark-patron candle-spark-patron-3" cx="62" cy="34" r="1.9" fill="#ffffff"/>' +
        '<circle class="candle-spark-patron candle-spark-patron-4" cx="98" cy="38" r="2.1" fill="#ffe694"/>'
      : '';

    const starsSvg = (!isThumb && preset.hasStars)
      ? '<circle class="candle-spark" cx="44" cy="46" r="2.2" fill="' + preset.flame[0] + '"/>' +
        '<circle class="candle-spark candle-spark-2" cx="116" cy="38" r="2" fill="' + preset.flame[1] + '"/>' +
        '<circle class="candle-spark candle-spark-3" cx="56" cy="26" r="1.8" fill="' + preset.halo[0] + '"/>' +
        patronSparklesSvg
      : patronSparklesSvg;

    const flameMarkup = customFlameSvg || (
      '<g class="candle-flame-group">' +
        '<path d="M80 ' + flameTopY + ' C93 ' + (flameTopY + 18) + ', 93 ' + (flameTopY + 38) + ', 80 ' + (flameTopY + 44) + ' C67 ' + (flameTopY + 38) + ', 67 ' + (flameTopY + 18) + ', 80 ' + flameTopY + ' Z" fill="url(#' + uid + '-flame)"/>' +
        '<path class="candle-flame-inner" d="M80 ' + (flameTopY + 17) + ' C86 ' + (flameTopY + 26) + ', 86 ' + (flameTopY + 37) + ', 80 ' + (flameTopY + 40) + ' C74 ' + (flameTopY + 37) + ', 74 ' + (flameTopY + 26) + ', 80 ' + (flameTopY + 17) + ' Z" fill="' + preset.flameInner + '"/>' +
      '</g>'
    );

    const matchRitualSvg =
      '<g class="candle-match-ritual">' +
        '<line x1="88" y1="' + (wickTopY - 2) + '" x2="140" y2="' + (wickTopY - 19) + '" stroke="#caa16d" stroke-width="2.8" stroke-linecap="round"/>' +
        '<circle cx="87" cy="' + (wickTopY - 2) + '" r="3.4" fill="#d94e2a"/>' +
        '<circle cx="86" cy="' + (wickTopY - 4) + '" r="10" fill="' + preset.halo[0] + '" fill-opacity="0.34"/>' +
        '<path d="M86 ' + (wickTopY - 15) + ' C91 ' + (wickTopY - 9) + ', 91 ' + (wickTopY - 1) + ', 86 ' + (wickTopY + 1) + ' C81 ' + (wickTopY - 1) + ', 81 ' + (wickTopY - 9) + ', 86 ' + (wickTopY - 15) + ' Z" fill="#ffd26a"/>' +
        '<path d="M86 ' + (wickTopY - 9) + ' C88.4 ' + (wickTopY - 6) + ', 88.4 ' + (wickTopY - 2) + ', 86 ' + (wickTopY - 1) + ' C83.6 ' + (wickTopY - 2) + ', 83.6 ' + (wickTopY - 6) + ', 86 ' + (wickTopY - 9) + ' Z" fill="#ffffff"/>' +
      '</g>';

    return (
      '<svg class="' + cls + '" ' + styleAttr + ' viewBox="0 0 160 185" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<defs>' +
          '<radialGradient id="' + uid + '-halo" cx="50%" cy="50%" r="50%">' +
            '<stop offset="0%" stop-color="' + preset.halo[0] + '" stop-opacity="0.82"/>' +
            '<stop offset="58%" stop-color="' + preset.halo[1] + '" stop-opacity="0.24"/>' +
            '<stop offset="100%" stop-color="' + preset.halo[1] + '" stop-opacity="0"/>' +
          '</radialGradient>' +
          '<linearGradient id="' + uid + '-body" x1="0%" y1="0%" x2="100%" y2="0%">' +
            '<stop offset="0%" stop-color="' + preset.body[0] + '"/>' +
            '<stop offset="38%" stop-color="' + preset.body[1] + '"/>' +
            '<stop offset="100%" stop-color="' + preset.body[2] + '"/>' +
          '</linearGradient>' +
          '<linearGradient id="' + uid + '-glass" x1="0%" y1="0%" x2="100%" y2="0%">' +
            '<stop offset="0%" stop-color="rgba(255,255,255,0.3)"/>' +
            '<stop offset="22%" stop-color="rgba(255,255,255,0.06)"/>' +
            '<stop offset="78%" stop-color="rgba(255,255,255,0.05)"/>' +
            '<stop offset="100%" stop-color="rgba(255,255,255,0.24)"/>' +
          '</linearGradient>' +
          '<linearGradient id="' + uid + '-ceramic" x1="0%" y1="0%" x2="100%" y2="100%">' +
            '<stop offset="0%" stop-color="#3c4640"/>' +
            '<stop offset="45%" stop-color="#272e2a"/>' +
            '<stop offset="100%" stop-color="#191e1c"/>' +
          '</linearGradient>' +
          '<linearGradient id="' + uid + '-gold" x1="0%" y1="0%" x2="100%" y2="0%">' +
            '<stop offset="0%" stop-color="#c89238"/>' +
            '<stop offset="50%" stop-color="#fff0b8"/>' +
            '<stop offset="100%" stop-color="#b87e28"/>' +
          '</linearGradient>' +
          '<linearGradient id="' + uid + '-flame" x1="0%" y1="0%" x2="0%" y2="100%">' +
            '<stop offset="0%" stop-color="' + preset.flame[0] + '"/>' +
            '<stop offset="46%" stop-color="' + preset.flame[1] + '"/>' +
            '<stop offset="100%" stop-color="' + preset.flame[2] + '"/>' +
          '</linearGradient>' +
        '</defs>' +
        '<ellipse cx="80" cy="166" rx="' + shadowRx + '" ry="7.2" fill="rgba(0,0,0,0.4)"/>' +
        vesselBackSvg +
        bodyInnerSvg +
        '<g class="candle-burn-top">' +
          '<circle class="candle-flame-halo" cx="80" cy="' + haloCy + '" r="50" fill="url(#' + uid + '-halo)"/>' +
          igniteBurst +
          '<path class="candle-smoke" d="M80 ' + (wickTopY - 4) + ' C76 ' + (wickTopY - 14) + ', 85 ' + (wickTopY - 22) + ', 79 ' + (wickTopY - 32) + '" stroke="rgba(225,232,244,0.62)" stroke-width="2" stroke-linecap="round"/>' +
          '<path class="candle-smoke-2" d="M82 ' + (wickTopY - 6) + ' C87 ' + (wickTopY - 18) + ', 76 ' + (wickTopY - 26) + ', 83 ' + (wickTopY - 38) + '" stroke="rgba(210,222,240,0.44)" stroke-width="1.6" stroke-linecap="round"/>' +
          '<line class="candle-wick-line" x1="80" y1="' + wickTopY + '" x2="80" y2="' + wickBotY + '" stroke="#363940" stroke-width="2.2" stroke-linecap="round"/>' +
          flameMarkup +
          matchRitualSvg +
          '<circle class="candle-wick-hitbox" cx="80" cy="' + wickTopY + '" r="26" fill="transparent"/>' +
        '</g>' +
        vesselFrontSvg +
        starsSvg +
      '</svg>'
    );
  }

  function getStopwatchTierById(swId) {
    return STOPWATCH_TIERS.find(function (t) { return t.id === swId; }) || STOPWATCH_TIERS[0];
  }

  function getActiveStopwatchPreset() {
    const focusData = Storage.getFocusData();
    const chosen = focusData.activeStopwatchId || state.stopwatch.activeStopwatchId || 'sw_classic';
    const owned = Array.isArray(focusData.ownedStopwatches) ? focusData.ownedStopwatches : ['sw_classic'];
    return getStopwatchTierById(owned.includes(chosen) ? chosen : 'sw_classic');
  }

  /**
   * 5 уникальных векторных SVG-свечей для Секундомера (отчётливые силуэты, редкости и характер пламени, 60 FPS GPU).
   */
  function buildStopwatchCandleSvg(swId, uid, options) {
    const opts = options || {};
    const preset = getStopwatchTierById(swId);
    const lit = Boolean(opts.lit);
    const paused = Boolean(opts.paused);
    const isThumb = Boolean(opts.isThumbnail);
    const cls = 'candle-svg sw-candle-svg' + (isThumb ? ' candle-svg-thumb' : '') + (lit ? ' is-lit' : '') + (paused ? ' is-paused' : '');

    let flameTopY = 18;
    let wickTopY = 58;
    let wickBotY = 70;
    let haloCy = 46;
    let vesselBackSvg = '';
    let bodyInnerSvg = '';
    let vesselFrontSvg = '';
    let customFlameSvg = null;

    switch (preset.id) {
      case 'sw_classic':
        // 1. Классическая свеча — чистый стеклянный цилиндр для свободного отсчёта
        flameTopY = 20; wickTopY = 60; wickBotY = 72; haloCy = 48;
        vesselBackSvg = '<rect x="52" y="72" width="56" height="86" rx="11" fill="rgba(220,234,255,0.12)" stroke="rgba(255,255,255,0.34)" stroke-width="1.2"/>';
        bodyInnerSvg =
          '<g class="candle-burn-body">' +
            '<rect x="56" y="78" width="48" height="76" rx="8" fill="url(#' + uid + '-body)"/>' +
            '<ellipse cx="80" cy="78.5" rx="24" ry="5" fill="' + preset.waxTop + '"/>' +
          '</g>';
        vesselFrontSvg =
          '<rect x="52" y="72" width="56" height="86" rx="11" fill="url(#' + uid + '-glass)" stroke="rgba(255,255,255,0.48)" stroke-width="1.2"/>' +
          '<ellipse cx="80" cy="72" rx="28" ry="5.5" fill="none" stroke="rgba(255,255,255,0.52)" stroke-width="1.2"/>';
        break;

      case 'sw_amber_beacon':
        // 2. Янтарный маяк — ребристая башня маяка с медными обручами и ярким лучом
        flameTopY = 16; wickTopY = 58; wickBotY = 70; haloCy = 42;
        vesselBackSvg =
          '<path d="M56 72 L104 72 L114 156 L46 156 Z" fill="rgba(242,162,56,0.18)" stroke="rgba(255,204,126,0.44)" stroke-width="1.3"/>';
        bodyInnerSvg =
          '<g class="candle-burn-body">' +
            '<path d="M60 76 L100 76 L109 152 L51 152 Z" fill="url(#' + uid + '-body)"/>' +
            '<ellipse cx="80" cy="76.5" rx="20" ry="4.6" fill="' + preset.waxTop + '"/>' +
          '</g>';
        vesselFrontSvg =
          '<path d="M56 72 L104 72 L114 156 L46 156 Z" fill="url(#' + uid + '-glass)" stroke="rgba(255,212,140,0.56)" stroke-width="1.3"/>' +
          '<rect x="49" y="102" width="62" height="5" rx="2.5" fill="url(#' + uid + '-gold)"/>' +
          '<rect x="44" y="130" width="72" height="5" rx="2.5" fill="url(#' + uid + '-gold)"/>' +
          '<rect x="40" y="154" width="80" height="8" rx="4" fill="url(#' + uid + '-gold)"/>';
        break;

      case 'sw_crystal_lantern':
        // 3. Хрустальный фонарь — огранённая призма на подставке с сапфировым огнём
        flameTopY = 18; wickTopY = 60; wickBotY = 72; haloCy = 46;
        vesselBackSvg =
          '<polygon points="50,74 110,74 120,108 106,154 54,154 40,108" fill="rgba(96,204,255,0.16)" stroke="rgba(186,236,255,0.52)" stroke-width="1.3"/>';
        bodyInnerSvg =
          '<g class="candle-burn-body">' +
            '<polygon points="56,79 104,79 112,108 100,149 60,149 48,108" fill="url(#' + uid + '-body)"/>' +
            '<polygon points="56,79 80,73 104,79 80,85" fill="' + preset.waxTop + '"/>' +
          '</g>';
        vesselFrontSvg =
          '<polygon points="50,74 110,74 120,108 106,154 54,154 40,108" fill="url(#' + uid + '-glass)" stroke="rgba(210,245,255,0.72)" stroke-width="1.4"/>' +
          '<polyline points="50,74 68,108 54,154" stroke="rgba(232,250,255,0.55)" stroke-width="1.2" fill="none"/>' +
          '<polyline points="110,74 92,108 106,154" stroke="rgba(232,250,255,0.55)" stroke-width="1.2" fill="none"/>' +
          '<rect x="48" y="154" width="64" height="8" rx="4" fill="rgba(176,234,255,0.28)" stroke="rgba(220,248,255,0.56)" stroke-width="1.2"/>';
        break;

      case 'sw_astral_torch':
        // 4. Астральный факел — астрономические кольца орбит + двойное неоново-астральное пламя
        flameTopY = 14; wickTopY = 62; wickBotY = 74; haloCy = 44;
        vesselBackSvg =
          '<ellipse cx="80" cy="112" rx="56" ry="15" transform="rotate(-18 80 112)" stroke="rgba(154,234,255,0.56)" stroke-width="1.35" fill="none"/>' +
          '<ellipse cx="80" cy="112" rx="56" ry="15" transform="rotate(18 80 112)" stroke="rgba(196,152,255,0.56)" stroke-width="1.35" fill="none"/>';
        bodyInnerSvg =
          '<g class="candle-burn-body">' +
            '<path d="M56 76 H104 L94 114 H66 Z" fill="url(#' + uid + '-body)"/>' +
            '<ellipse cx="80" cy="76" rx="24" ry="5" fill="' + preset.waxTop + '"/>' +
          '</g>';
        vesselFrontSvg =
          '<path d="M52 74 H108 L95 116 H65 Z" fill="url(#' + uid + '-glass)" stroke="rgba(222,196,255,0.68)" stroke-width="1.35"/>' +
          '<path d="M72 116 L68 156 H92 L88 116 Z" fill="url(#' + uid + '-body)" stroke="rgba(210,180,255,0.55)" stroke-width="1.2"/>' +
          '<ellipse cx="80" cy="158" rx="24" ry="5" fill="rgba(196,156,255,0.24)" stroke="rgba(232,208,255,0.62)" stroke-width="1.2"/>' +
          '<circle cx="32" cy="96" r="2.4" fill="#9beeff"/><circle cx="128" cy="128" r="2.4" fill="#d8b4fe"/>';
        customFlameSvg =
          '<g class="candle-flame-group">' +
            '<path d="M80 12 C95 30, 94 56, 80 64 C66 56, 65 30, 80 12 Z" fill="url(#' + uid + '-flame)"/>' +
            '<path d="M68 32 C76 42, 76 56, 70 63 C62 56, 62 42, 68 32 Z" fill="rgba(128,246,255,0.72)"/>' +
            '<path class="candle-flame-inner" d="M80 28 C87 38, 87 54, 80 60 C73 54, 73 38, 80 28 Z" fill="' + preset.flameInner + '"/>' +
          '</g>';
        break;

      case 'sw_ny_star':
      default:
        // 5. Новогодняя свеча-звезда — хрустальный пьедестал, золотая звезда, искры и биколор-огонь
        flameTopY = 12; wickTopY = 60; wickBotY = 72; haloCy = 42;
        vesselBackSvg =
          '<path d="M80 12 L84 22 L95 22 L86 28 L89 38 L80 32 L71 38 L74 28 L65 22 L76 22 Z" fill="none" stroke="rgba(255,232,148,0.34)" stroke-width="1"/>' +
          '<polygon points="48,74 112,74 102,124 58,124" fill="rgba(116,216,255,0.18)" stroke="rgba(232,248,255,0.65)" stroke-width="1.35"/>';
        bodyInnerSvg =
          '<g class="candle-burn-body">' +
            '<polygon points="53,79 107,79 99,120 61,120" fill="url(#' + uid + '-body)"/>' +
            '<ellipse cx="80" cy="79" rx="27" ry="5.5" fill="' + preset.waxTop + '"/>' +
          '</g>';
        vesselFrontSvg =
          '<polygon points="48,74 112,74 102,124 58,124" fill="url(#' + uid + '-glass)" stroke="rgba(232,248,255,0.78)" stroke-width="1.45"/>' +
          '<path d="M72 124 L69 152 C56 155, 44 158, 44 162 H116 C116 158, 104 155, 91 152 L88 124 Z" fill="url(#' + uid + '-glass)" stroke="url(#' + uid + '-gold)" stroke-width="1.45"/>' +
          '<ellipse cx="80" cy="74" rx="32" ry="6" fill="none" stroke="url(#' + uid + '-gold)" stroke-width="1.6"/>' +
          '<polygon points="80,88 83.2,95.5 91.5,96 85.2,101.2 87.2,109.2 80,104.8 72.8,109.2 74.8,101.2 68.5,96 76.8,95.5" fill="url(#' + uid + '-gold)" stroke="rgba(255,252,224,0.8)" stroke-width="0.9"/>' +
          '<circle cx="52" cy="96" r="1.8" fill="#ffe688"/><circle cx="108" cy="94" r="1.8" fill="#b8f0ff"/>';
        customFlameSvg =
          '<g class="candle-flame-group">' +
            '<path d="M80 10 C95 30, 95 54, 80 62 C65 54, 65 30, 80 10 Z" fill="url(#' + uid + '-flame)"/>' +
            '<path class="candle-flame-inner" d="M80 26 C86 38, 86 52, 80 57 C74 52, 74 38, 80 26 Z" fill="' + preset.flameInner + '"/>' +
          '</g>';
        break;
    }

    const igniteBurst =
      '<g class="candle-ignite-burst">' +
        '<circle cx="80" cy="' + haloCy + '" r="16" fill="' + preset.halo[0] + '" fill-opacity="0.34"/>' +
        '<line x1="80" y1="' + (haloCy - 24) + '" x2="80" y2="' + (haloCy - 13) + '" stroke="' + preset.flame[0] + '" stroke-width="2" stroke-linecap="round"/>' +
        '<line x1="59" y1="' + (haloCy - 12) + '" x2="68" y2="' + (haloCy - 5) + '" stroke="' + preset.flame[1] + '" stroke-width="1.8" stroke-linecap="round"/>' +
        '<line x1="101" y1="' + (haloCy - 12) + '" x2="92" y2="' + (haloCy - 5) + '" stroke="' + preset.flame[1] + '" stroke-width="1.8" stroke-linecap="round"/>' +
      '</g>';

    const patronSparklesSvg = (!isThumb && preset.hasPatronSparkles)
      ? '<circle class="candle-spark-patron" cx="50" cy="64" r="2.5" fill="#fff3b8"/>' +
        '<circle class="candle-spark-patron candle-spark-patron-2" cx="110" cy="58" r="2.2" fill="#ffd970"/>' +
        '<circle class="candle-spark-patron candle-spark-patron-3" cx="64" cy="36" r="1.9" fill="#ffffff"/>' +
        '<circle class="candle-spark-patron candle-spark-patron-4" cx="98" cy="40" r="2.1" fill="#ffe694"/>'
      : '';

    const starsSvg = (!isThumb && preset.hasStars)
      ? '<circle class="candle-spark" cx="42" cy="48" r="2.2" fill="' + preset.flame[0] + '"/>' +
        '<circle class="candle-spark candle-spark-2" cx="118" cy="40" r="2.1" fill="' + preset.flame[1] + '"/>' +
        '<circle class="candle-spark candle-spark-3" cx="56" cy="24" r="1.8" fill="' + preset.halo[0] + '"/>' +
        patronSparklesSvg
      : patronSparklesSvg;

    const flameMarkup = customFlameSvg || (
      '<g class="candle-flame-group">' +
        '<path d="M80 ' + flameTopY + ' C93 ' + (flameTopY + 18) + ', 93 ' + (flameTopY + 38) + ', 80 ' + (flameTopY + 44) + ' C67 ' + (flameTopY + 38) + ', 67 ' + (flameTopY + 18) + ', 80 ' + flameTopY + ' Z" fill="url(#' + uid + '-flame)"/>' +
        '<path class="candle-flame-inner" d="M80 ' + (flameTopY + 17) + ' C86 ' + (flameTopY + 26) + ', 86 ' + (flameTopY + 37) + ', 80 ' + (flameTopY + 40) + ' C74 ' + (flameTopY + 37) + ', 74 ' + (flameTopY + 26) + ', 80 ' + (flameTopY + 17) + ' Z" fill="' + preset.flameInner + '"/>' +
      '</g>'
    );

    const matchRitualSvg =
      '<g class="candle-match-ritual">' +
        '<line x1="88" y1="' + (wickTopY - 2) + '" x2="140" y2="' + (wickTopY - 19) + '" stroke="#caa16d" stroke-width="2.8" stroke-linecap="round"/>' +
        '<circle cx="87" cy="' + (wickTopY - 2) + '" r="3.4" fill="#d94e2a"/>' +
        '<path d="M86 ' + (wickTopY - 15) + ' C91 ' + (wickTopY - 9) + ', 91 ' + (wickTopY - 1) + ', 86 ' + (wickTopY + 1) + ' C81 ' + (wickTopY - 1) + ', 81 ' + (wickTopY - 9) + ', 86 ' + (wickTopY - 15) + ' Z" fill="#ffd26a"/>' +
      '</g>';

    return (
      '<svg class="' + cls + '" style="--burn-progress:0;--melt-scale:0;--melt-drop:0px" viewBox="0 0 160 185" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<defs>' +
          '<radialGradient id="' + uid + '-halo" cx="50%" cy="50%" r="50%">' +
            '<stop offset="0%" stop-color="' + preset.halo[0] + '" stop-opacity="0.82"/>' +
            '<stop offset="58%" stop-color="' + preset.halo[1] + '" stop-opacity="0.24"/>' +
            '<stop offset="100%" stop-color="' + preset.halo[1] + '" stop-opacity="0"/>' +
          '</radialGradient>' +
          '<linearGradient id="' + uid + '-body" x1="0%" y1="0%" x2="100%" y2="0%">' +
            '<stop offset="0%" stop-color="' + preset.body[0] + '"/>' +
            '<stop offset="38%" stop-color="' + preset.body[1] + '"/>' +
            '<stop offset="100%" stop-color="' + preset.body[2] + '"/>' +
          '</linearGradient>' +
          '<linearGradient id="' + uid + '-glass" x1="0%" y1="0%" x2="100%" y2="0%">' +
            '<stop offset="0%" stop-color="rgba(255,255,255,0.3)"/>' +
            '<stop offset="22%" stop-color="rgba(255,255,255,0.06)"/>' +
            '<stop offset="78%" stop-color="rgba(255,255,255,0.05)"/>' +
            '<stop offset="100%" stop-color="rgba(255,255,255,0.24)"/>' +
          '</linearGradient>' +
          '<linearGradient id="' + uid + '-gold" x1="0%" y1="0%" x2="100%" y2="0%">' +
            '<stop offset="0%" stop-color="#c89238"/>' +
            '<stop offset="50%" stop-color="#fff0b8"/>' +
            '<stop offset="100%" stop-color="#b87e28"/>' +
          '</linearGradient>' +
          '<linearGradient id="' + uid + '-flame" x1="0%" y1="0%" x2="0%" y2="100%">' +
            '<stop offset="0%" stop-color="' + preset.flame[0] + '"/>' +
            '<stop offset="46%" stop-color="' + preset.flame[1] + '"/>' +
            '<stop offset="100%" stop-color="' + preset.flame[2] + '"/>' +
          '</linearGradient>' +
        '</defs>' +
        '<ellipse cx="80" cy="166" rx="44" ry="7.2" fill="rgba(0,0,0,0.4)"/>' +
        vesselBackSvg +
        bodyInnerSvg +
        '<g class="candle-burn-top">' +
          '<circle class="candle-flame-halo" cx="80" cy="' + haloCy + '" r="50" fill="url(#' + uid + '-halo)"/>' +
          igniteBurst +
          '<path class="candle-smoke" d="M80 ' + (wickTopY - 4) + ' C76 ' + (wickTopY - 14) + ', 85 ' + (wickTopY - 22) + ', 79 ' + (wickTopY - 32) + '" stroke="rgba(225,232,244,0.62)" stroke-width="2" stroke-linecap="round"/>' +
          '<path class="candle-smoke-2" d="M82 ' + (wickTopY - 6) + ' C87 ' + (wickTopY - 18) + ', 76 ' + (wickTopY - 26) + ', 83 ' + (wickTopY - 38) + '" stroke="rgba(210,222,240,0.44)" stroke-width="1.6" stroke-linecap="round"/>' +
          '<line class="candle-wick-line" x1="80" y1="' + wickTopY + '" x2="80" y2="' + wickBotY + '" stroke="#363940" stroke-width="2.2" stroke-linecap="round"/>' +
          flameMarkup +
          matchRitualSvg +
          '<circle class="candle-wick-hitbox" cx="80" cy="' + wickTopY + '" r="26" fill="transparent"/>' +
        '</g>' +
        vesselFrontSvg +
        starsSvg +
      '</svg>'
    );
  }

  /**
   * Ленивый растровый кэш миниатюр свечей и секундомеров для 60 FPS скролла (Data-URI / offscreen-Canvas в Map).
   * Живой inline-SVG остаётся только на главной сцене таймера и в PiP.
   */
  const CandleThumbCache = (function () {
    const cache = new Map();
    const pendingRaster = new Map();
    const MAX_CANVAS_W = 160;
    const MAX_CANVAS_H = 185;

    function buildStandaloneThumbnailSvg(rawSvg, opts) {
      const o = opts || {};
      const lit = Boolean(o.lit);
      const prog = Math.max(0, Math.min(1, Number(o.progress) || 0));
      const dropPx = (prog * 44).toFixed(2);
      const scaleY = Math.max(0.28, 1 - prog * 0.56).toFixed(4);
      const inlineCss =
        '<style>' +
        '.candle-ignite-burst,.candle-match-ritual,.candle-smoke,.candle-smoke-2,.candle-wax-drip,.candle-spark{display:none!important}' +
        '.candle-flame-group,.candle-flame-halo{opacity:' + (lit ? '1' : '0') + '}' +
        (prog > 0.001
          ? '.candle-burn-body{transform-box:fill-box;transform-origin:50% 100%;transform:scaleY(' + scaleY + ')}' +
            '.candle-burn-top{transform:translateY(' + dropPx + 'px)}'
          : '') +
        '</style>';
      return rawSvg.replace(/<defs>/, inlineCss + '<defs>');
    }

    function buildSvgDataUri(kind, id, opts) {
      const uid = 'th-' + kind + '-' + id + '-' + (opts && opts.lit ? '1' : '0') + '-' + (opts && opts.secretLocked ? 's' : 'o') + '-' + Math.round((opts && opts.progress ? opts.progress : 0) * 10);
      const raw = kind === 'stopwatch'
        ? buildStopwatchCandleSvg(id, uid, Object.assign({}, opts, { isThumbnail: true }))
        : buildCandleSvg(id, uid, Object.assign({}, opts, { isThumbnail: true }));
      const standalone = buildStandaloneThumbnailSvg(raw, opts);
      return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(standalone);
    }

    function scheduleRasterize(key, svgUri, imgEl) {
      if (typeof document === 'undefined' || typeof Image === 'undefined') return;
      const existing = cache.get(key);
      if (existing && existing.png) return;

      let waitList = pendingRaster.get(key);
      if (waitList) {
        if (imgEl) waitList.push(imgEl);
        return;
      }
      waitList = imgEl ? [imgEl] : [];
      pendingRaster.set(key, waitList);

      try {
        const rasterImg = new Image();
        rasterImg.onload = function () {
          pendingRaster.delete(key);
          try {
            const dpr = Math.min(1.5, Math.max(1, (typeof window !== 'undefined' && window.devicePixelRatio) || 1));
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(MAX_CANVAS_W * dpr);
            canvas.height = Math.round(MAX_CANVAS_H * dpr);
            const ctx2d = canvas.getContext && canvas.getContext('2d');
            if (!ctx2d) return;
            ctx2d.scale(dpr, dpr);
            ctx2d.drawImage(rasterImg, 0, 0, MAX_CANVAS_W, MAX_CANVAS_H);
            const pngUri = canvas.toDataURL('image/png');
            if (pngUri && pngUri.indexOf('data:image/png') === 0) {
              cache.set(key, { svg: svgUri, png: pngUri });
              waitList.forEach(function (targetImg) {
                if (targetImg && targetImg.dataset && targetImg.dataset.thumbKey === key) {
                  targetImg.src = pngUri;
                }
              });
            }
          } catch (err) {}
        };
        rasterImg.onerror = function () {
          pendingRaster.delete(key);
        };
        rasterImg.src = svgUri;
      } catch (err) {
        pendingRaster.delete(key);
      }
    }

    function getSrc(kind, id, opts, imgEl) {
      const o = opts || {};
      const progBucket = Math.round(Math.max(0, Math.min(1, Number(o.progress) || 0)) * 20);
      const key = kind + '|' + id + '|' + (o.lit ? 1 : 0) + '|' + (o.secretLocked ? 1 : 0) + '|' + progBucket;
      let entry = cache.get(key);
      if (!entry) {
        entry = { svg: buildSvgDataUri(kind, id, o), png: null };
        cache.set(key, entry);
      }
      if (!entry.png && imgEl) {
        imgEl.dataset.thumbKey = key;
        scheduleRasterize(key, entry.svg, imgEl);
      }
      return { key: key, src: entry.png || entry.svg };
    }

    return {
      getSrc: getSrc,
      has: function (key) { return cache.has(key); },
      size: function () { return cache.size; }
    };
  })();

  function createCandlePreviewEl(kind, id, opts) {
    if (opts && opts.animatedLive && kind === 'candle') {
      const liveWrap = document.createElement('span');
      liveWrap.className = 'candle-live-preview-svg';
      liveWrap.innerHTML = buildCandleSvg(id, 'shop-live-' + id, {
        lit: true,
        paused: false,
        progress: 0,
        isThumbnail: true
      });
      return liveWrap;
    }
    const img = document.createElement('img');
    img.className = 'candle-thumb-img' + (kind === 'stopwatch' ? ' sw-thumb-img' : '');
    img.width = 160;
    img.height = 185;
    img.alt = '';
    img.decoding = 'async';
    img.loading = 'lazy';
    img.draggable = false;
    img.setAttribute('aria-hidden', 'true');

    const res = CandleThumbCache.getSrc(kind, id, opts, img);
    img.dataset.thumbKey = res.key;
    img.src = res.src;
    img.addEventListener('error', function onThumbErr() {
      img.removeEventListener('error', onThumbErr);
      if (img.parentNode) {
        const uid = 'fb-' + id + '-' + Math.floor(Math.random() * 1000);
        const wrap = document.createElement('span');
        wrap.className = 'candle-thumb-fallback';
        wrap.innerHTML = kind === 'stopwatch'
          ? buildStopwatchCandleSvg(id, uid, Object.assign({}, opts, { isThumbnail: true }))
          : buildCandleSvg(id, uid, Object.assign({}, opts, { isThumbnail: true }));
        img.parentNode.replaceChild(wrap.firstChild || wrap, img);
      }
    });
    return img;
  }

  function syncFocusAmbientTint() {
    const f = state.focus;
    const sw = state.stopwatch;
    const preset = getActiveCandlePreset();
    const swPreset = getActiveStopwatchPreset();
    const pomoBurning = f.status === 'running' && f.phase === 'focus';
    const swBurning = Boolean(sw.running);
    const root = document.documentElement;

    if (dom.focusStageCard) {
      dom.focusStageCard.style.setProperty('--candle-glow', preset.glowCss);
      dom.focusStageCard.style.setProperty('--ring-color', preset.ringColor);
    }
    if (dom.stopwatchStageCard) {
      dom.stopwatchStageCard.style.setProperty('--candle-glow', swPreset.glowCss);
      dom.stopwatchStageCard.style.setProperty('--sw-ring-color', swPreset.ringColor);
    }

    const activeTint = (state.focusTab === 'stopwatch' && swBurning)
      ? swPreset
      : (pomoBurning ? preset : (swBurning ? swPreset : null));

    if (activeTint) {
      root.style.setProperty('--focus-orb-1', activeTint.orb1);
      root.style.setProperty('--focus-orb-2', activeTint.orb2);
      root.classList.add('focus-candle-burning');
    } else {
      root.classList.remove('focus-candle-burning');
      root.style.removeProperty('--focus-orb-1');
      root.style.removeProperty('--focus-orb-2');
    }
  }

  function getElapsedFocusMs() {
    const f = state.focus;
    if (f.status === 'idle') return 0;
    const focusMs = f.focusMinutes * 60 * 1000;
    if (f.phase === 'focus') {
      return ((f.currentCycle - 1) * focusMs) + Math.max(0, focusMs - f.remainingMs);
    }
    return f.currentCycle * focusMs;
  }

  function triggerCandleIgnitionFx() {
    const f = state.focus;
    playCandleIgniteSound();
    const svg = dom.focusCandleStage && dom.focusCandleStage.querySelector('.candle-svg');
    if (!svg) return;
    if (f.igniteTimer) clearTimeout(f.igniteTimer);
    svg.classList.remove('is-extinguishing', 'is-igniting');
    void svg.offsetWidth;
    svg.classList.add('is-igniting');
    f.igniteTimer = setTimeout(function () {
      const curSvg = dom.focusCandleStage && dom.focusCandleStage.querySelector('.candle-svg');
      if (curSvg) curSvg.classList.remove('is-igniting');
      f.igniteTimer = null;
    }, 760);
  }

  function triggerCandleExtinguishFx() {
    const f = state.focus;
    playCandleExtinguishSound();
    const svg = dom.focusCandleStage && dom.focusCandleStage.querySelector('.candle-svg');
    if (!svg) return;
    if (f.extinguishTimer) clearTimeout(f.extinguishTimer);
    svg.classList.remove('is-igniting', 'is-extinguishing');
    void svg.offsetWidth;
    svg.classList.add('is-extinguishing');
    f.extinguishTimer = setTimeout(function () {
      const curSvg = dom.focusCandleStage && dom.focusCandleStage.querySelector('.candle-svg');
      if (curSvg) curSvg.classList.remove('is-extinguishing');
      f.extinguishTimer = null;
    }, 1550);
  }

  /**
   * Сверхлёгкое обновление на каждом тике таймера: меняет ТОЛЬКО текст часов,
   * дугу кольца и CSS-переменную --burn-progress (без перестройки DOM всего раздела).
   */
  function updateFocusTickOnly() {
    const f = state.focus;
    const phaseProgress = f.phaseTotalMs > 0
      ? Math.max(0, Math.min(1, 1 - (f.remainingMs / f.phaseTotalMs)))
      : 0;
    const offset = FOCUS_RING_CIRCUMFERENCE * (1 - phaseProgress);
    const burnProgress = getOverallFocusBurnProgress();
    const clockStr = formatTimerClock(f.remainingMs);

    if (!f.stageOffscreen) {
      dom.focusRingFill.style.strokeDashoffset = offset.toFixed(2);

      const existingSvg = dom.focusCandleStage && dom.focusCandleStage.querySelector('.candle-svg');
      if (existingSvg) {
        existingSvg.style.setProperty('--burn-progress', burnProgress.toFixed(4));
      }

      if (clockStr !== f.lastRenderedClock) {
        dom.focusTimeDisplay.textContent = clockStr;
      }
    }

    if (clockStr !== f.lastRenderedClock) {
      f.lastRenderedClock = clockStr;
      const isBreak = f.phase === 'break';
      document.title = isBreak
        ? (clockStr + ' · Перерыв — Kairo')
        : (clockStr + ' · Фокус (' + f.currentCycle + '/' + f.cycles + ') — Kairo');
    }

    syncFocusPipWindow(true);
  }

  // ==================== ДЗЕН-РЕЖИМ, ЗАДАЧИ В ФОКУСЕ И DOCUMENT PiP ====================

  function setFocusZenMode(enabled) {
    const next = Boolean(enabled);
    state.focus.zenMode = next;
    document.body.classList.toggle('focus-zen-mode', next);
    if (dom.focusZenBtn) {
      dom.focusZenBtn.setAttribute('aria-pressed', String(next));
      const enterIcon = dom.focusZenBtn.querySelector('.zen-icon-enter');
      const exitIcon = dom.focusZenBtn.querySelector('.zen-icon-exit');
      if (enterIcon) enterIcon.hidden = next;
      if (exitIcon) exitIcon.hidden = !next;
    }
    if (dom.focusZenBtnText) {
      dom.focusZenBtnText.textContent = next ? 'Выйти' : 'Дзен';
    }
  }

  function getSelectedFocusTask() {
    const tid = state.focus.selectedTaskId;
    if (!tid) return null;
    return Storage.getTaskById(tid);
  }

  function getSelectedStopwatchTask() {
    const tid = state.stopwatch.selectedTaskId;
    if (!tid) return null;
    return Storage.getTaskById(tid);
  }

  function renderTaskDropdownForTimer(cfg) {
    if (!cfg.dropdownEl || !cfg.menuEl) return;
    const data = cfg.focusData || Storage.getFocusData();
    const taskMinutesMap = data.taskMinutes || {};
    const todayKey = getTodayKey();
    const todayTasks = getExpandedTasksForDate(todayKey).filter(function (t) {
      const st = getTaskStatusOnDate(t, todayKey);
      return st.status === 'active' && !isTaskCompletedOnDate(t, todayKey);
    });

    const curId = cfg.getSelectedId();
    const selectedTask = curId ? Storage.getTaskById(curId) : null;
    if (curId && !selectedTask) {
      cfg.setSelectedId(null);
    }
    const selId = cfg.getSelectedId() || '';
    if (cfg.inputEl) cfg.inputEl.value = selId;

    if (selectedTask) {
      cfg.textEl.textContent = selectedTask.title;
      cfg.triggerEl.classList.add('has-task');
      const spent = Number(taskMinutesMap[selectedTask.id]) || 0;
      cfg.minsBadgeEl.hidden = spent <= 0;
      cfg.minsBadgeEl.textContent = '🔥 ' + formatFocusMinutesTotal(spent);
    } else {
      cfg.textEl.textContent = 'Зажечь для задачи...';
      cfg.triggerEl.classList.remove('has-task');
      cfg.minsBadgeEl.hidden = true;
    }

    cfg.menuEl.innerHTML = '';
    const frag = document.createDocumentFragment();

    const noneBtn = document.createElement('button');
    noneBtn.type = 'button';
    noneBtn.className = 'glass-dropdown-option' + (!selId ? ' selected' : '');
    noneBtn.setAttribute('role', 'option');
    noneBtn.setAttribute('aria-selected', String(!selId));
    noneBtn.textContent = 'Без задачи';
    noneBtn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      cfg.setSelectedId(null);
      closeAllGlassDropdowns();
      cfg.onChange();
    });
    frag.appendChild(noneBtn);

    todayTasks.forEach(function (task) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isSel = task.id === selId;
      btn.className = 'glass-dropdown-option' + (isSel ? ' selected' : '');
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', String(isSel));

      const titleSpan = document.createElement('span');
      titleSpan.textContent = task.title;
      titleSpan.style.overflow = 'hidden';
      titleSpan.style.textOverflow = 'ellipsis';
      titleSpan.style.whiteSpace = 'nowrap';
      btn.appendChild(titleSpan);

      const spent = Number(taskMinutesMap[task.id]) || 0;
      const metaText = spent > 0
        ? ('🔥 ' + spent + 'м')
        : (task.hasTime && task.startTime ? task.startTime : 'Весь день');
      const metaSpan = document.createElement('span');
      metaSpan.className = 'focus-task-option-meta';
      metaSpan.textContent = metaText;
      btn.appendChild(metaSpan);

      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        cfg.setSelectedId(task.id);
        closeAllGlassDropdowns();
        cfg.onChange();
      });
      frag.appendChild(btn);
    });

    cfg.menuEl.appendChild(frag);
  }

  function renderFocusTaskSelector(focusData) {
    renderTaskDropdownForTimer({
      focusData: focusData,
      dropdownEl: dom.focusTaskDropdown,
      inputEl: dom.focusTaskInput,
      triggerEl: dom.focusTaskTrigger,
      textEl: dom.focusTaskText,
      minsBadgeEl: dom.focusTaskMinsBadge,
      menuEl: dom.focusTaskMenu,
      getSelectedId: function () { return state.focus.selectedTaskId; },
      setSelectedId: function (val) { state.focus.selectedTaskId = val; },
      onChange: function () {
        renderFocusTaskSelector();
        syncFocusPipWindow(false);
      }
    });
  }

  function renderStopwatchTaskSelector(focusData) {
    renderTaskDropdownForTimer({
      focusData: focusData,
      dropdownEl: dom.swTaskDropdown,
      inputEl: dom.swTaskInput,
      triggerEl: dom.swTaskTrigger,
      textEl: dom.swTaskText,
      minsBadgeEl: dom.swTaskMinsBadge,
      menuEl: dom.swTaskMenu,
      getSelectedId: function () { return state.stopwatch.selectedTaskId; },
      setSelectedId: function (val) { state.stopwatch.selectedTaskId = val; },
      onChange: function () {
        renderStopwatchTaskSelector();
        syncFocusPipWindow(false);
      }
    });
  }

  function renderFocusTaskCompleteBanner() {
    if (!dom.focusTaskCompleteBanner) return;
    const offer = state.focus.completedTaskOffer;
    if (!offer) {
      dom.focusTaskCompleteBanner.hidden = true;
      return;
    }
    const task = Storage.getTaskById(offer.taskId);
    if (!task || isTaskCompletedOnDate(task, offer.dateKey)) {
      state.focus.completedTaskOffer = null;
      dom.focusTaskCompleteBanner.hidden = true;
      return;
    }
    dom.focusTaskCompleteText.textContent = 'Фокус +' + offer.mins + ' мин для «' + task.title + '» завершён';
    dom.focusTaskCompleteBanner.hidden = false;
  }

  function renderFocusLightShelf(focusData) {
    if (!dom.focusShelfTrack || !dom.focusShelfCard) return;
    const data = focusData || Storage.getFocusData();
    const period = state.focus.shelfPeriod === 'week' ? 'week' : 'today';
    const todayDate = stripTime(new Date());
    const todayKey = toDateKey(todayDate);
    const weekStartKey = toDateKey(addDays(todayDate, -6));

    if (dom.shelfPeriodSwitch) {
      dom.shelfPeriodSwitch.querySelectorAll('[data-shelf-period]').forEach(function (btn) {
        const active = btn.getAttribute('data-shelf-period') === period;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', String(active));
      });
    }

    const filtered = (data.sessions || []).filter(function (s) {
      if (!s || !s.dateKey) return false;
      if (period === 'today') return s.dateKey === todayKey;
      return s.dateKey >= weekStartKey && s.dateKey <= todayKey;
    });

    const completedCount = filtered.filter(function (s) { return s.status === 'completed'; }).length;
    const totalMins = filtered.reduce(function (acc, s) {
      return acc + (s.status === 'completed' ? (Number(s.durationMinutes) || 0) : 0);
    }, 0);

    if (dom.focusShelfSubtitle) {
      dom.focusShelfSubtitle.textContent = completedCount > 0
        ? ('Завершено: ' + completedCount + ' · ' + formatFocusMinutesTotal(totalMins) + ' чистого фокуса')
        : (period === 'today' ? 'Зажгите первую свечу сегодня — она появится на полке' : 'За последние 7 дней свечей пока нет');
    }

    const limit = Math.max(24, Number(state.focus.shelfVisibleLimit) || 24);
    const totalFiltered = filtered.length;
    const visibleSessions = totalFiltered > limit ? filtered.slice(-limit) : filtered;
    const hiddenCount = Math.max(0, totalFiltered - visibleSessions.length);

    // Ленивый рендер «Полки света»: ограничиваем 24 свечами по умолчанию и используем кэш превью
    const shelfSig = period + '|' + todayKey + '|' + limit + '|' + (state.focus.selectedShelfSessionId || '') + '|' +
      visibleSessions.map(function (s) { return s.id + ':' + s.status + ':' + s.durationMinutes + ':' + (s.source || 'pomodoro') + ':' + (s.stopwatchId || s.candleTierId); }).join(',');
    if (shelfSig === state.focus.lastShelfSig && dom.focusShelfTrack.childElementCount > 0) {
      return;
    }
    state.focus.lastShelfSig = shelfSig;

    dom.focusShelfTrack.innerHTML = '';
    if (filtered.length === 0) {
      dom.focusShelfTrack.innerHTML = '<div class="light-shelf-empty">Здесь появятся миниатюрные свечи ваших фокус-сессий</div>';
      if (dom.focusShelfInspector) dom.focusShelfInspector.hidden = true;
      return;
    }

    let selectedSess = visibleSessions.find(function (s) { return s.id === state.focus.selectedShelfSessionId; }) || null;
    if (!selectedSess) {
      state.focus.selectedShelfSessionId = null;
    }

    function showShelfInspector(sess) {
      if (!dom.focusShelfInspector || !sess) return;
      const isSw = sess.source === 'stopwatch';
      const preset = isSw ? getStopwatchTierById(sess.stopwatchId) : getCandleTierById(sess.candleTierId);
      const isExt = sess.status === 'extinguished';
      const timeStr = sess.endedAt ? formatClock24(new Date(sess.endedAt).getTime()) : '';
      const dayLabel = period === 'week' && sess.dateKey !== todayKey
        ? (formatShortDate(parseDateKey(sess.dateKey)) + ', ' + timeStr)
        : timeStr;
      const metaParts = [
        isExt
          ? ('Потухла через ' + sess.durationMinutes + ' мин')
          : ((isSw ? 'Секундомер · ' : 'Завершена · ') + sess.durationMinutes + ' мин')
      ];
      if (dayLabel) metaParts.push(dayLabel);
      if (sess.taskTitle) metaParts.push('Задача: ' + sess.taskTitle);

      dom.focusShelfInspector.innerHTML =
        '<div class="shelf-inspector-main">' +
          '<span aria-hidden="true">' + (isExt ? '💨' : (isSw ? '⏱️' : '🕯️')) + '</span>' +
          '<span class="shelf-inspector-title"></span>' +
        '</div>' +
        '<span class="shelf-inspector-meta"></span>';
      dom.focusShelfInspector.querySelector('.shelf-inspector-title').textContent = preset.name;
      dom.focusShelfInspector.querySelector('.shelf-inspector-meta').textContent = metaParts.join(' · ');
      dom.focusShelfInspector.hidden = false;
    }

    const frag = document.createDocumentFragment();
    visibleSessions.forEach(function (sess) {
      const isExt = sess.status === 'extinguished';
      const isSw = sess.source === 'stopwatch';
      const preset = isSw ? getStopwatchTierById(sess.stopwatchId) : getCandleTierById(sess.candleTierId);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'shelf-candle-item' +
        (isExt ? ' is-extinguished' : '') +
        (selectedSess && selectedSess.id === sess.id ? ' selected' : '');
      btn.title = preset.name + (isSw ? ' (Секундомер)' : '') + ' · ' +
        (isExt ? ('Потухла (' + sess.durationMinutes + ' мин)') : (sess.durationMinutes + ' мин')) +
        (sess.taskTitle ? (' · ' + sess.taskTitle) : '');
      btn.appendChild(createCandlePreviewEl(isSw ? 'stopwatch' : 'candle', preset.id, {
        lit: !isExt,
        paused: false,
        isThumbnail: true,
        progress: isExt ? 0.72 : 0.14
      }));
      const durEl = document.createElement('span');
      durEl.className = 'shelf-candle-dur';
      durEl.textContent = sess.durationMinutes + 'м';
      btn.appendChild(durEl);

      btn.addEventListener('mouseenter', function () {
        showShelfInspector(sess);
      });
      btn.addEventListener('click', function () {
        state.focus.selectedShelfSessionId = sess.id;
        dom.focusShelfTrack.querySelectorAll('.shelf-candle-item').forEach(function (el) {
          el.classList.toggle('selected', el === btn);
        });
        showShelfInspector(sess);
      });
      frag.appendChild(btn);
    });

    if (hiddenCount > 0) {
      const moreBtn = document.createElement('button');
      moreBtn.type = 'button';
      moreBtn.className = 'shelf-load-more-btn';
      moreBtn.textContent = 'Показать ещё (+' + hiddenCount + ')';
      moreBtn.addEventListener('click', function () {
        state.focus.shelfVisibleLimit = limit + 24;
        renderFocusLightShelf();
      });
      frag.appendChild(moreBtn);
    }

    dom.focusShelfTrack.appendChild(frag);
    if (selectedSess) {
      showShelfInspector(selectedSess);
    } else if (dom.focusShelfInspector) {
      dom.focusShelfInspector.hidden = true;
    }
  }

  // ==================== WEB AUDIO API МИКШЕР ФОНОВЫХ ЗВУКОВ (0% CPU В ПРОСТОЕ) ====================

  const AmbientMixer = (function () {
    let ctx = null;
    let masterGain = null;
    let channels = null; // { crackle, rain, brown, wind, whiteBuf, pinkBuf }
    let crackleTimer = null;
    let rainDropTimer = null;
    let suspendTimer = null;
    let isRunning = false;

    /**
     * Генерирует бесшовный (equal-power crossfade на стыке) буфер шума без щелчков и цикличного гула.
     */
    function createSeamlessNoiseBuffer(audioContext, durationSec, mode) {
      const sr = audioContext.sampleRate;
      const length = Math.floor(sr * durationSec);
      const fadeSamples = Math.min(Math.floor(sr * 0.18), Math.floor(length / 6));
      const rawLen = length + fadeSamples;
      const raw = new Float32Array(rawLen);

      let lastOut = 0;
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;

      for (let i = 0; i < rawLen; i++) {
        const white = Math.random() * 2 - 1;
        if (mode === 'brown') {
          lastOut = (lastOut + 0.018 * white) / 1.018;
          raw[i] = Math.max(-1, Math.min(1, lastOut * 3.1));
        } else if (mode === 'pink') {
          // Классический 7-полюсный фильтр Пола Келлетта (чистый бархатный розовый шум)
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.095;
          b6 = white * 0.115926;
          raw[i] = Math.max(-1, Math.min(1, pink));
        } else {
          raw[i] = white * 0.58;
        }
      }

      const buffer = audioContext.createBuffer(1, length, sr);
      const out = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        if (i < fadeSamples) {
          const t = i / fadeSamples;
          const fadeIn = Math.sin(t * Math.PI * 0.5);
          const fadeOut = Math.cos(t * Math.PI * 0.5);
          out[i] = raw[i] * fadeIn + raw[length + i] * fadeOut;
        } else {
          out[i] = raw[i];
        }
      }
      return buffer;
    }

    function connectWithPan(sourceNode, destNode, panValue) {
      if (ctx && typeof ctx.createStereoPanner === 'function') {
        const panner = ctx.createStereoPanner();
        panner.pan.value = Math.max(-0.8, Math.min(0.8, panValue));
        sourceNode.connect(panner);
        panner.connect(destNode);
        return panner;
      }
      sourceNode.connect(destNode);
      return null;
    }

    function ensureGraph() {
      if (ctx) return true;
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return false;

      ctx = new AudioCtor();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.0;
      masterGain.connect(ctx.destination);

      const whiteBuf = createSeamlessNoiseBuffer(ctx, 2.5, 'white');
      const pinkBuf = createSeamlessNoiseBuffer(ctx, 6.0, 'pink');
      const brownBuf = createSeamlessNoiseBuffer(ctx, 6.0, 'brown');

      function makeLoopedNoise(buf, offsetSec) {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        src.start(0, offsetSec || 0);
        return src;
      }

      // 1. Потрескивание камина / фитиля:
      // Деликатный тёплый тихий фон тления (pink noise lowpass ~220Hz на очень низкой громкости)
      // + редкие апериодические сухие щелчки (3–12 мс, bandpass 1800–4500Hz)
      const crackleGain = ctx.createGain();
      crackleGain.gain.value = 0;
      const smolderSrc = makeLoopedNoise(pinkBuf, 0.3);
      const smolderLp = ctx.createBiquadFilter();
      smolderLp.type = 'lowpass';
      smolderLp.frequency.value = 220;
      const smolderHp = ctx.createBiquadFilter();
      smolderHp.type = 'highpass';
      smolderHp.frequency.value = 60;
      const smolderBedGain = ctx.createGain();
      smolderBedGain.gain.value = 0.055;
      smolderSrc.connect(smolderHp);
      smolderHp.connect(smolderLp);
      smolderLp.connect(smolderBedGain);
      smolderBedGain.connect(crackleGain);
      crackleGain.connect(masterGain);

      // 2. Дождь по стеклу:
      // Деликатный приглушённый поток дождя (highpass ~190Hz -> lowpass ~750Hz, -35% фона)
      // + отчётливые мягкие капли по оконному стеклу со стереопанорамой
      const rainGain = ctx.createGain();
      rainGain.gain.value = 0;
      const rainSrc = makeLoopedNoise(pinkBuf, 1.7);
      const rainHp = ctx.createBiquadFilter();
      rainHp.type = 'highpass';
      rainHp.frequency.value = 190;
      const rainLp = ctx.createBiquadFilter();
      rainLp.type = 'lowpass';
      rainLp.frequency.value = 750;
      const rainBedGain = ctx.createGain();
      rainBedGain.gain.value = 0.42;
      rainSrc.connect(rainHp);
      rainHp.connect(rainLp);
      rainLp.connect(rainBedGain);
      rainBedGain.connect(rainGain);
      rainGain.connect(masterGain);

      // 3. Мягкий коричневый шум:
      // Сглаженный brown noise с highpass ~45Hz (без гула в наушниках) и lowpass ~350Hz
      const brownGain = ctx.createGain();
      brownGain.gain.value = 0;
      const brownSrc = makeLoopedNoise(brownBuf, 0.9);
      const brownHp = ctx.createBiquadFilter();
      brownHp.type = 'highpass';
      brownHp.frequency.value = 45;
      const brownLp = ctx.createBiquadFilter();
      brownLp.type = 'lowpass';
      brownLp.frequency.value = 350;
      brownSrc.connect(brownHp);
      brownHp.connect(brownLp);
      brownLp.connect(brownGain);
      brownGain.connect(masterGain);

      // 4. Ночной ветер:
      // Розовый шум через мягкий bandpass (Q=0.95) + lowpass 680Hz, медленный LFO 0.09Hz в диапазоне 180–520Hz
      const windGain = ctx.createGain();
      windGain.gain.value = 0;
      const windSrc = makeLoopedNoise(pinkBuf, 3.1);
      const windBp = ctx.createBiquadFilter();
      windBp.type = 'bandpass';
      windBp.frequency.value = 350;
      windBp.Q.value = 0.95;
      const windLp = ctx.createBiquadFilter();
      windLp.type = 'lowpass';
      windLp.frequency.value = 680;
      const windLfo = ctx.createOscillator();
      windLfo.type = 'sine';
      windLfo.frequency.value = 0.09;
      const windLfoDepth = ctx.createGain();
      windLfoDepth.gain.value = 165;
      windLfo.connect(windLfoDepth);
      windLfoDepth.connect(windBp.frequency);
      windLfo.start();
      windSrc.connect(windBp);
      windBp.connect(windLp);
      windLp.connect(windGain);
      windGain.connect(masterGain);

      channels = {
        crackle: crackleGain,
        rain: rainGain,
        brown: brownGain,
        wind: windGain,
        whiteBuf: whiteBuf,
        pinkBuf: pinkBuf
      };
      return true;
    }

    function triggerSingleCrackleSnap(volFactor, startOffsetSec) {
      if (!ctx || !channels) return;
      const now = ctx.currentTime + (startOffsetSec || 0);
      const durSec = 0.003 + Math.random() * 0.009; // 3–12 мс сухой короткий щелчок
      const snapSrc = ctx.createBufferSource();
      snapSrc.buffer = channels.whiteBuf;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1800 + Math.random() * 2700; // 1800–4500 Hz
      bp.Q.value = 1.8 + Math.random() * 2.0;

      const snapGain = ctx.createGain();
      const peak = (0.045 + Math.random() * 0.16) * volFactor;
      snapGain.gain.setValueAtTime(0.0001, now);
      snapGain.gain.linearRampToValueAtTime(Math.max(0.0002, peak), now + 0.0012);
      snapGain.gain.exponentialRampToValueAtTime(0.0001, now + durSec);

      snapSrc.connect(bp);
      bp.connect(snapGain);
      const panner = connectWithPan(snapGain, channels.crackle, (Math.random() - 0.5) * 0.7);
      cleanupAudioNodesOnEnd(snapSrc, panner ? [snapSrc, bp, snapGain, panner] : [snapSrc, bp, snapGain]);
      snapSrc.start(now, Math.random() * 2.1, durSec + 0.008);
    }

    function scheduleNextCracklePop() {
      if (crackleTimer) {
        clearTimeout(crackleTimer);
        crackleTimer = null;
      }
      if (!isRunning || !ctx || !channels) return;
      const vol = (state.focus.mixer && state.focus.mixer.crackle) || 0;
      if (vol <= 0) return;

      // Апериодическое экспоненциально распределённое ожидание (живой естественный ритм камина)
      const u = Math.max(0.05, Math.random());
      const delayMs = Math.min(1650, Math.round(130 + (-Math.log(u)) * 420));
      crackleTimer = setTimeout(function () {
        crackleTimer = null;
        if (!isRunning || !ctx || ctx.state !== 'running') return;
        const curVol = (state.focus.mixer && state.focus.mixer.crackle) || 0;
        if (curVol <= 0) return;

        try {
          const vf = curVol / 100;
          triggerSingleCrackleSnap(vf, 0);
          // Иногда (22%) звучит естественный двойной микро-треск уголька
          if (Math.random() < 0.22) {
            triggerSingleCrackleSnap(vf * 0.68, 0.018 + Math.random() * 0.038);
          }
        } catch (err) {
          // ignore
        }
        scheduleNextCracklePop();
      }, delayMs);
    }

    function triggerSingleRainDrop(startOffsetSec, scale) {
      if (!ctx || !channels) return;
      const now = ctx.currentTime + (startOffsetSec || 0);
      const durSec = 0.010 + Math.random() * 0.014; // 10–24 мс мягкий стук капли по стеклу
      const dropSrc = ctx.createBufferSource();
      dropSrc.buffer = channels.pinkBuf;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1150 + Math.random() * 1500; // 1150–2650 Hz
      bp.Q.value = 2.6 + Math.random() * 1.8;

      const dropGain = ctx.createGain();
      // Канал channels.rain уже масштабирует громкость ползунком — без двойного ослабления
      const peak = (0.14 + Math.random() * 0.24) * (scale || 1);
      dropGain.gain.setValueAtTime(0.0001, now);
      dropGain.gain.linearRampToValueAtTime(Math.max(0.0002, peak), now + 0.0028);
      dropGain.gain.exponentialRampToValueAtTime(0.0001, now + durSec);

      dropSrc.connect(bp);
      bp.connect(dropGain);
      const panner = connectWithPan(dropGain, channels.rain, (Math.random() - 0.5) * 1.5);
      cleanupAudioNodesOnEnd(dropSrc, panner ? [dropSrc, bp, dropGain, panner] : [dropSrc, bp, dropGain]);
      dropSrc.start(now, Math.random() * 5.2, durSec + 0.012);
    }

    function scheduleNextRainDrop() {
      if (rainDropTimer) {
        clearTimeout(rainDropTimer);
        rainDropTimer = null;
      }
      if (!isRunning || !ctx || !channels) return;
      const vol = (state.focus.mixer && state.focus.mixer.rain) || 0;
      if (vol <= 0) return;

      const delayMs = Math.round(75 + Math.random() * 265);
      rainDropTimer = setTimeout(function () {
        rainDropTimer = null;
        if (!isRunning || !ctx || ctx.state !== 'running') return;
        const curVol = (state.focus.mixer && state.focus.mixer.rain) || 0;
        if (curVol <= 0) return;

        try {
          triggerSingleRainDrop(0, 1);
          // Иногда две капли ударяются о стекло почти подряд
          if (Math.random() < 0.28) {
            triggerSingleRainDrop(0.032 + Math.random() * 0.055, 0.72);
          }
        } catch (err) {
          // ignore
        }
        scheduleNextRainDrop();
      }, delayMs);
    }

    function clearEventTimers() {
      if (crackleTimer) {
        clearTimeout(crackleTimer);
        crackleTimer = null;
      }
      if (rainDropTimer) {
        clearTimeout(rainDropTimer);
        rainDropTimer = null;
      }
    }

    function shouldPlayNow() {
      const m = state.focus.mixer;
      if (!m) return false;
      const hasAnyVol = (m.crackle > 0) || (m.rain > 0) || (m.brown > 0) || (m.wind > 0);
      if (!hasAnyVol) return false;
      const isFocusRunning = state.focus.status === 'running' && state.focus.phase === 'focus';
      const isStopwatchRunning = Boolean(state.stopwatch && state.stopwatch.running);
      const isTimerActive = isFocusRunning || isStopwatchRunning;
      if (m.onlyDuringTimer) {
        return isTimerActive;
      }
      // Вне раздела «Фокус» при остановленном таймере фоновый шум никогда не включается сам
      return state.activeSection === 'focus' || isTimerActive;
    }

    function rampParam(param, target, now, durationSec) {
      try {
        param.cancelScheduledValues(now);
        param.setValueAtTime(param.value, now);
        param.linearRampToValueAtTime(target, now + durationSec);
      } catch (err) {
        param.value = target;
      }
    }

    function sync() {
      const m = state.focus.mixer || { crackle: 0, rain: 0, brown: 0, wind: 0, onlyDuringTimer: true, sfxEnabled: true };
      const active = shouldPlayNow();
      const hasAnyVol = (m.crackle > 0) || (m.rain > 0) || (m.brown > 0) || (m.wind > 0);

      if (dom.focusMixerBtn) {
        dom.focusMixerBtn.classList.toggle('is-playing', active);
      }
      if (dom.focusMixerMuteAllBtn) {
        dom.focusMixerMuteAllBtn.hidden = !hasAnyVol;
      }
      if (dom.focusMixerStatusText) {
        if (active) {
          dom.focusMixerStatusText.textContent = 'Активно · Web Audio';
        } else if (hasAnyVol && m.onlyDuringTimer) {
          dom.focusMixerStatusText.textContent = 'Ждёт старта таймера · 0% CPU';
        } else {
          dom.focusMixerStatusText.textContent = 'Тишина · 0% CPU';
        }
      }

      if (!active) {
        isRunning = false;
        clearEventTimers();
        if (ctx && masterGain && ctx.state === 'running') {
          const now = ctx.currentTime;
          rampParam(masterGain.gain, 0.0, now, 0.25);
          if (suspendTimer) clearTimeout(suspendTimer);
          suspendTimer = setTimeout(function () {
            suspendTimer = null;
            if (!isRunning && ctx && ctx.state === 'running') {
              ctx.suspend().catch(function () {});
            }
          }, 280);
        }
        return;
      }

      if (suspendTimer) {
        clearTimeout(suspendTimer);
        suspendTimer = null;
      }

      if (!hasUserGesture) return;
      if (!ensureGraph()) return;
      isRunning = true;

      safeResumeAudioContext(ctx);

      const now = ctx.currentTime;
      rampParam(masterGain.gain, getAmbientMasterGain(), now, 0.25);
      rampParam(channels.crackle.gain, (m.crackle / 100) * 0.56, now, 0.22);
      rampParam(channels.rain.gain, (m.rain / 100) * 0.34, now, 0.22);
      rampParam(channels.brown.gain, (m.brown / 100) * 0.36, now, 0.22);
      rampParam(channels.wind.gain, (m.wind / 100) * 0.38, now, 0.22);

      if (m.crackle > 0 && !crackleTimer) {
        scheduleNextCracklePop();
      } else if (m.crackle <= 0 && crackleTimer) {
        clearTimeout(crackleTimer);
        crackleTimer = null;
      }

      if (m.rain > 0 && !rainDropTimer) {
        scheduleNextRainDrop();
      } else if (m.rain <= 0 && rainDropTimer) {
        clearTimeout(rainDropTimer);
        rainDropTimer = null;
      }
    }

    return { sync: sync };
  })();

  let mixerPopoverCloseTimer = null;

  function syncMixerUiControls() {
    const m = state.focus.mixer;
    if (!m) return;
    if (dom.mixerCrackleRange) dom.mixerCrackleRange.value = String(m.crackle);
    if (dom.mixerCrackleVal) dom.mixerCrackleVal.textContent = m.crackle + '%';
    if (dom.mixerRainRange) dom.mixerRainRange.value = String(m.rain);
    if (dom.mixerRainVal) dom.mixerRainVal.textContent = m.rain + '%';
    if (dom.mixerBrownRange) dom.mixerBrownRange.value = String(m.brown);
    if (dom.mixerBrownVal) dom.mixerBrownVal.textContent = m.brown + '%';
    if (dom.mixerWindRange) dom.mixerWindRange.value = String(m.wind);
    if (dom.mixerWindVal) dom.mixerWindVal.textContent = m.wind + '%';
    if (dom.mixerOnlyDuringTimer) dom.mixerOnlyDuringTimer.checked = Boolean(m.onlyDuringTimer);
    if (dom.mixerSfxEnabled) dom.mixerSfxEnabled.checked = m.sfxEnabled !== false;
    AmbientMixer.sync();
  }

  function openFocusMixerPopover(anchorBtn) {
    const pop = dom.focusMixerPopover;
    if (!pop) return;
    if (mixerPopoverCloseTimer) {
      clearTimeout(mixerPopoverCloseTimer);
      mixerPopoverCloseTimer = null;
    }
    // Читаем геометрию якоря до мутаций стилей (без Layout Thrashing)
    const anchorRect = anchorBtn && typeof anchorBtn.getBoundingClientRect === 'function'
      ? anchorBtn.getBoundingClientRect()
      : null;
    const winW = window.innerWidth;
    const winH = window.innerHeight;

    closeAppearancePopover();
    closeSubtasksPopover();
    closeTaskContextMenu();

    syncMixerUiControls();
    pop.classList.remove('is-closing');

    if (anchorRect) {
      const top = Math.min(winH - 340, Math.max(12, anchorRect.bottom + 8));
      const right = Math.max(12, winW - anchorRect.right);
      pop.style.top = top + 'px';
      pop.style.right = Math.min(right, Math.max(12, winW - 332)) + 'px';
    }
    pop.hidden = false;
    if (dom.focusMixerBtn) dom.focusMixerBtn.setAttribute('aria-expanded', 'true');
  }

  function closeFocusMixerPopover() {
    const pop = dom.focusMixerPopover;
    if (!pop || pop.hidden) return;
    if (dom.focusMixerBtn) dom.focusMixerBtn.setAttribute('aria-expanded', 'false');
    if (mixerPopoverCloseTimer) clearTimeout(mixerPopoverCloseTimer);
    pop.classList.add('is-closing');
    mixerPopoverCloseTimer = setTimeout(function () {
      pop.classList.remove('is-closing');
      pop.hidden = true;
      mixerPopoverCloseTimer = null;
    }, 180);
  }

  function toggleFocusMixerPopover(anchorBtn) {
    if (!dom.focusMixerPopover) return;
    if (dom.focusMixerPopover.hidden || dom.focusMixerPopover.classList.contains('is-closing')) {
      openFocusMixerPopover(anchorBtn);
    } else {
      closeFocusMixerPopover();
    }
  }

  function isDocumentPipSupported() {
    return typeof window !== 'undefined' &&
      'documentPictureInPicture' in window &&
      window.documentPictureInPicture &&
      typeof window.documentPictureInPicture.requestWindow === 'function';
  }

  function initFocusPipButton() {
    const supported = isDocumentPipSupported();
    if (dom.focusPipBtn) dom.focusPipBtn.hidden = !supported;
    if (dom.swPipBtn) dom.swPipBtn.hidden = !supported;
  }

  function isPipStopwatchMode() {
    if (state.focusTab === 'stopwatch' && state.focus.status !== 'running') return true;
    return Boolean(state.stopwatch.running && state.focus.status !== 'running');
  }

  function syncFocusPipWindow(tickOnly) {
    const f = state.focus;
    if (!f.pipWindow || f.pipWindow.closed || !f.pipEls) return;
    const els = f.pipEls;
    const swMode = isPipStopwatchMode();

    if (swMode) {
      const sw = state.stopwatch;
      const elapsed = getStopwatchElapsedMs();
      const parts = formatStopwatchParts(elapsed);
      const clockStr = parts.main;
      const isLit = Boolean(sw.running);
      const isPaused = !sw.running && elapsed > 0;
      const activeSw = getActiveStopwatchPreset();
      const pipKey = 'sw:' + activeSw.id;

      if (els.time.textContent !== clockStr) {
        els.time.textContent = clockStr;
      }

      if (!tickOnly || els.tierId !== pipKey) {
        if (els.tierId !== pipKey) {
          els.candleWrap.innerHTML = buildStopwatchCandleSvg(activeSw.id, 'pip-' + activeSw.id, {
            lit: isLit,
            paused: isPaused
          });
          els.tierId = pipKey;
        } else {
          const svg = els.candleWrap.querySelector('.candle-svg');
          if (svg) {
            svg.classList.toggle('is-lit', isLit);
            svg.classList.toggle('is-paused', isPaused);
          }
        }
        const swTask = getSelectedStopwatchTask();
        els.taskLabel.textContent = swTask ? swTask.title : activeSw.name;
        if (sw.running) {
          els.status.textContent = 'Секундомер · Идёт';
          els.toggleBtn.innerHTML = PAUSE_SVG + '<span>Пауза</span>';
        } else if (elapsed > 0) {
          els.status.textContent = 'Секундомер · Пауза';
          els.toggleBtn.innerHTML = PLAY_SVG + '<span>Продолжить</span>';
        } else {
          els.status.textContent = 'Секундомер · Готов';
          els.toggleBtn.innerHTML = PLAY_SVG + '<span>Старт</span>';
        }
      }
      return;
    }

    const clockStr = formatTimerClock(f.remainingMs);
    const burnProgress = getOverallFocusBurnProgress();
    const isBreak = f.status !== 'idle' && f.phase === 'break';
    const isLit = f.status === 'running' && !isBreak;
    const isResting = f.status === 'paused' || isBreak;

    if (els.time.textContent !== clockStr) {
      els.time.textContent = clockStr;
    }

    const svg = els.candleWrap.querySelector('.candle-svg');
    if (svg) {
      svg.style.setProperty('--burn-progress', burnProgress.toFixed(4));
      if (!tickOnly) {
        svg.classList.toggle('is-lit', isLit);
        svg.classList.toggle('is-paused', isResting);
      }
    }

    if (tickOnly) return;

    const activePreset = getActiveCandlePreset();
    const pomoKey = 'pm:' + activePreset.id;
    if (!svg || els.tierId !== pomoKey) {
      els.candleWrap.innerHTML = buildCandleSvg(activePreset.id, 'pip-' + activePreset.id, {
        lit: isLit,
        paused: isResting,
        progress: burnProgress
      });
      els.tierId = pomoKey;
    }

    const task = getSelectedFocusTask();
    els.taskLabel.textContent = task ? task.title : activePreset.name;

    if (f.status === 'running') {
      els.status.textContent = isBreak ? 'Перерыв' : ('Цикл ' + f.currentCycle + '/' + f.cycles);
      els.toggleBtn.innerHTML = PAUSE_SVG + '<span>Пауза</span>';
    } else if (f.status === 'paused') {
      els.status.textContent = 'На паузе';
      els.toggleBtn.innerHTML = PLAY_SVG + '<span>Продолжить</span>';
    } else {
      els.status.textContent = 'Готов к фокусу';
      els.toggleBtn.innerHTML = PLAY_SVG + '<span>Старт</span>';
    }
  }

  async function toggleFocusPipWindow() {
    if (!isDocumentPipSupported()) return;
    const f = state.focus;

    if (f.pipWindow && !f.pipWindow.closed) {
      f.pipWindow.close();
      return;
    }

    try {
      const pipWin = await window.documentPictureInPicture.requestWindow({
        width: 248,
        height: 292
      });
      const doc = pipWin.document;
      doc.title = 'Kairo · Фокус';

      const style = doc.createElement('style');
      style.textContent = [
        '*{box-sizing:border-box;margin:0;padding:0;}',
        'html,body{width:100%;height:100%;overflow:hidden;background:radial-gradient(circle at 50% 25%,rgba(232,178,92,0.22),transparent 65%),#07080d;color:#f4f7fc;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display","Inter","Segoe UI",sans-serif;-webkit-font-smoothing:antialiased;user-select:none;}',
        '.pip-shell{height:100%;padding:14px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:6px;background:linear-gradient(135deg,rgba(255,255,255,0.08),rgba(255,255,255,0.02));border:1px solid rgba(255,255,255,0.16);box-shadow:inset 0 1px 0.5px rgba(255,255,255,0.28);}',
        '.pip-task{max-width:100%;font-size:11.5px;font-weight:560;color:rgba(225,232,245,0.78);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:2px 9px;border-radius:999px;background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.12);}',
        '.pip-candle{width:96px;height:110px;display:grid;place-items:center;}',
        '.candle-svg{width:100%;height:100%;overflow:visible;}',
        '.candle-burn-body{transition:transform 420ms linear;transform-box:fill-box;transform-origin:50% 100%;transform:scaleY(calc(1 - var(--burn-progress,0) * var(--melt-scale,0.56)));}',
        '.candle-burn-top{transition:transform 420ms linear;transform:translate3d(0,calc(var(--burn-progress,0) * var(--melt-drop,48px)),0);}',
        '.candle-flame-group{transform-box:fill-box;transform-origin:50% 92%;opacity:0.22;transform:scale(0.75);transition:opacity 320ms ease,transform 320ms ease;}',
        '.candle-svg.is-lit .candle-flame-group{opacity:1;transform:scale(1);animation:f1 1.9s ease-in-out infinite;}',
        '.candle-flame-halo{opacity:0;transition:opacity 320ms ease;}.candle-svg.is-lit .candle-flame-halo{opacity:0.8;}',
        '.candle-smoke,.candle-smoke-2,.candle-ignite-burst,.candle-wax-drip,.candle-spark{opacity:0;}',
        '@keyframes f1{0%,100%{transform:scale(1,1) skewX(0deg);}50%{transform:scale(1.04,0.96) skewX(2deg);}}',
        '.pip-time{font-size:36px;font-weight:700;line-height:1;letter-spacing:-0.03em;font-variant-numeric:tabular-nums;color:#fff;}',
        '.pip-status{font-size:11px;color:rgba(205,215,232,0.68);}',
        '.pip-btn{width:100%;height:36px;border-radius:12px;border:1px solid rgba(255,255,255,0.34);background:linear-gradient(155deg,rgba(236,243,255,0.28),rgba(176,192,218,0.16));color:#fff;font-size:13px;font-weight:600;display:inline-flex;align-items:center;justify-content:center;gap:7px;cursor:pointer;box-shadow:inset 0 1px 0.5px rgba(255,255,255,0.38);transition:transform 150ms ease,background 180ms ease;}',
        '.pip-btn:hover{background:linear-gradient(155deg,rgba(244,248,255,0.38),rgba(190,206,232,0.24));}',
        '.pip-btn:active{transform:scale(0.96);}'
      ].join('');
      doc.head.appendChild(style);

      const shell = doc.createElement('div');
      shell.className = 'pip-shell';
      shell.innerHTML =
        '<div class="pip-task"></div>' +
        '<div class="pip-candle"></div>' +
        '<div class="pip-time">30:00</div>' +
        '<div class="pip-status">Готов к фокусу</div>' +
        '<button type="button" class="pip-btn"></button>';
      doc.body.appendChild(shell);

      const toggleBtn = shell.querySelector('.pip-btn');
      function handlePipToggleClick() {
        markUserGesture();
        if (isPipStopwatchMode()) {
          if (state.stopwatch.running) pauseStopwatch();
          else startStopwatch();
          return;
        }
        if (state.focus.status === 'running') {
          pauseFocusTimer();
        } else {
          startFocusTimer();
        }
      }
      toggleBtn.addEventListener('click', handlePipToggleClick);

      f.pipWindow = pipWin;
      f.pipEls = {
        taskLabel: shell.querySelector('.pip-task'),
        candleWrap: shell.querySelector('.pip-candle'),
        time: shell.querySelector('.pip-time'),
        status: shell.querySelector('.pip-status'),
        toggleBtn: toggleBtn,
        tierId: null
      };

      if (dom.focusPipBtn) dom.focusPipBtn.setAttribute('aria-pressed', 'true');
      if (dom.swPipBtn) dom.swPipBtn.setAttribute('aria-pressed', 'true');
      syncFocusPipWindow(false);

      let pipCleaned = false;
      function cleanupPipWindow() {
        if (pipCleaned) return;
        pipCleaned = true;
        try { toggleBtn.removeEventListener('click', handlePipToggleClick); } catch (e) {}
        if (f.pipWindow === pipWin) {
          f.pipWindow = null;
          f.pipEls = null;
        }
        if (dom.focusPipBtn) dom.focusPipBtn.setAttribute('aria-pressed', 'false');
        if (dom.swPipBtn) dom.swPipBtn.setAttribute('aria-pressed', 'false');
        updateFocusTimerVisuals();
      }
      pipWin.addEventListener('pagehide', cleanupPipWindow, { once: true });
      pipWin.addEventListener('unload', cleanupPipWindow, { once: true });
    } catch (err) {
      // Пользователь отменил или браузер ограничил PiP
    }
  }

  function updateFocusTimerVisuals() {
    const f = state.focus;
    const plan = getFocusSessionPlan();
    const phaseProgress = f.phaseTotalMs > 0
      ? Math.max(0, Math.min(1, 1 - (f.remainingMs / f.phaseTotalMs)))
      : 0;
    const offset = FOCUS_RING_CIRCUMFERENCE * (1 - phaseProgress);

    dom.focusRingFill.style.strokeDasharray = String(FOCUS_RING_CIRCUMFERENCE);
    dom.focusRingFill.style.strokeDashoffset = String(offset);
    dom.focusTimeDisplay.textContent = formatTimerClock(f.remainingMs);

    const activePreset = getActiveCandlePreset();
    const isBreak = f.status !== 'idle' && f.phase === 'break';
    const isLit = f.status === 'running' && !isBreak;
    const isResting = f.status === 'paused' || isBreak;
    const burnProgress = getOverallFocusBurnProgress();

    // Обновляем SVG свечи (перестраиваем с плавным пружинистым переходом при смене выбранной свечи)
    const existingSvg = dom.focusCandleStage.querySelector('.candle-svg');
    if (!existingSvg || f.renderedTierId !== activePreset.id) {
      const changedTier = Boolean(f.renderedTierId && f.renderedTierId !== activePreset.id);
      dom.focusCandleStage.innerHTML = buildCandleSvg(activePreset.id, 'stage', {
        lit: isLit,
        paused: isResting,
        progress: burnProgress
      });
      f.renderedTierId = activePreset.id;
      if (dom.focusCollectionBtnThumb) {
        dom.focusCollectionBtnThumb.innerHTML = buildCandleSvg(activePreset.id, 'btn-thumb-' + activePreset.id, {
          lit: true,
          paused: false,
          progress: 0,
          isThumbnail: true
        });
      }
      if (dom.focusCollectionBtnCandleName) {
        dom.focusCollectionBtnCandleName.textContent = activePreset.name;
      }
      if (changedTier) {
        const nextSvg = dom.focusCandleStage.querySelector('.candle-svg');
        if (nextSvg) nextSvg.classList.add('candle-swap-in');
        const metaEl = dom.focusStageCard.querySelector('.focus-candle-meta');
        if (metaEl) {
          metaEl.classList.remove('focus-candle-meta-swap');
          void metaEl.offsetWidth;
          metaEl.classList.add('focus-candle-meta-swap');
        }
      }
    } else {
      existingSvg.classList.toggle('is-lit', isLit);
      existingSvg.classList.toggle('is-paused', isResting);
      existingSvg.style.setProperty('--burn-progress', burnProgress.toFixed(4));
    }

    dom.focusStageCard.classList.toggle('is-running', f.status === 'running');
    dom.focusStageCard.classList.toggle('is-break', isBreak);
    dom.focusSkipBreakBtn.hidden = !isBreak;
    if (dom.focusCandleStage) {
      const canIgniteByClick = f.status !== 'running' && !isBreak;
      dom.focusCandleStage.classList.toggle('is-ignitable', canIgniteByClick);
      dom.focusCandleStage.title = f.status === 'idle'
        ? 'Нажмите на фитиль, чтобы зажечь свечу'
        : (canIgniteByClick ? 'Нажмите, чтобы продолжить' : 'Свеча горит');
    }

    if (f.status === 'running') {
      dom.focusStartPauseIcon.innerHTML = PAUSE_SVG;
      dom.focusStartPauseText.textContent = 'Пауза';
      if (isBreak) {
        dom.focusStatusLabel.textContent = 'Перерыв ' + f.currentCycle + ' из ' + (f.cycles - 1) + ' • отдых';
        document.title = formatTimerClock(f.remainingMs) + ' · Перерыв — Kairo';
      } else {
        dom.focusStatusLabel.textContent = 'Цикл ' + f.currentCycle + ' из ' + f.cycles + ' • Фокус';
        document.title = formatTimerClock(f.remainingMs) + ' · Фокус (' + f.currentCycle + '/' + f.cycles + ') — Kairo';
      }
    } else if (f.status === 'paused') {
      dom.focusStartPauseIcon.innerHTML = PLAY_SVG;
      dom.focusStartPauseText.textContent = 'Продолжить';
      if (isBreak) {
        dom.focusStatusLabel.textContent = 'Перерыв ' + f.currentCycle + ' из ' + (f.cycles - 1) + ' • Пауза';
      } else {
        dom.focusStatusLabel.textContent = 'Цикл ' + f.currentCycle + ' из ' + f.cycles + ' • Пауза';
      }
      document.title = 'Пауза · Фокус — Kairo';
    } else {
      dom.focusStatusLabel.textContent = f.cycles > 1
        ? ('Готов к фокусу · ' + f.cycles + ' ' + pluralize(f.cycles, ['цикл', 'цикла', 'циклов']))
        : 'Готов к фокусу';
      dom.focusStartPauseIcon.innerHTML = PLAY_SVG;
      dom.focusStartPauseText.textContent = 'Старт';
      document.title = 'Kairo — задачи, календарь';
    }

    const locked = f.status !== 'idle';
    dom.focusDurationControls.classList.toggle('locked', locked);
    dom.focusCustomMinutes.disabled = locked;
    dom.focusCustomBreak.disabled = locked;
    f.lastRenderedClock = formatTimerClock(f.remainingMs);

    syncFocusAmbientTint();
    updateFocusSummaryBar();
    syncFocusPipWindow(false);
    AmbientMixer.sync();
  }

  function applyFocusSettings(partial) {
    if (state.focus.status !== 'idle') return;
    const f = state.focus;
    if (partial.focusMinutes !== undefined) {
      f.focusMinutes = Math.max(30, Math.min(180, Math.round(Number(partial.focusMinutes) || 30)));
    }
    if (partial.breakMinutes !== undefined) {
      f.breakMinutes = Math.max(1, Math.min(60, Math.round(Number(partial.breakMinutes) || 5)));
    }
    if (partial.cycles !== undefined) {
      f.cycles = Math.max(1, Math.min(8, Math.round(Number(partial.cycles) || 1)));
    }
    f.phase = 'focus';
    f.currentCycle = 1;
    f.phaseTotalMs = f.focusMinutes * 60 * 1000;
    f.remainingMs = f.phaseTotalMs;
    f.sessionStartTimestamp = null;

    Storage.saveFocusSettings({
      focusMinutes: f.focusMinutes,
      breakMinutes: f.breakMinutes,
      cycles: f.cycles
    });
    renderFocusSection();
  }

  function startFocusTimer() {
    if (state.monetization.preview.active && state.monetization.preview.kind === 'candle') {
      const previewId = state.monetization.preview.id;
      const previewLabel = state.monetization.preview.label;
      if (previewId === 'patron_gold') {
        showToast('Свеча «Меценат» в режиме превью — откройте статус Меценат ✦, чтобы зажечь её');
        handlePurchase('patron_pack');
      } else {
        showToast('Свеча «' + previewLabel + '» в режиме превью — откройте с Kairo Pro');
        openProModal('candle', 'Свеча «' + previewLabel + '»');
      }
      return;
    }
    const f = state.focus;
    if (f.status === 'running') return;
    const wasIdle = f.status === 'idle';
    if (wasIdle) {
      f.phase = 'focus';
      f.currentCycle = 1;
      f.phaseTotalMs = f.focusMinutes * 60 * 1000;
      f.remainingMs = f.phaseTotalMs;
      f.sessionStartTimestamp = Date.now();
      f.completedTaskOffer = null;
      renderFocusTaskCompleteBanner();
    } else if (f.remainingMs <= 0) {
      f.remainingMs = f.phaseTotalMs;
    }

    f.status = 'running';
    f.endTimestamp = Date.now() + f.remainingMs;

    if (f.intervalId) clearInterval(f.intervalId);
    f.intervalId = setInterval(tickFocusTimer, 250);
    updateFocusTimerVisuals();
    // Ритуал спички и звук чирка — только при новом старте (из idle), а после паузы тихо продолжаем
    if (wasIdle && f.phase === 'focus') {
      triggerCandleIgnitionFx();
    }
  }

  function pauseFocusTimer() {
    const f = state.focus;
    if (f.status !== 'running') return;
    if (f.intervalId) {
      clearInterval(f.intervalId);
      f.intervalId = null;
    }
    f.remainingMs = f.endTimestamp ? Math.max(0, f.endTimestamp - Date.now()) : f.remainingMs;
    f.endTimestamp = null;
    f.status = 'paused';
    updateFocusTimerVisuals();
  }

  function resetFocusTimer() {
    const f = state.focus;
    if (f.status === 'running' && f.endTimestamp) {
      f.remainingMs = Math.max(0, f.endTimestamp - Date.now());
    }
    const elapsedFocusMs = getElapsedFocusMs();
    const wasActiveFocus = f.status !== 'idle' && f.phase === 'focus';
    const shouldExtinguish = f.status !== 'idle' && elapsedFocusMs >= 60 * 1000;
    const plan = getFocusSessionPlan();
    const activePreset = getActiveCandlePreset();
    const linkedTask = getSelectedFocusTask();

    if (f.intervalId) {
      clearInterval(f.intervalId);
      f.intervalId = null;
    }
    f.status = 'idle';
    f.phase = 'focus';
    f.currentCycle = 1;
    f.sessionStartTimestamp = null;
    f.endTimestamp = null;
    f.phaseTotalMs = f.focusMinutes * 60 * 1000;
    f.remainingMs = f.phaseTotalMs;

    let recordedMins = 0;
    if (shouldExtinguish) {
      recordedMins = Math.max(1, Math.floor(elapsedFocusMs / 60000));
      Storage.recordExtinguishedFocusSession(
        recordedMins,
        plan.totalFocusMins,
        activePreset.id,
        {
          dateKey: getTodayKey(),
          taskId: linkedTask ? linkedTask.id : null,
          taskTitle: linkedTask ? linkedTask.title : null
        }
      );
      renderFocusLightShelf();
      renderFocusTaskSelector();
    }

    updateFocusTimerVisuals();
    if (shouldExtinguish) {
      triggerCandleExtinguishFx();
      showToast('Свеча потухла · добавлена на «Полку света» (без XP)');
    } else if (wasActiveFocus) {
      triggerCandleExtinguishFx();
      showToast('Свеча потушена · таймер сброшен');
    } else {
      showToast('Таймер сброшен');
    }
  }

  function skipCurrentBreak() {
    const f = state.focus;
    if (f.status === 'idle' || f.phase !== 'break') return;

    f.phase = 'focus';
    f.currentCycle = Math.min(f.cycles, f.currentCycle + 1);
    f.phaseTotalMs = f.focusMinutes * 60 * 1000;
    f.remainingMs = f.phaseTotalMs;
    f.status = 'running';
    f.endTimestamp = Date.now() + f.remainingMs;

    if (f.intervalId) clearInterval(f.intervalId);
    f.intervalId = setInterval(tickFocusTimer, 250);

    playPhaseTransitionSound('focus');
    updateFocusTimerVisuals();
    showToast('Перерыв пропущен · Цикл ' + f.currentCycle + ' из ' + f.cycles);
  }

  function advanceFocusPhase(silent) {
    const f = state.focus;

    if (f.phase === 'focus') {
      // Если это был последний цикл фокуса — сессия полностью завершена (перерыва после последнего нет)
      if (f.currentCycle >= f.cycles) {
        completeFocusSession();
        return 'completed';
      }
      // Иначе переходим к перерыву между циклами (сохраняя точное время без дрейфа после сна вкладки)
      const baseEnd = f.endTimestamp || Date.now();
      f.phase = 'break';
      f.phaseTotalMs = f.breakMinutes * 60 * 1000;
      f.endTimestamp = baseEnd + f.phaseTotalMs;
      f.remainingMs = Math.max(0, f.endTimestamp - Date.now());
      if (!silent) {
        playPhaseTransitionSound('break');
        updateFocusTimerVisuals();
        showToast('Цикл ' + f.currentCycle + ' завершён! Перерыв ' + f.breakMinutes + ' мин');
      }
      return 'break';
    } else {
      // Перерыв завершён -> следующий цикл фокуса
      const baseEnd = f.endTimestamp || Date.now();
      f.phase = 'focus';
      f.currentCycle = Math.min(f.cycles, f.currentCycle + 1);
      f.phaseTotalMs = f.focusMinutes * 60 * 1000;
      f.endTimestamp = baseEnd + f.phaseTotalMs;
      f.remainingMs = Math.max(0, f.endTimestamp - Date.now());
      if (!silent) {
        playPhaseTransitionSound('focus');
        updateFocusTimerVisuals();
        showToast('Перерыв завершён · Цикл ' + f.currentCycle + ' из ' + f.cycles);
      }
      return 'focus';
    }
  }

  function tickFocusTimer() {
    const f = state.focus;
    if (f.status !== 'running' || !f.endTimestamp) return;
    const now = Date.now();
    const left = f.endTimestamp - now;
    if (left <= 0) {
      // Корректно догоняем даже несколько фаз подряд после «засыпания» вкладки на 10+ минут
      let lastTransition = null;
      let guard = 0;
      while (f.status === 'running' && f.endTimestamp && f.endTimestamp <= now && guard < 24) {
        guard++;
        lastTransition = advanceFocusPhase(true);
        if (lastTransition === 'completed') return;
      }
      if (f.status === 'running' && f.endTimestamp) {
        f.remainingMs = Math.max(0, f.endTimestamp - now);
        if (lastTransition === 'break') {
          playPhaseTransitionSound('break');
          showToast('Цикл ' + f.currentCycle + ' завершён! Перерыв ' + f.breakMinutes + ' мин');
        } else if (lastTransition === 'focus') {
          playPhaseTransitionSound('focus');
          showToast('Перерыв завершён · Цикл ' + f.currentCycle + ' из ' + f.cycles);
        }
        updateFocusTimerVisuals();
      }
    } else {
      f.remainingMs = left;
      if (!document.hidden) {
        updateFocusTickOnly();
      }
    }
  }

  const LevelUpParticles = (function () {
    let rafId = null;
    let active = false;
    let particles = [];
    let width = 0;
    let height = 0;
    let dpr = 1;
    let lastTime = 0;
    let baseColor = '#ffe39a';
    let secColor = '#a78bfa';

    function spawn(canvas, accent, grad) {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth || 1024;
      height = window.innerHeight || 768;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      baseColor = accent || '#ffe39a';
      secColor = (grad && grad[2]) || '#a78bfa';
      const cx = width * 0.5;
      const cy = height * 0.44;
      const count = width < 640 ? 22 : 36;
      particles = [];
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
        const speed = 70 + Math.random() * 190;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 35,
          r: 1.8 + Math.random() * 2.8,
          life: 0,
          maxLife: 1.3 + Math.random() * 1.1,
          warm: i % 2 === 0
        });
      }
    }

    function stop() {
      active = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      const canvas = dom.levelUpCanvas;
      if (canvas) {
        const c = canvas.getContext('2d');
        if (c) c.clearRect(0, 0, canvas.width, canvas.height);
      }
    }

    function step(ts) {
      if (!active || document.hidden) {
        rafId = null;
        return;
      }
      const canvas = dom.levelUpCanvas;
      if (!canvas) { stop(); return; }
      const c = canvas.getContext('2d');
      if (!c) { stop(); return; }
      const dt = lastTime ? Math.min(0.05, (ts - lastTime) / 1000) : 0.016;
      lastTime = ts;

      c.save();
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, width, height);

      let alive = 0;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) continue;
        alive++;
        p.vx *= 0.985;
        p.vy = p.vy * 0.985 + 48 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const alpha = Math.max(0, 1 - (p.life / p.maxLife));
        c.globalAlpha = alpha;
        c.beginPath();
        c.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        c.fillStyle = p.warm ? baseColor : secColor;
        c.fill();
      }
      c.restore();

      if (alive > 0) {
        rafId = requestAnimationFrame(step);
      } else {
        stop();
      }
    }

    function start(accent, grad) {
      if (state.appearance && state.appearance.smoothMode) {
        stop();
        return;
      }
      const canvas = dom.levelUpCanvas;
      if (!canvas) return;
      spawn(canvas, accent, grad);
      active = true;
      lastTime = 0;
      if (!document.hidden && !rafId) {
        rafId = requestAnimationFrame(step);
      }
    }

    function onVisibilityChange(isHidden) {
      if (isHidden && rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      } else if (!isHidden && active && !rafId) {
        lastTime = 0;
        rafId = requestAnimationFrame(step);
      }
    }

    return { start: start, stop: stop, onVisibilityChange: onVisibilityChange };
  })();

  let levelUpOpenRankId = null;

  function openLevelUpOverlay(oldRank, newRank, queuedCandleId) {
    if (!dom.levelUpOverlay || !newRank) {
      if (queuedCandleId) openCandleUnlockModal(getCandleTierById(queuedCandleId));
      return;
    }
    state.focus.pendingCandleUnlockId = queuedCandleId || null;
    levelUpOpenRankId = newRank.id;

    dom.levelUpOverlay.style.setProperty('--levelup-accent', newRank.accent || '#ffe39a');
    dom.levelUpOverlay.style.setProperty('--levelup-glow', newRank.glow || 'rgba(255, 214, 120, 0.42)');
    if (dom.levelUpEyebrow) {
      dom.levelUpEyebrow.textContent = 'Новый уровень Пути Фокуса!';
    }
    if (dom.levelUpOldIcon && oldRank) {
      dom.levelUpOldIcon.innerHTML = buildRankIconSvg(oldRank.id, 'lvlup-old-' + oldRank.id, { locked: false });
    }
    if (dom.levelUpNewIcon) {
      dom.levelUpNewIcon.innerHTML = buildRankIconSvg(newRank.id, 'lvlup-new-' + newRank.id, { locked: false });
    }
    if (dom.levelUpRankTitle) {
      dom.levelUpRankTitle.textContent = newRank.name;
    }
    if (dom.levelUpRankTier) {
      dom.levelUpRankTier.textContent = 'Уровень ' + newRank.level + ' из ' + FOCUS_RANKS.length + ' · ' + formatRankThreshold(newRank.minXp);
    }
    if (dom.levelUpEffectTitle) {
      dom.levelUpEffectTitle.textContent = newRank.effectName || newRank.name;
    }
    if (dom.levelUpEffectDesc) {
      dom.levelUpEffectDesc.textContent = newRank.effectDesc || '';
    }
    if (dom.levelUpApplyEffectBtn) {
      const alreadyApplied = state.profile.activeRankEffect === newRank.id;
      dom.levelUpApplyEffectBtn.textContent = alreadyApplied ? 'Эффект уже применён' : 'Применить эффект ранга';
      dom.levelUpApplyEffectBtn.disabled = alreadyApplied;
    }

    dom.levelUpOverlay.hidden = false;
    playLevelUpChord();
    LevelUpParticles.start(newRank.accent, newRank.grad);
  }

  function closeLevelUpOverlay() {
    if (!dom.levelUpOverlay || dom.levelUpOverlay.hidden) return;
    LevelUpParticles.stop();
    dom.levelUpOverlay.hidden = true;
    levelUpOpenRankId = null;

    const queuedId = state.focus.pendingCandleUnlockId;
    state.focus.pendingCandleUnlockId = null;
    if (queuedId) {
      openCandleUnlockModal(getCandleTierById(queuedId));
    }
  }

  function completeFocusSession() {
    const f = state.focus;
    if (f.intervalId) {
      clearInterval(f.intervalId);
      f.intervalId = null;
    }
    const plan = getFocusSessionPlan();
    const linkedTask = getSelectedFocusTask();
    const todayKey = getTodayKey();
    const beforeData = Storage.getFocusData();
    const oldRank = getFocusRankProgress(beforeData.xp || beforeData.totalMinutes || 0).current;

    f.status = 'idle';
    f.phase = 'focus';
    f.currentCycle = 1;
    f.sessionStartTimestamp = null;
    f.endTimestamp = null;

    const totalFocusMins = plan.totalFocusMins;
    const activePreset = getActiveCandlePreset();
    const result = Storage.recordCompletedFocusSession(
      totalFocusMins,
      activePreset.id,
      {
        source: 'pomodoro',
        dateKey: todayKey,
        plannedMinutes: totalFocusMins,
        taskId: linkedTask ? linkedTask.id : null,
        taskTitle: linkedTask ? linkedTask.title : null
      }
    );

    if (linkedTask && !isTaskCompletedOnDate(linkedTask, todayKey)) {
      f.completedTaskOffer = {
        taskId: linkedTask.id,
        taskTitle: linkedTask.title,
        dateKey: todayKey,
        mins: totalFocusMins
      };
    } else {
      f.completedTaskOffer = null;
    }

    const newRank = getFocusRankProgress((result.data && (result.data.xp || result.data.totalMinutes)) || 0).current;

    playFocusCompleteSound();

    f.phaseTotalMs = f.focusMinutes * 60 * 1000;
    f.remainingMs = f.phaseTotalMs;

    renderSidebarSummary();
    renderFocusSection();
    renderProfileUI(result.data, Storage.getSyncState());

    const earnedSparks = Number(result.earnedCurrency) || totalFocusMins;
    const boostSuffix = result.boostApplied ? ' (бонус ×2 ⚡)' : '';
    if (newRank.level > oldRank.level) {
      openLevelUpOverlay(oldRank, newRank, result.newlyUnlockedCandleId);
      showToast('Новый уровень «' + newRank.name + '»! +' + earnedSparks + ' ✦' + boostSuffix + ' и +' + totalFocusMins + ' мин');
    } else if (result.newlyUnlockedCandleId) {
      openCandleUnlockModal(getCandleTierById(result.newlyUnlockedCandleId));
      showToast('Секретная свеча раскрыта! +' + earnedSparks + ' ✦' + boostSuffix);
    } else {
      showToast('Сессия завершена! +' + earnedSparks + ' ✦ Искр' + boostSuffix + ' и +' + totalFocusMins + ' мин');
    }
  }

  function openCandleUnlockModal(tier) {
    const isSecret = tier.category === 'secret';
    if (dom.candleUnlockEyebrow) {
      dom.candleUnlockEyebrow.textContent = isSecret
        ? 'Секретное достижение раскрыто!'
        : 'Достижение открыто!';
    }
    dom.candleUnlockStage.innerHTML = buildCandleSvg(tier.id, 'modal-' + tier.id, {
      lit: true,
      paused: false,
      progress: 0
    });
    dom.candleUnlockRarity.className = 'rarity-badge rarity-' + tier.rarity;
    dom.candleUnlockRarity.textContent = tier.rarityLabel;
    dom.candleUnlockTitle.textContent = tier.name;
    dom.candleUnlockDesc.textContent = isSecret
      ? (tier.desc + '. Достижение: «' + tier.unlockHint + '». Свеча разблокирована в магазине — теперь её можно приобрести за ' + formatNumberSpaced(tier.price || 0) + ' ✦!')
      : (tier.desc + '. Свеча доступна в вашей коллекции!');
    if (dom.candleUnlockCloseBtn) {
      dom.candleUnlockCloseBtn.textContent = isSecret ? 'Открыть в магазине' : 'Отлично';
    }
    showModalBackdrop(dom.candleUnlockModalBackdrop);
  }

  function closeCandleUnlockModal() {
    hideModalBackdrop(dom.candleUnlockModalBackdrop);
  }

  function renderFocusStats(focusData) {
    const data = focusData || Storage.getFocusData();
    const currency = Math.max(0, Number(data.focusCurrency) || 0);
    state.profile.focusCurrency = currency;

    const completedFromHistory = Array.isArray(data.sessions)
      ? data.sessions.filter(function (s) { return s && s.status === 'completed'; }).length
      : 0;
    const completedSessions = Math.max(
      0,
      Number.isFinite(Number(data.totalSessions)) ? Math.floor(Number(data.totalSessions)) : 0,
      completedFromHistory
    );

    const sessionsEl = dom.focusStatSessions || document.getElementById('focusStatSessions');
    const minutesEl = dom.focusStatMinutes || document.getElementById('focusStatMinutes');

    if (sessionsEl) sessionsEl.textContent = String(completedSessions);
    if (minutesEl) minutesEl.textContent = formatFocusMinutesTotal(data.totalMinutes);
    if (dom.focusHeaderCurrencyVal) {
      dom.focusHeaderCurrencyVal.textContent = formatNumberSpaced(currency);
    }
    if (dom.shopBalanceBadge) {
      dom.shopBalanceBadge.textContent = '✦ ' + formatNumberSpaced(currency);
    }
    if (dom.sparksModalBalanceVal) {
      dom.sparksModalBalanceVal.textContent = '✦ ' + formatNumberSpaced(currency);
    }
    if (dom.focusCollectionCountBadge) {
      const ownedCount = Array.isArray(data.ownedCandles) ? data.ownedCandles.length : 1;
      dom.focusCollectionCountBadge.textContent = ownedCount + ' / ' + CANDLE_TIERS.length;
    }
  }

  function handleBuyOrSelectCandle(tier, isOwned, isSecretLocked) {
    if (isSecretLocked) {
      showToast('Секретное достижение! Сначала выполните скрытое условие, чтобы открыть в магазине');
      return;
    }
    if (tier.patronOnly && !isPatronUnlocked()) {
      handlePurchase('patron_pack');
      return;
    }
    if (tier.proOnly && !isOwned && !isProUnlocked()) {
      openProModal('candle', 'Свеча «' + tier.name + '»');
      return;
    }
    if (isOwned) {
      if (state.monetization.preview.active && state.monetization.preview.kind === 'candle') {
        clearProPreview(true);
      }
      state.focus.selectedCandleId = tier.id;
      Storage.saveFocusCandle(tier.id);
      renderFocusSection();
      showToast('Выбрана свеча «' + tier.name + '»');
      return;
    }
    const res = Storage.purchaseFocusCandle(tier.id);
    if (!res.ok) {
      if (res.requiresPatron) {
        handlePurchase('patron_pack');
      } else if (res.missing > 0) {
        showToast('Не хватает ещё ' + formatNumberSpaced(res.missing) + ' ✦ Искр (1 мин фокуса = 1 ✦)');
      } else {
        showToast(res.error || 'Не удалось купить свечу');
      }
      return;
    }
    playPurchaseChime();
    if (state.monetization.preview.active && state.monetization.preview.kind === 'candle') {
      clearProPreview(true);
    }
    state.focus.selectedCandleId = tier.id;
    state.focus.lastGallerySig = '';
    renderFocusSection();
    renderProfileUI(res.data, Storage.getSyncState());
    showToast('Куплено и зажжено: «' + tier.name + '» (−' + formatNumberSpaced(res.price) + ' ✦)');
  }

  function handleBuyOrSelectStopwatch(tier, isOwned) {
    if (isOwned) {
      state.stopwatch.activeStopwatchId = tier.id;
      Storage.saveActiveStopwatch(tier.id);
      renderFocusSection();
      showToast('Выбран секундомер «' + tier.name + '»');
      return;
    }
    const res = Storage.purchaseStopwatch(tier.id);
    if (!res.ok) {
      if (res.missing > 0) {
        showToast('Не хватает ещё ' + formatNumberSpaced(res.missing) + ' ✦ Искр до модели «' + tier.name + '»');
      } else {
        showToast(res.error || 'Не удалось купить секундомер');
      }
      return;
    }
    playPurchaseChime();
    state.stopwatch.activeStopwatchId = tier.id;
    state.focus.lastStopwatchShopSig = '';
    renderFocusSection();
    renderProfileUI(res.data, Storage.getSyncState());
    showToast('Куплен секундомер «' + tier.name + '» (−' + formatNumberSpaced(res.price) + ' ✦)');
  }

  function renderShopStopwatches(focusData) {
    if (!dom.stopwatchesCollectionGrid) return;
    const data = focusData || Storage.getFocusData();
    const ownedSw = Array.isArray(data.ownedStopwatches) ? data.ownedStopwatches : ['sw_classic'];
    const activeSwId = ownedSw.includes(data.activeStopwatchId) ? data.activeStopwatchId : 'sw_classic';
    const currency = Number(data.focusCurrency) || 0;

    const sig = activeSwId + '|' + currency + '|' + ownedSw.slice().sort().join(',');
    if (sig === state.focus.lastStopwatchShopSig && dom.stopwatchesCollectionGrid.childElementCount > 0) {
      return;
    }
    state.focus.lastStopwatchShopSig = sig;
    dom.stopwatchesCollectionGrid.innerHTML = '';

    const frag = document.createDocumentFragment();
    STOPWATCH_TIERS.forEach(function (tier) {
      const isOwned = ownedSw.includes(tier.id);
      const isSelected = isOwned && activeSwId === tier.id;
      const canAfford = currency >= tier.price;

      const card = document.createElement('article');
      card.className = 'sw-shop-card' +
        (isSelected ? ' selected' : '') +
        (tier.holiday ? ' is-holiday' : '');
      card.title = isOwned
        ? (tier.name + ' · Нажмите, чтобы использовать в секундомере')
        : (tier.name + ' · Купить за ' + formatNumberSpaced(tier.price) + ' ✦');

      const art = document.createElement('div');
      art.className = 'sw-shop-art';
      art.appendChild(createCandlePreviewEl('stopwatch', tier.id, {
        lit: isOwned || canAfford,
        paused: false,
        isThumbnail: true
      }));

      const badge = document.createElement('span');
      badge.className = 'rarity-badge rarity-' + tier.rarity;
      badge.textContent = tier.rarityLabel;

      const nameEl = document.createElement('h3');
      nameEl.className = 'candle-card-name';
      nameEl.textContent = tier.name;

      const descEl = document.createElement('p');
      descEl.className = 'sw-shop-desc';
      descEl.textContent = tier.desc;

      const statusEl = document.createElement('div');
      statusEl.className = 'candle-card-status';
      if (isSelected) {
        statusEl.innerHTML = '<span class="candle-active-pill">' + CHECK_SVG + ' Выбран</span>';
      } else if (isOwned) {
        statusEl.innerHTML = '<span class="candle-unlocked-pill">' + CHECK_SVG + ' В коллекции</span>';
      } else {
        statusEl.innerHTML =
          '<span class="candle-price-pill ' + (canAfford ? 'can-afford' : 'is-unaffordable') + '">✦ Купить · ' + formatNumberSpaced(tier.price) + '</span>' +
          '<span class="candle-locked-hint">' + escapeHtml(tier.unlockHint) + '</span>';
      }

      card.appendChild(art);
      card.appendChild(badge);
      card.appendChild(nameEl);
      card.appendChild(descEl);
      card.appendChild(statusEl);
      card.addEventListener('click', function () {
        handleBuyOrSelectStopwatch(tier, isOwned);
      });
      frag.appendChild(card);
    });

    dom.stopwatchesCollectionGrid.appendChild(frag);
  }

  function renderFocusSection() {
    const focusData = Storage.getFocusData();
    const unlockedMap = focusData.unlockedCandles || {};
    const ownedCandles = Array.isArray(focusData.ownedCandles) ? focusData.ownedCandles : ['classic_wax'];
    const currency = Number(focusData.focusCurrency) || 0;
    const f = state.focus;

    if (focusData.selectedCandleId && ownedCandles.includes(focusData.selectedCandleId)) {
      f.selectedCandleId = focusData.selectedCandleId;
    } else {
      f.selectedCandleId = 'classic_wax';
    }
    if (focusData.activeStopwatchId) {
      state.stopwatch.activeStopwatchId = focusData.activeStopwatchId;
    }

    // Статистика, Искры и значок уровня XP
    renderFocusRankBadge(focusData);
    renderFocusStats(focusData);

    // Текущая выбранная свеча на сцене
    const activePreset = getActiveCandlePreset();
    dom.focusStageCard.setAttribute('data-rarity', activePreset.rarity);
    dom.focusCandleRarity.className = 'rarity-badge rarity-' + activePreset.rarity;
    dom.focusCandleRarity.textContent = activePreset.rarityLabel;
    dom.focusCandleName.textContent = activePreset.name;
    dom.focusCandleHint.textContent = activePreset.desc;

    // Пресеты и ручной ввод фокуса
    dom.focusPresets.querySelectorAll('.preset-btn').forEach(function (btn) {
      const m = Number(btn.getAttribute('data-minutes'));
      btn.classList.toggle('active', m === f.focusMinutes);
    });
    if (document.activeElement !== dom.focusCustomMinutes) {
      dom.focusCustomMinutes.value = String(f.focusMinutes);
    }

    // Степпер циклов
    dom.focusCyclesValue.textContent = String(f.cycles);
    dom.focusCyclesUnit.textContent = pluralize(f.cycles, ['цикл', 'цикла', 'циклов']);
    dom.focusCyclesDec.disabled = f.status !== 'idle' || f.cycles <= 1;
    dom.focusCyclesInc.disabled = f.status !== 'idle' || f.cycles >= 8;

    // Пресеты и состояние блока перерыва
    const hasBreaks = f.cycles > 1;
    dom.focusBreakCard.classList.toggle('is-no-break', !hasBreaks);
    dom.focusBreakNote.textContent = hasBreaks
      ? ((f.cycles - 1) + ' × ' + f.breakMinutes + ' мин')
      : 'Без перерыва';
    dom.focusBreakPresets.querySelectorAll('.preset-btn').forEach(function (btn) {
      const b = Number(btn.getAttribute('data-break'));
      btn.classList.toggle('active', b === f.breakMinutes);
    });
    if (document.activeElement !== dom.focusCustomBreak) {
      dom.focusCustomBreak.value = String(f.breakMinutes);
    }

    updateFocusTimerVisuals();

    // Фильтр категорий магазина свечей
    if (dom.candleCategoryTabs) {
      dom.candleCategoryTabs.querySelectorAll('[data-candle-cat]').forEach(function (btn) {
        const active = btn.getAttribute('data-candle-cat') === f.candleCategory;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', String(active));
      });
    }

    // Вкладки магазина (Свечи Помодоро / Секундомеры)
    const isSwShop = state.focusShopTab === 'stopwatches';
    if (dom.shopCandlesPane) dom.shopCandlesPane.hidden = isSwShop;
    if (dom.shopStopwatchesPane) dom.shopStopwatchesPane.hidden = !isSwShop;
    if (dom.focusShopTabSwitcher) {
      dom.focusShopTabSwitcher.querySelectorAll('[data-shop-tab]').forEach(function (btn) {
        const active = btn.getAttribute('data-shop-tab') === state.focusShopTab;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', String(active));
      });
    }
    if (dom.focusShopSubtitle) {
      dom.focusShopSubtitle.textContent = isSwShop
        ? 'Коллекция из 5 свечей-секундомеров разной редкости за Искры фокуса'
        : 'Покупайте свечи за Искры фокуса и раскрывайте секретные достижения';
    }

    // Ленивый рендер магазина 24 свечей (18 бесплатных + 5 Pro + Меценат)
    const hasPro = isProUnlocked();
    const hasPatron = isPatronUnlocked();
    const gallerySig = f.candleCategory + '|' + f.selectedCandleId + '|' + currency + '|' +
      (hasPro ? '1' : '0') + '|' + (hasPatron ? '1' : '0') + '|' +
      ownedCandles.slice().sort().join(',') + '|' + Object.keys(unlockedMap).sort().join(',');
    if (gallerySig !== f.lastGallerySig || dom.candlesCollectionGrid.childElementCount === 0) {
      f.lastGallerySig = gallerySig;
      dom.candlesCollectionGrid.innerHTML = '';
      const visibleCandles = CANDLE_TIERS.filter(function (c) {
        return f.candleCategory === 'all' || c.category === f.candleCategory;
      });

      const frag = document.createDocumentFragment();
      visibleCandles.forEach(function (tier, tierIdx) {
        const isOwned = ownedCandles.includes(tier.id) || (tier.patronOnly && hasPatron) || (tier.proOnly && hasPro);
        const isSecret = tier.category === 'secret';
        const isPatronLocked = Boolean(tier.patronOnly && !hasPatron);
        const isProLocked = Boolean(tier.proOnly && !hasPro);
        const isAchievementUnlocked = Boolean(unlockedMap[tier.id] && unlockedMap[tier.id].unlocked);
        const isSecretLocked = isSecret && !isAchievementUnlocked;
        const isSelected = isOwned && tier.id === f.selectedCandleId;
        const canAfford = currency >= (tier.price || 0);

        const card = document.createElement('article');
        card.className = 'candle-card ' +
          (isOwned ? 'unlocked' : 'locked') +
          (isSecretLocked ? ' is-secret-locked' : '') +
          (tier.proOnly ? ' is-pro-card' : '') +
          (isProLocked ? ' is-pro-locked' : '') +
          (tier.patronOnly ? ' is-patron-card' : '') +
          (isSelected ? ' selected' : '') +
          (tier.holiday ? ' is-holiday' : '');
        card.style.setProperty('--stagger-i', String(tierIdx));
        if (tier.proOnly || tier.patronOnly) {
          card.style.setProperty('--candle-card-glow', tier.glowCss || 'rgba(255, 212, 114, 0.35)');
        }
        card.title = isOwned
          ? (tier.name + ' · Нажмите, чтобы зажечь')
          : (isPatronLocked
            ? 'Эксклюзив статуса «Меценат ✦» · нажмите для поддержки или посмотрите превью'
            : (isProLocked
              ? (tier.name + ' · Доступно с Kairo Pro · можно посмотреть превью')
              : (isSecretLocked
                ? 'Секретная свеча · Скрытое достижение'
                : (tier.name + ' · Купить за ' + formatNumberSpaced(tier.price) + ' ✦'))));

        const art = document.createElement('div');
        art.className = 'candle-card-art';
        art.appendChild(createCandlePreviewEl('candle', tier.id, {
          lit: isOwned || Boolean(tier.proOnly) || Boolean(tier.patronOnly) || (!isSecretLocked && canAfford),
          paused: false,
          progress: 0,
          secretLocked: isSecretLocked,
          isThumbnail: !(tier.proOnly || tier.patronOnly),
          animatedLive: Boolean(tier.proOnly || tier.patronOnly)
        }));

        if (isProLocked) {
          const proBadge = document.createElement('span');
          proBadge.className = 'pro-pill candle-pro-pill';
          proBadge.textContent = '✦ Pro';
          card.appendChild(proBadge);
        } else if (isPatronLocked) {
          const patronPill = document.createElement('span');
          patronPill.className = 'patron-badge candle-patron-pill';
          patronPill.textContent = '✦ Меценат';
          card.appendChild(patronPill);
        }

        if (!isOwned && !isSecretLocked && !isProLocked && !isPatronLocked) {
          const lockOverlay = document.createElement('div');
          lockOverlay.className = 'candle-lock-overlay';
          lockOverlay.innerHTML = '<span class="candle-lock-badge" aria-hidden="true">' + (isAchievementUnlocked && isSecret ? '🔓' : LOCK_SVG) + '</span>';
          art.appendChild(lockOverlay);
        }

        const rarityBadge = document.createElement('span');
        rarityBadge.className = 'rarity-badge ' + (isSecretLocked ? 'rarity-secret' : ('rarity-' + tier.rarity));
        rarityBadge.textContent = isSecretLocked ? 'СЕКРЕТНАЯ' : tier.rarityLabel;

        const nameEl = document.createElement('h3');
        nameEl.className = 'candle-card-name';
        nameEl.textContent = isSecretLocked ? 'Секретная свеча' : tier.name;

        const statusEl = document.createElement('div');
        statusEl.className = 'candle-card-status';

        if (isSelected) {
          statusEl.innerHTML = '<span class="candle-active-pill">' + CHECK_SVG + ' Выбрана</span>' +
            (isSecret ? '<span class="candle-unlocked-date">' + escapeHtml(tier.unlockHint) + '</span>' : '');
        } else if (isOwned) {
          statusEl.innerHTML =
            '<span class="candle-unlocked-pill">' + CHECK_SVG + ' В коллекции</span>' +
            '<span class="candle-unlocked-date">' + escapeHtml(isSecret ? tier.unlockHint : 'Нажмите, чтобы зажечь') + '</span>';
        } else if (isPatronLocked) {
          statusEl.innerHTML =
            '<span class="candle-patron-single-note">Награда статуса Меценат</span>' +
            '<button type="button" class="pro-preview-btn candle-preview-btn" data-preview-candle="' + escapeHtml(tier.id) + '">Посмотреть превью</button>';
        } else if (isProLocked) {
          statusEl.innerHTML =
            '<span class="candle-pro-single-note">Доступно в Kairo Pro</span>' +
            '<button type="button" class="pro-preview-btn candle-preview-btn" data-preview-candle="' + escapeHtml(tier.id) + '">Посмотреть превью</button>';
        } else if (isSecretLocked) {
          statusEl.innerHTML = '<span class="candle-locked-hint candle-secret-hint">Скрытое достижение • Условие неизвестно</span>';
        } else {
          // Обычная, редкая, эпическая, новогодняя или разблокированная секретная — покупка за Искры
          statusEl.innerHTML =
            '<span class="candle-price-pill ' + (canAfford ? 'can-afford' : 'is-unaffordable') + '">✦ Купить · ' + formatNumberSpaced(tier.price) + '</span>' +
            (isSecret
              ? '<span class="candle-secret-unlocked-tag">Достижение открыто: ' + escapeHtml(tier.unlockHint) + '</span>'
              : '<span class="candle-locked-hint">' + escapeHtml(tier.unlockHint) + '</span>');
        }

        const previewBtn = statusEl.querySelector('[data-preview-candle]');
        if (previewBtn) {
          previewBtn.addEventListener('click', function (ev) {
            ev.stopPropagation();
            startProPreview('candle', tier.id, tier.name);
          });
        }

        card.appendChild(art);
        card.appendChild(rarityBadge);
        card.appendChild(nameEl);
        card.appendChild(statusEl);
        card.style.cursor = 'pointer';
        card.addEventListener('click', function () {
          handleBuyOrSelectCandle(tier, isOwned, isSecretLocked);
        });

        frag.appendChild(card);
      });
      dom.candlesCollectionGrid.appendChild(frag);
    }

    renderShopStopwatches(focusData);
    renderFocusTaskSelector(focusData);
    renderStopwatchTaskSelector(focusData);
    renderFocusTaskCompleteBanner();
    renderFocusLightShelf(focusData);
    applyFocusTabVisibility();
    updateStopwatchDisplay();
  }

  // ==================== СЕКУНДОМЕР В ВИДЕ СВЕЧИ + ПОДРОБНАЯ СТАТИСТИКА ====================

  function setFocusShopTab(shopTab) {
    state.focusShopTab = shopTab === 'stopwatches' ? 'stopwatches' : 'candles';
    renderFocusSection();
    syncAllSlidingPills(false);
  }

  function applyFocusTabVisibility() {
    const tab = state.focusTab === 'stopwatch' ? 'stopwatch' : 'pomodoro';
    const isPomo = tab === 'pomodoro';
    const isSw = tab === 'stopwatch';

    if (dom.focusPomodoroPane) {
      dom.focusPomodoroPane.hidden = !isPomo;
      dom.focusPomodoroPane.classList.toggle('active', isPomo);
    }
    if (dom.focusStopwatchPane) {
      dom.focusStopwatchPane.hidden = !isSw;
      dom.focusStopwatchPane.classList.toggle('active', isSw);
    }
    if (dom.focusCollectionSection) {
      dom.focusCollectionSection.hidden = false;
    }

    if (dom.focusToolbarSubtitle) {
      dom.focusToolbarSubtitle.textContent = isPomo
        ? 'Таймер Помодоро и коллекция свечей'
        : 'Свеча-секундомер, круги и заработок Искр ✦';
    }

    if (dom.focusTabSwitcher) {
      dom.focusTabSwitcher.querySelectorAll('[data-focus-tab]').forEach(function (btn) {
        const active = btn.getAttribute('data-focus-tab') === tab;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', String(active));
      });
    }
  }

  function setFocusTab(tab) {
    if (tab === 'stats') {
      switchSection('stats');
      return;
    }
    const next = tab === 'stopwatch' ? 'stopwatch' : 'pomodoro';
    state.focusTab = next;
    if (next !== 'pomodoro' && state.focus.zenMode) {
      setFocusZenMode(false);
    }
    if (next === 'stopwatch' && state.focusShopTab === 'candles' && !state.stopwatch.running) {
      // На вкладке Секундомер удобно сразу видеть доступные модели в магазине
      state.focusShopTab = 'stopwatches';
    } else if (next === 'pomodoro' && state.focusShopTab === 'stopwatches') {
      state.focusShopTab = 'candles';
    }
    if (next === 'stats') {
      renderFocusStatistics();
    } else if (next === 'stopwatch') {
      renderStopwatchLaps();
      updateStopwatchDisplay(false);
    }
    renderFocusSection();
    syncAllSlidingPills(false);
  }

  function getStopwatchElapsedMs() {
    const sw = state.stopwatch;
    if (sw.running && sw.startTimestamp !== null) {
      return sw.accumulatedMs + Math.max(0, Date.now() - sw.startTimestamp);
    }
    return sw.accumulatedMs;
  }

  function formatStopwatchParts(totalMs) {
    const ms = Math.max(0, Math.floor(totalMs));
    const hours = Math.floor(ms / 3600000);
    const mins = Math.floor((ms % 3600000) / 60000);
    const secs = Math.floor((ms % 60000) / 1000);
    const centis = Math.floor((ms % 1000) / 10);
    return {
      main: pad2(hours) + ':' + pad2(mins) + ':' + pad2(secs),
      ms: '.' + pad2(centis),
      full: pad2(hours) + ':' + pad2(mins) + ':' + pad2(secs) + '.' + pad2(centis)
    };
  }

  const SW_DIAL_ARC_CIRCUMFERENCE = 2 * Math.PI * 126;

  function buildStopwatchDial() {
    if (dom.swDialArc) {
      dom.swDialArc.style.strokeDasharray = String(SW_DIAL_ARC_CIRCUMFERENCE);
      dom.swDialArc.style.strokeDashoffset = String(SW_DIAL_ARC_CIRCUMFERENCE);
    }
  }

  function triggerStopwatchIgnitionFx() {
    const sw = state.stopwatch;
    playCandleIgniteSound();
    const svg = dom.swCandleStage && dom.swCandleStage.querySelector('.candle-svg');
    if (!svg) return;
    if (sw.igniteTimer) clearTimeout(sw.igniteTimer);
    svg.classList.remove('is-extinguishing', 'is-igniting');
    void svg.offsetWidth;
    svg.classList.add('is-igniting');
    sw.igniteTimer = setTimeout(function () {
      const curSvg = dom.swCandleStage && dom.swCandleStage.querySelector('.candle-svg');
      if (curSvg) curSvg.classList.remove('is-igniting');
      sw.igniteTimer = null;
    }, 760);
  }

  function triggerStopwatchExtinguishFx() {
    const sw = state.stopwatch;
    playCandleExtinguishSound();
    const svg = dom.swCandleStage && dom.swCandleStage.querySelector('.candle-svg');
    if (!svg) return;
    if (sw.extinguishTimer) clearTimeout(sw.extinguishTimer);
    svg.classList.remove('is-igniting', 'is-extinguishing');
    void svg.offsetWidth;
    svg.classList.add('is-extinguishing');
    sw.extinguishTimer = setTimeout(function () {
      const curSvg = dom.swCandleStage && dom.swCandleStage.querySelector('.candle-svg');
      if (curSvg) curSvg.classList.remove('is-extinguishing');
      sw.extinguishTimer = null;
    }, 1450);
  }

  function updateStopwatchDisplay(tickOnly) {
    const sw = state.stopwatch;
    const elapsed = getStopwatchElapsedMs();

    if (tickOnly && sw.stageOffscreen) {
      syncFocusPipWindow(true);
      return;
    }

    const parts = formatStopwatchParts(elapsed);
    const earnedMins = Math.floor(elapsed / 60000);

    if (dom.swMainTime && (!tickOnly || sw.lastMainText !== parts.main)) {
      dom.swMainTime.textContent = parts.main;
      sw.lastMainText = parts.main;
    }
    if (dom.swMsTime && (!tickOnly || sw.lastMsText !== parts.ms)) {
      dom.swMsTime.textContent = parts.ms;
      sw.lastMsText = parts.ms;
    }

    if (dom.swDialArc) {
      const secFraction = (elapsed % 60000) / 60000;
      const arcOffset = elapsed === 0
        ? SW_DIAL_ARC_CIRCUMFERENCE
        : SW_DIAL_ARC_CIRCUMFERENCE * (1 - secFraction);
      if (!tickOnly) {
        dom.swDialArc.style.strokeDasharray = String(SW_DIAL_ARC_CIRCUMFERENCE);
      }
      dom.swDialArc.style.strokeDashoffset = String(arcOffset.toFixed(2));
    }

    if (!tickOnly || sw.lastEarnedMins !== earnedMins) {
      sw.lastEarnedMins = earnedMins;
      if (dom.swRewardPreview) {
        dom.swRewardPreview.hidden = earnedMins < 1;
        if (earnedMins >= 1) {
          dom.swRewardPreview.textContent = '+' + formatNumberSpaced(earnedMins) + ' ✦ и +' + earnedMins + ' мин при сохранении';
        }
      }
      if (dom.swFinishSaveBtn) {
        dom.swFinishSaveBtn.disabled = sw.saving || earnedMins < 1;
      }
    }

    const swSvg = dom.swCandleStage && dom.swCandleStage.querySelector('.candle-svg');
    if (swSvg) {
      const swBurn = Math.min(1, elapsed / 3600000);
      swSvg.style.setProperty('--burn-progress', swBurn.toFixed(4));
    }

    if (tickOnly) {
      syncFocusPipWindow(true);
      return;
    }

    const activeSw = getActiveStopwatchPreset();
    if (dom.stopwatchStageCard) {
      dom.stopwatchStageCard.classList.toggle('is-running', sw.running);
      dom.stopwatchStageCard.setAttribute('data-rarity', activeSw.rarity);
    }
    if (dom.swCandleRarity) {
      dom.swCandleRarity.className = 'rarity-badge rarity-' + activeSw.rarity;
      dom.swCandleRarity.textContent = activeSw.rarityLabel;
    }
    if (dom.swCandleName) dom.swCandleName.textContent = activeSw.name;
    if (dom.swCandleHint) dom.swCandleHint.textContent = activeSw.desc;

    const isLit = Boolean(sw.running);
    const isPaused = !sw.running && elapsed > 0;
    if (dom.swCandleStage) {
      const existingSvg = dom.swCandleStage.querySelector('.candle-svg');
      if (!existingSvg || sw.renderedSwId !== activeSw.id) {
        dom.swCandleStage.innerHTML = buildStopwatchCandleSvg(activeSw.id, 'sw-stage-' + activeSw.id, {
          lit: isLit,
          paused: isPaused
        });
        sw.renderedSwId = activeSw.id;
      } else {
        existingSvg.classList.toggle('is-lit', isLit);
        existingSvg.classList.toggle('is-paused', isPaused);
      }
      dom.swCandleStage.classList.toggle('is-ignitable', !sw.running);
    }

    if (dom.swStatusLabel && dom.swStartPauseIcon && dom.swStartPauseText) {
      if (sw.running) {
        dom.swStatusLabel.textContent = 'Свеча горит · идёт отсчёт';
        dom.swStartPauseIcon.innerHTML = PAUSE_SVG;
        dom.swStartPauseText.textContent = 'Пауза';
      } else if (elapsed > 0) {
        dom.swStatusLabel.textContent = 'На паузе';
        dom.swStartPauseIcon.innerHTML = PLAY_SVG;
        dom.swStartPauseText.textContent = 'Продолжить';
      } else {
        dom.swStatusLabel.textContent = 'Готов к отсчёту';
        dom.swStartPauseIcon.innerHTML = PLAY_SVG;
        dom.swStartPauseText.textContent = 'Старт';
      }
    }

    if (dom.swLapBtn) dom.swLapBtn.disabled = !sw.running;
    if (dom.swResetBtn) dom.swResetBtn.disabled = sw.running ? false : elapsed === 0;

    syncFocusAmbientTint();
    syncFocusPipWindow(false);
    AmbientMixer.sync();
  }

  function tickStopwatch(nowTs) {
    const sw = state.stopwatch;
    if (!sw.running || document.hidden) {
      sw.rafId = null;
      return;
    }
    const ts = Number.isFinite(nowTs) ? nowTs : performance.now();
    if (!sw.lastRenderRealMs || (ts - sw.lastRenderRealMs) >= 55) {
      sw.lastRenderRealMs = ts;
      updateStopwatchDisplay(true);
    }
    sw.rafId = requestAnimationFrame(tickStopwatch);
  }

  function startStopwatch() {
    const sw = state.stopwatch;
    if (sw.running) return;
    const wasZero = getStopwatchElapsedMs() < 50;
    sw.running = true;
    sw.startTimestamp = Date.now();
    sw.lastRenderRealMs = 0;
    sw.lastMainText = '';
    sw.lastMsText = '';
    sw.lastEarnedMins = -1;
    updateStopwatchDisplay(false);
    if (wasZero) {
      triggerStopwatchIgnitionFx();
    }
    if (sw.rafId) cancelAnimationFrame(sw.rafId);
    sw.rafId = requestAnimationFrame(tickStopwatch);
  }

  function pauseStopwatch() {
    const sw = state.stopwatch;
    if (!sw.running) return;
    sw.accumulatedMs = getStopwatchElapsedMs();
    sw.startTimestamp = null;
    sw.running = false;
    if (sw.rafId) {
      cancelAnimationFrame(sw.rafId);
      sw.rafId = null;
    }
    updateStopwatchDisplay(false);
  }

  function finishAndSaveStopwatch() {
    const sw = state.stopwatch;
    if (sw.saving) return;
    const elapsed = getStopwatchElapsedMs();
    const mins = Math.floor(elapsed / 60000);
    if (mins < 1) {
      showToast('Минимальное время для сохранения — 1 минута');
      return;
    }

    sw.saving = true;
    try {
      if (sw.rafId) {
        cancelAnimationFrame(sw.rafId);
        sw.rafId = null;
      }
      sw.running = false;
      sw.startTimestamp = null;
      sw.accumulatedMs = 0;
      sw.laps = [];

      const activeSw = getActiveStopwatchPreset();
      const linkedTask = getSelectedStopwatchTask();
      const todayKey = getTodayKey();
      const beforeData = Storage.getFocusData();
      const oldRank = getFocusRankProgress(beforeData.xp || beforeData.totalMinutes || 0).current;

      const result = Storage.recordCompletedFocusSession(mins, null, {
        source: 'stopwatch',
        stopwatchId: activeSw.id,
        dateKey: todayKey,
        plannedMinutes: mins,
        taskId: linkedTask ? linkedTask.id : null,
        taskTitle: linkedTask ? linkedTask.title : null
      });

      const newRank = getFocusRankProgress((result.data && (result.data.xp || result.data.totalMinutes)) || 0).current;

      triggerStopwatchExtinguishFx();
      updateStopwatchDisplay(false);
      renderStopwatchLaps();
      renderSidebarSummary();
      renderFocusSection();
      renderProfileUI(result.data, Storage.getSyncState());

      const earnedSwSparks = Number(result.earnedCurrency) || mins;
      const boostSwSuffix = result.boostApplied ? ' (бонус ×2 ⚡)' : '';
      if (newRank.level > oldRank.level) {
        openLevelUpOverlay(oldRank, newRank, result.newlyUnlockedCandleId);
        showToast('Секундомер сохранён! Новый уровень «' + newRank.name + '» (+' + earnedSwSparks + ' ✦' + boostSwSuffix + ')');
      } else if (result.newlyUnlockedCandleId) {
        openCandleUnlockModal(getCandleTierById(result.newlyUnlockedCandleId));
        showToast('Секундомер сохранён: +' + earnedSwSparks + ' ✦' + boostSwSuffix + ' и раскрыта секретная свеча!');
      } else {
        showToast('Сессия секундомера сохранена! +' + earnedSwSparks + ' ✦ Искр' + boostSwSuffix + ' и +' + mins + ' мин');
      }
    } finally {
      sw.saving = false;
      updateStopwatchDisplay(false);
    }
  }

  function resetStopwatch() {
    const sw = state.stopwatch;
    const hadRunning = sw.running || sw.accumulatedMs > 0;
    if (sw.rafId) {
      cancelAnimationFrame(sw.rafId);
      sw.rafId = null;
    }
    sw.accumulatedMs = 0;
    sw.startTimestamp = null;
    sw.running = false;
    sw.laps = [];

    if (hadRunning) {
      triggerStopwatchExtinguishFx();
    }
    updateStopwatchDisplay(false);
    renderStopwatchLaps();
  }

  function recordStopwatchLap() {
    const sw = state.stopwatch;
    if (!sw.running) return;
    const totalMs = getStopwatchElapsedMs();
    const prevTotal = sw.laps.length > 0 ? sw.laps[sw.laps.length - 1].totalMs : 0;
    const splitMs = Math.max(0, totalMs - prevTotal);
    sw.laps.push({
      lapNumber: sw.laps.length + 1,
      splitMs: splitMs,
      totalMs: totalMs
    });
    renderStopwatchLaps();
  }

  function renderStopwatchLaps() {
    const laps = state.stopwatch.laps;
    dom.swLapsCountBadge.textContent = laps.length + ' ' + pluralize(laps.length, ['круг', 'круга', 'кругов']);

    if (laps.length === 0) {
      dom.swLapsList.innerHTML = '<div class="sw-laps-empty">Нажмите «Круг» во время отсчёта, чтобы зафиксировать промежуточное время.</div>';
      return;
    }

    let minSplit = Infinity;
    let maxSplit = -1;
    if (laps.length >= 2) {
      laps.forEach(function (l) {
        if (l.splitMs < minSplit) minSplit = l.splitMs;
        if (l.splitMs > maxSplit) maxSplit = l.splitMs;
      });
    }

    const frag = document.createDocumentFragment();
    for (let i = laps.length - 1; i >= 0; i--) {
      const lap = laps[i];
      const row = document.createElement('div');
      let cls = 'sw-lap-row';
      if (laps.length >= 2 && minSplit !== maxSplit) {
        if (lap.splitMs === minSplit) cls += ' fastest';
        else if (lap.splitMs === maxSplit) cls += ' slowest';
      }
      row.className = cls;
      row.innerHTML =
        '<span class="sw-lap-num">Круг ' + lap.lapNumber + '</span>' +
        '<span class="sw-lap-split">+' + formatStopwatchParts(lap.splitMs).full + '</span>' +
        '<span class="sw-lap-total">' + formatStopwatchParts(lap.totalMs).full + '</span>';
      frag.appendChild(row);
    }

    dom.swLapsList.innerHTML = '';
    dom.swLapsList.appendChild(frag);
  }

  /**
   * Чистый расчёт статистики Фокуса и Секундомера для отображения и автотестов.
   */
  function computeFocusStatistics(focusData, sourceFilter, periodDays, todayKeyInput) {
    const data = focusData || Storage.getFocusData();
    const src = ['all', 'pomodoro', 'stopwatch'].includes(sourceFilter) ? sourceFilter : 'all';
    const days = periodDays === 365 ? 365 : (periodDays === 30 ? 30 : 7);
    const todayDate = todayKeyInput ? parseDateKey(todayKeyInput) : stripTime(new Date());
    const todayKey = toDateKey(todayDate);
    const weekStartDate = startOfWeekMonday(todayDate);
    const weekStartKey = toDateKey(weekStartDate);
    const monthPrefix = todayKey.slice(0, 7);

    const completedAll = (data.sessions || []).filter(function (s) {
      return s && s.status === 'completed';
    });
    const completed = completedAll.filter(function (s) {
      if (src === 'all') return true;
      const itemSrc = s.source === 'stopwatch' ? 'stopwatch' : 'pomodoro';
      return itemSrc === src;
    });

    let historyMinutes = 0;
    let todayMinutes = 0;
    let weekMinutes = 0;
    let monthMinutes = 0;
    let maxMinutes = 0;
    const byDate = new Map();
    const itemCounts = new Map();
    const taskMap = new Map();

    completed.forEach(function (s) {
      const m = Math.max(1, Number(s.durationMinutes) || 0);
      historyMinutes += m;
      if (m > maxMinutes) maxMinutes = m;
      if (s.dateKey === todayKey) todayMinutes += m;
      if (s.dateKey >= weekStartKey && s.dateKey <= todayKey) weekMinutes += m;
      if (s.dateKey && s.dateKey.slice(0, 7) === monthPrefix) monthMinutes += m;

      if (s.dateKey) {
        const cur = byDate.get(s.dateKey) || { mins: 0, sessions: 0 };
        cur.mins += m;
        cur.sessions += 1;
        byDate.set(s.dateKey, cur);
      }

      const isSw = s.source === 'stopwatch';
      const itemKey = isSw ? ('sw:' + (s.stopwatchId || 'sw_classic')) : ('c:' + (s.candleTierId || 'classic_wax'));
      itemCounts.set(itemKey, (itemCounts.get(itemKey) || 0) + 1);

      if (s.taskId || s.taskTitle) {
        const tKey = s.taskId || ('title:' + s.taskTitle);
        const existing = taskMap.get(tKey) || { id: s.taskId, title: s.taskTitle || 'Задача', mins: 0, sessions: 0 };
        const liveTask = s.taskId ? Storage.getTaskById(s.taskId) : null;
        if (liveTask && liveTask.title) existing.title = liveTask.title;
        existing.mins += m;
        existing.sessions += 1;
        taskMap.set(tKey, existing);
      }
    });

    // Стрики (текущая и лучшая серия дней подряд)
    const uniqueDays = Array.from(byDate.keys()).sort();
    let bestStreak = 0;
    let run = 0;
    let prevDateObj = null;
    uniqueDays.forEach(function (dk) {
      const d = parseDateKey(dk);
      if (prevDateObj && Math.round((d - prevDateObj) / 86400000) === 1) {
        run += 1;
      } else {
        run = 1;
      }
      if (run > bestStreak) bestStreak = run;
      prevDateObj = d;
    });

    let currentStreak = 0;
    let checkKey = byDate.has(todayKey) ? todayKey : toDateKey(addDays(todayDate, -1));
    if (byDate.has(checkKey)) {
      let cursor = parseDateKey(checkKey);
      while (byDate.has(toDateKey(cursor))) {
        currentStreak += 1;
        cursor = addDays(cursor, -1);
      }
    }

    // Любимая свеча или секундомер
    let favoriteKey = null;
    let favoriteCount = 0;
    itemCounts.forEach(function (cnt, k) {
      if (cnt > favoriteCount) {
        favoriteCount = cnt;
        favoriteKey = k;
      }
    });
    let favoriteName = '—';
    if (favoriteKey) {
      if (favoriteKey.startsWith('sw:')) {
        favoriteName = getStopwatchTierById(favoriteKey.slice(3)).name;
      } else {
        favoriteName = getCandleTierById(favoriteKey.slice(2)).name;
      }
    }

    // Дневная или помесячная серия для графика (7 дней / 30 дней / 12 месяцев)
    const dailySeries = [];
    let maxDailyMins = 0;
    if (days === 365) {
      const byMonth = new Map();
      completed.forEach(function (s) {
        if (!s.dateKey || s.dateKey.length < 7) return;
        const ym = s.dateKey.slice(0, 7);
        const cur = byMonth.get(ym) || { mins: 0, sessions: 0 };
        cur.mins += Math.max(1, Number(s.durationMinutes) || 0);
        cur.sessions += 1;
        byMonth.set(ym, cur);
      });
      for (let i = 11; i >= 0; i--) {
        const mDate = new Date(todayDate.getFullYear(), todayDate.getMonth() - i, 1, 12, 0, 0);
        const ymKey = mDate.getFullYear() + '-' + pad2(mDate.getMonth() + 1);
        const stat = byMonth.get(ymKey) || { mins: 0, sessions: 0 };
        if (stat.mins > maxDailyMins) maxDailyMins = stat.mins;
        dailySeries.push({
          dateKey: ymKey,
          shortLabel: MONTHS_SHORT[mDate.getMonth()] + ' ' + mDate.getFullYear(),
          dayNum: MONTHS_SHORT[mDate.getMonth()],
          mins: stat.mins,
          sessions: stat.sessions
        });
      }
    } else {
      for (let i = days - 1; i >= 0; i--) {
        const d = addDays(todayDate, -i);
        const dk = toDateKey(d);
        const stat = byDate.get(dk) || { mins: 0, sessions: 0 };
        if (stat.mins > maxDailyMins) maxDailyMins = stat.mins;
        dailySeries.push({
          dateKey: dk,
          shortLabel: d.getDate() + ' ' + MONTHS_SHORT[d.getMonth()],
          dayNum: String(d.getDate()),
          mins: stat.mins,
          sessions: stat.sessions
        });
      }
    }

    const totalMinutes = src === 'all'
      ? Math.max(Number(data.totalMinutes) || 0, historyMinutes)
      : (src === 'pomodoro'
        ? Math.max(Number(data.pomodoroMinutes) || 0, historyMinutes)
        : Math.max(Number(data.stopwatchMinutes) || 0, historyMinutes));

    const sessionsCount = src === 'all'
      ? Math.max(Number(data.totalSessions) || 0, completed.length)
      : (src === 'pomodoro'
        ? Math.max(Number(data.pomodoroSessions) || 0, completed.length)
        : Math.max(Number(data.stopwatchSessions) || 0, completed.length));

    const avgMinutes = completed.length > 0 ? Math.round(historyMinutes / completed.length) : 0;
    const topTasks = Array.from(taskMap.values()).sort(function (a, b) {
      return b.mins - a.mins;
    }).slice(0, 6);

    return {
      source: src,
      periodDays: days,
      totalMinutes: totalMinutes,
      pomodoroMinutes: Number(data.pomodoroMinutes) || 0,
      stopwatchMinutes: Number(data.stopwatchMinutes) || 0,
      todayMinutes: todayMinutes,
      weekMinutes: weekMinutes,
      monthMinutes: monthMinutes,
      sessionsCount: sessionsCount,
      avgMinutes: avgMinutes,
      maxMinutes: maxMinutes,
      currentStreak: currentStreak,
      bestStreak: bestStreak,
      earnedSparks: Math.max(Number(data.totalEarnedCurrency) || 0, Number(data.focusCurrency) || 0),
      currentBalance: Number(data.focusCurrency) || 0,
      favoriteName: favoriteName,
      favoriteCount: favoriteCount,
      dailySeries: dailySeries,
      maxDailyMins: maxDailyMins,
      topTasks: topTasks
    };
  }

  function renderFocusStatistics(focusData) {
    if (!dom.focusStatsPane) return;
    const data = focusData || Storage.getFocusData();
    const st = computeFocusStatistics(data, state.focusStatsSource, state.focusStatsPeriod);
    const hasPro = isProUnlocked();
    const isStatsDemo = Boolean(state.monetization.preview.active && state.monetization.preview.kind === 'statsDemo');
    const unlockedView = hasPro || isStatsDemo;
    const metric = ['focus', 'tasks', 'habits'].includes(state.focusStatsMetric) ? state.focusStatsMetric : 'focus';

    if (dom.focusStatsSourceSwitch) {
      dom.focusStatsSourceSwitch.querySelectorAll('[data-stats-source]').forEach(function (btn) {
        const active = btn.getAttribute('data-stats-source') === st.source;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', String(active));
      });
    }
    if (dom.focusStatsPeriodSwitch) {
      dom.focusStatsPeriodSwitch.querySelectorAll('[data-stats-period]').forEach(function (btn) {
        const active = Number(btn.getAttribute('data-stats-period')) === st.periodDays;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', String(active));
      });
    }
    if (dom.statsChartMetricSwitch) {
      dom.statsChartMetricSwitch.querySelectorAll('[data-chart-metric]').forEach(function (btn) {
        const active = btn.getAttribute('data-chart-metric') === metric;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', String(active));
      });
    }

    // ---- КРОСС-РАЗДЕЛЬНАЯ АНАЛИТИКА (ЗАДАЧИ И ПРИВЫЧКИ) ----
    const todayDate = stripTime(new Date());
    const allTasks = Storage.getTasks();
    const allHabits = Storage.getHabits();

    let tasksDoneTotal = 0;
    let tasksDone7d = 0;
    let tasksScheduled7d = 0;
    const taskCountByDate = new Map();

    allTasks.forEach(function (t) {
      if (t.repeat && t.repeat !== 'none') {
        const dates = Array.isArray(t.completedDates) ? t.completedDates : [];
        tasksDoneTotal += dates.length;
        dates.forEach(function (dk) {
          taskCountByDate.set(dk, (taskCountByDate.get(dk) || 0) + 1);
        });
      } else if (t.completed) {
        tasksDoneTotal += 1;
        if (t.date) {
          taskCountByDate.set(t.date, (taskCountByDate.get(t.date) || 0) + 1);
        }
      }
    });

    for (let i = 0; i < 7; i++) {
      const d = addDays(todayDate, -i);
      const dk = toDateKey(d);
      const dayTasks = getExpandedTasksForDate(dk).filter(function (t) {
        return getTaskStatusOnDate(t, dk).status === 'active';
      });
      const dayDone = dayTasks.filter(function (t) { return isTaskCompletedOnDate(t, dk); }).length;
      tasksScheduled7d += dayTasks.length;
      tasksDone7d += dayDone;
    }

    let habitsScheduled7d = 0;
    let habitsDone7d = 0;
    const habitCountByDate = new Map();
    allHabits.forEach(function (h) {
      const comp = h.completions || {};
      Object.keys(comp).forEach(function (dk) {
        if (comp[dk]) {
          habitCountByDate.set(dk, (habitCountByDate.get(dk) || 0) + 1);
        }
      });
    });
    for (let i = 0; i < 7; i++) {
      const d = addDays(todayDate, -i);
      const dk = toDateKey(d);
      const due = getHabitsForDate(d);
      habitsScheduled7d += due.length;
      habitsDone7d += due.filter(function (h) { return Boolean(h.completions && h.completions[dk]); }).length;
    }

    const habitsRate7d = habitsScheduled7d > 0 ? Math.round((habitsDone7d / habitsScheduled7d) * 100) : 0;
    const tasksRate7d = tasksScheduled7d > 0 ? Math.round((tasksDone7d / tasksScheduled7d) * 100) : (tasksDone7d > 0 ? 100 : 0);
    const focusDays7d = computeFocusStatistics(data, st.source, 7).dailySeries.filter(function (d) { return d.mins > 0; }).length;
    const focusRate7d = Math.min(100, Math.round((focusDays7d / 7) * 100));
    const combinedDone7d = tasksDone7d + habitsDone7d;
    const combinedTotal7d = tasksScheduled7d + habitsScheduled7d;
    const combinedPct7d = combinedTotal7d > 0 ? Math.round((combinedDone7d / combinedTotal7d) * 100) : (combinedDone7d > 0 ? 100 : 0);

    // ---- 1. ОБНОВЛЕНИЕ 4 ГЛАВНЫХ HERO KPI-КАРТОЧЕК ----
    if (dom.statTotalTime) dom.statTotalTime.textContent = formatFocusMinutesTotal(st.totalMinutes);
    if (dom.statFocusTrend) {
      dom.statFocusTrend.textContent = st.sessionsCount > 0
        ? (st.sessionsCount + ' ' + pluralize(st.sessionsCount, ['сес.', 'сес.', 'сес.']))
        : 'Старт';
    }
    if (dom.statTodayTime) dom.statTodayTime.textContent = 'Сегодня: ' + formatFocusMinutesTotal(st.todayMinutes);
    if (dom.statWeekMonthTime) dom.statWeekMonthTime.textContent = 'Неделя: ' + formatFocusMinutesTotal(st.weekMinutes);
    if (dom.statTotalBreakdown) {
      dom.statTotalBreakdown.innerHTML =
        'Помодоро ' + formatFocusMinutesTotal(st.pomodoroMinutes) +
        ' · Секундомер ' + formatFocusMinutesTotal(st.stopwatchMinutes) +
        ' · <span id="statSessionsCount">' + st.sessionsCount + '</span> сес. (<span id="statAvgMaxSession">ср. ' + st.avgMinutes + ' м</span>)';
    }

    if (dom.statStreaks) {
      dom.statStreaks.textContent = st.currentStreak + ' ' + pluralize(st.currentStreak, ['день', 'дня', 'дней']);
    }
    if (dom.statStreakBadge) {
      dom.statStreakBadge.textContent = st.currentStreak > 0 ? 'В огне 🔥' : 'Начните сегодня';
    }
    if (dom.statBestStreak) {
      dom.statBestStreak.textContent = 'Рекорд: ' + st.bestStreak + ' ' + pluralize(st.bestStreak, ['день', 'дня', 'дней']);
    }

    if (dom.statTasksDone) dom.statTasksDone.textContent = formatNumberSpaced(combinedDone7d > 0 ? combinedDone7d : tasksDoneTotal);
    if (dom.statTasksTrend) dom.statTasksTrend.textContent = combinedPct7d + '%';
    if (dom.statTasksSub) {
      dom.statTasksSub.innerHTML = 'Задачи: ' + tasksDone7d + ' · Привычки: <span id="statHabitsRate">' + habitsRate7d + '%</span>';
    }
    if (dom.statHabitsSub) {
      dom.statHabitsSub.textContent = allHabits.length + ' ' + pluralize(allHabits.length, ['активная привычка', 'активные привычки', 'активных привычек']);
    }
    if (dom.statCompletedBarFill) {
      dom.statCompletedBarFill.style.width = combinedPct7d + '%';
    }

    if (dom.statEarnedSparks) dom.statEarnedSparks.textContent = '✦ ' + formatNumberSpaced(st.earnedSparks);
    if (dom.statCurrentBalance) dom.statCurrentBalance.textContent = '✦ ' + formatNumberSpaced(st.currentBalance);
    if (dom.statFavoriteItem) dom.statFavoriteItem.textContent = st.favoriteName;
    if (dom.statFavoriteSub) {
      dom.statFavoriteSub.textContent = st.favoriteCount > 0
        ? ('Использовано в ' + st.favoriteCount + ' ' + pluralize(st.favoriteCount, ['сессии', 'сессиях', 'сессиях']))
        : 'Зажгите первую свечу в «Фокусе»';
    }

    // ---- 2. ПРЕМИАЛЬНЫЙ ГРАФИК АКТИВНОСТИ (CUBIC BEZIER + Y-AXIS + FLOATING TOOLTIP + METRIC SWITCH) ----
    const chartLocked = !unlockedView && st.periodDays !== 7;
    if (dom.focusStatsChartWrap) {
      const useDemoChart = (chartLocked || isStatsDemo) && st.periodDays !== 7;
      let series = [];

      if (useDemoChart) {
        const demoBase = st.periodDays === 365
          ? [190, 240, 310, 275, 360, 420, 390, 460, 510, 480, 560, 620]
          : [25, 45, 30, 60, 50, 75, 40, 65, 90, 55, 80, 70, 95, 60, 85, 110, 75, 65, 90, 120, 85, 70, 105, 95, 115, 80, 100, 125, 90, 110];
        series = st.dailySeries.map(function (base, i) {
          const v = demoBase[i % demoBase.length];
          const val = metric === 'focus' ? v : Math.max(1, Math.round(v / (metric === 'tasks' ? 18 : 24)));
          return {
            shortLabel: base.shortLabel,
            dayNum: base.dayNum,
            value: val,
            sessions: Math.max(1, Math.round(val / 25))
          };
        });
      } else if (metric === 'focus') {
        series = st.dailySeries.map(function (item) {
          return { shortLabel: item.shortLabel, dayNum: item.dayNum, value: item.mins, sessions: item.sessions };
        });
      } else {
        const srcMap = metric === 'tasks' ? taskCountByDate : habitCountByDate;
        if (st.periodDays === 365) {
          const byMonth = new Map();
          srcMap.forEach(function (cnt, dk) {
            if (!dk || dk.length < 7) return;
            const ym = dk.slice(0, 7);
            byMonth.set(ym, (byMonth.get(ym) || 0) + cnt);
          });
          series = st.dailySeries.map(function (item) {
            return { shortLabel: item.shortLabel, dayNum: item.dayNum, value: byMonth.get(item.dateKey) || 0, sessions: 0 };
          });
        } else {
          series = st.dailySeries.map(function (item) {
            return { shortLabel: item.shortLabel, dayNum: item.dayNum, value: srcMap.get(item.dateKey) || 0, sessions: 0 };
          });
        }
      }

      const totalVal = series.reduce(function (a, b) { return a + b.value; }, 0);
      const maxValRaw = series.reduce(function (m, b) { return Math.max(m, b.value); }, 0);
      const isZeroEmpty = totalVal === 0 && !chartLocked && !isStatsDemo;

      const metricColor = metric === 'tasks'
        ? '#6cb8ff'
        : (metric === 'habits' ? '#5be4a8' : 'var(--accent-color, #ffd478)');
      const periodLabel = st.periodDays === 365 ? '12 месяцев' : (st.periodDays + ' дней');
      const totalSummaryText = metric === 'focus'
        ? formatFocusMinutesTotal(totalVal)
        : (metric === 'tasks'
          ? (totalVal + ' ' + pluralize(totalVal, ['задача', 'задачи', 'задач']))
          : (totalVal + ' ' + pluralize(totalVal, ['выполнение', 'выполнения', 'выполнений'])));

      if (dom.focusStatsChartSummary) {
        dom.focusStatsChartSummary.textContent = (isStatsDemo && st.periodDays !== 7 ? 'Демо · ' : '') +
          'За последние ' + periodLabel + ': ' + totalSummaryText;
      }

      const chartW = 660;
      const chartH = 212;
      const padL = 42;
      const padR = 18;
      const topPad = 20;
      const botPad = 30;
      const plotW = chartW - padL - padR;
      const plotH = chartH - topPad - botPad;
      const baseY = topPad + plotH;
      const maxVal = Math.max(metric === 'focus' ? 30 : 4, Math.ceil((maxValRaw || 0) * 1.15));

      function buildCubicPath(points) {
        if (points.length === 0) return '';
        if (points.length === 1) return 'M ' + points[0].x.toFixed(1) + ' ' + points[0].y.toFixed(1);
        let d = 'M ' + points[0].x.toFixed(1) + ' ' + points[0].y.toFixed(1);
        for (let i = 0; i < points.length - 1; i++) {
          const p0 = points[i];
          const p1 = points[i + 1];
          const cpx = (p0.x + p1.x) / 2;
          d += ' C ' + cpx.toFixed(1) + ' ' + p0.y.toFixed(1) + ', ' + cpx.toFixed(1) + ' ' + p1.y.toFixed(1) + ', ' + p1.x.toFixed(1) + ' ' + p1.y.toFixed(1);
        }
        return d;
      }

      let gridSvg = '';
      const ySteps = [maxVal, Math.round(maxVal / 2), 0];
      ySteps.forEach(function (val, gIdx) {
        const gy = topPad + (plotH * gIdx) / 2;
        const yTxt = metric === 'focus' ? (val + 'м') : String(val);
        gridSvg +=
          '<line x1="' + padL + '" y1="' + gy.toFixed(1) + '" x2="' + (chartW - padR) + '" y2="' + gy.toFixed(1) + '" stroke="rgba(255,255,255,' + (gIdx === 2 ? '0.14' : '0.08') + ')" stroke-dasharray="' + (gIdx === 2 ? '0' : '4 5') + '" stroke-width="1"/>' +
          '<text x="' + (padL - 8) + '" y="' + (gy + 3.5).toFixed(1) + '" text-anchor="end" font-size="10" fill="rgba(210,222,240,0.52)">' + yTxt + '</text>';
      });

      const stepX = series.length > 1 ? plotW / (series.length - 1) : 0;
      const pts = series.map(function (item, idx) {
        const x = series.length > 1 ? (padL + idx * stepX) : (padL + plotW / 2);
        const ratio = item.value > 0 ? Math.max(0.06, item.value / maxVal) : 0;
        const y = baseY - ratio * plotH;
        return { x: x, y: y, item: item, idx: idx };
      });

      let chartBodySvg = '';
      if (isZeroEmpty) {
        const ghostWave = [0.16, 0.34, 0.24, 0.56, 0.42, 0.68, 0.48].map(function (r, idx, arr) {
          return { x: padL + (plotW * idx) / (arr.length - 1), y: baseY - r * plotH };
        });
        const gLine = buildCubicPath(ghostWave);
        const gArea = gLine + ' L ' + (padL + plotW).toFixed(1) + ' ' + baseY.toFixed(1) + ' L ' + padL + ' ' + baseY.toFixed(1) + ' Z';
        chartBodySvg =
          '<path d="' + gArea + '" fill="url(#kairoStatsAreaGrad)" opacity="0.32"/>' +
          '<path d="' + gLine + '" fill="none" stroke="' + metricColor + '" stroke-opacity="0.28" stroke-dasharray="5 5" stroke-width="2" stroke-linecap="round"/>';
      } else {
        const linePath = buildCubicPath(pts);
        const areaPath = pts.length > 1
          ? (linePath + ' L ' + pts[pts.length - 1].x.toFixed(1) + ' ' + baseY.toFixed(1) + ' L ' + pts[0].x.toFixed(1) + ' ' + baseY.toFixed(1) + ' Z')
          : '';
        const colHitW = Math.max(14, plotW / Math.max(1, series.length));
        let nodesSvg = '';
        pts.forEach(function (pt, idx) {
          const isLast = idx === pts.length - 1;
          const showLabel = st.periodDays === 7 || st.periodDays === 365 || idx % 5 === 0 || isLast;
          const r = pt.item.value > 0 ? (isLast ? 5 : 3.6) : 2.2;
          nodesSvg +=
            '<g class="stats-bar-col stats-line-node" tabindex="0" data-idx="' + idx + '">' +
              '<rect x="' + (pt.x - colHitW * 0.5).toFixed(1) + '" y="0" width="' + colHitW.toFixed(1) + '" height="' + chartH + '" fill="transparent"/>' +
              '<line class="stats-node-guide" x1="' + pt.x.toFixed(1) + '" y1="' + pt.y.toFixed(1) + '" x2="' + pt.x.toFixed(1) + '" y2="' + baseY.toFixed(1) + '" stroke="rgba(255,255,255,0.2)" stroke-dasharray="2 3" stroke-width="1"/>' +
              '<circle class="stats-node-halo" cx="' + pt.x.toFixed(1) + '" cy="' + pt.y.toFixed(1) + '" r="' + (r + 5.5).toFixed(1) + '" fill="' + metricColor + '" fill-opacity="0.28"/>' +
              '<circle class="stats-node-dot" cx="' + pt.x.toFixed(1) + '" cy="' + pt.y.toFixed(1) + '" r="' + r.toFixed(1) + '" fill="' + (pt.item.value > 0 ? '#ffffff' : 'rgba(255,255,255,0.35)') + '" stroke="' + metricColor + '" stroke-width="2.2"/>' +
              (showLabel ? '<text x="' + pt.x.toFixed(1) + '" y="' + (chartH - 7) + '" text-anchor="middle" font-size="10" fill="rgba(225,232,245,0.68)">' + (st.periodDays === 7 ? pt.item.shortLabel : pt.item.dayNum) + '</text>' : '') +
            '</g>';
        });
        chartBodySvg =
          (areaPath ? '<path d="' + areaPath + '" fill="url(#kairoStatsAreaGrad)"/>' : '') +
          (linePath ? '<path d="' + linePath + '" fill="none" stroke="' + metricColor + '" stroke-opacity="0.32" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>' : '') +
          (linePath ? '<path d="' + linePath + '" fill="none" stroke="' + metricColor + '" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>' : '') +
          nodesSvg;
      }

      dom.focusStatsChartWrap.innerHTML =
        '<svg class="focus-stats-chart-svg" viewBox="0 0 ' + chartW + ' ' + chartH + '" preserveAspectRatio="none" role="img" aria-label="Плавный график активности">' +
          '<defs>' +
            '<linearGradient id="kairoStatsAreaGrad" x1="0" y1="0" x2="0" y2="1">' +
              '<stop offset="0%" stop-color="' + metricColor + '" stop-opacity="0.46"/>' +
              '<stop offset="72%" stop-color="' + metricColor + '" stop-opacity="0.1"/>' +
              '<stop offset="100%" stop-color="' + metricColor + '" stop-opacity="0"/>' +
            '</linearGradient>' +
          '</defs>' +
          gridSvg +
          chartBodySvg +
        '</svg>';

      if (dom.statsChartEmptyOverlay) {
        dom.statsChartEmptyOverlay.hidden = !isZeroEmpty;
        if (dom.statsChartEmptyTitle) {
          dom.statsChartEmptyTitle.textContent = metric === 'focus'
            ? 'За этот период пока 0 минут фокуса'
            : (metric === 'tasks' ? 'Нет выполненных задач за период' : 'Нет отметок привычек за период');
        }
      }
      if (dom.focusStatsTooltip) {
        dom.focusStatsTooltip.hidden = true;
      }

      if (!isZeroEmpty) {
        const showFloatingTip = function (pt, colEl) {
          dom.focusStatsChartWrap.querySelectorAll('.stats-bar-col.is-active').forEach(function (el) {
            el.classList.remove('is-active');
          });
          if (colEl) colEl.classList.add('is-active');
          if (!dom.focusStatsTooltip || !pt) return;
          const valLabel = metric === 'focus'
            ? (formatFocusMinutesTotal(pt.item.value) + (pt.item.sessions > 0 ? (' · ' + pt.item.sessions + ' сес.') : ''))
            : (metric === 'tasks'
              ? (pt.item.value + ' ' + pluralize(pt.item.value, ['задача', 'задачи', 'задач']))
              : (pt.item.value + ' ' + pluralize(pt.item.value, ['привычка', 'привычки', 'привычек'])));
          dom.focusStatsTooltip.innerHTML = '<strong>' + escapeHtml(pt.item.shortLabel) + '</strong> · ' + escapeHtml(valLabel);
          const pctX = Math.max(12, Math.min(88, (pt.x / chartW) * 100));
          const pctY = Math.max(8, Math.min(72, (pt.y / chartH) * 100));
          dom.focusStatsTooltip.style.left = pctX.toFixed(1) + '%';
          dom.focusStatsTooltip.style.top = pctY.toFixed(1) + '%';
          dom.focusStatsTooltip.hidden = false;
        };

        dom.focusStatsChartWrap.querySelectorAll('.stats-bar-col').forEach(function (col) {
          const idx = Number(col.getAttribute('data-idx'));
          const pt = pts[idx];
          col.addEventListener('mouseenter', function () { showFloatingTip(pt, col); });
          col.addEventListener('focus', function () { showFloatingTip(pt, col); });
          col.addEventListener('click', function () { showFloatingTip(pt, col); });
        });
        dom.focusStatsChartWrap.onmouseleave = function () {
          if (dom.focusStatsTooltip) dom.focusStatsTooltip.hidden = true;
          dom.focusStatsChartWrap.querySelectorAll('.stats-bar-col.is-active').forEach(function (el) {
            el.classList.remove('is-active');
          });
        };
      }
    }

    // ---- 3. КОЛЬЦА «БАЛАНС ПРОДУКТИВНОСТИ» В СТИЛЕ APPLE FITNESS ----
    if (dom.statsBalanceRings) {
      function ringStatus(pct) {
        if (pct >= 80) return 'Отлично';
        if (pct >= 50) return 'В ритме';
        if (pct > 0) return 'Хороший старт';
        return 'Ждёт старта';
      }
      const rings = [
        { id: 'tasks', label: 'Задачи', pct: tasksRate7d, meta: tasksDone7d + '/' + tasksScheduled7d, g1: '#5ef2ff', g2: '#3b82f6', glow: 'rgba(94, 212, 255, 0.34)' },
        { id: 'habits', label: 'Привычки', pct: habitsRate7d, meta: habitsDone7d + '/' + habitsScheduled7d, g1: '#7efcd0', g2: '#10b981', glow: 'rgba(92, 232, 174, 0.34)' },
        { id: 'focus', label: 'Фокус', pct: focusRate7d, meta: focusDays7d + '/7 дн.', g1: '#ffe68c', g2: '#f59e0b', glow: 'rgba(255, 210, 96, 0.36)' }
      ];
      const circ = 2 * Math.PI * 38;
      dom.statsBalanceRings.innerHTML = rings.map(function (r) {
        const targetOffset = (circ * (1 - Math.max(0, Math.min(100, r.pct)) / 100)).toFixed(1);
        return '<div class="balance-ring-item" style="--ring-glow:' + r.glow + '">' +
          '<div class="balance-ring-svg-wrap">' +
            '<svg viewBox="0 0 98 98" class="balance-ring-svg" aria-hidden="true">' +
              '<defs><linearGradient id="ringGrad-' + r.id + '" x1="0%" y1="0%" x2="100%" y2="100%">' +
                '<stop offset="0%" stop-color="' + r.g1 + '"/>' +
                '<stop offset="100%" stop-color="' + r.g2 + '"/>' +
              '</linearGradient></defs>' +
              '<circle cx="49" cy="49" r="38" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="9"/>' +
              '<circle class="balance-ring-arc" cx="49" cy="49" r="38" fill="none" stroke="url(#ringGrad-' + r.id + ')" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + circ.toFixed(1) + '" stroke-dashoffset="' + circ.toFixed(1) + '" data-target-offset="' + targetOffset + '" transform="rotate(-90 49 49)"/>' +
            '</svg>' +
            '<strong class="balance-ring-pct">' + r.pct + '%</strong>' +
          '</div>' +
          '<span class="balance-ring-label">' + r.label + '</span>' +
          '<span class="balance-ring-meta">' + r.meta + ' · ' + ringStatus(r.pct) + '</span>' +
        '</div>';
      }).join('');
      requestAnimationFrame(function () {
        dom.statsBalanceRings.querySelectorAll('.balance-ring-arc').forEach(function (arc) {
          arc.setAttribute('stroke-dashoffset', arc.getAttribute('data-target-offset') || '0');
        });
      });
    }

    // ---- 4. «ЛУЧШИЕ ЧАСЫ ФОКУСА» (РИТМ ДНЯ С ИКОНКАМИ И ТУЛТИПОМ) ----
    if (dom.statsBestHoursChart) {
      const buckets = [
        { label: '00–04', name: 'Ночь', icon: '🌙', mins: 0, sessions: 0 },
        { label: '04–08', name: 'Рассвет', icon: '🌅', mins: 0, sessions: 0 },
        { label: '08–12', name: 'Утро', icon: '☀️', mins: 0, sessions: 0 },
        { label: '12–16', name: 'День', icon: '🔆', mins: 0, sessions: 0 },
        { label: '16–20', name: 'Вечер', icon: '🌇', mins: 0, sessions: 0 },
        { label: '20–24', name: 'Поздний вечер', icon: '🌃', mins: 0, sessions: 0 }
      ];
      (data.sessions || []).forEach(function (s) {
        if (!s || s.status !== 'completed' || !s.endedAt) return;
        const dt = new Date(s.endedAt);
        if (isNaN(dt.getTime())) return;
        const bIdx = Math.min(5, Math.floor(dt.getHours() / 4));
        buckets[bIdx].mins += Math.max(1, Number(s.durationMinutes) || 0);
        buckets[bIdx].sessions += 1;
      });
      if (isStatsDemo && buckets.every(function (b) { return b.mins === 0; })) {
        [15, 40, 145, 110, 210, 95].forEach(function (m, i) {
          buckets[i].mins = m;
          buckets[i].sessions = Math.max(1, Math.round(m / 30));
        });
      }
      let bestBucket = null;
      let maxBucketMins = 0;
      buckets.forEach(function (b) {
        if (b.mins > maxBucketMins) {
          maxBucketMins = b.mins;
          bestBucket = b;
        }
      });
      if (dom.statsBestHoursBadge) {
        dom.statsBestHoursBadge.textContent = bestBucket && maxBucketMins > 0
          ? ('Пик: ' + bestBucket.label)
          : 'После 1-й сессии';
        dom.statsBestHoursBadge.classList.toggle('has-peak', Boolean(bestBucket && maxBucketMins > 0));
      }
      if (dom.statsBestHoursLabel) {
        dom.statsBestHoursLabel.textContent = bestBucket && maxBucketMins > 0
          ? (bestBucket.icon + ' Максимум концентрации — ' + bestBucket.name.toLowerCase() + ' (' + formatFocusMinutesTotal(bestBucket.mins) + ')')
          : 'Определится после 1-й завершённой сессии';
      }
      dom.statsBestHoursChart.innerHTML = buckets.map(function (b, idx) {
        const hPct = maxBucketMins > 0 ? Math.max(14, Math.round((b.mins / maxBucketMins) * 100)) : 12;
        const isPeak = bestBucket === b && maxBucketMins > 0;
        return '<button type="button" class="hours-col hours-col-' + idx + (isPeak ? ' is-peak' : '') + '" data-hour-idx="' + idx + '" title="' + b.name + ' (' + b.label + '): ' + formatFocusMinutesTotal(b.mins) + '">' +
          '<span class="hours-val">' + (b.mins > 0 ? (b.mins + 'м') : '—') + '</span>' +
          '<span class="hours-track"><span class="hours-bar" style="height:' + hPct + '%"></span></span>' +
          '<span class="hours-tod-icon" aria-hidden="true">' + b.icon + '</span>' +
          '<span class="hours-label">' + b.label + '</span>' +
        '</button>';
      }).join('');

      if (dom.statsHoursTooltip) {
        dom.statsHoursTooltip.hidden = true;
        dom.statsBestHoursChart.querySelectorAll('[data-hour-idx]').forEach(function (col) {
          const b = buckets[Number(col.getAttribute('data-hour-idx'))];
          const showHourTip = function () {
            dom.statsHoursTooltip.textContent = b.icon + ' ' + b.name + ' (' + b.label + '): ' +
              formatFocusMinutesTotal(b.mins) + ' · ' + b.sessions + ' ' + pluralize(b.sessions, ['сессия', 'сессии', 'сессий']);
            dom.statsHoursTooltip.hidden = false;
          };
          col.addEventListener('mouseenter', showHourTip);
          col.addEventListener('focus', showHourTip);
          col.addEventListener('click', showHourTip);
        });
        dom.statsBestHoursChart.onmouseleave = function () {
          dom.statsHoursTooltip.hidden = true;
        };
      }
    }

    // ---- 5. ПРОДАЮЩИЕ PRO-БЛОКИ С ДЕМО-ВИЗУАЛИЗАЦИЕЙ ПОД БЛЮРОМ И В РЕЖИМЕ ПРЕВЬЮ ----
    if (dom.statsHeatmapGrid) {
      const focusByDate = new Map();
      (data.sessions || []).forEach(function (s) {
        if (!s || s.status !== 'completed' || !s.dateKey) return;
        focusByDate.set(s.dateKey, (focusByDate.get(s.dateKey) || 0) + Math.max(1, Number(s.durationMinutes) || 0));
      });
      const totalDays = 84;
      let realActiveDays = 0;
      const realCells = [];
      for (let i = totalDays - 1; i >= 0; i--) {
        const d = addDays(todayDate, -i);
        const dk = toDateKey(d);
        const fMins = focusByDate.get(dk) || 0;
        const tCnt = taskCountByDate.get(dk) || 0;
        const hCnt = habitCountByDate.get(dk) || 0;
        const score = Math.round(fMins / 15) + tCnt + hCnt;
        if (score > 0) realActiveDays += 1;
        realCells.push({ d: d, fMins: fMins, tCnt: tCnt, hCnt: hCnt, score: score });
      }
      const useDemoHeatmap = !hasPro && (isStatsDemo || realActiveDays < 6);
      let activeDaysCount = 0;
      const demoPattern = [0, 1, 2, 3, 2, 4, 1, 0, 2, 3, 4, 3, 2, 1, 2, 4, 3, 1, 0, 2, 3, 4, 4, 2, 1, 3, 2, 0];
      const cellsHtml = realCells.map(function (c, idx) {
        const lv = useDemoHeatmap
          ? demoPattern[(idx * 3 + Math.floor(idx / 7)) % demoPattern.length]
          : (c.score === 0 ? 0 : (c.score <= 2 ? 1 : (c.score <= 5 ? 2 : (c.score <= 9 ? 3 : 4))));
        if (lv > 0) activeDaysCount += 1;
        const tip = useDemoHeatmap
          ? (c.d.getDate() + ' ' + MONTHS_SHORT[c.d.getMonth()] + ': ' + (lv * 25) + ' мин фокуса · ' + (lv + 1) + ' задач (демо)')
          : (c.d.getDate() + ' ' + MONTHS_SHORT[c.d.getMonth()] + ': ' + c.fMins + ' мин фокуса · ' + c.tCnt + ' задач · ' + c.hCnt + ' привычек');
        return '<span class="hm-cell hm-lv-' + lv + '" title="' + escapeHtml(tip) + '" aria-label="' + escapeHtml(tip) + '"></span>';
      }).join('');
      dom.statsHeatmapGrid.innerHTML = '<div class="stats-heatmap-cells">' + cellsHtml + '</div>';
      if (dom.statsHeatmapSummary) {
        dom.statsHeatmapSummary.textContent = (useDemoHeatmap ? 'Демо · ' : '') +
          'Активных дней за 12 недель: ' + activeDaysCount + ' из ' + totalDays;
      }
    }

    // Топ задач по фокусу (реальные или реалистичные демо под блюром / в превью)
    if (dom.focusStatsTopTasks) {
      dom.focusStatsTopTasks.innerHTML = '';
      const useDemoTasks = !hasPro && st.topTasks.length === 0;
      const tasksList = useDemoTasks
        ? [
            { title: 'Глубокая работа над проектом', mins: 380, sessions: 8 },
            { title: 'Подготовка презентации и дизайна', mins: 250, sessions: 5 },
            { title: 'Изучение нового навыка', mins: 165, sessions: 4 },
            { title: 'Планирование недели и задач', mins: 95, sessions: 3 }
          ]
        : st.topTasks;
      if (tasksList.length === 0) {
        dom.focusStatsTopTasks.innerHTML = '<div class="stats-empty-note">Привязывайте задачи к таймеру Помодоро или Секундомеру, чтобы видеть топ затрат времени.</div>';
      } else {
        const topMax = Math.max(1, tasksList[0].mins);
        const frag = document.createDocumentFragment();
        tasksList.forEach(function (t) {
          const pct = Math.max(8, Math.round((t.mins / topMax) * 100));
          const row = document.createElement('div');
          row.className = 'stats-task-row';
          row.innerHTML =
            '<div class="stats-task-head">' +
              '<span class="stats-task-name">' + escapeHtml(t.title) + '</span>' +
              '<span class="stats-task-mins">' + formatFocusMinutesTotal(t.mins) + ' · ' + t.sessions + ' сес.</span>' +
            '</div>' +
            '<div class="stats-task-track"><div class="stats-task-bar" style="width:' + pct + '%"></div></div>';
          frag.appendChild(row);
        });
        dom.focusStatsTopTasks.appendChild(frag);
      }
    }

    // Расширенная аналитика привычек за 30 дней (реальные или демо под блюром / в превью)
    if (dom.statsHabitsBreakdown) {
      dom.statsHabitsBreakdown.innerHTML = '';
      const useDemoHabits = !hasPro && allHabits.length === 0;
      if (useDemoHabits) {
        const demoHabits = [
          { label: '💧 Выпить 2 л воды', pct: 90, meta: '27/30 дн.' },
          { label: '📖 Чтение 20 минут', pct: 83, meta: '25/30 дн.' },
          { label: '🏃 Утренняя разминка', pct: 76, meta: '23/30 дн.' },
          { label: '🧘 Вечерняя медитация', pct: 67, meta: '20/30 дн.' }
        ];
        dom.statsHabitsBreakdown.innerHTML = demoHabits.map(function (h) {
          return '<div class="stats-task-row">' +
            '<div class="stats-task-head"><span class="stats-task-name">' + h.label + '</span><span class="stats-task-mins">' + h.pct + '% · ' + h.meta + '</span></div>' +
            '<div class="stats-task-track"><div class="stats-task-bar stats-habit-bar" style="width:' + h.pct + '%"></div></div>' +
          '</div>';
        }).join('');
      } else if (allHabits.length === 0) {
        dom.statsHabitsBreakdown.innerHTML = '<div class="stats-empty-note">Создайте привычки в разделе «Привычки», чтобы отслеживать их стабильность за месяц.</div>';
      } else {
        const frag = document.createDocumentFragment();
        allHabits.slice(0, 6).forEach(function (h) {
          let due30 = 0;
          let done30 = 0;
          for (let i = 0; i < 30; i++) {
            const d = addDays(todayDate, -i);
            const wd = getWeekdayIndexMon(d);
            if (!Array.isArray(h.daysOfWeek) || h.daysOfWeek.length === 0 || h.daysOfWeek.includes(wd)) {
              due30 += 1;
              if (h.completions && h.completions[toDateKey(d)]) done30 += 1;
            }
          }
          const pct = due30 > 0 ? Math.round((done30 / due30) * 100) : 0;
          const row = document.createElement('div');
          row.className = 'stats-task-row';
          row.innerHTML =
            '<div class="stats-task-head">' +
              '<span class="stats-task-name">' + escapeHtml((h.emoji ? h.emoji + ' ' : '') + h.name) + '</span>' +
              '<span class="stats-task-mins">' + pct + '% · ' + done30 + '/' + due30 + ' дн.</span>' +
            '</div>' +
            '<div class="stats-task-track"><div class="stats-task-bar stats-habit-bar" style="width:' + Math.max(4, pct) + '%"></div></div>';
          frag.appendChild(row);
        });
        dom.statsHabitsBreakdown.appendChild(frag);
      }
    }

    // Размытые Pro-замки (снимаются при Kairo Pro или в интерактивном превью)
    if (dom.proStatsChartGate) {
      dom.proStatsChartGate.hidden = !chartLocked;
      if (dom.proStatsChartGateTitle) {
        dom.proStatsChartGateTitle.textContent = st.periodDays === 365
          ? 'Годовая аналитика (12 месяцев)'
          : 'Детальная статистика за 30 дней';
      }
    }
    if (dom.proStatsHeatmapGate) {
      dom.proStatsHeatmapGate.hidden = unlockedView;
    }
    if (dom.proStatsTasksGate) {
      dom.proStatsTasksGate.hidden = unlockedView;
    }
    if (dom.proStatsHabitsGate) {
      dom.proStatsHabitsGate.hidden = unlockedView;
    }
  }

  // ==================== PULL-TO-REFRESH (МОБИЛЬНЫЙ СВАЙП + ПК DRAG) ====================

  const PTR_ARROW_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><polyline points="19 12 12 19 5 12"></polyline></svg>';

  function initPullToRefresh() {
    const area = dom.mainArea;
    const capsule = dom.ptrCapsule;
    if (!area || !capsule) return;

    const THRESHOLD = 60;
    const MAX_PULL = 104;

    let pulling = false;
    let syncing = false;
    let isMouseMode = false;
    let startX = 0;
    let startY = 0;
    let currentPull = 0;

    function isAnyModalOpen() {
      return !dom.taskModalBackdrop.hidden ||
        !dom.dayModalBackdrop.hidden ||
        !dom.habitModalBackdrop.hidden ||
        !dom.habitMonthModalBackdrop.hidden ||
        !dom.candleUnlockModalBackdrop.hidden ||
        (dom.focusRanksModalBackdrop && !dom.focusRanksModalBackdrop.hidden) ||
        (dom.settingsModalBackdrop && !dom.settingsModalBackdrop.hidden) ||
        (dom.whatsNewModalBackdrop && !dom.whatsNewModalBackdrop.hidden) ||
        (dom.goalModalBackdrop && !dom.goalModalBackdrop.hidden) ||
        (dom.countdownModalBackdrop && !dom.countdownModalBackdrop.hidden) ||
        (dom.proModalBackdrop && !dom.proModalBackdrop.hidden) ||
        (dom.candleShopModalBackdrop && !dom.candleShopModalBackdrop.hidden) ||
        (dom.sparksShopModalBackdrop && !dom.sparksShopModalBackdrop.hidden) ||
        (dom.rewardedAdModalBackdrop && !dom.rewardedAdModalBackdrop.hidden) ||
        !dom.rescheduleModalBackdrop.hidden ||
        !dom.glassDatePickerBackdrop.hidden ||
        !dom.glassTimePickerBackdrop.hidden ||
        !dom.subtasksPopover.hidden ||
        (dom.focusMixerPopover && !dom.focusMixerPopover.hidden) ||
        !dom.taskContextMenu.hidden;
    }

    function getActiveScrollTop(target) {
      // Если жест начат из прокручиваемой области — проверяем её scrollTop
      const scroller = target && target.closest
        ? target.closest('.time-body-scroll, .month-grid, .allday-row, .habits-scroll, .focus-scroll, .countdown-scroll')
        : null;
      if (scroller) return scroller.scrollTop;

      // Если жест начат с шапки или статичной верхней зоны — проверяем основной скролл активного раздела
      if (state.activeSection === 'calendar') {
        const activeCalScroll = dom.calendarContainer.querySelector('.time-body-scroll, .month-grid');
        return activeCalScroll ? activeCalScroll.scrollTop : 0;
      }
      if (state.activeSection === 'habits') {
        const hs = dom.habitsSection.querySelector('.habits-scroll');
        return hs ? hs.scrollTop : 0;
      }
      if (state.activeSection === 'countdown' && dom.countdownSection) {
        const cs = dom.countdownSection.querySelector('.countdown-scroll');
        return cs ? cs.scrollTop : 0;
      }
      const fs = dom.focusSection.querySelector('.focus-scroll');
      return fs ? fs.scrollTop : 0;
    }

    function setCapsuleTransform(pullPx) {
      const ratio = Math.min(1, pullPx / THRESHOLD);
      const y = -52 + pullPx * 0.96;
      const scale = 0.88 + ratio * 0.12;
      capsule.style.transform = 'translate3d(-50%, ' + y.toFixed(1) + 'px, 0) scale(' + scale.toFixed(3) + ')';
      capsule.style.opacity = String(Math.min(1, ratio * 1.15));
    }

    function resetCapsule() {
      capsule.classList.remove('is-dragging', 'is-ready', 'is-syncing', 'is-done');
      capsule.style.transform = 'translate3d(-50%, -56px, 0) scale(0.9)';
      capsule.style.opacity = '0';
      capsule.setAttribute('aria-hidden', 'true');
      dom.ptrIcon.innerHTML = PTR_ARROW_SVG;
      dom.ptrLabel.textContent = 'Потяните для синхронизации';
      area.classList.remove('ptr-mouse-pulling');
    }

    async function runPullSync() {
      syncing = true;
      capsule.classList.remove('is-dragging', 'is-ready', 'is-done');
      capsule.classList.add('is-syncing');
      capsule.setAttribute('aria-hidden', 'false');
      capsule.style.transform = 'translate3d(-50%, 10px, 0) scale(1)';
      capsule.style.opacity = '1';
      dom.ptrIcon.innerHTML = CLOUD_SYNC_SVG;
      dom.ptrLabel.textContent = 'Синхронизация...';

      const syncState = Storage.getSyncState();
      let ok = true;

      try {
        if (syncState.user) {
          ok = await Storage.syncNow();
          applyRemoteCloudChanges();
        } else {
          await new Promise(function (r) { setTimeout(r, 320); });
          renderAll();
        }
      } catch (err) {
        ok = false;
      }

      capsule.classList.remove('is-syncing');
      capsule.classList.add('is-done');
      dom.ptrIcon.innerHTML = CHECK_SVG;
      if (syncState.user) {
        dom.ptrLabel.textContent = ok ? 'Синхронизировано' : 'Ошибка синхронизации';
      } else {
        dom.ptrLabel.textContent = 'Обновлено локально';
      }

      setTimeout(function () {
        syncing = false;
        resetCapsule();
      }, 650);
    }

    // ---- TOUCH (Android / планшет) ----
    let touchCandidate = false;
    let pullMoveBound = false;

    function attachPullMove() {
      if (!pullMoveBound) {
        pullMoveBound = true;
        area.addEventListener('touchmove', onAreaTouchMove, { passive: false });
      }
    }

    function detachPullMove() {
      if (pullMoveBound) {
        pullMoveBound = false;
        area.removeEventListener('touchmove', onAreaTouchMove);
      }
    }

    function onAreaTouchMove(ev) {
      if (!touchCandidate || syncing || ev.touches.length !== 1) {
        detachPullMove();
        return;
      }
      if (ev.target.closest('.day-column.dragging-active')) {
        touchCandidate = false;
        detachPullMove();
        if (pulling) {
          pulling = false;
          resetCapsule();
        }
        return;
      }

      const t = ev.touches[0];
      const dx = t.clientX - startX;
      const dy = t.clientY - startY;

      if (!pulling) {
        if (dy < 8 || Math.abs(dx) > Math.abs(dy) * 0.8) {
          if (Math.abs(dx) > 10 || dy < -8) {
            touchCandidate = false;
            detachPullMove();
          }
          return;
        }
        if (getActiveScrollTop(ev.target) > 0 && !ev.target.closest('.toolbar, .time-header-row')) {
          touchCandidate = false;
          detachPullMove();
          return;
        }
        pulling = true;
        capsule.classList.add('is-dragging');
        capsule.setAttribute('aria-hidden', 'false');
        dom.ptrIcon.innerHTML = PTR_ARROW_SVG;
      }

      if (pulling) {
        ev.preventDefault();
        currentPull = Math.min(MAX_PULL, Math.max(0, dy * 0.48));
        setCapsuleTransform(currentPull);
        const ready = currentPull >= THRESHOLD;
        capsule.classList.toggle('is-ready', ready);
        dom.ptrLabel.textContent = ready ? 'Отпустите' : 'Потяните для синхронизации';
      }
    }

    area.addEventListener('touchstart', function (ev) {
      if (syncing || isAnyModalOpen() || ev.touches.length !== 1) return;
      if (ev.target.closest('.day-column.dragging-active')) return;

      const t = ev.touches[0];
      const topScroll = getActiveScrollTop(ev.target);
      // Разрешаем старт жеста, если прокрутка в самом верху или палец на шапке (.toolbar)
      const onHeader = Boolean(ev.target.closest('.toolbar, .time-header-row, .month-weekdays'));
      if (!onHeader && topScroll > 0) return;

      touchCandidate = true;
      pulling = false;
      isMouseMode = false;
      startX = t.clientX;
      startY = t.clientY;
      currentPull = 0;
      attachPullMove();
    }, { passive: true });

    function finishTouchPull() {
      detachPullMove();
      if (!touchCandidate && !pulling) return;
      const shouldRefresh = pulling && currentPull >= THRESHOLD;
      touchCandidate = false;
      pulling = false;
      currentPull = 0;
      if (shouldRefresh) {
        runPullSync();
      } else {
        resetCapsule();
      }
    }

    area.addEventListener('touchend', finishTouchPull, { passive: true });
    area.addEventListener('touchcancel', finishTouchPull, { passive: true });

    // ---- MOUSE DRAG (ПК: протяжка вниз от шапки / верхней зоны, не мешает сетке часов) ----
    let mouseCandidate = false;

    area.addEventListener('mousedown', function (ev) {
      if (ev.button !== 0 || syncing || isAnyModalOpen()) return;
      // Никогда не перехватываем интерактивные элементы и почасовую сетку (где работает drag-to-create)
      if (ev.target.closest('button, input, select, textarea, a, .day-column, .hour-slot, .timed-task, .allday-task, .allday-habit, .month-cell, .habit-day-btn, .candle-card')) {
        return;
      }
      // На ПК разрешаем старт протяжки от шапки (.toolbar) или верхней полосы заголовков
      const onPullZone = Boolean(ev.target.closest('.toolbar, .time-header-row, .month-weekdays, .habits-stats-row'));
      if (!onPullZone) return;

      mouseCandidate = true;
      pulling = false;
      isMouseMode = true;
      startX = ev.clientX;
      startY = ev.clientY;
      currentPull = 0;
    });

    window.addEventListener('mousemove', function (ev) {
      if (!mouseCandidate || !isMouseMode || syncing) return;
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;

      if (!pulling) {
        if (dy < 12) return;
        if (Math.abs(dx) > dy * 0.9) {
          mouseCandidate = false;
          return;
        }
        pulling = true;
        area.classList.add('ptr-mouse-pulling');
        capsule.classList.add('is-dragging');
        capsule.setAttribute('aria-hidden', 'false');
        dom.ptrIcon.innerHTML = PTR_ARROW_SVG;
      }

      if (pulling) {
        currentPull = Math.min(MAX_PULL, Math.max(0, dy * 0.5));
        setCapsuleTransform(currentPull);
        const ready = currentPull >= THRESHOLD;
        capsule.classList.toggle('is-ready', ready);
        dom.ptrLabel.textContent = ready ? 'Отпустите' : 'Потяните для синхронизации';
      }
    });

    window.addEventListener('mouseup', function () {
      if (!mouseCandidate && !(pulling && isMouseMode)) return;
      const shouldRefresh = pulling && isMouseMode && currentPull >= THRESHOLD;
      mouseCandidate = false;
      pulling = false;
      isMouseMode = false;
      currentPull = 0;
      area.classList.remove('ptr-mouse-pulling');
      if (shouldRefresh) {
        runPullSync();
      } else {
        resetCapsule();
      }
    });
  }

  // ==================== ЦЕЛИ НА НЕДЕЛЮ И МЕСЯЦ ====================

  function getWeekPeriodKey(date) {
    return toDateKey(startOfWeekMonday(date));
  }

  function getMonthPeriodKey(date) {
    return date.getFullYear() + '-' + pad2(date.getMonth() + 1);
  }

  function getActiveGoalsPeriodKey() {
    if (state.goals.periodType === 'month') {
      return getMonthPeriodKey(state.goals.monthDate);
    }
    return getWeekPeriodKey(state.goals.weekStart);
  }

  function formatGoalsPeriodLabel(periodType, dateObj) {
    if (periodType === 'month') {
      return capitalize(MONTHS_NOM[dateObj.getMonth()]) + ' ' + dateObj.getFullYear();
    }
    const start = startOfWeekMonday(dateObj);
    const end = addDays(start, 6);
    if (start.getMonth() === end.getMonth()) {
      return start.getDate() + ' – ' + end.getDate() + ' ' + MONTHS_SHORT[end.getMonth()];
    }
    return start.getDate() + ' ' + MONTHS_SHORT[start.getMonth()] + ' – ' + end.getDate() + ' ' + MONTHS_SHORT[end.getMonth()];
  }

  function setGoalsExpanded(expanded) {
    state.goals.expanded = Boolean(expanded);
    if (dom.goalsPanel) dom.goalsPanel.classList.toggle('is-expanded', state.goals.expanded);
    if (dom.goalsPanelBody) dom.goalsPanelBody.hidden = !state.goals.expanded;
    if (dom.goalsPanelToggle) dom.goalsPanelToggle.setAttribute('aria-expanded', String(state.goals.expanded));
    if (state.goals.expanded) {
      renderGoalsPanel();
      syncAllSlidingPills(true);
    }
  }

  function renderGoalsPanel() {
    if (!dom.goalsPanel) return;
    const periodType = state.goals.periodType === 'month' ? 'month' : 'week';
    const periodKey = getActiveGoalsPeriodKey();
    const allGoals = Storage.getGoals();
    const goals = allGoals.filter(function (g) {
      return g.periodType === periodType && g.periodKey === periodKey;
    });

    const total = goals.length;
    const doneCount = goals.filter(function (g) { return g.completed; }).length;
    const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;

    if (dom.goalsBarTitle) {
      dom.goalsBarTitle.textContent = periodType === 'month' ? 'Цели на месяц' : 'Цели на неделю';
    }
    if (dom.goalsBarCounter) {
      dom.goalsBarCounter.textContent = doneCount + ' / ' + total;
    }
    if (dom.goalsBarProgressFill) {
      dom.goalsBarProgressFill.style.width = pct + '%';
    }

    if (dom.goalsPeriodSwitch) {
      dom.goalsPeriodSwitch.querySelectorAll('[data-goals-period]').forEach(function (btn) {
        const active = btn.getAttribute('data-goals-period') === periodType;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', String(active));
      });
    }
    if (dom.goalsPeriodLabel) {
      dom.goalsPeriodLabel.textContent = formatGoalsPeriodLabel(
        periodType,
        periodType === 'month' ? state.goals.monthDate : state.goals.weekStart
      );
    }
    if (dom.goalsCurrentBtn) {
      dom.goalsCurrentBtn.textContent = periodType === 'month' ? 'Этот месяц' : 'Эта неделя';
    }

    if (!state.goals.expanded || !dom.goalsList) return;

    dom.goalsList.innerHTML = '';
    if (goals.length === 0) {
      const emptyEl = document.createElement('div');
      emptyEl.className = 'goals-empty';
      emptyEl.textContent = periodType === 'month'
        ? 'На этот месяц пока нет целей. Нажмите «+ Цель», чтобы задать ориентир.'
        : 'На эту неделю пока нет целей. Нажмите «+ Цель», чтобы поставить главные задачи.';
      dom.goalsList.appendChild(emptyEl);
      return;
    }

    const frag = document.createDocumentFragment();
    goals.forEach(function (goal) {
      const card = document.createElement('div');
      card.className = 'goal-card' + (goal.completed ? ' is-completed' : '');
      card.style.setProperty('--goal-color', getColorCss(goal.color));

      const top = document.createElement('div');
      top.className = 'goal-card-top';

      const checkBtn = document.createElement('button');
      checkBtn.type = 'button';
      checkBtn.className = 'task-check-btn' + (goal.completed ? ' checked' : '');
      checkBtn.innerHTML = CHECK_SVG;
      checkBtn.setAttribute('aria-label', goal.completed ? 'Снять выполнение цели' : 'Отметить цель выполненной');
      checkBtn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        const res = Storage.toggleGoalCompleted(goal.id);
        if (res && res.completed) playCompletionSound();
        renderSidebarSummary();
        renderGoalsPanel();
      });

      const body = document.createElement('div');
      body.className = 'goal-card-body';

      const titleEl = document.createElement('span');
      titleEl.className = 'goal-card-title';
      titleEl.textContent = goal.title;
      body.appendChild(titleEl);

      if (goal.category) {
        const metaEl = document.createElement('div');
        metaEl.className = 'goal-card-meta';
        const catSpan = document.createElement('span');
        catSpan.className = 'goal-cat-pill';
        catSpan.textContent = goal.category;
        metaEl.appendChild(catSpan);
        body.appendChild(metaEl);
      }

      if (goal.note) {
        const noteEl = document.createElement('span');
        noteEl.className = 'goal-card-note';
        noteEl.textContent = goal.note;
        body.appendChild(noteEl);
      }

      top.appendChild(checkBtn);
      top.appendChild(body);
      card.appendChild(top);

      if (goal.mode === 'count') {
        const progPct = goal.targetCount > 0 ? Math.min(100, Math.round((goal.currentCount / goal.targetCount) * 100)) : 0;
        const progRow = document.createElement('div');
        progRow.className = 'goal-progress-row';

        const track = document.createElement('div');
        track.className = 'goal-progress-track';
        const fill = document.createElement('div');
        fill.className = 'goal-progress-fill';
        fill.style.width = progPct + '%';
        track.appendChild(fill);

        const ctrls = document.createElement('div');
        ctrls.className = 'goal-count-controls';

        const decBtn = document.createElement('button');
        decBtn.type = 'button';
        decBtn.className = 'goal-step-btn';
        decBtn.textContent = '−';
        decBtn.setAttribute('aria-label', 'Уменьшить прогресс');
        decBtn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          Storage.stepGoalProgress(goal.id, -1);
          renderSidebarSummary();
          renderGoalsPanel();
        });

        const countText = document.createElement('span');
        countText.className = 'goal-count-text';
        countText.textContent = goal.currentCount + ' / ' + goal.targetCount;

        const incBtn = document.createElement('button');
        incBtn.type = 'button';
        incBtn.className = 'goal-step-btn';
        incBtn.textContent = '+';
        incBtn.setAttribute('aria-label', 'Увеличить прогресс');
        incBtn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          const wasDone = goal.completed;
          const updated = Storage.stepGoalProgress(goal.id, 1);
          if (updated && updated.completed && !wasDone) {
            playCompletionSound();
          }
          renderSidebarSummary();
          renderGoalsPanel();
        });

        ctrls.appendChild(decBtn);
        ctrls.appendChild(countText);
        ctrls.appendChild(incBtn);
        progRow.appendChild(track);
        progRow.appendChild(ctrls);
        card.appendChild(progRow);
      }

      card.addEventListener('click', function () {
        openGoalModal(goal);
      });

      frag.appendChild(card);
    });

    dom.goalsList.appendChild(frag);
  }

  function renderGoalModalControls() {
    if (dom.goalPeriodTypeGroup) {
      dom.goalPeriodTypeGroup.querySelectorAll('[data-goal-period-opt]').forEach(function (btn) {
        const active = btn.getAttribute('data-goal-period-opt') === state.goals.selectedPeriodType;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-checked', String(active));
      });
    }
    if (dom.goalModeGroup) {
      dom.goalModeGroup.querySelectorAll('[data-goal-mode]').forEach(function (btn) {
        const active = btn.getAttribute('data-goal-mode') === state.goals.selectedMode;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-checked', String(active));
      });
    }
    if (dom.goalCountFields) {
      dom.goalCountFields.hidden = state.goals.selectedMode !== 'count';
    }
  }

  function openGoalModal(goal) {
    if (!dom.goalModalBackdrop) return;
    dom.goalFormError.hidden = true;
    dom.goalFormError.textContent = '';

    if (goal) {
      dom.goalModalTitle.textContent = 'Редактировать цель';
      dom.goalIdInput.value = goal.id;
      dom.goalTitleInput.value = goal.title || '';
      state.goals.selectedPeriodType = goal.periodType === 'month' ? 'month' : 'week';
      state.goals.selectedMode = goal.mode === 'count' ? 'count' : 'check';
      state.goals.selectedColor = goal.color || 'blue';
      dom.goalCurrentCountInput.value = String(goal.currentCount || 0);
      dom.goalTargetCountInput.value = String(Math.max(2, goal.targetCount || 5));
      dom.goalCategoryInput.value = goal.category || '';
      dom.goalNoteInput.value = goal.note || '';
      dom.goalDeleteBtn.hidden = false;
    } else {
      dom.goalModalTitle.textContent = 'Новая цель';
      dom.goalIdInput.value = '';
      dom.goalTitleInput.value = '';
      state.goals.selectedPeriodType = state.goals.periodType === 'month' ? 'month' : 'week';
      state.goals.selectedMode = 'check';
      state.goals.selectedColor = 'blue';
      dom.goalCurrentCountInput.value = '0';
      dom.goalTargetCountInput.value = '5';
      dom.goalCategoryInput.value = '';
      dom.goalNoteInput.value = '';
      dom.goalDeleteBtn.hidden = true;
    }

    renderGoalModalControls();
    function handleGoalColorSelect(colorId) {
      state.goals.selectedColor = colorId;
      renderColorPicker(dom.goalColorPicker, state.goals.selectedColor, handleGoalColorSelect);
    }
    renderColorPicker(dom.goalColorPicker, state.goals.selectedColor, handleGoalColorSelect);

    showModalBackdrop(dom.goalModalBackdrop);
    setTimeout(function () {
      dom.goalTitleInput.focus();
    }, 45);
  }

  function closeGoalModal() {
    hideModalBackdrop(dom.goalModalBackdrop);
  }

  function handleGoalFormSubmit(ev) {
    ev.preventDefault();
    const title = dom.goalTitleInput.value.trim();
    if (!title) {
      dom.goalFormError.textContent = 'Введите название цели.';
      dom.goalFormError.hidden = false;
      dom.goalTitleInput.focus();
      return;
    }

    const id = dom.goalIdInput.value || undefined;
    const existing = id ? Storage.getGoalById(id) : null;
    const periodType = state.goals.selectedPeriodType === 'month' ? 'month' : 'week';
    const periodKey = existing && existing.periodType === periodType
      ? existing.periodKey
      : (periodType === 'month' ? getMonthPeriodKey(state.goals.monthDate) : getWeekPeriodKey(state.goals.weekStart));

    const mode = state.goals.selectedMode === 'count' ? 'count' : 'check';
    const targetCount = mode === 'count'
      ? Math.max(2, Math.min(9999, Math.round(Number(dom.goalTargetCountInput.value) || 5)))
      : 1;
    const currentCount = mode === 'count'
      ? Math.max(0, Math.min(targetCount, Math.round(Number(dom.goalCurrentCountInput.value) || 0)))
      : (existing && existing.completed ? 1 : 0);

    Storage.saveGoal({
      id: id,
      title: title,
      periodType: periodType,
      periodKey: periodKey,
      category: dom.goalCategoryInput.value.trim(),
      color: state.goals.selectedColor,
      mode: mode,
      targetCount: targetCount,
      currentCount: currentCount,
      completed: mode === 'count' ? (currentCount >= targetCount) : Boolean(existing && existing.completed),
      note: dom.goalNoteInput.value.trim()
    });

    state.goals.periodType = periodType;
    setGoalsExpanded(true);
    closeGoalModal();
    renderSidebarSummary();
    renderGoalsPanel();
    showToast(id ? 'Цель обновлена' : 'Цель добавлена');
  }

  // ==================== РАЗДЕЛ «ОТСЧЁТ» (COUNTDOWN) ====================

  function getCountdownIconSvg(iconId) {
    const found = COUNTDOWN_ICONS.find(function (ic) { return ic.id === iconId; });
    return (found || COUNTDOWN_ICONS[14] || COUNTDOWN_ICONS[0]).svg;
  }

  function computeCountdownDiff(item, nowMs) {
    const now = typeof nowMs === 'number' ? nowMs : Date.now();
    const parts = String(item.targetDate || getTodayKey()).split('-').map(Number);
    const y = parts[0] || new Date().getFullYear();
    const m = (parts[1] || 1) - 1;
    const d = parts[2] || 1;
    const todayKey = getTodayKey();

    let targetMs;
    if (item.hasTime && item.targetTime) {
      const tParts = String(item.targetTime).split(':').map(Number);
      targetMs = new Date(y, m, d, tParts[0] || 0, tParts[1] || 0, 0, 0).getTime();
    } else {
      targetMs = new Date(y, m, d, 0, 0, 0, 0).getTime();
      if (item.targetDate === todayKey) {
        return {
          status: 'today',
          targetMs: targetMs,
          days: 0,
          hours: 0,
          minutes: 0,
          seconds: 0,
          daysAgo: 0
        };
      }
    }

    const diffMs = targetMs - now;
    if (diffMs > 0) {
      const totalSec = Math.floor(diffMs / 1000);
      const days = Math.floor(totalSec / 86400);
      const hours = Math.floor((totalSec % 86400) / 3600);
      const minutes = Math.floor((totalSec % 3600) / 60);
      const seconds = totalSec % 60;
      const totalDaysCeil = Math.max(1, Math.ceil(diffMs / 86400000));
      return {
        status: 'upcoming',
        targetMs: targetMs,
        days: days,
        hours: hours,
        minutes: minutes,
        seconds: seconds,
        totalDaysCeil: totalDaysCeil,
        daysAgo: 0
      };
    }

    const elapsedMs = now - targetMs;
    const daysAgo = Math.max(0, Math.floor(elapsedMs / 86400000));
    return {
      status: 'completed',
      targetMs: targetMs,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      daysAgo: daysAgo
    };
  }

  function formatCountdownMainValue(item, diff) {
    if (diff.status === 'today') return 'Сегодня!';
    if (diff.status === 'completed') {
      if (diff.daysAgo === 0) return 'Сегодня прошло';
      return 'Прошло ' + diff.daysAgo + ' ' + pluralize(diff.daysAgo, ['день', 'дня', 'дней']);
    }
    const mode = item.displayMode || 'days';
    if (mode === 'days') {
      const d = item.hasTime ? diff.days : diff.totalDaysCeil;
      return d + ' ' + pluralize(d, ['день', 'дня', 'дней']);
    }
    if (mode === 'days_hours') {
      return diff.days + ' д · ' + diff.hours + ' ч';
    }
    return diff.days + 'д : ' + pad2(diff.hours) + 'ч : ' + pad2(diff.minutes) + 'м : ' + pad2(diff.seconds) + 'с';
  }

  function formatCountdownTargetDateLabel(item) {
    const d = parseDateKey(item.targetDate);
    const base = d.getDate() + ' ' + MONTHS_GEN[d.getMonth()] + ' ' + d.getFullYear();
    return item.hasTime && item.targetTime ? (base + ', ' + item.targetTime) : base;
  }

  function buildPinSvg() {
    return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>';
  }

  function createCountdownCardEl(item, diff) {
    const isCompleted = diff.status === 'completed';
    const card = document.createElement('article');
    card.className = 'countdown-card' + (isCompleted ? ' is-completed' : '');
    card.style.setProperty('--cd-color', getColorCss(item.color));

    const top = document.createElement('div');
    top.className = 'countdown-card-top';

    const lead = document.createElement('div');
    lead.className = 'countdown-card-lead';

    const iconBox = document.createElement('div');
    iconBox.className = 'countdown-card-icon';
    iconBox.innerHTML = getCountdownIconSvg(item.icon);

    const titleWrap = document.createElement('div');
    titleWrap.className = 'countdown-card-title-wrap';
    const titleEl = document.createElement('strong');
    titleEl.className = 'countdown-card-title';
    titleEl.textContent = item.title;
    const dateEl = document.createElement('span');
    dateEl.className = 'countdown-card-date';
    dateEl.textContent = formatCountdownTargetDateLabel(item);
    titleWrap.appendChild(titleEl);
    titleWrap.appendChild(dateEl);

    lead.appendChild(iconBox);
    lead.appendChild(titleWrap);
    top.appendChild(lead);

    if (!isCompleted) {
      const pinBtn = document.createElement('button');
      pinBtn.type = 'button';
      pinBtn.className = 'cd-pin-btn' + (item.pinned ? ' is-pinned' : '');
      pinBtn.innerHTML = buildPinSvg();
      pinBtn.title = item.pinned ? 'Открепить событие' : 'Закрепить вверху';
      pinBtn.setAttribute('aria-label', pinBtn.title);
      pinBtn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        Storage.toggleCountdownPinned(item.id);
        renderCountdownSection();
      });
      top.appendChild(pinBtn);
    }

    card.appendChild(top);

    const liveBox = document.createElement('div');
    liveBox.className = 'cd-live-value';
    liveBox.setAttribute('data-cd-live-id', item.id);
    liveBox.textContent = formatCountdownMainValue(item, diff);
    card.appendChild(liveBox);

    if (diff.status === 'upcoming') {
      const subEl = document.createElement('span');
      subEl.className = 'cd-live-sub';
      subEl.textContent = item.displayMode === 'full'
        ? 'Дней : Часов : Минут : Секунд'
        : (item.hasTime ? ('Осталось до ' + item.targetTime) : 'До наступления события');
      card.appendChild(subEl);
    } else if (isCompleted) {
      const actions = document.createElement('div');
      actions.className = 'countdown-completed-actions';

      const repeatBtn = document.createElement('button');
      repeatBtn.type = 'button';
      repeatBtn.className = 'btn btn-ghost btn-sm';
      repeatBtn.textContent = 'На следующий год';
      repeatBtn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        Storage.repeatCountdownNextYear(item.id);
        renderSidebarSummary();
        renderCountdownSection();
        showToast('Событие перенесено на следующий год');
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-danger btn-sm';
      delBtn.textContent = 'Удалить';
      delBtn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        Storage.deleteCountdown(item.id);
        renderSidebarSummary();
        renderCountdownSection();
        showToast('Отсчёт удалён');
      });

      actions.appendChild(repeatBtn);
      actions.appendChild(delBtn);
      card.appendChild(actions);
    }

    card.addEventListener('click', function () {
      openCountdownModal(item);
    });

    return card;
  }

  function renderCountdownHero(item, diff) {
    if (!dom.countdownHeroSlot) return;
    if (!item) {
      dom.countdownHeroSlot.hidden = true;
      dom.countdownHeroSlot.innerHTML = '';
      return;
    }

    dom.countdownHeroSlot.hidden = false;
    dom.countdownHeroSlot.innerHTML = '';

    const hero = document.createElement('div');
    hero.className = 'countdown-hero glass-panel';
    hero.style.setProperty('--cd-color', getColorCss(item.color));

    const left = document.createElement('div');
    left.className = 'countdown-hero-left';

    const iconBox = document.createElement('div');
    iconBox.className = 'countdown-hero-icon';
    iconBox.innerHTML = getCountdownIconSvg(item.icon);

    const meta = document.createElement('div');
    meta.className = 'countdown-hero-meta';

    const badge = document.createElement('span');
    badge.className = 'countdown-pinned-pill';
    badge.textContent = '📌 Главное событие';

    const titleEl = document.createElement('h2');
    titleEl.className = 'countdown-hero-title';
    titleEl.textContent = item.title;

    const dateEl = document.createElement('span');
    dateEl.className = 'countdown-hero-date';
    dateEl.textContent = formatCountdownTargetDateLabel(item);

    meta.appendChild(badge);
    meta.appendChild(titleEl);
    meta.appendChild(dateEl);
    left.appendChild(iconBox);
    left.appendChild(meta);

    const right = document.createElement('div');
    right.className = 'countdown-hero-right';

    if (diff.status === 'today') {
      const todayBox = document.createElement('div');
      todayBox.className = 'cd-live-value';
      todayBox.setAttribute('data-cd-hero-id', item.id);
      todayBox.textContent = 'Сегодня!';
      right.appendChild(todayBox);
    } else {
      const units = document.createElement('div');
      units.className = 'cd-timer-units';
      units.setAttribute('data-cd-hero-units-id', item.id);
      const specs = item.displayMode === 'days'
        ? [{ k: 'days', val: item.hasTime ? diff.days : diff.totalDaysCeil, label: pluralize(item.hasTime ? diff.days : diff.totalDaysCeil, ['День', 'Дня', 'Дней']) }]
        : (item.displayMode === 'days_hours'
          ? [
            { k: 'days', val: diff.days, label: 'Дн' },
            { k: 'hours', val: pad2(diff.hours), label: 'Час' }
          ]
          : [
            { k: 'days', val: diff.days, label: 'Дн' },
            { k: 'hours', val: pad2(diff.hours), label: 'Час' },
            { k: 'minutes', val: pad2(diff.minutes), label: 'Мин' },
            { k: 'seconds', val: pad2(diff.seconds), label: 'Сек' }
          ]);
      specs.forEach(function (sp) {
        const box = document.createElement('div');
        box.className = 'cd-unit-box';
        const num = document.createElement('span');
        num.className = 'cd-unit-num';
        num.setAttribute('data-cd-unit', sp.k);
        num.textContent = String(sp.val);
        const lbl = document.createElement('span');
        lbl.className = 'cd-unit-label';
        lbl.textContent = sp.label;
        box.appendChild(num);
        box.appendChild(lbl);
        units.appendChild(box);
      });
      right.appendChild(units);
    }

    const pinBtn = document.createElement('button');
    pinBtn.type = 'button';
    pinBtn.className = 'cd-pin-btn is-pinned';
    pinBtn.innerHTML = buildPinSvg();
    pinBtn.title = 'Открепить главное событие';
    pinBtn.setAttribute('aria-label', 'Открепить главное событие');
    pinBtn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      Storage.toggleCountdownPinned(item.id);
      renderCountdownSection();
    });
    right.appendChild(pinBtn);

    hero.appendChild(left);
    hero.appendChild(right);
    hero.addEventListener('click', function () {
      openCountdownModal(item);
    });

    dom.countdownHeroSlot.appendChild(hero);
  }

  function renderCountdownSection() {
    if (!dom.countdownSection) return;
    const all = Storage.getCountdowns();
    const nowMs = Date.now();
    const activeEntries = [];
    const completedEntries = [];

    all.forEach(function (item) {
      const diff = computeCountdownDiff(item, nowMs);
      if (diff.status === 'completed') {
        completedEntries.push({ item: item, diff: diff });
      } else {
        activeEntries.push({ item: item, diff: diff });
      }
    });

    activeEntries.sort(function (a, b) { return a.diff.targetMs - b.diff.targetMs; });
    completedEntries.sort(function (a, b) { return b.diff.targetMs - a.diff.targetMs; });

    if (dom.countdownToolbarSubtitle) {
      dom.countdownToolbarSubtitle.textContent = activeEntries.length > 0
        ? ('Предстоящих событий: ' + activeEntries.length)
        : 'Важные даты и события';
    }
    if (dom.navCountdownBadge) {
      dom.navCountdownBadge.textContent = String(activeEntries.length);
    }

    const pinnedIdx = activeEntries.findIndex(function (e) { return e.item.pinned; });
    const heroEntry = pinnedIdx >= 0 ? activeEntries[pinnedIdx] : null;
    const gridActive = activeEntries.filter(function (e) { return !heroEntry || e.item.id !== heroEntry.item.id; });

    renderCountdownHero(heroEntry ? heroEntry.item : null, heroEntry ? heroEntry.diff : null);

    if (dom.countdownEmptyState) {
      dom.countdownEmptyState.hidden = all.length > 0;
    }

    if (dom.countdownActiveBlock && dom.countdownActiveGrid) {
      dom.countdownActiveBlock.hidden = gridActive.length === 0;
      if (dom.countdownActiveCount) dom.countdownActiveCount.textContent = String(gridActive.length);
      dom.countdownActiveGrid.innerHTML = '';
      const frag = document.createDocumentFragment();
      gridActive.forEach(function (e) {
        frag.appendChild(createCountdownCardEl(e.item, e.diff));
      });
      dom.countdownActiveGrid.appendChild(frag);
    }

    if (dom.countdownCompletedBlock && dom.countdownCompletedGrid) {
      dom.countdownCompletedBlock.hidden = completedEntries.length === 0;
      if (dom.countdownCompletedCount) dom.countdownCompletedCount.textContent = String(completedEntries.length);
      dom.countdownCompletedGrid.innerHTML = '';
      const fragDone = document.createDocumentFragment();
      completedEntries.forEach(function (e) {
        fragDone.appendChild(createCountdownCardEl(e.item, e.diff));
      });
      dom.countdownCompletedGrid.appendChild(fragDone);
    }

    syncCountdownTicker();
  }

  function tickCountdownsDom() {
    if (state.activeSection !== 'countdown' || document.hidden) {
      syncCountdownTicker();
      return;
    }
    const nowMs = Date.now();
    const all = Storage.getCountdowns();
    const byId = new Map(all.map(function (c) { return [c.id, c]; }));
    let needsFullRerender = false;

    document.querySelectorAll('[data-cd-live-id]').forEach(function (el) {
      const id = el.getAttribute('data-cd-live-id');
      const item = byId.get(id);
      if (!item) return;
      const diff = computeCountdownDiff(item, nowMs);
      if (diff.status === 'completed') {
        needsFullRerender = true;
        return;
      }
      el.textContent = formatCountdownMainValue(item, diff);
    });

    document.querySelectorAll('[data-cd-hero-units-id]').forEach(function (wrap) {
      const id = wrap.getAttribute('data-cd-hero-units-id');
      const item = byId.get(id);
      if (!item) return;
      const diff = computeCountdownDiff(item, nowMs);
      if (diff.status === 'completed' || diff.status === 'today') {
        needsFullRerender = true;
        return;
      }
      const dEl = wrap.querySelector('[data-cd-unit="days"]');
      const hEl = wrap.querySelector('[data-cd-unit="hours"]');
      const mEl = wrap.querySelector('[data-cd-unit="minutes"]');
      const sEl = wrap.querySelector('[data-cd-unit="seconds"]');
      if (dEl) dEl.textContent = String(item.displayMode === 'days' && !item.hasTime ? diff.totalDaysCeil : diff.days);
      if (hEl) hEl.textContent = pad2(diff.hours);
      if (mEl) mEl.textContent = pad2(diff.minutes);
      if (sEl) sEl.textContent = pad2(diff.seconds);
    });

    if (needsFullRerender) {
      renderCountdownSection();
      renderSidebarSummary();
    }
  }

  function syncCountdownTicker() {
    const shouldRun = state.activeSection === 'countdown' && !document.hidden && Storage.getCountdowns().length > 0;
    if (!shouldRun) {
      if (state.countdown.timerId) {
        clearInterval(state.countdown.timerId);
        state.countdown.timerId = null;
      }
      return;
    }
    if (!state.countdown.timerId) {
      state.countdown.timerId = setInterval(tickCountdownsDom, 1000);
    }
  }

  function renderCountdownIconPicker() {
    if (!dom.countdownIconGrid) return;
    dom.countdownIconGrid.innerHTML = '';
    const frag = document.createDocumentFragment();
    COUNTDOWN_ICONS.forEach(function (ic) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const active = state.countdown.selectedIcon === ic.id;
      btn.className = 'countdown-icon-btn' + (active ? ' active' : '');
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(active));
      btn.title = ic.label;
      btn.setAttribute('aria-label', ic.label);
      btn.innerHTML = ic.svg;
      btn.addEventListener('click', function () {
        state.countdown.selectedIcon = ic.id;
        renderCountdownIconPicker();
      });
      frag.appendChild(btn);
    });
    dom.countdownIconGrid.appendChild(frag);
  }

  function renderCountdownModeTabs() {
    if (!dom.countdownDisplayModeGroup) return;
    dom.countdownDisplayModeGroup.querySelectorAll('[data-cd-mode]').forEach(function (btn) {
      const active = btn.getAttribute('data-cd-mode') === state.countdown.selectedMode;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-checked', String(active));
    });
  }

  function openCountdownModal(item) {
    if (!dom.countdownModalBackdrop) return;
    dom.countdownFormError.hidden = true;
    dom.countdownFormError.textContent = '';

    if (item) {
      dom.countdownModalTitle.textContent = 'Редактировать отсчёт';
      dom.countdownIdInput.value = item.id;
      dom.countdownTitleInput.value = item.title || '';
      setPickerDateValue(dom.countdownDateInput, dom.countdownDateTriggerText, item.targetDate);
      dom.countdownHasTimeInput.checked = Boolean(item.hasTime);
      dom.countdownTimeWrap.hidden = !item.hasTime;
      setPickerTimeValue(dom.countdownTimeInput, dom.countdownTimeText, item.targetTime || '12:00');
      state.countdown.selectedMode = item.displayMode || 'days';
      state.countdown.selectedIcon = item.icon || 'star';
      state.countdown.selectedColor = item.color || 'blue';
      dom.countdownPinnedInput.checked = Boolean(item.pinned);
      dom.countdownDeleteBtn.hidden = false;
    } else {
      const defaultDate = toDateKey(addDays(stripTime(new Date()), 14));
      dom.countdownModalTitle.textContent = 'Новый отсчёт';
      dom.countdownIdInput.value = '';
      dom.countdownTitleInput.value = '';
      setPickerDateValue(dom.countdownDateInput, dom.countdownDateTriggerText, defaultDate);
      dom.countdownHasTimeInput.checked = false;
      dom.countdownTimeWrap.hidden = true;
      setPickerTimeValue(dom.countdownTimeInput, dom.countdownTimeText, '12:00');
      state.countdown.selectedMode = 'days_hours';
      state.countdown.selectedIcon = 'star';
      state.countdown.selectedColor = 'blue';
      dom.countdownPinnedInput.checked = false;
      dom.countdownDeleteBtn.hidden = true;
    }

    renderCountdownModeTabs();
    renderCountdownIconPicker();
    function handleCdColorSelect(colorId) {
      state.countdown.selectedColor = colorId;
      renderColorPicker(dom.countdownColorPicker, state.countdown.selectedColor, handleCdColorSelect);
    }
    renderColorPicker(dom.countdownColorPicker, state.countdown.selectedColor, handleCdColorSelect);

    showModalBackdrop(dom.countdownModalBackdrop);
    setTimeout(function () {
      dom.countdownTitleInput.focus();
    }, 45);
  }

  function closeCountdownModal() {
    hideModalBackdrop(dom.countdownModalBackdrop);
  }

  function handleCountdownFormSubmit(ev) {
    ev.preventDefault();
    const title = dom.countdownTitleInput.value.trim();
    const targetDate = dom.countdownDateInput.value;
    if (!title) {
      dom.countdownFormError.textContent = 'Введите название события.';
      dom.countdownFormError.hidden = false;
      dom.countdownTitleInput.focus();
      return;
    }
    if (!targetDate) {
      dom.countdownFormError.textContent = 'Выберите целевую дату.';
      dom.countdownFormError.hidden = false;
      return;
    }

    const id = dom.countdownIdInput.value || undefined;
    const hasTime = Boolean(dom.countdownHasTimeInput.checked);
    const targetTime = hasTime ? normalizeTimeString(dom.countdownTimeInput.value) : null;

    Storage.saveCountdown({
      id: id,
      title: title,
      targetDate: targetDate,
      hasTime: hasTime,
      targetTime: targetTime,
      displayMode: state.countdown.selectedMode,
      icon: state.countdown.selectedIcon,
      color: state.countdown.selectedColor,
      pinned: Boolean(dom.countdownPinnedInput.checked)
    });

    closeCountdownModal();
    renderSidebarSummary();
    if (state.activeSection === 'countdown') {
      renderCountdownSection();
    }
    showToast(id ? 'Отсчёт обновлён' : 'Отсчёт добавлен');
  }

  // ==================== ОБЩИЙ ПЕРЕРЕНДЕР ====================

  function renderAll() {
    markSectionsDirty(['calendar', 'habits', 'focus', 'stats', 'countdown']);
    renderSidebarSummary();
    renderMiniCalendar();
    renderGoalsPanel();
    if (state.activeSection === 'calendar') {
      renderCalendar();
    } else if (state.activeSection === 'habits') {
      renderHabits();
    } else if (state.activeSection === 'stats') {
      renderFocusStatistics();
    } else if (state.activeSection === 'countdown') {
      renderCountdownSection();
    } else {
      renderFocusSection();
    }
    state.renderedSections[state.activeSection] = true;
    state.dirtySections[state.activeSection] = false;
    if (state.openDayModalDate && !dom.dayModalBackdrop.hidden) {
      renderDayModalContent(state.openDayModalDate);
    }
    if (state.habitMonthModalId && !dom.habitMonthModalBackdrop.hidden) {
      renderHabitMonthModal();
    }
    if (state.subtasksPopoverTaskId && dom.subtasksPopover && !dom.subtasksPopover.hidden) {
      renderSubtasksPopoverContent();
    }
    if (dom.focusRanksModalBackdrop && !dom.focusRanksModalBackdrop.hidden) {
      renderFocusRanksModal();
    }
  }

  // ==================== ОБРАБОТЧИКИ СОБЫТИЙ ====================

  function bindEvents() {
    // Переключение разделов
    document.querySelectorAll('[data-section]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchSection(btn.getAttribute('data-section'));
      });
    });

    // Переключение звука выполнения
    document.querySelectorAll('[data-sound-toggle]').forEach(function (btn) {
      btn.addEventListener('click', toggleSoundEnabled);
    });

    // ПК-капсула быстрой синхронизации
    document.querySelectorAll('[data-sync-capsule]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        triggerQuickCloudSync();
      });
    });

    // Профиль-чипы в сайдбаре и мобильной шапке
    document.querySelectorAll('[data-profile-chip]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openSettingsModal('profile');
      });
    });

    // Кнопка «Настройки / Внешний вид» в шапке
    document.querySelectorAll('[data-appearance-btn]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openSettingsModal('appearance');
      });
    });

    // Карточка онбординга
    if (dom.onboardingAuthBtn) {
      dom.onboardingAuthBtn.addEventListener('click', function () {
        dismissOnboarding(false);
        openSettingsModal('profile');
      });
    }
    if (dom.onboardingLocalBtn) {
      dom.onboardingLocalBtn.addEventListener('click', function () {
        dismissOnboarding(true);
        showToast('Работаем локально. Вы всегда можете войти в Настройках');
      });
    }
    if (dom.onboardingCloseBtn) {
      dom.onboardingCloseBtn.addEventListener('click', function () {
        dismissOnboarding(false);
      });
    }

    // Быстрый стеклянный поповер подзадач
    if (dom.subtasksPopoverClose) {
      dom.subtasksPopoverClose.addEventListener('click', closeSubtasksPopover);
    }
    if (dom.subtasksPopoverAddBtn) {
      dom.subtasksPopoverAddBtn.addEventListener('click', addSubtaskFromPopover);
    }
    if (dom.subtasksPopoverInput) {
      dom.subtasksPopoverInput.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          addSubtaskFromPopover();
        }
      });
    }

    // Единый центр настроек и профиля
    if (dom.settingsModalClose) {
      dom.settingsModalClose.addEventListener('click', closeSettingsModal);
    }
    if (dom.settingsModalBackdrop) {
      dom.settingsModalBackdrop.addEventListener('click', function (ev) {
        if (ev.target === dom.settingsModalBackdrop) closeSettingsModal();
      });
    }
    if (dom.settingsTabs) {
      dom.settingsTabs.querySelectorAll('[data-settings-tab]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          setSettingsTab(btn.getAttribute('data-settings-tab'));
        });
      });
    }

    if (dom.profileNameInput) {
      let profileNameTimer = null;
      function commitProfileName(saveNow) {
        const nextName = dom.profileNameInput.value.trim().slice(0, 32);
        state.profile.name = nextName;
        const meta = getResolvedProfileMeta(Storage.getSyncState());
        if (dom.profilePreviewAvatar) dom.profilePreviewAvatar.textContent = meta.avatarText;
        renderProfileChips(null, Storage.getSyncState());
        if (saveNow) {
          Storage.savePrefs({ profileName: nextName });
        }
      }
      dom.profileNameInput.addEventListener('input', function () {
        commitProfileName(false);
        clearTimeout(profileNameTimer);
        profileNameTimer = setTimeout(function () {
          commitProfileName(true);
        }, 350);
      });
      dom.profileNameInput.addEventListener('blur', function () {
        clearTimeout(profileNameTimer);
        commitProfileName(true);
      });
    }

    if (dom.profileOpenRanksBtn) {
      dom.profileOpenRanksBtn.addEventListener('click', function () {
        closeSettingsModal();
        openFocusRanksModal();
      });
    }

    if (dom.authModeTabs) {
      dom.authModeTabs.querySelectorAll('[data-auth-mode]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          setAuthMode(btn.getAttribute('data-auth-mode'));
        });
      });
    }
    if (dom.authForm) {
      dom.authForm.addEventListener('submit', handleAuthFormSubmit);
    }
    if (dom.authSyncNowBtn) {
      dom.authSyncNowBtn.addEventListener('click', function () {
        triggerQuickCloudSync();
      });
    }
    if (dom.authSignOutBtn) {
      dom.authSignOutBtn.addEventListener('click', async function () {
        await Storage.signOut();
        renderSyncStatusUI(Storage.getSyncState());
        renderProfileUI(null, Storage.getSyncState());
        showToast('Вы вышли из аккаунта (локальный режим)');
      });
    }

    // Внешний вид (темы, карточки, акцент, стекло, плотность и тумблеры)
    if (dom.themePicker) {
      dom.themePicker.querySelectorAll('[data-preview-theme]').forEach(function (chip) {
        const handlePreview = function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          const tId = chip.getAttribute('data-preview-theme');
          if (!tId) return;
          startProPreview('theme', tId, 'Тема «' + (THEME_LABELS[tId] || tId) + '»');
        };
        chip.addEventListener('click', handlePreview);
        chip.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') handlePreview(ev);
        });
      });
      dom.themePicker.querySelectorAll('[data-theme]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const themeId = btn.getAttribute('data-theme');
          if (PRO_THEMES.includes(themeId) && !isProUnlocked()) {
            openProModal('theme', 'Тема «' + (THEME_LABELS[themeId] || themeId) + '»');
            return;
          }
          clearProPreview(true);
          setAppearancePref({ theme: themeId });
        });
      });
    }
    if (dom.cardStylePicker) {
      dom.cardStylePicker.querySelectorAll('[data-preview-card-style]').forEach(function (chip) {
        const handlePreview = function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          const sId = chip.getAttribute('data-preview-card-style');
          if (!sId) return;
          startProPreview('cardStyle', sId, 'Стиль «' + (CARD_STYLE_LABELS[sId] || sId) + '»');
        };
        chip.addEventListener('click', handlePreview);
        chip.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') handlePreview(ev);
        });
      });
      dom.cardStylePicker.querySelectorAll('[data-card-style]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const styleId = btn.getAttribute('data-card-style');
          if (PRO_CARD_STYLES.includes(styleId) && !isProUnlocked()) {
            openProModal('cardStyle', 'Стиль «' + (CARD_STYLE_LABELS[styleId] || styleId) + '»');
            return;
          }
          clearProPreview(true);
          setAppearancePref({ cardStyle: styleId });
        });
      });
    }
    if (dom.accentPicker) {
      dom.accentPicker.querySelectorAll('[data-accent]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          setAppearancePref({ accent: btn.getAttribute('data-accent') });
        });
      });
    }
    if (dom.glassStylePicker) {
      dom.glassStylePicker.querySelectorAll('[data-glass-style]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          setAppearancePref({ glassStyle: btn.getAttribute('data-glass-style') });
        });
      });
    }
    if (dom.densityPicker) {
      dom.densityPicker.querySelectorAll('[data-density]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          setAppearancePref({ calendarDensity: btn.getAttribute('data-density') });
        });
      });
    }
    if (dom.settingsShowPriorityInput) {
      dom.settingsShowPriorityInput.addEventListener('change', function () {
        setAppearancePref({ showTaskPriority: Boolean(dom.settingsShowPriorityInput.checked) });
      });
    }
    if (dom.settingsSeasonalEffectsInput) {
      dom.settingsSeasonalEffectsInput.addEventListener('change', function () {
        setAppearancePref({ seasonalEffects: Boolean(dom.settingsSeasonalEffectsInput.checked) });
      });
    }
    if (dom.settingsSmoothModeInput) {
      dom.settingsSmoothModeInput.addEventListener('change', function () {
        setAppearancePref({ smoothMode: Boolean(dom.settingsSmoothModeInput.checked) });
      });
    }
    if (dom.settingsResetThemeBtn) {
      dom.settingsResetThemeBtn.addEventListener('click', function () {
        setAppearancePref({ theme: 'none' });
        showToast('Фоновая тема отключена');
      });
    }

    // Резервное копирование (JSON)
    if (dom.settingsExportJsonBtn) {
      dom.settingsExportJsonBtn.addEventListener('click', exportBackupJson);
    }
    if (dom.settingsImportJsonBtn && dom.settingsImportJsonInput) {
      dom.settingsImportJsonBtn.addEventListener('click', function () {
        dom.settingsImportJsonInput.click();
      });
      dom.settingsImportJsonInput.addEventListener('change', function () {
        const file = dom.settingsImportJsonInput.files && dom.settingsImportJsonInput.files[0];
        if (file) {
          handleImportBackupFile(file);
        }
        dom.settingsImportJsonInput.value = '';
      });
    }

    // Раздельная громкость звуков
    [
      { el: dom.volMasterRange, valEl: dom.volMasterValue, key: 'master', prefKey: 'masterVolume' },
      { el: dom.volUiRange, valEl: dom.volUiValue, key: 'ui', prefKey: 'uiVolume' },
      { el: dom.volTimerRange, valEl: dom.volTimerValue, key: 'timer', prefKey: 'timerVolume' },
      { el: dom.volAmbientRange, valEl: dom.volAmbientValue, key: 'ambient', prefKey: 'ambientVolume' }
    ].forEach(function (cfg) {
      if (!cfg.el) return;
      cfg.el.addEventListener('input', function () {
        const val = Math.max(0, Math.min(100, Math.round(Number(cfg.el.value) || 0)));
        state.audio[cfg.key] = val;
        if (cfg.valEl) cfg.valEl.textContent = val + '%';
        if (cfg.key === 'master' || cfg.key === 'ambient') {
          AmbientMixer.sync();
        }
      });
      cfg.el.addEventListener('change', function () {
        const val = Math.max(0, Math.min(100, Math.round(Number(cfg.el.value) || 0)));
        state.audio[cfg.key] = val;
        const patch = {};
        patch[cfg.prefKey] = val;
        Storage.savePrefs(patch);
      });
    });

    if (dom.volUiTestBtn) {
      dom.volUiTestBtn.addEventListener('click', function () {
        playCompletionSound(true);
      });
    }

    // О приложении и «Что нового»
    if (dom.settingsOpenWhatsNewBtn) {
      dom.settingsOpenWhatsNewBtn.addEventListener('click', function () {
        closeSettingsModal();
        openWhatsNewModal();
      });
    }
    if (dom.settingsTelegramLink) {
      dom.settingsTelegramLink.addEventListener('click', function (ev) {
        const url = dom.settingsTelegramLink.getAttribute('href') || KAIRO_TELEGRAM_URL;
        const isNativeOrDesktop = Boolean(
          (window.kairoDesktop && typeof window.kairoDesktop.openExternal === 'function') ||
          (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform())
        );
        if (isNativeOrDesktop) {
          ev.preventDefault();
          openExternalUrl(url);
        }
      });
    }
    document.querySelectorAll('.pro-legal-link, a[data-external-link="true"]').forEach(function (linkEl) {
      linkEl.addEventListener('click', function (ev) {
        const url = linkEl.getAttribute('href');
        if (!url) return;
        const isNativeOrDesktop = Boolean(
          (window.kairoDesktop && typeof window.kairoDesktop.openExternal === 'function') ||
          (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform())
        );
        if (isNativeOrDesktop) {
          ev.preventDefault();
          openExternalUrl(url);
        }
      });
    });
    const proComingSoonBtn = document.getElementById('proComingSoonBtn');
    if (proComingSoonBtn) {
      proComingSoonBtn.addEventListener('click', function () {
        showPaymentsComingSoonToast();
      });
    }
    if (dom.whatsNewCloseBtn) {
      dom.whatsNewCloseBtn.addEventListener('click', closeWhatsNewModal);
    }
    if (dom.whatsNewActionBtn) {
      dom.whatsNewActionBtn.addEventListener('click', closeWhatsNewModal);
    }
    if (dom.whatsNewModalBackdrop) {
      dom.whatsNewModalBackdrop.addEventListener('click', function (ev) {
        if (ev.target === dom.whatsNewModalBackdrop) closeWhatsNewModal();
      });
    }

    // Настройки уведомлений и стеклянные выпадающие списки напоминаний
    if (dom.notifEnabledInput) {
      dom.notifEnabledInput.addEventListener('change', handleNotificationToggleChange);
    }

    bindGlassDropdown(
      dom.notifDefaultReminderDropdown,
      dom.notifDefaultReminderInput,
      dom.notifDefaultReminderTrigger,
      dom.notifDefaultReminderText,
      dom.notifDefaultReminderMenu,
      function (nextVal) {
        state.notifications.defaultReminder = nextVal;
        Storage.savePrefs({ defaultReminder: nextVal });
        syncRemindersSchedule();
        showToast('Напоминание по умолчанию: ' + getReminderLabel(nextVal));
      }
    );

    bindGlassDropdown(
      dom.taskReminderDropdown,
      dom.taskReminderInput,
      dom.taskReminderTrigger,
      dom.taskReminderText,
      dom.taskReminderMenu
    );

    bindGlassDropdown(
      dom.taskRepeatDropdown,
      dom.taskRepeatInput,
      dom.taskRepeatTrigger,
      dom.taskRepeatText,
      dom.taskRepeatMenu,
      function (nextMode) {
        state.taskRepeat.mode = nextMode || 'none';
        if (nextMode === 'weekly' && (!state.taskRepeat.daysTouched || !state.taskRepeat.days || state.taskRepeat.days.length === 0)) {
          const baseDateStr = (dom.taskDateInput && dom.taskDateInput.value) || getTodayKey();
          state.taskRepeat.days = [getWeekdayIndexMon(parseDateKey(baseDateStr))];
        }
        dom.taskFormError.hidden = true;
        renderTaskRepeatControls();
        if (nextMode && nextMode !== 'none' && dom.taskRepeatAdvanced && typeof dom.taskRepeatAdvanced.scrollIntoView === 'function') {
          dom.taskRepeatAdvanced.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }
    );

    if (dom.taskRepeatDaysPicker) {
      dom.taskRepeatDaysPicker.querySelectorAll('[data-repeat-day]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const dayIdx = Number(btn.getAttribute('data-repeat-day'));
          const set = new Set(state.taskRepeat.days || []);
          if (set.has(dayIdx)) {
            if (set.size > 1) set.delete(dayIdx);
          } else {
            set.add(dayIdx);
          }
          state.taskRepeat.days = Array.from(set).sort(function (a, b) { return a - b; });
          state.taskRepeat.daysTouched = true;
          dom.taskFormError.hidden = true;
          renderTaskRepeatControls();
        });
      });
    }

    if (dom.taskRepeatIntervalDec) {
      dom.taskRepeatIntervalDec.addEventListener('click', function () {
        state.taskRepeat.interval = Math.max(1, (state.taskRepeat.interval || 1) - 1);
        renderTaskRepeatControls();
      });
    }
    if (dom.taskRepeatIntervalInc) {
      dom.taskRepeatIntervalInc.addEventListener('click', function () {
        state.taskRepeat.interval = Math.min(12, (state.taskRepeat.interval || 1) + 1);
        renderTaskRepeatControls();
      });
    }

    if (dom.taskRepeatEndMode) {
      dom.taskRepeatEndMode.querySelectorAll('[data-end-mode]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.taskRepeat.endMode = btn.getAttribute('data-end-mode') === 'until' ? 'until' : 'forever';
          dom.taskFormError.hidden = true;
          renderTaskRepeatControls();
        });
      });
    }

    if (dom.taskRepeatEndDateTrigger) {
      dom.taskRepeatEndDateTrigger.addEventListener('click', function () {
        const base = (dom.taskRepeatEndDateInput && dom.taskRepeatEndDateInput.value) ||
          state.taskRepeat.endDate ||
          (dom.taskDateInput && dom.taskDateInput.value) ||
          getTodayKey();
        openGlassDatePicker({
          title: 'Повторять до даты',
          value: base,
          onSelect: function (dateKey) {
            state.taskRepeat.endDate = dateKey;
            dom.taskFormError.hidden = true;
            renderTaskRepeatControls();
          }
        });
      });
    }

    // Главные кнопки создания
    dom.sidebarCreateBtn.addEventListener('click', function () {
      if (state.activeSection === 'habits') {
        openHabitModal(null);
      } else if (state.activeSection === 'countdown') {
        openCountdownModal(null);
      } else {
        openTaskModal({ date: toDateKey(state.currentDate) });
      }
    });

    dom.mobileCreateBtn.addEventListener('click', function () {
      if (state.activeSection === 'habits') {
        openHabitModal(null);
      } else if (state.activeSection === 'countdown') {
        openCountdownModal(null);
      } else {
        openTaskModal({ date: toDateKey(state.currentDate) });
      }
    });

    // Цели на неделю и месяц
    if (dom.sidebarGoalsBtn) {
      dom.sidebarGoalsBtn.addEventListener('click', function () {
        if (state.activeSection !== 'calendar') {
          switchSection('calendar');
        }
        setGoalsExpanded(true);
      });
    }
    if (dom.goalsPanelToggle) {
      dom.goalsPanelToggle.addEventListener('click', function () {
        setGoalsExpanded(!state.goals.expanded);
      });
    }
    if (dom.goalsQuickAddBtn) {
      dom.goalsQuickAddBtn.addEventListener('click', function () {
        openGoalModal(null);
      });
    }
    if (dom.goalsPeriodSwitch) {
      dom.goalsPeriodSwitch.querySelectorAll('[data-goals-period]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const nextPeriod = btn.getAttribute('data-goals-period') === 'month' ? 'month' : 'week';
          if (state.goals.periodType === nextPeriod) return;
          state.goals.periodType = nextPeriod;
          renderGoalsPanel();
          syncAllSlidingPills(false);
        });
      });
    }
    if (dom.goalsPrevBtn) {
      dom.goalsPrevBtn.addEventListener('click', function () {
        if (state.goals.periodType === 'month') {
          const md = state.goals.monthDate;
          state.goals.monthDate = new Date(md.getFullYear(), md.getMonth() - 1, 1, 12, 0, 0);
        } else {
          state.goals.weekStart = addDays(state.goals.weekStart, -7);
        }
        renderGoalsPanel();
      });
    }
    if (dom.goalsNextBtn) {
      dom.goalsNextBtn.addEventListener('click', function () {
        if (state.goals.periodType === 'month') {
          const md = state.goals.monthDate;
          state.goals.monthDate = new Date(md.getFullYear(), md.getMonth() + 1, 1, 12, 0, 0);
        } else {
          state.goals.weekStart = addDays(state.goals.weekStart, 7);
        }
        renderGoalsPanel();
      });
    }
    if (dom.goalsCurrentBtn) {
      dom.goalsCurrentBtn.addEventListener('click', function () {
        const now = stripTime(new Date());
        if (state.goals.periodType === 'month') {
          state.goals.monthDate = new Date(now.getFullYear(), now.getMonth(), 1, 12, 0, 0);
        } else {
          state.goals.weekStart = startOfWeekMonday(now);
        }
        renderGoalsPanel();
      });
    }

    if (dom.goalPeriodTypeGroup) {
      dom.goalPeriodTypeGroup.querySelectorAll('[data-goal-period-opt]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.goals.selectedPeriodType = btn.getAttribute('data-goal-period-opt') === 'month' ? 'month' : 'week';
          renderGoalModalControls();
        });
      });
    }
    if (dom.goalModeGroup) {
      dom.goalModeGroup.querySelectorAll('[data-goal-mode]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.goals.selectedMode = btn.getAttribute('data-goal-mode') === 'count' ? 'count' : 'check';
          renderGoalModalControls();
        });
      });
    }
    if (dom.goalCategoryChips) {
      dom.goalCategoryChips.querySelectorAll('[data-goal-cat]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (dom.goalCategoryInput) {
            dom.goalCategoryInput.value = btn.getAttribute('data-goal-cat') || '';
          }
        });
      });
    }
    if (dom.goalForm) dom.goalForm.addEventListener('submit', handleGoalFormSubmit);
    if (dom.goalModalClose) dom.goalModalClose.addEventListener('click', closeGoalModal);
    if (dom.goalCancelBtn) dom.goalCancelBtn.addEventListener('click', closeGoalModal);
    if (dom.goalModalBackdrop) {
      dom.goalModalBackdrop.addEventListener('click', function (ev) {
        if (ev.target === dom.goalModalBackdrop) closeGoalModal();
      });
    }
    if (dom.goalDeleteBtn) {
      dom.goalDeleteBtn.addEventListener('click', function () {
        const id = dom.goalIdInput.value;
        if (!id) return;
        Storage.deleteGoal(id);
        closeGoalModal();
        renderSidebarSummary();
        renderGoalsPanel();
        showToast('Цель удалена');
      });
    }

    // Раздел и модалка «Отсчёт»
    if (dom.addCountdownBtn) {
      dom.addCountdownBtn.addEventListener('click', function () { openCountdownModal(null); });
    }
    if (dom.countdownEmptyAddBtn) {
      dom.countdownEmptyAddBtn.addEventListener('click', function () { openCountdownModal(null); });
    }
    if (dom.countdownDateTrigger) {
      dom.countdownDateTrigger.addEventListener('click', function () {
        openGlassDatePicker({
          title: 'Дата события',
          value: dom.countdownDateInput.value || getTodayKey(),
          onSelect: function (dateKey) {
            setPickerDateValue(dom.countdownDateInput, dom.countdownDateTriggerText, dateKey);
            dom.countdownFormError.hidden = true;
          }
        });
      });
    }
    if (dom.countdownHasTimeInput) {
      dom.countdownHasTimeInput.addEventListener('change', function () {
        dom.countdownTimeWrap.hidden = !dom.countdownHasTimeInput.checked;
      });
    }
    if (dom.countdownTimeTrigger) {
      dom.countdownTimeTrigger.addEventListener('click', function () {
        openGlassTimePicker({
          title: 'Время события',
          value: dom.countdownTimeInput.value || '12:00',
          onSelect: function (timeStr) {
            setPickerTimeValue(dom.countdownTimeInput, dom.countdownTimeText, timeStr);
          }
        });
      });
    }
    if (dom.countdownDisplayModeGroup) {
      dom.countdownDisplayModeGroup.querySelectorAll('[data-cd-mode]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.countdown.selectedMode = btn.getAttribute('data-cd-mode') || 'days';
          renderCountdownModeTabs();
        });
      });
    }
    if (dom.countdownForm) dom.countdownForm.addEventListener('submit', handleCountdownFormSubmit);
    if (dom.countdownModalClose) dom.countdownModalClose.addEventListener('click', closeCountdownModal);
    if (dom.countdownCancelBtn) dom.countdownCancelBtn.addEventListener('click', closeCountdownModal);
    if (dom.countdownModalBackdrop) {
      dom.countdownModalBackdrop.addEventListener('click', function (ev) {
        if (ev.target === dom.countdownModalBackdrop) closeCountdownModal();
      });
    }
    if (dom.countdownDeleteBtn) {
      dom.countdownDeleteBtn.addEventListener('click', function () {
        const id = dom.countdownIdInput.value;
        if (!id) return;
        Storage.deleteCountdown(id);
        closeCountdownModal();
        renderSidebarSummary();
        renderCountdownSection();
        showToast('Отсчёт удалён');
      });
    }

    dom.calAddTaskBtn.addEventListener('click', function () {
      openTaskModal({ date: toDateKey(state.currentDate) });
    });

    // Делегирование событий подзадач и бейджей на контейнере календаря
    bindCalendarSubtaskDelegation();

    // Навигация календаря
    dom.calPrevBtn.addEventListener('click', function () { navigateCalendar(-1); });
    dom.calNextBtn.addEventListener('click', function () { navigateCalendar(1); });
    dom.calTodayBtn.addEventListener('click', goToTodayCalendar);

    if (dom.calZoomOutBtn) {
      dom.calZoomOutBtn.addEventListener('click', function () {
        if (state.calendarView === 'month') { applyMonthZoom((state.appearance.monthZoom || 1) - 0.1, { persist: true }); return; }
        applyCalendarZoom((state.appearance.calendarZoom || 1) - 0.15, { persist: true });
      });
    }
    if (dom.calZoomInBtn) {
      dom.calZoomInBtn.addEventListener('click', function () {
        if (state.calendarView === 'month') { applyMonthZoom((state.appearance.monthZoom || 1) + 0.1, { persist: true }); return; }
        applyCalendarZoom((state.appearance.calendarZoom || 1) + 0.15, { persist: true });
      });
    }
    if (dom.calZoomResetBtn) {
      dom.calZoomResetBtn.addEventListener('click', function () {
        if (state.calendarView === 'month') { applyMonthZoom(1, { persist: true }); return; }
        applyCalendarZoom(1, { persist: true });
      });
    }
    const hideHabitsBtn = document.getElementById('monthHideHabitsBtn');
    if (hideHabitsBtn) {
      hideHabitsBtn.addEventListener('click', function () {
        state.appearance.hideHabitsInMonth = !state.appearance.hideHabitsInMonth;
        Storage.savePrefs({ hideHabitsInMonth: state.appearance.hideHabitsInMonth });
        syncHideHabitsToggle();
        renderCalendar();
      });
    }

    // Переключатель режимов отображения
    dom.viewSwitcher.querySelectorAll('.segment-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setCalendarView(btn.getAttribute('data-view'));
      });
    });

    // Мини-календарь
    dom.miniCalPrev.addEventListener('click', function () {
      state.miniCalMonth = new Date(state.miniCalMonth.getFullYear(), state.miniCalMonth.getMonth() - 1, 1);
      renderMiniCalendar();
    });
    dom.miniCalNext.addEventListener('click', function () {
      state.miniCalMonth = new Date(state.miniCalMonth.getFullYear(), state.miniCalMonth.getMonth() + 1, 1);
      renderMiniCalendar();
    });

    // Навигация трекера привычек
    dom.habitsPrevWeekBtn.addEventListener('click', function () {
      state.habitsWeekStart = addDays(state.habitsWeekStart, -7);
      renderHabits();
    });
    dom.habitsNextWeekBtn.addEventListener('click', function () {
      state.habitsWeekStart = addDays(state.habitsWeekStart, 7);
      renderHabits();
    });
    dom.habitsThisWeekBtn.addEventListener('click', function () {
      state.habitsWeekStart = startOfWeekMonday(new Date());
      renderHabits();
    });
    dom.addHabitBtn.addEventListener('click', function () {
      openHabitModal(null);
    });

    // Приоритеты в модалке задачи
    dom.taskPriorityGroup.querySelectorAll('.priority-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.selectedTaskPriority = btn.getAttribute('data-priority') || 'medium';
        renderPriorityButtons();
      });
    });

    // Модалка задачи
    dom.taskHasTimeInput.addEventListener('change', function () {
      dom.taskTimeFields.hidden = !dom.taskHasTimeInput.checked;
      dom.taskFormError.hidden = true;
    });

    dom.taskDateTrigger.addEventListener('click', function () {
      openGlassDatePicker({
        title: 'Дата задачи',
        value: dom.taskDateInput.value || toDateKey(state.currentDate),
        onSelect: function (dateKey) {
          setPickerDateValue(dom.taskDateInput, dom.taskDateTriggerText, dateKey);
          dom.taskFormError.hidden = true;
          if (state.taskRepeat) {
            if (!state.taskRepeat.daysTouched) {
              state.taskRepeat.days = [getWeekdayIndexMon(parseDateKey(dateKey))];
            }
            if (state.taskRepeat.mode !== 'none') {
              renderTaskRepeatControls();
            }
          }
        }
      });
    });

    dom.taskStartTimeTrigger.addEventListener('click', function () {
      openGlassTimePicker({
        title: 'Время начала',
        value: dom.taskStartTimeInput.value || '10:00',
        onSelect: function (timeStr) {
          setPickerTimeValue(dom.taskStartTimeInput, dom.taskStartTimeText, timeStr);
          ensureEndTimeAfterStart(dom.taskStartTimeInput, dom.taskEndTimeInput, dom.taskEndTimeText);
          dom.taskFormError.hidden = true;
        }
      });
    });

    dom.taskEndTimeTrigger.addEventListener('click', function () {
      openGlassTimePicker({
        title: 'Время окончания',
        value: dom.taskEndTimeInput.value || '11:00',
        onSelect: function (timeStr) {
          setPickerTimeValue(dom.taskEndTimeInput, dom.taskEndTimeText, timeStr);
          dom.taskFormError.hidden = true;
        }
      });
    });

    if (dom.taskSubtaskAddBtn) {
      dom.taskSubtaskAddBtn.addEventListener('click', function () {
        addSubtaskFromInput(true);
      });
    }
    if (dom.taskSubtaskInput) {
      dom.taskSubtaskInput.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          addSubtaskFromInput(true);
        }
      });
    }

    dom.taskForm.addEventListener('submit', handleTaskFormSubmit);
    dom.taskModalClose.addEventListener('click', closeTaskModal);
    dom.taskCancelBtn.addEventListener('click', closeTaskModal);
    dom.taskModalBackdrop.addEventListener('click', function (ev) {
      if (ev.target === dom.taskModalBackdrop) closeTaskModal();
    });
    dom.taskDeleteBtn.addEventListener('click', function () {
      const id = dom.taskIdInput.value;
      if (!id) return;
      Storage.deleteTask(id);
      closeTaskModal();
      renderAll();
      showToast('Задача удалена');
    });

    // Модалка дня
    dom.dayModalClose.addEventListener('click', closeDayModal);
    dom.dayModalBackdrop.addEventListener('click', function (ev) {
      if (ev.target === dom.dayModalBackdrop) closeDayModal();
    });
    dom.dayModalOpenDayBtn.addEventListener('click', function () {
      if (!state.openDayModalDate) return;
      const date = parseDateKey(state.openDayModalDate);
      closeDayModal();
      state.currentDate = date;
      setCalendarView('day');
    });
    dom.dayModalAddTaskBtn.addEventListener('click', function () {
      const dateKey = state.openDayModalDate || toDateKey(state.currentDate);
      openTaskModal({ date: dateKey, hasTime: false });
    });

    // Модалка привычки
    dom.habitCustomEmoji.addEventListener('input', function () {
      const val = dom.habitCustomEmoji.value.trim();
      if (val) {
        state.selectedHabitEmoji = val;
        renderEmojiGrid();
      }
    });
    dom.habitForm.addEventListener('submit', handleHabitFormSubmit);
    dom.habitModalClose.addEventListener('click', closeHabitModal);
    dom.habitCancelBtn.addEventListener('click', closeHabitModal);
    dom.habitModalBackdrop.addEventListener('click', function (ev) {
      if (ev.target === dom.habitModalBackdrop) closeHabitModal();
    });
    dom.habitDeleteBtn.addEventListener('click', function () {
      const id = dom.habitIdInput.value;
      if (!id) return;
      Storage.deleteHabit(id);
      closeHabitModal();
      renderAll();
      showToast('Привычка удалена');
    });

    // Модалка привычки за месяц
    dom.habitMonthClose.addEventListener('click', closeHabitMonthModal);
    dom.habitMonthModalBackdrop.addEventListener('click', function (ev) {
      if (ev.target === dom.habitMonthModalBackdrop) closeHabitMonthModal();
    });
    dom.habitMonthPrev.addEventListener('click', function () {
      state.habitMonthDate = new Date(state.habitMonthDate.getFullYear(), state.habitMonthDate.getMonth() - 1, 1, 12, 0, 0);
      renderHabitMonthModal();
    });
    dom.habitMonthNext.addEventListener('click', function () {
      state.habitMonthDate = new Date(state.habitMonthDate.getFullYear(), state.habitMonthDate.getMonth() + 1, 1, 12, 0, 0);
      renderHabitMonthModal();
    });
    dom.habitMonthTodayBtn.addEventListener('click', function () {
      const now = new Date();
      state.habitMonthDate = new Date(now.getFullYear(), now.getMonth(), 1, 12, 0, 0);
      renderHabitMonthModal();
    });

    // Раздел «Фокус»: переключение Помодоро / Секундомер / Статистика
    dom.focusTabSwitcher.querySelectorAll('[data-focus-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setFocusTab(btn.getAttribute('data-focus-tab'));
      });
    });

    if (dom.focusCurrencyPill) {
      dom.focusCurrencyPill.addEventListener('click', function () {
        openSparksShopModal();
      });
    }
    if (dom.shopBalanceTrigger) {
      dom.shopBalanceTrigger.addEventListener('click', function () {
        openSparksShopModal();
      });
    }
    if (dom.focusOpenCollectionBtn) {
      dom.focusOpenCollectionBtn.addEventListener('click', function () {
        openCandleShopModal('candles');
      });
    }
    if (dom.candleShopModalClose) {
      dom.candleShopModalClose.addEventListener('click', closeCandleShopModal);
    }
    if (dom.candleShopModalBackdrop) {
      dom.candleShopModalBackdrop.addEventListener('click', function (ev) {
        if (ev.target === dom.candleShopModalBackdrop) closeCandleShopModal();
      });
    }
    if (dom.sparksShopModalClose) {
      dom.sparksShopModalClose.addEventListener('click', closeSparksShopModal);
    }
    if (dom.sparksShopModalBackdrop) {
      dom.sparksShopModalBackdrop.addEventListener('click', function (ev) {
        if (ev.target === dom.sparksShopModalBackdrop) closeSparksShopModal();
      });
    }

    if (dom.focusShopTabSwitcher) {
      dom.focusShopTabSwitcher.querySelectorAll('[data-shop-tab]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          setFocusShopTab(btn.getAttribute('data-shop-tab'));
        });
      });
    }

    // Секундомер-свеча: Старт / Пауза, Завершить и сохранить, Круг, Сброс, Задача, Звуки, PiP, Магазин
    dom.swStartPauseBtn.addEventListener('click', function () {
      if (state.stopwatch.running) {
        pauseStopwatch();
      } else {
        startStopwatch();
      }
    });
    if (dom.swFinishSaveBtn) {
      dom.swFinishSaveBtn.addEventListener('click', finishAndSaveStopwatch);
    }
    dom.swLapBtn.addEventListener('click', recordStopwatchLap);
    dom.swResetBtn.addEventListener('click', function () {
      resetStopwatch();
      showToast('Секундомер сброшен');
    });
    if (dom.swCandleStage) {
      function toggleSwFromCandle() {
        if (state.stopwatch.running) pauseStopwatch();
        else startStopwatch();
      }
      dom.swCandleStage.addEventListener('click', toggleSwFromCandle);
      dom.swCandleStage.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          toggleSwFromCandle();
        }
      });
    }
    if (dom.swTaskTrigger) {
      dom.swTaskTrigger.addEventListener('click', function (ev) {
        ev.stopPropagation();
        renderStopwatchTaskSelector();
        toggleGlassDropdown(dom.swTaskDropdown, dom.swTaskTrigger, dom.swTaskMenu);
      });
    }
    if (dom.swMixerBtn) {
      dom.swMixerBtn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        toggleFocusMixerPopover(dom.swMixerBtn);
      });
    }
    if (dom.swPipBtn) {
      dom.swPipBtn.addEventListener('click', toggleFocusPipWindow);
    }
    if (dom.swOpenShopBtn) {
      dom.swOpenShopBtn.addEventListener('click', function () {
        openCandleShopModal('stopwatches');
      });
    }

    // Статистика Фокуса: фильтр источника (Всё вместе / Помодоро / Секундомер) и периода (7 / 30 дней)
    if (dom.focusStatsSourceSwitch) {
      dom.focusStatsSourceSwitch.querySelectorAll('[data-stats-source]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const src = btn.getAttribute('data-stats-source') || 'all';
          if (state.focusStatsSource === src) return;
          state.focusStatsSource = src;
          renderFocusStatistics();
          syncAllSlidingPills(false);
        });
      });
    }
    if (dom.focusStatsPeriodSwitch) {
      dom.focusStatsPeriodSwitch.querySelectorAll('[data-stats-period]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const raw = Number(btn.getAttribute('data-stats-period'));
          const period = raw === 365 ? 365 : (raw === 30 ? 30 : 7);
          if (state.focusStatsPeriod === period) return;
          state.focusStatsPeriod = period;
          renderFocusStatistics();
        });
      });
    }

    // Монетизация: Kairo Pro, Меценат, Магазин Искр, Промокоды, Превью и Rewarded Ads
    if (dom.settingsOpenProBtn) {
      dom.settingsOpenProBtn.addEventListener('click', function () {
        openProModal('settings');
      });
    }
    if (dom.profileOpenProBtn) {
      dom.profileOpenProBtn.addEventListener('click', function () {
        openProModal('profile');
      });
    }
    if (dom.shopOpenProBtn) {
      dom.shopOpenProBtn.addEventListener('click', function () {
        openProModal('shop');
      });
    }
    if (dom.proStatsChartUnlockBtn) {
      dom.proStatsChartUnlockBtn.addEventListener('click', function () {
        openProModal('stats', 'Детальная статистика фокуса');
      });
    }
    if (dom.proStatsTasksUnlockBtn) {
      dom.proStatsTasksUnlockBtn.addEventListener('click', function () {
        openProModal('stats', 'Топ задач по времени фокуса');
      });
    }
    if (dom.proStatsHeatmapUnlockBtn) {
      dom.proStatsHeatmapUnlockBtn.addEventListener('click', function () {
        openProModal('stats', 'Карта активности за 12 недель');
      });
    }
    if (dom.proStatsHabitsUnlockBtn) {
      dom.proStatsHabitsUnlockBtn.addEventListener('click', function () {
        openProModal('stats', 'Расширенная аналитика привычек');
      });
    }
    if (dom.statsChartMetricSwitch) {
      dom.statsChartMetricSwitch.querySelectorAll('[data-chart-metric]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const m = btn.getAttribute('data-chart-metric') || 'focus';
          if (state.focusStatsMetric === m) return;
          state.focusStatsMetric = m;
          renderFocusStatistics();
        });
      });
    }
    if (dom.statsStartFirstSessionBtn) {
      dom.statsStartFirstSessionBtn.addEventListener('click', function () {
        switchSection('focus');
        setFocusTab('pomodoro');
      });
    }
    document.querySelectorAll('[data-stats-pro-preview]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        startProPreview('statsDemo', 'stats_demo', 'Kairo Pro Статистика (демо)');
      });
    });
    if (dom.proPreviewExitBtn) {
      dom.proPreviewExitBtn.addEventListener('click', function () {
        clearProPreview(false);
      });
    }
    if (dom.proPreviewUnlockBtn) {
      dom.proPreviewUnlockBtn.addEventListener('click', function () {
        const pv = state.monetization.preview;
        if (pv.active && (pv.id === 'patron_gold' || pv.id === 'patron_aura' || pv.id === 'patron')) {
          handlePurchase('patron_pack');
        } else {
          openProModal(pv.kind || 'preview', pv.label || '');
        }
      });
    }
    if (dom.proModalClose) {
      dom.proModalClose.addEventListener('click', closeProModal);
    }
    if (dom.proModalBackdrop) {
      dom.proModalBackdrop.addEventListener('click', function (ev) {
        if (ev.target === dom.proModalBackdrop) closeProModal();
      });
    }
    document.querySelectorAll('[data-purchase-product]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const pid = btn.getAttribute('data-purchase-product');
        if (pid) handlePurchase(pid);
      });
    });
    if (dom.proCheckStatusBtn) {
      dom.proCheckStatusBtn.addEventListener('click', handleManualSubscriptionCheck);
    }
    if (dom.proPromoApplyBtn) {
      dom.proPromoApplyBtn.addEventListener('click', handlePromoRedeem);
    }
    if (dom.proPromoInput) {
      dom.proPromoInput.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          handlePromoRedeem();
        }
      });
    }
    if (dom.adRewardSparksBtn) {
      dom.adRewardSparksBtn.addEventListener('click', function () {
        showRewardedAd('sparks_25');
      });
    }
    if (dom.adRewardBoostBtn) {
      dom.adRewardBoostBtn.addEventListener('click', function () {
        showRewardedAd('boost_2x_1h');
      });
    }
    if (dom.rewardedAdCloseBtn) {
      dom.rewardedAdCloseBtn.addEventListener('click', function () {
        closeRewardedAdModal();
        showToast('Просмотр отменён');
      });
    }

    // Профиль: кнопка отключения рангового эффекта и Level Up оверлей
    if (dom.profileDisableEffectBtn) {
      dom.profileDisableEffectBtn.addEventListener('click', function () {
        Storage.savePrefs({ activeRankEffect: 'none' });
        applyRankEffect('none');
        renderProfileUI(null, Storage.getSyncState());
        showToast('Ранговый эффект отключён');
      });
    }
    if (dom.levelUpApplyEffectBtn) {
      dom.levelUpApplyEffectBtn.addEventListener('click', function () {
        if (!levelUpOpenRankId) return;
        Storage.savePrefs({ activeRankEffect: levelUpOpenRankId });
        const applied = applyRankEffect(levelUpOpenRankId);
        renderProfileUI(null, Storage.getSyncState());
        const rankObj = getRankById(applied);
        if (rankObj) {
          showToast('Эффект «' + rankObj.effectName + '» применён!');
        }
        closeLevelUpOverlay();
      });
    }
    if (dom.levelUpCloseBtn) {
      dom.levelUpCloseBtn.addEventListener('click', closeLevelUpOverlay);
    }
    if (dom.levelUpOverlay) {
      dom.levelUpOverlay.addEventListener('click', function (ev) {
        if (ev.target === dom.levelUpOverlay) closeLevelUpOverlay();
      });
    }

    // Ставим фоновые анимации, снегопад, Level Up и секундомер на паузу при сворачивании вкладки, а при возврате — обновляем UI
    document.addEventListener('visibilitychange', function () {
      const isHidden = Boolean(document.hidden);
      document.documentElement.classList.toggle('tab-hidden', isHidden);
      SnowfallController.onVisibilityChange(isHidden);
      LevelUpParticles.onVisibilityChange(isHidden);
      syncCountdownTicker();

      if (isHidden) {
        if (state.stopwatch.rafId) {
          cancelAnimationFrame(state.stopwatch.rafId);
          state.stopwatch.rafId = null;
        }
        return;
      }

      if (state.focus.status === 'running') {
        tickFocusTimer();
      }
      if (state.stopwatch.running) {
        updateStopwatchDisplay();
        if (!state.stopwatch.rafId) {
          state.stopwatch.rafId = requestAnimationFrame(tickStopwatch);
        }
      }
      checkMidnightRollover();
      if (state.activeSection === 'calendar') {
        updateNowIndicator();
      } else if (state.activeSection === 'focus' && state.focus.status !== 'running') {
        updateFocusSummaryBar();
      } else if (state.activeSection === 'countdown') {
        tickCountdownsDom();
      }
      renderNotificationSettingsUI();
      checkDueReminders();
    });

    // Раздел «Фокус»: фокус, циклы, перерыв, старт/пауза, пропуск перерыва, сброс
    dom.focusPresets.querySelectorAll('.preset-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyFocusSettings({ focusMinutes: Number(btn.getAttribute('data-minutes')) });
      });
    });

    dom.focusCustomMinutes.addEventListener('input', function () {
      if (state.focus.status !== 'idle') return;
      const val = parseInt(dom.focusCustomMinutes.value, 10);
      if (Number.isFinite(val) && val >= 30 && val <= 180) {
        applyFocusSettings({ focusMinutes: val });
      }
    });

    dom.focusCustomMinutes.addEventListener('change', function () {
      if (state.focus.status !== 'idle') return;
      const val = parseInt(dom.focusCustomMinutes.value, 10);
      applyFocusSettings({ focusMinutes: Number.isFinite(val) ? val : 30 });
    });

    dom.focusCyclesDec.addEventListener('click', function () {
      applyFocusSettings({ cycles: state.focus.cycles - 1 });
    });

    dom.focusCyclesInc.addEventListener('click', function () {
      applyFocusSettings({ cycles: state.focus.cycles + 1 });
    });

    dom.focusBreakPresets.querySelectorAll('.preset-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyFocusSettings({ breakMinutes: Number(btn.getAttribute('data-break')) });
      });
    });

    dom.focusCustomBreak.addEventListener('input', function () {
      if (state.focus.status !== 'idle') return;
      const val = parseInt(dom.focusCustomBreak.value, 10);
      if (Number.isFinite(val) && val >= 1 && val <= 60) {
        applyFocusSettings({ breakMinutes: val });
      }
    });

    dom.focusCustomBreak.addEventListener('change', function () {
      if (state.focus.status !== 'idle') return;
      const val = parseInt(dom.focusCustomBreak.value, 10);
      applyFocusSettings({ breakMinutes: Number.isFinite(val) ? val : 5 });
    });

    dom.focusStartPauseBtn.addEventListener('click', function () {
      if (state.focus.status === 'running') {
        pauseFocusTimer();
      } else {
        startFocusTimer();
      }
    });

    dom.focusSkipBreakBtn.addEventListener('click', skipCurrentBreak);

    dom.focusResetBtn.addEventListener('click', function () {
      if (state.focus.status !== 'idle') {
        resetFocusTimer();
      }
    });

    if (dom.focusZenBtn) {
      dom.focusZenBtn.addEventListener('click', function () {
        setFocusZenMode(!state.focus.zenMode);
      });
    }

    if (dom.focusPipBtn) {
      dom.focusPipBtn.addEventListener('click', toggleFocusPipWindow);
    }

    if (dom.focusMixerBtn) {
      dom.focusMixerBtn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        toggleFocusMixerPopover(dom.focusMixerBtn);
      });
    }

    if (dom.focusMixerClose) {
      dom.focusMixerClose.addEventListener('click', closeFocusMixerPopover);
    }

    if (dom.focusMixerMuteAllBtn) {
      dom.focusMixerMuteAllBtn.addEventListener('click', function () {
        state.focus.mixer.crackle = 0;
        state.focus.mixer.rain = 0;
        state.focus.mixer.brown = 0;
        state.focus.mixer.wind = 0;
        Storage.saveFocusMixer({ crackle: 0, rain: 0, brown: 0, wind: 0 });
        syncMixerUiControls();
        showToast('Звуки микшера приглушены');
      });
    }

    if (dom.focusMixerPopover) {
      dom.focusMixerPopover.querySelectorAll('[data-mixer-channel]').forEach(function (slider) {
        slider.addEventListener('input', function () {
          const ch = slider.getAttribute('data-mixer-channel');
          if (!ch || !(ch in state.focus.mixer)) return;
          const val = Math.max(0, Math.min(100, Math.round(Number(slider.value) || 0)));
          state.focus.mixer[ch] = val;
          const valElMap = {
            crackle: dom.mixerCrackleVal,
            rain: dom.mixerRainVal,
            brown: dom.mixerBrownVal,
            wind: dom.mixerWindVal
          };
          if (valElMap[ch]) valElMap[ch].textContent = val + '%';
          AmbientMixer.sync();
          const patch = {};
          patch[ch] = val;
          Storage.saveFocusMixer(patch);
        });
      });
    }

    if (dom.mixerOnlyDuringTimer) {
      dom.mixerOnlyDuringTimer.addEventListener('change', function () {
        const only = Boolean(dom.mixerOnlyDuringTimer.checked);
        state.focus.mixer.onlyDuringTimer = only;
        Storage.saveFocusMixer({ onlyDuringTimer: only });
        AmbientMixer.sync();
      });
    }

    if (dom.mixerSfxEnabled) {
      dom.mixerSfxEnabled.addEventListener('change', function () {
        const enabled = Boolean(dom.mixerSfxEnabled.checked);
        state.focus.mixer.sfxEnabled = enabled;
        Storage.saveFocusMixer({ sfxEnabled: enabled });
      });
    }

    if (dom.focusCandleStage) {
      function igniteFromCandleClick() {
        const f = state.focus;
        if (f.status === 'running') return;
        if (f.status !== 'idle' && f.phase === 'break') return;
        startFocusTimer();
      }
      dom.focusCandleStage.addEventListener('click', igniteFromCandleClick);
      dom.focusCandleStage.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          igniteFromCandleClick();
        }
      });
    }

    if (dom.shelfPeriodSwitch) {
      dom.shelfPeriodSwitch.querySelectorAll('[data-shelf-period]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const period = btn.getAttribute('data-shelf-period') === 'week' ? 'week' : 'today';
          if (state.focus.shelfPeriod === period) return;
          state.focus.shelfPeriod = period;
          state.focus.shelfVisibleLimit = 24;
          state.focus.selectedShelfSessionId = null;
          renderFocusLightShelf();
        });
      });
    }

    if (dom.candleCategoryTabs) {
      dom.candleCategoryTabs.querySelectorAll('[data-candle-cat]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const cat = btn.getAttribute('data-candle-cat') || 'all';
          if (state.focus.candleCategory === cat) return;
          state.focus.candleCategory = cat;
          renderFocusSection();
        });
      });
    }

    if (dom.focusTaskTrigger) {
      dom.focusTaskTrigger.addEventListener('click', function (ev) {
        ev.stopPropagation();
        renderFocusTaskSelector();
        toggleGlassDropdown(dom.focusTaskDropdown, dom.focusTaskTrigger, dom.focusTaskMenu);
      });
    }

    if (dom.focusCompleteTaskBtn) {
      dom.focusCompleteTaskBtn.addEventListener('click', function () {
        const offer = state.focus.completedTaskOffer;
        if (!offer) return;
        const task = Storage.getTaskById(offer.taskId);
        state.focus.completedTaskOffer = null;
        if (task && !isTaskCompletedOnDate(task, offer.dateKey)) {
          toggleTaskWithSound(task, offer.dateKey);
          showToast('Задача «' + task.title + '» отмечена выполненной!');
        }
        renderAll();
      });
    }

    if (dom.focusCompleteDismissBtn) {
      dom.focusCompleteDismissBtn.addEventListener('click', function () {
        state.focus.completedTaskOffer = null;
        renderFocusTaskCompleteBanner();
      });
    }

    dom.candleUnlockCloseBtn.addEventListener('click', function () {
      const openShop = dom.candleUnlockCloseBtn.textContent === 'Открыть в магазине';
      closeCandleUnlockModal();
      if (openShop) {
        openCandleShopModal('candles', 'secret');
      }
    });
    dom.candleUnlockModalBackdrop.addEventListener('click', function (ev) {
      if (ev.target === dom.candleUnlockModalBackdrop) closeCandleUnlockModal();
    });

    if (dom.focusRankPill) {
      dom.focusRankPill.addEventListener('click', openFocusRanksModal);
    }
    if (dom.focusRanksModalClose) {
      dom.focusRanksModalClose.addEventListener('click', closeFocusRanksModal);
    }
    if (dom.focusRanksModalBackdrop) {
      dom.focusRanksModalBackdrop.addEventListener('click', function (ev) {
        if (ev.target === dom.focusRanksModalBackdrop) closeFocusRanksModal();
      });
    }

    // Контекстное меню задач (ПКМ / долгое нажатие)
    dom.ctxCancelBtn.addEventListener('click', function () {
      if (!state.contextTarget) return;
      const target = state.contextTarget;
      const task = Storage.getTaskById(target.taskId);
      closeTaskContextMenu();
      if (!task) return;

      const st = getTaskStatusOnDate(task, target.occurrenceDate);
      if (st.status === 'rescheduled') {
        Storage.restoreTaskStatus(task.id, target.occurrenceDate);
        renderAll();
        showToast('Статус переноса снят');
      } else {
        Storage.toggleTaskCancelled(task.id, target.occurrenceDate);
        renderAll();
        showToast(st.status === 'cancelled' ? 'Задача возвращена в активные' : 'Отмечено как «Отменилось»');
      }
    });

    dom.ctxRescheduleBtn.addEventListener('click', function () {
      if (!state.contextTarget) return;
      const target = state.contextTarget;
      const task = Storage.getTaskById(target.taskId);
      closeTaskContextMenu();
      if (task) {
        openRescheduleModal(task, target.occurrenceDate);
      }
    });

    dom.ctxEditBtn.addEventListener('click', function () {
      if (!state.contextTarget) return;
      const target = state.contextTarget;
      const task = Storage.getTaskById(target.taskId);
      closeTaskContextMenu();
      if (task) {
        openTaskModal({ task: task, occurrenceDate: target.occurrenceDate });
      }
    });

    dom.ctxDeleteBtn.addEventListener('click', function () {
      if (!state.contextTarget) return;
      const target = state.contextTarget;
      closeTaskContextMenu();
      Storage.deleteTask(target.taskId);
      renderAll();
      showToast('Задача удалена');
    });

    document.addEventListener('pointerdown', function (ev) {
      if (!ev.target.closest('.glass-dropdown')) {
        closeAllGlassDropdowns();
      }
      if (!dom.taskContextMenu.hidden && !dom.taskContextMenu.contains(ev.target)) {
        closeTaskContextMenu();
      }
      if (
        dom.subtasksPopover &&
        !dom.subtasksPopover.hidden &&
        !dom.subtasksPopover.contains(ev.target) &&
        !ev.target.closest('.task-subtasks-badge, .card-subtasks-more')
      ) {
        closeSubtasksPopover();
      }
      if (
        dom.focusMixerPopover &&
        !dom.focusMixerPopover.hidden &&
        !dom.focusMixerPopover.contains(ev.target) &&
        !ev.target.closest('#focusMixerBtn, #swMixerBtn')
      ) {
        closeFocusMixerPopover();
      }
    });

    window.addEventListener('scroll', function () {
      if (dom.taskContextMenu && !dom.taskContextMenu.hidden) {
        closeTaskContextMenu();
      }
    }, { capture: true, passive: true });

    // Модалка переноса задачи
    dom.rescheduleAllDayInput.addEventListener('change', function () {
      dom.rescheduleTimeFields.hidden = dom.rescheduleAllDayInput.checked;
      dom.rescheduleFormError.hidden = true;
    });

    dom.rescheduleDateTrigger.addEventListener('click', function () {
      openGlassDatePicker({
        title: 'Новая дата',
        value: dom.rescheduleDateInput.value || getTodayKey(),
        onSelect: function (dateKey) {
          setPickerDateValue(dom.rescheduleDateInput, dom.rescheduleDateTriggerText, dateKey);
          dom.rescheduleFormError.hidden = true;
        }
      });
    });

    dom.rescheduleStartTimeTrigger.addEventListener('click', function () {
      openGlassTimePicker({
        title: 'Время начала',
        value: dom.rescheduleStartTimeInput.value || '10:00',
        onSelect: function (timeStr) {
          setPickerTimeValue(dom.rescheduleStartTimeInput, dom.rescheduleStartTimeText, timeStr);
          ensureEndTimeAfterStart(dom.rescheduleStartTimeInput, dom.rescheduleEndTimeInput, dom.rescheduleEndTimeText);
          dom.rescheduleFormError.hidden = true;
        }
      });
    });

    dom.rescheduleEndTimeTrigger.addEventListener('click', function () {
      openGlassTimePicker({
        title: 'Время окончания',
        value: dom.rescheduleEndTimeInput.value || '11:00',
        onSelect: function (timeStr) {
          setPickerTimeValue(dom.rescheduleEndTimeInput, dom.rescheduleEndTimeText, timeStr);
          dom.rescheduleFormError.hidden = true;
        }
      });
    });

    dom.rescheduleQuickDates.querySelectorAll('[data-shift-days]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const days = Number(btn.getAttribute('data-shift-days')) || 1;
        const base = state.rescheduleTarget && state.rescheduleTarget.occurrenceDate
          ? parseDateKey(state.rescheduleTarget.occurrenceDate)
          : stripTime(new Date());
        setPickerDateValue(dom.rescheduleDateInput, dom.rescheduleDateTriggerText, toDateKey(addDays(base, days)));
        dom.rescheduleFormError.hidden = true;
      });
    });

    dom.rescheduleForm.addEventListener('submit', handleRescheduleSubmit);
    dom.rescheduleModalClose.addEventListener('click', closeRescheduleModal);
    dom.rescheduleCancelBtn.addEventListener('click', closeRescheduleModal);
    dom.rescheduleModalBackdrop.addEventListener('click', function (ev) {
      if (ev.target === dom.rescheduleModalBackdrop) closeRescheduleModal();
    });

    // Кастомный стеклянный пикер даты
    dom.datePickerClose.addEventListener('click', closeGlassDatePicker);
    dom.glassDatePickerBackdrop.addEventListener('click', function (ev) {
      if (ev.target === dom.glassDatePickerBackdrop) closeGlassDatePicker();
    });
    dom.datePickerTodayBtn.addEventListener('click', function () {
      selectGlassDateAndClose(getTodayKey());
    });
    dom.datePickerTomorrowBtn.addEventListener('click', function () {
      selectGlassDateAndClose(toDateKey(addDays(stripTime(new Date()), 1)));
    });
    dom.datePickerPrevMonth.addEventListener('click', function () {
      const vm = state.datePicker.viewMonth;
      state.datePicker.viewMonth = new Date(vm.getFullYear(), vm.getMonth() - 1, 1, 12, 0, 0);
      renderGlassDatePicker();
    });
    dom.datePickerNextMonth.addEventListener('click', function () {
      const vm = state.datePicker.viewMonth;
      state.datePicker.viewMonth = new Date(vm.getFullYear(), vm.getMonth() + 1, 1, 12, 0, 0);
      renderGlassDatePicker();
    });

    // Кастомный стеклянный пикер времени
    dom.timePickerClose.addEventListener('click', closeGlassTimePicker);
    dom.timePickerCancelBtn.addEventListener('click', closeGlassTimePicker);
    dom.glassTimePickerBackdrop.addEventListener('click', function (ev) {
      if (ev.target === dom.glassTimePickerBackdrop) closeGlassTimePicker();
    });
    dom.timePickerQuick.querySelectorAll('[data-quick-time]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const val = normalizeTimeString(btn.getAttribute('data-quick-time'));
        const parts = val.split(':').map(Number);
        state.timePicker.hour = parts[0];
        state.timePicker.minute = parts[1];
        renderGlassTimePicker(true);
      });
    });
    dom.timePickerConfirmBtn.addEventListener('click', function () {
      const val = pad2(state.timePicker.hour) + ':' + pad2(state.timePicker.minute);
      const cb = state.timePicker.onSelect;
      closeGlassTimePicker();
      if (cb) cb(val);
    });

    // Глобальные горячие клавиши: Ctrl+Shift+S синхронизация, Escape — закрытие активных окон
    document.addEventListener('keydown', function (ev) {
      if ((ev.ctrlKey || ev.metaKey) && ev.shiftKey && !ev.altKey) {
        const lower = ev.key ? ev.key.toLowerCase() : '';
        if (ev.code === 'KeyS' || lower === 's' || lower === 'ы') {
          ev.preventDefault();
          triggerQuickCloudSync();
          return;
        }
      }
      if (ev.key !== 'Escape') return;
      if (dom.rewardedAdModalBackdrop && !dom.rewardedAdModalBackdrop.hidden) {
        closeRewardedAdModal();
      } else if (dom.proModalBackdrop && !dom.proModalBackdrop.hidden) {
        closeProModal();
      } else if (dom.sparksShopModalBackdrop && !dom.sparksShopModalBackdrop.hidden) {
        closeSparksShopModal();
      } else if (dom.candleShopModalBackdrop && !dom.candleShopModalBackdrop.hidden) {
        closeCandleShopModal();
      } else if (dom.levelUpOverlay && !dom.levelUpOverlay.hidden) {
        closeLevelUpOverlay();
      } else if (document.querySelector('.glass-dropdown.is-open')) {
        closeAllGlassDropdowns();
      } else if (!dom.glassTimePickerBackdrop.hidden) {
        closeGlassTimePicker();
      } else if (!dom.glassDatePickerBackdrop.hidden) {
        closeGlassDatePicker();
      } else if (!dom.taskContextMenu.hidden) {
        closeTaskContextMenu();
      } else if (dom.subtasksPopover && !dom.subtasksPopover.hidden) {
        closeSubtasksPopover();
      } else if (dom.focusMixerPopover && !dom.focusMixerPopover.hidden) {
        closeFocusMixerPopover();
      } else if (!dom.rescheduleModalBackdrop.hidden) {
        closeRescheduleModal();
      } else if (dom.whatsNewModalBackdrop && !dom.whatsNewModalBackdrop.hidden) {
        closeWhatsNewModal();
      } else if (dom.settingsModalBackdrop && !dom.settingsModalBackdrop.hidden) {
        closeSettingsModal();
      } else if (!dom.candleUnlockModalBackdrop.hidden) {
        closeCandleUnlockModal();
      } else if (dom.focusRanksModalBackdrop && !dom.focusRanksModalBackdrop.hidden) {
        closeFocusRanksModal();
      } else if (dom.countdownModalBackdrop && !dom.countdownModalBackdrop.hidden) {
        closeCountdownModal();
      } else if (dom.goalModalBackdrop && !dom.goalModalBackdrop.hidden) {
        closeGoalModal();
      } else if (!dom.taskModalBackdrop.hidden) {
        closeTaskModal();
      } else if (!dom.habitModalBackdrop.hidden) {
        closeHabitModal();
      } else if (!dom.habitMonthModalBackdrop.hidden) {
        closeHabitMonthModal();
      } else if (!dom.dayModalBackdrop.hidden) {
        closeDayModal();
      } else if (state.focus.zenMode) {
        setFocusZenMode(false);
      }
    });

    // Адаптация при изменении ширины экрана
    let resizeTimer = null;
    window.addEventListener('resize', function () {
      syncAllSlidingPills(true);
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        if (state.activeSection === 'calendar') {
          renderCalendar();
        }
        SnowfallController.handleResize();
        syncAllSlidingPills(true);
      }, 150);
    });
  }

  // ==================== ЗАПУСК ====================

  // ==================== 60 FPS SCROLL/MODAL GUARDS ====================

  function initPerformanceScrollAndModalGuards() {
    const root = document.documentElement;
    let scrollClearTimer = null;

    document.addEventListener('scroll', function () {
      if (!root.classList.contains('is-scrolling')) {
        root.classList.add('is-scrolling');
      }
      if (scrollClearTimer) clearTimeout(scrollClearTimer);
      scrollClearTimer = setTimeout(function () {
        scrollClearTimer = null;
        root.classList.remove('is-scrolling');
      }, 160);
    }, { capture: true, passive: true });

    function syncModalOpenClass() {
      const hasOpen = Boolean(document.querySelector('.modal-backdrop:not([hidden]), .levelup-overlay:not([hidden])'));
      root.classList.toggle('modal-open', hasOpen);
      if (SnowfallController && typeof SnowfallController.setModalPaused === 'function') {
        SnowfallController.setModalPaused(hasOpen);
      }
      if (hasOpen) {
        if (state.stopwatch.rafId) {
          cancelAnimationFrame(state.stopwatch.rafId);
          state.stopwatch.rafId = null;
        }
      } else if (!document.hidden && state.stopwatch.running && !state.stopwatch.rafId) {
        state.stopwatch.lastRenderRealMs = 0;
        state.stopwatch.rafId = requestAnimationFrame(tickStopwatch);
      }
    }

    if (typeof MutationObserver === 'function') {
      const observer = new MutationObserver(syncModalOpenClass);
      document.querySelectorAll('.modal-backdrop, .levelup-overlay').forEach(function (el) {
        observer.observe(el, { attributes: true, attributeFilter: ['hidden'] });
      });
    }
    syncModalOpenClass();
  }

  function initFocusStageVisibilityObserver() {
    if (typeof IntersectionObserver !== 'function') return;
    const targets = [dom.focusStageCard, dom.stopwatchStageCard].filter(Boolean);
    if (targets.length === 0) return;

    const stageObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        const isVisible = Boolean(entry.isIntersecting);
        if (entry.target === dom.focusStageCard) {
          state.focus.stageOffscreen = !isVisible;
          dom.focusStageCard.classList.toggle('offscreen-paused', !isVisible);
          if (isVisible && state.focus.status === 'running') {
            updateFocusTickOnly();
          }
        } else if (entry.target === dom.stopwatchStageCard) {
          state.stopwatch.stageOffscreen = !isVisible;
          dom.stopwatchStageCard.classList.toggle('offscreen-paused', !isVisible);
          if (isVisible && state.stopwatch.running) {
            updateStopwatchDisplay(true);
          }
        }
      });
    }, {
      root: dom.focusScroll || null,
      threshold: 0.02
    });

    targets.forEach(function (el) {
      stageObserver.observe(el);
    });
  }

  function checkMidnightRollover() {
    const nowKey = getTodayKey();
    if (nowKey !== state.lastTodayKey) {
      state.lastTodayKey = nowKey;
      state.focus.lastShelfSig = '';
      renderAll();
      syncRemindersSchedule();
      return true;
    }
    return false;
  }

  function init() {
    // Страхующий таймаут скрытия Splash Screen на случай непредвиденных сбоев гидратации
    setTimeout(hideAppSplash, 2200);

    // Фиксируем первый жест пользователя для соблюдения политики автозапуска Web Audio API
    document.addEventListener('pointerdown', markUserGesture, { once: true, capture: true, passive: true });
    document.addEventListener('keydown', markUserGesture, { once: true, capture: true, passive: true });
    document.addEventListener('click', markUserGesture, { once: true, capture: true, passive: true });

    const migrationRes = Storage.migrateFocusEconomyIfNeeded();
    const initialPrefs = Storage.getPrefs();
    const initialFocus = (migrationRes && migrationRes.data) || Storage.getFocusData();
    state.profile.focusCurrency = Number(initialFocus.focusCurrency) || 0;
    state.profile.activeRankEffect = initialPrefs.activeRankEffect || 'none';
    applyAppearanceSettings(initialPrefs, false, false);
    syncNativeAppIconOnStartup();
    applyAudioPrefs(initialPrefs);
    applyNotificationPrefs(initialPrefs);
    applyRankEffect(state.profile.activeRankEffect, initialFocus, false);
    renderSoundButtons();
    bindEvents();
    initPerformanceScrollAndModalGuards();
    initFocusStageVisibilityObserver();
    renderSidebarSummary();
    renderMiniCalendar();
    switchSection(state.activeSection);
    syncAllSlidingPills(true);

    // Подключаем облачную синхронизацию Supabase и подписки на обновления
    Storage.subscribeSync(renderSyncStatusUI);
    Storage.subscribe(function (ev) {
      if (!ev) return;
      if (ev.entity === 'cloud' || ev.entity === 'sync') {
        markSectionsDirty();
      } else if (ev.entity === 'task' || ev.entity === 'goal') {
        markSectionsDirty(['calendar', 'focus', 'stats']);
      } else if (ev.entity === 'habit') {
        markSectionsDirty(['habits', 'stats']);
      } else if (ev.entity === 'focus') {
        markSectionsDirty(['focus', 'stats']);
      } else if (ev.entity === 'countdown') {
        markSectionsDirty(['countdown']);
      }
      if (ev.entity === 'cloud') {
        applyRemoteCloudChanges();
      } else if (ev.entity === 'subscription') {
        markSectionsDirty(['focus', 'stats']);
        state.focus.lastGallerySig = '';
        state.focus.lastStopwatchShopSig = '';
        if (ev.payload && ev.payload.justActivated && readPendingPaymentMarker()) {
          notifySubscriptionActivatedUI();
        } else {
          renderMonetizationUI();
          renderProfileUI(Storage.getFocusData(), Storage.getSyncState());
          if (state.activeSection === 'focus') renderFocusSection();
          if (state.activeSection === 'stats') renderFocusStatistics(Storage.getFocusData());
        }
      } else if (ev.entity === 'task' || ev.entity === 'sync') {
        syncRemindersSchedule();
      }
    });
    Storage.initCloud();

    // Проверка возврата с оплаты ЮKassa (после редиректа в Web или возврата из браузера в Electron / Android)
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', function () {
        if (!document.hidden && readPendingPaymentMarker()) {
          schedulePendingPaymentChecks();
        }
      });
    }
    window.addEventListener('focus', function () {
      if (readPendingPaymentMarker()) {
        schedulePendingPaymentChecks();
      }
    });
    if (readPendingPaymentMarker()) {
      setTimeout(schedulePendingPaymentChecks, 900);
    }

    // Подключаем жест Pull-to-Refresh (свайп вниз на телефоне и drag от шапки на ПК)
    initPullToRefresh();
    initFocusPipButton();
    syncMixerUiControls();
    renderFocusRankBadge();
    renderFocusStats();
    renderMonetizationUI();
    renderProfileUI();
    renderOnboardingBanner();
    buildStopwatchDial();
    updateStopwatchDisplay();
    syncRemindersSchedule();
    hideAppSplash();

    setInterval(function () {
      if (document.hidden) return;
      if (!checkMidnightRollover() && state.activeSection === 'calendar') {
        updateNowIndicator();
      }
    }, 30000);
    setInterval(checkDueReminders, 30000);
    // Каждые 5 секунд обновляем расчётное время начала/конца в «Фокусе» (только если вкладка и раздел активны)
    setInterval(function () {
      if (!document.hidden && state.activeSection === 'focus' && state.focus.status !== 'running') {
        updateFocusSummaryBar();
      }
    }, 5000);
  }

  init();
})();
