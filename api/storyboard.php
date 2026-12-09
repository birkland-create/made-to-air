<?php
/*
 * Made to Air — storyboard sketches.
 * Draws all six storyboard frames as ONE sketch sheet (2 columns x 3 rows) with Google's
 * Gemini image model, so characters and style stay consistent and it costs one image.
 * Also records the guest's email as a lead (outside the public folder).
 *
 * Key: in the same mta-secret.php file as the Claude key (one folder above public_html):
 *     define('GEMINI_API_KEY', 'your-google-key');
 * Optional: define('GEMINI_IMAGE_MODEL', 'gemini-3.1-flash-image');
 */
header('Content-Type: application/json');
header('Cache-Control: no-store');
function fail($code, $msg) { http_response_code($code); echo json_encode(['error' => $msg]); exit; }

$secret = dirname(__DIR__, 2) . '/mta-secret.php';
if (file_exists($secret)) require_once $secret;
$key = defined('GEMINI_API_KEY') ? GEMINI_API_KEY : getenv('GEMINI_API_KEY');
if (!$key) fail(503, 'not_configured');
$model = defined('GEMINI_IMAGE_MODEL') ? GEMINI_IMAGE_MODEL : 'gemini-3.1-flash-image';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail(405, 'post_only');
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin && parse_url($origin, PHP_URL_HOST) !== ($_SERVER['HTTP_HOST'] ?? '')) fail(403, 'origin');

// Images cost more than text: 6 sheets per visitor per hour, 12 per day.
$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown'; $now = time();
$hourFile = sys_get_temp_dir() . '/mta_sb_' . md5($ip);
$hits = file_exists($hourFile) ? array_filter(explode(',', (string)file_get_contents($hourFile)), function ($t) use ($now) { return (int)$t > $now - 3600; }) : [];
if (count($hits) >= 6) fail(429, 'slow_down');
$dayFile = sys_get_temp_dir() . '/mta_sbday_' . md5($ip) . '_' . date('Ymd');
$day = file_exists($dayFile) ? (int)file_get_contents($dayFile) : 0;
if ($day >= 12) fail(429, 'daily_limit');

$body = json_decode(file_get_contents('php://input'), true);
if (!is_array($body)) fail(400, 'bad_json');
function clean($v, $max = 300) { return mb_substr(trim(preg_replace('/\s+/', ' ', strip_tags((string)$v))), 0, $max); }
$email = clean($body['email'] ?? '', 160);
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) fail(400, 'bad_email');
$in = is_array($body['inputs'] ?? null) ? $body['inputs'] : [];
$c = is_array($body['concept'] ?? null) ? $body['concept'] : [];
$frames = array_slice(is_array($body['frames'] ?? null) ? $body['frames'] : [], 0, 6);
if (count($frames) < 6) fail(400, 'need_six_frames');

// Save the lead (outside public_html, so it can't be downloaded).
$leads = dirname(__DIR__, 2) . '/mta-leads.csv';
if ($fh = @fopen($leads, 'a')) {
  fputcsv($fh, [date('c'), $email, clean($in['business'] ?? '', 120), clean($in['market'] ?? '', 80), clean($in['route'] ?? '', 20), clean($c['title'] ?? '', 80)]);
  fclose($fh);
}

$world = clean($in['world'] ?? 'Real world', 40);
$style = stripos($world, 'fantasy') !== false || stripos($world, 'stylized') !== false
  ? 'expressive illustrated storyboard sketches, loose ink lines with soft marker color'
  : 'professional film storyboard sketches, pencil and grey marker with a few warm accent colors';
$panels = '';
foreach ($frames as $i => $f) {
  $panels .= 'Panel ' . ($i + 1) . ': ' . clean($f['a'] ?? '', 220) . "\n";
}
$prompt = "A single storyboard sheet for a local TV commercial, laid out as a grid of 6 equal panels: 2 columns and 3 rows, read left to right, top to bottom. "
  . "Each panel is a 16:9 frame with a thin dark border and a small white gutter between panels. Style: $style. "
  . "Keep the same characters, place and props consistent across all panels. "
  . "Absolutely no text, letters, numbers, captions, logos or speech bubbles anywhere in the image. "
  . "Commercial: \"" . clean($c['title'] ?? '', 80) . "\" — " . clean($c['logline'] ?? '', 400) . "\n"
  . "Business: " . clean($in['business'] ?? '', 100) . " (" . clean($in['industry'] ?? '', 80) . "). Tone: " . clean($in['tone'] ?? '', 40) . ". World: $world.\n"
  . "Panel 6 is the end card: show a simple blank sign or storefront where a logo will go, with no writing.\n"
  . $panels
  . "Original characters only. No famous people, characters or brands.";

$payload = json_encode([
  'contents' => [['parts' => [['text' => $prompt]]]],
  'generationConfig' => ['responseModalities' => ['IMAGE'], 'imageConfig' => ['aspectRatio' => '5:4', 'imageSize' => '1K']],
]);
$ch = curl_init('https://generativelanguage.googleapis.com/v1beta/models/' . rawurlencode($model) . ':generateContent');
curl_setopt_array($ch, [
  CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 110,
  CURLOPT_HTTPHEADER => ['content-type: application/json', 'x-goog-api-key: ' . $key],
  CURLOPT_POSTFIELDS => $payload,
]);
$res = curl_exec($ch); $status = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
if ($res === false || $status >= 400) fail(502, 'image_unavailable');

$data = json_decode($res, true); $img = null; $mime = 'image/png';
foreach (($data['candidates'][0]['content']['parts'] ?? []) as $p) {
  $blob = $p['inlineData'] ?? ($p['inline_data'] ?? null);
  if ($blob && !empty($blob['data'])) { $img = base64_decode($blob['data']); $mime = $blob['mimeType'] ?? ($blob['mime_type'] ?? $mime); }
}
if (!$img) fail(502, 'no_image');

// Count it only once an image was actually made.
$hits[] = $now; @file_put_contents($hourFile, implode(',', $hits)); @file_put_contents($dayFile, (string)($day + 1));

$dir = dirname(__DIR__) . '/storyboards';
if (!is_dir($dir)) @mkdir($dir, 0755, true);
$ext = strpos($mime, 'jpeg') !== false ? 'jpg' : (strpos($mime, 'webp') !== false ? 'webp' : 'png');
$name = bin2hex(random_bytes(12)) . '.' . $ext;
if (@file_put_contents("$dir/$name", $img) === false) fail(500, 'save_failed');
echo json_encode(['url' => 'storyboards/' . $name]);
