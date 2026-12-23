// ALFA WhatsApp Bot
// Render Build Command: npm install @whiskeysockets/baileys@6.7.18 sharp
// Render Start Command: node index.js
// Environment Variables الاختيارية: OPENROUTER_KEY و OWNER_NUMBER و PAIR_PASSWORD

const fs = require('fs');
const http = require('http');
const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  downloadMediaMessage
} = require('@whiskeysockets/baileys');

let sharp = null;
try { sharp = require('sharp'); } catch (e) {}

const BOT_NAME = process.env.BOT_NAME || 'ALFA BOT';
const OWNER_NUMBER = (process.env.OWNER_NUMBER || '').replace(/[^0-9]/g, '');
const OPENROUTER_KEY = process.env.OPENROUTER_KEY || '';
const PAIR_PASSWORD = process.env.PAIR_PASSWORD || '';
const PREFIX = '.';

// صور القوائم: هنحط لينك كل صورة هنا بعد ما تبعت الصور
const PHOTOS = {
  main: '',
  download: '',
  anime: '',
  images: '',
  games: '',
  ai: '',
  settings: '',
  dev: ''
};

const SECTIONS = {
  main: {
    title: '🤖 ' + BOT_NAME,
    lines: [
      '📥 .تحميل',
      '🎌 .انمي',
      '🖼️ .صور',
      '🎮 .العاب',
      '🤖 .ذكاء',
      '⚙️ .اعدادات',
      '👨‍💻 .مطور',
      '',
      '⏰ .وقت    📅 .تاريخ',
      '😂 .نكتة   💡 .حكمة',
      '🧮 .حاسبة + العملية',
      '🌤️ .طقس + اسم المدينة'
    ]
  },
  download: {
    title: '📥 قسم التحميل',
    lines: [
      '.تيك + لينك تيك توك',
      '.يتيوب + لينك يوتيوب',
      '.انستا + لينك انستجرام',
      '.فيس + لينك فيسبوك',
      '',
      '↩️ .اوامر : رجوع للقائمة'
    ]
  },
  anime: {
    title: '🎌 قسم الأنمي',
    lines: [
      '.بحث_انمي + اسم الأنمي',
      '.حلقات + اسم الأنمي',
      '.صورة_انمي',
      '.شخصية',
      '',
      '↩️ .اوامر : رجوع للقائمة'
    ]
  },
  images: {
    title: '🖼️ قسم الصور',
    lines: [
      '.خلفية',
      '.صورة_انمي',
      '.ملصق : رد بيه على صورة',
      '.رسم + وصف الصورة',
      '',
      '↩️ .اوامر : رجوع للقائمة'
    ]
  },
  games: {
    title: '🎮 قسم الألعاب',
    lines: [
      '.صراحة',
      '.تحدي',
      '.حجر   .ورقة   .مقص',
      '.خمن : لعبة تخمين رقم',
      '.تخمين + الرقم',
      '.نرد',
      '.وجه_او_كتابة',
      '.اختر بيتزا او برجر',
      '',
      '↩️ .اوامر : رجوع للقائمة'
    ]
  },
  ai: {
    title: '🤖 قسم الذكاء الاصطناعي',
    lines: [
      '.اسأل + سؤالك',
      '.رسم + وصف الصورة',
      '.ترجمة + الكلام',
      '',
      '↩️ .اوامر : رجوع للقائمة'
    ]
  },
  settings: {
    title: '⚙️ قسم الإعدادات',
    lines: [
      '.مضاد_روابط تشغيل',
      '.مضاد_روابط ايقاف',
      '.ترحيب تشغيل',
      '.ترحيب ايقاف',
      '.منشن_الكل',
      '.قفل_الجروب',
      '.فتح_الجروب',
      '',
      '↩️ .اوامر : رجوع للقائمة'
    ]
  },
  dev: {
    title: '👨‍💻 قسم المطور',
    lines: [
      '.رقم_المطور',
      '.بينج',
      '.اذاعة + النص',
      '.طرد : رد بيه على رسالة الشخص',
      '',
      '↩️ .اوامر : رجوع للقائمة'
    ]
  }
};

