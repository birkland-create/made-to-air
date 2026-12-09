<?php
/*
 * Made to Air — AI writer.
 * Takes the guest's inputs, asks Claude for ideas or scripts, and returns JSON.
 *
 * The API key is NOT in this file or in GitHub. It lives in a small file outside the public
 * website folder, so nobody can download it:
 *     <one folder above public_html>/mta-secret.php
 * containing:
 *     <?php define('ANTHROPIC_API_KEY', 'sk-ant-...');
 *
 * The prompts are built here on the server, so this can't be used as a general-purpose
 * chatbot by anyone who finds the address.
 */
@set_time_limit(150);
header('Content-Type: application/json');
header('Cache-Control: no-store');

function fail($code, $msg) { http_response_code($code); echo json_encode(['error' => $msg]); exit; }

// --- key ---
$secret = dirname(__DIR__, 2) . '/mta-secret.php';
if (file_exists($secret)) require_once $secret;
$key = defined('ANTHROPIC_API_KEY') ? ANTHROPIC_API_KEY : getenv('ANTHROPIC_API_KEY');
if (!$key) fail(503, 'not_configured');

// --- basic protection ---
if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail(405, 'post_only');
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin && parse_url($origin, PHP_URL_HOST) !== ($_SERVER['HTTP_HOST'] ?? '')) fail(403, 'origin');

// 40 requests per visitor per hour
$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$bucket = sys_get_temp_dir() . '/mta_rate_' . md5($ip);
$now = time();
$hits = file_exists($bucket) ? array_filter(explode(',', (string)file_get_contents($bucket)), function ($t) use ($now) { return (int)$t > $now - 3600; }) : [];
if (count($hits) >= 40) fail(429, 'slow_down');
// and 150 per visitor per day
$day = sys_get_temp_dir() . '/mta_day_' . md5($ip) . '_' . date('Ymd');
$n = file_exists($day) ? (int)file_get_contents($day) : 0;
if ($n >= 150) fail(429, 'daily_limit');
@file_put_contents($day, (string)($n + 1));
$hits[] = $now;
@file_put_contents($bucket, implode(',', $hits));

// --- input ---
$body = json_decode(file_get_contents('php://input'), true);
if (!is_array($body)) fail(400, 'bad_json');
$task = $body['task'] ?? '';
$in = is_array($body['inputs'] ?? null) ? $body['inputs'] : [];
function clean($v, $max = 300) { return mb_substr(trim(preg_replace('/\s+/', ' ', strip_tags((string)$v))), 0, $max); }
// Keeps line breaks (scripts are laid out line by line).
function cleanBlock($v, $max = 2400) { $t = str_replace("\r", '', strip_tags((string)$v)); $t = preg_replace('/[ \t]+/', ' ', $t); $t = preg_replace('/\n{3,}/', "\n\n", $t); return mb_substr(trim($t), 0, $max); }
$FORMAT = "Write each script in simple screenplay format, as plain text with a blank line between elements:\n"
  . "- A scene heading on its own line in capitals, starting with INT. (inside) or EXT. (outside), then the place and time, e.g. EXT. SUNRISE SONG FARM - MORNING. Use 1 to 3 scene headings.\n"
  . "- Action lines: short plain sentences describing what we see.\n"
  . "- Before every spoken line, the speaker's name in capitals on its own line, with the spoken words on the next line. Add (V.O.) when they're heard over other pictures and (ON CAMERA) when we see them say it, e.g. NARRATOR (V.O.), OWNER (ON CAMERA). Only real people the business can film (the owner, staff, customers) go ON CAMERA, and never inside an AI-made scene.\n"
  . "- No markdown, no asterisks, no bullet points. Word counts count only the spoken words.\n";
