<?php
/*
 * Made to Air — orders page (view only; nothing here holds up a spot). Lists saved projects and orders, with each guest's answers, script,
 * shot list and uploaded footage. Password: define('MTA_ADMIN_PASS', '...') in mta-secret.php.
 */
$root = dirname(__DIR__);
if (file_exists("$root/mta-secret.php")) require_once "$root/mta-secret.php";
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');
if (!defined('MTA_ADMIN_PASS') || strlen(MTA_ADMIN_PASS) < 10) { http_response_code(503); exit('Set MTA_ADMIN_PASS (10+ characters) in mta-secret.php first.'); }
session_set_cookie_params(['httponly' => true, 'secure' => !empty($_SERVER['HTTPS']), 'samesite' => 'Strict']);
session_start();
if (isset($_POST['pass'])) {
  usleep(400000);
  if (hash_equals(MTA_ADMIN_PASS, (string)$_POST['pass'])) { session_regenerate_id(true); $_SESSION['mta_admin'] = 1; header('Location: admin.php'); exit; }
  $bad = true;
}
if (isset($_GET['logout'])) { session_destroy(); header('Location: admin.php'); exit; }
function h($s) { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }
if (empty($_SESSION['mta_admin'])) { ?>
<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Producer</title>
<style>body{font:16px system-ui,sans-serif;background:#1B1A16;color:#FBF8F1;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0}form{display:flex;flex-direction:column;gap:12px;width:280px}input,button{font-size:16px;padding:12px;border-radius:10px;border:0}button{background:#F2B33D;font-weight:700}</style>
<form method="post"><b>Made to Air · Producer</b><?= !empty($bad) ? '<span>Wrong password.</span>' : '' ?><input type="password" name="pass" placeholder="Password" autofocus><button>Sign in</button></form>
<?php exit; }

$saves = "$root/mta-saves"; $ups = "$root/mta-uploads";
// download a file
if (isset($_GET['t'], $_GET['f'])) {
  $t = preg_replace('/[^a-f0-9]/', '', $_GET['t']); $fn = basename((string)$_GET['f']);
  $p = "$ups/$t/$fn";
  if (!$t || !is_file($p)) { http_response_code(404); exit('Not found'); }
  header('Content-Type: application/octet-stream');
  header('Content-Disposition: attachment; filename="' . preg_replace('/[^A-Za-z0-9._-]/', '', $fn) . '"');
  header('Content-Length: ' . filesize($p)); readfile($p); exit;
}
$list = [];
foreach (glob("$saves/*.json") ?: [] as $p) {
  $r = json_decode((string)file_get_contents($p), true); if (!is_array($r)) continue;
  $r['token'] = basename($p, '.json'); $list[] = $r;
}
usort($list, function ($a, $b) {
  $oa = !empty($a['state']['order']); $ob = !empty($b['state']['order']);
  if ($oa !== $ob) return $ob <=> $oa;
  return strcmp($b['updated'] ?? '', $a['updated'] ?? '');
});
$one = isset($_GET['t']) ? preg_replace('/[^a-f0-9]/', '', $_GET['t']) : '';
?>
<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Producer · Made to Air</title>
<style>
body{font:15px/1.45 system-ui,sans-serif;background:#F6F2E8;color:#1B1A16;margin:0;padding:16px;max-width:900px;margin:auto}
a{color:#8A5A00}.card{background:#fff;border-radius:12px;padding:14px;margin:10px 0;border:1px solid #E6DFCF}
.tag{font:11px ui-monospace,monospace;letter-spacing:.06em;background:#1B1A16;color:#F2B33D;border-radius:4px;padding:2px 6px}
.tag.paid{background:#2C9A52;color:#fff}pre{white-space:pre-wrap;background:#F6F2E8;padding:10px;border-radius:8px;font-size:13px}
.small{color:#6B6455;font-size:13px}h1{font-size:22px}h2{font-size:17px;margin:18px 0 6px}
</style>
<p><a href="admin.php">All projects</a> · <a href="admin.php?logout=1">Sign out</a></p>
<?php if (!$one) { ?>
<h1>Projects (<?= count($list) ?>)</h1>
<?php foreach ($list as $r) { $s = $r['state'] ?? []; $o = $s['order'] ?? null; $n = count(glob("$ups/{$r['token']}/*") ?: []); ?>
<div class="card"><a href="admin.php?t=<?= h($r['token']) ?>"><b><?= h($s['business'] ?? '(no name)') ?></b></a>
<?= $o ? ' <span class="tag paid">ORDER ' . h($o['id'] ?? '') . (!empty($o['test']) ? ' · TEST' : '') . '</span>' : ' <span class="tag">IN PROGRESS · ' . h(strtoupper($s['step'] ?? '')) . '</span>' ?>
<div class="small"><?= h($r['email'] ?? '') ?> · <?= h($s['market'] ?? '') ?> · <?= h(($s['route'] ?? '') . ' / ' . ($s['pkg'] ?? '')) ?> · <?= $n ?> file<?= $n === 1 ? '' : 's' ?> · updated <?= h(substr($r['updated'] ?? '', 0, 16)) ?></div></div>
<?php } } else {
  $r = null; foreach ($list as $x) if ($x['token'] === $one) $r = $x;
  if (!$r) { echo '<p>Not found.</p>'; exit; }
  $s = $r['state'] ?? []; $o = $s['order'] ?? null;
  $title = ''; $log = '';
  // chosen concept and script
  $pick = $s['route'] === 'premiere' ? ($s['idea'] ?? '') : ($s['story'] ?? '');
  $scripts = $s['aiScripts'] ?? []; $key = ''; foreach ($scripts as $k => $v) { if ($k === $pick || $key === '') $key = $k; }
  $sc = $s['scriptText'] ?? ''; $sc15 = $s['scriptText15'] ?? '';
  if (!$sc && $key && isset($scripts[$key][$s['script'] ?? 0])) { $sc = $scripts[$key][$s['script'] ?? 0][1] ?? ''; $sc15 = $scripts[$key][$s['script'] ?? 0][2] ?? ''; }
  $shots = ($key && isset($s['aiShots'][$key])) ? $s['aiShots'][$key] : [];
?>
<h1><?= h($s['business'] ?? '') ?></h1>
<p><?= $o ? '<span class="tag paid">ORDER ' . h($o['id'] ?? '') . (!empty($o['test']) ? ' · TEST' : '') . '</span> ' . h($o['pkg'] ?? '') . ' · $' . h($o['total'] ?? '') . ' · ' . h(implode(', ', $o['versions'] ?? [])) . (!empty($o['lang']) ? ' · lang ' . h($o['lang']) : '') : '<span class="tag">IN PROGRESS</span>' ?></p>
<div class="card"><b>Email:</b> <a href="mailto:<?= h($r['email'] ?? '') ?>"><?= h($r['email'] ?? '') ?></a><br>
<b>Does:</b> <?= h($s['industry'] ?? '') ?> · <b>Town:</b> <?= h($s['market'] ?? '') ?> · <b>Runs on:</b> <?= h($s['runs'] ?? '') ?><?= !empty($s['addOther']) ? ' + other format' : '' ?><br>
<b>Goal:</b> <?= h($s['goal'] ?? '') ?> · <b>Audience:</b> <?= h(implode(', ', (array)($s['audience'] ?? []))) ?><br>
<b>Message:</b> <?= h($s['message'] ?? '') ?><br><b>Call to action:</b> <?= h(($s['action'] ?? '') . ' · ' . ($s['ctaDetail'] ?? '')) ?><br>
<b>Music:</b> <?= h($s['music'] ?? '') ?> · <b>Voice:</b> <?= h($s['voice'] ?? '') ?> · <b>Release signed:</b> <?= !empty($s['releaseChecked']) ? h(($s['releaseName'] ?? '') . ' ' . ($s['releaseDate'] ?? '')) : 'no' ?></div>
<h2>Concept</h2><div class="card"><b><?= h($key) ?></b></div>
<h2>Script :30</h2><pre><?= h($sc) ?></pre><h2>Script :15</h2><pre><?= h($sc15) ?></pre>
<?php if ($shots) { ?><h2>Shot plan</h2><div class="card"><?php foreach ($shots as $i => $f) echo ($i + 1) . '. [' . h(strtoupper($f['by'] ?? '')) . '] ' . h($f['shot'] ?? '') . '<br>'; ?></div><?php } ?>
<h2>Uploaded files</h2><div class="card">
<?php $fs = glob("$ups/$one/*") ?: []; if (!$fs) echo '<span class="small">None yet.</span>';
foreach ($fs as $p) { $fn = basename($p); echo '<a href="admin.php?t=' . h($one) . '&f=' . rawurlencode($fn) . '">' . h($fn) . '</a> <span class="small">' . round(filesize($p) / 1048576, 1) . ' MB · ' . date('M j g:ia', filemtime($p)) . '</span><br>'; } ?>
</div>
<p class="small">Missing files? Some may still be on the customer's phone if they filmed before saving. Their link: <?= h('https://' . $_SERVER['HTTP_HOST'] . '/?resume=' . $one) ?> (don't share it).</p>
<?php } ?>