const SARAHA = [
  'ايه اكتر سر مخبيه عن صحابك؟',
  'مين اخر شخص فكرت فيه قبل ما تنام؟',
  'ايه اكتر موقف محرج حصلك؟',
  'لو تقدر ترجع بالزمن هتغير ايه؟',
  'ايه اكتر حاجة بتخاف منها؟',
  'مين الشخص اللي بتثق فيه اكتر واحد؟',
  'ايه اكبر كدبة قولتها؟',
  'لو كسبت مليون جنيه هتعمل ايه اول حاجة؟',
  'ايه اكتر حاجة نفسك تحققها السنة دي؟',
  'مين الشخص اللي وحشك ومش بتكلمه؟'
];

const CHALLENGES = [
  'ابعت اخر صورة في الاستوديو عندك',
  'غير اسمك في الجروب لمدة ساعة',
  'ابعت فويس وانت بتغني',
  'اكتب اسمك وانت مغمض عينك',
  'ابعت ايموجي يوصف يومك النهاردة',
  'قول نكتة، لو محدش ضحك تعمل تحدي تاني'
];

const JOKES = [
  'مرة واحد راح للدكتور قاله كل ما اشرب شاي عيني توجعني، قاله شيل المعلقة من الكوباية.',
  'مرة نملة اتجوزت فيل، وبعد اسبوع طلبت الطلاق عشان بيخبط وهو نايم.',
  'مرة واحد اشترى ساعة ضد المية، حطها في الحوض عشان يجربها.',
  'مرة سمكة راحت للدكتور، قالها مالك؟ قالتله حاسة اني بغرق في التفكير.'
];

const WISDOM = [
  'اللي بيحاول كل يوم، هيوصل حتى لو ببطء.',
  'متستناش الوقت المناسب، ابدأ باللي معاك.',
  'غلطة النهاردة درس لبكرة.',
  'ركز في خطوتك الجاية، مش في كل الطريق.'
];

const settings = {};
const guessGames = {};
const getSettings = (jid) => settings[jid] ||= { antilink: false, welcome: true };
const delay = (ms) => new Promise(r => setTimeout(r, ms));
const logger = {
  level: 'silent',
  child: () => logger,
  trace: () => {}, debug: () => {}, info: () => {},
  warn: () => {}, error: () => {}, fatal: () => {}
};

let sock = null;
let connectionState = 'disconnected';
let pairedNumber = '';
let starting = null;

async function fetchJson(url, options) {
  try {
    const r = await fetch(url, Object.assign({ headers: { 'User-Agent': 'Mozilla/5.0' } }, options || {}));
    return await r.json();
  } catch (e) {
    return {};
  }
}

async function fetchText(url) {
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    return await r.text();
  } catch (e) {
    return '';
  }
}

function menuText(section, name) {
  const s = SECTIONS[section] || SECTIONS.main;
  let text = '╭━━━〔 *' + s.title + '* 〕━━━⬣\n';
  if (section === 'main') text += '┃ 👋 اهلا بيك يا ' + (name || 'صديقي') + '\n┃ اكتب اسم القسم عشان يفتح\n┣━━━━━━━━━━━━━━⬣\n';
  text += s.lines.map(line => line ? '┃ ' + line : '┃').join('\n');
  text += '\n╰━━━━━━━━━━━━━━⬣';
  return text;
}

async function sendMenu(current, jid, section, msg) {
  const caption = menuText(section, msg.pushName || 'صديقي');
  const photo = PHOTOS[section] || '';
  if (photo && photo.startsWith('http')) {
    await current.sendMessage(jid, { image: { url: photo }, caption }, { quoted: msg });
  } else if (photo && fs.existsSync(photo)) {
    await current.sendMessage(jid, { image: fs.readFileSync(photo), caption }, { quoted: msg });
  } else {
    await current.sendMessage(jid, { text: caption }, { quoted: msg });
  }
}

async function askAI(question) {
  if (OPENROUTER_KEY) {
    const data = await fetchJson('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + OPENROUTER_KEY
      },
      body: JSON.stringify({
        model: 'openai/gpt-4o-mini',
        messages: [
          { role: 'system', content: 'انت مساعد ذكي اسمك ALFA، رد بالعربي وبلهجة مصرية بسيطة.' },
          { role: 'user', content: question }
        ],
        max_tokens: 700
      })
    });
    const choices = data.choices || [];
    if (choices.length) return choices[0].message.content;
  }
  const text = (await fetchText('https://text.pollinations.ai/' + encodeURIComponent(question))).trim();
  return text ? text.slice(0, 3500) : 'معلش، الذكاء الاصطناعي مش بيرد دلوقتي، جرب تاني بعد شوية.';
}