$f = [];
foreach (['route', 'pkg', 'business', 'industry', 'market', 'audience', 'insight', 'goal', 'message', 'feeling', 'tone', 'world', 'humor', 'wish', 'musts', 'cta'] as $k) $f[$k] = clean($in[$k] ?? '');
$sensitive = !empty($in['sensitive']);
$premiere = $f['route'] === 'premiere';
$basic = !$premiere && $f['pkg'] === 'screentest';
$PRIME_SHAPE = "This is PRIME TIME: a local commercial carried mostly by real footage the owner films on a phone: the business, the team, the work, real customers, and the owner saying a line or two to camera. "
  . "Let the idea decide which shots to use and in what order. Don't fall back on a standard opening or a stock sequence; surprise us within the real world. "
  . ($basic ? "No AI-made scenes: everything is real footage, ending on the logo and call to action."
    : "It also gets up to two short AI-made moments (about 5 seconds each), placed wherever the idea needs them, often a hook and a payoff that calls back to it. Make them specific to this idea, never generic.");
$exclude = array_slice(array_map(function ($x) { return clean($x, 80); }, is_array($body['exclude'] ?? null) ? $body['exclude'] : []), 0, 60);

$brief = "BUSINESS: {$f['business']} ({$f['industry']}), market: {$f['market']}\n"
  . "AUDIENCE: {$f['audience']}. What they care about most: {$f['insight']}\n"
  . "GOAL: {$f['goal']}\n"
  . "KEY MESSAGE: {$f['message']}\n"
  . "HOW VIEWERS SHOULD FEEL AFTERWARD: {$f['feeling']}\n"
  . "TONE: {$f['tone']}. HUMOR LEVEL: {$f['humor']}. WORLD: {$f['world']}\n"
  . "CALL TO ACTION (use exactly): {$f['cta']}\n"
  . ($f['wish'] ? "THE OWNER'S OWN IDEA (build on it, don't just repeat it): {$f['wish']}\n" : '')
  . ($f['musts'] ? "MUST INCLUDE: {$f['musts']}\n" : '')
  . ($sensitive ? "SENSITIVE BUSINESS: keep everything respectful. No dark, violent, scary or mocking ideas.\n" : '');

$system = "You are an award-winning creative director and copywriter for local TV and social commercials. "
  . "You write for small local businesses: plumbers, dentists, car dealers, restaurants, funeral homes, county offices. "
  . "Every idea must come from the brief: the audience insight, the goal, the message and the tone. Ideas should be specific, visual and producible with simple footage plus AI-generated scenes. "
  . "Never use famous characters, brands, celebrities, songs or trademarks. Never make claims the business didn't give you (no prices, awards or guarantees you invented). "
  . "Respond with JSON only, no other text.";

