<?php
/*
 * Made to Air — exclusivity registry.
 * When a guest creates their spot, the app sends the concept and market here. It is saved to
 * mta-claims.jsonl, one folder above public_html (not downloadable). write.php reads that file
 * so the AI never writes the same idea for another business in that market.
 *
 * Before launch: only accept claims for paid orders (e.g. from the payment webhook), so a
 * stranger can't "claim" ideas without buying.
 */
header('Content-Type: application/json');
header('Cache-Control: no-store');
function fail($code, $msg) { http_response_code($code); echo json_encode(['error' => $msg]); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail(405, 'post_only');
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin && parse_url($origin, PHP_URL_HOST) !== preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? '')) fail(403, 'origin');

// 20 claims per visitor per day
$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$day = sys_get_temp_dir() . '/mta_claim_' . md5($ip) . '_' . date('Ymd');
$n = file_exists($day) ? (int)file_get_contents($day) : 0;
if ($n >= 20) fail(429, 'daily_limit');
@file_put_contents($day, (string)($n + 1));

$b = json_decode(file_get_contents('php://input'), true);
if (!is_array($b)) fail(400, 'bad_json');
function clean($v, $max) { return mb_substr(trim(preg_replace('/\s+/', ' ', strip_tags((string)$v))), 0, $max); }
function marketKey($m) { $m = trim(strtolower(explode(',', (string)$m)[0])); $m = preg_replace('/\s+[a-z]{2}\.?$/', '', $m); return preg_replace('/[^a-z0-9]/', '', $m); }
$market = clean($b['market'] ?? '', 80); $title = clean($b['title'] ?? '', 80); $log = clean($b['logline'] ?? '', 500);
$order = clean($b['order'] ?? '', 40); $industry = clean($b['industry'] ?? '', 80);
if (!marketKey($market) || !$title) fail(400, 'missing');

$line = json_encode(['m' => marketKey($market), 'market' => $market, 'title' => $title, 'logline' => $log, 'industry' => $industry, 'order' => $order, 'at' => date('c')]) . "\n";
$file = dirname(__DIR__, 2) . '/mta-claims.jsonl';
if (@file_put_contents($file, $line, FILE_APPEND | LOCK_EX) === false) fail(500, 'save_failed');
echo json_encode(['ok' => true]);
