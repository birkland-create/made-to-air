/* Made to Air — builder.
   Plain JavaScript, no build step. Runs in Safari (iPhone/Mac), Chrome, Firefox, Edge.
   Choices are kept in this browser (localStorage) so a refresh doesn't lose work.
   Photos, video and audio stay on the device for now; uploading to storage comes next.

   Flow: Start → Pre-production (strategy, direction, story/idea, storyboard)
         → Production (logo, locations, on camera) → Post-production (music, voiceover, versions)
         → Pay → Final check → Generate → Done.

   How ideas are matched: every idea carries tags (tones, a world level from real to fantasy,
   a humor level from straight to silly). Each one is scored against the guest's Direction
   (tone, world, humor), sensitive businesses never see edgy ideas, ideas already claimed in
   the guest's market are removed, and the guest's own wish becomes the first idea.
   The business, message, insight and call to action are written into every script.
   LATER: an AI writer replaces the templates, using the same inputs and the same rules.

   Exclusivity: when a spot is generated, its concept is recorded against the guest's market
   and never offered there again. In this version claims live in this browser plus a demo list
   in config.js; the live version keeps them in a shared database (see README).

   LATER (agency version): the Strategy step gets deeper insight fields. */
(function () {
  'use strict';

  var CFG = window.MTA_CONFIG || { testMode: true, paymentLinks: {}, claimed: [] };
  var KEY = 'mta.v5', CLAIMS_KEY = 'mta.claims';
  var WPS = 2.0; // spoken words per second for timing estimates

  var PACKAGES = {
    screentest: { name: 'Screen Test', price: 99, installment: null, rounds: 1, rewrites: 1, length: 30,
      formats: ['One version, TV or social'] },
    onair: { name: 'On-Air', price: 795, installment: 198.75, rounds: 2, rewrites: 3, length: 30,
      formats: ['TV :30', 'TV :15', 'Vertical for TikTok, Reels and Shorts', 'Square for Facebook and Instagram', 'Widescreen for YouTube', 'Spanish version', 'Audio-only for radio and streaming'] },
    directors: { name: "Director's Cut", price: 1495, installment: 373.75, rounds: 3, rewrites: 99, length: 30,
      formats: ['TV :30', 'TV :15', 'Vertical for TikTok, Reels and Shorts', 'Square for Facebook and Instagram', 'Widescreen for YouTube', 'Spanish version', 'Audio-only for radio and streaming'] }
  };
  var ROUTES = { prime: 'Prime Time', premiere: 'Premiere' };
  var RUNS = [['tv', 'TV and YouTube'], ['social', 'Social: Reels, TikTok, Shorts'], ['both', 'Both · +$49']];
  // Every package makes the spot for TV or for social. The other one is a +$49 add-on (otherFormatPrice in config.js).
  var TVSET = [['tv30', 'TV :30'], ['tv15', 'TV :15'], ['yt', 'YouTube, widescreen 16:9'], ['radio', 'Audio-only for radio and streaming']];
  var SOCSET = [['vert', 'Vertical for Reels, TikTok and Shorts'], ['square', 'Square for Facebook and Instagram']];
  var FORMATS = TVSET.concat(SOCSET);

  var FLOW = ['start', 'strategy', 'direction', 'creative', 'logo', 'board', 'locations', 'camera', 'music', 'voiceover', 'sound', 'versions', 'roughcut', 'pay', 'final', 'done'];
  var PHASES = {
    pre:  { name: 'Pre-production', ids: ['strategy', 'direction', 'creative', 'logo', 'board'] },
    prod: { name: 'Production', ids: ['locations'], labels: ['Shots & lines'] },
    post: { name: 'Post-production', ids: ['music', 'voiceover', 'sound', 'versions'], labels: ['Music', 'Voiceover', 'Versions'] }
  };
  function preLabels() { return prem() ? ['Strategy', 'Direction', 'Big idea', 'Logo', 'Storyboard'] : ['Basics', 'Story & script', 'Logo', 'Storyboard']; }
  function postIds() { return prem() ? ['music', 'voiceover', 'versions', 'roughcut'] : ['sound', 'versions', 'roughcut']; }
  function postLabels() { return prem() ? ['Music', 'Voiceover', 'Versions', 'Rough cut'] : ['Music & voice', 'Versions', 'Rough cut']; }
  function sndStep(w) { return prem() ? w : 'sound'; }
  function preIds() { return prem() ? ['strategy', 'direction', 'creative', 'logo', 'board'] : ['strategy', 'creative', 'logo', 'board']; }
  function flow() { return prem() ? FLOW.filter(function (x) { return ['sound', 'camera'].indexOf(x) < 0; }) : FLOW.filter(function (x) { return ['direction', 'music', 'voiceover', 'camera'].indexOf(x) < 0; }); }
  function phaseOf(step) { for (var k in PHASES) if (PHASES[k].ids.indexOf(step) > -1) return k; return 'final'; }

  var GOALS = [['calls', 'Get more calls'], ['visits', 'Get more visits'], ['offer', 'Promote an offer'], ['trust', 'Build trust'], ['new', 'Announce something new'], ['other', 'Other']];
  var AUDIENCES = ['Homeowners', 'Families', 'Seniors', 'Young adults', 'Other businesses', 'Everyone nearby', 'Other'];
  var FEELINGS = ['Relieved', 'Excited', 'Confident', 'Amused', 'Inspired', 'Cared for', 'Other'];
  var TONES = ['Heartfelt', 'Funny', 'Inspiring', 'Bold', 'Calm', 'Other'];
  var ACTIONS = ['Call us', 'Visit our website', 'Stop by', 'Book online', 'Other'];
  var MUSTS = ['Our team', 'The owner', 'Our vehicles', 'Our building', 'A happy customer', 'Our pet', 'A local landmark', 'Other'];
  var WORLD = ['Real world', 'A little heightened', 'Movie magic', 'Stylized', 'Total fantasy'];
  var HUMOR = ['Straight', 'A light touch', 'Playful', 'Funny', 'Laugh-out-loud'];
  var CTA_FIELD = {
    'Call us': ['Your phone number', '(931) 555-0142', 'tel'],
    'Visit our website': ['Your website address', 'www.hollowcreekhvac.com', 'url'],
    'Stop by': ['Your street address', '123 Main St, Columbia, TN', 'text'],
    'Book online': ['Your booking link', 'hollowcreekhvac.com/book', 'url'],
    'Other': ['Exactly what viewers should do', 'Text HEAT to 55555', 'text']
  };
  var VOICES = [['warm', 'Warm', 'Friendly neighbor, unhurried', 0.95, 0.95], ['deep', 'Deep', 'Classic announcer', 0.6, 0.9], ['bright', 'Bright', 'Upbeat and energetic', 1.25, 1.08], ['southern', 'Southern', 'Warm Middle Tennessee drawl', 1, 0.85]];
  var MUSIC = [
    ['acoustic', 'Warm acoustic', 'Guitar and soft percussion', ['Heartfelt', 'Calm']],
    ['pop', 'Upbeat pop', 'Bright, bouncy, feel-good', ['Funny', 'Bold']],
    ['cinematic', 'Big cinematic', 'Swelling strings and drums', ['Inspiring', 'Bold']],
    ['piano', 'Gentle piano', 'Simple, warm, reassuring', ['Heartfelt', 'Calm']],
    ['retro', 'Retro synth', '80s energy, a little cheeky', ['Funny']],
    ['country', 'Front-porch country', 'Boom-chick bass, hometown feel', ['Heartfelt', 'Funny']]
  ];

  // Prime Time stories: [title, pitch, humor 0-4]. All real world.
  var STORIES = {
    calls: [['The Coldest Night', 'Something breaks at the worst moment. Headlights pull in. By morning, everything is right again.', 0], ['The Standoff', 'A small household war ends the day {biz} shows up and fixes the real problem.', 3], ['Every Driveway', 'The same truck in every driveway on the street. The neighbors already chose.', 2], ['Before the Coffee Brews', 'A call at 7:00. {biz} is at the door before the coffee is ready.', 1], ['The Fridge Note', 'A family leaves one sticky note on the fridge: "Call {biz}." Nobody argues.', 2], ['Saved the Weekend', 'The big family weekend is about to fall apart. One call saves it.', 1]],
    visits: [['Worth the Drive', 'People cross town for this. Here\'s what they find when they walk through our door.', 1], ['Regulars', 'Meet the folks who come back every week, and find out why.', 1], ['First Visit', 'A first-timer walks in nervous and walks out a regular.', 2], ['The Open Door', 'The lights come on, the door opens, and the neighborhood comes in.', 0], ['You Have to See It', 'Some things you can\'t explain. You just have to come see them.', 2], ['Line Out the Door', 'There\'s a line out the door. Everyone in it has a reason.', 3]],
    offer: [['Countdown', 'The clock is ticking on a deal this good. Here\'s why people are already lining up.', 2], ['Too Good to Be True', 'A skeptic keeps looking for the catch. There isn\'t one.', 3], ['The Tip-Off', 'One neighbor whispers the deal to another, and it spreads down the block.', 2], ['Price Tag Reveal', 'Everyone guesses the price. Everyone guesses too high.', 3], ['The Smart Shopper', 'She compared everyone in town. Here\'s where she ended up.', 1], ['Last Call', 'The offer ends soon. The town is not about to miss it.', 1]],
    trust: [['Years of Yes', 'The faces, the handshakes and the promise that built {biz}.', 0], ['The Long Way', 'Small moments that show we do it right, even when nobody is watching.', 0], ['Ask Around', 'Real customers, one line each, telling you what we\'re like.', 1], ['Our Name on It', 'Why the owner still puts their own name on every job.', 0], ['Second Generation', 'The kids of our first customers are calling us now.', 1], ['The Promise', 'One simple promise, kept every single time.', 0]],
    'new': [['Big Reveal', 'The doors open on something new. Here\'s what changes for you.', 1], ['Before and After', 'Life before, life after. The difference is {biz}.', 2], ['First in Line', 'Meet the first customers to try it and see their reactions.', 2], ['Sneak Peek', 'A behind-the-scenes look at what we\'ve been building.', 1], ['You Asked, We Built It', 'Customers asked for it. Here it is.', 1], ['Grand Opening', 'Ribbon, scissors, and a whole town invited.', 2]],
    other: [['A Day With Us', 'From first light to closing time, see what makes {biz} different.', 1], ['The Problem Solver', 'One problem, one call, one happy ending.', 2], ['Ask Around', 'Real customers, one line each, telling you what we\'re like.', 1], ['Our Name on It', 'Why the owner still puts their own name on every job.', 0], ['Before and After', 'Life before, life after. The difference is {biz}.', 2], ['The Promise', 'One simple promise, kept every single time.', 0]]
  };
  // Premiere ideas: [title, pitch, tones, edgy, world 0-4, humor 0-4]
  var IDEAS = [
    ['One Take Wonder', 'A single, unbroken camera move glides through {biz}: every face, every detail, one take.', ['Inspiring', 'Bold', 'Calm'], false, 0, 1],
    ['The Founder\'s Story', 'Old photos melt into today. How {biz} started, and why it still matters.', ['Heartfelt', 'Inspiring'], false, 0, 0],
    ['Hidden Camera', 'Real customers, real reactions, caught on camera when {biz} surprises them.', ['Funny', 'Heartfelt'], false, 0, 3],
    ['Play-by-Play', 'Two sportscasters call an ordinary day at {biz} like it\'s the championship game.', ['Funny', 'Bold'], false, 1, 4],
    ['Slow-Motion Epic', 'Everyday work at {biz}, shot like a blockbuster in glorious slow motion.', ['Inspiring', 'Bold', 'Funny'], false, 1, 2],
    ['Nature Documentary', 'A hushed narrator observes the rare, happy {biz} customer in its natural habitat.', ['Funny', 'Calm'], false, 1, 3],
    ['Movie Trailer', '"In a world..." An epic trailer voice tells the story of {biz}.', ['Funny', 'Bold', 'Inspiring'], false, 2, 3],
    ['Tiny Town', 'Your whole town as a miniature model, and {biz} is the busiest little shop in it.', ['Heartfelt', 'Funny', 'Calm'], false, 2, 2],
    ['1980s Infomercial', 'Big hair, bigger promises and a hotline that actually delivers.', ['Funny', 'Bold'], false, 2, 4],
    ['Showdown at High Noon', 'A dusty western standoff: the problem on one side, {biz} on the other. Only one walks away.', ['Funny', 'Bold'], false, 2, 3],
    ['Mission Control', 'Countdown, liftoff, problem solved. {biz} runs every job like a space launch.', ['Inspiring', 'Bold'], false, 2, 2],
    ['Painted Moments', 'Soft watercolor scenes of the people {biz} has helped, one brushstroke at a time.', ['Heartfelt', 'Calm', 'Inspiring'], false, 3, 0],
    ['Claymation Town', 'A handmade clay neighborhood where {biz} quietly makes everyone\'s day better.', ['Heartfelt', 'Calm', 'Funny'], false, 3, 2],
    ['The Storybook', 'A bedtime-story page turns, and {biz} is the hero of the town.', ['Heartfelt', 'Calm', 'Inspiring'], false, 3, 1],
    ['Time Travelers Agree', 'Customers from 1955 and 2099 meet in the middle and agree on one thing: {biz}.', ['Funny', 'Inspiring'], false, 3, 3],
    ['An Original Hero', 'An ordinary day. A call for help. A brand-new hero in a {biz} uniform.', ['Inspiring', 'Bold'], false, 3, 2],
    ['Underwater Kingdom', 'A calm, glowing world under the sea, where {biz} keeps everything flowing.', ['Calm', 'Heartfelt'], false, 4, 1],
    ['Prehistoric Problem', 'A T. rex keeps knocking the neighborhood over until {biz} shows up with the fix.', ['Funny', 'Bold'], false, 4, 4],
    ['Zombie Rescue', 'The neighborhood is overrun, but {biz} keeps the lights on and the snacks stocked.', ['Funny', 'Bold'], true, 4, 4]
  ];
  var DARK = /zombie|apocalyp|horror|blood|gore|monster|ghost|haunt|death|dead|corpse|skull|kill|murder|war\b|explosion|explode|scary|creepy|demon|devil|slasher|vampire/i;
  var SENSITIVE = /funeral|hospice|cemetery|memorial|mortuary|hospital|clinic|medical|health|dental|dentist|doctor|pediatric|church|ministry|school|daycare|child|bank|credit union|insurance|law|attorney|legal|government|county|city of|police|fire dept|senior living|nursing/i;
  var FAMOUS = /star wars|marvel|disney|pixar|pok[eé]mon|mario|batman|superman|spider-?man|harry potter|barbie|jurassic|godzilla|taylor swift|beyonc|elvis|dolly parton|mickey|nfl|nba|super bowl|olympic/i;
  var VAGUE_CTA = /^(our |the |my )?(website|web site|site|phone|phone number|number|address|link|url|call us|book online|tbd|n\/?a|none)\.?$/i;

  // ---------- state ----------
  function blank() {
    return {
      step: 'start', route: 'prime', pkg: 'onair',
      business: '', industry: '', market: '',
      audience: [], audienceOther: '', insight: '', goal: '', goalOther: '',
      message: '', feeling: 'Relieved', feelingOther: '', action: 'Call us', actionOther: '', ctaDetail: '',
      tone: '', toneOther: '', world: 0, humor: 1, wish: '', musts: [], mustsOther: '', dirDone: false,
      page: 0, story: -1, idea: '', script: 0, scriptText: '', scriptText15: '', seen: '', selected: false, ai: null, aiScripts: {}, rewritesUsed: 0, rewriteHist: [], rewriteNote: '', email: '', boardImg: null, redraws: 0,
      locks: {}, board: null,
      colors: ['#1F3B5C', '#E07A2E', '#F4EFE6'], logoDone: false,
      shotsDone: {}, takes: {}, extras: 0,
      runs: '', releaseChecked: false, releaseName: '', releaseDate: '',
      music: '', voice: '', voiceSecs: 0,
      tOpen: '', tLine: '', tCta: '', tFine: '', logoSpot: 'end',
      lead: 'tv', payPlan: 'full', order: null, confirm: {}, generated: false, prevStep: 'start'
    };
  }
  var S = load();
  var media = { logo: null, shots: {}, extras: [], takes: {}, voice: null, warn: '' }; // this visit only
  var UI = { thinking: null, exhausted: false, switchOpen: false, editScript: false, scriptsLoading: null, rewriting: '' };

  function load() {
    try { var raw = localStorage.getItem(KEY); if (raw) return Object.assign(blank(), JSON.parse(raw)); } catch (e) {}
    return blank();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} if (S.saveToken) remoteSoon(); }

  // ---------- saved progress (email link) ----------
  // Once a guest gives their email, progress is also saved on the server every few seconds after a change,
  // and their link (?resume=<code>) brings it back on any device.
  var remoteT = null;
  function savePost(body) {
    return fetch(CFG.saveEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d && d.error || 'http'); return d; }); });
  }
  function remoteSoon() {
    if (!CFG.saveEndpoint || !window.fetch) return;
    clearTimeout(remoteT);
    remoteT = setTimeout(function () { savePost({ action: 'save', token: S.saveToken, state: S }).catch(function () {}); }, 3000);
  }
  // ---------- footage stays on the device ----------
  // Clips, takes, logo and jingle never leave the guest's phone or computer. They're kept in the browser's own
  // storage (IndexedDB) so a refresh doesn't lose them. Nothing is uploaded to us.
  var IDB = null;
  function idb() {
    if (IDB) return IDB;
    IDB = new Promise(function (ok, no) {
      if (!window.indexedDB) return no(new Error('none'));
      var r = indexedDB.open('mta-media', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('files'); };
      r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); };
    });
    return IDB;
  }
  function upFile(slot, file) {
    if (!file) return;
    idb().then(function (db) { var tx = db.transaction('files', 'readwrite'); tx.objectStore('files').put(file, slot); }).catch(function () {});
  }
  function clearLocalMedia() { idb().then(function (db) { db.transaction('files', 'readwrite').objectStore('files').clear(); }).catch(function () {}); }
  function restoreMedia() {
    idb().then(function (db) {
      var st = db.transaction('files', 'readonly').objectStore('files'), req = st.openCursor();
      req.onsuccess = function () {
        var c = req.result; if (!c) return render();
        var k = String(c.key), f = c.value, m = k.match(/^(shotv|shot|line)-(\d+)$/);
        if (m && m[1] === 'shot') { var it = { kind: isVideo(f) ? 'video' : 'photo', file: f }; media.shots[m[2]] = it; if (it.kind === 'photo') thumb(f, 240, function (u) { it.thumb = u; render(); }); }
        else if (m && m[1] === 'shotv') { media.shotsV = media.shotsV || {}; media.shotsV[m[2]] = { kind: isVideo(f) ? 'video' : 'photo', file: f }; }
        else if (m && m[1] === 'line') media.takes[m[2]] = f;
        else if (k === 'logo') thumb(f, 160, function (u) { media.logo = u; render(); });
        else if (k === 'jingle') media.jingle = f;
        c.continue();
      };
    }).catch(function () {});
  }
  function validEmail(e) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(e || '').trim()); }
  function startSave(quiet) {
    if (!CFG.saveEndpoint || S.saveToken || UI.saving) return Promise.resolve(!!S.saveToken);
    if (!validEmail(S.email)) { if (!quiet) toast('Add your email so we know where to send it.', '!'); return Promise.resolve(false); }
    UI.saving = true; if (!quiet) render();
    return savePost({ action: 'save', email: S.email.trim(), state: S }).then(function (d) {
      UI.saving = false; S.saveToken = d.token; save(); render();
      if (!quiet) toast('Saved. Check your email for your link.');
      var c = concept(); if (c && S.aiScripts && S.aiScripts[c[0]]) mailScripts(c);
      return true;
    }).catch(function () { UI.saving = false; render(); if (!quiet) toast('Couldn\'t save just now. Try again in a moment.', '!'); return false; });
  }
  function mailOnce(key, kind, text) {
    if (!S.saveToken || !CFG.saveEndpoint) return;
    S.mailed = S.mailed || {}; if (S.mailed[key]) return;
    S.mailed[key] = true; save();
    savePost({ action: 'mail', token: S.saveToken, kind: kind, text: text }).catch(function () { S.mailed[key] = false; save(); });
  }
  function mailScripts(c) {
    var list = scripts(c); if (!list.length) return;
    mailOnce('s|' + c[0], 'scripts', 'Here are your three scripts for "' + c[0] + '".\n' + c[1] + '\n\n' + list.map(function (x, i) {
      return '============================\nSCRIPT ' + (i + 1) + ' · ' + x[0].toUpperCase() + '\n============================\n\n:30\n\n' + x[1] + '\n\n:15\n\n' + x[2];
    }).join('\n\n') + '\n\nNothing is final. Open your link to choose one, edit any word or ask for a tweak.');
  }
  function mailBoard(c, url) {
    var abs = /^https?:/.test(url) ? url : location.origin + location.pathname.replace(/[^\/]*$/, '') + url.replace(/^\//, '');
    mailOnce('b|' + c[0] + '|' + url, 'board', 'Your storyboard for "' + c[0] + '" is sketched.\n\nSee all six frames:\n' + abs + '\n\n' +
      (S.board || []).map(function (f, i) { return (i + 1) + '. ' + f.a + (f.v ? '\n   "' + f.v + '"' : ''); }).join('\n'));
  }
  function saveCard(forFootage) {
    if (!CFG.saveEndpoint) return '';
    if (forFootage) return '<p class="small" style="margin:0">Your footage stays on this device. Nothing is uploaded to us.</p>';
    if (S.saveToken) return '<div class="card save-card done"><span class="label">SAVED ✓</span><span class="small">We\'ll email your scripts to <b>' + esc(S.email) + '</b> as soon as they\'re written, and your storyboard when it\'s sketched. Your link picks up right where you left off, on any device.</span></div>';
    return '<div class="card save-card"><span class="label">WHILE YOU WAIT · SAVE YOUR PROGRESS</span><b>We\'ll email you your scripts and storyboard when they\'re in.</b>' +
      '<span class="small">Plus a link to pick up right where you left off, on any phone or computer.</span>' +
      '<label class="field">Your email<input type="email" data-in="email" value="' + esc(S.email) + '" placeholder="you@yourbusiness.com" autocomplete="email" inputmode="email"></label>' +
      '<button class="btn" data-a="saveProgress"' + (UI.saving ? ' disabled' : '') + '>' + (UI.saving ? 'Saving…' : 'Email me my scripts') + '</button></div>';
  }

  // ---------- helpers ----------
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { return '$' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
  function biz() { return S.business.trim() || 'your business'; }
  function msg() { return S.message.trim().replace(/[.!]+$/, '') || 'Licensed, local and upfront'; }
  function fill(t) { return t.replace(/\{biz\}/g, biz()); }
  function val(f) { return S[f] === 'Other' || S[f] === 'other' ? (S[f + 'Other'].trim() || 'Other') : S[f]; }
  function tone() { return val('tone') || 'Any'; }
  function feeling() { return (val('feeling') || (prem() ? '' : 'good')).toLowerCase(); }
  function audienceText() { return S.audience.map(function (a) { return a === 'Other' ? (S.audienceOther.trim() || 'Other') : a; }).join(' & ') || 'everyone nearby'; }
  function marketKey(m) { return String(m || '').toLowerCase().split(',')[0].trim().replace(/\s+[a-z]{2}\.?$/, '').replace(/[^a-z0-9]/g, ''); } // "Columbia, TN" and "Columbia Tn" match
  function marketName() { return S.market.trim().split(',')[0] || 'your market'; }
  function pkg() { return PACKAGES[S.pkg]; }
  function prem() { return S.route === 'premiere'; }
  function idx() { return flow().indexOf(S.step); }
  function rounds() { var r = pkg().rounds; return r + ' revision round' + (r > 1 ? 's' : ''); }
  function routeChip() { return ROUTES[S.route].toUpperCase() + ' · ' + pkg().name.toUpperCase(); }
  function pressed(b) { return ' aria-pressed="' + (b ? 'true' : 'false') + '"'; }
  function cls() { return 'screen' + (prem() ? ' premiere' : ''); }
  function words(t) { return (String(t || '').trim().match(/\S+/g) || []).length; }
  function secs(t) { return Math.max(1, Math.round(words(t) / WPS)); }
  function ctaLine() {
    var d = S.ctaDetail.trim(), a = S.action;
    if (a === 'Call us') return 'Call ' + (d || 'today') + '.';
    if (a === 'Visit our website') return 'Visit ' + (d || 'our website') + '.';
    if (a === 'Stop by') return 'Stop by ' + (d || 'today') + '.';
    if (a === 'Book online') return 'Book online at ' + (d || 'our website') + '.';
    return (S.actionOther.trim() || 'Get in touch') + (d ? ': ' + d : '') + '.';
  }
  function strategyKey() { return [S.goal, S.goalOther, prem() ? S.tone : '', S.toneOther, S.world, prem() ? S.humor : '', S.wish, S.audience.join(), S.feeling, S.industry, S.business, S.market, S.message].join('|'); }

  var MAX_BYTES = 250 * 1024 * 1024;
  function thumb(file, size, done) {
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () {
      try {
        var r = Math.min(1, size / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * r)); c.height = Math.max(1, Math.round(img.height * r));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        done(c.toDataURL('image/jpeg', 0.8));
      } catch (e) { done(''); }
      URL.revokeObjectURL(url);
    };
    img.onerror = function () { URL.revokeObjectURL(url); done(''); };
    img.src = url;
  }
  // How long is an uploaded clip? Long-but-fine clips get a kind note; very long ones are sent back.
  function clipSecs(file, cb) {
    var done = false, u = URL.createObjectURL(file), v = document.createElement('video');
    function fin(d) { if (done) return; done = true; URL.revokeObjectURL(u); cb(d); }
    v.preload = 'metadata'; v.muted = true; v.setAttribute('playsinline', '');
    v.onloadedmetadata = function () { fin(isFinite(v.duration) ? Math.round(v.duration) : 0); };
    v.onerror = function () { fin(0); }; setTimeout(function () { fin(0); }, 5000); v.src = u;
  }
  function fmtDur(d) { return d >= 60 ? Math.floor(d / 60) + ' min ' + (d % 60) + ' sec' : d + ' seconds'; }
  function tooLongMsg(d) { return 'This clip' + (d ? ' runs ' + fmtDur(d) + ', which is' : ' is') + ' too long to send. Trim it to the good part in your phone\'s photo app (tap Edit, then drag the ends) and add it again, or film it again here.'; }
  function clipCheck(file, cb) {
    if (!isVideo(file)) return cb(file.size > MAX_BYTES ? { ok: false, msg: 'That file is too big to send. Try a smaller photo.' } : { ok: true });
    if (file.size > MAX_BYTES) return cb({ ok: false, msg: tooLongMsg(0) });
    clipSecs(file, function (d) {
      if (d > 60) return cb({ ok: false, msg: tooLongMsg(d) });
      if (d > 15) return cb({ ok: true, d: d, note: 'This one runs ' + d + ' seconds, so it looks like it ran long. If there\'s empty space at the start or end, don\'t worry. We\'ll trim it.' });
      cb({ ok: true, d: d });
    });
  }
  function isVideo(f) { return (f.type || '').indexOf('video') === 0 || /\.(mov|mp4|m4v|webm)$/i.test(f.name || ''); }

  // ---------- exclusivity ----------
  function claims() {
    var list = (CFG.claimed || []).map(function (c) { return { c: c.concept, m: marketKey(c.market) }; });
    try { list = list.concat(JSON.parse(localStorage.getItem(CLAIMS_KEY) || '[]')); } catch (e) {}
    return list;
  }
  function taken(title) { var m = marketKey(S.market); return !!m && claims().some(function (c) { return c.m === m && c.c === title; }); }
  function claim(title, logline) {
    try { var l = JSON.parse(localStorage.getItem(CLAIMS_KEY) || '[]'); l.push({ c: title, m: marketKey(S.market), at: Date.now() }); localStorage.setItem(CLAIMS_KEY, JSON.stringify(l)); } catch (e) {}
    // Also record it on the server, so the AI won't write this idea for anyone else in this market.
    if (CFG.claimEndpoint && window.fetch) fetch(CFG.claimEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ market: S.market, title: title, logline: logline || '', industry: S.industry, order: (S.order && S.order.id) || '' }) }).catch(function () {});
  }

  // ---------- navigation ----------
  function go(step, fromHistory) {
    rcStop();
    if (step === 'faq' && S.step !== 'faq') S.prevStep = S.step;
    if (step === 'direction') S.dirDone = S.dirDone; // visiting is fine; dirDone set when they press Next there
    S.step = step; UI.exhausted = false; UI.editScript = false; save(); render(); window.scrollTo(0, 0);
    if (!fromHistory) { try { history.pushState({ step: step }, '', '#' + step); } catch (e) {} }
  }
  var WRAPS = { board: ['pre', 'locations'], locations: ['prod', 'music'], roughcut: ['post', 'pay'] };
  function wrapNext(w) { return w[1] === 'music' ? sndStep('music') : w[1]; }
  function next() {
    if (S.step === 'direction' || (S.step === 'strategy' && !prem())) S.dirDone = true;
    if (gated()) { render(); return toast(gapText(), '!'); }
    var w = WRAPS[S.step], F = flow();
    if (w && !S.order) { showWrap(w[0], wrapNext(w)); return; }
    if (S.order && F.indexOf(S.step) < F.indexOf('pay')) return go('final');
    go(F[Math.min(idx() + 1, F.length - 1)]);
  }
  function back() { if (S.step === 'faq') return go(S.prevStep || 'start'); var F = flow(); go(F[Math.max(idx() - 1, 0)]); }
  window.addEventListener('popstate', function (e) {
    var st = (e.state && e.state.step) || (location.hash || '').slice(1) || 'start';
    if (flow().indexOf(st) > -1 || st === 'faq') go(st, true);
  });

  // ---------- inputs needed before ideas ----------
  function strategyGaps() {
    var g = [];
    if (!S.business.trim()) g.push('Business name');
    if (!S.industry.trim()) g.push('What you do');
    if (!S.market.trim()) g.push(prem() ? 'Your market' : 'Your town');
    if (!S.audience.length) g.push('Who it\'s for');
    if (!S.goal) g.push('The goal');
    if (!S.runs) g.push('Where it will run');
    if (!S.message.trim()) g.push(prem() ? 'Your message' : 'What makes you different');
    return g;
  }
  function directionGaps() { var g = []; if (prem() && !S.tone) g.push('Tone'); if (prem() && !S.dirDone) g.push('Your direction'); return g; }
  function dirStep() { return prem() ? 'direction' : 'strategy'; }

  // ---------- matching ----------
  function sensitiveBiz() { return SENSITIVE.test(S.industry + ' ' + S.business); }
  function gentle() { return S.tone === 'Heartfelt' || S.tone === 'Calm'; }
  // ---------- developing the guest's own idea ----------
  // Their idea becomes the seed: we find the star of it (a name, or the thing they mention),
  // then build two full concepts around it, picked to fit their humor and world settings.
  function wishHero() {
    var w = S.wish.trim(); if (!w) return '';
    var bizWords = S.business.toLowerCase().split(/\W+/);
    var caps = (w.match(/\b[A-Z][a-z]+(?:\s[A-Z][a-z]+)?/g) || []).filter(function (x, i) {
      var first = w.indexOf(x) === 0, lower = x.toLowerCase();
      return !first && bizWords.indexOf(lower.split(' ')[0]) < 0 && ['I', 'We', 'Our', 'The', 'And'].indexOf(x) < 0;
    });
    if (caps.length) return caps[0];
    var m = w.match(/\b(?:our|my|a|an|the)\s+((?:[a-z]+\s){0,2}[a-z]+)/i);
    if (m) return 'the ' + m[1].replace(/\b(who|that|which|is|are|was|rides|has|does)\b.*$/i, '').trim();
    return w.split(/\s+/).slice(0, 3).join(' ');
  }
  function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  var FEEL = { Relieved: 'peace of mind', Excited: 'something to get excited about', Confident: 'total confidence', Amused: 'a reason to smile', Inspired: 'a little inspiration', 'Cared for': 'the care they deserve' };
  function feelPhrase() { return FEEL[S.feeling] || (S.feelingOther.trim() ? 'to feel ' + S.feelingOther.trim().toLowerCase() : 'peace of mind'); }
  var MUST_LINE = { 'Our team': 'Our team treats every job like it\'s for family.', 'The owner': 'The owner still answers the phone.', 'Our vehicles': 'Look for our trucks all over ' + '{market}' + '.', 'Our building': 'Come see us in person.', 'A happy customer': 'Just ask our customers.', 'Our pet': 'And yes, the whole crew comes along.', 'A local landmark': 'Proud to call {market} home.' };
  function mustText() { return S.musts.map(function (m) { return m === 'Other' ? S.mustsOther.trim() : m; }).filter(Boolean).join(', '); }
  function mustLine() { return S.musts.map(function (m) { return m === 'Other' ? '' : (MUST_LINE[m] || ''); }).filter(Boolean).slice(0, 2).join(' ').replace(/\{market\}/g, marketName()); }
  function problem() {
    var i = S.insight.trim().replace(/[.!]+$/, '');
    if (!i) return 'the moment something goes wrong';
    if (/^not\s+being\s+/i.test(i)) return 'nobody wants to be ' + i.replace(/^not\s+being\s+/i, '');
    if (/^not\s+/i.test(i)) return 'nobody wants ' + i.replace(/^not\s+/i, '');
    return i.charAt(0).toLowerCase() + i.slice(1);
  }
  var ANGLES = {
    eyes: function (h) { return [cap(h.replace(/^the /, '')) + '\'s Point of View', 'The whole spot told through ' + h + '\'s eyes. We ride along on real jobs, meet ' + audienceText().toLowerCase() + ' at their worst moment, and watch ' + biz() + ' make it right. ' + cap(h) + ' gets the last look into the camera.']; },
    day: function (h) { return ['A Day with ' + cap(h.replace(/^the /, '')), 'Sunrise to midnight, we follow ' + h + ' through a full day at ' + biz() + '. Quick cuts of every job, every customer, every small win, ending on your message.']; },
    gag: function (h) { return [cap(h.replace(/^the /, '')) + ', Every Time', 'A running gag: ' + h + ' keeps popping up in every scene, a little bigger each time, until the end card, where ' + h + ' finally steals the show. People will remember ' + biz() + ' because of it.']; },
    hero: function (h) { return [cap(h.replace(/^the /, '')) + ' Saves the Day', 'Disaster strikes: ' + problem() + '. Nobody expects ' + h + ' to be the hero. But with ' + biz() + ' behind the scenes, that\'s exactly what happens.']; }
  };
  var WISH = {}; // title -> { angle, hero }
  var MAX_ROUNDS = 5; // idea rounds per strategy (3 ideas each)
  var DAILY_ROUNDS = 10; // idea rounds per device per day, across all strategies
  function usage() { var d = new Date().toDateString(), u = {}; try { u = JSON.parse(localStorage.getItem('mta.usage') || '{}'); } catch (e) {} return u.d === d ? u : { d: d, n: 0 }; }
  function countRound() { var u = usage(); u.n++; try { localStorage.setItem('mta.usage', JSON.stringify(u)); } catch (e) {} }
  function roundsLeftToday() { return Math.max(0, DAILY_ROUNDS - usage().n); }
  function wishIdeas(round) {
    if (!S.wish.trim()) return [];
    var order = S.humor >= 2 ? ['gag', 'hero', 'day', 'eyes'] : ['eyes', 'day', 'hero', 'gag'], r = (round || 0) * 2;
    var h = wishHero(), picks = [order[r % 4], order[(r + 1) % 4]];
    return picks.map(function (k) {
      var c = ANGLES[k](h), pitch = c[1];
      if (S.world >= 3) pitch = 'In a ' + WORLD[S.world].toLowerCase() + ' world: ' + pitch.charAt(0).toLowerCase() + pitch.slice(1);
      WISH[c[0]] = { angle: k, hero: h };
      return [c[0], pitch, [S.tone], false, +S.world, +S.humor, true];
    });
  }
  function sp(t) { return t.replace(/\s+/g, ' ').replace(/\s+([.,])/g, '$1').trim(); }
  function tmplScripts(c) {
    var B = biz(), M = msg() + '.', CTA = ctaLine(), P = cap(problem()), A = audienceText().toLowerCase(), F = feelPhrase(), MU = mustLine();
    return [
      ['Storyteller', sp(firstSentence(c[1]) + ' ' + P + '. It happens to all of us. That\'s the moment ' + B + ' was built for. ' + MU + ' ' + M + ' Because ' + A + ' deserve ' + F + '. ' + CTA + ' ' + B + '.'),
        sp(firstSentence(c[1]) + ' ' + B + '. ' + M + ' ' + CTA)],
      ['Straight talk', sp('Let\'s be honest. ' + P + '. You want someone who picks up, shows up and does it right. At ' + B + ', that\'s the whole job. ' + MU + ' ' + M + ' No runaround. No surprises. Just ' + F + '. ' + CTA),
        sp('You want it done right. At ' + B + ', that\'s the whole job. ' + M + ' ' + CTA)],
      ['Short & punchy', sp(c[0] + '. One call. One team. One promise. ' + M + ' ' + MU + ' Every job, every time, ' + B + ' shows up for ' + A + '. That\'s ' + F + '. ' + CTA + ' ' + B + '.'),
        sp(c[0] + '. ' + B + '. ' + M + ' ' + CTA)]
    ];
  }
  function wishScripts(c, m) {
    var h = cap(m.hero), b = biz(), ms = msg() + '.', cta = ctaLine(), p = problem();
    var MU = mustLine(), F = feelPhrase(), A = audienceText().toLowerCase();
    var story = {
      eyes: h + ' has seen it all. Every early call. Every worried face. ' + cap(p) + '. And every time, ' + b + ' makes it right. ' + ms + ' ' + cta,
      day: '6 a.m., ' + m.hero + ' is ready to roll. Noon, another family helped. Midnight, one more call. That\'s a day with ' + b + '. ' + ms + ' ' + cta,
      gag: 'It started with one job. ' + h + ' was there. Then the next one. And the next. Now ' + m.hero + ' is part of every call at ' + b + '. ' + ms + ' ' + cta,
      hero: cap(p) + '. Nobody saw ' + m.hero + ' coming. But that\'s how it goes at ' + b + '. ' + ms + ' ' + cta
    }[m.angle];
    var tail = ' ' + MU + ' Because ' + A + ' deserve ' + F + '.';
    return [
      ['Storyteller', sp(story.replace(ms + ' ' + cta, '') + tail + ' ' + ms + ' ' + cta + ' ' + b + '.'), sp(c[0] + '. ' + h + ' and ' + b + '. ' + ms + ' ' + cta)],
      ['Straight talk', sp('Meet ' + m.hero + '. ' + h + ' knows what you care about: ' + p + '. So does everyone at ' + b + '. We pick up, we show up, and we do it right.' + tail + ' ' + ms + ' ' + cta),
        sp('Meet ' + m.hero + '. ' + h + ' knows ' + b + ' gets it right. ' + ms + ' ' + cta)],
      ['Short & punchy', sp(c[0] + '. ' + h + '. ' + b + '. One call. One team. One promise. ' + ms + ' Every job, every time, ' + b + ' shows up.' + tail + ' ' + cta),
        sp(c[0] + '. ' + b + '. ' + ms + ' ' + cta)]
    ];
  }
  function scoreIdea(i) { return (i[2].indexOf(S.tone) > -1 ? 3 : 0) - Math.abs(i[4] - S.world) * 1.5 - Math.abs(i[5] - S.humor) * 1.2; }
  function ideaPool() {
    var list = IDEAS.filter(function (i) { return !(i[3] && (sensitiveBiz() || gentle())) && !taken(i[0]); })
      .map(function (i) { return { i: i, s: scoreIdea(i) }; })
      .filter(function (x) { return x.s >= -3.5; })
      .sort(function (a, b) { return b.s - a.s; }).map(function (x) { return x.i; });
    return list;
  }
  function storyPool() {
    var set = STORIES[S.goal] || STORIES.other;
    var list = set.filter(function (s) { return !taken(s[0]); }).slice();
    return list;
  }
  function aiKey() { return S.route + '|' + strategyKey() + '|' + mustText(); }
  function isAIConcept(t) { return !!(S.ai && S.ai.batches && S.ai.batches.some(function (b) { return b.some(function (i) { return i[0] === t; }); })); }
  function aiReady() { return S.ai && S.ai.key === aiKey() && S.ai.batches && S.ai.batches.length; }
  function tmplPool() { return prem() ? ideaPool() : storyPool(); }
  // One round = 3 ideas. With the guest's own idea, 2 are fresh takes on it and 1 is new; every round is all-new.
  function tmplRound(r) {
    var w = wishIdeas(r).map(function (x) { return prem() ? x : [x[0], x[1], S.humor, true]; });
    var per = 3 - w.length, rest = tmplPool();
    return w.concat(rest.slice(r * per, r * per + per));
  }
  function tmplRounds() { var per = S.wish.trim() ? 1 : 3; return Math.min(MAX_ROUNDS, Math.max(1, Math.ceil(tmplPool().length / per))); }
  function roundCount() { return aiReady() ? S.ai.batches.length : Math.min(tmplRounds(), S.tRounds || 1); } // rounds revealed so far
  function pageItems() { return aiReady() ? (S.ai.batches[S.page] || []).filter(function (i) { return !taken(i[0]); }) : tmplRound(S.page); }
  function pool() { // every idea shown so far, so a chosen one can always be found
    if (aiReady()) return [].concat.apply([], S.ai.batches);
    var all = []; for (var r = 0; r < tmplRounds(); r++) all = all.concat(tmplRound(r));
    return all;
  }
  function takenCount() {
    var all = prem() ? IDEAS.map(function (i) { return i[0]; }) : (STORIES[S.goal] || STORIES.other).map(function (s) { return s[0]; });
    return all.filter(taken).length;
  }
  function pages() { return roundCount(); }
  function concept() {
    var p = pool(), it = null;
    if (prem()) it = p.filter(function (x) { return x[0] === S.idea; })[0];
    else it = p.filter(function (x) { return x[0] === S.story; })[0];
    if (!it && S.selected && S.locks.concept) it = S.locks.concept;
    return it ? [it[0], fill(it[1])] : null;
  }
  function firstSentence(t) { var m = t.match(/^[^.!?]+[.!?]/); return m ? m[0] : t; }
  function scripts(c) {
    if (!c) return [];
    if (!WISH[c[0]]) { wishIdeas(0); wishIdeas(1); }
    if (S.aiScripts && S.aiScripts[c[0]]) return S.aiScripts[c[0]];
    if (isAIConcept(c[0])) return [];
    var t = WISH[c[0]] ? wishScripts(c, WISH[c[0]]) : tmplScripts(c);
    return t.map(function (x) { return [x[0], asScreenplay(c, x[1]), asScreenplay(c, x[2])]; });
  }
  // ---------- screenplay format ----------
  // Scripts are plain text: INT./EXT. scene lines, action lines, and a SPEAKER line before each spoken line.
  function isCue(l) { var core = l.replace(/\([^)]*\)/g, '').trim(); return l.length <= 40 && /[A-Z]/.test(l) && !/[a-z]/.test(l) && core && !/[.!?,]$/.test(core); }
  function parseScript(t) {
    var lines = String(t || '').replace(/\r/g, '').split('\n'), out = [], i = 0;
    while (i < lines.length) {
      var l = lines[i].trim();
      if (!l) { i++; continue; }
      if (/^(INT\.|EXT\.|INT\.?\/EXT\.?|I\/E\b)/i.test(l)) { out.push({ k: 'scene', t: l.toUpperCase() }); i++; continue; }
      if (isCue(l) && (lines[i + 1] || '').trim()) {
        out.push({ k: 'cue', t: l }); i++;
        while (i < lines.length && lines[i].trim()) { var d = lines[i].trim(); out.push(/^\(.*\)$/.test(d) ? { k: 'paren', t: d } : { k: 'dia', t: d }); i++; }
        continue;
      }
      out.push({ k: 'action', t: l.replace(/^\*+|\*+$/g, '') }); i++;
    }
    if (!out.some(function (b) { return b.k === 'dia'; })) return [{ k: 'cue', t: 'NARRATOR (V.O.)' }, { k: 'dia', t: String(t || '').trim() }]; // plain text = narration
    return out;
  }
  function spoken(t) { return parseScript(t).filter(function (b) { return b.k === 'dia'; }).map(function (b) { return b.t; }).join(' '); }
  function renderScript(t) {
    return '<div class="screenplay">' + parseScript(t).map(function (b) { return '<div class="sp-' + b.k + '">' + esc(b.t) + '</div>'; }).join('') + '</div>';
  }
  function asScreenplay(c, text) {
    return (S.world >= 3 ? 'EXT. ' : 'INT./EXT. ') + biz().toUpperCase() + ' - DAY\n\n' + firstSentence(c[1]) + '\n\nNARRATOR (V.O.)\n' + text;
  }
  function scriptText() { if (S.scriptText) return S.scriptText; var s = scripts(concept())[S.script]; return s ? s[1] : ''; }
  function scriptText15() { if (S.scriptText15) return S.scriptText15; var s = scripts(concept())[S.script]; return s ? s[2] : ''; }
  function timeChip(t, target) {
    var n = secs(t), tgt = target || pkg().length, c = n <= tgt ? 'ok' : (n <= tgt + 4 ? 'near' : 'over');
    return '<span class="time ' + c + '">≈ ' + n + 's' + (c === 'over' ? ' · too long for :' + tgt : '') + '</span>';
  }
  // Word guide: about 55 spoken words fills every second of a :30 once the logo is on screen.
  function wordGuide(t, len) {
    var n = words(t), max = len === 15 ? 27 : 55, packed = len === 15 ? 25 : 51, aim = len === 15 ? 'about 22' : 'about 45';
    if (n > max) return '<span class="timing over">Too long for a :' + len + ' (' + n + ' words). Aim for ' + aim + ', ' + max + ' at most, so it doesn\'t get rushed or cut.</span>';
    if (n >= packed) return '<span class="timing near">Packed (' + n + ' words). ' + (len === 30 ? 'About 55 words fills every second of a :30 once your logo is on screen. That\'s fine when you must list every perk, like a co-op ad for a dealer or HVAC brand, but fewer words usually land harder.' : 'A :15 this full will feel rushed. Fewer words usually land harder.') + '</span>';
    return '<span class="small">' + n + ' spoken words · good pace for a :' + len + '</span>';
  }
  function fitWarning(text) {
    if (!text) return '';
    var f = text.match(FAMOUS);
    if (f) return 'We can\'t use famous characters, brands or celebrities like "' + f[0] + '". We\'ll make an original version that gives the same feeling.';
    var d = text.match(DARK);
    if (d && (sensitiveBiz() || gentle())) {
      var why = [tone() + ' tone']; if (S.industry.trim()) why.push(S.industry.trim()); if (feeling()) why.push('wanting people to feel ' + feeling());
      return 'Heads up: "' + d[0] + '" may clash with your strategy (' + why.join(', ') + '). Some viewers could read it the wrong way.';
    }
    return '';
  }
  function ctaWarning() {
    var d = S.ctaDetail.trim(); if (!d) return '';
    if (VAGUE_CTA.test(d)) return 'Type the real thing, not a description. This shows on screen exactly as you write it.';
    if ((S.action === 'Visit our website' || S.action === 'Book online') && d.indexOf('.') < 0) return 'That doesn\'t look like a web address yet. Try something like www.yourbusiness.com.';
    if (S.action === 'Call us' && d.replace(/\D/g, '').length < 7) return 'That doesn\'t look like a full phone number yet.';
    return '';
  }

  // ---------- storyboard ----------
  function defaultBoard() {
    var c = concept() || ['Your story', ''], cl = ctaLine(), full = spoken(scriptText());
    var body = full.slice(-cl.length) === cl ? full.slice(0, -cl.length).trim() : full;
    var lines = (body.match(/"[^"]+"[.!?]?|[^.!?"]+[.!?]+/g) || [body]).map(function (l) { return l.trim(); }).filter(Boolean);
    var vo = ['', '', '', '', '', cl];
    if (lines.length >= 5) vo = lines.slice(0, 4).concat([lines.slice(4).join(' '), cl]);
    else [0, 2, 4, 3, 1].slice(0, lines.length).sort().forEach(function (slot, k) { vo[slot] = lines[k]; });
    var title = c[0];
    var act = prem() ? ['WIDE: the world of "' + title + '" opens.', 'The world reacts. Things get interesting.', biz() + ' steps in.', 'CLOSE-UP: the fix, the product, the moment.', 'PAYOFF: everyone feels ' + feeling() + '.', 'END CARD: logo and call to action.']
      : ['WIDE: the moment it all goes wrong.', 'CLOSE-UP: faces. Worry turns to hope.', biz() + ' arrives.', 'MEDIUM: your team at work.', 'PAYOFF: everyone feels ' + feeling() + '.', 'END CARD: logo and call to action.'];
    if (S.aiFrames && S.aiFrames[c[0]]) act = S.aiFrames[c[0]].slice();
    if (!WISH[c[0]]) { wishIdeas(0); wishIdeas(1); }
    var wm = S.aiFrames && S.aiFrames[c[0]] ? null : WISH[c[0]];
    if (wm) { act[0] = 'OPEN on ' + wm.hero + '. ' + act[0]; act[3] = cap(wm.hero) + ' right in the middle of the action.'; }
    return act.map(function (a, i) { return { a: a, v: vo[i] }; });
  }
  function boardNotes() {
    if (!S.board) return [];
    var all = S.board.map(function (f) { return f.v; }).join(' '), n = [];
    if (S.business.trim() && all.toLowerCase().indexOf(S.business.trim().toLowerCase()) < 0) n.push('Your business name isn\'t in the voiceover anymore. Viewers might not know who it\'s for.');
    var w = fitWarning(all); if (w) n.push(w);
    if (S.ctaDetail.trim() && all.indexOf(S.ctaDetail.trim()) < 0) n.push('Your ' + (CTA_FIELD[S.action] || CTA_FIELD.Other)[0].toLowerCase() + ' isn\'t on the end card. Add it back so people know what to do.');
    if (secs(all) > pkg().length + 4) n.push('The voiceover runs about ' + secs(all) + ' seconds. Trim a line or two to fit :' + pkg().length + '.');
    return n;
  }
  var ART = { Heartfelt: ['#3A2A1E', '#C9733A'], Funny: ['#1F3B5C', '#F2B33D'], Inspiring: ['#1E2A4A', '#7FA7D9'], Bold: ['#1B1A16', '#C42B31'], Calm: ['#2F4A3A', '#A9C6A2'] };
  function poster(small) {
    var c = concept() || [prem() ? 'Your big idea' : 'Your story', ''], p = ART[S.tone] || ['#1B1A16', '#F2B33D'];
    return '<div class="poster' + (small ? ' small' : '') + '" style="background:radial-gradient(120% 90% at 50% 0%,' + p[1] + ' 0%,' + p[0] + ' 70%)">' +
      '<span class="poster-strip ' + (prem() ? 'slate' : 'bars') + '" aria-hidden="true"></span>' +
      '<span class="poster-kicker">A ' + esc(biz().toUpperCase()) + ' PRODUCTION</span>' +
      '<span class="poster-title">' + esc(c[0]) + '</span>' +
      '<span class="poster-tag">' + esc(msg()) + '</span>' +
      '<span class="poster-foot">' + esc(tone().toUpperCase()) + ' · ' + esc(WORLD[S.world].toUpperCase()) + ' · ' + esc(marketName().toUpperCase()) + '</span></div>';
  }

  // ---------- what's still needed ----------
  function missing() {
    var m = [], shots = shotsFilmed(), need = shotsNeeded();
    if (strategyGaps().length) m.push(['strategy', 'Finish your strategy: ' + strategyGaps().join(', ')]);
    if (!S.ctaDetail.trim()) m.push(['strategy', 'Where viewers should go']);
    if (!S.selected) m.push(['creative', prem() ? 'Choose your big idea and script' : 'Choose your story and script']);
    if (!S.logoDone) m.push(['logo', 'Upload your logo']);
    if (shots < need) m.push(['locations', 'Location shots (' + shots + ' of ' + need + ')']);
    if (!(S.releaseChecked && S.releaseName.trim().length > 2)) m.push(['locations', 'Sign the release']);
    if (!S.music) m.push([sndStep('music'), 'Pick your music']);
    if (!S.voice) m.push([sndStep('voiceover'), 'Choose your voiceover']);
    if (!allTicked()) m.push(['versions', 'Pick at least one version']);
    return m;
  }

  // ---------- building blocks ----------
  function wordmark() { return '<span class="wordmark" aria-label="Made to Air"><span class="rec" aria-hidden="true"></span>MADE TO AIR</span>'; }
  function top(chipText, noBack) {
    var left = noBack ? wordmark() : '<button class="back" data-a="back">Back</button>';
    var dark = prem() && ['start', 'faq'].indexOf(S.step) < 0;
    var paid = S.order && !S.generated && ['pay', 'final', 'done', 'faq'].indexOf(S.step) < 0
      ? '<div class="paidbar"><span>PAID ✓ Finish this, then head back to your final check.</span><button data-a="jump" data-v="final">Final check</button></div>' : '';
    return (dark ? '<span class="slate-top" aria-hidden="true"></span>' : '') + paid +
      '<div class="top">' + left + (chipText ? '<span class="chip' + (dark ? ' dark' : '') + '">' + esc(chipText) + '</span>' : '') + '</div>';
  }
  // A step only gets its check mark when it's actually finished.
  function stepDone(id) {
    switch (id) {
      case 'strategy': return !strategyGaps().length && !!S.ctaDetail.trim();
      case 'direction': return !!S.tone;
      case 'creative': return !!S.selected;
      case 'board': return !!S.locks.pre;
      case 'logo': return !!S.logoDone;
      case 'locations': return shotsFilmed() >= shotsNeeded() && S.releaseChecked && S.releaseName.trim().length > 2;
      case 'camera': return scenes().every(function (x, k) { return S.takes[k]; }) || !!S.locks.prod;
      case 'music': return !!S.music;
      case 'voiceover': return !!S.voice;
      case 'sound': return !!(S.music && S.voice);
      case 'versions': return allTicked() || !!S.locks.post;
      case 'roughcut': return !!S.rcApproved || !!S.locks.post;
    }
    return false;
  }
  function stage(phase, cur) {
    var P = PHASES[phase], labels = phase === 'pre' ? preLabels() : phase === 'post' ? postLabels() : P.labels, word = prem() ? 'SCENE' : 'STEP';
    if (phase === 'pre') { P = { name: P.name, ids: preIds() }; cur = Math.max(0, preIds().indexOf(S.step)); }
    if (phase === 'post') { P = { name: P.name, ids: postIds() }; cur = Math.max(0, postIds().indexOf(S.step)); }
    var segs = labels.map(function (s, i) {
      var ok = stepDone(P.ids[i]), c = i === cur ? 'now' : (ok ? 'done' : '');
      return '<button class="seg ' + c + '" data-a="jump" data-v="' + P.ids[i] + '"' + (i === cur ? ' aria-current="step"' : '') + '><i></i><span>' + esc(s) + (ok && i !== cur ? ' ✓' : '') + '</span></button>';
    }).join('');
    return '<nav class="stage" aria-label="' + P.name + ' steps"><div class="stage-head"><span class="stage-name">' + P.name + '</span><span class="label">' + word + ' ' + (cur + 1) + ' OF ' + labels.length + '</span></div>' +
      '<div class="segs" style="grid-template-columns:repeat(' + labels.length + ',minmax(0,1fr))">' + segs + '</div></nav>';
  }
  function head(t, p) { return '<div><h1>' + esc(t) + '</h1>' + (p ? '<p class="lede">' + p + '</p>' : '') + '</div>'; }
  var GATED = ['strategy', 'direction', 'creative', 'logo', 'locations', 'music', 'voiceover', 'sound', 'versions', 'roughcut'];
  function gated() { return GATED.indexOf(S.step) > -1 && !stepDone(S.step); }
  function gapText() {
    switch (S.step) {
      case 'strategy': var g = strategyGaps(); if (!S.ctaDetail.trim()) g.push('where they should go'); return 'Still needed: ' + g.join(', ') + '.';
      case 'direction': return 'Pick a tone first.';
      case 'creative': return S.story !== -1 || S.idea ? 'Choose a script to finish this step.' : 'Choose a ' + (prem() ? 'concept' : 'story') + ', then a script.';
      case 'logo': return 'Upload your logo first.';
      case 'locations': var n = shotsFilmed(), nd = shotsNeeded(); return n < nd ? 'Film or upload every shot (' + n + ' of ' + nd + ' so far).' : 'Sign the release to finish this step.';
      case 'music': return 'Pick your music first.';
      case 'voiceover': case 'sound': return 'Pick your music and voice first.';
      case 'versions': return 'Pick at least one version.';
      case 'roughcut': return 'Watch your rough cut, then tick the box to say it\'s yours.';
    }
    return '';
  }
  function foot(small, big, label, action) {
    var wait = (!action || action === 'next') && gated();
    return '<div class="foot"><div><small>' + esc(small) + '</small><strong>' + esc(big) + '</strong></div><button class="btn' + (wait ? ' wait' : '') + '" data-a="' + (action || 'next') + '"' + (wait ? ' aria-disabled="true"' : '') + '>' + esc(label) + '</button></div>';
  }
  function opts(f, list, multi) {
    var out = '<div class="opts">' + list.map(function (o) {
      var v = Array.isArray(o) ? o[0] : o, lab = Array.isArray(o) ? o[1] : o;
      var on = multi ? S[f].indexOf(v) > -1 : S[f] === v;
      return '<button class="opt" data-a="' + (multi ? 'toggle' : 'set') + '" data-f="' + f + '" data-v="' + esc(v) + '"' + pressed(on) + '>' + esc(lab) + '</button>';
    }).join('') + '</div>';
    var otherOn = multi ? S[f].indexOf('Other') > -1 : (S[f] === 'Other' || S[f] === 'other');
    if (otherOn) out += '<label class="field">Fill in the blank<input type="text" data-in="' + f + 'Other" value="' + esc(S[f + 'Other']) + '" placeholder="Type your own"></label>';
    return out;
  }
  function field(label, f, ph, rows, extra) {
    if (rows) return '<label class="field">' + esc(label) + '<textarea rows="' + rows + '" data-in="' + f + '" placeholder="' + esc(ph) + '">' + esc(S[f]) + '</textarea></label>';
    return '<label class="field">' + esc(label) + '<input type="text" data-in="' + f + '" value="' + esc(S[f]) + '" placeholder="' + esc(ph) + '"' + (extra || '') + '></label>';
  }
  function slider(f, labels, title) {
    return '<div class="slider"><div class="row"><span class="label">' + title + '</span><b id="' + f + 'Lab">' + esc(labels[S[f]]) + '</b></div>' +
      '<input type="range" min="0" max="4" step="1" value="' + S[f] + '" data-range="' + f + '" aria-label="' + esc(title) + '">' +
      '<div class="row small"><span>' + esc(labels[0]) + '</span><span>' + esc(labels[4]) + '</span></div></div>';
  }
  function warnBox(id, text) { return '<div' + (id ? ' id="' + id + '"' : '') + ' class="note warn"' + (text ? '' : ' hidden') + '><span aria-hidden="true">!</span><span>' + esc(text) + '</span></div>'; }
  function fixNote() {
    return '<div class="fixnote"><b>Don\'t sweat it.</b> Small tweaks like text, a music swap or logo size get fixed in post and don\'t use a revision. You get ' + rounds() + ' for bigger changes, so make each one count.</div>';
  }
  function thinkingBox() {
    var t = UI.thinking;
    return '<div class="thinking" role="status"><span class="spark" aria-hidden="true"></span><div>' +
      t.lines.slice(0, t.i + 1).map(function (l, i) { return '<div class="' + (i < t.i ? 'done' : 'now') + '">' + (i < t.i ? '✓ ' : '') + esc(l) + '</div>'; }).join('') + '</div></div>';
  }
  function goalLabel() { var g = GOALS.filter(function (x) { return x[0] === S.goal; })[0]; return g ? (g[0] === 'other' ? (S.goalOther.trim() || 'Other') : g[1]) : 'Your goal'; }
  function recap() {
    return '<div class="recap"><span class="spark still" aria-hidden="true"></span><div class="recap-body"><span class="label">BUILT FROM YOUR INPUTS</span>' +
      '<span>' + (prem() ? esc(tone()) + ' · ' + esc(WORLD[S.world]) + ' · ' + esc(HUMOR[S.humor]) + ' · ' + esc(audienceText())
        : esc(goalLabel()) + ' · ' + esc(audienceText()) + (S.message.trim() ? ' · "' + esc(S.message.trim()) + '"' : '')) + '</span></div>' +
      '<button class="link" data-a="jump" data-v="' + dirStep() + '">Edit</button></div>';
  }
  function exclusive() {
    return '<div class="exclusive"><span aria-hidden="true">★</span><span><b>Exclusive in ' + esc(marketName()) + '.</b> Written from your answers, just for you. Once you create your spot, nobody else in ' + esc(marketName()) + ' will get an ad built on the same idea, in any industry.</span></div>';
  }
  // ---------- AI writer (Claude, through api/write.php) ----------
  function takenTitles() { var m = marketKey(S.market); return claims().filter(function (c) { return c.m === m; }).map(function (c) { return c.c; }); }
  function aiInputs() {
    return { route: S.route, business: S.business, industry: S.industry, market: S.market, audience: audienceText(), insight: prem() ? S.insight : '',
      goal: (GOALS.filter(function (g) { return g[0] === S.goal; })[0] || ['', S.goalOther])[1] === 'Other' ? S.goalOther : (GOALS.filter(function (g) { return g[0] === S.goal; })[0] || ['', ''])[1],
      pkg: S.pkg, message: S.message, feeling: val('feeling'), tone: prem() ? tone() : 'Mix it up: make one story heartfelt, one light and funny, one bold', world: WORLD[S.world], worldLevel: +S.world, humor: HUMOR[S.humor], humorLevel: +S.humor,
      wish: prem() ? S.wish : '', musts: prem() ? mustText() : '', cta: ctaLine(), sensitive: sensitiveBiz() };
  }
  function aiPost(body) {
    if (!CFG.aiEndpoint) return Promise.reject(new Error('off'));
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null, t = setTimeout(function () { if (ctrl) ctrl.abort(); }, 135000);
    return fetch(CFG.aiEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { clearTimeout(t); if (!r.ok) throw new Error('http ' + r.status); return r.json(); });
  }
  function clampN(n) { n = parseInt(n, 10); return isNaN(n) ? 2 : Math.max(0, Math.min(4, n)); }
  function aiIdeas(exclude, more) {
    return aiPost({ task: 'ideas', more: !!more, exclude: exclude.concat(takenTitles()).slice(0, 60), inputs: aiInputs() }).then(function (d) {
      var out = (d && d.ideas || []).filter(function (i) { return i && typeof i.title === 'string' && typeof i.logline === 'string' && i.title.trim(); }).map(function (i) {
        var t = i.title.trim().slice(0, 70), l = i.logline.trim().slice(0, 500), fits = (i.fits || []).filter(function (x) { return TONES.indexOf(x) > -1; }), w = !!i.fromWish && !!S.wish.trim();
        return prem() ? [t, l, fits.length ? fits : [tone()], false, clampN(i.world), clampN(i.humor), w] : [t, l, clampN(i.humor), false, fits];
      });
      return out.length ? out : null;
    }).catch(function () { return null; });
  }
  // Three scripts are written at the same time, one per style, so it's quicker and one hiccup doesn't lose them all.
  // Each call gets one automatic retry.
  var STYLES = ['Storyteller', 'Straight talk', 'Short & punchy'];
  function aiOneScript(c, style, frames, tries) {
    return aiPost({ task: 'scripts', style: style, frames: !!frames, concept: { title: c[0], logline: c[1] }, inputs: aiInputs() }).then(function (d) {
      var x = d && d.script;
      if (!x || typeof x.s30 !== 'string' || typeof x.s15 !== 'string' || !x.s30.trim()) throw new Error('bad');
      var raw = d.frames || [], fr = raw.map(function (f) { return String(typeof f === 'string' ? f : (f && f.shot) || '').trim().slice(0, 240); }).filter(Boolean);
      if (fr.length === 6) { S.aiFrames = S.aiFrames || {}; S.aiFrames[c[0]] = fr; }
      if (fr.length === 6 && raw.every(function (f) { return f && typeof f === 'object'; })) {
        S.aiShots = S.aiShots || {};
        S.aiShots[c[0]] = raw.map(function (f, k) { var by = ['film', 'ai', 'card'].indexOf(f.by) > -1 ? f.by : 'film'; return { shot: fr[k], by: k === 5 ? 'card' : by, how: String(f.how || '').trim().slice(0, 240), alt: String(f.alt || '').trim().slice(0, 300) }; });
      }
      return [style, x.s30.trim(), x.s15.trim()];
    }).catch(function () { return tries > 0 ? aiOneScript(c, style, frames, tries - 1) : null; });
  }
  function aiScriptsFor(c) {
    return Promise.all(STYLES.map(function (st, i) { return aiOneScript(c, st, i === 0, 1); })).then(function (all) {
      var out = all.filter(Boolean);
      return out.length ? out : null;
    });
  }
  function rewritesLeft() { var r = pkg().rewrites; return r >= 99 ? Infinity : Math.max(0, r - (S.rewritesUsed || 0)); }
  function rewriteLabel() { var l = rewritesLeft(); return l === Infinity ? 'Unlimited rewrites with ' + pkg().name : l + ' rewrite' + (l === 1 ? '' : 's') + ' left with ' + pkg().name; }
  function aiRewrite(note) {
    var c = concept();
    return aiPost({ task: 'rewrite', concept: { title: c[0], logline: c[1] }, script: { s30: scriptText(), s15: scriptText15() }, note: note, inputs: aiInputs() }).then(function (d) {
      return d && typeof d.s30 === 'string' && typeof d.s15 === 'string' && d.s30.trim() ? [d.s30.trim(), d.s15.trim(), String(d.changes || '').trim().slice(0, 300)] : null;
    }).catch(function () { return null; });
  }
  function doRewrite(note) {
    note = (note || '').trim();
    if (!note || UI.rewriting || !rewritesLeft()) return;
    UI.rewriting = note; render();
    aiRewrite(note).then(function (res) {
      UI.rewriting = '';
      if (!res) { render(); return toast('Couldn\'t rewrite right now. Try again in a moment.'); }
      S.rewriteHist = (S.rewriteHist || []).concat([[scriptText(), scriptText15()]]);
      S.scriptText = res[0]; S.scriptText15 = res[1]; S.rewritesUsed = (S.rewritesUsed || 0) + 1; S.rewriteNote = '';
      S.lastTweak = { note: note, changes: res[2] || 'Rewrote it to follow your note: "' + note + '".' }; UI.tweakOpen = false;
      if (!S.locks.pre) S.board = null;
      save(); render(); toast('Your script has been tweaked.');
    });
  }
  function tweakPanel() {
    var left = rewritesLeft();
    if (UI.rewriting) return '<div class="tweak"><div class="thinking" style="min-height:0;border:none;padding:4px 0;background:none"><span class="spark" aria-hidden="true"></span><div><div class="now">Rewriting: "' + esc(UI.rewriting) + '"</div></div></div></div>';
    var undo = (S.rewriteHist || []).length ? '<button class="link" data-a="undoRewrite">Undo last tweak</button>' : '';
    var count = left === Infinity ? 'Unlimited tweaks with ' + pkg().name : left + ' tweak' + (left === 1 ? '' : 's') + ' left with ' + pkg().name;
    var body = !left
      ? '<p class="small" style="margin:0">You\'ve used your tweaks' + (S.pkg === 'screentest' ? ' (On-Air includes 3)' : (S.pkg === 'onair' ? ' (Director\'s Cut includes unlimited)' : '')) + '.</p>'
      : '<label class="field">Your notes<input type="text" data-in="rewriteNote" value="' + esc(S.rewriteNote || '') + '" placeholder="e.g. mention we deliver on Saturdays" maxlength="240"></label>' +
        '<span class="small">Or pick one: ' + ['shorter', 'simpler words', 'more upbeat', 'calmer'].map(function (q) { return '<button class="link" data-a="quickRewrite" data-v="' + q + '">' + q + '</button>'; }).join(' · ') + '</span>' +
        '<div class="row" style="align-items:center;gap:10px">' + undo + '<button class="pick-btn" style="margin-left:auto" data-a="rewrite">Tweak it</button></div>';
    return '<div class="tweak"><div class="row"><span class="label">TWEAK · ' + esc(count.toUpperCase()) + '</span><button class="link" data-a="closeTweak">Close</button></div>' + body +
      '<p class="small" style="margin:0">Same concept, your notes. You can also change any word yourself with <b>Edit</b>. Tweaks never use a revision round.</p></div>';
  }
  function ideaLines() {
    var l = ['Reading your strategy for ' + biz(), 'Studying what ' + audienceText().toLowerCase() + ' care about', 'Setting the world: ' + WORLD[S.world].toLowerCase() + ', ' + HUMOR[S.humor].toLowerCase()];
    if (S.wish.trim() || S.musts.length) l.push('Building around your idea' + (mustText() ? ' and ' + mustText().toLowerCase() : ''));
    l.push('Making sure it\'s one of a kind in ' + marketName(), 'Writing ' + (prem() ? 'ideas' : 'stories') + ' in a ' + tone().toLowerCase() + ' tone');
    return l;
  }
  function loadIdeas() {
    if (!roundsLeftToday()) { S.seen = aiKey(); S.ai = { key: aiKey(), batches: [], failed: true }; save(); return render(); }
    countRound();
    thinkWhile(ideaLines(), function () { return aiIdeas([], false); }, function (res) {
      S.seen = aiKey(); S.page = 0; S.tRounds = 1; S.story = -1; S.idea = '';
      S.ai = res ? { key: aiKey(), batches: [res] } : { key: aiKey(), batches: [], failed: true };
    });
  }
  function loadScripts(c) {
    if (!c || !isAIConcept(c[0]) || (S.aiScripts && S.aiScripts[c[0]])) return;
    UI.scriptsError = null;
    UI.scriptsLoading = c[0]; render();
    aiScriptsFor(c).then(function (res) {
      if (res) { S.aiScripts = S.aiScripts || {}; S.aiScripts[c[0]] = res; S.script = 0; UI.scriptsError = null; } else UI.scriptsError = c[0];
      UI.scriptsLoading = null; save(); render(); if (res) mailScripts(c);
    });
  }
  // Like think(), but keeps going until the work is done (at least ~2 seconds, so it reads).
  function thinkWhile(lines, work, after) {
    if (UI.thinking) return;
    UI.thinking = { lines: lines, i: 0 }; render();
    var finished = false, result = null, t0 = Date.now();
    work().then(function (r) { result = r; finished = true; }, function () { finished = true; });
    var tick = setInterval(function () {
      if (!UI.thinking) return clearInterval(tick);
      if (UI.thinking.i < UI.thinking.lines.length - 1) { UI.thinking.i++; render(); return; }
      if (finished && Date.now() - t0 > 2000) { clearInterval(tick); UI.thinking = null; after(result); save(); render(); }
    }, 650);
  }
  function think(lines, after) {
    if (UI.thinking) return;
    UI.thinking = { lines: lines, i: 0 }; render();
    var tick = setInterval(function () {
      if (!UI.thinking) { clearInterval(tick); return; }
      UI.thinking.i++;
      if (UI.thinking.i >= UI.thinking.lines.length) { clearInterval(tick); UI.thinking = null; after(); save(); }
      render();
    }, 550);
  }
  function scrollStack() { var el = document.querySelector('.stack'); if (el) { var y = el.getBoundingClientRect().top + window.pageYOffset - 12; window.scrollTo(0, Math.max(0, y)); } }
  function toast(t, icon) {
    var el = document.getElementById('toast');
    if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.innerHTML = '<span aria-hidden="true">' + (icon || '✓') + '</span>' + esc(t); el.className = 'show';
    clearTimeout(toast.t); toast.t = setTimeout(function () { el.className = ''; }, 3000);
  }

  // ---------- phase takeovers ----------
  var WRAP_TEXT = {
    pre: ['You\'re greenlit!', 'Pre-production is done. Your story is approved and your storyboard is set. Next up: Production.', 'Places, everyone', ''],
    prod: ['Cut! It\'s in the can.', 'Your locations and scenes are captured. Next: Post-production, where the music and voice come together and your files get cut.', 'Into the edit suite', ''],
    post: ['That\'s a wrap!', 'Every creative call is made. Now let\'s make it real.', 'Create my spot', 'Payment is on the next screen.']
  };
  function lockPhase(phase) {
    if (phase === 'pre') { S.locks.pre = true; S.locks.concept = concept() ? [concept()[0], concept()[1]] : null; }
    if (phase === 'prod') S.locks.prod = true;
    if (phase === 'post') S.locks.post = true;
  }
  function showWrap(phase, nextStep) {
    var t = WRAP_TEXT[phase], el = document.createElement('div');
    lockPhase(phase); save();
    el.className = 'wrap-ov'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML = '<div class="wrap-card"><svg class="slate" viewBox="0 0 120 100" aria-hidden="true">' +
      '<g class="arm"><rect x="8" y="14" width="104" height="18" rx="2" fill="#1B1A16" stroke="#FBF8F1" stroke-width="2"/><path d="M14 14l12 18M38 14l12 18M62 14l12 18M86 14l12 18" stroke="#F2B33D" stroke-width="8"/></g>' +
      '<rect x="8" y="36" width="104" height="58" rx="3" fill="#1B1A16" stroke="#FBF8F1" stroke-width="2"/><path d="M14 36l12 12M38 36l12 12M62 36l12 12M86 36l12 12" stroke="#FBF8F1" stroke-width="6" opacity=".9"/>' +
      '<text x="16" y="70" fill="#FBF8F1" font-family="Bebas Neue, Impact, sans-serif" font-size="10" letter-spacing="1">' + esc(biz().toUpperCase().slice(0, 15)) + '</text>' +
      '<text x="16" y="86" fill="#F2B33D" font-family="IBM Plex Mono, monospace" font-size="8">SCENE ' + ({ pre: 1, prod: 2, post: 3 })[phase] + ' · TAKE 1</text></svg>' +
      '<h2>' + esc(t[0]) + '</h2><p>' + esc(t[1]) + '</p><button class="btn big" id="wrapGo">' + esc(t[2]) + '</button>' + (t[3] ? '<span class="fine">' + esc(t[3]) + '</span>' : '') + '</div>';
    document.body.appendChild(el); document.body.classList.add('noscroll');
    setTimeout(function () { el.classList.add('snap'); }, 60);
    var b = document.getElementById('wrapGo'); b.focus();
    b.onclick = function () { el.remove(); document.body.classList.remove('noscroll'); go(nextStep); };
  }

  // ---------- previews: music sketches and voices ----------
  var AC = null, playing = null;
  function stopAudio() {
    if (playing) { playing.nodes.forEach(function (n) { try { n.stop(); } catch (e) {} }); clearTimeout(playing.t); playing = null; }
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    Array.prototype.forEach.call(document.querySelectorAll('.voice.playing'), function (b) { b.classList.remove('playing'); });
  }
  function note(ctx, out, f, t, dur, type, vol, attack, nodes) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + (attack || 0.01)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05); nodes.push(o);
  }
  function kick(ctx, out, t, nodes) {
    var o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.15);
    g.gain.setValueAtTime(0.6, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.3); nodes.push(o);
  }
  function playMusic(id, btn, bg) {
    if (!bg) stopAudio();
    try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { return; }
    var ctx = AC, out = ctx.createGain(), lp = ctx.createBiquadFilter(), nodes = [], t0 = ctx.currentTime + 0.05;
    lp.type = 'lowpass'; lp.frequency.value = id === 'retro' ? 2400 : 3200; out.gain.value = bg ? 0.14 : 0.35; out.connect(lp); lp.connect(ctx.destination);
    var C = [[261.6, 329.6, 392], [196, 246.9, 293.7], [220, 261.6, 329.6], [174.6, 220, 261.6]]; // I V vi IV
    var bpm = { acoustic: 96, pop: 118, cinematic: 70, piano: 72, retro: 112, country: 104 }[id] || 96, beat = 60 / bpm;
    for (var bar = 0; bar < 4; bar++) {
      var ch = C[bar], tb = t0 + bar * beat * 4;
      if (id === 'acoustic') for (var k = 0; k < 8; k++) note(ctx, out, ch[k % 3] * (k > 3 ? 2 : 1), tb + k * beat / 2, 0.9, 'triangle', 0.25, 0.005, nodes);
      if (id === 'piano') { ch.forEach(function (f, j) { note(ctx, out, f, tb + j * beat * 0.66, 2.6, 'sine', 0.3, 0.01, nodes); }); note(ctx, out, ch[0] / 2, tb, 3, 'triangle', 0.2, 0.01, nodes); }
      if (id === 'pop') { for (var q = 0; q < 4; q++) { kick(ctx, out, tb + q * beat, nodes); ch.forEach(function (f) { note(ctx, out, f, tb + q * beat + beat / 2, 0.25, 'square', 0.08, 0.005, nodes); }); } note(ctx, out, ch[0] / 2, tb, beat * 4, 'sawtooth', 0.12, 0.02, nodes); }
      if (id === 'cinematic') { ch.concat([ch[0] / 2]).forEach(function (f) { note(ctx, out, f, tb, beat * 4.2, 'sawtooth', 0.09, 0.8, nodes); }); kick(ctx, out, tb, nodes); }
      if (id === 'retro') { for (var r = 0; r < 16; r++) note(ctx, out, ch[r % 3] * 2, tb + r * beat / 4, 0.15, 'sawtooth', 0.1, 0.005, nodes); note(ctx, out, ch[0] / 2, tb, beat * 4, 'square', 0.1, 0.01, nodes); }
      if (id === 'country') for (var c2 = 0; c2 < 4; c2++) { note(ctx, out, c2 % 2 ? ch[2] / 2 : ch[0] / 2, tb + c2 * beat, 0.4, 'triangle', 0.35, 0.005, nodes); ch.forEach(function (f) { note(ctx, out, f, tb + c2 * beat + beat / 2, 0.2, 'triangle', 0.12, 0.005, nodes); }); }
    }
    if (btn) btn.classList.add('playing');
    if (bg) return { nodes: nodes, len: beat * 16 };
    playing = { nodes: nodes, t: setTimeout(stopAudio, beat * 16 * 1000 + 600) };
  }
  function playVoice(v, btn) {
    stopAudio();
    if (!window.speechSynthesis) return toast('Voice previews aren\'t available in this browser.');
    var u = new SpeechSynthesisUtterance((spoken(scriptText()).match(/[^.!?]+[.!?]+/g) || []).slice(0, 2).join(' ').trim() || 'Hi, this is ' + biz() + '.');
    var vs = window.speechSynthesis.getVoices().filter(function (x) { return /^en(-|_)US/i.test(x.lang); });
    if (vs.length) u.voice = vs[{ warm: 0, deep: 1, bright: 2, southern: 3 }[v[0]] % vs.length];
    u.pitch = v[3]; u.rate = v[4];
    if (btn) btn.classList.add('playing');
    u.onend = function () { if (btn) btn.classList.remove('playing'); };
    window.speechSynthesis.speak(u);
  }

  // ---------- in-app recorder (camera with teleprompter, or microphone) ----------
  var REC = null;
  function pickMime(kind) {
    if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported) return '';
    var c = kind === 'video' ? ['video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'] : ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'];
    for (var i = 0; i < c.length; i++) if (MediaRecorder.isTypeSupported(c[i])) return c[i];
    return '';
  }
  // On time = green, a little over = green with a kind note, way over = red.
  function timing(d, est) {
    if (!d) return ['', ''];
    if (d <= est * 1.25 + 1) return ['ok', 'Right on time (' + d + 's).'];
    if (d <= est * 1.6 + 2) return ['near', 'A touch long (' + d + 's). Don\'t worry, we\'ll make it fit.'];
    return ['over', 'Too long (' + d + 's). Aim for about ' + est + 's. Try a slightly quicker read.'];
  }
  function openRecorder(o) {
    stopAudio(); closeRecorder();
    var el = document.createElement('div'); el.className = 'rec-ov ' + o.kind + (o.cam === 'environment' ? ' back' : '') + (o.shot ? ' shot' : '') + (o.vert ? ' vert' : ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    document.body.appendChild(el); document.body.classList.add('noscroll');
    REC = { o: o, el: el, stream: null, mr: null, chunks: [], blob: null, url: null, timers: [], phase: 'ask', left: 0, dur: 0 };
    el.addEventListener('click', recClick);
    el.addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      var keep = REC.o.onKeep;
      clipCheck(f, function (res) { if (!res.ok) { alert(res.msg); return; } closeRecorder(); keep(f, res.d || 0, res.note); });
    });
    recRender();
    if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') { REC.phase = 'fallback'; return recRender(); }
    if (o.kind !== 'video') {
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (s) {
        if (!REC) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
        REC.stream = s; REC.phase = 'ready'; recRender();
      }).catch(function () { if (REC) { REC.phase = 'fallback'; recRender(); } });
      return;
    }
    startCam(o.cam || 'user');
  }
  // iPhones often ignore a gentle "back camera please", so ask for it exactly first, then fall back.
  function startCam(facing, flipping) {
    var r = REC; if (!r) return;
    var prevId = r.stream && r.stream.getVideoTracks()[0] && r.stream.getVideoTracks()[0].getSettings ? r.stream.getVideoTracks()[0].getSettings().deviceId : '';
    if (r.stream) { r.stream.getTracks().forEach(function (t) { t.stop(); }); r.stream = null; }
    r.facing = facing; r.el.classList.toggle('back', facing === 'environment');
    var size = { width: { ideal: 1280 }, height: { ideal: 720 } };
    function ask(fm) { return navigator.mediaDevices.getUserMedia({ video: { facingMode: fm, width: size.width, height: size.height }, audio: true }); }
    ask({ exact: facing }).catch(function () { return ask(facing); }).then(function (s) {
      if (REC !== r) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
      var id = s.getVideoTracks()[0] && s.getVideoTracks()[0].getSettings ? s.getVideoTracks()[0].getSettings().deviceId : '';
      // Same camera came back? Pick a different one by its device id.
      if (flipping && prevId && id === prevId && navigator.mediaDevices.enumerateDevices) {
        return navigator.mediaDevices.enumerateDevices().then(function (ds) {
          var cams = ds.filter(function (d) { return d.kind === 'videoinput' && d.deviceId !== prevId; });
          if (!cams.length) { r.stream = s; r.phase = 'ready'; return recRender(); }
          s.getTracks().forEach(function (t) { t.stop(); });
          return navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: cams[0].deviceId }, width: size.width, height: size.height }, audio: true }).then(function (s2) { r.stream = s2; r.phase = 'ready'; recRender(); });
        });
      }
      r.stream = s; r.phase = 'ready'; recRender();
    }).catch(function () { if (REC === r) { r.phase = 'fallback'; recRender(); } });
  }
  function closeRecorder() {
    if (!REC) return;
    REC.timers.forEach(function (t) { clearTimeout(t); clearInterval(t); });
    try { if (REC.mr && REC.mr.state !== 'inactive') REC.mr.stop(); } catch (e) {}
    if (REC.stream) REC.stream.getTracks().forEach(function (t) { t.stop(); });
    if (REC.url) URL.revokeObjectURL(REC.url);
    REC.el.remove(); document.body.classList.remove('noscroll'); REC = null;
  }
  function recRender() {
    var r = REC, o = r.o, live = r.phase === 'ready' || r.phase === 'count' || r.phase === 'rec';
    var prompter = r.helper
      ? '<div class="prompter"><span class="dir">FOR YOUR HELPER</span><p class="line">Hold the phone sideways at chest height. Keep it still. Tap the red button, and we stop on our own.</p></div>'
      : '<div class="prompter"><span class="dir">' + esc(o.direction) + '</span><p class="line">' + esc(o.line) + '</p><span class="est">' + (o.shot ? 'We record ' + o.est + ' seconds, then stop on our own' : 'Aim for about ' + o.est + ' seconds') + '</span></div>';
    var ghost = o.shot ? '<div class="fguide ' + (o.frame || 'medium') + '" aria-hidden="true"><i class="g1"></i><i class="g2"></i><i class="g3"></i><i class="g4"></i><span class="gbox"><b>' + esc(o.guide || '') + '</b></span></div><div class="rotate-hint" aria-hidden="true"><svg viewBox="0 0 64 64" width="72" height="72"><rect class="ph-icon" x="20" y="8" width="24" height="44" rx="4" fill="none" stroke="#F2B33D" stroke-width="3"/><circle cx="32" cy="46" r="1.8" fill="#F2B33D"/><path d="M50 22a20 20 0 0 1 4 12" fill="none" stroke="#FBF8F1" stroke-width="2.5" stroke-linecap="round"/><path d="M55.5 30l-1.5 5-4.5-2.5" fill="none" stroke="#FBF8F1" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg><span>' + (o.vert ? 'Turn your phone upright' : 'Turn your phone sideways') + '</span></div>' : '';
    var body = '';
    if (r.phase === 'ask') body = '<div class="rec-center"><p>' + (o.kind === 'video' ? 'Allow the camera and microphone so we can roll.' : 'Allow the microphone so we can record.') + '</p></div>';
    if (live) {
      body = (o.kind === 'video' ? '<video class="preview" autoplay playsinline muted></video>' + ghost : '<div class="mic' + (r.phase === 'rec' ? ' on' : '') + '" aria-hidden="true">🎙</div>') + prompter +
        (r.phase === 'count' ? '<div class="count">' + r.left + '</div>' : '') +
        (r.phase === 'rec' ? '<div class="recbar"><i style="width:0"></i><b class="clock">0s</b></div>' : '') +
        '<div class="rec-controls">' + (r.phase === 'ready' ? '<span class="tip">' + esc(r.helper ? 'Hand the phone over. The red button starts it.' : o.tip) + '</span>' +
          (o.shot ? '<div class="rec-row"><button class="rec-side" data-r="helper">' + (r.helper ? 'I\'ll film it' : 'Hand to a helper') + '</button><button class="rec-btn" data-r="start" aria-label="Start recording"><span></span></button><button class="rec-side" data-r="timer">10s timer</button></div>' : '<button class="rec-btn" data-r="start" aria-label="Start recording"><span></span></button>')
          : r.phase === 'rec' ? '<button class="rec-btn stop" data-r="stop" aria-label="Stop recording"><span></span></button>' : '') + '</div>';
    }
    if (r.phase === 'review') {
      var tm = timing(r.dur, o.est);
      body = (o.kind === 'video' ? '<video class="playback" src="' + r.url + '" controls playsinline></video>' : '<div class="mic" aria-hidden="true">🎙</div><audio src="' + r.url + '" controls></audio>') +
        '<div class="rec-controls review"><div class="timing ' + tm[0] + '">' + esc(tm[1]) + '</div><div class="row" style="gap:10px"><button class="btn ghost" data-r="retake">Retake</button><button class="btn" data-r="keep">Keep this take</button></div></div>';
    }
    if (r.phase === 'fallback') {
      body = prompter + '<div class="rec-center"><p>' + (o.kind === 'video' ? 'Your browser opens the camera another way. Read your line above, then tap below to record.' : 'Record it with your phone\'s Voice Memos app, then choose the file here.') + '</p>' +
        '<label class="btn">' + (o.kind === 'video' ? 'Open camera' : 'Choose recording') + '<input type="file" class="hidden-file" accept="' + (o.kind === 'video' ? 'video/*" capture="' + (o.cam === 'environment' ? 'environment' : 'user') : 'audio/*') + '"></label></div>';
    }
    var flip = o.kind === 'video' && r.phase === 'ready' ? '<button class="rec-x" data-r="flip" aria-label="Switch camera">⟲</button>' : '';
    r.el.innerHTML = '<div class="rec-top"><span class="label">' + esc(o.title) + '</span><span class="rec-top-btns">' + flip + '<button class="rec-x" data-r="close" aria-label="Close">✕</button></span></div>' + body;
    if (live && o.kind === 'video') { var v = r.el.querySelector('video.preview'); if (v) { v.srcObject = r.stream; var p = v.play(); if (p && p.catch) p.catch(function () {}); } }
  }
  function recClick(e) {
    var t = e.target.closest('[data-r]'); if (!t || !REC) return;
    var a = t.getAttribute('data-r'), r = REC;
    if (a === 'close') return closeRecorder();
    if (a === 'helper') { r.helper = !r.helper; return recRender(); }
    if (a === 'flip') { r.phase = 'ask'; recRender(); return startCam(r.facing === 'environment' ? 'user' : 'environment', true); }
    if (a === 'start' || a === 'timer') {
      var lean = a === 'timer'; r.phase = 'count'; r.left = lean ? 10 : 3; recRender();
      var cd = setInterval(function () { if (!REC) return clearInterval(cd); r.left--; if (r.left > 0) return recRender(); clearInterval(cd); startRec(); }, lean ? 1000 : 800);
      r.timers.push(cd);
    }
    if (a === 'stop') stopRec();
    if (a === 'retake') { if (r.url) URL.revokeObjectURL(r.url); r.url = null; r.blob = null; r.phase = 'ready'; recRender(); }
    if (a === 'keep') { var keep = r.o.onKeep, blob = r.blob, d = r.dur; closeRecorder(); keep(blob, d, ''); }
  }
  function startRec() {
    var r = REC, mime = pickMime(r.o.kind), mr;
    try { mr = mime ? new MediaRecorder(r.stream, { mimeType: mime }) : new MediaRecorder(r.stream); } catch (e) { r.phase = 'fallback'; return recRender(); }
    r.chunks = []; r.mr = mr;
    mr.ondataavailable = function (ev) { if (ev.data && ev.data.size) r.chunks.push(ev.data); };
    mr.onstop = function () {
      if (REC !== r) return;
      r.dur = Math.round((Date.now() - r.t0) / 1000);
      r.blob = new Blob(r.chunks, { type: mr.mimeType || mime || (r.o.kind === 'video' ? 'video/mp4' : 'audio/mp4') });
      r.url = URL.createObjectURL(r.blob); r.phase = 'review'; recRender();
    };
    mr.start(250); r.phase = 'rec'; recRender();
    r.t0 = Date.now(); var max = r.o.max * 1000;
    var iv = setInterval(function () {
      if (REC !== r) return clearInterval(iv);
      var el = Date.now() - r.t0, bar = r.el.querySelector('.recbar i'), clk = r.el.querySelector('.clock');
      if (bar) { bar.style.width = Math.min(100, el / max * 100) + '%'; bar.style.background = el / 1000 > r.o.est * 1.6 + 2 ? '#D23A3F' : (el / 1000 > r.o.est * 1.25 + 1 ? '#F2B33D' : '#3FA35F'); }
      if (clk) clk.textContent = Math.floor(el / 1000) + 's / ~' + r.o.est + 's';
      if (el >= max) { clearInterval(iv); stopRec(); }
    }, 100); r.timers.push(iv);
  }
  function stopRec() { if (REC && REC.mr && REC.mr.state !== 'inactive') REC.mr.stop(); }

  // ---------- screens ----------
  var screens = {};

  screens.start = function () {
    var p = PACKAGES;
    return '<section class="screen start">' + top('', true) +
      '<div><h1 class="hero">Lights. Camera. <em>You.</em></h1>' +
      '<p class="lede">You\'re about to make your own commercial. Pick a path, play with every button, and pay nothing until you hit Create.</p></div>' +
      '<div class="routes">' +
        '<div class="route-col"><button class="route premiere-card" data-a="route" data-v="premiere"><span class="stripe" aria-hidden="true"></span><span class="label" style="color:#F2B33D">PREMIUM</span>' +
          '<span class="route-name">Premiere</span><span class="route-sub dim">Your biggest idea, made real. Real world or total fantasy. You call it.</span>' +
          '<span class="route-price"><span class="price">' + money(p.directors.price) + '</span><span class="dim">or 4 × ' + money(p.directors.installment) + '</span></span></button>' +
          '<button class="go-btn" data-a="route" data-v="premiere">GET STARTED<small>PAY LATER</small></button></div>' +
        '<div class="route-col"><button class="route prime-card" data-a="route" data-v="prime"><span class="stripe" aria-hidden="true"></span><span class="label" style="color:#8A5A00">PROVEN</span>' +
          '<span class="route-name">Prime Time</span><span class="route-sub" style="color:#5C5646">Stories that work for local businesses, made yours. <span class="dot"></span>On air in 2 days.</span>' +
          '<span class="route-price"><span class="price">' + money(p.onair.price) + '</span><span style="color:#5C5646">or try it for ' + money(p.screentest.price) + '</span></span></button>' +
          '<button class="go-btn" data-a="route" data-v="prime">GET STARTED<small>PAY LATER</small></button></div>' +
      '</div>' +
      '<p class="small" style="text-align:center;margin:0">No card until you hit Create. Every concept is exclusive in your market. <button class="link" data-a="faq">Questions? Read the FAQ</button></p>' +
      (S.business ? '<button class="back" style="align-self:center" data-a="reset">Start over</button>' : '') + '</section>';
  };

  function premTeaser() {
    var rows = [['The customer insight', 'We dig into what your customers really think, then build the idea around it.'], ['Your own idea', 'Bring a moment or a line you love, and we\'ll build the spot around it.'], ['Any world you want', 'Real world to total fantasy: dinosaurs, claymation, outer space.']];
    return '<div class="card prem-tease"><span class="label">PREMIERE FEATURES</span>' + rows.map(function (r) {
      return '<button class="tease-row" data-a="tease"><span class="lock" aria-hidden="true">PREMIERE</span><span><b>' + esc(r[0]) + '</b><span class="small">' + esc(r[1]) + '</span></span></button>';
    }).join('') + '</div>';
  }
  screens.basics = function () {
    var cf = CTA_FIELD[S.action] || CTA_FIELD.Other;
    return '<section class="' + cls() + '">' + top(routeChip()) + stage('pre', 0) +
      head('The basics', 'A few quick answers and we\'ll write stories for you.') +
      '<div class="card"><span class="label">YOUR BUSINESS</span>' + field('Business name', 'business', 'Hollow Creek Heating & Air') + field('What do you do?', 'industry', 'Heating and air repair') +
        field('Your town', 'market', 'Columbia, TN') + '<p class="small" style="margin:0">Your story will be yours alone in this market.</p></div>' +
      '<div class="card"><span class="label">THE GOAL</span>' + opts('goal', GOALS) + '</div>' +
      '<div class="card"><span class="label">WHO IS IT FOR?</span>' + opts('audience', AUDIENCES, true) + '</div>' +
      '<div class="card"><span class="label">WHAT MAKES YOU DIFFERENT?</span>' + field('One line. This goes in your script.', 'message', 'We show up fast, day or night, with upfront pricing.', 2) + '</div>' +
'<div class="card"><span class="label">WHERE WILL IT RUN?</span>' + opts('runs', RUNS) + '<p class="small" style="margin:0">Your package makes your spot for TV or for social. Want both? It\'s +$49. This also decides how you hold your phone when you film: sideways for TV, upright for social.</p></div>' +
      '<div class="card"><span class="label">WHERE SHOULD THEY GO?</span>' + opts('action', ACTIONS) +
        '<label class="field">' + esc(cf[0]) + '<input type="text" data-in="ctaDetail" value="' + esc(S.ctaDetail) + '" placeholder="' + esc(cf[1]) + '" inputmode="' + cf[2] + '" autocomplete="off"></label>' +
        '<p class="small" style="margin:0">This goes on screen exactly as you type it.</p>' + warnBox('ctaWarn', ctaWarning()) + '</div>' +
      premTeaser() +
      '</section>' + foot('NEXT: OUR STORIES FOR YOU', 'Three stories built for you', 'Show me');
  };
  screens.strategy = function () {
    if (!prem()) return screens.basics();
    var cf = CTA_FIELD[S.action] || CTA_FIELD.Other;
    return '<section class="' + cls() + '">' + top(routeChip()) + stage('pre', 0) +
      head('Your strategy', 'Insights first, ideas second. Everything here shapes the ideas we recommend.') +
      '<div class="card"><span class="label">YOUR BUSINESS</span>' + field('Business name', 'business', 'Hollow Creek Heating & Air') + field('What do you do?', 'industry', 'Heating and air repair') +
        field('Your market (city or TV market)', 'market', 'Columbia, TN') + '<p class="small" style="margin:0">Your concept will be exclusive here.</p></div>' +
      '<div class="card"><span class="label">WHO IS IT FOR?</span>' + opts('audience', AUDIENCES, true) + field('What do they care about most?', 'insight', 'Not being stuck without heat on the coldest night of the year', 2) + '</div>' +
      '<div class="card"><span class="label">THE GOAL</span>' + opts('goal', GOALS) + '</div>' +
      '<div class="card"><span class="label">YOUR MESSAGE</span>' + field('The one thing they should remember', 'message', 'We show up fast, day or night, with upfront pricing.', 2) +
        '<span class="field" style="margin-top:4px">How should they feel afterward?</span>' + opts('feeling', FEELINGS) + '</div>' +
'<div class="card"><span class="label">WHERE WILL IT RUN?</span>' + opts('runs', RUNS) + '<p class="small" style="margin:0">Your package makes your spot for TV or for social. Want both? It\'s +$49. This also decides how you hold your phone when you film: sideways for TV, upright for social.</p></div>' +
      '<div class="card"><span class="label">CALL TO ACTION</span>' + opts('action', ACTIONS) +
        '<label class="field">' + esc(cf[0]) + '<input type="text" data-in="ctaDetail" value="' + esc(S.ctaDetail) + '" placeholder="' + esc(cf[1]) + '" inputmode="' + cf[2] + '" autocomplete="off"></label>' +
        '<p class="small" style="margin:0">This goes on screen exactly as you type it, so use the real thing.</p>' + warnBox('ctaWarn', ctaWarning()) + '</div>' +
      (prem() ? '' : directionCards()) +
      '</section>' + (prem() ? foot('NEXT IN PRE-PRODUCTION', 'Direction', 'Next') : foot('NEXT: OUR STORIES FOR YOU', 'See stories built from your inputs', 'Show me'));
  };
  function directionCards() {
    return '<div class="card"><span class="label">TONE</span>' + opts('tone', TONES) + '</div>' +
      '<div class="card">' + (prem() ? slider('world', WORLD, 'WORLD') : '') + slider('humor', HUMOR, 'HUMOR') +
        (prem() ? '' : '<p class="small" style="margin:0">Prime Time stories happen in the real world. Want dinosaurs or claymation? <button class="link" data-a="route" data-v="premiere">That\'s Premiere.</button></p>') + '</div>' +
      '<div class="card"><span class="label">ANYTHING YOU WANT IN IT? · OPTIONAL</span>' +
        '<label class="field">An idea, a moment, a line you love<textarea rows="3" data-in="wish" placeholder="Our dog Biscuit rides shotgun on every call. Could he be in it?">' + esc(S.wish) + '</textarea></label>' +
        warnBox('wishWarn', fitWarning(S.wish)) +
        '<span class="field">Must include</span>' + opts('musts', MUSTS, true) + '</div>';
  }

  screens.direction = function () {
    return '<section class="' + cls() + '">' + top(routeChip()) + stage('pre', 1) +
      head('Your direction', 'How should it feel, and what world does it live in? Add anything you already have in mind.') + directionCards() +
      '</section>' + foot('NEXT: OUR IDEAS FOR YOU', 'See ideas built from your inputs', 'Show me');
  };

  screens.creative = function () {
    var title = prem() ? 'Your big idea' : 'Pick your story';
    var gaps = strategyGaps().concat(directionGaps());
    if (gaps.length) {
      return '<section class="' + cls() + '">' + top(routeChip()) + stage('pre', 2) + head(title, '') +
        '<div class="card strong empty"><span class="spark still" aria-hidden="true"></span><b>Your ideas are built from your inputs.</b><span class="small">Finish these first and we\'ll write ideas that actually fit your business:</span>' +
        gaps.map(function (g) { return '<button class="todo" data-a="jump" data-v="' + (g === 'Tone' || g === 'Your direction' ? dirStep() : 'strategy') + '"><span>○ ' + esc(g) + '</span><span class="link">Go</span></button>'; }).join('') + '</div></section>';
    }
    if (!S.selected && !UI.thinking && S.seen !== aiKey()) setTimeout(loadIdeas, 0);
    var c = concept(), body;
    if (UI.thinking) body = thinkingBox();
    else if (S.selected && c) {
      var st = scripts(c)[S.script] || ['Your script'], txt = scriptText(), t15 = scriptText15();
      body = '<div class="selected"><span class="label">' + (S.locks.pre ? 'LOCKED IN' : 'SELECTED') + '</span><b>' + esc(c[0]) + ' · ' + esc(st[0]) + '</b></div>' +
        '<div class="story picked"><span>' + esc(c[1]) + '</span>' +
        '<div class="script-sel"><div class="row"><span class="label">:30 · TV AND RADIO</span><span id="t30">' + timeChip(spoken(txt), 30) + '</span></div>' +
        (UI.editScript ? '<textarea class="script-edit" rows="12" data-in="scriptText">' + esc(txt) + '</textarea>' : renderScript(txt)) + '<div id="w30">' + wordGuide(spoken(txt), 30) + '</div></div>' +
        '<div class="script-sel"><div class="row"><span class="label">:15 · TV AND SOCIAL</span><span id="t15">' + timeChip(spoken(t15), 15) + '</span></div>' +
        (UI.editScript ? '<textarea class="script-edit" rows="8" data-in="scriptText15">' + esc(t15) + '</textarea><p class="small" style="margin:0">Keep the layout: scene lines start with INT. or EXT., and each speaker\'s name goes in CAPS on its own line above their words.</p><button class="pick-btn" data-a="doneEdit">Done editing</button>' : renderScript(t15)) + '<div id="w15">' + wordGuide(spoken(t15), 15) + '</div></div>' +
        (UI.editScript ? '' : (UI.tweakOpen || UI.rewriting ? tweakPanel() : (S.lastTweak && !UI.tweakOpen ? '<div class="tweaked"><span class="label">TWEAKED ✓</span><span>' + esc(S.lastTweak.changes) + '</span>' + ((S.rewriteHist || []).length ? '<button class="link" data-a="undoRewrite">Undo</button>' : '') + '</div>' : '') +
          '<div class="row" style="justify-content:flex-start;gap:8px"><button class="pick-btn" data-a="editScript">Edit</button>' +
          (S.order ? '<button class="pick-btn" data-a="openTweak">Tweak</button>' : '<button class="pick-btn locked" data-a="tweakLocked" aria-disabled="true">Tweak</button>') + '</div>' +
          (S.order ? '' : '<p class="small tweak-note">AI script tweaks unlock once your order is placed (' + (pkg().rewrites >= 99 ? 'unlimited' : pkg().rewrites) + ' included with ' + esc(pkg().name) + '). Until then, tap <b>Edit</b> to change any word yourself.</p>'))) +
        '<p class="small" style="margin:0">You can keep editing until you create your spot. The scenes are a guide, not a test: if you can\'t film something exactly as written, we\'ll give you easy alternatives.</p></div>' +
        '<button class="back-link" data-a="unselect">‹ Back to scripts</button>';
    } else if (c) {
      body = '<div class="selected"><span class="label">CONCEPT SELECTED · STEP 1 OF 2 ✓</span><b>' + esc(c[0]) + '</b><span class="sel-log">' + esc(c[1]) + '</span>' +
        '</div><button class="back-link" data-a="unpick">‹ Back to concepts</button>' +
        (S.scriptsAsked === c[0] || (S.aiScripts && S.aiScripts[c[0]])
          ? '<div class="step-head"><span class="label">STEP 2 OF 2 · CHOOSE THE SCRIPT</span><span class="small">Three ways to tell it, each in a :30 and a :15. <b>Nothing is final:</b> after you choose, you can edit any word or ask for a tweak, right up until you create your spot.</span></div>' + scriptPicker()
          : '<div class="card write-gate"><span class="label">STEP 2 OF 2 · THE SCRIPT</span><b>Happy with "' + esc(c[0]) + '"?</b><span class="small">Our writer will draft three scripts for this concept, each in a :30 and a :15.</span><button class="btn" data-a="writeScripts">Write my scripts</button></div>');
    } else {
      var list = pageItems();
      if (!list.length) body = '<div class="note"><span aria-hidden="true">✦</span><span>Nothing fits that combination yet. Try a different world or humor level.</span></div>';
      else body = list.map(function (it, k) {
        var on = prem() ? S.idea === it[0] : S.story === it[0];
        var tags = prem() && !it[6] ? '<span class="fits">FITS: ' + esc(it[2].join(' · ').toUpperCase()) + ' · ' + esc(WORLD[it[4]].toUpperCase()) + '</span>' : '';
        return '<div class="story concept">' + ((it[6] || it[3] === true) ? '<span class="badge">BUILT FROM YOUR IDEA</span>' : (k === list.filter(function (x) { return x[6] || x[3] === true; }).length ? '<span class="badge">TOP MATCH</span>' : '')) +
          '<b>' + esc(it[0]) + '</b><span>' + esc(fill(it[1])) + '</span>' + tags +
          '<button class="pick-btn" data-a="pick" data-v="' + esc(it[0]) + '">Select this concept</button></div>';
      }).join('');
      var noun = prem() ? 'ideas' : 'stories', last = S.page + 1 >= MAX_ROUNDS || (!aiReady() && S.page + 1 >= tmplRounds());
      body = '<div class="step-head"><span class="label">STEP 1 OF 2 · CHOOSE YOUR CONCEPT</span><span class="small">Pick the idea closest to what you want. You can tweak the words in the next step.</span></div>' + body;
      body += '' +
        '<div class="rounds">' + (S.page > 0 ? '<button class="btn ghost" data-a="prevRound">‹ Previous</button>' : '') +
        '<span class="label">ROUND ' + (S.page + 1) + ' OF ' + MAX_ROUNDS + '</span>' +
        (S.page + 1 < roundCount() ? '<button class="btn ghost" data-a="nextRound">Next ›</button>' : '') + '</div>' +
        (UI.exhausted || (last && S.page + 1 >= roundCount())
          ? '<div class="note"><span aria-hidden="true">✦</span><span>You\'ve seen our best ideas for your business. Most producers pick one by now. Choose the one closest to what you want. You can tweak the words in the next step.</span></div>'
          : (S.page + 1 >= roundCount() ? '<button class="btn ghost" data-a="more">Show me 3 new ' + noun + '</button>' : ''));
    }
    return '<section class="' + cls() + '">' + top(routeChip()) + stage('pre', 2) +
      head(title, prem() ? 'You\'re the creative director. Pick an idea, then choose how it\'s told.' : 'Pick a story, then choose how it\'s told.') +
      recap() + exclusive() + '<div class="stack">' + body + '</div></section>' + foot('NEXT IN PRE-PRODUCTION', 'Your logo', 'Next');
  };
  function scriptPicker() {
    var c = concept();
    if (c && UI.scriptsLoading === c[0]) return '<div class="scripts"><div class="thinking" style="min-height:0;border:none;padding:6px 0"><span class="spark" aria-hidden="true"></span><div><div class="now">Writing your scripts</div><div class="small">Three scripts, written for you. This takes about 30 seconds.</div></div></div></div>' + saveCard();
    var list = scripts(c);
    if (!list.length) {
      if (UI.scriptsError === c[0]) return '<div class="note"><span aria-hidden="true">!</span><span>Our writer hit a snag. Your answers are all saved, so just try again.</span><button class="btn ghost small-btn" style="margin-left:auto" data-a="retryScripts">Try again</button></div>';
      return '<div class="scripts"><div class="thinking" style="min-height:0;border:none;padding:6px 0"><span class="spark" aria-hidden="true"></span><div><div class="now">Writing your voiceovers</div></div></div></div>';
    }
    return '<div class="stack">' + list.map(function (s, i) {
      return '<div class="script-opt card"><div class="row"><span class="label">SCRIPT ' + (i + 1) + ' · ' + esc(s[0].toUpperCase()) + ' · :30</span>' + timeChip(spoken(s[1]), 30) + '</div>' +
        renderScript(s[1]) +
        '<details class="s15"><summary><span class="label">SEE THE :15 VERSION</span>' + timeChip(spoken(s[2]), 15) + '</summary>' + renderScript(s[2]) + '</details>' +
        '<div class="row" style="justify-content:flex-start;gap:14px"><button class="pick-btn" data-a="selectScript" data-v="' + i + '">Choose this script</button><button class="link" data-a="selectEdit" data-v="' + i + '">Choose and edit</button></div></div>';
    }).join('') + '</div>';
  }

  screens.board = function () {
    if (!S.selected) {
      return '<section class="' + cls() + '">' + top(routeChip()) + stage('pre', 3) + head('Your storyboard', '') +
        '<div class="card strong empty"><b>Your storyboard is drawn from your story and script.</b><span class="small">Choose them first.</span><button class="btn" data-a="jump" data-v="creative">Choose my ' + (prem() ? 'idea' : 'story') + '</button></div></section>';
    }
    if (!S.board) { S.board = defaultBoard(); save(); }
    var times = ['00:00', '00:05', '00:10', '00:15', '00:21', '00:26'], colors = ['#1E2A4A', '#3A3550', '#24304F', '#5A4632', '#8A6A3A', '#FFFFFF'];
    var img = S.boardImg && S.boardImg.c === (concept() || [''])[0] ? S.boardImg.url : '';
    var frames = S.board.map(function (f, i) {
      var fixed = i === 2 || i === 5;
      var bg = img ? 'background-color:#EEE;background-image:url(' + esc(img) + ');background-size:200% 300%;background-position:' + (i % 2) * 100 + '% ' + Math.floor(i / 2) * 50 + '%;color:#1B1A16'
        : 'background:' + colors[i] + (i === 5 ? ';border:1px dashed #B8AE98;color:#1B1A16' : '');
      var lg = i === 5 && logoUrl() ? '<img class="end-logo" src="' + logoUrl() + '" alt="Your logo">' : '';
      return '<div class="frame"><div class="pic' + (img ? ' sketch' : '') + '" style="' + bg + '"><span class="tc">' + times[i] + '</span>' + (fixed ? '<span title="Keeps the concept on track">🔒</span>' : '') + lg + '</div>' +
        '<label class="mini">WHAT WE SEE<textarea rows="2" data-board="' + i + '" data-k="a"' + (fixed ? ' readonly' : '') + '>' + esc(f.a) + '</textarea></label>' +
        '<label class="mini">WHAT WE HEAR<textarea rows="2" data-board="' + i + '" data-k="v">' + esc(f.v) + '</textarea></label></div>';
    }).join('');
    var vo = S.board.map(function (f) { return f.v; }).join(' ');
    return '<section class="' + cls() + '">' + top(routeChip()) + stage('pre', 3) + poster() +
      head('Your storyboard', 'Your story, frame by frame. Tap any line to rewrite it. The 🔒 frames keep the concept on track.') +
      (UI.sketching ? thinkingBox() : (img ? '' : sketchGate())) +
      '<div class="row"><span class="label">VOICEOVER LENGTH</span><span id="boardTime">' + timeChip(vo) + '</span></div>' +
      '<div class="board">' + frames + '</div>' +
      (img && !UI.sketching ? '<div class="row" style="justify-content:flex-start;gap:16px"><a class="link small" href="' + esc(img) + '" target="_blank" rel="noopener">View the full sheet</a>' +
        (S.redraws < 2 ? '<button class="link small" data-a="redraw">Redraw sketches (' + (2 - S.redraws) + ' left)</button>' : '') + '</div>' : '') +
      '<div id="boardNotes">' + boardNotes().map(function (n) { return warnBox('', n); }).join('') + '</div>' +
      '<button class="btn ghost" data-a="resetBoard">Undo my edits</button></section>' + foot('KEY DECISION', 'Approve your storyboard', 'Approve');
  };

  function sketchGate() {
    return '<div class="card sketch-gate"><span class="label">SEE IT SKETCHED</span><b>We\'ll draw all six frames of your storyboard.</b>' +
      (S.saveToken ? '' : '<label class="field">Your email<input type="email" data-in="email" value="' + esc(S.email) + '" placeholder="you@yourbusiness.com" autocomplete="email" inputmode="email"></label>') +
      '<button class="btn" data-a="sketch">Sketch my storyboard</button>' +
      '<p class="small" style="margin:0">We\'ll only use your email to follow up about your spot.</p></div>';
  }
  function sketch(isRedraw) {
    if (UI.sketching) return;
    if (!validEmail(S.email)) return toast('Add your email to see the sketches.', '!');
    startSave(true);
    var c = concept(); if (!c || !S.board) return;
    UI.sketching = true; UI.thinking = { lines: ['Reading your six frames', 'Sketching the opening shot', 'Drawing ' + biz() + ' into the story', 'Inking the end card'], i: 0 }; render();
    var tick = setInterval(function () { if (UI.thinking && UI.thinking.i < UI.thinking.lines.length - 1) { UI.thinking.i++; render(); } }, 2500);
    var done = function (msg) { clearInterval(tick); UI.sketching = false; UI.thinking = null; save(); render(); if (msg) toast(msg); };
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null, t = setTimeout(function () { if (ctrl) ctrl.abort(); }, 120000);
    fetch(CFG.storyboardEndpoint || 'api/storyboard.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctrl ? ctrl.signal : undefined,
      body: JSON.stringify({ email: S.email.trim(), inputs: aiInputs(), concept: { title: c[0], logline: c[1] }, frames: S.board.map(function (f) { return { a: f.a }; }) }) })
      .then(function (r) { clearTimeout(t); return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (x) {
        if (x.ok && x.d && x.d.url) { S.boardImg = { url: x.d.url, c: c[0] }; if (isRedraw) S.redraws++; mailBoard(c, x.d.url); return done('Your storyboard is sketched.' + (S.saveToken ? ' We emailed it to you too.' : '')); }
        var e = x.d && x.d.error;
        done(e === 'not_configured' ? 'Storyboard sketches aren\'t switched on yet.' : (e === 'daily_limit' || e === 'slow_down' ? 'That\'s a lot of sketching for now. Try again later.' : 'Couldn\'t sketch it just now. Try again in a moment.'));
      })
      .catch(function () { done('Couldn\'t sketch it just now. Try again in a moment.'); });
  }
  function phaseBanner(t) { return '<div class="banner"><b>' + t[0] + '</b><span>' + t[1] + '</span></div>'; }

  screens.logo = function () {
    var sw = S.colors.map(function (c, i) {
      return '<label class="swatch"><input type="color" data-color="' + i + '" value="' + esc(c) + '" aria-label="Brand color ' + (i + 1) + '"><span>' + esc(c.toUpperCase()) + '</span></label>';
    }).join('') + (S.colors.length < 6 ? '<button class="drop" style="min-height:44px;height:44px" data-a="addColor" aria-label="Add a color">+</button>' : '');
    return '<section class="' + cls() + '">' + top(routeChip()) + stage('pre', 0) +
      head('Your logo and colors', 'Upload once. Your logo goes on the end of your storyboard and every version of your spot.') +
      '<div class="card"><span class="label">YOUR LOGO</span><div class="logo-row"><div class="logo-box">' + (logoUrl() ? '<img src="' + logoUrl() + '" alt="Your logo">' : '<span class="label">' + (S.logoDone ? '✓' : 'LOGO') + '</span>') + '</div>' +
        '<label class="drop" style="flex:1;min-height:56px">' + (S.logoDone ? 'Replace logo' : 'Upload your logo') + '<input type="file" accept="image/*" data-file="logo"></label></div>' +
        '<p class="small" style="margin:0">A PNG with a transparent background looks best.</p></div>' +
      '<div class="card"><span class="label">YOUR COLORS</span><div class="swatches">' + sw + '</div>' +
        '<label class="field">Add a color by hex code<input id="hexIn" placeholder="#1F3B5C" autocomplete="off"></label><p class="small" style="margin:0">Pantone numbers are matched to the closest on-screen color.</p></div>' +
      '</section>' + foot('NEXT IN PRE-PRODUCTION', 'Your storyboard', 'Next');
  };
  function jingleCard() {
    var on = S.music === 'jingle';
    return '<div class="card' + (on ? ' strong' : '') + '"><span class="label">HAVE A JINGLE OR THEME SONG?</span>' +
      (S.jingleName ? '<span><b>' + (on ? '✓ ' : '') + esc(S.jingleName) + '</b></span><span class="small">' + (on ? 'We\'ll use your jingle as the music.' : 'Uploaded. Tap below to use it as your music.') + '</span>' +
        (on ? '' : '<button class="pick-btn" data-a="choose" data-f="music" data-v="jingle">Use my jingle</button>')
        : '<span class="small">Upload it and we\'ll build the music around it. MP3, M4A or WAV, or a video with it in.</span>') +
      '<label class="link" style="position:relative">' + (S.jingleName ? 'Replace it' : 'Upload my jingle') + '<input type="file" class="hidden-file" accept="audio/*,video/*" data-file="jingle"></label></div>';
  }
  function logoUrl() { return media.logo || S.logoThumb || ''; }

  // The shot plan comes from the script the guest chose: which shots, in what order, filmed or AI-made.
  // Template stories (no AI shot plan) fall back to a simple four-shot list.
  var SIZE_GUIDE = { wide: 'Keep the whole scene in the box', medium: 'People from the waist up', close: 'Fill the box with it' };
  function sizeOf(t) { var m = String(t).match(/^\s*(WIDE|MEDIUM|CLOSE[- ]?UP)\b\s*[:.\-–—]*\s*/i); return m ? [m[1].toUpperCase().replace(' ', '-').replace('CLOSEUP', 'CLOSE-UP'), String(t).slice(m[0].length)] : ['', String(t)]; }
  function shotPlan() {
    var c = concept(), sh = c && S.aiShots && S.aiShots[c[0]];
    if (sh) return sh.map(function (f, i) { var sz = sizeOf(f.shot); return { i: i, by: f.by === 'ai' && S.pkg === 'screentest' ? 'film' : f.by, size: sz[0], title: sz[1].charAt(0).toUpperCase() + sz[1].slice(1), text: '', how: f.how, alt: f.alt }; });
    var fr = boardFrames();
    return [
      { i: 0, by: 'ai', size: '', title: 'The opener', text: 'The attention-grabbing first few seconds, made by AI from your idea.', frame: fr && fr[0] },
      { i: 1, by: 'film', size: 'WIDE', title: 'Your place', text: 'Your building, sign or entrance.', how: 'Prop the phone across the street, start the 10-second timer and step out of the way. Or hand it to a helper.', alt: 'Your sign up close, your front door opening, or your truck pulling in.' },
      { i: 2, by: 'film', size: 'MEDIUM', title: 'Your team at work', text: 'Hands busy, faces relaxed. Real work beats posing.', how: 'Stand about six feet back. Ask them to keep working and ignore you.', alt: 'Just your own hands at work, or you walking through your space.' },
      { i: 3, by: 'film', size: 'CLOSE-UP', title: 'The detail', text: 'Tools, product, or the finished job, up close.', how: 'Get close, hold still, and let your hands do the moving. Near a window is best.', alt: 'A photo of your product or finished work works too.' },
      { i: 4, by: 'film', size: 'MEDIUM', title: 'The payoff', text: 'A happy customer, or a before-and-after.', how: 'A customer who loves you, a handshake, or the finished job. Ask permission first.', alt: 'A before-and-after, a thank-you card, or you smiling at the camera.' },
      { i: 5, by: 'ai', size: '', title: 'The closer', text: 'Calls back the opener, then lands your logo and call to action.', frame: fr && fr[5] }
    ];
  }
  // The first family they chose decides the first take; adding the other family asks for a second take (or a crop).
  function primaryVert() { return S.runs === 'social'; }
  function wantTV() { return S.runs !== 'social' || !!S.addOther; }
  function wantSocial() { return S.runs === 'social' || S.runs === 'both' || !!S.addOther; }
  function bothFams() { return wantTV() && wantSocial(); }
  function orient() { return bothFams() ? 'both' : primaryVert() ? 'vert' : 'land'; }
  function holdLabel() { return { vert: 'PHONE UPRIGHT', both: primaryVert() ? 'UPRIGHT + SIDEWAYS' : 'SIDEWAYS + UPRIGHT', land: 'PHONE SIDEWAYS' }[orient()]; }
  function shotFull(i) { return !!S.shotsDone[i] && (!bothFams() || S.secondMode === 'crop' || !!(S.shotsDoneV || {})[i]); }
  function firstName() { return primaryVert() ? 'Social, upright' : 'TV, sideways'; }
  function secondName() { return primaryVert() ? 'TV, sideways' : 'Social, upright'; }
  function filmRows() { return shotPlan().filter(function (r) { return r.by === 'film'; }); }
  function shotsNeeded() { return filmRows().length; }
  function shotsFilmed() { return filmRows().filter(function (r) { return shotFull(r.i); }).length; }
  function boardFrames() { var c = concept(); return (c && S.aiFrames && S.aiFrames[c[0]]) || null; }
  function aiRow(title, text, frame, locked, tile, label) {
    return '<div class="loc ai' + (locked ? ' locked' : '') + '"><div class="loc-tile"><div class="ph ai-ph">' + (locked ? 'ON-AIR' : (tile || 'AI')) + '</div></div><div class="loc-body"><span class="label">' + (locked ? 'INCLUDED WITH ON-AIR' : (label || 'AI MAKES THIS · NOTHING TO FILM')) + '</span><b>' + esc(title) + '</b>' + (text ? '<span class="small">' + esc(text) + '</span>' : '') +
      (frame ? '<span class="frame-line">From your storyboard: ' + esc(frame) + '</span>' : '') +
      (locked ? '<button class="link" data-a="set" data-f="pkg" data-v="onair">Add AI-made moments with On-Air</button>' : '') + '</div></div>';
  }
  screens.locations = function () {
    var plan = shotPlan(), basic = S.pkg === 'screentest', n = 0, cta = S.ctaDetail.trim() ? ctaLine().replace(/\.$/, '') : 'your call to action';
    if (!S.shotNotes) S.shotNotes = {};
    var rows = plan.map(function (r) {
      if (r.by === 'card') return aiRow('End card', 'Your logo and "' + cta + '".', '', false, 'LOGO', 'WE MAKE THIS · NOTHING TO FILM');
      if (r.by === 'ai') return aiRow(r.title, r.text, r.frame, basic);
      n++;
      var i = r.i, m = media.shots[i], has = shotFull(i), first = !!S.shotsDone[i], V = (S.shotsDoneV || {})[i];
      var tile = tileFor(has, m && m.thumb, 'SHOT ' + n);
      return '<div class="loc' + (has ? ' ok' : '') + '"><div class="loc-tile">' + tile + '</div><div class="loc-body"><span class="label">YOU FILM' + (r.size ? ' · ' + esc(r.size) : '') + ' · ' + holdLabel() + '</span><b>' + esc(r.title) + '</b>' + (r.text ? '<span class="small">' + esc(r.text) + '</span>' : '') +
        (r.how ? '<span class="howto">' + esc(r.how) + '</span>' : '') +
        '<button class="alt-link" data-a="altShot" data-v="' + i + '">Need another option?</button>' +
        (UI.shotErr && UI.shotErr[i] ? '<span class="timing over">' + esc(UI.shotErr[i]) + '</span>' : S.shotNotes[i] ? '<span class="timing near">' + esc(S.shotNotes[i]) + '</span>' : '') +
        (bothFams() && first ? (function () { var crop = V === 'crop' || (!V && S.secondMode === 'crop'); return '<span class="takes"><span>' + firstName() + ' ✓</span><span>' + secondName() + ' ' + (crop ? (primaryVert() ? '· using your upright shot' : '· we\'ll crop it') : V ? '✓' : '○') + '</span></span>' +
          (V && V !== 'crop' ? '' : '<button class="btn small-btn" data-a="filmShotV" data-v="' + i + '">' + (primaryVert() ? 'Now film it sideways for TV' : 'Now film it upright for social') + '</button>'); })() : '') +
        '<div class="shot-btns"><button class="btn small-btn' + (bothFams() && first && !V ? ' ghost' : '') + '" data-a="filmShot" data-v="' + i + '">' + (first ? 'Film again' : 'Film it') + '</button>' +
        '<label class="link">' + (has ? 'or replace from camera roll' : 'or upload') + '<input type="file" class="hidden-file" accept="image/*,video/*" data-file="shot" data-i="' + i + '"></label></div></div></div>';
    }).join('');
    var upsell = basic && S.aiShots && concept() && S.aiShots[concept()[0]] ? aiRow('AI-made moments', 'Two short AI scenes that make your spot stand out.', '', true) : '';
    return '<section class="' + cls() + '">' + top(routeChip()) + phaseBanner(['GREENLIT ✓', 'Story and storyboard approved.']) + stage('prod', 0) +
      head('Film your shots', 'Everything to film is on this page, written from your script. You film ' + shotsNeeded() + ' short shots, about 5 seconds each, ' + { vert: 'phone upright for social', both: primaryVert() ? 'first upright for social, then sideways for TV' : 'first sideways for TV, then upright for social', land: 'phone sideways' }[orient()] + '. We clean them up: steadier, sharper and color-matched.') +
      '<div class="note"><span aria-hidden="true">✦</span><span><b>Don\'t have everything exactly as scripted?</b> That\'s normal. These shots are a guide, not a test. Film what you have, use the backup ideas under each shot, and we\'ll make it work.</span></div>' +
      saveCard(true) + '<div class="shotlist"><span class="label">' + shotsFilmed() + ' OF ' + shotsNeeded() + ' SHOTS FILMED</span>' + upsell + rows + '</div>' +
      '<div class="card"><span class="label">EXTRA FOOTAGE · OPTIONAL</span><label class="drop">' + (S.extras ? S.extras + ' added · add more' : '+ Add more photos or clips') + '<input type="file" accept="image/*,video/*" multiple data-file="extra"></label></div>' +
      (media.warn ? warnBox('', media.warn) : '') +
      linesSection() +
      '<div class="card strong"><span class="label">RIGHTS & RELEASES · NEEDED BEFORE WE GENERATE</span>' +
        '<label class="check"><input type="checkbox" data-check="releaseChecked"' + (S.releaseChecked ? ' checked' : '') + '><span>I own or have permission to use everything I upload or record: the places, logos, photos and footage. Every person shown has agreed to appear in this ad.</span></label>' +
        '<label class="field sig">Type your full name to sign<input data-in="releaseName" value="' + esc(S.releaseName) + '" autocomplete="name" placeholder="Your full name"></label>' +
        '<p class="small" style="margin:0">' + (S.releaseDate ? 'Signed ' + esc(S.releaseDate) + '. ' : '') + 'Typing your name counts as your signature.</p></div>' +
      '</section>' + foot('NEXT: POST-PRODUCTION', 'Wrap production', 'Wrap production');
  };
  function linesSection() {
    var sc = scenes(); if (!scriptHasOnCamera()) return '';
    var rows = sc.map(function (s, i) {
      var d = S.takes[i], tm = timing(d, s[4]);
      return '<div class="loc' + (d ? ' ok' : '') + '"><div class="loc-tile">' + tileFor(!!d, null, 'LINE ' + (i + 1)) + '</div><div class="loc-body"><span class="label">YOU ON CAMERA · ' + esc(s[0].toUpperCase()) + ' · ~' + s[4] + 's</span>' +
        '<b class="say">"' + esc(s[3]) + '"</b><span class="small">' + esc(s[1]) + '. ' + esc(s[2]) + '</span>' +
        (d && d !== true ? '<span class="timing ' + tm[0] + '">' + esc(tm[1]) + '</span>' : '') +
        '<div class="shot-btns"><button class="btn small-btn" data-a="filmLine" data-v="' + i + '">' + (d ? 'Film again' : 'Film it') + '</button><button class="link" data-a="roll" data-v="' + i + '">or use the teleprompter</button></div></div></div>';
    }).join('');
    return '<div class="shotlist"><span class="label">YOUR LINES ON CAMERA · OPTIONAL</span>' +
      '<p class="small" style="margin:0">Your script has you saying ' + (sc.length === 1 ? 'one short line' : sc.length + ' short lines') + ' on camera. Skip any of them and our narrator says it instead.</p>' + rows + '</div>';
  }
  function tileFor(done, thumbUrl, label) {
    if (thumbUrl) return '<img src="' + thumbUrl + '" alt="">' + (done ? '<span class="got-check" aria-label="Captured">✓</span>' : '');
    return done ? '<div class="ph got"><span class="got-check" aria-label="Captured">✓</span></div>' : '<div class="ph">' + label + '</div>';
  }

  // On-camera scenes are the lines in the chosen script spoken on camera (any speaker except a V.O./narrator).
  // Each scene keeps the action line just before it as its direction. Template scripts with no on-camera lines
  // get one optional sign-off.
  function scenes() {
    var bl = parseScript(scriptText()), out = [], lastAct = '', cue = '', aiScene = false;
    bl.forEach(function (b) {
      if (b.k === 'scene') { aiScene = /\(AI\)/i.test(b.t); lastAct = ''; }
      if (b.k === 'action') lastAct = b.t;
      if (b.k === 'cue') cue = b.t;
      var onCam = /ON CAMERA|O\.C\./i.test(cue) || (!aiScene && !/V\.?O\.?|NARRATOR|O\.?S\.?/i.test(cue));
      if (b.k === 'dia' && cue && onCam) {
        var who = cue.replace(/\(.*\)/g, '').trim(), size = /CLOSE/i.test(lastAct) ? 'Close-up' : /WIDE/i.test(lastAct) ? 'Wide' : 'Medium';
        out.push([size, who.charAt(0) + who.slice(1).toLowerCase(), (lastAct ? lastAct + ' ' : '') + 'Phone at eye level, propped or held by a helper. Look right at the lens.', b.t]);
      }
    });
    if (!out.length) out.push(['Close-up', 'Optional sign-off', 'Phone at eye level, an arm\'s length away. Big smile, then hold it for two seconds.', ctaLine()]);
    return out.slice(0, 6).map(function (s) { s.push(Math.max(2, secs(s[3]) + 1)); return s; });
  }
  // A different script means a different shot list and different lines, so earlier footage is cleared (same script keeps it).
  function resetCapture(v) {
    var c = concept(), k = (c ? c[0] : '') + '|' + v;
    if (S.capKey && S.capKey !== k) { S.takes = {}; media.takes = {}; S.shotsDone = {}; S.shotNotes = {}; media.shots = {}; }
    S.capKey = k;
  }
  function scriptHasOnCamera() { var sc = scenes(); return !(sc.length === 1 && sc[0][1] === 'Optional sign-off'); }
  screens.camera = function () {
    var sc = scenes(), done = 0; sc.forEach(function (s, i) { if (S.takes[i]) done++; });
    var cur = 0; while (cur < sc.length && S.takes[cur]) cur++;
    var intro = done === 0 ? '<div class="card intro-cam"><span class="label">HOW IT WORKS · OPTIONAL</span><b style="font-size:18px">You\'re the star. It takes about 2 minutes.</b>' +
      '<ol class="how"><li><b>Prop your phone at eye level.</b> A stack of books works. Below your chin is the least flattering angle there is.</li><li><b>Tap a scene.</b> Your camera opens with your line right under the lens.</li><li><b>We count you in.</b> 3, 2, 1, then a few seconds of you. A timer shows how you\'re doing.</li><li><b>Keep it or retake it.</b> As many times as you like. Nobody sees the bloopers.</li></ol></div>' : '';
    var list = sc.map(function (s, i) {
      var d = S.takes[i], now = i === cur, tm = timing(d, s[4]);
      return '<div class="scene' + (d ? ' ok' : '') + (now ? ' now' : '') + '"><div class="scene-head"><span class="label">SCENE ' + (i + 1) + ' · ' + esc(s[0].toUpperCase()) + ' · ~' + s[4] + 's</span>' + (d ? '<span class="label" style="color:#2C7A47">IN THE CAN ✓</span>' : '') + '</div>' +
        '<b>' + esc(s[1]) + '</b><span class="say">"' + esc(s[3]) + '"</span>' + (now || d ? '<span class="small">' + esc(s[2]) + '</span>' : '') +
        (d && d !== true ? '<span class="timing ' + tm[0] + '">' + esc(tm[1]) + '</span>' : '') +
        '<button class="btn' + (now ? '' : ' ghost') + '" data-a="roll" data-v="' + i + '">' + (d ? 'Retake' : (now ? 'Roll camera' : 'Record this one')) + '</button></div>';
    }).join('');
    return '<section class="' + cls() + '">' + top(routeChip()) + stage('prod', 1) +
      head('You on camera', done === sc.length ? 'All your scenes are in the can. You were great.' : scriptHasOnCamera() ? 'These are the lines your script gives you on camera. They show up on screen, so there\'s nothing to memorize.' : 'Your script is all voiceover, so you don\'t need to be on camera. Want to appear anyway? Record a quick sign-off.') +
      intro + '<div class="stack">' + list + '</div>' +
      '<p class="small" style="margin:0">Not feeling it today? Skip it. We\'ll build your spot from your locations and voiceover.</p>' +
      '</section>' + foot('PRODUCTION', done ? done + ' of ' + sc.length + ' in the can' : 'Wrap production', done === 0 ? 'Skip for now' : 'Wrap production');
  };

  function playBtn(action, v, label) { return '<span class="ring play-btn" data-a="' + action + '" data-v="' + v + '" role="button" tabindex="0" aria-label="Play ' + esc(label) + '"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path class="pl" d="M3 1.5v11l9-5.5z" fill="#1B1A16"/><path class="st" d="M3 3h8v8H3z" fill="#1B1A16"/></svg></span>'; }

  screens.music = function () {
    var rec = MUSIC.filter(function (m) { return m[3].indexOf(S.tone) > -1; })[0] || MUSIC[0];
    var list = MUSIC.map(function (m) {
      return '<div class="voice"' + pressed(S.music === m[0]) + '>' + playBtn('playMusic', m[0], m[1]) +
        '<button class="pick" data-a="choose" data-f="music" data-v="' + m[0] + '"><b style="font-size:15px">' + esc(m[1]) + '</b>' + (m === rec ? ' <span class="badge mini-badge">FITS YOUR TONE</span>' : '') + '<br><span class="small">' + esc(m[2]) + '</span></button>' +
        (S.music === m[0] ? '<span class="label" style="color:#8A5A00">SELECTED</span>' : '') + '</div>';
    }).join('');
    return '<section class="' + cls() + '">' + top(routeChip()) + phaseBanner(['IN THE CAN ✓', 'Footage captured. Welcome to the edit suite.']) + stage('post', 0) +
      head('Score your spot', 'Tap ▶ to hear a sketch of each style, then pick one. We\'ll cut the final track to your story.') +
      '<div class="card"><span class="label">MUSIC</span><div>' + list + '</div><p class="small" style="margin:0">Previews are rough sketches of the style. Your spot gets a fully produced track.</p></div>' +
      jingleCard() +
      '<div class="card muted"><span class="label">ORIGINAL JINGLE · COMING SOON</span><span class="small">A custom jingle with your name in it.</span></div>' +
      fixNote() + '</section>' + foot('NEXT IN POST-PRODUCTION', 'Voiceover', 'Next');
  };

  screens.sound = function () {
    if (prem()) return screens.music();
    var rec = MUSIC.filter(function (m) { return m[3].indexOf(S.tone) > -1; }), pickM = rec.concat(MUSIC.filter(function (m) { return rec.indexOf(m) < 0; })).slice(0, 3);
    var vRec = { Heartfelt: 'warm', Funny: 'bright', Bold: 'deep', Inspiring: 'warm', Calm: 'warm' }[S.tone] || 'warm';
    if (!S.music) S.music = pickM[0][0];
    if (!S.voice) S.voice = vRec;
    var ml = pickM.map(function (m, i) {
      return '<div class="voice"' + pressed(S.music === m[0]) + '>' + playBtn('playMusic', m[0], m[1]) +
        '<button class="pick" data-a="choose" data-f="music" data-v="' + m[0] + '"><b style="font-size:15px">' + esc(m[1]) + '</b>' + (i === 0 ? ' <span class="badge mini-badge">MATCHED</span>' : '') + '<br><span class="small">' + esc(m[2]) + '</span></button>' +
        (S.music === m[0] ? '<span class="label" style="color:#8A5A00">SELECTED</span>' : '') + '</div>';
    }).join('');
    var vl = VOICES.slice(0, 3).map(function (v) {
      return '<div class="voice"' + pressed(S.voice === v[0]) + '>' + playBtn('playVoice', v[0], v[1]) +
        '<button class="pick" data-a="choose" data-f="voice" data-v="' + v[0] + '"><b style="font-size:15px">' + esc(v[1]) + '</b>' + (v[0] === vRec ? ' <span class="badge mini-badge">MATCHED</span>' : '') + '<br><span class="small">' + esc(v[2]) + '</span></button>' +
        (S.voice === v[0] ? '<span class="label" style="color:#8A5A00">SELECTED</span>' : '') + '</div>';
    }).join('');
    var txt = spoken(scriptText()), est = secs(txt), tm = timing(S.voiceSecs, est);
    return '<section class="' + cls() + '">' + top(routeChip()) + phaseBanner(['IN THE CAN ✓', 'Footage captured. Welcome to the edit suite.']) + stage('post', 0) +
      head('Music & voice', 'We matched these to your story. Tap ▶ to hear them, or just keep ours.') +
      '<div class="card"><span class="label">MUSIC</span><div>' + ml + '</div></div>' +
      jingleCard() +
      '<div class="card"><span class="label">NARRATOR</span><div>' + vl + '</div>' +
        '<button class="link" style="text-align:left;padding:0" data-a="recordVoice">' + (S.voice === 'own' ? 'Recorded ✓ · Record again' : 'Or read it yourself') + '</button>' +
        (S.voice === 'own' && S.voiceSecs ? '<span class="timing ' + tm[0] + '">' + esc(tm[1]) + '</span>' : '') +
        '<p class="small" style="margin:0">Previews are rough. Your spot gets a fully produced track and a professional voice.</p></div>' +
      fixNote() + '</section>' + foot('NEXT IN POST-PRODUCTION', 'Versions', 'Next');
  };
  screens.voiceover = function () {
    var txt = spoken(scriptText()) || (S.board || []).map(function (f) { return f.v; }).join(' '), est = secs(txt);
    var list = VOICES.map(function (v) {
      return '<div class="voice"' + pressed(S.voice === v[0]) + '>' + playBtn('playVoice', v[0], v[1]) +
        '<button class="pick" data-a="choose" data-f="voice" data-v="' + v[0] + '"><b style="font-size:15px">' + esc(v[1]) + '</b><br><span class="small">' + esc(v[2]) + '</span></button>' +
        (S.voice === v[0] ? '<span class="label" style="color:#8A5A00">SELECTED</span>' : '') + '</div>';
    }).join('');
    var tm = timing(S.voiceSecs, est);
    return '<section class="' + cls() + '">' + top(routeChip()) + stage('post', 1) +
      head('The voiceover', 'Cast the voice your customers will hear, or read it yourself. Nobody knows your business like you do.') +
      '<div class="card"><span class="label">CAST A NARRATOR</span><div>' + list + '</div><p class="small" style="margin:0">▶ plays a rough preview with your device\'s voice. Your spot gets a professional voice.</p></div>' +
      '<div class="card' + (S.voice === 'own' ? ' strong' : '') + '"><div class="row"><span class="label">OR READ IT YOURSELF</span>' + timeChip(txt) + '</div><p class="script">' + esc(txt) + '</p>' +
        (S.voice === 'own' && S.voiceSecs ? '<span class="timing ' + tm[0] + '">' + esc(tm[1]) + '</span>' : '') +
        '<button class="btn' + (S.voice === 'own' ? ' ghost' : '') + '" data-a="recordVoice">' + (S.voice === 'own' ? 'Recorded ✓ · Record again' : '🎙 Record my voiceover') + '</button>' +
        '<p class="small" style="margin:0">Audio only. Quiet room, phone a hand\'s width from your mouth. Aim for about ' + est + ' seconds.</p></div>' +
      fixNote() + '</section>' + foot('NEXT IN POST-PRODUCTION', 'Versions', 'Next');
  };

  // Titles are handled by us: every version ends with the logo and the call to action from Strategy.
  function vTicks() { if (!S.vTicks) S.vTicks = {}; return S.vTicks; }
  function baseSet() { return primaryVert() ? SOCSET : TVSET; }
  function otherSet() { return primaryVert() ? TVSET : SOCSET; }
  function otherName() { return primaryVert() ? 'TV' : 'social'; }
  function initPicks() { var t = vTicks(); if (!t._init) { baseSet().forEach(function (f) { t[f[0]] = S.pkg !== 'screentest' || f === baseSet()[0]; }); if (bothFams()) otherSet().forEach(function (f) { t[f[0]] = S.pkg !== 'screentest'; }); t._init = true; } return t; }
  function picked() { var t = vTicks(); return baseSet().concat(bothFams() ? otherSet() : []).filter(function (f) { return t[f[0]]; }); }
  function allTicked() { return picked().length > 0; }
  function otherPrice() { return CFG.otherFormatPrice || 49; }
  function spanishPrice() { return CFG.spanishPrice || 99; }
  function subsPrice() { return CFG.subtitlesPrice || 49; }
  function langPrice() { return S.lang === 'es' ? spanishPrice() : S.lang === 'es-sub' ? subsPrice() : 0; }
  function addOns() { return (bothFams() ? otherPrice() : 0) + langPrice(); }
  function orderTotal() { return pkg().price + addOns(); }
  function versionsLine() { var n = picked().length; return (bothFams() ? 'TV + social' : primaryVert() ? 'Social' : 'TV') + ' · ' + n + ' version' + (n === 1 ? '' : 's') + (S.lang === 'es' ? ' + Spanish' : S.lang === 'es-sub' ? ' + Spanish subtitles' : ''); }
  function fmtRows(set) {
    var t = vTicks(), one = S.pkg === 'screentest';
    return set.map(function (f) { return '<label class="check fmt-check"><input type="' + (one ? 'radio" name="onefmt' : 'checkbox') + '" data-vtick="' + f[0] + '"' + (t[f[0]] ? ' checked' : '') + '><span>' + esc(f[1]) + '</span></label>'; }).join('');
  }
  screens.versions = function () {
    var p = pkg(); initPicks();
    var n = picked().length, cta = S.ctaDetail.trim() ? ctaLine().replace(/\.$/, '') : 'your call to action', one = S.pkg === 'screentest';
    var base = '<div class="card"><div class="row"><span class="label">' + (primaryVert() ? 'SOCIAL' : 'TV') + ' · INCLUDED WITH ' + esc(p.name.toUpperCase()) + '</span><span class="small">' + n + ' picked</span></div>' +
      (one ? '<p class="small" style="margin:0">Screen Test includes one version. Pick yours.</p>' : '') + fmtRows(baseSet()) +
      (primaryVert() ? '<p class="small" style="margin:0">English captions included, since most social is watched with the sound off.</p>' : '') + '</div>';
    var other = bothFams()
      ? '<div class="card strong"><div class="row"><span class="label">' + otherName().toUpperCase() + ' · +' + money(otherPrice()) + '</span>' + (S.runs === 'both' ? '' : '<button class="link" data-a="addOther" data-v="0">Remove</button>') + '</div>' + fmtRows(otherSet()) +
        (!primaryVert() ? '<p class="small" style="margin:0">English captions included on social versions.</p>' : '') + '</div>'
      : '<div class="card"><span class="label">' + (primaryVert() ? 'WANT A TV VERSION TOO? · +' : 'ADD SOCIAL · +') + money(otherPrice()) + '</span>' +
        '<span class="small">' + (primaryVert() ? 'TV :30, TV :15, YouTube 16:9 and audio for radio.' : 'Vertical for Reels, TikTok and Shorts, plus square for Facebook and Instagram, with English captions.') + '</span>' +
        '<button class="pick-btn" data-a="addOther" data-v="1">' + (primaryVert() ? 'Add TV' : 'Add social') + '</button></div>';
    var lang = UI.langOpen || S.lang
      ? '<div class="card"><span class="label">ANOTHER LANGUAGE</span>' +
        [['', 'English only'], ['es', 'Spanish version · +' + money(spanishPrice()) + '. A Spanish narrator and Spanish on-screen words. Best for TV.'], ['es-sub', 'Spanish subtitles · +' + money(subsPrice()) + '. English audio with Spanish words on screen. Good for social.']]
          .map(function (o) { return '<label class="check fmt-check"><input type="radio" name="lang" data-lang="' + o[0] + '"' + ((S.lang || '') === o[0] ? ' checked' : '') + '><span>' + esc(o[1]) + '</span></label>'; }).join('') +
        '<p class="small" style="margin:0">Anything you say on camera keeps your own voice, with Spanish subtitles.</p></div>'
      : '<button class="link" style="align-self:flex-start;padding:0" data-a="langOpen">Need another language?</button>';
    return '<section class="' + cls() + '">' + top(routeChip()) + stage('post', postIds().indexOf('versions')) +
      head('Versions', 'Pick the versions you want. Only need one? That\'s fine.') + base + other + lang +
      '<p class="small" style="margin:0">Every version ends with your logo and "' + esc(cta) + '".</p>' +
      (n > 1 && bothFams() ? '<div class="card"><span class="label">WHICH SCREEN MATTERS MOST?</span><div class="opts">' + [['tv', 'TV first'], ['social', 'Social first']].map(function (o) { return '<button class="opt" data-a="set" data-f="lead" data-v="' + o[0] + '"' + pressed(S.lead === o[0]) + '>' + o[1] + '</button>'; }).join('') +
        '</div><p class="small" style="margin:0">We cut that version first, and the rest follow its lead.</p></div>' : '') +
      fixNote() + '</section>' + foot('POST-PRODUCTION', 'Last call', 'That\'s a wrap');
  };
  // Adding the other format after filming: recommend filming again in the other orientation, or adapt what they have.
  function addOtherFlow() {
    S.addOther = true; var t = vTicks(); otherSet().forEach(function (f) { t[f[0]] = true; }); save(); render();
    if (!Object.keys(S.shotsDone || {}).length) return toast((primaryVert() ? 'TV' : 'Social') + ' added. +' + money(otherPrice()));
    var pv = primaryVert(), el = document.createElement('div'); el.className = 'wrap-ov'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML = '<div class="wrap-card tease-card shot-sheet"><span class="label" style="color:#F2B33D">' + (pv ? 'TV' : 'SOCIAL') + ' ADDED · +' + money(otherPrice()) + '</span><h2>Film your shots ' + (pv ? 'sideways' : 'upright') + '?</h2>' +
      '<div class="mini-frame medium' + (pv ? '' : ' vert') + '" aria-hidden="true"><span></span></div>' +
      '<p>' + (pv ? 'Your shots were filmed upright for social. For TV, we recommend filming them again with your phone sideways. It takes a few minutes and looks far better.' : 'Your shots were filmed sideways for TV. For the best social version, film them again with your phone upright. It only takes a few minutes.') + '</p>' +
      '<button class="btn" data-t="film">Film them ' + (pv ? 'sideways' : 'upright') + ' (recommended)</button>' +
      '<button class="link" data-t="crop">' + (pv ? 'No thanks, use my upright shots with soft blurred sides' : 'No thanks, crop my sideways shots') + '</button></div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-t]'); if (!b) return; el.remove();
      if (b.getAttribute('data-t') === 'crop') { S.secondMode = 'crop'; save(); render(); return toast(pv ? 'We\'ll adapt your upright shots for TV.' : 'We\'ll crop your shots for social.'); }
      S.secondMode = ''; save(); go('locations'); toast('Tap "' + (pv ? 'Now film it sideways for TV' : 'Now film it upright for social') + '" on each shot.');
    });
  }

  // ---------- rough cut: watch the whole spot before paying ----------
  // Their clips play in script order; AI scenes show as approved key frames (stills with gentle movement);
  // the end card shows their logo and call to action. Narration and music play over it.
  function kfStore() { var c = concept(); if (!c) return {}; S.keyframes = S.keyframes || {}; return S.keyframes[c[0]] = S.keyframes[c[0]] || {}; }
  function kfRedosLeft() { return Math.max(0, (CFG.keyframeRedos || 3) - (S.kfRedos || 0)); }
  function makeKeyframe(r, note) {
    var c = concept(); if (!c || !CFG.keyframeEndpoint) return Promise.resolve(false);
    UI.kfBusy = UI.kfBusy || {}; UI.kfBusy[r.i] = true; render();
    var inp = aiInputs(); inp.tone = tone();
    return fetch(CFG.keyframeEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ shot: r.title, note: note || '', aspect: primaryVert() ? '9:16' : '16:9', concept: { title: c[0], logline: c[1] }, inputs: inp }) })
      .then(function (x) { return x.json().then(function (d) { if (!x.ok) throw new Error(d && d.error || 'http'); return d; }); })
      .then(function (d) { kfStore()[r.i] = d.url; UI.kfBusy[r.i] = false; save(); render(); return true; })
      .catch(function (e) { UI.kfBusy[r.i] = false; UI.kfOff = /not_configured/.test(String(e && e.message)); render(); if (!UI.kfOff) toast('Couldn\'t make that AI scene just now. Try again.', '!'); return false; });
  }
  function makeMissingKeyframes() {
    if (UI.kfOff || !CFG.keyframeEndpoint) return;
    var kf = kfStore(), todo = shotPlan().filter(function (r) { return r.by === 'ai' && !kf[r.i] && !(UI.kfBusy || {})[r.i] && !(S.pkg === 'screentest'); });
    UI.kfBusy = UI.kfBusy || {}; todo.forEach(function (r) { UI.kfBusy[r.i] = true; });
    todo.reduce(function (p, r) { return p.then(function () { return UI.kfOff ? false : makeKeyframe(r); }); }, Promise.resolve());
  }
  function rcSegments() {
    var plan = shotPlan(), n = plan.length || 1, each = Math.round(30 / n * 10) / 10;
    return plan.map(function (r) { return { r: r, d: r.by === 'card' ? Math.max(3, each) : each }; });
  }
  function rcFrame(seg, live) {
    var r = seg.r, kf = kfStore();
    if (r.by === 'card') {
      var bg = (S.colors && S.colors[0]) || '#1B1A16';
      return '<div class="rc-card" style="background:' + esc(bg) + '">' + (logoUrl() ? '<img src="' + logoUrl() + '" alt="">' : '<b>' + esc(biz()) + '</b>') + '<span>' + esc(ctaLine()) + '</span></div>';
    }
    if (r.by === 'ai') {
      if (kf[r.i]) return '<img class="rc-img' + (live ? ' kb' : '') + '" src="' + esc(kf[r.i]) + '" alt=""><span class="rc-tag">AI SCENE</span>';
      return '<div class="rc-ph"><span class="rc-tag">AI SCENE</span><span>' + esc(r.title) + '</span></div>';
    }
    var m = media.shots[r.i];
    if (m && m.kind === 'video' && live) return '<video class="rc-vid" muted playsinline autoplay src="' + URL.createObjectURL(m.file) + '"></video>';
    if (m && m.thumb) return '<img class="rc-img' + (live ? ' kb' : '') + '" src="' + m.thumb + '" alt="">';
    if (m) return '<div class="rc-ph"><span>▶ Your shot</span><span>' + esc(r.title) + '</span></div>';
    return '<div class="rc-ph"><span class="rc-tag">NOT FILMED YET</span><span>' + esc(r.title) + '</span></div>';
  }
  var RC = null;
  function rcStop() {
    if (!RC) return;
    RC.timers.forEach(clearTimeout); if (RC.music) RC.music.nodes.forEach(function (n) { try { n.stop(); } catch (e) {} });
    if (RC.jingle) { RC.jingle.pause(); } if (window.speechSynthesis) window.speechSynthesis.cancel();
    RC = null; var b = document.getElementById('rcPlay'); if (b) b.textContent = '▶ Play my rough cut';
  }
  function rcPlay() {
    if (RC) return rcStop();
    var stage = document.getElementById('rcStage'); if (!stage) return;
    var segs = rcSegments(), t = 0; RC = { timers: [] };
    document.getElementById('rcPlay').textContent = '■ Stop';
    segs.forEach(function (sg, k) {
      RC.timers.push(setTimeout(function () { if (!RC) return; stage.innerHTML = rcFrame(sg, true); stage.style.setProperty('--kb', sg.d + 's'); var cap = document.getElementById('rcCap'); if (cap) cap.textContent = (k + 1) + ' of ' + segs.length; }, t * 1000));
      t += sg.d;
    });
    RC.timers.push(setTimeout(function () { rcStop(); S.rcWatched = true; save(); render(); }, t * 1000 + 300));
    // music: their jingle, or the picked track looped quietly
    if (S.music === 'jingle' && media.jingle) { RC.jingle = new Audio(URL.createObjectURL(media.jingle)); RC.jingle.volume = 0.35; RC.jingle.play().catch(function () {}); }
    else if (S.music) {
      try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) {}
      var loop = function () { if (!RC) return; var m = playMusic(S.music, null, true); if (!m) return; RC.music = m; RC.timers.push(setTimeout(loop, m.len * 1000)); };
      loop();
    }
    // narration (rough voice; the finished spot uses the narrator you picked)
    if (window.speechSynthesis) {
      var u = new SpeechSynthesisUtterance(spoken(scriptText()) || ctaLine()), v = VOICES.filter(function (x) { return x[0] === S.voice; })[0];
      var vs = window.speechSynthesis.getVoices().filter(function (x) { return /^en(-|_)US/i.test(x.lang); });
      if (v && vs.length) { u.voice = vs[{ warm: 0, deep: 1, bright: 2, southern: 3 }[v[0]] % vs.length]; u.pitch = v[3]; u.rate = v[4]; }
      RC.timers.push(setTimeout(function () { if (RC) window.speechSynthesis.speak(u); }, 400));
    }
  }
  screens.roughcut = function () {
    var segs = rcSegments(), kf = kfStore(), ai = shotPlan().filter(function (r) { return r.by === 'ai'; }), basic = S.pkg === 'screentest';
    var missingFilm = shotPlan().filter(function (r) { return r.by === 'film' && !media.shots[r.i]; }).length;
    if (!basic) setTimeout(makeMissingKeyframes, 0);
    var aiList = !ai.length || basic ? '' : '<div class="card"><span class="label">YOUR AI SCENES</span>' +
      (UI.kfOff ? '<p class="small" style="margin:0">AI scene pictures aren\'t switched on yet, so these show as placeholders.</p>' : '') +
      ai.map(function (r) {
        var busy = (UI.kfBusy || {})[r.i];
        return '<div class="kf-row"><div class="kf-thumb' + (primaryVert() ? ' vert' : '') + '">' + (kf[r.i] ? '<img src="' + esc(kf[r.i]) + '" alt="">' : '<span>' + (busy ? 'Making…' : 'AI') + '</span>') + '</div>' +
          '<div class="kf-body"><b>' + esc(r.title) + '</b>' + (busy ? '<span class="small">Making this scene…</span>' :
          kf[r.i] && !UI.kfOff ? (UI.kfNote === r.i
            ? '<label class="field">What should change?<input type="text" data-in="kfNoteText" value="' + esc(S.kfNoteText || '') + '" placeholder="e.g. make it sunset, bigger hen"></label><div class="row" style="justify-content:flex-start;gap:12px"><button class="pick-btn" data-a="kfRedo" data-v="' + r.i + '">Redo this scene</button><button class="link" data-a="kfNoteClose">Cancel</button></div>'
            : (kfRedosLeft() ? '<button class="link" style="padding:0;text-align:left" data-a="kfNoteOpen" data-v="' + r.i + '">Change this scene (' + kfRedosLeft() + ' left)</button>' : '<span class="small">No scene changes left before checkout. You get more after.</span>'))
          : '') + '</div></div>';
      }).join('') + '<p class="small" style="margin:0">AI scenes are shown as stills. In your finished spot they move, starting from the exact picture you see here.</p></div>';
    return '<section class="' + cls() + '">' + top(routeChip()) + stage('post', postIds().indexOf('roughcut')) +
      head('Your rough cut', 'Watch your whole spot before you pay. Your shots, your AI scenes, your end card, with your music and a rough read of your script.') +
      '<div class="rc-wrap' + (primaryVert() ? ' vert' : '') + '"><div class="rc-stage" id="rcStage">' + rcFrame(segs[0] || { r: { by: 'card' } }, false) + '</div><span class="rc-cap" id="rcCap"></span></div>' +
      '<button class="btn" id="rcPlay" data-a="rcPlay">▶ Play my rough cut</button>' +
      (missingFilm ? '<p class="small" style="margin:0">' + missingFilm + ' shot' + (missingFilm > 1 ? 's aren\'t' : ' isn\'t') + ' filmed yet. <button class="link" style="padding:0" data-a="jump" data-v="locations">Film ' + (missingFilm > 1 ? 'them' : 'it') + '</button></p>' : '') +
      '<p class="small" style="margin:0">The voice here is your phone reading the script. Your finished spot uses the narrator you picked, mixed properly with your music.</p>' +
      aiList +
      '<div class="card strong"><label class="check"><input type="checkbox" data-check="rcApproved"' + (S.rcApproved ? ' checked' : '') + '><span><b>This is my spot.</b> I\'ve watched my rough cut and I\'m happy with my story, shots and choices.</span></label>' +
        '<p class="small" style="margin:0">You can still change anything before checkout. Go back to any step from the bar at the top.</p></div>' +
      '</section>' + foot('NEXT', 'Checkout', 'That\'s a wrap');
  };
  screens.pay = function () {
    if (S.order) return screens.final();
    var p = pkg(), tot = orderTotal(), inst = p.installment ? Math.round(tot / 4 * 100) / 100 : null, amt = S.payPlan === 'split' && inst ? money(inst) + ' today' : money(tot);
    return '<section class="' + cls() + '">' + top('SECURE CHECKOUT') + poster(true) +
      '<div class="card"><div class="row"><span><b>' + esc(ROUTES[S.route]) + ' · ' + esc(p.name) + '</b><br><span class="small">' + esc(versionsLine()) + ' · ' + rounds() + ' · ' + (p.rewrites >= 99 ? 'unlimited' : p.rewrites) + ' script tweak' + (p.rewrites === 1 ? '' : 's') + ' · exclusive in ' + esc(marketName()) + '</span></span><b class="price" style="font-size:30px">' + money(tot) + '</b></div>' +
        (addOns() ? '<p class="small" style="margin:0">' + esc(p.name) + ' ' + money(p.price) + (bothFams() ? ' · ' + (primaryVert() ? 'TV' : 'Social') + ' ' + money(otherPrice()) : '') + (langPrice() ? ' · ' + (S.lang === 'es' ? 'Spanish version ' : 'Spanish subtitles ') + money(langPrice()) : '') + '</p>' : '') +
        (inst ? '<div class="two">' + '<button class="pay" data-a="set" data-f="payPlan" data-v="full"' + pressed(S.payPlan === 'full') + '><b>Pay in full</b>' + money(tot) + '</button>' +
          '<button class="pay" data-a="set" data-f="payPlan" data-v="split"' + pressed(S.payPlan === 'split') + '><b>4 payments</b>' + money(inst) + ' each</button></div>' : '') + '</div>' +
      '<div class="card"><span class="label">CARD DETAILS</span>' +
        '<label class="field">Card number<input inputmode="numeric" autocomplete="cc-number" placeholder="4242 4242 4242 4242"></label>' +
        '<div class="two"><label class="field">Expires<input inputmode="numeric" autocomplete="cc-exp" placeholder="MM / YY"></label><label class="field">CVC<input inputmode="numeric" autocomplete="cc-csc" placeholder="123"></label></div>' +
        '<label class="field">ZIP<input inputmode="numeric" autocomplete="postal-code" placeholder="38401"></label>' +
        '<p class="small" style="margin:0">🔒 Payments are processed securely by Stripe. We never store your card.' + (CFG.testMode ? ' <span style="color:#C42B31">Test mode: no card is charged and nothing you type is saved.</span>' : '') + '</p></div>' +
      '<button class="btn big" data-a="pay">Pay ' + esc(amt) + '</button>' +
      '<p class="small" style="text-align:center;margin:-6px 0 0">Next: one last look before we generate your spot.</p>' +
      (UI.switchOpen ? switchCard() : '<button class="link" style="align-self:center" data-a="switchRoute">Want to try another path instead?</button>') + '</section>';
  };

  screens.final = function () {
    var miss = missing(), c = concept() || ['Your story', ''], st = scripts(c)[S.script] || ['Your script'];
    var m = MUSIC.filter(function (x) { return x[0] === S.music; })[0], v = VOICES.filter(function (x) { return x[0] === S.voice; })[0];
    var shots = Object.keys(S.shotsDone).length + S.extras, takes = Object.keys(S.takes).length;
    var items = [
      ['story', 'Story and scripts', c[0] + ' · ' + st[0] + ' · :30 and :15', 'creative'],
      ['board', 'Storyboard', '6 frames', 'board'],
      ['footage', 'Footage', shots + ' location shot' + (shots === 1 ? '' : 's') + (takes ? ', ' + takes + ' scene' + (takes > 1 ? 's' : '') + ' of you' : ''), 'locations'],
      ['music', 'Music', m ? m[1] : (S.music === 'jingle' ? 'Your jingle' : 'Not picked'), sndStep('music')],
      ['voice', 'Voiceover', S.voice === 'own' ? 'Your voice' : (v ? v[1] + ' narrator' : 'Not picked'), sndStep('voiceover')],
      ['versions', 'Versions', picked().map(function (f) { return f[1]; }).join(', ') + (S.lang === 'es' ? ', plus a Spanish version' : S.lang === 'es-sub' ? ', plus Spanish subtitles' : ''), 'versions']
    ];
    var allOk = !miss.length && items.every(function (i) { return S.confirm[i[0]]; });
    return '<section class="' + cls() + '">' + top('FINAL CHECK', true) +
      '<div class="banner"><b>PAID ✓</b><span>Thank you. One last look before we generate.</span></div>' +
      head('One last look', 'This is exactly what we\'ll make. Give each one a quick check.') +
      (miss.length ? '<div class="card strong missing"><span class="label">LOOKS LIKE WE\'RE STILL MISSING</span>' + miss.map(function (x) { return '<button class="todo" data-a="jump" data-v="' + x[0] + '"><span>○ ' + esc(x[1]) + '</span><span class="link">Add it</span></button>'; }).join('') +
        '<p class="small" style="margin:0">We\'ll hold your spot until these are in. Your payment is safe.</p></div>' : '') +
      '<div class="card"><span class="label">CONFIRM EACH ONE</span>' + items.map(function (i) {
        return '<div class="confirm-row"><label class="check"><input type="checkbox" data-confirm="' + i[0] + '"' + (S.confirm[i[0]] ? ' checked' : '') + '><span><b>' + esc(i[1]) + '</b><br><span class="small">' + esc(i[2]) + '</span></span></label><button class="link" data-a="jump" data-v="' + i[3] + '">Edit</button></div>';
      }).join('') + '</div>' +
      '<div class="card"><span class="label">HOW REVISIONS WORK</span>' +
        [['First cut', 'We\'ll email you the moment it\'s ready.'], ['Your ' + rounds(), 'Pin notes on the timeline. Batch them so each round counts. That\'s your total, so make them count.'], ['Small tweaks are free', 'Text, a music swap or logo size don\'t use a round.']]
          .map(function (s, i) { return '<div class="tl"><span class="n">' + (i + 1) + '</span><span><b>' + esc(s[0]) + '</b><span>' + esc(s[1]) + '</span></span></div>'; }).join('') + '</div>' +
      '<div class="exclusive"><span aria-hidden="true">★</span><span>When you generate, "' + esc(c[0]) + '" is yours in ' + esc(marketName()) + '. Nobody else there will get an ad built on the same idea.</span></div>' +
      '<button class="btn big" data-a="generate"' + (allOk ? '' : ' disabled') + '>Generate my spot</button>' +
      (allOk ? '' : '<p class="small" style="text-align:center;margin:-6px 0 0">' + (miss.length ? 'Add the missing pieces and confirm each item to generate.' : 'Confirm each item to generate.') + '</p>') + '</section>';
  };

  screens.done = function () {
    var o = S.order || {};
    return '<section class="' + cls() + '">' + top(o.id ? 'ORDER ' + o.id : 'IN PRODUCTION', true) + poster(true) +
      head('Your spot is in production.', 'Your story, your footage and your voice are being turned into your spot right now. Here\'s what happens next.') +
      '<div class="card">' + [['First cut', 'We\'ll email you the moment it\'s ready.'], ['Your notes', 'You have ' + rounds() + '. Batch your notes to make each one count.'], ['Final files', 'Download, send to your station or ad rep, or post to social.']]
        .map(function (s, i) { return '<div class="tl"><span class="n"' + (i ? ' style="background:#E5DECF"' : '') + '>' + (i + 1) + '</span><span><b>' + s[0] + '</b><span>' + esc(s[1]) + '</span></span></div>'; }).join('') + '</div>' +
      '<p class="small" style="margin:0">Finished spots stay in your library for 12 months. Working files are deleted after 90 days.</p>' +
      '<button class="btn ghost" data-a="reset">Make another spot</button></section>';
  };

  var FAQ = [
    ['How much does a commercial usually cost?', 'A typical local shoot runs $3,000 to $15,000 and takes weeks. With Made to Air you build it yourself, starting at $99.'],
    ['Will someone else in town get the same ad?', 'No. Every spot is written from your own answers. Once you create yours, we won\'t build anyone else in your market an ad on the same idea, in any industry.'],
    ['When do I pay?', 'When you hit Create my spot at the end. You can build, change and explore everything for free first.'],
    ['What\'s the difference between Premiere and Prime Time?', 'Premiere is for your biggest idea, from the real world to total fantasy. Prime Time uses story formulas proven to work for local businesses, and it\'s ready faster.'],
    ['How are ideas picked for me?', 'They\'re built from your inputs: your goal, audience, message, tone, world and humor. Ideas that clash with your business are left out, and we steer clear of ideas already made for someone else in your market.'],
    ['Can I switch paths?', 'Yes, before you pay. Switching resets your idea, script and storyboard.'],
    ['Can I pay over time?', 'On-Air and Director\'s Cut can be split into 4 payments at checkout.'],
    ['How do revisions work?', 'Screen Test includes 1 revision round, On-Air 2 and Director\'s Cut 3. Small tweaks like text, a music swap or logo size don\'t use a round. Batch your notes to make each round count.'],
    ['Can I change the script?', 'Yes. Edit the words yourself anytime, or tap Tweak and give a quick note like "mention our Saturday hours." Screen Test includes 1 tweak, On-Air 3, and Director\'s Cut unlimited. Tweaks never use a revision round.'],
    ['What if I\'m missing something when I pay?', 'No problem. After checkout we show you what\'s missing, and your spot generates once it\'s all in.'],
    ['What files do I get?', 'Your spot is made for TV or for social, your choice. TV includes TV :30, TV :15, YouTube 16:9 and audio for radio. Social includes vertical and square, with captions. Want both? It\'s +$49. Screen Test includes one version. A Spanish version is +$99.'],
    ['Can I use famous characters, songs or celebrities?', 'No. Everything is original. We\'ll make something that gives the same feeling without borrowing anyone else\'s work.'],
    ['Who can appear in my ad?', 'You, your team, your customers and your place, as long as everyone shown has agreed. You confirm this with a quick signature in Production.'],
    ['How long do you keep my files?', 'Finished spots stay in your library for 12 months. Working files are deleted after 90 days. Download links last 7 days and can be renewed anytime.']
  ];
  screens.faq = function () {
    return '<section class="screen">' + top('FAQ') + head('Questions, answered', '') +
      '<div class="card">' + FAQ.map(function (q) { return '<details class="faq"><summary>' + esc(q[0]) + '</summary><p>' + esc(q[1]) + '</p></details>'; }).join('') + '</div>' +
      '<button class="btn" data-a="back">Back</button></section>';
  };

  function switchOptions() {
    var o = prem() ? [['prime', 'onair', 'Prime Time', 'Proven story formulas, ready faster.']] : [['premiere', 'directors', 'Premiere', 'Your biggest idea, real world to fantasy.']];
    if (!prem() && S.pkg === 'onair') o.push(['prime', 'screentest', 'Screen Test', 'One spot, for TV or social.']);
    if (!prem() && S.pkg === 'screentest') o.push(['prime', 'onair', 'On-Air', 'Every TV or social size, plus revisions.']);
    return o;
  }
  function switchCard() {
    return '<div class="card strong"><span class="label">SWITCH PATHS</span>' + switchOptions().map(function (o, i) {
      return '<button class="todo" data-a="doSwitch" data-v="' + i + '"><span><b>' + esc(o[2]) + '</b><br><span class="small">' + esc(o[3]) + '</span></span><span class="link">Switch</span></button>';
    }).join('') + '<p class="small" style="margin:0">Heads up: switching to a different path resets your idea, script and storyboard. Moving to Screen Test drops your extra versions and customizations.</p>' +
    '<button class="link" style="align-self:flex-start" data-a="switchRoute">Never mind, keep my spot</button></div>';
  }
  function resetCreative() { S.locks = {}; S.board = null; S.story = -1; S.idea = ''; S.script = 0; S.scriptText = ''; S.scriptText15 = ''; S.page = 0; S.seen = ''; S.selected = false; }
  function doSwitch(i) {
    var o = switchOptions()[i]; UI.switchOpen = false; if (!o) return render();
    if (o[0] !== S.route) { resetCreative(); S.route = o[0]; S.pkg = o[1]; save(); return go('direction'); }
    S.pkg = o[1]; save(); render(); toast('Switched to ' + o[2] + '.');
  }

  // ---------- render & events ----------
  var app = document.getElementById('app');
  function render() {
    if (!screens[S.step] || (flow().indexOf(S.step) < 0 && S.step !== 'faq')) S.step = S.step === 'direction' ? 'strategy' : S.step === 'titles' ? 'versions' : (S.step === 'music' || S.step === 'voiceover') ? 'sound' : S.step === 'sound' ? 'music' : S.step === 'camera' ? 'locations' : 'start';
    app.className = 'app phase-' + phaseOf(S.step) + (prem() && ['start', 'faq'].indexOf(S.step) < 0 ? ' theme-premiere' : '');
    app.innerHTML = screens[S.step]();
  }

  app.addEventListener('click', function (e) {
    var t = e.target.closest('[data-a]'); if (!t || t.disabled) return;
    var a = t.getAttribute('data-a'), v = t.getAttribute('data-v'), f = t.getAttribute('data-f');
    if (a !== 'playMusic' && a !== 'playVoice') stopAudio();
    switch (a) {
      case 'next': return next();
      case 'back': return back();
      case 'jump': return go(v);
      case 'faq': return go('faq');
      case 'route':
        if (S.route !== v) resetCreative();
        S.route = v; S.pkg = v === 'premiere' ? 'directors' : (S.pkg === 'directors' ? 'onair' : S.pkg); if (v === 'prime') S.world = 0; save(); return go(S.step === 'strategy' && v === 'premiere' ? 'direction' : 'strategy');
      case 'set':
        S[f] = v;
        if (['goal', 'tone', 'feeling'].indexOf(f) > -1 && !S.selected) { S.story = -1; S.idea = ''; S.board = null; }
        save(); return render();
      case 'toggle': var arr = S[f], at = arr.indexOf(v); if (at > -1) arr.splice(at, 1); else arr.push(v); save(); return render();
      case 'pick': if (prem()) S.idea = v; else { S.story = v; var pc = pool().filter(function (x) { return x[0] === v; })[0]; if (pc) S.tone = (pc[4] && pc[4][0]) || (pc[2] >= 3 ? 'Funny' : pc[2] >= 1 ? 'Inspiring' : 'Heartfelt'); } S.script = 0; S.scriptText = ''; S.scriptText15 = ''; S.selected = false; S.board = null; save(); render(); return scrollStack();
      case 'unpick': S.story = -1; S.idea = ''; S.selected = false; S.scriptText = ''; S.scriptText15 = ''; S.rewriteHist = []; S.board = null; S.locks.pre = false; UI.tweakOpen = false; save(); render(); return scrollStack();
      case 'sketch': return sketch(false);
      case 'redraw': if (S.redraws < 2) return sketch(true); return;
      case 'filmShot': return filmShot(+v, false);
      case 'addOther': if (v === '1') return addOtherFlow(); S.addOther = false; save(); return render();
      case 'langOpen': UI.langOpen = true; return render();
      case 'filmShotV': return filmShot(+v, true);
      case 'filmLine': return filmLine(+v);
      case 'tease': UI.switchOpen = false; return openTease();
      case 'saveProgress': return startSave(false);
      case 'writeScripts':
        var wc = concept(); if (!wc) return;
        S.scriptsAsked = wc[0]; save();
        if (isAIConcept(wc[0])) { render(); scrollStack(); return loadScripts(wc); }
        return think(['Reading "' + wc[0] + '"', 'Writing three scripts'], function () { setTimeout(scrollStack, 0); });
      case 'retryScripts': UI.scriptsError = null; return loadScripts(concept());
      case 'selectScript': resetCapture(v); S.script = +v; S.scriptText = ''; S.scriptText15 = ''; S.rewriteHist = []; S.selected = true; S.board = null; save(); render(); scrollStack(); return toast('Concept and script selected!');
      case 'script': S.script = +v; S.scriptText = ''; S.scriptText15 = ''; S.board = null; save(); return render();
      case 'select': S.selected = true; S.board = null; save(); render(); window.scrollTo(0, 0); return toast('Selected!');
      case 'unselect': S.selected = false; S.scriptText = ''; S.scriptText15 = ''; S.rewriteHist = []; S.board = null; S.locks.pre = false; UI.tweakOpen = false; save(); render(); return scrollStack();
      case 'selectEdit': resetCapture(v); S.script = +v; S.rewriteHist = []; S.selected = true; S.board = null; UI.tweakOpen = false; UI.editScript = true; S.scriptText = scriptText(); S.scriptText15 = scriptText15(); save(); render(); scrollStack(); return toast('Concept and script selected! Edit away.');
      case 'altShot': return openAlt(+v);
      case 'tweakLocked': return toast('Script tweaks unlock after checkout. Edit works now.', '!');
      case 'editScript': UI.tweakOpen = false; UI.editScript = true; S.scriptText = scriptText(); S.scriptText15 = scriptText15(); save(); return render();
      case 'doneEdit': UI.editScript = false; S.board = null; save(); return render();
      case 'openTweak': UI.tweakOpen = true; return render();
      case 'closeTweak': UI.tweakOpen = false; return render();
      case 'rewrite': return doRewrite(S.rewriteNote);
      case 'quickRewrite': return doRewrite(v === 'simpler words' ? 'use simpler words' : 'make it ' + v);
      case 'undoRewrite':
        var h = (S.rewriteHist || []).pop(); if (!h) return;
        S.lastTweak = null; S.scriptText = h[0]; S.scriptText15 = h[1]; if (!S.locks.pre) S.board = null; save(); render(); return toast('Back to the previous version.');
      case 'prevRound': if (S.page > 0) { S.page--; save(); render(); } return;
      case 'nextRound': if (S.page + 1 < roundCount()) { S.page++; save(); render(); } return;
      case 'more':
        if (UI.thinking) return;
        var lines = ['Going back to your inputs', S.wish.trim() ? 'Taking your idea in a new direction' : 'Keeping your must-haves in', 'Writing 3 new ' + (prem() ? 'ideas' : 'stories')];
        if (S.page + 1 >= MAX_ROUNDS || !roundsLeftToday()) { UI.exhausted = true; return render(); }
        if (aiReady()) countRound();
        if (aiReady()) {
          return thinkWhile(lines, function () { return aiIdeas(pool().map(function (x) { return x[0]; }), true); }, function (res) {
            var seen = pool().map(function (x) { return x[0].toLowerCase(); });
            res = (res || []).filter(function (x) { return seen.indexOf(x[0].toLowerCase()) < 0; });
            if (res.length) { S.ai.batches.push(res); S.page = S.ai.batches.length - 1; } else UI.exhausted = true;
          });
        }
        if ((S.tRounds || 1) < tmplRounds()) return think(lines, function () { S.tRounds = (S.tRounds || 1) + 1; S.page = S.tRounds - 1; });
        UI.exhausted = true; return render();
      case 'resetBoard': if (confirm('Undo your edits and go back to the original storyboard?')) { S.board = null; save(); render(); } return;
      case 'addColor': S.colors.push('#888888'); save(); return render();
      case 'roll': return roll(+v);
      case 'choose': S[f] = v; save(); return render();
      case 'rcPlay': return rcPlay();
      case 'kfNoteOpen': UI.kfNote = +v; S.kfNoteText = ''; return render();
      case 'kfNoteClose': UI.kfNote = null; return render();
      case 'kfRedo':
        if (!kfRedosLeft()) return toast('No scene changes left before checkout.', '!');
        var rr = shotPlan().filter(function (x) { return x.i === +v; })[0]; if (!rr) return;
        S.kfRedos = (S.kfRedos || 0) + 1; UI.kfNote = null; save(); return makeKeyframe(rr, S.kfNoteText || '');
      case 'playMusic': if (t.classList.contains('playing')) return stopAudio(); return playMusic(v, t);
      case 'playVoice': if (t.classList.contains('playing')) return stopAudio(); return playVoice(VOICES.filter(function (x) { return x[0] === v; })[0], t);
      case 'recordVoice': return recordVoice();
      case 'pay': return pay();
      case 'generate': return generate();
      case 'switchRoute': UI.switchOpen = !UI.switchOpen; return render();
      case 'doSwitch': return doSwitch(+v);
      case 'reset':
        if (confirm('Start a new spot? Your current choices will be cleared.')) { S = blank(); media = { logo: null, shots: {}, extras: [], takes: {}, voice: null, warn: '' }; save(); go('start'); }
        return;
    }
  });
  app.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.getAttribute && e.target.getAttribute('data-in') === 'rewriteNote') { e.preventDefault(); return doRewrite(S.rewriteNote); } if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('play-btn')) { e.preventDefault(); e.target.click(); } });

  function roll(i) {
    var s = scenes()[i];
    openRecorder({ kind: 'video', title: 'SCENE ' + (i + 1) + ' · ' + s[0].toUpperCase(), direction: s[2], line: s[3], est: s[4], tip: 'Check behind you: tidy and well lit. Your sign or shop is perfect.', max: s[4] * 2 + 4,
      onKeep: function (blob, d) { upFile('line-' + i, blob); media.takes[i] = blob; S.takes[i] = d || true; save(); render(); if (scenes().every(function (x, k) { return S.takes[k]; })) toast('All your scenes are in the can.'); } });
  }
  function openTease() {
    var el = document.createElement('div'); el.className = 'wrap-ov'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML = '<div class="wrap-card tease-card"><span class="label" style="color:#F2B33D">PREMIERE</span><h2>That\'s a Premiere feature.</h2>' +
      '<p>Premiere starts with what your customers really think and turns it into a big, original idea, in any world you can imagine. ' + money(PACKAGES.directors.price) + ' or 4 × ' + money(PACKAGES.directors.installment) + '.</p>' +
      '<p class="small">Switch and we keep everything you\'ve entered.</p>' +
      '<button class="btn" data-t="go">Switch to Premiere</button><button class="link" data-t="stay">Stay with Prime Time</button></div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      var t = e.target.closest('[data-t]'); if (!t && e.target !== el) return;
      el.remove();
      if (t && t.getAttribute('data-t') === 'go') { resetCreative(); S.route = 'premiere'; S.pkg = 'directors'; save(); go('strategy'); }
    });
  }
  function openAlt(i) {
    var r = filmRows().filter(function (x) { return x.i === i; })[0]; if (!r) return;
    var el = document.createElement('div'); el.className = 'wrap-ov'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML = '<div class="wrap-card tease-card"><span class="label" style="color:#F2B33D">ANOTHER OPTION</span><h2>' + esc(r.title) + '</h2>' +
      (r.alt ? '<p>' + esc(r.alt) + '</p>' : '') +
      '<p>Or upload any photo or clip that\'s close. The script is a guide, not a test. We\'ll make it work.</p>' +
      '<button class="btn" data-t="ok">Got it</button></div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) { if (e.target === el || e.target.closest('[data-t]')) el.remove(); });
  }
  function keepShotFile(i, file, second) {
    clipCheck(file, function (res) {
      if (!S.shotNotes) S.shotNotes = {};
      UI.shotErr = UI.shotErr || {};
      if (!res.ok) { UI.shotErr[i] = res.msg; return render(); }
      UI.shotErr[i] = '';
      if (isVideo(file) && res.d && res.d < 3 && !file._ok) return askShort('This clip is only ' + res.d + ' second' + (res.d === 1 ? '' : 's') + ' long. We need about 5 seconds to work with. Did you get enough?',
        function () { file._ok = true; keepShotFile(i, file, second); }, function () { filmShot(+i, second); });
      var item = { kind: isVideo(file) ? 'video' : 'photo', file: file };
      if (second) { upFile('shotv-' + i, file); media.shotsV = media.shotsV || {}; media.shotsV[i] = item; S.shotsDoneV = S.shotsDoneV || {}; S.shotsDoneV[i] = true; save(); render(); return toast('Social version added.'); }
      upFile('shot-' + i, file); media.shots[i] = item; S.shotsDone[i] = true; S.shotNotes[i] = res.note || '';
      if (item.kind === 'photo') thumb(file, 240, function (u) { item.thumb = u; if (S.step === 'locations') render(); });
      save(); render();
      if (bothFams() && S.secondMode !== 'crop' && !(S.shotsDoneV || {})[i]) return socialPrompt(+i);
      toast('Shot added.');
    });
  }
  // "Film it" shows the shot's directions, then opens the phone's own camera app: full screen, sideways, back camera.
  function filmShot(i, second) {
    var rows = filmRows(), k = 0, r = rows.filter(function (x, j) { if (x.i === i) k = j; return x.i === i; })[0]; if (!r) return;
    var vert = second ? !primaryVert() : primaryVert();
    var fsz = /WIDE/.test(r.size) ? 'wide' : /CLOSE/.test(r.size) ? 'close' : 'medium';
    var el = document.createElement('div'); el.className = 'wrap-ov'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML = '<div class="wrap-card tease-card shot-sheet"><span class="label" style="color:#F2B33D">' + (second ? (primaryVert() ? 'NOW FOR TV · ' : 'NOW FOR SOCIAL · ') : '') + 'SHOT ' + (k + 1) + (r.size ? ' · ' + esc(r.size) : '') + '</span><h2>' + esc(r.title) + '</h2>' +
      '<div class="mini-frame ' + fsz + (vert ? ' vert' : '') + '" aria-hidden="true"><span></span></div>' +
      (r.how ? '<p>' + esc(r.how) + '</p>' : '') +
      '<ul class="shot-tips"><li>' + (vert ? 'Hold your phone upright, like a selfie video, using the back camera.' : 'Turn your phone sideways.') + '</li><li>Hold still for about 5 seconds.</li><li>Ran long? No problem. We trim the empty parts.</li></ul>' +
      '<label class="btn">Open camera<input type="file" class="hidden-file" accept="video/*" capture="environment"></label>' +
      '<button class="link" data-t="guided">Use the guided camera (timer and helper mode)</button><button class="link" data-t="close">Not now</button></div>';
    document.body.appendChild(el);
    el.addEventListener('change', function (e) { var f = e.target.files && e.target.files[0]; el.remove(); if (f) keepShotFile(String(i), f, second); });
    el.addEventListener('click', function (e) {
      var t = e.target.closest('[data-t]'); if (!t && e.target !== el) return;
      el.remove(); if (t && t.getAttribute('data-t') === 'guided') guidedShot(i, r, k, fsz, vert, second);
    });
  }
  // Running on TV and social: after the sideways take, ask for an upright one.
  function socialPrompt(i) {
    var el = document.createElement('div'); el.className = 'wrap-ov'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    var pv = primaryVert();
    el.innerHTML = '<div class="wrap-card tease-card shot-sheet"><span class="label" style="color:#F2B33D">GOT IT ✓ · ' + (pv ? 'SOCIAL' : 'TV') + ' VERSION</span><h2>Now let\'s get one for ' + (pv ? 'TV' : 'social') + '!</h2>' +
      '<div class="mini-frame medium' + (pv ? '' : ' vert') + '" aria-hidden="true"><span></span></div>' +
      '<p>Same shot, phone ' + (pv ? 'sideways. This one goes on TV and YouTube.' : 'upright. This one goes on Reels, TikTok and Shorts.') + '</p>' +
      '<label class="btn">Film it ' + (pv ? 'sideways' : 'upright') + '<input type="file" class="hidden-file" accept="video/*" capture="environment"></label>' +
      '<button class="link" data-t="crop">' + (pv ? 'Skip it. Use the upright shot with soft blurred sides' : 'Skip it. Crop the sideways shot for social') + '</button><button class="link" data-t="later">Later</button></div>';
    document.body.appendChild(el);
    el.addEventListener('change', function (e) { var f = e.target.files && e.target.files[0]; el.remove(); if (f) keepShotFile(String(i), f, true); });
    el.addEventListener('click', function (e) {
      var t = e.target.closest('[data-t]'); if (!t) return; el.remove();
      if (t.getAttribute('data-t') === 'crop') { S.shotsDoneV = S.shotsDoneV || {}; S.shotsDoneV[i] = 'crop'; save(); render(); toast(pv ? 'We\'ll use your upright shot.' : 'We\'ll crop it for social.'); }
    });
  }
  function askShort(text, keep, again) {
    var el = document.createElement('div'); el.className = 'wrap-ov'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML = '<div class="wrap-card tease-card"><span class="label" style="color:#F2B33D">QUICK CHECK</span><h2>A little short?</h2><p>' + esc(text) + '</p>' +
      '<button class="btn" data-t="again">Film it again</button><button class="link" data-t="keep">Keep this one</button></div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) { var t = e.target.closest('[data-t]'); if (!t) return; el.remove(); if (t.getAttribute('data-t') === 'keep') keep(); else again(); });
  }
  // Lines on camera: show the line, then open the phone's own camera (front-facing, full screen).
  function filmLine(i) {
    var s = scenes()[i]; if (!s) return;
    var el = document.createElement('div'); el.className = 'wrap-ov'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML = '<div class="wrap-card tease-card shot-sheet"><span class="label" style="color:#F2B33D">LINE ' + (i + 1) + ' · YOU ON CAMERA</span><h2>"' + esc(s[3]) + '"</h2>' +
      '<ul class="shot-tips"><li>Read it a couple of times. It\'s short.</li><li>' + { vert: 'Phone upright, at eye level. A stack of books works.', both: 'Phone sideways, at eye level, with you in the middle of the frame so we can crop it for social too.', land: 'Phone sideways, at eye level. A stack of books works.' }[orient()] + '</li><li>Look at the lens, say it, then hold your smile for a second.</li></ul>' +
      '<label class="btn">Open camera<input type="file" class="hidden-file" accept="video/*" capture="user"></label>' +
      '<button class="link" data-t="prompter">Use the teleprompter instead (shows your line on screen)</button><button class="link" data-t="close">Not now</button></div>';
    document.body.appendChild(el);
    el.addEventListener('change', function (e) { var f = e.target.files && e.target.files[0]; el.remove(); if (f) keepTake(i, f); });
    el.addEventListener('click', function (e) { var t = e.target.closest('[data-t]'); if (!t && e.target !== el) return; el.remove(); if (t && t.getAttribute('data-t') === 'prompter') roll(i); });
  }
  function keepTake(i, file) {
    var s = scenes()[i];
    clipCheck(file, function (res) {
      if (!res.ok) return toast(res.msg, '!');
      if (res.d && s && res.d < Math.max(2, s[4] * 0.6) && !file._ok) return askShort('This take is ' + res.d + ' second' + (res.d === 1 ? '' : 's') + '. Your line takes about ' + s[4] + '. Did you get all of it?',
        function () { file._ok = true; keepTake(i, file); }, function () { filmLine(i); });
      upFile('line-' + i, file); media.takes[i] = file; S.takes[i] = res.d || true; save(); render(); toast('Line captured.');
    });
  }
  function guidedShot(i, r, k, fsz, vert, second) {
    openRecorder({ kind: 'video', shot: true, vert: !!vert, cam: 'environment', frame: fsz, guide: SIZE_GUIDE[fsz], title: (second ? 'SOCIAL · ' : '') + 'SHOT ' + (k + 1) + (r.size ? ' · ' + r.size : ''), direction: (r.size || 'Your shot') + ' · ' + (vert ? 'phone upright' : 'phone sideways'), line: r.title, est: 5, tip: r.how || 'Hold still and let the action happen.', max: 6,
      onKeep: function (blob, d, note) { if (second) { blob._ok = true; return keepShotFile(String(i), blob, true); } upFile('shot-' + i, blob); media.shots[i] = { kind: 'video', file: blob }; S.shotsDone[i] = true; if (UI.shotErr) UI.shotErr[i] = ''; if (!S.shotNotes) S.shotNotes = {}; S.shotNotes[i] = note || ''; media.warn = ''; save(); render(); } });
  }
  function recordVoice() {
    var line = spoken(scriptText()) || (S.board || []).map(function (f) { return f.v; }).join(' '), est = secs(line);
    openRecorder({ kind: 'audio', title: 'YOUR VOICEOVER', direction: 'Read it like you\'re telling a neighbor. Smile while you talk; people can hear it.', line: line, est: est, tip: 'Quiet room, phone a hand\'s width from your mouth.', max: Math.max(est * 2, 20) + 5,
      onKeep: function (blob, d) { media.voice = blob; S.voice = 'own'; S.voiceSecs = d || 0; save(); render(); } });
  }
  function pay() {
    var key = S.pkg + (S.payPlan === 'split' && pkg().installment ? '_installments' : ''), link = (CFG.paymentLinks || {})[key];
    S.order = { id: 'MTA-' + Date.now().toString(36).toUpperCase().slice(-6), pkg: S.pkg, total: orderTotal(), versions: picked().map(function (f) { return f[0]; }), lang: S.lang || '', plan: S.payPlan, at: new Date().toISOString(), test: !!CFG.testMode };
    save();
    if (!CFG.testMode && link) { window.location.href = link; return; }
    go('final');
  }
  function generate() {
    if (missing().length) return render();
    var c = concept(); if (c) claim(c[0], c[1]);
    S.generated = true; save(); go('done');
  }

  // Typing doesn't redraw the page (so the keyboard stays put), so the Next button is updated here as fields fill in.
  function syncFoot() {
    var b = document.querySelector('.foot .btn[data-a="next"]'); if (!b) return;
    var w = gated(); b.classList.toggle('wait', w);
    if (w) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled');
  }
  app.addEventListener('input', function () { setTimeout(syncFoot, 0); });
  app.addEventListener('change', function () { setTimeout(syncFoot, 0); });
  app.addEventListener('input', function (e) {
    var t = e.target;
    if (t.hasAttribute('data-range')) { var f0 = t.getAttribute('data-range'); S[f0] = +t.value; var lab = document.getElementById(f0 + 'Lab'); if (lab) lab.textContent = (f0 === 'world' ? WORLD : HUMOR)[S[f0]]; save(); return; }
    if (t.hasAttribute('data-in')) {
      var f = t.getAttribute('data-in'); S[f] = t.value;
      if (f === 'releaseName' && t.value.trim() && !S.releaseDate) S.releaseDate = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      if (f === 'wish') { var b = document.getElementById('wishWarn'), w = fitWarning(t.value); if (b) { b.hidden = !w; b.lastChild.textContent = w; } }
      if (f === 'ctaDetail') { var cb = document.getElementById('ctaWarn'), cw = ctaWarning(); if (cb) { cb.hidden = !cw; cb.lastChild.textContent = cw; } }
      if (f === 'scriptText') { var st = document.getElementById('t30'), w3 = document.getElementById('w30'); if (st) st.innerHTML = timeChip(spoken(t.value), 30); if (w3) w3.innerHTML = wordGuide(spoken(t.value), 30); }
      if (f === 'scriptText15') { var s15 = document.getElementById('t15'), w1 = document.getElementById('w15'); if (s15) s15.innerHTML = timeChip(spoken(t.value), 15); if (w1) w1.innerHTML = wordGuide(spoken(t.value), 15); }
      if (['message', 'business', 'ctaDetail', 'insight'].indexOf(f) > -1 && !S.locks.pre) S.board = null;
      save(); return;
    }
    if (t.hasAttribute('data-board')) {
      S.board[+t.getAttribute('data-board')][t.getAttribute('data-k')] = t.value; save();
      var nb = document.getElementById('boardNotes'); if (nb) nb.innerHTML = boardNotes().map(function (n) { return warnBox('', n); }).join('');
      var bt = document.getElementById('boardTime'); if (bt) bt.innerHTML = timeChip(S.board.map(function (fr) { return fr.v; }).join(' '));
      return;
    }
    if (t.hasAttribute('data-color')) { S.colors[+t.getAttribute('data-color')] = t.value; save(); t.nextElementSibling.textContent = t.value.toUpperCase(); }
  });

  app.addEventListener('change', function (e) {
    var t = e.target;
    if (t.hasAttribute('data-range')) { render(); return; }
    if (t.hasAttribute('data-check')) { S[t.getAttribute('data-check')] = t.checked; save(); return; }
    if (t.hasAttribute('data-vtick')) {
      var vt = vTicks();
      if (t.type === 'radio') baseSet().forEach(function (f) { vt[f[0]] = false; });
      vt[t.getAttribute('data-vtick')] = t.checked; save(); return render();
    }
    if (t.hasAttribute('data-lang')) { S.lang = t.getAttribute('data-lang'); save(); return render(); }
    if (t.hasAttribute('data-confirm')) { S.confirm[t.getAttribute('data-confirm')] = t.checked; save(); return render(); }
    if (t.id === 'hexIn') {
      var h = t.value.trim(); if (h && h.charAt(0) !== '#') h = '#' + h;
      if (/^#[0-9a-fA-F]{6}$/.test(h) && S.colors.length < 6) { S.colors.push(h); save(); render(); }
      return;
    }
    if (!t.hasAttribute('data-file') || !t.files || !t.files.length) return;
    var kind = t.getAttribute('data-file'), file = t.files[0];
    media.warn = '';
    if (kind === 'jingle') { upFile('jingle', file); media.jingle = file; S.jingleName = (file.name || 'Your jingle').slice(0, 60); S.music = 'jingle'; t.value = ''; save(); render(); return toast('Jingle added. We\'ll use it as your music.'); }
    if (kind === 'logo') { upFile('logo', file); S.logoDone = true; thumb(file, 160, function (url) { media.logo = url; S.logoThumb = url; save(); render(); }); }
    if (kind === 'shot') { var i = t.getAttribute('data-i'); t.value = ''; return keepShotFile(i, file); }
    if (kind === 'extra') {
      var files = Array.prototype.slice.call(t.files, 0, 20), left = files.length, longOnes = 0;
      t.value = '';
      return files.forEach(function (fl) {
        clipCheck(fl, function (res) {
          if (!res.ok) media.warn = '"' + (fl.name || 'A clip') + '": ' + res.msg; else { media.extras.push(fl); if (res.note) longOnes++; }
          if (--left) return;
          S.extras = media.extras.length;
          if (longOnes && !media.warn) toast(longOnes === 1 ? 'One clip ran long. No problem, we\'ll trim the empty parts.' : longOnes + ' clips ran long. No problem, we\'ll trim the empty parts.');
          save(); render();
        });
      });
    }
    t.value = '';
    save(); render();
  });

  // ?reset=1 never wipes silently: it asks first if there's progress, then removes itself from the address either way.
  if (/[?&]reset=1/.test(window.location.search)) {
    var hasWork = !!(S.business || S.story !== -1 || S.idea || S.selected);
    try { history.replaceState(null, '', window.location.pathname); } catch (e) {}
    if (!hasWork || window.confirm('Start over? This clears your answers, stories, scripts and footage.')) { try { localStorage.removeItem(KEY); } catch (e) {} S = blank(); clearLocalMedia(); }
  }
  window.addEventListener('error', function () {
    if (document.getElementById('oops')) return;
    var d = document.createElement('div'); d.id = 'oops'; d.className = 'note warn';
    d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:70';
    d.innerHTML = '<span>Something went wrong. Your progress is saved.</span><button class="btn ghost" style="margin-left:auto" id="oopsBtn">Reload</button>';
    document.body.appendChild(d);
    document.getElementById('oopsBtn').onclick = function () { location.href = location.pathname; };
  });
  try { history.replaceState({ step: S.step }, '', '#' + S.step); } catch (e) {}
  if (/[?&]paid=1/.test(window.location.search) && S.order) { S.step = 'final'; save(); }

  render();
  restoreMedia();

  // ?resume=<code> from the email: bring back saved progress, then tidy the address.
  var rm = window.location.search.match(/[?&]resume=([a-f0-9]{32})/);
  if (rm && CFG.saveEndpoint && window.fetch) {
    try { history.replaceState(null, '', window.location.pathname); } catch (e) {}
    savePost({ action: 'load', token: rm[1] }).then(function (d) {
      if (!d || !d.state) return;
      S = Object.assign(blank(), d.state); S.saveToken = rm[1];
      try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
      render(); window.scrollTo(0, 0); toast('Welcome back! Picking up where you left off.');
    }).catch(function () { toast('That link didn\'t work. Your progress on this device is still here.', '!'); });
  }
})();
