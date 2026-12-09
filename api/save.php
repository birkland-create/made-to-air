<?php
/*
 * Made to Air — save progress and email it.
 *
 * action "save": stores the guest's progress under a private link code (token), in a folder outside
 *                public_html: <one folder above public_html>/mta-saves/<token>.json
 *                The first save also records the email as a lead and sends a welcome email with the link.
 * action "load": returns saved progress for a link code (used by ?resume=<code>).
 * action "mail": emails the guest their scripts or storyboard. Mail only ever goes to the email saved with
 *                that link code, so this can't be used to send mail to anyone else.
 *
 * Email: uses PHP mail(). Set the sender in mta-secret.php, e.g.
 *     define('MTA_MAIL_FROM', 'Made to Air <hello@yourdomain.com>');
 * The address must be a mailbox on your Hostinger domain or mail may land in spam.
 */
@set_time_limit(30);
header('Content-Type: application/json');
header('Cache-Control: no-store');
function fail($code, $msg) { http_response_code($code); echo json_encode(['error' => $msg]); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail(405, 'post_only');
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$host = $_SERVER['HTTP_HOST'] ?? '';
if ($origin && parse_url($origin, PHP_URL_HOST) !== preg_replace('/:\d+$/', '', $host)) fail(403, 'origin');
$secret = dirname(__DIR__, 2) . '/mta-secret.php';
if (file_exists($secret)) require_once $secret;

// 120 saves per visitor per hour
$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$bucket = sys_get_temp_dir() . '/mta_save_' . md5($ip);
$now = time();
$hits = file_exists($bucket) ? array_filter(explode(',', (string)file_get_contents($bucket)), function ($t) use ($now) { return (int)$t > $now - 3600; }) : [];
if (count($hits) >= 120) fail(429, 'slow_down');
$hits[] = $now; @file_put_contents($bucket, implode(',', $hits));

$b = json_decode(file_get_contents('php://input'), true);
if (!is_array($b)) fail(400, 'bad_json');
$dir = dirname(__DIR__, 2) . '/mta-saves';
if (!is_dir($dir)) @mkdir($dir, 0700, true);
$action = $b['action'] ?? '';
$token = preg_replace('/[^a-f0-9]/', '', (string)($b['token'] ?? ''));
function path($dir, $t) { return $dir . '/' . $t . '.json'; }
function link_for($host, $t) { return 'https://' . $host . '/?resume=' . $t; }
function send_mail($to, $subject, $text) {
  $from = defined('MTA_MAIL_FROM') ? MTA_MAIL_FROM : 'Made to Air <no-reply@' . preg_replace('/^www\./', '', $_SERVER['HTTP_HOST'] ?? 'localhost') . '>';
  $headers = "From: $from\r\nReply-To: $from\r\nContent-Type: text/plain; charset=UTF-8\r\n";
  return @mail($to, '=?UTF-8?B?' . base64_encode($subject) . '?=', $text, $headers);
}

if ($action === 'save') {
  $email = trim((string)($b['email'] ?? ''));
  $state = $b['state'] ?? null;
  if (!is_array($state)) fail(400, 'no_state');
  $json = json_encode($state);
  if (strlen($json) > 1500000) fail(413, 'too_big');
  $isNew = false;
  if ($token && file_exists(path($dir, $token))) {
    $rec = json_decode((string)file_get_contents(path($dir, $token)), true) ?: [];
    $email = $rec['email'] ?? $email;
  } else {
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail(400, 'bad_email');
    $token = bin2hex(random_bytes(16)); $isNew = true;
    $rec = ['email' => $email, 'created' => date('c'), 'mails' => 0];
    $leads = dirname(__DIR__, 2) . '/mta-leads.csv';
    if ($fh = @fopen($leads, 'a')) { fputcsv($fh, [date('c'), $email, substr((string)($state['business'] ?? ''), 0, 120), substr((string)($state['market'] ?? ''), 0, 80), substr((string)($state['route'] ?? ''), 0, 20), 'saved progress']); fclose($fh); }
  }
  $rec['state'] = $state; $rec['updated'] = date('c');
  if (@file_put_contents(path($dir, $token), json_encode($rec), LOCK_EX) === false) fail(500, 'save_failed');
  if ($isNew) {
    $biz = substr((string)($state['business'] ?? 'your business'), 0, 120);
    send_mail($email, "Your $biz commercial is saved",
      "Your commercial for $biz is saved.\n\nPick up right where you left off, on any phone or computer:\n" . link_for($host, $token) .
      "\n\nWe'll email your scripts as soon as they're written, and your storyboard when it's sketched.\n\nKeep this link private: anyone with it can open your progress.\n\nMade to Air");
  }
  echo json_encode(['ok' => true, 'token' => $token, 'new' => $isNew]);
  exit;
}

if (!$token || !file_exists(path($dir, $token))) fail(404, 'not_found');
$rec = json_decode((string)file_get_contents(path($dir, $token)), true) ?: [];

if ($action === 'load') { echo json_encode(['ok' => true, 'state' => $rec['state'] ?? null]); exit; }

if ($action === 'mail') {
  if (($rec['mails'] ?? 0) >= 20) fail(429, 'mail_limit');
  $kind = $b['kind'] ?? '';
  $body = mb_substr(str_replace("\r", '', strip_tags((string)($b['text'] ?? ''))), 0, 20000);
  $biz = substr((string)($rec['state']['business'] ?? 'your business'), 0, 120);
  if ($kind === 'scripts') $subject = "Your scripts for $biz are ready";
  elseif ($kind === 'board') $subject = "Your storyboard for $biz is sketched";
  else fail(400, 'bad_kind');
  $ok = send_mail($rec['email'], $subject, $body . "\n\nPick up where you left off:\n" . link_for($host, $token) . "\n\nMade to Air");
  $rec['mails'] = ($rec['mails'] ?? 0) + 1;
  @file_put_contents(path($dir, $token), json_encode($rec), LOCK_EX);
  echo json_encode(['ok' => (bool)$ok]);
  exit;
}
fail(400, 'unknown_action');
