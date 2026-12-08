/* Made to Air — v1 builder.
   Plain JavaScript, no build step. Runs in Safari (iPhone/Mac), Chrome, Firefox, Edge.
   Choices are kept in this browser (localStorage) so a refresh doesn't lose work.
   Photos and video stay on the device for now; uploading to storage comes next. */
(function () {
  'use strict';

  var CFG = window.MTA_CONFIG || { testMode: true, paymentLinks: {} };
  var KEY = 'mta.v1';

  var PACKAGES = {
    screentest: { route: 'prime', name: 'Screen Test', price: 99, installment: null, files: 1, rounds: 1,
      blurb: 'One vertical spot to try us. The full $99 counts toward On-Air within 30 days.' },
    onair: { route: 'prime', name: 'On-Air', price: 795, installment: 198.75, files: 7, rounds: 2,
      blurb: 'One spot, every screen: 7 files, station-ready.' },
    directors: { route: 'premiere', name: "Director's Cut", price: 1495, installment: 373.75, files: 7, rounds: 3,
      blurb: 'You direct every choice. 3 revision rounds, all 7 files.' }
  };
  var ROUTES = { prime: 'Prime Time', premiere: 'Premiere' };

  var FLOW = {
    prime:    ['start', 'goal', 'story', 'board', 'logo', 'camera', 'place', 'voice', 'create', 'post'],
    premiere: ['start', 'dream', 'story', 'board', 'logo', 'camera', 'place', 'voice', 'create', 'post']
  };
  var PRE = { prime: ['The goal', 'Story & cast', 'Storyboard'], premiere: ['Your idea', 'Story & cast', 'Storyboard'] };
  var PROD = ['Logo & colors', 'On camera', 'Your place', 'Your voice'];
  var POST = ['First cut', 'Music', 'Revisions', 'Output', 'Send & post'];

  var WORLDS = [
    ['Creatures & fantasy', ['Dinosaurs', 'Dragons', 'Giant robots', 'Aliens', 'Bigfoot', 'Talking animals', 'Fairy tale', 'Superheroes (original)', 'Monsters', 'Mermaids', 'Wizards', 'Kaiju']],
    ['Movie styles', ['Western', 'Film noir', 'Heist', 'Space epic', 'Nature documentary', 'Action trailer', 'Courtroom drama', 'Horror (spooky, not scary)', 'Romantic comedy', 'Sports underdog', 'Mockumentary', 'Musical number', 'Silent film', 'Spy thriller', 'Disaster movie']],
    ['Eras', ['1950s diner', '1970s funk', '1980s VHS', '1990s infomercial', 'Medieval', 'Ancient Rome', 'Roaring Twenties', 'Old West', 'Future 2099', 'Stone Age', 'Victorian', 'Colonial America']],
    ['Places', ['Outer space', 'Underwater', 'Jungle', 'Arctic', 'Desert island', 'Big city rooftop', 'Small-town parade', 'Racetrack', 'Haunted house', 'Volcano', 'Moon base', 'Farm', 'Ski slope', 'Beach']],
    ['Art styles', ['Claymation', 'Cartoon', 'Anime-inspired', 'Comic book', 'Watercolor', 'Paper cutout', 'Pixel art', 'Stop motion', 'Oil painting', 'Chalkboard', 'Neon', 'Toy blocks', 'Pop art', 'Sketchbook', 'Retro poster']],
    ['Formats', ['Game show', 'News broadcast', 'Weather report', 'Cooking show', 'Talk show', 'Workout video', 'Unboxing', 'Movie trailer', 'Music video', 'Reality show', 'Commercial parody', 'Sports play-by-play', 'Bedtime story', 'Home makeover', 'Talent show', 'Video game', 'Award show', 'Late-night ad', 'Nature cam']]
  ];

  var STORIES = {
    calls: [
      ['The Coldest Night', 'Something breaks at the worst moment. Headlights pull in. By morning, everything is right again.', true],
      ['The Standoff', 'A small household war ends the day {biz} shows up and fixes the real problem.'],
      ['Every Driveway', 'The same truck in every driveway on the street. The neighbors already chose.']
    ],
    offer: [
      ['Countdown', 'The clock is ticking on a deal this good. Here is why people are already lining up.', true],
      ['Too Good to Be True', 'A skeptic keeps looking for the catch. There isn\'t one.'],
      ['The Tip-Off', 'One neighbor whispers the deal to another, and it spreads down the block.']
    ],
    trust: [
      ['Thirty Years of Yes', 'The faces, the handshakes and the promise that built {biz}.', true],
      ['The Long Way', 'Small moments that show we do it right, even when nobody is watching.'],
      ['Ask Around', 'Real customers, one line each, telling you what we\'re like.']
    ],
    new: [
      ['Big Reveal', 'The doors open on something new. Here is what changes for you.', true],
      ['Before and After', 'Life before, life after. The difference is {biz}.'],
      ['First in Line', 'Meet the first customers to try it and see their reactions.']
    ]
  };
  var GOALS = [['calls', 'Get more calls'], ['offer', 'Promote an offer'], ['trust', 'Build trust'], ['new', 'Announce something new']];
  var AUDIENCES = ['Homeowners', 'Families', 'Seniors', 'Young adults', 'Other businesses', 'Everyone nearby'];
  var ACTIONS = ['Call us', 'Visit our website', 'Stop by', 'Book online'];
  var TONES = ['Heartfelt', 'Funny', 'Inspiring', 'Bold', 'Calm'];
  var VOICES = [['warm', 'Warm', 'Friendly neighbor, unhurried'], ['deep', 'Deep', 'Classic announcer'], ['southern', 'Southern', 'Warm Middle Tennessee drawl'], ['own', 'Your own voice', 'Record it in Production']];
  var FRAME_COLORS = ['#1E2A4A', '#3A3550', '#24304F', '#5A4632', '#8A6A3A', '#FFFFFF'];

  // ---------- state ----------
  var blank = function () {
    return {
      step: 'start', route: 'prime', pkg: 'onair',
      business: '', phone: '', website: '',
      goal: 'calls', audience: ['Homeowners'], action: 'Call us', mustKnow: '',
      dreamMode: 'wild', world: '', customWorld: '',
      story: 0, storySet: 0, tone: 'Heartfelt', voice: 'warm', board: null,
      colors: ['#1F3B5C', '#E07A2E', '#F4EFE6'],
      shots: {}, placeCount: 0, ownVoice: false,
      releaseChecked: false, releaseName: '', releaseDate: '',
      payPlan: 'full', order: null
    };
  };
  var S = load();
  var media = { logo: null, place: [], shots: {}, voice: null, warn: '' }; // this visit only

  function load() {
    try { var raw = localStorage.getItem(KEY); if (raw) return Object.assign(blank(), JSON.parse(raw)); } catch (e) {}
    return blank();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  // ---------- helpers ----------
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { return '$' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
  function biz() { return S.business.trim() || 'your business'; }
  function pkg() { return PACKAGES[S.pkg]; }
  function flow() { return FLOW[S.route]; }
  function idx() { return flow().indexOf(S.step); }
  function routeChip() { return ROUTES[S.route].toUpperCase() + ' · ' + pkg().name.toUpperCase() + ' ' + money(pkg().price); }
  var MAX_BYTES = 250 * 1024 * 1024; // about a minute of 4K video; anything bigger is refused
  function mb(n) { return n > 1048576 ? Math.round(n / 1048576) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
  // Make a small preview image so big phone photos don't eat memory.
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
  function pressed(b) { return ' aria-pressed="' + (b ? 'true' : 'false') + '"'; }

  function go(step, fromHistory) {
    S.step = step; save(); render(); window.scrollTo(0, 0);
    if (!fromHistory) { try { history.pushState({ step: step }, '', '#' + step); } catch (e) {} }
  }
  window.addEventListener('popstate', function (e) {
    var st = (e.state && e.state.step) || (location.hash || '').slice(1) || 'start';
    if (flow().indexOf(st) > -1) go(st, true);
  });
  function next() { var f = flow(); go(f[Math.min(idx() + 1, f.length - 1)]); }
  function back() { var f = flow(); go(f[Math.max(idx() - 1, 0)]); }

  function top(chipText, noBack) {
    var left = noBack ? '<span class="brand">MADE TO AIR</span>' : '<button class="back" data-a="back">Back</button>';
    var dark = S.route === 'premiere' && S.step !== 'start';
    return (S.route === 'premiere' && S.step !== 'start' ? '<span class="slate-top" aria-hidden="true"></span>' : '') +
      '<div class="top">' + left + '<span class="chip' + (dark ? ' dark' : '') + '">' + esc(chipText) + '</span></div>';
  }
  function stage(name, steps, cur) {
    var word = S.route === 'premiere' ? 'SCENE' : 'STEP';
    var segs = steps.map(function (s, i) {
      var cls = i < cur ? 'done' : (i === cur ? 'now' : '');
      return '<div class="seg ' + cls + '"><i></i><span>' + esc(s) + (i < cur ? ' ✓' : '') + '</span></div>';
    }).join('');
    return '<div class="stage" role="group" aria-label="' + esc(name) + ' progress, ' + word.toLowerCase() + ' ' + (cur + 1) + ' of ' + steps.length + '">' +
      '<div class="stage-head"><span class="stage-name">' + esc(name) + '</span><span class="label">' + word + ' ' + (cur + 1) + ' OF ' + steps.length + '</span></div>' +
      '<div class="segs" style="grid-template-columns:repeat(' + steps.length + ',minmax(0,1fr))">' + segs + '</div></div>';
  }
  function head(t, p) { return '<div><h1>' + esc(t) + '</h1>' + (p ? '<p class="lede">' + p + '</p>' : '') + '</div>'; }
  function foot(small, big, label, action, disabled) {
    return '<div class="foot"><div><small>' + esc(small) + '</small><strong>' + esc(big) + '</strong></div>' +
      '<button class="btn" data-a="' + action + '"' + (disabled ? ' disabled' : '') + '>' + esc(label) + '</button></div>';
  }
  function opts(field, list, multi) {
    return '<div class="opts">' + list.map(function (o) {
      var val = Array.isArray(o) ? o[0] : o, lab = Array.isArray(o) ? o[1] : o;
      var on = multi ? S[field].indexOf(val) > -1 : S[field] === val;
      return '<button class="opt" data-a="' + (multi ? 'toggle' : 'set') + '" data-f="' + field + '" data-v="' + esc(val) + '"' + pressed(on) + '>' + esc(lab) + '</button>';
    }).join('') + '</div>';
  }
  function field(label, f, ph, type, rows) {
    if (rows) return '<label class="field">' + esc(label) + '<textarea rows="' + rows + '" data-in="' + f + '" placeholder="' + esc(ph) + '">' + esc(S[f]) + '</textarea></label>';
    return '<label class="field">' + esc(label) + '<input type="' + (type || 'text') + '" data-in="' + f + '" value="' + esc(S[f]) + '" placeholder="' + esc(ph) + '"></label>';
  }

  // ---------- screens ----------
  var screens = {};

  screens.start = function () {
    var prem = S.route === 'premiere', p = PACKAGES;
    return '<section class="screen">' + top('BUILD FREE · PAY AT CREATE', true) +
      head('Pick your route', 'Every price up front. Build it for free, play with every button, and pay only when you hit Create.') +
      '<button class="route premiere-card' + (prem ? ' selected' : '') + '" data-a="route" data-v="premiere"' + pressed(prem) + '>' +
        '<span class="stripe" aria-hidden="true"></span>' +
        '<span class="row"><span class="label" style="color:#F2B33D">ROUTE 1 · PREMIUM</span><span class="label dim">YOUR IDEA, MADE REAL</span></span>' +
        '<span class="route-name">Premiere</span>' +
        '<span class="dim" style="font-size:14px;line-height:1.45">You\'re the director. Star in your own spot, or go wild with dinosaurs, westerns, claymation and 80 more worlds.</span>' +
        '<span class="row" style="border-top:1px solid #3A352A;padding-top:10px;align-items:center"><span><b>Director\'s Cut</b><br><span class="dim" style="font-size:12px">You direct every choice · 3 revision rounds · all 7 files</span></span>' +
        '<span style="text-align:right"><span class="price">' + money(p.directors.price) + '</span><br><span class="dim" style="font-size:11px">or 4 × ' + money(p.directors.installment) + '</span></span></span>' +
      '</button>' +
      '<div class="route prime-card' + (!prem ? ' selected' : '') + '">' +
        '<span class="stripe" aria-hidden="true"></span>' +
        '<span class="row"><span class="label" style="color:#8A5A00">ROUTE 2 · PROVEN</span><span class="label"><span class="dot"></span>ON AIR IN 2 DAYS</span></span>' +
        '<span class="route-name">Prime Time</span>' +
        '<span style="font-size:14px;line-height:1.45;color:#5C5646">Story formulas that work for local businesses. Pick one, make it yours.</span>' +
        pkgBtn('onair', true) + pkgBtn('screentest') +
      '</div>' +
      '<p class="small" style="text-align:center;margin:0">A typical local shoot runs $3,000 to $15,000 and takes weeks.</p>' +
      '<div style="flex:1"></div>' +
      '<button class="btn big" data-a="next">Let\'s get started · pay later</button>' +
      '<p class="small" style="text-align:center;margin:-8px 0 0">No card until you hit Create. Switch routes anytime.</p>' +
      (S.business ? '<button class="back" style="align-self:center" data-a="reset">Start over</button>' : '') +
      '</section>';
  };
  function pkgBtn(k, popular) {
    var p = PACKAGES[k], on = S.route === 'prime' && S.pkg === k;
    return '<button class="pkg" data-a="pkg" data-v="' + k + '"' + pressed(on) + '>' +
      '<span><b>' + esc(p.name) + '</b>' + (popular ? ' <span class="tag">MOST POPULAR</span>' : '') + '<br><span style="font-size:12px;color:#4A4536">' + esc(p.blurb) + '</span></span>' +
      '<span style="text-align:right;flex-shrink:0"><span class="price" style="font-size:30px">' + money(p.price) + '</span>' + (p.installment ? '<br><span style="font-size:11px;color:#4A4536">or 4 × ' + money(p.installment) + '</span>' : '') + '</span></button>';
  }

  screens.goal = function () {
    return '<section class="screen">' + top(routeChip()) + stage('Pre-production', PRE.prime, 0) +
      head("What's this spot for?", 'A few quick picks. Change anything later.') +
      '<div class="card">' + field('Your business name', 'business', 'Hollow Creek Heating & Air') + field('Phone or website for the ad', 'phone', '(931) 555-0142') + '</div>' +
      '<div class="card"><span class="label">THE GOAL</span>' + opts('goal', GOALS) + '</div>' +
      '<div class="card"><span class="label">WHO ARE WE TALKING TO?</span>' + opts('audience', AUDIENCES, true) + '</div>' +
      '<div class="card"><span class="label">WHAT SHOULD THEY DO NEXT?</span>' + opts('action', ACTIONS) + '</div>' +
      '<div class="card"><span class="label">ANYTHING THEY MUST KNOW?</span>' + field('An offer, a promise or a detail', 'mustKnow', '24/7 emergency service. No extra charge after dark.', 'text', 3) + '</div>' +
      '</section>' + foot('NEXT IN PRE-PRODUCTION', 'Story & cast', 'Next', 'next', !S.business.trim());
  };

  screens.dream = function () {
    var groups = WORLDS.map(function (g) {
      return '<div data-group><span class="label">' + esc(g[0].toUpperCase()) + '</span><div class="opts" style="margin-top:6px">' +
        g[1].map(function (w) { return '<button class="world" data-a="world" data-v="' + esc(w) + '"' + pressed(S.world === w) + '>' + esc(w) + '</button>'; }).join('') + '</div></div>';
    }).join('');
    var count = WORLDS.reduce(function (n, g) { return n + g[1].length; }, 0);
    var ready = S.business.trim() && (S.dreamMode === 'star' || S.world || S.customWorld.trim());
    return '<section class="screen premiere">' + top("PREMIERE · DIRECTOR'S CUT " + money(PACKAGES.directors.price)) + stage('Pre-production', PRE.premiere, 0) +
      head('Dream it up', "You're the creative director. You took a risk to start your business, so take one with your ad. Pick a way in.") +
      '<div class="card">' + field('Your business name', 'business', 'Hollow Creek Heating & Air') + field('Phone or website for the ad', 'phone', '(931) 555-0142') + '</div>' +
      '<button class="story" data-a="set" data-f="dreamMode" data-v="star"' + pressed(S.dreamMode === 'star') + '>' +
        '<span style="font-family:var(--display);font-size:30px;line-height:1;color:#1B1A16">Star in it</span>' +
        '<span>Record yourself on your phone. Your phone coaches you through every line and take, then the world gets built around you. You\'ll record in Production.</span></button>' +
      '<div class="card' + (S.dreamMode === 'wild' ? ' strong' : '') + '">' +
        '<button class="back" style="padding:0;text-align:left;color:#1B1A16" data-a="set" data-f="dreamMode" data-v="wild"><span style="font-family:var(--display);font-size:30px;line-height:1">Go wild</span> <span class="label">' + count + ' WORLDS</span></button>' +
        '<label class="field">Pick a world<input type="search" id="worldSearch" placeholder="Search dinosaurs, westerns, claymation..." autocomplete="off"></label>' +
        '<div class="worlds" id="worlds">' + groups + '</div>' +
        field("Don't see it? Add your own", 'customWorld', 'A T. rex stomps through Columbia, stops at our shop, and leaves with a brand-new AC unit.', 'text', 3) +
        '<p class="small" style="margin:0">Custom ideas are experimental. Some may not come out as pictured. We\'ll tell you before you pay if yours can\'t be done.</p>' +
      '</div>' +
      '<p class="small" style="margin:0">Original creations only: no famous characters, logos or real celebrities. We only show people you record or have permission to feature.</p>' +
      '</section>' + foot('NEXT IN PRE-PRODUCTION', 'Story & cast', 'Next', 'next', !ready);
  };

  screens.story = function () {
    var set = STORIES[S.goal] || STORIES.calls;
    var list = S.storySet ? set.slice().reverse() : set;
    var stories = list.map(function (st, i) {
      return '<button class="story" data-a="story" data-v="' + i + '"' + pressed(S.story === i) + '>' +
        (st[2] && !S.storySet ? '<span class="badge">TOP PICK</span>' : '') +
        '<b>' + esc(st[0]) + '</b><span>' + esc(st[1].replace('{biz}', biz())) + '</span></button>';
    }).join('');
    var voices = VOICES.map(function (v) {
      return '<button class="voice" data-a="set" data-f="voice" data-v="' + v[0] + '"' + pressed(S.voice === v[0]) + '>' +
        '<span class="ring" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M3 1.5v11l9-5.5z" fill="#1B1A16"/></svg></span>' +
        '<span style="flex:1"><b style="font-size:15px">' + esc(v[1]) + '</b><br><span style="font-size:13px;color:#5C5646">' + esc(v[2]) + '</span></span>' +
        (S.voice === v[0] ? '<span class="label" style="color:#8A5A00">CAST</span>' : '') + '</button>';
    }).join('');
    return '<section class="screen' + (S.route === 'premiere' ? ' premiere' : '') + '">' + top(routeChip()) + stage('Pre-production', PRE[S.route], 1) +
      head('Pick your story', S.route === 'premiere' ? 'Starting points written around your idea. Pick one, then cast it.' : 'Three ideas written for you. Tap one, then cast it.') +
      '<div style="display:flex;flex-direction:column;gap:10px">' + stories +
      '<button class="btn ghost" data-a="moreStories">Show me other ideas</button></div>' +
      '<div class="card"><span class="label">TONE</span>' + opts('tone', TONES) + '</div>' +
      '<div class="card"><span class="label">CAST THE VOICE</span><div>' + voices + '</div><p class="small" style="margin:0">Voice samples play once the voice library is connected.</p></div>' +
      '</section>' + foot('NEXT IN PRE-PRODUCTION', 'Your storyboard', 'Next', 'next');
  };

  function defaultBoard() {
    var set = STORIES[S.goal] || STORIES.calls, title = (S.storySet ? set.slice().reverse() : set)[S.story][0];
    var close = S.action === 'Call us' ? 'Call ' + (S.phone || 'today') : S.action + (S.phone ? ': ' + S.phone : '');
    return [
      '"' + title + '." Open on the moment it all goes wrong.',
      'Close on the faces: worry, then relief.',
      '"That\'s when ' + biz() + ' shows up."',
      S.mustKnow.trim() ? '"' + S.mustKnow.trim() + '"' : '"Licensed. Local. Upfront pricing."',
      'The payoff: everything is right again.',
      'Logo and ' + close + '.'
    ];
  }
  screens.board = function () {
    if (!S.board) { S.board = defaultBoard(); save(); }
    var times = ['00:00', '00:05', '00:10', '00:15', '00:21', '00:26'];
    var frames = S.board.map(function (t, i) {
      var light = FRAME_COLORS[i] === '#FFFFFF';
      return '<div class="frame"><div class="pic" style="background:' + FRAME_COLORS[i] + (light ? ';border:1px dashed #B8AE98;color:#1B1A16' : '') + '">' + times[i] + '</div>' +
        '<textarea rows="3" data-board="' + i + '" aria-label="Frame ' + (i + 1) + ' text">' + esc(t) + '</textarea></div>';
    }).join('');
    return '<section class="screen' + (S.route === 'premiere' ? ' premiere' : '') + '">' + top(routeChip()) + stage('Pre-production', PRE[S.route], 2) +
      head('Your storyboard', 'Here\'s the plan for your spot. Tap any line to rewrite it.') +
      '<div class="board">' + frames + '</div>' +
      '<button class="btn ghost" data-a="resetBoard">Rewrite it for me</button>' +
      '<div class="note"><span aria-hidden="true">✓</span><span>Approving wraps up Pre-production. Next, we gather your logo and footage.</span></div>' +
      '</section>' + foot('PRE-PRODUCTION', 'Ready to wrap', 'Approve storyboard', 'next');
  };

  function prodBanner() { return '<div class="banner"><b>PRE-PRODUCTION ✓</b><span>Story and storyboard locked in. Nice work.</span></div>'; }

  screens.logo = function () {
    var sw = S.colors.map(function (c, i) {
      return '<label class="swatch"><input type="color" data-color="' + i + '" value="' + esc(c) + '" aria-label="Brand color ' + (i + 1) + '"><span>' + esc(c.toUpperCase()) + '</span></label>';
    }).join('') + (S.colors.length < 6 ? '<button class="drop" style="min-height:44px;height:44px" data-a="addColor" aria-label="Add a color">+</button>' : '');
    return '<section class="screen' + (S.route === 'premiere' ? ' premiere' : '') + '">' + top(routeChip()) + prodBanner() + stage('Production', PROD, 0) +
      head('Your logo and colors', 'Upload once. We\'ll use them on every spot you make.') +
      '<div class="card"><span class="label">YOUR LOGO</span><div class="logo-row"><div class="logo-box">' +
        (media.logo ? '<img src="' + media.logo + '" alt="Your logo">' : '<span class="label">LOGO</span>') + '</div>' +
        '<label class="drop" style="flex:1;min-height:56px">' + (media.logo ? 'Replace logo' : 'Upload your logo') + '<input type="file" accept="image/*" data-file="logo"></label></div>' +
        '<p class="small" style="margin:0">A PNG with a transparent background looks best.</p></div>' +
      '<div class="card"><span class="label">YOUR COLORS</span><div class="swatches">' + sw + '</div>' +
        '<label class="field">Add a color by hex code<input id="hexIn" placeholder="#1F3B5C" autocomplete="off" inputmode="text"></label>' +
        '<p class="small" style="margin:0">Have a Pantone number? Type it in the note on the next screen and we\'ll match the closest on-screen color.</p></div>' +
      '</section>' + foot('NEXT IN PRODUCTION', 'On camera', 'Next', 'next');
  };

  function shotList() {
    var b = biz();
    var close = S.action === 'Call us' ? 'Call us at ' + (S.phone || 'the number on screen') : S.action + '.';
    return [
      ['Wide', 'Walk toward the camera and say hello', 'Hi, I\'m with ' + b + '.'],
      ['Close-up', 'Our promise', S.mustKnow.trim() || 'We treat your home like our own.'],
      ['Two-shot', 'You and a teammate: the offer', 'And when you need us, we\'ll be there.'],
      ['Medium', 'Sign-off', close]
    ];
  }
  screens.camera = function () {
    var list = shotList(), done = 0;
    var rows = list.map(function (s, i) {
      var has = !!S.shots[i]; if (has) done++;
      return '<div class="shot"><span style="font-size:14px"><b>' + (i + 1) + ' · ' + esc(s[0]) + ':</b> ' + esc(s[1]) + '<br><span class="small">Say: "' + esc(s[2]) + '"</span></span>' +
        '<span class="st' + (has ? ' ok' : '') + '">' + (has ? 'DONE ✓' : 'RECORD') + '</span>' +
        '<input type="file" accept="video/*" capture="user" data-file="shot" data-i="' + i + '" aria-label="Record shot ' + (i + 1) + '"></div>';
    }).join('');
    return '<section class="screen' + (S.route === 'premiere' ? ' premiere' : '') + '">' + top(routeChip()) + stage('Production', PROD, 1) +
      head('You on camera', 'Four short lines. Tap a line to record it with your phone camera. Retake as many times as you like.') +
      '<div class="prompt"><b>TIPS</b>Face a window for light. Hold the phone sideways. Close-ups work solo; wide and two-shots go easier with a tripod or a friend.</div>' +
      '<div class="shots">' + rows + '</div>' +
      '<p class="small" style="margin:0">' + done + ' of 4 recorded. Rather not be on camera? Skip ahead and we\'ll build the spot from your photos and voice.</p>' +
      '</section>' + foot('NEXT IN PRODUCTION', 'Your place', done ? 'Next' : 'Skip for now', 'next');
  };

  screens.place = function () {
    var thumbs = media.place.map(function (m) {
      if (m.thumb) return '<img src="' + m.thumb + '" alt="">';
      var lab = m.kind === 'video' ? '▶ CLIP' + (m.size ? '<br>' + m.size : '') : (m.kind === 'loading' ? 'ADDING…' : 'PHOTO');
      return '<div class="ph" style="display:flex;align-items:center;justify-content:center;text-align:center;color:#FBF8F1;font-family:var(--mono);font-size:11px;line-height:1.5">' + lab + '</div>';
    }).join('');
    var n = Math.max(media.place.length, S.placeCount);
    var ok = S.releaseChecked && S.releaseName.trim().length > 2;
    return '<section class="screen' + (S.route === 'premiere' ? ' premiere' : '') + '">' + top(routeChip()) + stage('Production', PROD, 2) +
      head('Show us your place', 'Photos or short clips of your shop, trucks and team. Your phone camera is perfect.') +
      '<div class="card"><span class="label">' + n + ' ADDED · 3 OR MORE IS BEST</span><div class="thumbs">' + thumbs +
        '<label class="drop">+ Add photos or clips<input type="file" accept="image/*,video/*" multiple data-file="place"></label></div></div>' +
      (media.warn ? '<div class="note" style="background:#FDECEC;border-color:#E9A3A3"><span aria-hidden="true">!</span><span>' + esc(media.warn) + '</span></div>' : '') +
      '<div class="card"><span class="label">WHAT HELPS MOST</span><p class="small" style="margin:0">Your sign · your vehicles · your team in uniform · before and after · your neighborhood. Hold the phone sideways. Keep clips short: 5 to 15 seconds each. Long clips can take your phone a minute to prepare.</p></div>' +
      '<div class="card strong"><span class="label">RIGHTS & RELEASES · REQUIRED</span>' +
        '<label class="check"><input type="checkbox" data-check="releaseChecked"' + (S.releaseChecked ? ' checked' : '') + '><span>I own or have permission to use everything I upload or record: the places, logos, photos and footage. Every person shown has agreed to appear in this ad.</span></label>' +
        '<label class="field sig">Type your full name to sign<input data-in="releaseName" value="' + esc(S.releaseName) + '" autocomplete="name" placeholder="Your full name"></label>' +
        '<p class="small" style="margin:0">' + (S.releaseDate ? 'Signed ' + esc(S.releaseDate) + '. ' : '') + 'Typing your name counts as your signature.</p></div>' +
      '</section>' + foot(ok ? 'NEXT IN PRODUCTION' : 'SIGN THE RELEASE TO CONTINUE', 'Your voice', 'Next', 'next', !ok);
  };

  screens.voice = function () {
    var v = VOICES.filter(function (x) { return x[0] === S.voice; })[0] || VOICES[0];
    var script = S.board ? S.board.filter(function (l) { return l.charAt(0) === '"'; }).join(' ') : '';
    return '<section class="screen' + (S.route === 'premiere' ? ' premiere' : '') + '">' + top(routeChip()) + stage('Production', PROD, 3) +
      head('Your voice', S.voice === 'own' ? 'You chose to read it yourself. Record one take below.' : 'You picked the ' + esc(v[1]) + ' narrator. Want to read it yourself instead? Totally optional.') +
      (S.voice !== 'own' ? '<div class="card strong"><div class="logo-row"><span class="voice" style="border:0;padding:0;width:auto"><span class="ring" style="background:#F2B33D;border-color:#F2B33D"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1.5v11l9-5.5z" fill="#1B1A16"/></svg></span></span><span style="flex:1"><b>' + esc(v[1]) + ' narrator</b><br><span class="small">Cast in Pre-production</span></span><span class="label" style="color:#2C7A47">' + (media.voice ? 'REPLACED' : 'READY ✓') + '</span></div></div>' : '') +
      '<div class="card"><span class="label">' + (S.voice === 'own' ? 'RECORD YOUR READ' : 'OR RECORD YOURSELF') + '</span>' +
        (script ? '<p style="margin:0;font-size:15px;line-height:1.5;background:#FBF8F1;border-radius:8px;padding:12px">' + esc(script) + '</p>' : '') +
        '<label class="drop">' + (media.voice ? 'Recorded ✓ · tap to redo' : 'Tap to record your voice') + '<input type="file" accept="audio/*" capture data-file="voice"></label>' +
        '<p class="small" style="margin:0">Quiet room, phone a hand\'s width from your mouth. About 30 seconds.</p></div>' +
      '<div class="note"><span aria-hidden="true">✓</span><span>This wraps up Production. Next: hit Create and we start making your spot.</span></div>' +
      '</section>' + foot('PRODUCTION', 'Ready to create', 'Finish production', 'next');
  };

  screens.create = function () {
    var p = pkg(), inst = p.installment;
    var steps = [
      ['First cut', 'In your inbox within 2 business days.'],
      ['Music', 'Your score, mixed in. Swap the track if it\'s not right.'],
      ['Revisions', 'Pin notes to the timeline. Text, music and logo fixes are free. Re-shooting a scene uses 1 of your ' + p.rounds + ' round' + (p.rounds > 1 ? 's' : '') + '.'],
      ['Output', p.files > 1 ? 'All ' + p.files + ' versions: TV :30 and :15, TikTok/Reels/Shorts, Facebook, YouTube, Spanish, jingle audio.' : 'Your vertical spot for TikTok, Reels and Shorts.'],
      ['Send and post', 'Download, send to your station or ad rep, or share to social. Saved for 12 months.']
    ].map(function (s, i) { return '<div class="tl"><span class="n">' + (i + 1) + '</span><span><b>' + s[0] + '</b><span>' + esc(s[1]) + '</span></span></div>'; }).join('');
    var set = STORIES[S.goal] || STORIES.calls, title = S.route === 'premiere' ? (S.world || 'Your idea') : (S.storySet ? set.slice().reverse() : set)[S.story][0];
    return '<section class="screen' + (S.route === 'premiere' ? ' premiere' : '') + '">' + top('PRODUCTION ✓') +
      '<div class="banner"><b>PRE-PRODUCTION ✓ · PRODUCTION ✓</b><span>Everything is in.</span></div>' +
      head('Ready to create', 'Your spot is written, cast and shot. One tap and post-production begins.') +
      '<div class="card"><b style="font-size:16px">' + esc(biz()) + ' · ' + esc(title) + '</b>' +
        '<span class="small">' + esc(ROUTES[S.route]) + ' · ' + esc(p.name) + ': ' + p.files + ' file' + (p.files > 1 ? 's' : '') + ', ' + p.rounds + ' revision round' + (p.rounds > 1 ? 's' : '') + ', love it or we re-make it</span>' +
        '<div class="row" style="border-top:1px solid #EFE9DC;padding-top:8px"><span>Total</span><b>' + money(p.price) + '</b></div></div>' +
      '<div class="card"><span class="label">WHAT HAPPENS IN POST-PRODUCTION</span>' + steps + '</div>' +
      (inst ? '<div class="card"><span class="label">PAY YOUR WAY</span><div class="two">' +
        '<button class="pay" data-a="set" data-f="payPlan" data-v="full"' + pressed(S.payPlan === 'full') + '><b>Pay in full</b>' + money(p.price) + '</button>' +
        '<button class="pay" data-a="set" data-f="payPlan" data-v="split"' + pressed(S.payPlan === 'split') + '><b>4 payments</b>' + money(inst) + ' each</button></div>' +
        '<p class="small" style="margin:0">Checkout is handled securely by Stripe.</p></div>' : '') +
      (CFG.testMode ? '<p class="small" style="margin:0;color:#C42B31">Test mode: no card is charged.</p>' : '') +
      '<button class="btn big" data-a="create">Create my spot</button>' +
      '<p class="small" style="text-align:center;margin:-8px 0 0">Love it, or we re-make it.</p></section>';
  };

  screens.post = function () {
    var o = S.order || {};
    return '<section class="screen' + (S.route === 'premiere' ? ' premiere' : '') + '">' + top(o.id ? 'ORDER ' + o.id : 'POST-PRODUCTION', true) +
      '<div class="banner"><b>PRE ✓ · PRODUCTION ✓ · PAID ✓</b><span>Your spot is being made.</span></div>' +
      stage('Post-production', POST, 0) +
      head("You're in post-production", 'We\'ll email your first cut within 2 business days. Here\'s what happens next.') +
      '<div class="card">' + POST.map(function (s, i) {
        var d = ['Your first cut arrives by email.', 'Hear your score in place. Swap it if it\'s not right.', 'Pin notes right on the timeline. Quick fixes are free.', 'We render every version in your package.', 'Download, send to your station, or post to social.'][i];
        return '<div class="tl"><span class="n"' + (i ? ' style="background:#E5DECF"' : '') + '>' + (i + 1) + '</span><span><b>' + s + '</b><span>' + d + '</span></span></div>';
      }).join('') + '</div>' +
      '<p class="small" style="margin:0">Finished spots stay in your library for 12 months. Working files are deleted after 90 days.</p>' +
      '<button class="btn ghost" data-a="reset">Make another spot</button></section>';
  };

  // ---------- render & events ----------
  var app = document.getElementById('app');
  function render() {
    if (!screens[S.step] || flow().indexOf(S.step) < 0) S.step = 'start';
    app.innerHTML = screens[S.step]();
    var title = { start: 'Pick your route' }[S.step];
    document.title = 'Made to Air' + (title ? ' · ' + title : '');
  }

  app.addEventListener('click', function (e) {
    var t = e.target.closest('[data-a]'); if (!t || t.disabled) return;
    var a = t.getAttribute('data-a'), v = t.getAttribute('data-v'), f = t.getAttribute('data-f');
    switch (a) {
      case 'next': return next();
      case 'back': return back();
      case 'route':
        S.route = v; S.pkg = v === 'premiere' ? 'directors' : (S.pkg === 'directors' ? 'onair' : S.pkg); save(); return render();
      case 'pkg': S.route = 'prime'; S.pkg = v; save(); return render();
      case 'set': S[f] = v; if (f === 'goal') { S.story = 0; S.board = null; } save(); return render();
      case 'toggle':
        var arr = S[f], at = arr.indexOf(v); if (at > -1) arr.splice(at, 1); else arr.push(v); save(); return render();
      case 'story': S.story = +v; S.board = null; save(); return render();
      case 'moreStories': S.storySet = S.storySet ? 0 : 1; S.story = 0; S.board = null; save(); return render();
      case 'world': S.world = S.world === v ? '' : v; S.dreamMode = 'wild'; save(); return render();
      case 'resetBoard': S.board = null; save(); return render();
      case 'addColor': S.colors.push('#888888'); save(); return render();
      case 'create': return create();
      case 'reset':
        if (window.confirm('Start a new spot? Your current choices will be cleared.')) { S = blank(); media = { logo: null, place: [], shots: {}, voice: null, warn: '' }; save(); render(); window.scrollTo(0, 0); }
        return;
    }
  });

  app.addEventListener('input', function (e) {
    var t = e.target;
    if (t.hasAttribute('data-in')) {
      var f = t.getAttribute('data-in'); S[f] = t.value;
      if (f === 'releaseName' && t.value.trim() && !S.releaseDate) S.releaseDate = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      if (f === 'mustKnow' || f === 'business' || f === 'phone') S.board = null;
      save(); updateFooter(); return;
    }
    if (t.hasAttribute('data-board')) { S.board[+t.getAttribute('data-board')] = t.value; save(); return; }
    if (t.hasAttribute('data-color')) { S.colors[+t.getAttribute('data-color')] = t.value; save(); t.nextElementSibling.textContent = t.value.toUpperCase(); return; }
    if (t.id === 'worldSearch') { filterWorlds(t.value); return; }
  });

  app.addEventListener('change', function (e) {
    var t = e.target;
    if (t.hasAttribute('data-check')) { S[t.getAttribute('data-check')] = t.checked; save(); updateFooter(); return; }
    if (t.id === 'hexIn') {
      var h = t.value.trim(); if (h && h.charAt(0) !== '#') h = '#' + h;
      if (/^#[0-9a-fA-F]{6}$/.test(h) && S.colors.length < 6) { S.colors.push(h); save(); render(); }
      return;
    }
    if (!t.hasAttribute('data-file') || !t.files || !t.files.length) return;
    var kind = t.getAttribute('data-file'), file = t.files[0];
    media.warn = '';
    if (kind === 'logo') { thumb(file, 160, function (url) { media.logo = url; render(); }); }
    if (kind === 'voice') { media.voice = file; }
    if (kind === 'shot') { var i = t.getAttribute('data-i'); media.shots[i] = file; S.shots[i] = true; }
    if (kind === 'place') {
      var files = Array.prototype.slice.call(t.files, 0, Math.max(0, 20 - media.place.length));
      if (t.files.length > files.length) media.warn = 'Up to 20 photos and clips for now.';
      files.forEach(function (fl) {
        var isVid = (fl.type || '').indexOf('video') === 0 || /\.(mov|mp4|m4v|webm)$/i.test(fl.name || '');
        if (fl.size > MAX_BYTES) { media.warn = '"' + (fl.name || 'That clip') + '" is too long. Trim it to 15 seconds or less and add it again.'; return; }
        if (isVid) { media.place.push({ kind: 'video', size: mb(fl.size), file: fl }); return; }
        var item = { kind: 'loading', file: fl }; media.place.push(item);
        thumb(fl, 240, function (url) { item.thumb = url; item.kind = 'photo'; if (S.step === 'place') render(); });
      });
      S.placeCount = media.place.length;
    }
    t.value = '';
    save(); render();
  });

  // Keep typing smooth: only the footer button changes while someone types.
  function updateFooter() {
    var btn = app.querySelector('.foot .btn'); if (!btn) return;
    var ok = true;
    if (S.step === 'goal') ok = !!S.business.trim();
    if (S.step === 'dream') ok = !!(S.business.trim() && (S.dreamMode === 'star' || S.world || S.customWorld.trim()));
    if (S.step === 'place') {
      ok = S.releaseChecked && S.releaseName.trim().length > 2;
      var sm = app.querySelector('.foot small'); if (sm) sm.textContent = ok ? 'NEXT IN PRODUCTION' : 'SIGN THE RELEASE TO CONTINUE';
    }
    btn.disabled = !ok;
  }

  function filterWorlds(q) {
    q = q.trim().toLowerCase();
    Array.prototype.forEach.call(app.querySelectorAll('#worlds [data-group]'), function (g) {
      var any = false;
      Array.prototype.forEach.call(g.querySelectorAll('.world'), function (b) {
        var hit = !q || b.textContent.toLowerCase().indexOf(q) > -1; b.style.display = hit ? '' : 'none'; if (hit) any = true;
      });
      g.style.display = any ? '' : 'none';
    });
  }

  function create() {
    var key = S.pkg + (S.payPlan === 'split' && pkg().installment ? '_installments' : '');
    var link = (CFG.paymentLinks || {})[key];
    S.order = { id: 'MTA-' + Date.now().toString(36).toUpperCase().slice(-6), pkg: S.pkg, plan: S.payPlan, at: new Date().toISOString(), test: !!CFG.testMode };
    save();
    if (!CFG.testMode && link) { window.location.href = link; return; }
    go('post');
  }

  // Escape hatch: add ?reset=1 to the address to clear everything.
  if (/[?&]reset=1/.test(window.location.search)) { try { localStorage.removeItem(KEY); } catch (e) {} S = blank(); }
  window.addEventListener('error', function () {
    if (document.getElementById('oops')) return;
    var d = document.createElement('div'); d.id = 'oops'; d.className = 'note';
    d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:9;background:#FDECEC;border-color:#E9A3A3';
    d.innerHTML = '<span>Something went wrong.</span><button class="btn ghost" style="margin-left:auto" id="oopsBtn">Start over</button>';
    document.body.appendChild(d);
    document.getElementById('oopsBtn').onclick = function () { try { localStorage.removeItem(KEY); } catch (e) {} location.href = location.pathname; };
  });
  try { history.replaceState({ step: S.step }, '', '#' + S.step); } catch (e) {}

  // Coming back from Stripe checkout: show the order.
  if (/[?&]paid=1/.test(window.location.search) && S.order) { S.step = 'post'; save(); }

  render();
})();
