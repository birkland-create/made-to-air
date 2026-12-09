/* Made to Air — builder.
   Plain JavaScript, no build step. Runs in Safari (iPhone/Mac), Chrome, Firefox, Edge.
   Choices are kept in this browser (localStorage) so a refresh doesn't lose work.
   Photos, video and audio stay on the device for now; uploading to storage comes next.

   Flow: Start → Pre-production (strategy, creative, storyboard) → Production (logo, locations, on camera)
         → Post-production decisions (music, voiceover, titles, versions) → Create (summary) → Pay → Done.

   LATER (agency version): the Strategy step gets deeper insight fields
   (research, personas, competitor notes, mandatories).
   LATER: scripts and ideas come from an AI writer; the templates below stand in for it. */
(function () {
  'use strict';

  var CFG = window.MTA_CONFIG || { testMode: true, paymentLinks: {} };
  var KEY = 'mta.v3';

  var PACKAGES = {
    screentest: { name: 'Screen Test', price: 99, installment: null, rounds: 1,
      formats: ['Vertical :30 for TikTok, Reels and Shorts'] },
    onair: { name: 'On-Air', price: 795, installment: 198.75, rounds: 2,
      formats: ['TV :30', 'TV :15', 'Vertical for TikTok, Reels and Shorts', 'Square for Facebook and Instagram', 'Widescreen for YouTube', 'Spanish version', 'Audio-only for radio and streaming'] },
    directors: { name: "Director's Cut", price: 1495, installment: 373.75, rounds: 3,
      formats: ['TV :30', 'TV :15', 'Vertical for TikTok, Reels and Shorts', 'Square for Facebook and Instagram', 'Widescreen for YouTube', 'Spanish version', 'Audio-only for radio and streaming'] }
  };
  var ROUTES = { prime: 'Prime Time', premiere: 'Premiere' };

  var FLOW = ['start', 'strategy', 'creative', 'board', 'logo', 'locations', 'camera', 'music', 'voiceover', 'titles', 'versions', 'create', 'pay', 'done'];
  var PHASES = {
    pre:  { name: 'Pre-production', ids: ['strategy', 'creative', 'board'] },
    prod: { name: 'Production', ids: ['logo', 'locations', 'camera'], labels: ['Logo & colors', 'Locations', 'On camera'] },
    post: { name: 'Post-production', ids: ['music', 'voiceover', 'titles', 'versions'], labels: ['Music', 'Voiceover', 'Titles', 'Versions'] }
  };
  function preLabels() { return ['Strategy', prem() ? 'Big idea' : 'Story & script', 'Storyboard']; }
  function phaseOf(step) { for (var k in PHASES) if (PHASES[k].ids.indexOf(step) > -1) return k; return 'final'; }

  var GOALS = [['calls', 'Get more calls'], ['offer', 'Promote an offer'], ['trust', 'Build trust'], ['new', 'Announce something new'], ['other', 'Other']];
  var AUDIENCES = ['Homeowners', 'Families', 'Seniors', 'Young adults', 'Other businesses', 'Everyone nearby', 'Other'];
  var FEELINGS = ['Relieved', 'Excited', 'Confident', 'Amused', 'Inspired', 'Cared for', 'Other'];
  var TONES = ['Heartfelt', 'Funny', 'Inspiring', 'Bold', 'Calm', 'Other'];
  var ACTIONS = ['Call us', 'Visit our website', 'Stop by', 'Book online', 'Other'];
  var CTA_FIELD = {
    'Call us': ['Your phone number', '(931) 555-0142', 'tel'],
    'Visit our website': ['Your website address', 'www.hollowcreekhvac.com', 'url'],
    'Stop by': ['Your street address', '123 Main St, Columbia, TN', 'text'],
    'Book online': ['Your booking link', 'hollowcreekhvac.com/book', 'url'],
    'Other': ['Exactly what viewers should do', 'Text HEAT to 55555', 'text']
  };
  var VOICES = [['warm', 'Warm', 'Friendly neighbor, unhurried'], ['deep', 'Deep', 'Classic announcer'], ['bright', 'Bright', 'Upbeat and energetic'], ['southern', 'Southern', 'Warm Middle Tennessee drawl']];
  var MUSIC = [
    ['acoustic', 'Warm acoustic', 'Guitar and soft percussion', ['Heartfelt', 'Calm']],
    ['pop', 'Upbeat pop', 'Bright, bouncy, feel-good', ['Funny', 'Bold']],
    ['cinematic', 'Big cinematic', 'Swelling strings and drums', ['Inspiring', 'Bold']],
    ['piano', 'Gentle piano', 'Simple, warm, reassuring', ['Heartfelt', 'Calm']],
    ['retro', 'Retro synth', '80s energy, a little cheeky', ['Funny']],
    ['country', 'Front-porch country', 'Twang, slide guitar, hometown', ['Heartfelt', 'Funny']]
  ];

  // Prime Time story concepts by goal (6 each; shown 3 at a time).
  var STORIES = {
    calls: [
      ['The Coldest Night', 'Something breaks at the worst moment. Headlights pull in. By morning, everything is right again.'],
      ['The Standoff', 'A small household war ends the day {biz} shows up and fixes the real problem.'],
      ['Every Driveway', 'The same truck in every driveway on the street. The neighbors already chose.'],
      ['Before the Coffee Brews', 'A call at 7:00. {biz} is at the door before the coffee is ready.'],
      ['The Fridge Note', 'A family leaves one sticky note on the fridge: "Call {biz}." Nobody argues.'],
      ['Saved the Weekend', 'The big family weekend is about to fall apart. One call saves it.']
    ],
    offer: [
      ['Countdown', 'The clock is ticking on a deal this good. Here is why people are already lining up.'],
      ['Too Good to Be True', 'A skeptic keeps looking for the catch. There isn\'t one.'],
      ['The Tip-Off', 'One neighbor whispers the deal to another, and it spreads down the block.'],
      ['Price Tag Reveal', 'Everyone guesses the price. Everyone guesses too high.'],
      ['The Smart Shopper', 'She compared everyone in town. Here\'s where she ended up.'],
      ['Last Call', 'The offer ends soon. The town is not about to miss it.']
    ],
    trust: [
      ['Years of Yes', 'The faces, the handshakes and the promise that built {biz}.'],
      ['The Long Way', 'Small moments that show we do it right, even when nobody is watching.'],
      ['Ask Around', 'Real customers, one line each, telling you what we\'re like.'],
      ['Our Name on It', 'Why the owner still puts their own name on every job.'],
      ['Second Generation', 'The kids of our first customers are calling us now.'],
      ['The Promise', 'One simple promise, kept every single time.']
    ],
    'new': [
      ['Big Reveal', 'The doors open on something new. Here is what changes for you.'],
      ['Before and After', 'Life before, life after. The difference is {biz}.'],
      ['First in Line', 'Meet the first customers to try it and see their reactions.'],
      ['Sneak Peek', 'A behind-the-scenes look at what we\'ve been building.'],
      ['You Asked, We Built It', 'Customers asked for it. Here it is.'],
      ['Grand Opening', 'Ribbon, scissors, and a whole town invited.']
    ],
    other: [
      ['A Day With Us', 'From first light to closing time, see what makes {biz} different.'],
      ['The Problem Solver', 'One problem, one call, one happy ending.'],
      ['Ask Around', 'Real customers, one line each, telling you what we\'re like.'],
      ['Our Name on It', 'Why the owner still puts their own name on every job.'],
      ['Before and After', 'Life before, life after. The difference is {biz}.'],
      ['The Promise', 'One simple promise, kept every single time.']
    ]
  };
  // Premiere big ideas. tones = where they fit; edgy = never recommended for sensitive businesses or gentle tones.
  var IDEAS = [
    ['Prehistoric Problem', 'A T. rex keeps knocking the neighborhood over until {biz} shows up with the fix.', ['Funny', 'Bold'], false],
    ['Showdown at High Noon', 'A dusty western standoff: the problem on one side, {biz} on the other. Only one walks away.', ['Funny', 'Bold'], false],
    ['Mission Control', 'Countdown, liftoff, problem solved. {biz} runs every job like a space launch.', ['Inspiring', 'Bold'], false],
    ['Claymation Town', 'A handmade clay neighborhood where {biz} quietly makes everyone\'s day better.', ['Heartfelt', 'Calm', 'Funny'], false],
    ['Nature Documentary', 'A hushed narrator observes the rare, happy {biz} customer in its natural habitat.', ['Funny', 'Calm'], false],
    ['1980s Infomercial', 'Big hair, bigger promises and a hotline that actually delivers.', ['Funny', 'Bold'], false],
    ['The Storybook', 'A bedtime-story page turns, and {biz} is the hero of the town.', ['Heartfelt', 'Calm', 'Inspiring'], false],
    ['Game Show Grand Prize', 'Contestants race for the ultimate prize: {biz}.', ['Funny', 'Bold'], false],
    ['An Original Hero', 'An ordinary day. A call for help. A brand-new hero in a {biz} uniform.', ['Inspiring', 'Bold'], false],
    ['Time Travelers Agree', 'Customers from 1955 and 2099 meet in the middle and agree on one thing: {biz}.', ['Funny', 'Inspiring'], false],
    ['Painted Moments', 'Soft watercolor scenes of the people {biz} has helped, one brushstroke at a time.', ['Heartfelt', 'Calm', 'Inspiring'], false],
    ['Zombie Rescue', 'The neighborhood is overrun, but {biz} keeps the lights on and the snacks stocked.', ['Funny', 'Bold'], true]
  ];
  var DARK = /zombie|apocalyp|horror|blood|gore|monster|ghost|haunt|death|dead|corpse|skull|kill|murder|war\b|explosion|explode|scary|creepy|demon|devil|slasher|vampire/i;
  var SENSITIVE = /funeral|hospice|cemetery|memorial|mortuary|hospital|clinic|medical|health|dental|dentist|doctor|pediatric|church|ministry|school|daycare|child|bank|credit union|insurance|law|attorney|legal|government|county|city of|police|fire dept|senior living|nursing/i;
  var FAMOUS = /star wars|marvel|disney|pixar|pok[eé]mon|mario|batman|superman|spider-?man|harry potter|barbie|jurassic|godzilla|taylor swift|beyonc|elvis|dolly parton|mickey|nfl|nba|super bowl|olympic/i;
  var VAGUE_CTA = /^(our |the |my )?(website|web site|site|phone|phone number|number|address|link|url|call us|book online|tbd|n\/?a|none)\.?$/i;

  // ---------- state ----------
  function blank() {
    return {
      step: 'start', route: 'prime', pkg: 'onair',
      business: '', industry: '',
      audience: ['Homeowners'], audienceOther: '', insight: '', goal: 'calls', goalOther: '',
      message: '', feeling: 'Relieved', feelingOther: '', tone: 'Heartfelt', toneOther: '',
      action: 'Call us', actionOther: '', ctaDetail: '',
      page: 0, story: -1, idea: '', customIdea: '', script: 0, seen: '',
      locks: {}, board: null,
      colors: ['#1F3B5C', '#E07A2E', '#F4EFE6'],
      shotsDone: {}, takes: {}, extras: 0,
      releaseChecked: false, releaseName: '', releaseDate: '',
      music: '', voice: '', ownVoice: false,
      tOpen: '', tLine: '', tCta: '', tFine: '', logoSpot: 'end',
      lead: 'tv', payPlan: 'full', order: null, prevStep: 'start'
    };
  }
  var S = load();
  var media = { logo: null, shots: {}, extras: [], takes: {}, voice: null, warn: '' }; // this visit only
  var UI = { thinking: null, exhausted: false, toast: '', switchOpen: false };

  function load() {
    try { var raw = localStorage.getItem(KEY); if (raw) return Object.assign(blank(), JSON.parse(raw)); } catch (e) {}
    return blank();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  // ---------- helpers ----------
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { return '$' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
  function biz() { return S.business.trim() || 'your business'; }
  function msg() { return S.message.trim().replace(/[.!]+$/, '') || 'Licensed, local and upfront'; }
  function fill(t) { return t.replace(/\{biz\}/g, biz()); }
  function val(f) { return S[f] === 'Other' || S[f] === 'other' ? (S[f + 'Other'].trim() || 'Other') : S[f]; }
  function tone() { return val('tone'); }
  function feeling() { return val('feeling').toLowerCase(); }
  function audienceText() { return S.audience.map(function (a) { return a === 'Other' ? (S.audienceOther.trim() || 'Other') : a; }).join(' & ') || 'everyone nearby'; }
  function pkg() { return PACKAGES[S.pkg]; }
  function prem() { return S.route === 'premiere'; }
  function idx() { return FLOW.indexOf(S.step); }
  function rounds() { var r = pkg().rounds; return r + ' revision round' + (r > 1 ? 's' : ''); }
  function routeChip() { return ROUTES[S.route].toUpperCase() + ' · ' + pkg().name.toUpperCase(); }
  function pressed(b) { return ' aria-pressed="' + (b ? 'true' : 'false') + '"'; }
  function cls() { return 'screen' + (prem() ? ' premiere' : ''); }
  function ctaLine() {
    var d = S.ctaDetail.trim(), a = S.action;
    if (a === 'Call us') return 'Call ' + (d || 'today') + '.';
    if (a === 'Visit our website') return 'Visit ' + (d || 'our website') + '.';
    if (a === 'Stop by') return 'Stop by ' + (d || 'today') + '.';
    if (a === 'Book online') return 'Book online at ' + (d || 'our website') + '.';
    return (S.actionOther.trim() || d || 'Get in touch today') + (d && S.actionOther.trim() ? ': ' + d : '') + '.';
  }
  function strategyKey() { return [S.goal, S.goalOther, S.tone, S.toneOther, S.audience.join(), S.feeling, S.industry, S.business].join('|'); }

  var MAX_BYTES = 250 * 1024 * 1024;
  function mb(n) { return n > 1048576 ? Math.round(n / 1048576) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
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
  function isVideo(f) { return (f.type || '').indexOf('video') === 0 || /\.(mov|mp4|m4v|webm)$/i.test(f.name || ''); }

  // ---------- navigation ----------
  function go(step, fromHistory) {
    if (step === 'faq' && S.step !== 'faq') S.prevStep = S.step;
    S.step = step; UI.exhausted = false; save(); render(); window.scrollTo(0, 0);
    if (!fromHistory) { try { history.pushState({ step: step }, '', '#' + step); } catch (e) {} }
  }
  var WRAPS = {
    board: ['pre', 'logo'], camera: ['prod', 'music'], versions: ['post', 'create']
  };
  function next() {
    var w = WRAPS[S.step];
    if (w) { if (S.step === 'board') S.locks.board = true; showWrap(w[0], w[1]); return; }
    go(FLOW[Math.min(idx() + 1, FLOW.length - 1)]);
  }
  function back() { if (S.step === 'faq') return go(S.prevStep || 'start'); go(FLOW[Math.max(idx() - 1, 0)]); }
  window.addEventListener('popstate', function (e) {
    var st = (e.state && e.state.step) || (location.hash || '').slice(1) || 'start';
    if (FLOW.indexOf(st) > -1 || st === 'faq') go(st, true);
  });

  // ---------- recommendations, scripts, fit checks ----------
  function sensitiveBiz() { return SENSITIVE.test(S.industry + ' ' + S.business); }
  function gentle() { return S.tone === 'Heartfelt' || S.tone === 'Calm'; }
  function storyPool() { return STORIES[S.goal] || STORIES.other; }
  function ideaPool() {
    var pool = IDEAS.filter(function (i) { return !(i[3] && (sensitiveBiz() || gentle())); });
    var t = S.tone, match = pool.filter(function (i) { return i[2].indexOf(t) > -1; });
    return match.concat(pool.filter(function (i) { return i[2].indexOf(t) < 0; }));
  }
  function pool() { return prem() ? ideaPool() : storyPool(); }
  function pages() { return Math.ceil(pool().length / 3); }
  function concept() {
    if (prem()) {
      if (S.idea === 'custom') return S.customIdea.trim() ? ['Your own idea', S.customIdea.trim()] : null;
      var i = IDEAS.filter(function (x) { return x[0] === S.idea; })[0];
      return i ? [i[0], fill(i[1])] : null;
    }
    var s = storyPool()[S.story];
    return s ? [s[0], fill(s[1])] : null;
  }
  function firstSentence(t) { var m = t.match(/^[^.!?]+[.!?]/); return m ? m[0] : t; }
  function scripts(c) {
    if (!c) return [];
    var insight = S.insight.trim().replace(/[.!]+$/, '');
    return [
      ['Storyteller', ':30', firstSentence(c[1]) + ' That\'s when ' + biz() + ' steps in. ' + msg() + '. ' + ctaLine()],
      ['Straight talk', ':30', (insight ? 'You care about ' + insight.charAt(0).toLowerCase() + insight.slice(1) + '.' : 'You just want it handled, fast.') + ' So do we. That\'s why ' + biz() + ' is here. ' + msg() + '. ' + ctaLine()],
      ['Short & punchy', ':15', c[0] + '. ' + biz() + '. ' + msg() + '. ' + ctaLine()]
    ];
  }
  function fitWarning(text) {
    if (!text) return '';
    var f = text.match(FAMOUS);
    if (f) return 'We can\'t use famous characters, brands or celebrities like "' + f[0] + '". We\'ll make an original version that gives the same feeling.';
    var d = text.match(DARK);
    if (d && (sensitiveBiz() || gentle())) {
      var why = [tone() + ' tone'];
      if (S.industry.trim()) why.push(S.industry.trim());
      why.push('wanting people to feel ' + feeling());
      return 'Heads up: "' + d[0] + '" may clash with your strategy (' + why.join(', ') + '). Some viewers could read it the wrong way. You can keep it, or pick a recommended idea.';
    }
    return '';
  }
  function ctaWarning() {
    var d = S.ctaDetail.trim();
    if (!d) return '';
    if (VAGUE_CTA.test(d)) return 'Type the real thing, not a description. This shows on screen exactly as you write it.';
    if ((S.action === 'Visit our website' || S.action === 'Book online') && d.indexOf('.') < 0) return 'That doesn\'t look like a web address yet. Try something like www.yourbusiness.com.';
    if (S.action === 'Call us' && (d.replace(/\D/g, '').length < 7)) return 'That doesn\'t look like a full phone number yet.';
    return '';
  }

  // ---------- storyboard ----------
  function defaultBoard() {
    var c = concept() || ['Your story', ''], sc = scripts(concept())[S.script] || ['', '', ''];
    var cl = ctaLine(), full = sc[2], body = full.slice(-cl.length) === cl ? full.slice(0, -cl.length).trim() : full;
    var lines = (body.match(/"[^"]+"[.!?]?|[^.!?"]+[.!?]+/g) || [body]).map(function (l) { return l.trim(); }).filter(Boolean);
    var vo = ['', '', '', '', '', cl];
    if (lines.length >= 5) { vo = lines.slice(0, 4).concat([lines.slice(4).join(' '), cl]); }
    else { [0, 2, 4, 3, 1].slice(0, lines.length).sort().forEach(function (slot, k) { vo[slot] = lines[k]; }); }
    var act = prem() ? [
      'WIDE: the world of "' + c[0] + '" opens.',
      'The world reacts. Things get wild.',
      biz() + ' steps in.',
      'CLOSE-UP: the fix, the product, the moment.',
      'PAYOFF: everyone feels ' + feeling() + '.',
      'END CARD: logo and call to action.'
    ] : [
      'WIDE: the moment it all goes wrong.',
      'CLOSE-UP: faces. Worry turns to hope.',
      biz() + ' arrives.',
      'MEDIUM: your team at work.',
      'PAYOFF: everyone feels ' + feeling() + '.',
      'END CARD: logo and call to action.'
    ];
    return act.map(function (a, i) { return { a: a, v: vo[i] }; });
  }
  function boardNotes() {
    if (!S.board) return [];
    var all = S.board.map(function (f) { return f.v; }).join(' '), n = [];
    if (S.business.trim() && all.toLowerCase().indexOf(S.business.trim().toLowerCase()) < 0) n.push('Your business name isn\'t in the spot anymore. Viewers might not know who it\'s for.');
    var w = fitWarning(all); if (w) n.push(w);
    if (S.ctaDetail.trim() && all.indexOf(S.ctaDetail.trim()) < 0) n.push('Your ' + (CTA_FIELD[S.action] || CTA_FIELD.Other)[0].toLowerCase() + ' isn\'t on the end card. Add it back so people know what to do.');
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
      '<span class="poster-foot">' + esc(tone().toUpperCase()) + ' · ' + esc(audienceText().toUpperCase()) + '</span></div>';
  }

  // ---------- missing before pay ----------
  function missing() {
    var m = [];
    if (!S.business.trim()) m.push(['strategy', 'Your business name']);
    if (!S.ctaDetail.trim()) m.push(['strategy', 'Where viewers should go']);
    if (!S.locks.story) m.push(['creative', prem() ? 'Lock in your big idea and script' : 'Lock in your story and script']);
    if (!(S.releaseChecked && S.releaseName.trim().length > 2)) m.push(['locations', 'Sign the release']);
    if (!S.music) m.push(['music', 'Pick your music']);
    if (!S.voice) m.push(['voiceover', 'Choose your voiceover']);
    return m;
  }

  // ---------- building blocks ----------
  function wordmark() { return '<span class="wordmark" aria-label="Made to Air"><span class="rec" aria-hidden="true"></span>MADE TO AIR</span>'; }
  function top(chipText, noBack) {
    var left = noBack ? wordmark() : '<button class="back" data-a="back">Back</button>';
    var dark = prem() && ['start', 'faq'].indexOf(S.step) < 0;
    return (dark ? '<span class="slate-top" aria-hidden="true"></span>' : '') +
      '<div class="top">' + left + (chipText ? '<span class="chip' + (dark ? ' dark' : '') + '">' + esc(chipText) + '</span>' : '') + '</div>';
  }
  function stage(phase, cur) {
    var P = PHASES[phase], labels = phase === 'pre' ? preLabels() : P.labels, word = prem() ? 'SCENE' : 'STEP';
    var segs = labels.map(function (s, i) {
      var c = i < cur ? 'done' : (i === cur ? 'now' : '');
      return '<button class="seg ' + c + '" data-a="jump" data-v="' + P.ids[i] + '"' + (i === cur ? ' aria-current="step"' : '') + '><i></i><span>' + esc(s) + (i < cur ? ' ✓' : '') + '</span></button>';
    }).join('');
    return '<nav class="stage" aria-label="' + P.name + ' steps"><div class="stage-head"><span class="stage-name">' + P.name + '</span><span class="label">' + word + ' ' + (cur + 1) + ' OF ' + labels.length + '</span></div>' +
      '<div class="segs" style="grid-template-columns:repeat(' + labels.length + ',minmax(0,1fr))">' + segs + '</div></nav>';
  }
  function head(t, p) { return '<div><h1>' + esc(t) + '</h1>' + (p ? '<p class="lede">' + p + '</p>' : '') + '</div>'; }
  function foot(small, big, label, action) {
    return '<div class="foot"><div><small>' + esc(small) + '</small><strong>' + esc(big) + '</strong></div><button class="btn" data-a="' + (action || 'next') + '">' + esc(label) + '</button></div>';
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
  function warnBox(id, text) { return '<div id="' + id + '" class="note warn"' + (text ? '' : ' hidden') + '><span aria-hidden="true">!</span><span>' + esc(text) + '</span></div>'; }
  function lockedStamp(text) { return '<div class="locked"><span class="lock-ic" aria-hidden="true">🔒</span><span><b>LOCKED IN</b>' + esc(text) + '</span></div>'; }
  function fixNote() {
    return '<div class="fixnote"><b>Don\'t sweat it.</b> Small tweaks like text, a music swap or logo size get fixed in post and don\'t use a revision. You get ' + rounds() + ' for bigger changes, so make each one count.</div>';
  }
  function thinkingBox() {
    var t = UI.thinking;
    return '<div class="thinking" role="status"><span class="spark" aria-hidden="true"></span><div>' +
      t.lines.slice(0, t.i + 1).map(function (l, i) { return '<div class="' + (i < t.i ? 'done' : 'now') + '">' + (i < t.i ? '✓ ' : '') + esc(l) + '</div>'; }).join('') + '</div></div>';
  }
  function recap() {
    return '<div class="recap"><span class="spark still" aria-hidden="true"></span><div class="recap-body"><span class="label">BUILT FROM YOUR STRATEGY</span>' +
      '<span>' + esc(tone()) + ' · ' + esc(audienceText()) + ' · feel ' + esc(feeling()) + '</span></div>' +
      '<button class="link" data-a="jump" data-v="strategy">Edit</button></div>';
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
  function toast(t) {
    UI.toast = t; var el = document.getElementById('toast');
    if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.innerHTML = '<span class="lock-ic" aria-hidden="true">🔒</span>' + esc(t); el.className = 'show';
    clearTimeout(toast.t); toast.t = setTimeout(function () { el.className = ''; }, 3200);
  }

  // ---------- wrap takeover ----------
  var WRAP_TEXT = {
    pre: ['That\'s a wrap on Pre-production!', 'Your story is locked and your storyboard is approved. Next up: Production. Lights, locations, and maybe you on camera.', 'Roll camera'],
    prod: ['Cut! Production is in the can.', 'Your logo, locations and scenes are captured. Next: Post-production, where the music, voice and titles come together.', 'Into the edit suite'],
    post: ['Final cut decisions: done.', 'Every call is made. All that\'s left is the premiere. Let\'s see your spot.', 'See your spot']
  };
  function showWrap(phase, nextStep) {
    var t = WRAP_TEXT[phase], el = document.createElement('div');
    el.className = 'wrap-ov ' + (prem() ? 'premiere' : ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML = '<div class="wrap-card"><svg class="slate" viewBox="0 0 120 100" aria-hidden="true">' +
      '<g class="arm"><rect x="8" y="14" width="104" height="18" rx="2" fill="#1B1A16" stroke="#FBF8F1" stroke-width="2"/><path d="M14 14l12 18M38 14l12 18M62 14l12 18M86 14l12 18" stroke="#F2B33D" stroke-width="8"/></g>' +
      '<rect x="8" y="36" width="104" height="58" rx="3" fill="#1B1A16" stroke="#FBF8F1" stroke-width="2"/><path d="M14 36l12 12M38 36l12 12M62 36l12 12M86 36l12 12" stroke="#FBF8F1" stroke-width="6" opacity=".9"/>' +
      '<text x="16" y="70" fill="#FBF8F1" font-family="Bebas Neue, Impact, sans-serif" font-size="10" letter-spacing="1">' + esc(biz().toUpperCase().slice(0, 20)) + '</text>' +
      '<text x="16" y="86" fill="#F2B33D" font-family="IBM Plex Mono, monospace" font-size="8">SCENE ' + ({ pre: 1, prod: 2, post: 3 })[phase] + ' · TAKE 1</text></svg>' +
      '<h2>' + esc(t[0]) + '</h2><p>' + esc(t[1]) + '</p><button class="btn big" id="wrapGo">' + esc(t[2]) + '</button></div>';
    document.body.appendChild(el); document.body.classList.add('noscroll');
    setTimeout(function () { el.classList.add('snap'); }, 60);
    var b = document.getElementById('wrapGo'); b.focus();
    b.onclick = function () { el.remove(); document.body.classList.remove('noscroll'); go(nextStep); };
  }

  // ---------- in-app recorder (camera with teleprompter, or microphone) ----------
  var REC = null;
  function pickMime(kind) {
    if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported) return '';
    var c = kind === 'video' ? ['video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'] : ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'];
    for (var i = 0; i < c.length; i++) if (MediaRecorder.isTypeSupported(c[i])) return c[i];
    return '';
  }
  function openRecorder(o) {
    closeRecorder();
    var el = document.createElement('div'); el.className = 'rec-ov ' + o.kind; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    document.body.appendChild(el); document.body.classList.add('noscroll');
    REC = { o: o, el: el, stream: null, mr: null, chunks: [], blob: null, url: null, timers: [], phase: 'ask', left: 0 };
    el.addEventListener('click', recClick);
    el.addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      if (f.size > MAX_BYTES) { alert('That file is too long. Keep it under a minute.'); return; }
      var keep = REC.o.onKeep; closeRecorder(); keep(f);
    });
    recRender();
    if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') { REC.phase = 'fallback'; return recRender(); }
    var c = o.kind === 'video' ? { video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: true } : { audio: true };
    navigator.mediaDevices.getUserMedia(c).then(function (s) {
      if (!REC) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
      REC.stream = s; REC.phase = 'ready'; recRender();
    }).catch(function () { if (REC) { REC.phase = 'fallback'; recRender(); } });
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
    var prompter = '<div class="prompter"><span class="dir">' + esc(o.direction) + '</span><p class="line">' + esc(o.line) + '</p></div>';
    var body = '';
    if (r.phase === 'ask') body = '<div class="rec-center"><p>' + (o.kind === 'video' ? 'Allow the camera and microphone so we can roll.' : 'Allow the microphone so we can record.') + '</p></div>';
    if (live) {
      body = (o.kind === 'video' ? '<video class="preview" autoplay playsinline muted></video>' : '<div class="mic' + (r.phase === 'rec' ? ' on' : '') + '" aria-hidden="true">🎙</div>') + prompter +
        (r.phase === 'count' ? '<div class="count">' + r.left + '</div>' : '') +
        (r.phase === 'rec' ? '<div class="recbar"><i style="width:' + Math.min(100, r.pct || 0) + '%"></i></div>' : '') +
        '<div class="rec-controls">' + (r.phase === 'ready' ? '<span class="tip">' + esc(o.tip) + '</span><button class="rec-btn" data-r="start" aria-label="Start recording"><span></span></button>'
          : r.phase === 'rec' ? '<button class="rec-btn stop" data-r="stop" aria-label="Stop recording"><span></span></button>' : '') + '</div>';
    }
    if (r.phase === 'review') {
      body = (o.kind === 'video' ? '<video class="playback" src="' + r.url + '" controls playsinline></video>' : '<div class="mic" aria-hidden="true">🎙</div><audio src="' + r.url + '" controls></audio>') +
        '<div class="rec-controls review"><button class="btn ghost" data-r="retake">Retake</button><button class="btn" data-r="keep">Keep this take</button></div>';
    }
    if (r.phase === 'fallback') {
      body = prompter + '<div class="rec-center"><p>' + (o.kind === 'video' ? 'Your browser opened the camera another way. Read your line above, then tap below to record.' : 'Record it with your phone\'s Voice Memos app, then choose the file here.') + '</p>' +
        '<label class="btn">' + (o.kind === 'video' ? 'Open camera' : 'Choose recording') + '<input type="file" class="hidden-file" accept="' + (o.kind === 'video' ? 'video/*" capture="user' : 'audio/*') + '"></label></div>';
    }
    r.el.innerHTML = '<div class="rec-top"><span class="label">' + esc(o.title) + '</span><button class="rec-x" data-r="close" aria-label="Close">✕</button></div>' + body;
    if (live && o.kind === 'video') { var v = r.el.querySelector('video.preview'); if (v) { v.srcObject = r.stream; var p = v.play(); if (p && p.catch) p.catch(function () {}); } }
  }
  function recClick(e) {
    var t = e.target.closest('[data-r]'); if (!t || !REC) return;
    var a = t.getAttribute('data-r'), r = REC;
    if (a === 'close') return closeRecorder();
    if (a === 'start') {
      r.phase = 'count'; r.left = 3; recRender();
      var cd = setInterval(function () {
        if (!REC) return clearInterval(cd);
        r.left--; if (r.left > 0) return recRender();
        clearInterval(cd); startRec();
      }, 800); r.timers.push(cd);
    }
    if (a === 'stop') stopRec();
    if (a === 'retake') { if (r.url) URL.revokeObjectURL(r.url); r.url = null; r.blob = null; r.phase = 'ready'; recRender(); }
    if (a === 'keep') { var keep = r.o.onKeep, blob = r.blob; closeRecorder(); keep(blob); }
  }
  function startRec() {
    var r = REC, mime = pickMime(r.o.kind), mr;
    try { mr = mime ? new MediaRecorder(r.stream, { mimeType: mime }) : new MediaRecorder(r.stream); }
    catch (e) { r.phase = 'fallback'; return recRender(); }
    r.chunks = []; r.mr = mr;
    mr.ondataavailable = function (ev) { if (ev.data && ev.data.size) r.chunks.push(ev.data); };
    mr.onstop = function () {
      if (REC !== r) return;
      r.blob = new Blob(r.chunks, { type: mr.mimeType || mime || (r.o.kind === 'video' ? 'video/mp4' : 'audio/mp4') });
      r.url = URL.createObjectURL(r.blob); r.phase = 'review'; recRender();
    };
    mr.start(250); r.phase = 'rec'; r.pct = 0; recRender();
    var t0 = Date.now(), max = r.o.max * 1000;
    var iv = setInterval(function () {
      if (REC !== r) return clearInterval(iv);
      r.pct = (Date.now() - t0) / max * 100;
      var bar = r.el.querySelector('.recbar i'); if (bar) bar.style.width = Math.min(100, r.pct) + '%';
      if (Date.now() - t0 >= max) { clearInterval(iv); stopRec(); }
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
        '<div class="route-col"><button class="route premiere-card" data-a="route" data-v="premiere">' +
          '<span class="stripe" aria-hidden="true"></span><span class="label" style="color:#F2B33D">PREMIUM</span>' +
          '<span class="route-name">Premiere</span>' +
          '<span class="route-sub dim">Your wildest idea, made real. Dinosaurs? Westerns? Claymation? You call it.</span>' +
          '<span class="route-price"><span class="price">' + money(p.directors.price) + '</span><span class="dim">or 4 × ' + money(p.directors.installment) + '</span></span>' +
        '</button><button class="go-btn" data-a="route" data-v="premiere">GET STARTED<small>PAY LATER</small></button></div>' +
        '<div class="route-col"><button class="route prime-card" data-a="route" data-v="prime">' +
          '<span class="stripe" aria-hidden="true"></span><span class="label" style="color:#8A5A00">PROVEN</span>' +
          '<span class="route-name">Prime Time</span>' +
          '<span class="route-sub" style="color:#5C5646">Stories that work for local businesses, made yours. <span class="dot"></span>On air in 2 days.</span>' +
          '<span class="route-price"><span class="price">' + money(p.onair.price) + '</span><span style="color:#5C5646">or try it for ' + money(p.screentest.price) + '</span></span>' +
        '</button><button class="go-btn" data-a="route" data-v="prime">GET STARTED<small>PAY LATER</small></button></div>' +
      '</div>' +
      '<p class="small" style="text-align:center;margin:0">No card until you hit Create. <button class="link" data-a="faq">Questions? Read the FAQ</button></p>' +
      (S.business ? '<button class="back" style="align-self:center" data-a="reset">Start over</button>' : '') +
      '</section>';
  };

  screens.strategy = function () {
    var cf = CTA_FIELD[S.action] || CTA_FIELD.Other;
    return '<section class="' + cls() + '">' + top(routeChip()) + stage('pre', 0) +
      head('Your strategy', 'Insights first, ideas second. Everything here shapes the ideas we recommend next.') +
      '<div class="card"><span class="label">YOUR BUSINESS</span>' + field('Business name', 'business', 'Hollow Creek Heating & Air') + field('What do you do?', 'industry', 'Heating and air repair') + '</div>' +
      '<div class="card"><span class="label">WHO IS IT FOR?</span>' + opts('audience', AUDIENCES, true) +
        field('What do they care about most?', 'insight', 'Not being stuck without heat on the coldest night of the year', 2) + '</div>' +
      '<div class="card"><span class="label">THE GOAL</span>' + opts('goal', GOALS) + '</div>' +
      '<div class="card"><span class="label">YOUR MESSAGE</span>' + field('The one thing they should remember', 'message', 'We show up fast, day or night, with upfront pricing.', 2) +
        '<span class="field" style="margin-top:4px">How should they feel afterward?</span>' + opts('feeling', FEELINGS) + '</div>' +
      '<div class="card"><span class="label">TONE</span>' + opts('tone', TONES) + '</div>' +
      '<div class="card"><span class="label">CALL TO ACTION</span>' + opts('action', ACTIONS) +
        '<label class="field">' + esc(cf[0]) + '<input type="text" data-in="ctaDetail" value="' + esc(S.ctaDetail) + '" placeholder="' + esc(cf[1]) + '" inputmode="' + cf[2] + '" autocomplete="off"></label>' +
        '<p class="small" style="margin:0">This goes on screen exactly as you type it, so use the real thing.</p>' + warnBox('ctaWarn', ctaWarning()) + '</div>' +
      '</section>' + foot('NEXT IN PRE-PRODUCTION', preLabels()[1], 'Next');
  };

  screens.creative = function () {
    if (!S.locks.story && !UI.thinking && S.seen !== strategyKey()) {
      setTimeout(function () {
        think(['Reading your strategy', 'Matching ' + (prem() ? 'big ideas' : 'stories') + ' to ' + audienceText(), 'Writing it in a ' + tone().toLowerCase() + ' tone'], function () { S.seen = strategyKey(); S.page = 0; });
      }, 0);
    }
    var title = prem() ? 'Your big idea' : 'Pick your story';
    var lede = prem() ? 'You\'re the creative director. Here are wild ideas that fit your strategy. Pick one, choose a script, and lock it in.' : 'Recommended for your goal and audience. Pick a story, choose a script, and lock it in.';
    var c = concept(), body;
    if (UI.thinking) body = thinkingBox();
    else if (S.locks.story && c) {
      var sc = scripts(c)[S.script];
      body = lockedStamp(prem() ? 'Big idea and script. That\'s the biggest call a producer makes.' : 'Story and script. That\'s the biggest call a producer makes.') +
        '<div class="story picked"><b>' + esc(c[0]) + '</b><span>' + esc(c[1]) + '</span><div class="script-sel"><span class="label">' + esc(sc[0].toUpperCase()) + ' · ' + sc[1] + '</span><p>' + esc(sc[2]) + '</p></div></div>' +
        '<button class="link" style="align-self:flex-start" data-a="unlock">Change my mind</button>';
    } else {
      var list = pool().slice(S.page * 3, S.page * 3 + 3);
      body = list.map(function (it, k) {
        var key = prem() ? it[0] : String(S.page * 3 + k), on = prem() ? S.idea === it[0] : S.story === S.page * 3 + k;
        var inner = '<button class="story" data-a="pick" data-v="' + esc(key) + '"' + pressed(on) + '>' + (S.page === 0 && k === 0 ? '<span class="badge">TOP MATCH</span>' : '') +
          '<b>' + esc(it[0]) + '</b><span>' + esc(fill(it[1])) + '</span>' + (prem() ? '<span class="fits">FITS: ' + esc(it[2].join(' · ').toUpperCase()) + '</span>' : '') + '</button>';
        return inner + (on ? scriptPicker() : '');
      }).join('');
      body += UI.exhausted
        ? '<div class="note"><span aria-hidden="true">✦</span><span>That\'s every idea for this strategy. Tweak your strategy for a fresh batch' + (prem() ? ', or pitch your own below.' : '.') + '</span></div><button class="btn ghost" data-a="jump" data-v="strategy">Tweak my strategy</button>'
        : '<button class="btn ghost" data-a="more">' + (S.page + 1 < pages() ? 'Show me other ideas' : 'Back to the first ideas') + '</button>';
      if (prem()) {
        var w = S.idea === 'custom' ? fitWarning(S.customIdea) : '';
        body += '<div class="card' + (S.idea === 'custom' ? ' strong' : '') + '"><span class="label">OR PITCH YOUR OWN</span>' +
          '<label class="field">Anything you can imagine<textarea rows="3" data-in="customIdea" placeholder="A T. rex stomps through Columbia, stops at our shop, and leaves with a brand-new AC unit.">' + esc(S.customIdea) + '</textarea></label>' +
          warnBox('ideaWarn', w) + (S.idea === 'custom' && S.customIdea.trim() ? scriptPicker() : '') +
          '<p class="small" style="margin:0">Custom ideas are experimental and may not come out exactly as pictured. We\'ll tell you before you pay if yours can\'t be done. Original creations only: no famous characters, logos or celebrities.</p></div>';
      }
    }
    return '<section class="' + cls() + '">' + top(routeChip()) + stage('pre', 1) + head(title, lede) + recap() +
      '<div class="stack">' + body + '</div></section>' + foot('NEXT IN PRE-PRODUCTION', 'Your storyboard', 'Next');
  };
  function scriptPicker() {
    var list = scripts(concept());
    return '<div class="scripts"><span class="label">PICK A SCRIPT</span>' + list.map(function (s, i) {
      return '<button class="script-opt" data-a="script" data-v="' + i + '"' + pressed(S.script === i) + '><span class="label">' + esc(s[0].toUpperCase()) + ' · ' + s[1] + '</span><span>' + esc(s[2]) + '</span></button>';
    }).join('') + '<button class="btn" data-a="lockStory">Lock it in</button></div>';
  }

  screens.board = function () {
    if (!S.board) { S.board = defaultBoard(); save(); }
    var times = ['00:00', '00:05', '00:10', '00:15', '00:21', '00:26'], colors = ['#1E2A4A', '#3A3550', '#24304F', '#5A4632', '#8A6A3A', '#FFFFFF'];
    var frames = S.board.map(function (f, i) {
      var light = i === 5, fixed = i === 2 || i === 5;
      return '<div class="frame"><div class="pic" style="background:' + colors[i] + (light ? ';border:1px dashed #B8AE98;color:#1B1A16' : '') + '"><span>' + times[i] + '</span>' + (fixed ? '<span title="Keeps the concept on track">🔒</span>' : '') + '</div>' +
        '<label class="mini">WHAT WE SEE<textarea rows="2" data-board="' + i + '" data-k="a"' + (fixed ? ' readonly' : '') + '>' + esc(f.a) + '</textarea></label>' +
        '<label class="mini">WHAT WE HEAR<textarea rows="2" data-board="' + i + '" data-k="v">' + esc(f.v) + '</textarea></label></div>';
    }).join('');
    var notes = boardNotes();
    return '<section class="' + cls() + '">' + top(routeChip()) + stage('pre', 2) + poster() +
      head('Your storyboard', 'Your locked story, frame by frame. Tap any line to rewrite it. The 🔒 frames keep the concept on track.') +
      '<div class="board">' + frames + '</div>' +
      '<div id="boardNotes">' + notes.map(function (n) { return warnBox('', n); }).join('') + '</div>' +
      '<button class="btn ghost" data-a="resetBoard">Undo my edits</button>' +
      '</section>' + foot('KEY DECISION', 'Approve your storyboard', 'Approve', 'next');
  };

  function phaseBanner(t) { return '<div class="banner"><b>' + t[0] + '</b><span>' + t[1] + '</span></div>'; }

  screens.logo = function () {
    var sw = S.colors.map(function (c, i) {
      return '<label class="swatch"><input type="color" data-color="' + i + '" value="' + esc(c) + '" aria-label="Brand color ' + (i + 1) + '"><span>' + esc(c.toUpperCase()) + '</span></label>';
    }).join('') + (S.colors.length < 6 ? '<button class="drop" style="min-height:44px;height:44px" data-a="addColor" aria-label="Add a color">+</button>' : '');
    return '<section class="' + cls() + '">' + top(routeChip()) + phaseBanner(['PRE-PRODUCTION ✓', 'Story locked. Storyboard approved.']) + stage('prod', 0) +
      head('Your logo and colors', 'Upload once. We\'ll use them on every spot you make.') +
      '<div class="card"><span class="label">YOUR LOGO</span><div class="logo-row"><div class="logo-box">' + (media.logo ? '<img src="' + media.logo + '" alt="Your logo">' : '<span class="label">LOGO</span>') + '</div>' +
        '<label class="drop" style="flex:1;min-height:56px">' + (media.logo ? 'Replace logo' : 'Upload your logo') + '<input type="file" accept="image/*" data-file="logo"></label></div>' +
        '<p class="small" style="margin:0">A PNG with a transparent background looks best.</p></div>' +
      '<div class="card"><span class="label">YOUR COLORS</span><div class="swatches">' + sw + '</div>' +
        '<label class="field">Add a color by hex code<input id="hexIn" placeholder="#1F3B5C" autocomplete="off"></label>' +
        '<p class="small" style="margin:0">Pantone numbers are matched to the closest on-screen color.</p></div>' +
      '</section>' + foot('NEXT IN PRODUCTION', 'Film locations', 'Next');
  };

  function locationShots() {
    var b = S.board || defaultBoard();
    return [
      ['Establishing shot', 'WIDE · sideways · from across the street', 'Your building, sign or entrance. This is your "' + biz() + ' arrives" moment.', b[2] ? b[2].a : ''],
      ['Your team at work', 'MEDIUM · sideways · natural light', 'Hands busy, faces relaxed. Real work beats posing.', b[3] ? b[3].a : ''],
      ['The detail', 'CLOSE-UP · fill the frame', 'Tools, product, or the finished job, up close.', ''],
      ['The payoff', 'WIDE or MEDIUM · smiles', 'A happy customer, or a before-and-after. Makes viewers feel ' + feeling() + '.', b[4] ? b[4].a : '']
    ];
  }
  screens.locations = function () {
    var shots = locationShots(), done = 0;
    var rows = shots.map(function (s, i) {
      var m = media.shots[i], has = !!S.shotsDone[i]; if (has) done++;
      var tile = m && m.thumb ? '<img src="' + m.thumb + '" alt="">' : '<div class="ph">' + (has ? (m && m.kind === 'video' ? '▶ CLIP' : 'ADDED') : 'SHOT ' + (i + 1)) + '</div>';
      return '<div class="loc' + (has ? ' ok' : '') + '"><div class="loc-tile">' + tile + '</div><div class="loc-body"><span class="label">' + esc(s[1]) + '</span><b>' + esc(s[0]) + '</b><span class="small">' + esc(s[2]) + '</span>' +
        '<label class="btn ghost small-btn">' + (has ? 'Replace' : 'Add photo or clip') + '<input type="file" class="hidden-file" accept="image/*,video/*" data-file="shot" data-i="' + i + '"></label></div></div>';
    }).join('');
    return '<section class="' + cls() + '">' + top(routeChip()) + stage('prod', 1) +
      head('Film locations', 'Your shot list, built from your storyboard. Grab each one with your phone, or pick from your camera roll.') +
      '<div class="shotlist"><span class="label">' + done + ' OF ' + shots.length + ' SHOTS</span>' + rows + '</div>' +
      '<div class="card"><span class="label">EXTRA FOOTAGE · OPTIONAL</span><label class="drop">' + (S.extras ? S.extras + ' added · add more' : '+ Add more photos or clips') + '<input type="file" accept="image/*,video/*" multiple data-file="extra"></label>' +
        '<p class="small" style="margin:0">Keep clips short: 5 to 15 seconds each.</p></div>' +
      (media.warn ? warnBox('', media.warn) : '') +
      '<div class="card strong"><span class="label">RIGHTS & RELEASES · NEEDED BEFORE CREATE</span>' +
        '<label class="check"><input type="checkbox" data-check="releaseChecked"' + (S.releaseChecked ? ' checked' : '') + '><span>I own or have permission to use everything I upload or record: the places, logos, photos and footage. Every person shown has agreed to appear in this ad.</span></label>' +
        '<label class="field sig">Type your full name to sign<input data-in="releaseName" value="' + esc(S.releaseName) + '" autocomplete="name" placeholder="Your full name"></label>' +
        '<p class="small" style="margin:0">' + (S.releaseDate ? 'Signed ' + esc(S.releaseDate) + '. ' : '') + 'Typing your name counts as your signature.</p></div>' +
      '</section>' + foot('NEXT IN PRODUCTION', 'You on camera', 'Next');
  };

  function scenes() {
    var vo = (S.board || defaultBoard()).map(function (f) { return f.v; });
    return [
      ['Wide', 'Hello', 'Phone sideways, propped at chest height. Walk in from the side, stop, smile.', 'Hi, I\'m with ' + biz() + '.'],
      ['Close-up', 'Your promise', 'Phone at eye level, an arm\'s length away. Look right at the lens.', S.message.trim() || vo[3] || 'We treat every customer like family.'],
      ['Medium', 'Why us', 'Step back so we see you from the waist up. Talk like you\'re chatting with a neighbor.', 'When you need us, we\'ll be there.'],
      ['Close-up', 'The sign-off', 'Back to eye level. Big finish, then hold your smile for two seconds.', ctaLine()]
    ];
  }
  screens.camera = function () {
    var sc = scenes(), done = 0; sc.forEach(function (s, i) { if (S.takes[i]) done++; });
    var cur = 0; while (cur < sc.length && S.takes[cur]) cur++;
    var intro = done === 0 ? '<div class="card intro-cam"><span class="label">HOW IT WORKS · OPTIONAL</span><b style="font-size:18px">You\'re the star. It takes about 2 minutes.</b>' +
      '<ol class="how"><li><b>Tap a scene.</b> Your camera opens with your line right under the lens.</li><li><b>We count you in.</b> 3, 2, 1, then about 5 seconds of you.</li><li><b>Keep it or retake it.</b> As many times as you like. Nobody sees the bloopers.</li></ol></div>' : '';
    var list = sc.map(function (s, i) {
      var has = !!S.takes[i], now = i === cur;
      return '<div class="scene' + (has ? ' ok' : '') + (now ? ' now' : '') + '"><div class="scene-head"><span class="label">SCENE ' + (i + 1) + ' · ' + esc(s[0].toUpperCase()) + '</span>' + (has ? '<span class="label" style="color:#2C7A47">IN THE CAN ✓</span>' : '') + '</div>' +
        '<b>' + esc(s[1]) + '</b><span class="say">"' + esc(s[3]) + '"</span>' + (now || has ? '<span class="small">' + esc(s[2]) + '</span>' : '') +
        '<button class="btn' + (now ? '' : ' ghost') + '" data-a="roll" data-v="' + i + '">' + (has ? 'Retake' : (now ? 'Roll camera' : 'Record this one')) + '</button></div>';
    }).join('');
    return '<section class="' + cls() + '">' + top(routeChip()) + stage('prod', 2) +
      head('You on camera', done === sc.length ? 'That\'s a wrap on your scenes. You were great.' : 'Four tiny scenes. Your lines show up on screen, so there\'s nothing to memorize.') +
      intro + '<div class="stack">' + list + '</div>' +
      '<p class="small" style="margin:0">Not feeling it today? Skip it. We\'ll build your spot from your locations and voiceover.</p>' +
      '</section>' + foot('PRODUCTION', done ? done + ' of 4 scenes in the can' : 'Wrap production', done === 0 ? 'Skip for now' : (done === sc.length ? 'That\'s a wrap' : 'Wrap production'));
  };

  screens.music = function () {
    var rec = MUSIC.filter(function (m) { return m[3].indexOf(S.tone) > -1; })[0] || MUSIC[0];
    var list = MUSIC.map(function (m) {
      return '<button class="voice" data-a="choose" data-f="music" data-v="' + m[0] + '"' + pressed(S.music === m[0]) + '>' +
        '<span class="ring" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M3 1.5v11l9-5.5z" fill="#1B1A16"/></svg></span>' +
        '<span style="flex:1"><b style="font-size:15px">' + esc(m[1]) + '</b>' + (m === rec ? ' <span class="badge" style="font-size:10px;padding:1px 5px">FITS YOUR TONE</span>' : '') + '<br><span class="small">' + esc(m[2]) + '</span></span>' +
        (S.music === m[0] ? '<span class="label" style="color:#8A5A00">LOCKED</span>' : '') + '</button>';
    }).join('');
    return '<section class="' + cls() + '">' + top(routeChip()) + phaseBanner(['PRODUCTION ✓', 'Footage captured. Welcome to the edit suite.']) + stage('post', 0) +
      head('Score your spot', 'Music does half the storytelling. Pick the feel; we\'ll cut it to your story.') +
      '<div class="card"><span class="label">MUSIC</span><div>' + list + '</div><p class="small" style="margin:0">Track previews are coming soon.</p></div>' +
      '<div class="card muted"><span class="label">ORIGINAL JINGLE · COMING SOON</span><span class="small">A custom jingle with your name in it.</span></div>' +
      fixNote() + '</section>' + foot('NEXT IN POST-PRODUCTION', 'Voiceover', 'Next');
  };

  screens.voiceover = function () {
    var sc = scripts(concept())[S.script], script = sc ? sc[2] : (S.board || []).map(function (f) { return f.v; }).join(' ');
    var list = VOICES.map(function (v) {
      return '<button class="voice" data-a="choose" data-f="voice" data-v="' + v[0] + '"' + pressed(S.voice === v[0]) + '>' +
        '<span class="ring" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M3 1.5v11l9-5.5z" fill="#1B1A16"/></svg></span>' +
        '<span style="flex:1"><b style="font-size:15px">' + esc(v[1]) + '</b><br><span class="small">' + esc(v[2]) + '</span></span>' +
        (S.voice === v[0] ? '<span class="label" style="color:#8A5A00">CAST</span>' : '') + '</button>';
    }).join('');
    return '<section class="' + cls() + '">' + top(routeChip()) + stage('post', 1) +
      head('The voiceover', 'Cast the voice your customers will hear, or read it yourself. Nobody knows your business like you do.') +
      '<div class="card"><span class="label">CAST A NARRATOR</span><div>' + list + '</div><p class="small" style="margin:0">Voice previews are coming soon.</p></div>' +
      '<div class="card' + (S.voice === 'own' ? ' strong' : '') + '"><span class="label">OR READ IT YOURSELF</span>' +
        '<p class="script">' + esc(script) + '</p>' +
        '<button class="btn' + (S.voice === 'own' ? ' ghost' : '') + '" data-a="recordVoice">' + (S.voice === 'own' ? 'Recorded ✓ · Record again' : '🎙 Record my voiceover') + '</button>' +
        '<p class="small" style="margin:0">Audio only. Quiet room, phone a hand\'s width from your mouth. About 30 seconds.</p></div>' +
      fixNote() + '</section>' + foot('NEXT IN POST-PRODUCTION', 'Titles', 'Next');
  };

  screens.titles = function () {
    if (!S.tLine) S.tLine = S.message.trim();
    if (!S.tCta) S.tCta = S.ctaDetail.trim() ? ctaLine().replace(/\.$/, '') : '';
    return '<section class="' + cls() + '">' + top(routeChip()) + stage('post', 2) +
      head('Titles', 'The words on screen. Short and clear wins.') +
      '<div class="card"><span class="label">ON SCREEN</span>' +
        field('Opening title (optional)', 'tOpen', 'The coldest night of the year') +
        field('Your key line', 'tLine', 'Fast, local, upfront pricing') +
        field('Call to action card', 'tCta', 'Call (931) 555-0142') +
        field('Fine print (optional)', 'tFine', 'License #12345. Offer ends Jan 31.') + '</div>' +
      '<div class="card"><span class="label">LOGO</span><div class="opts">' +
        [['end', 'End card only'], ['corner', 'Corner, the whole time']].map(function (o) { return '<button class="opt" data-a="set" data-f="logoSpot" data-v="' + o[0] + '"' + pressed(S.logoSpot === o[0]) + '>' + o[1] + '</button>'; }).join('') + '</div></div>' +
      fixNote() + '</section>' + foot('NEXT IN POST-PRODUCTION', 'Versions', 'Next');
  };

  screens.versions = function () {
    var p = pkg();
    return '<section class="' + cls() + '">' + top(routeChip()) + stage('post', 3) +
      head('Versions', p.formats.length > 1 ? 'One spot, cut for every screen. All of these come with ' + p.name + '.' : 'Your spot, cut for phones.') +
      '<div class="card"><span class="label">YOUR FILES</span>' + p.formats.map(function (f) { return '<div class="fmt"><span class="ok-ic" aria-hidden="true">✓</span>' + esc(f) + '</div>'; }).join('') + '</div>' +
      (p.formats.length > 1 ? '<div class="card"><span class="label">WHICH SCREEN MATTERS MOST?</span><div class="opts">' +
        [['tv', 'TV first'], ['social', 'Social first']].map(function (o) { return '<button class="opt" data-a="set" data-f="lead" data-v="' + o[0] + '"' + pressed(S.lead === o[0]) + '>' + o[1] + '</button>'; }).join('') +
        '</div><p class="small" style="margin:0">We cut that version first, and the rest follow its lead.</p></div>' : '') +
      fixNote() + '</section>' + foot('POST-PRODUCTION', 'Final decision', 'Lock it all in');
  };

  screens.create = function () {
    var c = concept() || ['Your story', ''], m = MUSIC.filter(function (x) { return x[0] === S.music; })[0], v = VOICES.filter(function (x) { return x[0] === S.voice; })[0];
    var takes = Object.keys(S.takes).length, shots = Object.keys(S.shotsDone).length + S.extras;
    var strip = (S.board || defaultBoard()).map(function (f, i) { return '<div class="strip-f" style="background:' + ['#1E2A4A', '#3A3550', '#24304F', '#5A4632', '#8A6A3A', '#FFFFFF'][i] + '"><span>' + esc(f.a) + '</span></div>'; }).join('');
    var miss = missing();
    return '<section class="' + cls() + ' create">' + top('READY TO CREATE') +
      '<div class="banner"><b>PRE ✓ · PRODUCTION ✓ · POST ✓</b><span>Every decision is made.</span></div>' +
      head('Your spot is ready to make', 'Here\'s what you built. One tap and it goes into production.') +
      '<button class="btn big" data-a="toPay">Create now</button>' +
      poster() +
      '<div class="card"><span class="label">THE SCRIPT</span><p class="script">' + esc((scripts(c)[S.script] || ['', '', ''])[2]) + '</p></div>' +
      '<div class="card"><span class="label">THE STORYBOARD</span><div class="strip">' + strip + '</div></div>' +
      '<div class="card"><span class="label">HOW IT SOUNDS AND LOOKS</span>' +
        '<div class="sum"><span>Music</span><b>' + esc(m ? m[1] : 'Not picked yet') + '</b></div>' +
        '<div class="sum"><span>Voice</span><b>' + esc(S.voice === 'own' ? 'You' : (v ? v[1] + ' narrator' : 'Not picked yet')) + '</b></div>' +
        '<div class="sum"><span>Footage</span><b>' + shots + ' location shot' + (shots === 1 ? '' : 's') + (takes ? ', ' + takes + ' of you on camera' : '') + '</b></div>' +
        '<div class="sum"><span>On screen</span><b>' + esc(S.tCta || ctaLine()) + '</b></div>' +
        '<div class="sum"><span>Files</span><b>' + pkg().formats.length + ' version' + (pkg().formats.length > 1 ? 's' : '') + '</b></div></div>' +
      (miss.length ? '<div class="card strong"><span class="label">STILL TO DO</span>' + miss.map(function (x) { return '<button class="todo" data-a="jump" data-v="' + x[0] + '"><span>○ ' + esc(x[1]) + '</span><span class="link">Go</span></button>'; }).join('') + '</div>' : '') +
      '<button class="btn big" data-a="toPay">Create now</button>' +
      (UI.switchOpen ? switchCard() : '<button class="link" style="align-self:center" data-a="switchRoute">Want to try another path instead?</button>') +
      '</section>';
  };

  screens.pay = function () {
    var p = pkg(), inst = p.installment, miss = missing();
    return '<section class="' + cls() + '">' + top('CHECKOUT') +
      head('Create your spot', esc(biz()) + ' · ' + esc((concept() || ['Your story'])[0])) +
      '<div class="card"><div class="row"><span><b>' + esc(ROUTES[S.route]) + ' · ' + esc(p.name) + '</b><br><span class="small">' + p.formats.length + ' file' + (p.formats.length > 1 ? 's' : '') + ' · ' + rounds() + '</span></span><b class="price" style="font-size:30px">' + money(p.price) + '</b></div></div>' +
      (inst ? '<div class="card"><span class="label">PAY YOUR WAY</span><div class="two">' +
        '<button class="pay" data-a="set" data-f="payPlan" data-v="full"' + pressed(S.payPlan === 'full') + '><b>Pay in full</b>' + money(p.price) + '</button>' +
        '<button class="pay" data-a="set" data-f="payPlan" data-v="split"' + pressed(S.payPlan === 'split') + '><b>4 payments</b>' + money(inst) + ' each</button></div></div>' : '') +
      '<div class="card"><span class="label">WHAT HAPPENS NEXT</span>' +
        [['First cut', 'In your inbox within 2 business days.'], ['Your notes', 'You get ' + rounds() + '. Pin notes on the timeline and batch them to make each round count. Small tweaks like text, a music swap or logo size don\'t use a round.'], ['Final files', 'Every version, ready for TV and social. Saved for 12 months.']]
          .map(function (s, i) { return '<div class="tl"><span class="n">' + (i + 1) + '</span><span><b>' + s[0] + '</b><span>' + esc(s[1]) + '</span></span></div>'; }).join('') + '</div>' +
      (miss.length ? '<div class="card strong"><span class="label">BEFORE YOU CREATE</span>' + miss.map(function (x) { return '<button class="todo" data-a="jump" data-v="' + x[0] + '"><span>○ ' + esc(x[1]) + '</span><span class="link">Go</span></button>'; }).join('') + '</div>' : '') +
      '<p class="small" style="margin:0">Checkout is handled securely by Stripe.' + (CFG.testMode ? ' <span style="color:#C42B31">Test mode: no card is charged.</span>' : '') + '</p>' +
      '<button class="btn big" data-a="create"' + (miss.length ? ' disabled' : '') + '>Create my spot</button></section>';
  };

  screens.done = function () {
    var o = S.order || {};
    return '<section class="' + cls() + '">' + top(o.id ? 'ORDER ' + o.id : 'IN PRODUCTION', true) + poster(true) +
      head('You\'re a producer.', 'Your spot is in production. Here\'s what happens next.') +
      '<div class="card">' + [['First cut', 'In your inbox within 2 business days.'], ['Your notes', 'You have ' + rounds() + '. Batch your notes to make each one count.'], ['Final files', 'Download, send to your station or ad rep, or post to social.']]
        .map(function (s, i) { return '<div class="tl"><span class="n"' + (i ? ' style="background:#E5DECF"' : '') + '>' + (i + 1) + '</span><span><b>' + s[0] + '</b><span>' + esc(s[1]) + '</span></span></div>'; }).join('') + '</div>' +
      '<p class="small" style="margin:0">Finished spots stay in your library for 12 months. Working files are deleted after 90 days.</p>' +
      '<button class="btn ghost" data-a="reset">Make another spot</button></section>';
  };

  var FAQ = [
    ['How much does a commercial usually cost?', 'A typical local shoot runs $3,000 to $15,000 and takes weeks. With Made to Air you build it yourself, starting at $99.'],
    ['When do I pay?', 'Only when you hit Create. You can build, change and explore everything for free first.'],
    ['What\'s the difference between Premiere and Prime Time?', 'Premiere is for your wildest idea: dinosaurs, westerns, claymation, anything you can dream up. Prime Time uses story formulas proven to work for local businesses, and it\'s ready faster.'],
    ['Can I switch paths?', 'Yes, before you hit Create. Switching resets your idea, script and storyboard.'],
    ['Can I pay over time?', 'On-Air and Director\'s Cut can be split into 4 payments at checkout.'],
    ['How do revisions work?', 'Screen Test includes 1 revision round, On-Air 2 and Director\'s Cut 3. Small tweaks like text, a music swap or logo size don\'t use a round. Batch your notes to make each round count.'],
    ['What files do I get?', 'On-Air and Director\'s Cut include 7 versions: TV :30 and :15, vertical, square, widescreen, Spanish and audio-only. Screen Test includes one vertical spot.'],
    ['Will it play on TV?', 'Yes. The TV files are made to broadcast standards, and you can send them straight to your station or ad rep.'],
    ['Can I use famous characters, songs or celebrities?', 'No. Everything is original. We\'ll make something that gives the same feeling without borrowing anyone else\'s work.'],
    ['Who can appear in my ad?', 'You, your team, your customers and your place, as long as everyone shown has agreed. You confirm this with a quick signature in Production.'],
    ['How long do you keep my files?', 'Finished spots stay in your library for 12 months. Working files are deleted after 90 days. Download links last 7 days and can be renewed anytime.']
  ];
  screens.faq = function () {
    return '<section class="screen">' + top('FAQ') + head('Questions, answered', '') +
      '<div class="card">' + FAQ.map(function (q) { return '<details class="faq"><summary>' + esc(q[0]) + '</summary><p>' + esc(q[1]) + '</p></details>'; }).join('') + '</div>' +
      '<button class="btn" data-a="back">Back</button></section>';
  };

  // ---------- render & events ----------
  var app = document.getElementById('app');
  function render() {
    if (!screens[S.step] || (FLOW.indexOf(S.step) < 0 && S.step !== 'faq')) S.step = 'start';
    app.className = 'app phase-' + phaseOf(S.step);
    app.innerHTML = screens[S.step]();
  }

  app.addEventListener('click', function (e) {
    var t = e.target.closest('[data-a]'); if (!t || t.disabled) return;
    var a = t.getAttribute('data-a'), v = t.getAttribute('data-v'), f = t.getAttribute('data-f');
    switch (a) {
      case 'next': return next();
      case 'back': return back();
      case 'jump': return go(v);
      case 'faq': return go('faq');
      case 'route':
        if (S.route !== v) { S.locks = {}; S.board = null; S.story = -1; S.idea = ''; S.script = 0; S.page = 0; S.seen = ''; }
        S.route = v; S.pkg = v === 'premiere' ? 'directors' : (S.pkg === 'directors' ? 'onair' : S.pkg); save(); return go('strategy');
      case 'set':
        S[f] = v;
        if (['goal', 'tone', 'feeling'].indexOf(f) > -1 && !S.locks.story) { S.story = -1; S.idea = S.idea === 'custom' ? 'custom' : ''; S.board = null; }
        save(); return render();
      case 'toggle': var arr = S[f], at = arr.indexOf(v); if (at > -1) arr.splice(at, 1); else arr.push(v); save(); return render();
      case 'pick':
        if (prem()) S.idea = v; else S.story = +v;
        S.script = 0; S.board = null; save(); return render();
      case 'script': S.script = +v; S.board = null; save(); return render();
      case 'lockStory': S.locks.story = true; S.board = null; save(); render(); window.scrollTo(0, 0); return toast(prem() ? 'Big idea locked. That\'s a producer\'s call.' : 'Story and script locked. That\'s a producer\'s call.');
      case 'unlock': S.locks.story = false; S.locks.board = false; S.board = null; save(); return render();
      case 'more':
        if (UI.thinking) return;
        if (S.page + 1 >= pages()) { UI.exhausted = true; return render(); }
        return think(['Going back to your strategy', 'Writing fresh ' + (prem() ? 'ideas' : 'stories')], function () { S.page++; S.story = -1; if (S.idea !== 'custom') S.idea = ''; });
      case 'resetBoard': if (confirm('Undo your edits and go back to the original storyboard?')) { S.board = null; save(); render(); } return;
      case 'addColor': S.colors.push('#888888'); save(); return render();
      case 'roll': return roll(+v);
      case 'choose':
        S[f] = v; save(); render();
        return toast(f === 'music' ? 'Score locked. Music does half the storytelling.' : 'Voice cast. That\'s who your customers will hear.');
      case 'recordVoice': return recordVoice();
      case 'toPay': return go('pay');
      case 'switchRoute': UI.switchOpen = !UI.switchOpen; return render();
      case 'doSwitch': return doSwitch(+v);
      case 'create': return create();
      case 'reset':
        if (confirm('Start a new spot? Your current choices will be cleared.')) { S = blank(); media = { logo: null, shots: {}, extras: [], takes: {}, voice: null, warn: '' }; save(); go('start'); }
        return;
    }
  });

  function roll(i) {
    var s = scenes()[i];
    openRecorder({ kind: 'video', title: 'SCENE ' + (i + 1) + ' · ' + s[0].toUpperCase(), direction: s[2], line: s[3], tip: 'Check behind you: tidy and well lit. Your sign or shop is perfect.', max: 10,
      onKeep: function (blob) { media.takes[i] = blob; S.takes[i] = true; save(); render(); if (Object.keys(S.takes).length === 4) toast('All four scenes in the can. Star power.'); } });
  }
  function recordVoice() {
    var sc = scripts(concept())[S.script], line = sc ? sc[2] : (S.board || []).map(function (f) { return f.v; }).join(' ');
    openRecorder({ kind: 'audio', title: 'YOUR VOICEOVER', direction: 'Read it like you\'re telling a neighbor. Smile while you talk; people can hear it.', line: line, tip: 'Quiet room, phone a hand\'s width from your mouth.', max: 45,
      onKeep: function (blob) { media.voice = blob; S.voice = 'own'; save(); render(); toast('Your voice, your spot. Locked in.'); } });
  }
  function switchOptions() {
    var o = prem() ? [['prime', 'onair', 'Prime Time', 'Proven story formulas, ready faster.']] : [['premiere', 'directors', 'Premiere', 'Your wildest idea, made real.']];
    if (!prem() && S.pkg === 'onair') o.push(['prime', 'screentest', 'Screen Test', 'One vertical spot for phones.']);
    if (!prem() && S.pkg === 'screentest') o.push(['prime', 'onair', 'On-Air', 'Every screen, 7 versions.']);
    return o;
  }
  function switchCard() {
    return '<div class="card strong"><span class="label">SWITCH PATHS</span>' + switchOptions().map(function (o, i) {
      return '<button class="todo" data-a="doSwitch" data-v="' + i + '"><span><b>' + esc(o[2]) + '</b><br><span class="small">' + esc(o[3]) + '</span></span><span class="link">Switch</span></button>';
    }).join('') + '<p class="small" style="margin:0">Heads up: switching to a different path resets your idea, script and storyboard. Moving to Screen Test drops your extra versions and customizations.</p>' +
    '<button class="link" style="align-self:flex-start" data-a="switchRoute">Never mind, keep my spot</button></div>';
  }
  function doSwitch(i) {
    var o = switchOptions()[i]; UI.switchOpen = false; if (!o) return render();
    if (o[0] !== S.route) { S.locks = {}; S.board = null; S.story = -1; S.idea = ''; S.script = 0; S.page = 0; S.seen = ''; S.route = o[0]; S.pkg = o[1]; save(); return go('creative'); }
    S.pkg = o[1]; save(); render(); toast('Switched to ' + o[2] + '.');
  }

  app.addEventListener('input', function (e) {
    var t = e.target;
    if (t.hasAttribute('data-in')) {
      var f = t.getAttribute('data-in'); S[f] = t.value;
      if (f === 'releaseName' && t.value.trim() && !S.releaseDate) S.releaseDate = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      if (f === 'customIdea') { if (t.value.trim()) S.idea = 'custom'; var b = document.getElementById('ideaWarn'), w = fitWarning(t.value); if (b) { b.hidden = !w; b.lastChild.textContent = w; } }
      if (f === 'ctaDetail') { var cb = document.getElementById('ctaWarn'), cw = ctaWarning(); if (cb) { cb.hidden = !cw; cb.lastChild.textContent = cw; } }
      if (['message', 'business', 'ctaDetail', 'customIdea', 'insight'].indexOf(f) > -1 && !S.locks.board) S.board = null;
      save(); return;
    }
    if (t.hasAttribute('data-board')) {
      S.board[+t.getAttribute('data-board')][t.getAttribute('data-k')] = t.value; save();
      var nb = document.getElementById('boardNotes'); if (nb) nb.innerHTML = boardNotes().map(function (n) { return warnBox('', n); }).join('');
      return;
    }
    if (t.hasAttribute('data-color')) { S.colors[+t.getAttribute('data-color')] = t.value; save(); t.nextElementSibling.textContent = t.value.toUpperCase(); }
  });

  app.addEventListener('change', function (e) {
    var t = e.target;
    if (t.hasAttribute('data-check')) { S[t.getAttribute('data-check')] = t.checked; save(); return; }
    if (t.getAttribute('data-in') === 'customIdea') return render();
    if (t.id === 'hexIn') {
      var h = t.value.trim(); if (h && h.charAt(0) !== '#') h = '#' + h;
      if (/^#[0-9a-fA-F]{6}$/.test(h) && S.colors.length < 6) { S.colors.push(h); save(); render(); }
      return;
    }
    if (!t.hasAttribute('data-file') || !t.files || !t.files.length) return;
    var kind = t.getAttribute('data-file'), file = t.files[0];
    media.warn = '';
    if (kind === 'logo') thumb(file, 160, function (url) { media.logo = url; render(); });
    if (kind === 'shot') {
      var i = t.getAttribute('data-i');
      if (file.size > MAX_BYTES) media.warn = 'That clip is too long. Trim it to 15 seconds or less and add it again.';
      else {
        var item = { kind: isVideo(file) ? 'video' : 'photo', file: file }; media.shots[i] = item; S.shotsDone[i] = true;
        if (item.kind === 'photo') thumb(file, 240, function (u) { item.thumb = u; if (S.step === 'locations') render(); });
      }
    }
    if (kind === 'extra') {
      Array.prototype.slice.call(t.files, 0, 20).forEach(function (fl) {
        if (fl.size > MAX_BYTES) { media.warn = '"' + (fl.name || 'A clip') + '" is too long. Trim it to 15 seconds or less.'; return; }
        media.extras.push(fl);
      });
      S.extras = media.extras.length;
    }
    t.value = '';
    save(); render();
  });

  function create() {
    if (missing().length) return render();
    var key = S.pkg + (S.payPlan === 'split' && pkg().installment ? '_installments' : '');
    var link = (CFG.paymentLinks || {})[key];
    S.order = { id: 'MTA-' + Date.now().toString(36).toUpperCase().slice(-6), pkg: S.pkg, plan: S.payPlan, at: new Date().toISOString(), test: !!CFG.testMode };
    save();
    if (!CFG.testMode && link) { window.location.href = link; return; }
    go('done');
  }

  if (/[?&]reset=1/.test(window.location.search)) { try { localStorage.removeItem(KEY); } catch (e) {} S = blank(); }
  window.addEventListener('error', function () {
    if (document.getElementById('oops')) return;
    var d = document.createElement('div'); d.id = 'oops'; d.className = 'note warn';
    d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:30';
    d.innerHTML = '<span>Something went wrong.</span><button class="btn ghost" style="margin-left:auto" id="oopsBtn">Start over</button>';
    document.body.appendChild(d);
    document.getElementById('oopsBtn').onclick = function () { try { localStorage.removeItem(KEY); } catch (e) {} location.href = location.pathname; };
  });
  try { history.replaceState({ step: S.step }, '', '#' + S.step); } catch (e) {}
  if (/[?&]paid=1/.test(window.location.search) && S.order) { S.step = 'done'; save(); }

  render();
})();