if ($task === 'ideas') {
  $more = !empty($body['more']);
  $world = $premiere
    ? "This is PREMIERE: the owner's big idea. Match the WORLD setting closely (Real world = grounded and cinematic; Total fantasy = anything goes, rendered with AI)."
    : $PRIME_SHAPE . " The 3 stories must each have a different tone: one heartfelt, one light and funny, one bold. Put that one tone in fits.";
  $wishRule = $f['wish']
    ? "The first 2 ideas must be developed FROM THE OWNER'S OWN IDEA, each taking it in a different creative direction (set fromWish true). The 3rd is your own best idea (fromWish false)."
      . ($more ? " This is a new round: all 3 must be genuinely new, including fresh takes on the owner's idea that differ from earlier rounds." : '')
    : "Write 3 fresh ideas (fromWish false)." . ($more ? " This is a new round: make them clearly different from earlier rounds." : '');
  $mustRule = $f['musts'] ? "Every idea must naturally feature: {$f['musts']}." : '';
  $avoid = $exclude ? "Do not reuse or closely resemble these titles: " . implode('; ', $exclude) . "." : '';
  // Ideas already made for other businesses in this market (see claim.php): never write the same premise again.
  $claimsFile = dirname(__DIR__, 2) . '/mta-claims.jsonl';
  $mk = preg_replace('/[^a-z0-9]/', '', preg_replace('/\s+[a-z]{2}\.?$/', '', trim(strtolower(explode(',', $f['market'])[0]))));
  $taken = [];
  if ($mk && is_readable($claimsFile)) {
    foreach (file($claimsFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $ln) {
      $c = json_decode($ln, true);
      if (is_array($c) && ($c['m'] ?? '') === $mk) $taken[] = clean($c['title'] ?? '', 80) . ': ' . clean($c['logline'] ?? '', 200);
    }
    $taken = array_slice($taken, -40);
  }
  if ($taken) $avoid .= "\nThese ideas were already made for other businesses in this market. Do not write anything with the same premise, central image or a close variation:\n- " . implode("\n- ", $taken);
  $user = $brief . "\n$world\n$wishRule\n$mustRule\n$avoid\n"
    . ($premiere
      ? "Write 3 commercial concepts. Each needs a short, memorable title (2-5 words) and a logline of 2-3 vivid sentences describing what we see and why it works for this audience.\n"
      : "Write 3 stories. Each needs a short, memorable title (2-5 words) and a logline of 1-2 plain sentences, under 35 words, saying what happens" . ($basic ? "" : ", including the opener's hook") . ". No quoted dialogue in the logline.\n")
    . 'Return: {"ideas":[{"title":"","logline":"","fits":["Heartfelt|Funny|Inspiring|Bold|Calm"],"world":0-4,"humor":0-4,"fromWish":true|false}]}';
  $maxTokens = 6000;
} elseif ($task === 'scripts') {
  $c = is_array($body['concept'] ?? null) ? $body['concept'] : [];
  $title = clean($c['title'] ?? '', 80); $log = clean($c['logline'] ?? '', 600);
  if (!$title) fail(400, 'no_concept');
  $STYLES = ['Storyteller' => 'narrative, builds to a payoff', 'Straight talk' => 'direct, warm, confident', 'Short & punchy' => 'rhythmic, quick cuts'];
  $style = clean($body['style'] ?? '', 30);
  if (!isset($STYLES[$style])) $style = 'Storyteller';
  $wantFrames = !empty($body['frames']);
  $user = $brief . "\nCONCEPT: \"$title\" — $log\n\n"
    . "Write ONE script for this concept in the \"$style\" style ({$STYLES[$style]}). Tell this exact concept: the same scenes, characters and moments described in the logline.\n"
    . ($premiere ? '' : $PRIME_SHAPE . " Mark any AI-made scene by ending its scene heading with (AI). The OWNER speaks one or two short lines on camera; a NARRATOR (V.O.) carries the rest.\n")
    . "It needs TWO lengths:\n"
    . "- s30: a full :30 broadcast script, 40-50 spoken words, never more than 55 (55 words fills every second once the logo is on screen). It must feel like a complete story with a beginning, middle and payoff, not a list of facts. Leave room to breathe.\n"
    . "- s15: a :15 cut for TV and social, 18-24 spoken words, never more than 27, keeping the same hook and payoff.\n"
    . "Both must say the business name, land the key message, and end with the call to action exactly as given.\n" . $FORMAT
    . ($f['musts'] ? "Feature: {$f['musts']}.\n" : '')
    . ($wantFrames
      ? ($premiere
        ? "Also write \"frames\": the 6 storyboard shots for this script, in its order. Each has: \"shot\" (one short line of what we SEE, starting with WIDE, MEDIUM or CLOSE-UP), "
          . "\"by\" (\"ai\" for scenes the AI creates, \"film\" for real things only this business has that the owner should film on a phone, like their place, their people or their product, \"card\" for the logo and call-to-action end card), "
          . "\"how\" (film shots only: one friendly sentence telling a non-filmmaker how to get it) and \"alt\" (film shots only: one or two easy backups if the people, place or props aren't available). "
          . "Frame 6 is the card. Use 1 or 2 film shots (only what the AI can't invent); the rest are AI. Film shots must be things a business owner can really film in a few minutes.\n"
          . 'Return: {"frames":[{"shot":"","by":"ai","how":"","alt":""}],"script":{"style":"' . $style . '","s30":"","s15":""}}'
        : "Also write \"frames\": the 6 storyboard shots for this script, in the order the idea needs. Each has: \"shot\" (one short line of what we SEE, starting with WIDE, MEDIUM or CLOSE-UP), "
          . "\"by\" (\"film\" if the owner films it on a phone, " . ($basic ? "" : "\"ai\" if it's one of the AI-made moments, ") . "\"card\" for the logo and call-to-action end card), "
          . "and \"how\" (for film shots only: one friendly sentence telling a non-filmmaker how to get it, e.g. where to stand, phone sideways, prop the phone and use the 10-second timer, or ask someone to hold it), "
          . "and \"alt\" (for film shots only: one or two easy backups if the people, place or props in the shot aren't available, e.g. no family on hand, no dinner table). "
          . "Frame 6 is the card. Use 3 or 4 film shots" . ($basic ? " and no AI shots" : " and 1 or 2 AI shots") . ". Film shots must be things a business owner can really film in a few minutes.\n"
          . 'Return: {"frames":[{"shot":"","by":"film","how":"","alt":""}],"script":{"style":"' . $style . '","s30":"","s15":""}}')
      : 'Return: {"script":{"style":"' . $style . '","s30":"","s15":""}}');
  $maxTokens = 3000;
} elseif ($task === 'rewrite') {
  $c = is_array($body['concept'] ?? null) ? $body['concept'] : [];
  $sc = is_array($body['script'] ?? null) ? $body['script'] : [];
  $title = clean($c['title'] ?? '', 80); $log = clean($c['logline'] ?? '', 600);
  $s30 = cleanBlock($sc['s30'] ?? '', 2400); $s15 = cleanBlock($sc['s15'] ?? '', 1400); $note = clean($body['note'] ?? '', 240);
  if (!$s30 || !$note) fail(400, 'nothing_to_rewrite');
  $user = $brief . "\nCONCEPT: \"$title\" — $log\n\nCURRENT :30 SCRIPT:\n$s30\n\nCURRENT :15 SCRIPT:\n$s15\n\n"
    . "THE OWNER'S NOTE: \"$note\"\n\n"
    . "Rewrite both scripts to follow the owner's note. Keep the same concept. Keep what already works; change what the note asks for.\n"
    . "- s30: 40-50 spoken words; if the note asks to add more (for example a list of perks a manufacturer requires), go up to 55 at most. s15: 18-24 spoken words, never more than 27.\n"
    . "Both must say the business name and end with the call to action exactly as given. Keep the same screenplay layout.\n" . $FORMAT
    . "If the note asks for something you were told never to do (famous characters, invented claims), follow the spirit of the note without breaking those rules.\n"
    . "Also write \"changes\": one or two short, plain sentences telling the owner what you changed, e.g. \"Shortened the opening and added your Saturday delivery.\"\n"
    . 'Return: {"s30":"","s15":"","changes":""}';
  $maxTokens = 6000;
} else {
  fail(400, 'unknown_task');
}

// --- call Claude ---
$payload = json_encode([
  'model' => 'claude-sonnet-5-5',
  'max_tokens' => $maxTokens,
  'system' => $system,
  'messages' => [['role' => 'user', 'content' => $user]],
]);
$ch = curl_init('https://api.anthropic.com/v1/messages');
curl_setopt_array($ch, [
  CURLOPT_POST => true,
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_TIMEOUT => 120,
  CURLOPT_HTTPHEADER => ['content-type: application/json', 'x-api-key: ' . $key, 'anthropic-version: 2023-06-01'],
  CURLOPT_POSTFIELDS => $payload,
]);
$res = curl_exec($ch);
$status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);
if ($res === false || $status >= 400) fail(502, 'ai_unavailable');

$data = json_decode($res, true);
$text = '';
foreach (($data['content'] ?? []) as $block) if (($block['type'] ?? '') === 'text') $text .= $block['text'];
$start = strpos($text, '{'); $end = strrpos($text, '}');
if ($start === false || $end === false) fail(502, 'ai_bad_output');
$out = json_decode(substr($text, $start, $end - $start + 1), true);
if (!is_array($out)) fail(502, 'ai_bad_output');
echo json_encode($out);
