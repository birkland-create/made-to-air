<?php
/*
 * Made to Air — footage upload.
 * Guests who saved their progress (they have a private link code) can upload their shots, on-camera lines,
 * logo and jingle. Files go to <one folder above public_html>/mta-uploads/<code>/ — not downloadable.
 * Only you can download them, from the producer page (admin.php).
 */
@set_time_limit(300);
header('Content-Type: application/json');
header('Cache-Control: no-store');
function fail($code, $msg) { http_response_code($code); echo json_encode(['error' => $msg]); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail(405, 'post_only');
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin && parse_url($origin, PHP_URL_HOST) !== preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? '')) fail(403, 'origin');

$token = preg_replace('/[^a-f0-9]/', '', (string)($_POST['token'] ?? ''));
$root = dirname(__DIR__, 2);
if (strlen($token) !== 32 || !file_exists("$root/mta-saves/$token.json")) fail(403, 'not_saved');
$slot = preg_replace('/[^a-z0-9_-]/', '', strtolower((string)($_POST['slot'] ?? '')));
if (!$slot || strlen($slot) > 40) fail(400, 'bad_slot');
if (empty($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
  $e = $_FILES['file']['error'] ?? -1;
  fail(($e === UPLOAD_ERR_INI_SIZE || $e === UPLOAD_ERR_FORM_SIZE) ? 413 : 400, 'upload_failed_' . $e);
}
$f = $_FILES['file'];
if ($f['size'] > 400 * 1024 * 1024) fail(413, 'too_big');
$type = function_exists('mime_content_type') ? (string)mime_content_type($f['tmp_name']) : '';
if ($type && !preg_match('#^(video|audio|image)/#', $type) && $type !== 'application/octet-stream') fail(415, 'not_media');
$ext = strtolower(preg_replace('/[^a-z0-9]/i', '', pathinfo((string)$f['name'], PATHINFO_EXTENSION)));
if (!in_array($ext, ['mov','mp4','m4v','webm','jpg','jpeg','png','heic','webp','gif','svg','mp3','m4a','wav','aac','ogg'], true)) $ext = 'bin';

// per-customer cap: 60 files, 3 GB
$dir = "$root/mta-uploads/$token";
if (!is_dir($dir)) @mkdir($dir, 0700, true);
$files = glob("$dir/*") ?: []; $total = 0; foreach ($files as $x) $total += filesize($x);
if (count($files) >= 60 || $total + $f['size'] > 3 * 1024 * 1024 * 1024) fail(413, 'quota');

foreach (glob("$dir/$slot.*") ?: [] as $old) @unlink($old); // a new take replaces the old one
if (!move_uploaded_file($f['tmp_name'], "$dir/$slot.$ext")) fail(500, 'save_failed');
echo json_encode(['ok' => true, 'slot' => $slot]);