async function searchAnime(q) {
  const data = await fetchJson('https://api.jikan.moe/v4/anime?q=' + encodeURIComponent(q) + '&limit=1');
  return (data.data || [])[0] || null;
}

async function handleMessage(current, msg) {
  if (!msg.message) return;
  const jid = msg.key.remoteJid;
  if (!jid || jid === 'status@broadcast') return;
  const isGroup = jid.endsWith('@g.us');
  const sender = msg.key.participant || jid;
  const senderNumber = sender.split('@')[0].split(':')[0];
  const isOwner = msg.key.fromMe || senderNumber === OWNER_NUMBER || senderNumber === pairedNumber;
  const body =
    msg.message.conversation ||
    (msg.message.extendedTextMessage && msg.message.extendedTextMessage.text) ||
    (msg.message.imageMessage && msg.message.imageMessage.caption) ||
    (msg.message.videoMessage && msg.message.videoMessage.caption) ||
    '';
  const text = body.trim();

  if (isGroup && !msg.key.fromMe && getSettings(jid).antilink && text.includes('chat.whatsapp.com')) {
    await current.sendMessage(jid, { text: '🚫 ممنوع نشر الروابط هنا' }, { quoted: msg });
    try { await current.sendMessage(jid, { delete: msg.key }); } catch (e) {}
    return;
  }

  if (!text.startsWith(PREFIX)) return;
  const parts = text.slice(PREFIX.length).trim().split(/ +/);
  const cmd = (parts.shift() || '').toLowerCase();
  const q = parts.join(' ');
  const reply = (t) => current.sendMessage(jid, { text: t }, { quoted: msg });

  const menuAliases = {
    'اوامر': 'main', 'الأوامر': 'main', 'قائمة': 'main', 'menu': 'main',
    'تحميل': 'download',
    'انمي': 'anime', 'أنمي': 'anime',
    'صور': 'images',
    'العاب': 'games', 'ألعاب': 'games',
    'ذكاء': 'ai',
    'اعدادات': 'settings', 'إعدادات': 'settings',
    'مطور': 'dev', 'المطور': 'dev'
  };
  if (menuAliases[cmd]) {
    await sendMenu(current, jid, menuAliases[cmd], msg);
    return;
  }

  switch (cmd) {
    case 'بينج': case 'ping':
      await reply('🏓 بونج! البوت شغال');
      break;

    case 'وقت':
      await reply('⏰ الوقت دلوقتي: ' + new Date().toLocaleTimeString('ar-EG', { timeZone: 'Africa/Cairo' }));
      break;

    case 'تاريخ':
      await reply('📅 تاريخ النهاردة: ' + new Date().toLocaleDateString('ar-EG', { timeZone: 'Africa/Cairo', weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }));
      break;

    case 'نكتة':
      await reply('😂 ' + JOKES[Math.floor(Math.random() * JOKES.length)]);
      break;

    case 'حكمة':
      await reply('💡 ' + WISDOM[Math.floor(Math.random() * WISDOM.length)]);
      break;

    case 'كرر':
      await reply(q || 'اكتب الكلام بعد الأمر');
      break;

    case 'حاسبة': {
      if (!q || !/^[0-9+\-*/().\s]+$/.test(q)) {
        await reply('اكتب العملية كده:\n.حاسبة 5+5*2');
        break;
      }
      const result = Function('"use strict"; return (' + q + ')')();
      await reply('🧮 ' + q + ' = ' + result);
      break;
    }

    case 'طقس': {
      if (!q) { await reply('اكتب اسم المدينة:\n.طقس القاهرة'); break; }
      const data = await fetchJson('https://wttr.in/' + encodeURIComponent(q) + '?format=j1');
      const c = (data.current_condition || [])[0];
      if (!c) { await reply('معرفتش اجيب طقس المدينة دي'); break; }
      await reply('🌤️ طقس ' + q + '\n🌡️ الحرارة: ' + c.temp_C + '°\n🥵 الإحساس: ' + c.FeelsLikeC + '°\n💧 الرطوبة: ' + c.humidity + '%');
      break;
    }

    case 'ترجمة': {
      if (!q) { await reply('اكتب الكلام بعد الأمر'); break; }
      const isArabic = /[\u0600-\u06FF]/.test(q);
      const pair = isArabic ? 'ar|en' : 'en|ar';
      const data = await fetchJson('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(q) + '&langpair=' + pair);
      const translated = data.responseData && data.responseData.translatedText;
      await reply('🌍 ' + (translated || 'معرفتش اترجم دلوقتي'));
      break;
    }

    case 'صراحة':
      await reply('🤫 *سؤال صراحة:*\n' + SARAHA[Math.floor(Math.random() * SARAHA.length)]);
      break;

    case 'تحدي':
      await reply('🔥 *تحدي:*\n' + CHALLENGES[Math.floor(Math.random() * CHALLENGES.length)]);
      break;

    case 'حجر': case 'ورقة': case 'مقص': {
      const choices = ['حجر', 'ورقة', 'مقص'];
      const bot = choices[Math.floor(Math.random() * 3)];
      let result = 'تعادل 🤝';
      if ((cmd === 'حجر' && bot === 'مقص') || (cmd === 'ورقة' && bot === 'حجر') || (cmd === 'مقص' && bot === 'ورقة')) result = 'انت كسبت 🎉';
      else if (cmd !== bot) result = 'انا كسبت 😎';
      await reply('انت اخترت: ' + cmd + '\nانا اخترت: ' + bot + '\n' + result);
      break;
    }

    case 'خمن':
      guessGames[jid] = Math.floor(Math.random() * 10) + 1;
      await reply('🎲 اخترت رقم من 1 ل 10\nخمنه كده: .تخمين 5');
      break;

    case 'تخمين': {
      const target = guessGames[jid];
      const guess = parseInt(q, 10);
      if (!target) { await reply('ابدأ اللعبة الأول بـ .خمن'); break; }
      if (!guess) { await reply('اكتب رقم بعد الأمر'); break; }
      if (guess === target) {
        delete guessGames[jid];
        await reply('🎉 صح! الرقم كان ' + target);
      } else {
        await reply(guess < target ? '⬆️ الرقم اكبر من كده' : '⬇️ الرقم اصغر من كده');
      }
      break;
    }

    case 'نرد':
      await reply('🎲 طلعلك رقم: ' + (Math.floor(Math.random() * 6) + 1));
      break;

    case 'وجه_او_كتابة': case 'عملة':
      await reply('🪙 طلعت: ' + (Math.random() < 0.5 ? 'وجه' : 'كتابة'));
      break;

    case 'اختر': {
      const options = q.split(/\s+او\s+|\|/).map(x => x.trim()).filter(Boolean);
      if (options.length < 2) { await reply('اكتب اختيارين كده:\n.اختر بيتزا او برجر'); break; }
      await reply('🤔 انا اخترت: ' + options[Math.floor(Math.random() * options.length)]);
      break;
    }

    case 'خلفية':
      await current.sendMessage(jid, {
        image: { url: 'https://picsum.photos/seed/' + Math.floor(Math.random() * 99999) + '/1080/1920' },
        caption: '🖼️ خلفية عشوائية'
      }, { quoted: msg });
      break;

    case 'صورة_انمي': {
      const data = await fetchJson('https://api.waifu.pics/sfw/waifu');
      if (data.url) await current.sendMessage(jid, { image: { url: data.url }, caption: '🎌 صورة انمي' }, { quoted: msg });
      else await reply('معرفتش اجيب صورة دلوقتي');
      break;
    }

    case 'بحث_انمي': {
      if (!q) { await reply('اكتب اسم الأنمي:\n.بحث_انمي Naruto'); break; }
      const a = await searchAnime(q);
      if (!a) { await reply('مش لاقي الأنمي ده'); break; }
      await current.sendMessage(jid, {
        image: { url: a.images.jpg.large_image_url },
        caption: '🎌 *' + a.title + '*\n⭐ التقييم: ' + (a.score || '-') + '\n📺 الحلقات: ' + (a.episodes || '-') + '\n📅 السنة: ' + (a.year || '-') + '\n\n' + (a.synopsis || '').slice(0, 700)
      }, { quoted: msg });
      break;
    }

    case 'حلقات': case 'حلقة': {
      if (!q) { await reply('اكتب اسم الأنمي:\n.حلقات Naruto'); break; }
      const a = await searchAnime(q);
      if (!a) { await reply('مش لاقي الأنمي ده'); break; }
      const data = await fetchJson('https://api.jikan.moe/v4/anime/' + a.mal_id + '/episodes');
      const eps = (data.data || []).slice(0, 10);
      if (!eps.length) { await reply('مش لاقي قائمة حلقات للأنمي ده'); break; }
      await reply('📺 *حلقات ' + a.title + '*\n\n' + eps.map(e => e.mal_id + '. ' + (e.title || 'حلقة ' + e.mal_id)).join('\n'));
      break;
    }

    case 'شخصية': {
      const data = await fetchJson('https://api.jikan.moe/v4/random/characters');
      const c = data.data;
      if (!c) { await reply('معرفتش اجيب شخصية دلوقتي'); break; }
      await current.sendMessage(jid, {
        image: { url: c.images.jpg.image_url },
        caption: '🎌 *' + c.name + '*\n\n' + (c.about || '').slice(0, 700)
      }, { quoted: msg });
      break;
    }

    case 'تيك': case 'tiktok': {
      if (!q) { await reply('ابعت لينك التيك توك بعد الأمر'); break; }
      await reply('⏳ جاري التحميل...');
      const data = await fetchJson('https://www.tikwm.com/api/?url=' + encodeURIComponent(q));
      let play = data.data && data.data.play;
      if (!play) { await reply('معرفتش احمل الفيديو ده'); break; }
      if (play.startsWith('/')) play = 'https://www.tikwm.com' + play;
      await current.sendMessage(jid, { video: { url: play }, caption: '✅ تم التحميل من غير علامة مائية' }, { quoted: msg });
      break;
    }

    case 'يتيوب': case 'ytmp3': case 'ytmp4': case 'انستا': case 'فيس':
      await reply('🚧 التحميل من هنا لسه هنربطه في الخطوة الجاية، ابعت للمطور لينك للتجربة.');
      break;

    case 'اسأل': case 'سؤال':
      if (!q) { await reply('اسألني أي حاجة بعد الأمر'); break; }
      await reply('🤖 بفكر...');
      await reply(await askAI(q));
      break;

    case 'رسم':
      if (!q) { await reply('اكتب وصف الصورة بعد الأمر'); break; }
      await current.sendMessage(jid, {
        image: { url: 'https://image.pollinations.ai/prompt/' + encodeURIComponent(q) },
        caption: '🎨 ' + q
      }, { quoted: msg });
      break;

    case 'ملصق': case 'ستيكر': {
      if (!sharp) { await reply('أمر الملصق لسه مش جاهز'); break; }
      const quoted = msg.message.extendedTextMessage && msg.message.extendedTextMessage.contextInfo && msg.message.extendedTextMessage.contextInfo.quotedMessage;
      const target = quoted ? { key: msg.key, message: quoted } : msg;
      if (!target.message.imageMessage) { await reply('رد على صورة بـ .ملصق'); break; }
      const buffer = await downloadMediaMessage(target, 'buffer', {});
      const sticker = await sharp(buffer)
        .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .webp()
        .toBuffer();
      await current.sendMessage(jid, { sticker }, { quoted: msg });
      break;
    }

    case 'مضاد_روابط': {
      if (!isGroup) { await reply('الأمر ده للجروبات بس'); break; }
      const s = getSettings(jid);
      s.antilink = q === 'تشغيل' ? true : q === 'ايقاف' ? false : !s.antilink;
      await reply('🛡️ مضاد الروابط: ' + (s.antilink ? 'شغال ✅' : 'مقفل ❌'));
      break;
    }

    case 'ترحيب': {
      if (!isGroup) { await reply('الأمر ده للجروبات بس'); break; }
      const s = getSettings(jid);
      s.welcome = q === 'تشغيل' ? true : q === 'ايقاف' ? false : !s.welcome;
      await reply('👋 الترحيب: ' + (s.welcome ? 'شغال ✅' : 'مقفل ❌'));
      break;
    }

    case 'منشن_الكل': {
      if (!isGroup) { await reply('الأمر ده للجروبات بس'); break; }
      if (!isOwner) { await reply('الأمر ده للمطور بس'); break; }
      const metadata = await current.groupMetadata(jid);
      const mentions = metadata.participants.map(p => p.id);
      const textAll = '📢 *منشن للكل*\n\n' + mentions.map(id => '@' + id.split('@')[0]).join(' ');
      await current.sendMessage(jid, { text: textAll, mentions }, { quoted: msg });
      break;
    }

    case 'قفل_الجروب':
      if (!isGroup || !isOwner) { await reply('الأمر ده للمطور في الجروبات بس'); break; }
      await current.groupSettingUpdate(jid, 'announcement');
      await reply('🔒 الجروب اتقفل، المشرفين بس اللي يبعتوا');
      break;

    case 'فتح_الجروب':
      if (!isGroup || !isOwner) { await reply('الأمر ده للمطور في الجروبات بس'); break; }
      await current.groupSettingUpdate(jid, 'not_announcement');
      await reply('🔓 الجروب اتفتح، الكل يقدر يبعت');
      break;

    case 'رقم_المطور':
      await reply('👨‍💻 مطور البوت:\nhttps://wa.me/' + (OWNER_NUMBER || pairedNumber));
      break;

    case 'اذاعة': {
      if (!isOwner) { await reply('الأمر ده للمطور بس'); break; }
      if (!q) { await reply('اكتب نص الإذاعة بعد الأمر'); break; }
      const groups = await current.groupFetchAllParticipating();
      const ids = Object.keys(groups);
      await reply('📢 جاري الإذاعة لـ ' + ids.length + ' جروب...');
      for (const id of ids) {
        try { await current.sendMessage(id, { text: '📢 ' + q }); } catch (e) {}
        await delay(1500);
      }
      await reply('✅ الإذاعة خلصت');
      break;
    }

    case 'طرد': {
      if (!isGroup || !isOwner) { await reply('الأمر ده للمطور في الجروبات بس'); break; }
      const context = msg.message.extendedTextMessage && msg.message.extendedTextMessage.contextInfo;
      const target = context && (context.participant || (context.mentionedJid || [])[0]);
      if (!target) { await reply('رد على رسالة الشخص بـ .طرد'); break; }
      await current.groupParticipantsUpdate(jid, [target], 'remove');
      await reply('🚪 تم طرد الشخص');
      break;
    }

    default:
      await reply('❌ الأمر ده مش موجود\nاكتب .اوامر عشان تشوف الأوامر');
  }
}

async function startBot(pairNumber) {
  pairNumber = pairNumber || '';
  if (connectionState === 'connected') return '';
  if (starting) {
    const code = await starting.catch(() => '');
    if (code || !pairNumber || connectionState === 'connected') return code;
  }
  if (sock && pairNumber && !sock.authState.creds.registered) {
    pairedNumber = pairNumber;
    await delay(1000);
    return await sock.requestPairingCode(pairNumber);
  }
  if (sock && !pairNumber) return '';

  starting = (async () => {
    const auth = await useMultiFileAuthState('session');
    let version;
    try { version = (await fetchLatestBaileysVersion()).version; } catch (e) {}
    connectionState = 'connecting';
    const current = makeWASocket({
      version,
      auth: auth.state,
      logger,
      printQRInTerminal: false,
      browser: ['Ubuntu', 'Chrome', '20.0.04']
    });
    sock = current;

    current.ev.on('creds.update', auth.saveCreds);

    current.ev.on('connection.update', async (u) => {
      if (u.connection === 'open') {
        connectionState = 'connected';
        pairedNumber = ((current.user && current.user.id) || '').split(':')[0].split('@')[0];
        console.log('✅ البوت اتصل بالواتساب: ' + pairedNumber);
      }
      if (u.connection === 'close') {
        const statusCode = u.lastDisconnect && u.lastDisconnect.error && u.lastDisconnect.error.output && u.lastDisconnect.error.output.statusCode;
        const registered = current.authState.creds.registered;
        if (sock === current) sock = null;
        connectionState = 'disconnected';
        console.log('الاتصال قفل، الكود: ' + statusCode);
        if (statusCode === DisconnectReason.loggedOut) {
          try { fs.rmSync('session', { recursive: true, force: true }); } catch (e) {}
          pairedNumber = '';
        } else if (registered) {
          setTimeout(() => startBot().catch(e => console.log(e)), 3000);
        }
      }
    });

    current.ev.on('group-participants.update', async (ev) => {
      try {
        if (!getSettings(ev.id).welcome || ev.action !== 'add') return;
        for (const p of ev.participants) {
          const id = p.id || p;
          await current.sendMessage(ev.id, {
            text: '👋 اهلا بيك @' + id.split('@')[0] + ' في الجروب\nاكتب .اوامر عشان تشوف أوامر البوت',
            mentions: [id]
          });
        }
      } catch (e) {}
    });

    current.ev.on('messages.upsert', async ({ messages }) => {
      for (const msg of messages) {
        try { await handleMessage(current, msg); }
        catch (e) { console.log('Message error:', e); }
      }
    });

    if (pairNumber && !current.authState.creds.registered) {
      pairedNumber = pairNumber;
      await delay(3000);
      return await current.requestPairingCode(pairNumber);
    }
    if (current.authState.creds.registered) {
      pairedNumber = ((current.user && current.user.id) || '').split(':')[0].split('@')[0];
    }
    return '';
  })();

  try {
    return await starting;
  } finally {
    starting = null;
  }
}

async function resetSession() {
  try { if (sock) await Promise.race([sock.logout(), delay(3000)]); } catch (e) {}
  try { if (sock && sock.ws) sock.ws.close(); } catch (e) {}
  sock = null;
  connectionState = 'disconnected';
  pairedNumber = '';
  try { fs.rmSync('session', { recursive: true, force: true }); } catch (e) {}
}

const PAGE = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>تنصيب البوت</title>
<style>
  body { font-family: Arial, sans-serif; background: #0b141a; color: #fff; margin: 0; padding: 20px; }
  .box { max-width: 430px; margin: 30px auto; background: #1f2c34; border-radius: 18px; padding: 24px; }
  h1 { text-align: center; margin-top: 0; }
  label { display: block; margin: 16px 0 7px; }
  input { width: 100%; box-sizing: border-box; padding: 15px; border: 0; border-radius: 10px; font-size: 18px; direction: ltr; text-align: center; }
  button { width: 100%; padding: 15px; border: 0; border-radius: 10px; font-size: 19px; font-weight: bold; cursor: pointer; margin-top: 16px; }
  .main { background: #00a884; color: #fff; }
  .reset { background: #374045; color: #fff; font-size: 15px; }
  .note { color: #aebac1; line-height: 1.8; text-align: center; }
  #status { text-align: center; margin: 14px 0; color: #53bdeb; }
  #result { display: none; text-align: center; margin-top: 20px; line-height: 2; }
  #code { font-size: 38px; font-weight: bold; letter-spacing: 3px; direction: ltr; background: #111b21; border-radius: 12px; padding: 12px; }
</style>
</head>
<body>
<div class="box">
  <h1>🤖 تنصيب البوت</h1>
  <div id="status">جاري معرفة حالة البوت...</div>
  <label>رقم الواتساب بكود الدولة</label>
  <input id="number" type="tel" placeholder="2010xxxxxxxx">
  <p class="note">اكتب الرقم من غير + ومن غير صفر في الأول<br>مثال مصر: 2010xxxxxxxx</p>
  <label>كلمة سر التنصيب لو حطيتها في Render</label>
  <input id="password" type="password" placeholder="سيبها فاضية لو محطتش">
  <button class="main" id="pairBtn" onclick="pair()">تنصيب الرقم</button>
  <div id="result">
    <div id="message"></div>
    <div id="code"></div>
    <p>افتح الواتساب وبعدين:<br>
    الإعدادات ← الأجهزة المرتبطة ← ربط جهاز<br>
    ← الربط برقم الهاتف بدلاً من ذلك<br>
    واكتب الكود اللي فوق</p>
  </div>
  <button class="reset" onclick="resetBot()">تنصيب رقم جديد / فصل البوت</button>
</div>
<script>
function setStatus() {
  fetch('/api/status').then(function(r) { return r.json(); }).then(function(data) {
    var el = document.getElementById('status');
    if (data.state === 'connected') el.textContent = '✅ البوت متصل بالواتساب: ' + data.number;
    else if (data.state === 'connecting') el.textContent = '⏳ البوت بيجهز الاتصال...';
    else el.textContent = '❌ البوت مش متصل، اكتب الرقم ودوس تنصيب الرقم';
  }).catch(function() {});
}
function pair() {
  var number = document.getElementById('number').value;
  var password = document.getElementById('password').value;
  var btn = document.getElementById('pairBtn');
  var result = document.getElementById('result');
  var message = document.getElementById('message');
  var code = document.getElementById('code');
  btn.disabled = true;
  result.style.display = 'block';
  message.textContent = '⏳ جاري تجهيز الرسالة...';
  code.textContent = '';
  fetch('/api/pair', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ number: number, password: password })
  }).then(function(r) { return r.json(); }).then(function(data) {
    btn.disabled = false;
    if (data.ok) {
      message.textContent = '✅ الرسالة اتجهزت، ده كود التنصيب:';
      code.textContent = data.code;
    } else {
      message.textContent = '❌ ' + data.message;
      code.textContent = '';
    }
    setStatus();
  }).catch(function() {
    btn.disabled = false;
    message.textContent = '❌ حصلت مشكلة، استنى شوية وجرب تاني';
  });
}
function resetBot() {
  if (!confirm('متأكد؟ البوت هيفصل وهتحتاج تنصبه من جديد')) return;
  var password = document.getElementById('password').value;
  fetch('/api/reset', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: password })
  }).then(function(r) { return r.json(); }).then(function(data) {
    alert(data.ok ? 'تم فصل البوت، تقدر تنصب رقم جديد' : data.message);
    setStatus();
  });
}
setStatus();
setInterval(setStatus, 5000);
</script>
</body>
</html>`;

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', chunk => { body += chunk; if (body.length > 100000) req.destroy(); });
    req.on('end', () => {
      try { resolve(JSON.parse(body || '{}')); }
      catch (e) { resolve({}); }
    });
  });
}

const server = http.createServer(async (req, res) => {
  const url = req.url.split('?')[0];

  if (req.method === 'GET' && url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(PAGE);
    return;
  }

  if (req.method === 'GET' && url === '/api/status') {
    sendJson(res, 200, { state: connectionState, number: pairedNumber });
    return;
  }

  if (req.method === 'POST' && url === '/api/pair') {
    const body = await readBody(req);
    if (PAIR_PASSWORD && body.password !== PAIR_PASSWORD) {
      sendJson(res, 401, { ok: false, message: 'كلمة سر التنصيب غلط' });
      return;
    }
    const number = String(body.number || '').replace(/[^0-9]/g, '');
    if (number.length < 10 || number.length > 15 || number.startsWith('0')) {
      sendJson(res, 400, { ok: false, message: 'اكتب الرقم بكود الدولة من غير + ومن غير صفر في الأول، مثال 2010xxxxxxxx' });
      return;
    }
    if (connectionState === 'connected') {
      sendJson(res, 400, { ok: false, message: 'البوت متصل أصلًا برقم ' + pairedNumber + '، لو عايز رقم جديد دوس تنصيب رقم جديد الأول' });
      return;
    }
    try {
      const code = await startBot(number);
      if (!code) {
        sendJson(res, 400, { ok: false, message: 'معرفتش اجهز الكود، استنى 10 ثواني ودوس تنصيب الرقم تاني' });
        return;
      }
      sendJson(res, 200, { ok: true, code: code.match(/.{1,4}/g).join('-') });
    } catch (e) {
      console.log('Pair error:', e);
      sendJson(res, 500, { ok: false, message: 'معرفتش اجهز الكود، اتأكد من الرقم واستنى شوية وجرب تاني' });
    }
    return;
  }

  if (req.method === 'POST' && url === '/api/reset') {
    const body = await readBody(req);
    if (PAIR_PASSWORD && body.password !== PAIR_PASSWORD) {
      sendJson(res, 401, { ok: false, message: 'كلمة سر التنصيب غلط' });
      return;
    }
    await resetSession();
    sendJson(res, 200, { ok: true });
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not found');
});

const PORT = process.env.PORT || 10000;
server.listen(PORT, () => console.log('✅ صفحة تنصيب البوت اشتغلت على بورت ' + PORT));

if (fs.existsSync('session/creds.json')) {
  startBot().catch(e => console.log('Start error:', e));
}
