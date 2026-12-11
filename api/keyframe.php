<?php
/*
 * Made to Air — AI scene key frames for the rough cut.
 * Makes one finished-quality still for an AI scene (16:9 for TV, 9:16 for social) with Gemini.
 * After checkout, this exact frame becomes the starting frame of the AI video clip, so what
 * the guest approves in the rough cut is what they get.
 * Key: define('GEMINI_API_KEY', '...') in mta-secret.php (same as storyboards).
 */
@set_time_limit(120);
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
if ($origin && parse_url($origin, PHP_URL_HOST) !== preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? '')) fail(403, 'origin');

// 20 frames per visitor per hour, 40 per day
$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown'; $now = time();
$hourFile = sys_get_temp_dir() . '/mta_kf_' . md5($ip);
$hits = file_exists($hourFile) ? array_filter(explode(',', (string)file_get_contents($hourFile)), function ($t) use ($now) { return (int)$t > $now - 3600; }) : [];
if (count($hits) >= 20) fail(429, 'slow_down');
$dayFile = sys_get_temp_dir() . '/mta_kfday_' . md5($ip) . '_' . date('Ymd');
$day = file_exists($dayFile) ? (int)file_get_contents($dayFile) : 0;
if ($day >= 40) fail(429, 'daily_limit');

$b = json_decode(file_get_contents('php://input'), true);
if (!is_array($b)) fail(400, 'bad_json');
function clean($v, $max = 300) { return mb_substr(trim(preg_replace('/\s+/', ' ', strip_tags((string)$v))), 0, $max); }
$in = is_array($b['inputs'] ?? null) ? $b['inputs'] : [];
$c = is_array($b['concept'] ?? null) ? $b['concept'] : [];
$shot = clean($b['shot'] ?? '', 300);
if (!$shot) fail(400, 'no_shot');
$note = clean($b['note'] ?? '', 200);
$aspect = ($b['aspect'] ?? '') === '9:16' ? '9:16' : '16:9';
$world = clean($in['world'] ?? 'Real world', 40);
$stylized = stripos($world, 'fantasy') !== false || stripos($world, 'stylized') !== false || stripos($world, 'animated') !== false;
$style = $stylized ? 'a polished, high-end stylized animated film still with rich color and cinematic lighting'
                   : 'a cinematic photograph from a high-end TV commercial: realistic, natural light, shallow depth of field, shot on a cinema camera';
$prompt = "One frame from a local TV commercial, as $style. Aspect ratio $aspect, composed for that frame.\n"
  . "Scene: $shot\n"
  . "Commercial: \"" . clean($c['title'] ?? '', 80) . "\" — " . clean($c['logline'] ?? '', 400) . "\n"
  . "Business: " . clean($in['business'] ?? '', 100) . " (" . clean($in['industry'] ?? '', 80) . ") in " . clean($in['market'] ?? '', 80) . ". Tone: " . clean($in['tone'] ?? '', 60) . ".\n"
  . ($note ? "The owner asked for this change: $note\n" : '')
  . "No text, letters, numbers, signs with words, logos or watermarks anywhere. Original characters only; no famous people, characters or brands.";
$payload = json_encode([
  'contents' => [['parts' => [['text' => $prompt]]]],
  'generationConfig' => ['responseModalities' => ['IMAGE'], 'imageConfig' => ['aspectRatio' => $aspect, 'imageSize' => '1K']],
]);
$ch = curl_init('https://generativelanguage.googleapis.com/v1beta/models/' . rawurlencode($model) . ':generateContent');
curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 110,
  CURLOPT_HTTPHEADER => ['content-type: application/json', 'x-goog-api-key: ' . $key], CURLOPT_POSTFIELDS => $payload]);
$res = curl_exec($ch); $status = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
if ($res === false || $status >= 400) fail(502, 'image_unavailable');
$data = json_decode($res, true); $img = null; $mime = 'image/png';
foreach (($data['candidates'][0]['content']['parts'] ?? []) as $p) {
  $blob = $p['inlineData'] ?? ($p['inline_data'] ?? null);
  if ($blob && !empty($blob['data'])) { $img = base64_decode($blob['data']); $mime = $blob['mimeType'] ?? ($blob['mime_type'] ?? $mime); }
}
if (!$img) fail(502, 'no_image');
$hits[] = $now; @file_put_contents($hourFile, implode(',', $hits)); @file_put_contents($dayFile, (string)($day + 1));
$dir = dirname(__DIR__) . '/storyboards';
if (!is_dir($dir)) @mkdir($dir, 0755, true);
$ext = strpos($mime, 'jpeg') !== false ? 'jpg' : (strpos($mime, 'webp') !== false ? 'webp' : 'png');
$name = 'kf-' . bin2hex(random_bytes(12)) . '.' . $ext;
if (@file_put_contents("$dir/$name", $img) === false) fail(500, 'save_failed');
echo json_encode(['url' => 'storyboards/' . $name]);
