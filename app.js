/* Made to Air — builder.
   Plain JavaScript, no build step. Runs in Safari (iPhone/Mac), Chrome, Firefox, Edge.
   Choices are kept in this browser (localStorage) so a refresh doesn't lose work.
   Photos and video stay on the device for now; uploading to storage comes next.

   LATER (agency version): the Strategy step gets deeper insight fields
   (research, personas, competitor notes, mandatories). */
(function () {
  'use strict';

  var CFG = window.MTA_CONFIG || { testMode: true, paymentLinks: {} };
  var KEY = 'mta.v2';

  var PACKAGES = {
    screentest: { route: 'prime', name: 'Screen Test', price: 99, installment: null, files: 1, rounds: 1,
      blurb: 'One vertical spot to try us. The full $99 counts toward On-Air within 30 days.' },
    onair: { route: 'prime', name: 'On-Air', price: 795, installment: 198.75, files: 7, rounds: 2,
      blurb: 'One spot, every screen: 7 files, station-ready.' },
    directors: { route: 'premiere', name: "Director's Cut", price: 1495, installment: 373.75, files: 7, rounds: 3,
      blurb: 'You direct every choice. 3 revision rounds, all 7 files.' }
  };
  var ROUTES = { prime: 'Prime Time', premiere: 'Premiere' };

  var FLOW = ['start', 'strategy', 'creative', 'board', 'logo', 'camera', 'place', 'voice', 'create', 'post'];
  var PRE_IDS = ['strategy', 'creative', 'board'];
  var PROD_IDS = ['logo', 'camera', 'place', 'voice'];
  var PRE = { prime: ['Strategy', 'Story & cast', 'Storyboard'], premiere: ['Strategy', 'Big idea', 'Storyboard'] };
  var PROD = ['Logo & colors', 'On camera', 'Your place', 'Your voice'];
  var POST = ['First cut', 'Music', 'Revisions', 'Output', 'Send & post'];

  var GOALS = [['calls', 'Get more calls'], ['offer', 'Promote an offer'], ['trust', 'Build trust'], ['new', 'Announce something new']];
  var AUDIENCES = ['Homeowners', 'Families', 'Seniors', 'Young adults', 'Other businesses', 'Everyone nearby'];
  var FEELINGS = ['Relieved', 'Excited', 'Confident', 'Amused', 'Inspired', 'Cared for'];
  var TONES = ['Heartfelt', 'Funny', 'Inspiring', 'Bold', 'Calm'];
  var ACTIONS = ['Call us', 'Visit our website', 'Stop by', 'Book online'];
  var VOICES = [['warm', 'Warm', 'Friendly neighbor, unhurried'], ['deep', 'Deep', 'Classic announcer'], ['southern', 'Southern', 'Warm Middle Tennessee drawl'], ['own', 'Your own voice', 'Record it in Production']];
  var FRAME_COLORS = ['#1E2A4A', '#3A3550', '#24304F', '#5A4632', '#8A6A3A', '#FFFFFF'];

  var STORIES = {
    calls: [
      ['The Coldest Night', 'Something breaks at the worst moment. Headlights pull in. By morning, everything is right again.'],
      ['The Standoff', 'A small household war ends the day {biz} shows up and fixes the real problem.'],
      ['Every Driveway', 'The same truck in every driveway on the street. The neighbors already chose.']
    ],
    offer: [
      ['Countdown', 'The clock is ticking on a deal this good. Here is why people are already lining up.'],
      ['Too Good to Be True', 'A skeptic keeps looking for the catch. There isn\'t one.'],
      ['The Tip-Off', 'One neighbor whispers the deal to another, and it spreads down the block.']
    ],
    trust: [
      ['Years of Yes', 'The faces, the handshakes and the promise that built {biz}.'],
      ['The Long Way', 'Small moments that show we do it right, even when nobody is watching.'],
      ['Ask Around', 'Real customers, one line each, telling you what we\'re like.']
    ],
    new: [
      ['Big Reveal', 'The doors open on something new. Here is what changes for you.'],
      ['Before and After', 'Life before, life after. The difference is {biz}.'],
      ['First in Line', 'Meet the first customers to try it and see their reactions.']
    ]
  };

  // Premiere big ideas. tones = where they fit; edgy = never recommended for sensitive businesses or gentle tones.
  var IDEAS = [
    ['Prehistoric Problem', 'A T. rex keeps knocking the neighborhood over until {biz} shows up with the fix.', ['Funny', 'Bold'], false],
    ['Showdown at High Noon', 'A dusty western standoff: the problem on one side, {biz} on the other. Only one walks away.', ['Funny', 'Bold'], false],
    ['Mission Control', 'Countdown, liftoff, problem solved. {biz} runs every job like a space launch.', ['Inspiring', 'Bold'], false],
    ['Claymation Town', 'A handmade clay neighborhood where {biz} quietly makes everyone\'s day better.', ['Heartfelt', 'Calm', 'Funny'], false],
    ['Nature Documentary', 'A hushed narrator observes the rare, happy {biz} customer in its natural habitat.', ['Funny', 'Calm'], false],
    ['1980s Infomercial', 'Big hair, bigger promises and a hotline that actually delivers: {msg}', ['Funny', 'Bold'], false],
    ['The Storybook', 'A bedtime-story page turns, and {biz} is the hero of the town.', ['Heartfelt', 'Calm', 'Inspiring'], false],
    ['Game Show Grand Prize', 'Contestants race for the ultimate prize: {msg}', ['Funny', 'Bold'], false],
    ['An Original Hero', 'An ordinary day. A call for help. A brand-new hero in a {biz} uniform.', ['Inspiring', 'Bold'], false],
    ['Time Travelers Agree', 'Customers from 1955 and 2099 meet in the middle and agree on one thing: {biz}.', ['Funny', 'Inspiring'], false],
    ['Painted Moments', 'Soft watercolor scenes of the people {biz} has helped, one brushstroke at a time.', ['Heartfelt', 'Calm', 'Inspiring'], false],
    ['Zombie Rescue', 'The neighborhood is overrun, but {biz} keeps the lights on and the snacks stocked.', ['Funny', 'Bold'], true]
  ];
  var DARK = /zombie|apocalyp|horror|blood|gore|monster|ghost|haunt|death|dead|corpse|skull|kill|murder|war\b|explosion|explode|scary|creepy|demon|devil|slasher|vampire/i;
  var SENSITIVE = /funeral|hospice|cemetery|memorial|mortuary|hospital|clinic|medical|health|dental|dentist|doctor|pediatric|church|ministry|school|daycare|child|bank|credit union|insurance|law|attorney|legal|government|county|city of|police|fire dept|senior living|nursing/i;
  var FAMOUS = /star wars|marvel|disney|pixar|pok[eé]mon|mario|batman|superman|spider-?man|harry potter|barbie|jurassic|godzilla|taylor swift|beyonc|elvis|dolly parton|mickey|nfl|nba|super bowl|olympic/i;

  // ---------- state ----------
  var blank = function () {
    return {
      step: 'start', route: 'prime', pkg: 'onair',
      business: '', industry: '',
      audience: ['Homeowners'], insight: '', goal: 'calls', message: '', feeling: 'Relieved', tone: 'Heartfelt',
      action: 'Call us', ctaDetail: '',
      story: 0, storySet: 0, idea: '', ideaShuffle: 0, customIdea: '', voice: 'warm', board: null,
      colors: ['#1F3B5C', '#E07A2E', '#F4EFE6'],
      shots: {}, placeCount: 0,
      releaseChecked: false, releaseName: '', releaseDate: '',
      payPlan: 'full', order: null, prevStep: 'start'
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
  function msg() { return S.message.trim() || 'the best service in town'; }
  function fill(t) { return t.replace(/\{biz\}/g, biz()).replace(/\{msg\}/g, msg()); }
  function pkg() { return PACKAGES[S.pkg]; }
  function prem() { return S.route === 'premiere'; }
  function idx() { return FLOW.indexOf(S.step); }
  function routeChip() { return ROUTES[S.route].toUpperCase() + ' · ' + pkg().name.toUpperCase() + ' ' + money(pkg().price); }
  function pressed(b) { return ' aria-pressed="' + (b ? 'true' : 'false') + '"'; }
  function cls() { return 'screen' + (prem() ? ' premiere' : ''); }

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

  function go(step, fromHistory) {
    if (step === 'faq' && S.step !== 'faq') S.prevStep = S.step;
    S.step = step; save(); render(); window.scrollTo(0, 0);
    if (!fromHistory) { try { history.pushState({ step: step }, '', '#' + step); } catch (e) {} }
  }
  function next() { go(FLOW[Math.min(idx() + 1, FLOW.length - 1)]); }
  function back() { if (S.step === 'faq') return go(S.prevStep || 'start'); go(FLOW[Math.max(idx() - 1, 0)]); }
  window.addEventListener('popstate', function (e) {
    var st = (e.state && e.state.step) || (location.hash || '').slice(1) || 'start';
    if (FLOW.indexOf(st) > -1 || st === 'faq') go(st, true);
  });

  // ---------- recommendations & fit checks ----------
  function sensitiveBiz() { return SENSITIVE.test(S.industry + ' ' + S.business); }
  function gentle() { return S.tone === 'Heartfelt' || S.tone === 'Calm'; }
  function recommendedIdeas() {
    var pool = IDEAS.filter(function (i) { return !(i[3] && (sensitiveBiz() || gentle())); });
    var match = pool.filter(function (i) { return i[2].indexOf(S.tone) > -1; });
    var rest = pool.filter(function (i) { return i[2].indexOf(S.tone) < 0; });
    var ordered = match.concat(rest), n = ordered.length, start = (S.ideaShuffle * 3) % n, out = [];
    for (var k = 0; k < 3; k++) out.push(ordered[(start + k) % n]);
    return out;
  }
  // Soft warnings: never block, just flag a mismatch with the strategy.
  function fitWarning(text) {
    if (!text) return '';
    var f = text.match(FAMOUS);
    if (f) return 'We can\'t use famous characters, brands or celebrities like "' + f[0] + '". We\'ll make an original version that gives the same feeling.';
    var d = text.match(DARK);
    if (d && (sensitiveBiz() || gentle())) {
      var why = [S.tone + ' tone'];
      if (S.industry.trim()) why.push(S.industry.trim());
      if (S.feeling) why.push('wanting people to feel ' + S.feeling.toLowerCase());
      return 'Heads up: "' + d[0] + '" may clash with your strategy (' + why.join(', ') + '). Some viewers could read it the wrong way. You can keep it, or pick a recommended idea.';
    }
    return '';
  }
  function chosenTitle() {
    if (prem()) {
      if (S.idea === 'custom') return 'Your own idea';
      return S.idea || 'Your big idea';
    }
    var set = STORIES[S.goal] || STORIES.calls;
    return (S.storySet ? set.slice().reverse() : set)[S.story][0];
  }
  function missing() {
    var m = [];
    if (!S.business.trim()) m.push(['strategy', 'Your business name']);
    if (prem() && !S.idea) m.push(['creative', 'Your big idea']);
    if (prem() && S.idea === 'custom' && !S.customIdea.trim()) m.push(['creative', 'Describe your own idea']);
    if (!(S.releaseChecked && S.releaseName.trim().length > 2)) m.push(['place', 'Sign the release']);
    return m;
  }

  // ---------- building blocks ----------
  function wordmark() { return '<span class="wordmark" aria-label="Made to Air"><span class="rec" aria-hidden="true"></span>MADE TO AIR</span>'; }
  function top(chipText, noBack) {
    var left = noBack ? wordmark() : '<button class="back" data-a="back">Back</button>';
    var dark = prem() && S.step !== 'start' && S.step !== 'faq';
    return (dark ? '<span class="slate-top" aria-hidden="true"></span>' : '') +
      '<div class="top">' + left + (chipText ? '<span class="chip' + (dark ? ' dark' : '') + '">' + esc(chipText) + '</span>' : '') + '</div>';
  }
  // Every step on a bar is tappable, even before it's filled in.
  function stage(name, steps, cur, ids) {
    var word = prem() ? 'SCENE' : 'STEP';
    var segs = steps.map(function (s, i) {
      var c = i < cur ? 'done' : (i === cur ? 'now' : '');
      var inner = '<i></i><span>' + esc(s) + (i < cur ? ' ✓' : '') + '</span>';
      return ids ? '<button class="seg ' + c + '" data-a="jump" data-v="' + ids[i] + '"' + (i === cur ? ' aria-current="step"' : '') + '>' + inner + '</button>'
                 : '<div class="seg ' + c + '">' + inner + '</div>';
    }).join('');
    return '<nav class="stage" aria-label="' + esc(name) + ' steps">' +
      '<div class="stage-head"><span class="stage-name">' + esc(name) + '</span><span class="label">' + word + ' ' + (cur + 1) + ' OF ' + steps.length + '</span></div>' +
      '<div class="segs" style="grid-template-columns:repeat(' + steps.length + ',minmax(0,1fr))">' + segs + '</div></nav>';
  }
  function preStage(i) { return stage('Pre-production', PRE[S.route], i, PRE_IDS); }
  function prodStage(i) { return stage('Production', PROD, i, PROD_IDS); }
  function head(t, p) { return '<div><h1>' + esc(t) + '</h1>' + (p ? '<p class="lede">' + p + '</p>' : '') + '</div>'; }
  function foot(small, big, label, action) {
    return '<div class="foot"><div><small>' + esc(small) + '</small><strong>' + esc(big) + '</strong></div>' +
      '<button class="btn" data-a="' + action + '">' + esc(label) + '</button></div>';
  }
  function opts(f, list, multi) {
    return '<div class="opts">' + list.map(function (o) {
      var val = Array.isArray(o) ? o[0] : o, lab = Array.isArray(o) ? o[1] : o;
      var on = multi ? S[f].indexOf(val) > -1 : S[f] === val;
      return '<button class="opt" data-a="' + (multi ? 'toggle' : 'set') + '" data-f="' + f + '" data-v="' + esc(val) + '"' + pressed(on) + '>' + esc(lab) + '</button>';
    }).join('') + '</div>';
  }
  function field(label, f, ph, rows, extra) {
    if (rows) return '<label class="field">' + esc(label) + '<textarea rows="' + rows + '" data-in="' + f + '" placeholder="' + esc(ph) + '">' + esc(S[f]) + '</textarea></label>';
    return '<label class="field">' + esc(label) + '<input type="text" data-in="' + f + '" value="' + esc(S[f]) + '" placeholder="' + esc(ph) + '"' + (extra || '') + '></label>';
  }
  function warnBox(id, text) {
    return '<div id="' + id + '" class="note warn"' + (text ? '' : ' hidden') + '><span aria-hidden="true">!</span><span>' + esc(text) + '</span></div>';
  }

  // ---------- screens ----------
  var screens = {};

  screens.start = function () {
    var p = PACKAGES;
    return '<section class="screen start">' + top('', true) +
      '<div><h1 class="hero">Lights. Camera. <em>You.</em></h1>' +
      '<p class="lede">You\'re about to make your own commercial. Pick a path, play with every button, and pay nothing until you hit Create.</p></div>' +
      '<div class="routes">' +
        '<button class="route premiere-card" data-a="route" data-v="premiere">' +
          '<span class="stripe" aria-hidden="true"></span>' +
          '<span class="label" style="color:#F2B33D">PREMIUM</span>' +
          '<span class="route-name">Premiere</span>' +
          '<span class="route-sub dim">Your wildest idea, made real. Dinosaurs? Westerns? Claymation? You call it.</span>' +
          '<span class="route-price"><span class="price">' + money(p.directors.price) + '</span><span class="dim">or 4 × ' + money(p.directors.installment) + '</span></span>' +
          '<span class="go-btn">GET STARTED<small>PAY LATER</small></span>' +
        '</button>' +
        '<button class="route prime-card" data-a="route" data-v="prime">' +
          '<span class="stripe" aria-hidden="true"></span>' +
          '<span class="label" style="color:#8A5A00">PROVEN</span>' +
          '<span class="route-name">Prime Time</span>' +
          '<span class="route-sub" style="color:#5C5646">Stories that work for local businesses, made yours. <span class="dot"></span>On air in 2 days.</span>' +
          '<span class="route-price"><span class="price">' + money(p.onair.price) + '</span><span style="color:#5C5646">or try it for ' + money(p.screentest.price) + '</span></span>' +
          '<span class="go-btn">GET STARTED<small>PAY LATER</small></span>' +
        '</button>' +
      '</div>' +
      '<p class="small" style="text-align:center;margin:0">No card until you hit Create. Switch paths anytime. <button class="link" data-a="faq">Questions? Read the FAQ</button></p>' +
      (S.business ? '<button class="back" style="align-self:center" data-a="reset">Start over</button>' : '') +
      '</section>';
  };

  screens.strategy = function () {
    return '<section class="' + cls() + '">' + top(routeChip()) + preStage(0) +
      head('Your strategy', 'Insights first, ideas second. Everything here shapes the ideas we recommend next.') +
      '<div class="card"><span class="label">YOUR BUSINESS</span>' +
        field('Business name', 'business', 'Hollow Creek Heating & Air') +
        field('What do you do?', 'industry', 'Heating and air repair') + '</div>' +
      '<div class="card"><span class="label">WHO IS IT FOR?</span>' + opts('audience', AUDIENCES, true) +
        field('What do they care about most?', 'insight', 'Not being stuck without heat on the coldest night of the year', 2) + '</div>' +
      '<div class="card"><span class="label">THE GOAL</span>' + opts('goal', GOALS) + '</div>' +
      '<div class="card"><span class="label">YOUR MESSAGE</span>' +
        field('The one thing they should remember', 'message', 'We show up fast, day or night, with upfront pricing.', 2) +
        '<span class="field" style="margin-top:4px">How should they feel afterward?</span>' + opts('feeling', FEELINGS) + '</div>' +
      '<div class="card"><span class="label">TONE</span>' + opts('tone', TONES) + '</div>' +
      '<div class="card"><span class="label">CALL TO ACTION</span>' + opts('action', ACTIONS) +
        field('Where should they go?', 'ctaDetail', 'Phone number, website or address') + '</div>' +
      '</section>' + foot('NEXT IN PRE-PRODUCTION', PRE[S.route][1], 'Next', 'next');
  };

  function voiceCard() {
    return '<div class="card"><span class="label">CAST THE VOICE</span><div>' + VOICES.map(function (v) {
      return '<button class="voice" data-a="set" data-f="voice" data-v="' + v[0] + '"' + pressed(S.voice === v[0]) + '>' +
        '<span class="ring" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M3 1.5v11l9-5.5z" fill="#1B1A16"/></svg></span>' +
        '<span style="flex:1"><b style="font-size:15px">' + esc(v[1]) + '</b><br><span style="font-size:13px;color:#5C5646">' + esc(v[2]) + '</span></span>' +
        (S.voice === v[0] ? '<span class="label" style="color:#8A5A00">CAST</span>' : '') + '</button>';
    }).join('') + '</div><p class="small" style="margin:0">Voice samples play once the voice library is connected.</p></div>';
  }
  function strategyRecap() {
    var bits = [S.tone, S.audience.join(' & ') || 'everyone', 'feel ' + S.feeling.toLowerCase()];
    return '<div class="recap"><span class="label">BUILT FROM YOUR STRATEGY</span><span>' + esc(bits.join(' · ')) +
      '</span><button class="link" data-a="jump" data-v="strategy">Edit</button></div>';
  }

  screens.creative = function () {
    if (!prem()) {
      var set = STORIES[S.goal] || STORIES.calls, list = S.storySet ? set.slice().reverse() : set;
      var stories = list.map(function (st, i) {
        return '<button class="story" data-a="story" data-v="' + i + '"' + pressed(S.story === i) + '>' +
          (i === 0 && !S.storySet ? '<span class="badge">RECOMMENDED</span>' : '') +
          '<b>' + esc(st[0]) + '</b><span>' + esc(fill(st[1])) + '</span></button>';
      }).join('');
      return '<section class="' + cls() + '">' + top(routeChip()) + preStage(1) +
        head('Pick your story', 'We recommend these for your goal and audience. Tap one, then cast the voice.') + strategyRecap() +
        '<div style="display:flex;flex-direction:column;gap:10px">' + stories +
        '<button class="btn ghost" data-a="moreStories">Show me other ideas</button></div>' + voiceCard() +
        '</section>' + foot('NEXT IN PRE-PRODUCTION', 'Your storyboard', 'Next', 'next');
    }
    var ideas = recommendedIdeas().map(function (i, k) {
      var on = S.idea === i[0];
      return '<button class="story idea" data-a="idea" data-v="' + esc(i[0]) + '"' + pressed(on) + '>' +
        (k === 0 ? '<span class="badge">TOP MATCH</span>' : '') +
        '<b>' + esc(i[0]) + '</b><span>' + esc(fill(i[1])) + '</span>' +
        '<span class="fits">FITS: ' + esc(i[2].join(' · ').toUpperCase()) + '</span></button>';
    }).join('');
    var w = S.idea === 'custom' ? fitWarning(S.customIdea) : '';
    return '<section class="' + cls() + '">' + top(routeChip()) + preStage(1) +
      head('Your big idea', 'You\'re the creative director. Here are three wild ideas that fit your strategy. Shuffle for more, or pitch your own.') + strategyRecap() +
      '<div style="display:flex;flex-direction:column;gap:10px">' + ideas +
      '<button class="btn ghost" data-a="shuffle">Shuffle ideas</button></div>' +
      '<div class="card' + (S.idea === 'custom' ? ' strong' : '') + '"><span class="label">OR PITCH YOUR OWN</span>' +
        '<label class="field">Anything you can imagine<textarea rows="3" data-in="customIdea" placeholder="A T. rex stomps through Columbia, stops at our shop, and leaves with a brand-new AC unit.">' + esc(S.customIdea) + '</textarea></label>' +
        warnBox('ideaWarn', w) +
        '<p class="small" style="margin:0">Custom ideas are experimental. Some may not come out as pictured. We\'ll tell you before you pay if yours can\'t be done. Original creations only: no famous characters, logos or celebrities.</p></div>' +
      voiceCard() +
      '</section>' + foot('NEXT IN PRE-PRODUCTION', 'Your storyboard', 'Next', 'next');
  };

  function defaultBoard() {
    var cta = S.action + (S.ctaDetail.trim() ? ': ' + S.ctaDetail.trim() : '');
    var m = S.message.trim() ? '"' + S.message.trim() + '"' : '"Licensed. Local. Upfront pricing."';
    if (prem()) {
      var idea = S.idea === 'custom' ? S.customIdea.trim() : fill((IDEAS.filter(function (i) { return i[0] === S.idea; })[0] || ['', ''])[1]);
      return [
        'Open big: ' + (idea || 'your idea'),
        'The world reacts. Things get wild.',
        '"That\'s when ' + biz() + ' steps in."',
        m,
        'The payoff: everyone feels ' + S.feeling.toLowerCase() + '.',
        'Logo and ' + cta + '.'
      ];
    }
    return [
      '"' + chosenTitle() + '." Open on the moment it all goes wrong.',
      'Close on the faces: worry, then relief.',
      '"That\'s when ' + biz() + ' shows up."',
      m,
      'The payoff: everyone feels ' + S.feeling.toLowerCase() + '.',
      'Logo and ' + cta + '.'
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
    return '<section class="' + cls() + '">' + top(routeChip()) + preStage(2) +
      head('Your storyboard', 'Here\'s the plan for your spot. Tap any line to rewrite it.') +
      '<div class="board">' + frames + '</div>' +
      '<button class="btn ghost" data-a="resetBoard">Rewrite it for me</button>' +
      '<div class="note"><span aria-hidden="true">✓</span><span>Approving wraps up Pre-production. Next, we gather your logo and footage.</span></div>' +
      '</section>' + foot('PRE-PRODUCTION', 'Ready to wrap', 'Approve storyboard', 'next');
  };

  function prodBanner() { return '<div class="banner"><b>PRE-PRODUCTION ✓</b><span>Strategy, idea and storyboard locked in.</span></div>'; }

  screens.logo = function () {
    var sw = S.colors.map(function (c, i) {
      return '<label class="swatch"><input type="color" data-color="' + i + '" value="' + esc(c) + '" aria-label="Brand color ' + (i + 1) + '"><span>' + esc(c.toUpperCase()) + '</span></label>';
    }).join('') + (S.colors.length < 6 ? '<button class="drop" style="min-height:44px;height:44px" data-a="addColor" aria-label="Add a color">+</button>' : '');
    return '<section class="' + cls() + '">' + top(routeChip()) + prodBanner() + prodStage(0) +
      head('Your logo and colors', 'Upload once. We\'ll use them on every spot you make.') +
      '<div class="card"><span class="label">YOUR LOGO</span><div class="logo-row"><div class="logo-box">' +
        (media.logo ? '<img src="' + media.logo + '" alt="Your logo">' : '<span class="label">LOGO</span>') + '</div>' +
        '<label class="drop" style="flex:1;min-height:56px">' + (media.logo ? 'Replace logo' : 'Upload your logo') + '<input type="file" accept="image/*" data-file="logo"></label></div>' +
        '<p class="small" style="margin:0">A PNG with a transparent background looks best.</p></div>' +
      '<div class="card"><span class="label">YOUR COLORS</span><div class="swatches">' + sw + '</div>' +
        '<label class="field">Add a color by hex code<input id="hexIn" placeholder="#1F3B5C" autocomplete="off"></label>' +
        '<p class="small" style="margin:0">Pantone numbers are matched to the closest on-screen color.</p></div>' +
      '</section>' + foot('NEXT IN PRODUCTION', 'On camera', 'Next', 'next');
  };

  function shotList() {
    var close = S.action === 'Call us' ? 'Call us' + (S.ctaDetail.trim() ? ' at ' + S.ctaDetail.trim() : ' today') + '.' : S.action + (S.ctaDetail.trim() ? ': ' + S.ctaDetail.trim() : '') + '.';
    return [
      ['Wide', 'Walk toward the camera and say hello', 'Hi, I\'m with ' + biz() + '.'],
      ['Close-up', 'Your promise', S.message.trim() || 'We treat your home like our own.'],
      ['Two-shot', 'You and a teammate', 'And when you need us, we\'ll be there.'],
      ['Medium', 'Sign-off', close]
    ];
  }
  screens.camera = function () {
    var done = 0;
    var rows = shotList().map(function (s, i) {
      var has = !!S.shots[i]; if (has) done++;
      return '<div class="shot"><span style="font-size:14px"><b>' + (i + 1) + ' · ' + esc(s[0]) + ':</b> ' + esc(s[1]) + '<br><span class="small">Say: "' + esc(s[2]) + '"</span></span>' +
        '<span class="st' + (has ? ' ok' : '') + '">' + (has ? 'DONE ✓' : 'RECORD') + '</span>' +
        '<input type="file" accept="video/*" capture="user" data-file="shot" data-i="' + i + '" aria-label="Record shot ' + (i + 1) + '"></div>';
    }).join('');
    return '<section class="' + cls() + '">' + top(routeChip()) + prodStage(1) +
      head('You on camera', 'Optional. Four short lines, about 5 seconds each. Tap a line to record it with your phone camera.') +
      '<div class="prompt"><b>TIPS</b>Face a window for light. Hold the phone sideways. Close-ups work solo; wide and two-shots go easier with a tripod or a friend.</div>' +
      '<div class="shots">' + rows + '</div>' +
      '<p class="small" style="margin:0">' + done + ' of 4 recorded. Rather not be on camera? Skip ahead and we\'ll build the spot from your photos and voice.</p>' +
      '</section>' + foot('NEXT IN PRODUCTION', 'Your place', done ? 'Next' : 'Skip for now', 'next');
  };

  screens.place = function () {
    var thumbs = media.place.map(function (m) {
      if (m.thumb) return '<img src="' + m.thumb + '" alt="">';
      var lab = m.kind === 'video' ? '▶ CLIP' + (m.size ? '<br>' + m.size : '') : (m.kind === 'loading' ? 'ADDING…' : 'PHOTO');
      return '<div class="ph">' + lab + '</div>';
    }).join('');
    var n = Math.max(media.place.length, S.placeCount);
    return '<section class="' + cls() + '">' + top(routeChip()) + prodStage(2) +
      head('Show us your place', 'Photos or short clips of your shop, trucks and team. Your phone camera is perfect.') +
      '<div class="card"><span class="label">' + n + ' ADDED · 3 OR MORE IS BEST</span><div class="thumbs">' + thumbs +
        '<label class="drop">+ Add photos or clips<input type="file" accept="image/*,video/*" multiple data-file="place"></label></div></div>' +
      (media.warn ? '<div class="note warn"><span aria-hidden="true">!</span><span>' + esc(media.warn) + '</span></div>' : '') +
      '<div class="card"><span class="label">WHAT HELPS MOST</span><p class="small" style="margin:0">Your sign · your vehicles · your team in uniform · before and after · your neighborhood. Hold the phone sideways. Keep clips short: 5 to 15 seconds each.</p></div>' +
      '<div class="card strong"><span class="label">RIGHTS & RELEASES · NEEDED BEFORE CREATE</span>' +
        '<label class="check"><input type="checkbox" data-check="releaseChecked"' + (S.releaseChecked ? ' checked' : '') + '><span>I own or have permission to use everything I upload or record: the places, logos, photos and footage. Every person shown has agreed to appear in this ad.</span></label>' +
        '<label class="field sig">Type your full name to sign<input data-in="releaseName" value="' + esc(S.releaseName) + '" autocomplete="name" placeholder="Your full name"></label>' +
        '<p class="small" style="margin:0">' + (S.releaseDate ? 'Signed ' + esc(S.releaseDate) + '. ' : '') + 'Typing your name counts as your signature.</p></div>' +
      '</section>' + foot('NEXT IN PRODUCTION', 'Your voice', 'Next', 'next');
  };

  screens.voice = function () {
    var v = VOICES.filter(function (x) { return x[0] === S.voice; })[0] || VOICES[0];
    var script = S.board ? S.board.filter(function (l) { return l.charAt(0) === '"'; }).join(' ') : '';
    return '<section class="' + cls() + '">' + top(routeChip()) + prodStage(3) +
      head('Your voice', S.voice === 'own' ? 'You chose to read it yourself. Record one take below.' : 'You cast the ' + esc(v[1]) + ' narrator. Want to read it yourself instead? Totally optional.') +
      (S.voice !== 'own' ? '<div class="card strong"><div class="logo-row"><span class="ring solid" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M3 1.5v11l9-5.5z" fill="#1B1A16"/></svg></span><span style="flex:1"><b>' + esc(v[1]) + ' narrator</b><br><span class="small">Cast in Pre-production</span></span><span class="label" style="color:#2C7A47">' + (media.voice ? 'REPLACED' : 'READY ✓') + '</span></div></div>' : '') +
      '<div class="card"><span class="label">' + (S.voice === 'own' ? 'RECORD YOUR READ' : 'OR RECORD YOURSELF') + '</span>' +
        (script ? '<p class="script">' + esc(script) + '</p>' : '') +
        '<label class="drop">' + (media.voice ? 'Recorded ✓ · tap to redo' : 'Tap to record your voice') + '<input type="file" accept="audio/*" capture data-file="voice"></label>' +
        '<p class="small" style="margin:0">Quiet room, phone a hand\'s width from your mouth. About 30 seconds.</p></div>' +
      '<div class="note"><span aria-hidden="true">✓</span><span>This wraps up Production. Next: hit Create and we start making your spot.</span></div>' +
      '</section>' + foot('PRODUCTION', 'Ready to create', 'Finish production', 'next');
  };

  screens.create = function () {
    var p = pkg(), inst = p.installment, miss = missing();
    var steps = [
      ['First cut', 'In your inbox within 2 business days.'],
      ['Music', 'Your score, mixed in. Swap the track if it\'s not right.'],
      ['Revisions', 'Pin notes to the timeline. Text, music and logo fixes are free. Re-shooting a scene uses 1 of your ' + p.rounds + ' round' + (p.rounds > 1 ? 's' : '') + '.'],
      ['Output', p.files > 1 ? 'All ' + p.files + ' versions: TV :30 and :15, TikTok/Reels/Shorts, Facebook, YouTube, Spanish, jingle audio.' : 'Your vertical spot for TikTok, Reels and Shorts.'],
      ['Send and post', 'Download, send to your station or ad rep, or share to social. Saved for 12 months.']
    ].map(function (s, i) { return '<div class="tl"><span class="n">' + (i + 1) + '</span><span><b>' + s[0] + '</b><span>' + esc(s[1]) + '</span></span></div>'; }).join('');
    var pick = prem() ? '' : '<div class="card"><span class="label">YOUR PACKAGE</span>' +
      ['onair', 'screentest'].map(function (k) {
        var q = PACKAGES[k];
        return '<button class="pkg" data-a="pkg" data-v="' + k + '"' + pressed(S.pkg === k) + '><span><b>' + esc(q.name) + '</b>' + (k === 'onair' ? ' <span class="tag">MOST POPULAR</span>' : '') +
          '<br><span class="small">' + esc(q.blurb) + '</span></span><span class="price" style="font-size:28px">' + money(q.price) + '</span></button>';
      }).join('') + '</div>';
    var todo = miss.length ? '<div class="card strong"><span class="label">BEFORE YOU CREATE</span>' + miss.map(function (m) {
      return '<button class="todo" data-a="jump" data-v="' + m[0] + '"><span>○ ' + esc(m[1]) + '</span><span class="link">Go</span></button>';
    }).join('') + '</div>' : '';
    return '<section class="' + cls() + '">' + top('CREATE') +
      '<div class="banner"><b>PRE-PRODUCTION ✓ · PRODUCTION ✓</b><span>Last step.</span></div>' +
      head('Ready to create', 'Your spot is written, cast and shot. One tap and post-production begins.') +
      '<div class="card"><b style="font-size:16px">' + esc(biz()) + ' · ' + esc(chosenTitle()) + '</b>' +
        '<span class="small">' + esc(ROUTES[S.route]) + ' · ' + esc(p.name) + ': ' + p.files + ' file' + (p.files > 1 ? 's' : '') + ', ' + p.rounds + ' revision round' + (p.rounds > 1 ? 's' : '') + ', love it or we re-make it</span>' +
        '<div class="row" style="border-top:1px solid #EFE9DC;padding-top:8px"><span>Total</span><b>' + money(p.price) + '</b></div></div>' +
      pick +
      '<div class="card"><span class="label">WHAT HAPPENS IN POST-PRODUCTION</span>' + steps + '</div>' +
      (inst ? '<div class="card"><span class="label">PAY YOUR WAY</span><div class="two">' +
        '<button class="pay" data-a="set" data-f="payPlan" data-v="full"' + pressed(S.payPlan === 'full') + '><b>Pay in full</b>' + money(p.price) + '</button>' +
        '<button class="pay" data-a="set" data-f="payPlan" data-v="split"' + pressed(S.payPlan === 'split') + '><b>4 payments</b>' + money(inst) + ' each</button></div>' +
        '<p class="small" style="margin:0">Checkout is handled securely by Stripe.</p></div>' : '') +
      todo +
      (CFG.testMode ? '<p class="small" style="margin:0;color:#C42B31">Test mode: no card is charged.</p>' : '') +
      '<button class="btn big" data-a="create"' + (miss.length ? ' disabled' : '') + '>Create my spot</button>' +
      '<p class="small" style="text-align:center;margin:-8px 0 0">Love it, or we re-make it.</p></section>';
  };

  screens.post = function () {
    var o = S.order || {};
    return '<section class="' + cls() + '">' + top(o.id ? 'ORDER ' + o.id : 'POST-PRODUCTION', true) +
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

  var FAQ = [
    ['How much does a commercial usually cost?', 'A typical local shoot runs $3,000 to $15,000 and takes weeks. With Made to Air you build it yourself in about 20 minutes, starting at $99.'],
    ['When do I pay?', 'Only when you hit Create. You can build, change and explore everything for free first.'],
    ['What\'s the difference between Premiere and Prime Time?', 'Premiere is for your wildest idea: dinosaurs, westerns, claymation, anything you can dream up. Prime Time uses story formulas proven to work for local businesses, and it\'s ready faster.'],
    ['Can I switch paths?', 'Yes. Go back to the start screen and pick the other path anytime before you hit Create.'],
    ['Can I pay over time?', 'On-Air and Director\'s Cut can be split into 4 payments at checkout.'],
    ['What if I don\'t like it?', 'You get revision rounds with every package, and quick fixes like text, music and logo changes are free. If it still isn\'t right, we re-make it.'],
    ['What files do I get?', 'On-Air and Director\'s Cut include 7 files: TV :30 and :15, TikTok/Reels/Shorts, Facebook, YouTube, a Spanish version and the jingle audio. Screen Test includes one vertical spot.'],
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
        S.route = v; S.pkg = v === 'premiere' ? 'directors' : (S.pkg === 'directors' ? 'onair' : S.pkg); S.board = null; save(); return go('strategy');
      case 'pkg': S.pkg = v; save(); return render();
      case 'set': S[f] = v; if (f === 'goal' || f === 'tone' || f === 'feeling') { S.board = null; } if (f === 'goal') S.story = 0; save(); return render();
      case 'toggle':
        var arr = S[f], at = arr.indexOf(v); if (at > -1) arr.splice(at, 1); else arr.push(v); save(); return render();
      case 'story': S.story = +v; S.board = null; save(); return render();
      case 'moreStories': S.storySet = S.storySet ? 0 : 1; S.story = 0; S.board = null; save(); return render();
      case 'idea': S.idea = v; S.board = null; save(); return render();
      case 'shuffle': S.ideaShuffle++; save(); return render();
      case 'resetBoard': S.board = null; save(); return render();
      case 'addColor': S.colors.push('#888888'); save(); return render();
      case 'create': return create();
      case 'reset':
        if (window.confirm('Start a new spot? Your current choices will be cleared.')) { S = blank(); media = { logo: null, place: [], shots: {}, voice: null, warn: '' }; save(); go('start'); }
        return;
    }
  });

  app.addEventListener('input', function (e) {
    var t = e.target;
    if (t.hasAttribute('data-in')) {
      var f = t.getAttribute('data-in'); S[f] = t.value;
      if (f === 'releaseName' && t.value.trim() && !S.releaseDate) S.releaseDate = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      if (f === 'customIdea') {
        if (t.value.trim()) S.idea = 'custom';
        var box = document.getElementById('ideaWarn'), w = fitWarning(t.value);
        if (box) { box.hidden = !w; box.lastChild.textContent = w; }
      }
      if (['message', 'business', 'ctaDetail', 'customIdea'].indexOf(f) > -1) S.board = null;
      save(); return;
    }
    if (t.hasAttribute('data-board')) { S.board[+t.getAttribute('data-board')] = t.value; save(); return; }
    if (t.hasAttribute('data-color')) { S.colors[+t.getAttribute('data-color')] = t.value; save(); t.nextElementSibling.textContent = t.value.toUpperCase(); return; }
  });

  app.addEventListener('change', function (e) {
    var t = e.target;
    if (t.hasAttribute('data-check')) { S[t.getAttribute('data-check')] = t.checked; save(); return; }
    if (t.getAttribute('data-in') === 'customIdea') { render(); return; } // re-highlight the chosen card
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

  function create() {
    if (missing().length) return render();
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
    var d = document.createElement('div'); d.id = 'oops'; d.className = 'note warn';
    d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:9';
    d.innerHTML = '<span>Something went wrong.</span><button class="btn ghost" style="margin-left:auto" id="oopsBtn">Start over</button>';
    document.body.appendChild(d);
    document.getElementById('oopsBtn').onclick = function () { try { localStorage.removeItem(KEY); } catch (e) {} location.href = location.pathname; };
  });
  try { history.replaceState({ step: S.step }, '', '#' + S.step); } catch (e) {}

  // Coming back from Stripe checkout: show the order.
  if (/[?&]paid=1/.test(window.location.search) && S.order) { S.step = 'post'; save(); }

  render();
})();
