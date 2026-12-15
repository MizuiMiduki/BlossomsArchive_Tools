<?php
declare(strict_types=1);

header('Content-Type: text/plain; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    http_response_code(405);
    echo 'Method Not Allowed';
    exit;
}

$rawUrl = isset($_GET['url']) && is_string($_GET['url']) ? trim($_GET['url']) : '';
if ($rawUrl === '' || strlen($rawUrl) > 2048) {
    http_response_code(400);
    echo 'Invalid URL';
    exit;
}

function isSafePublicUrl(string $url): ?string
{
    $parts = parse_url($url);
    if (!is_array($parts)) {
        return null;
    }
    $scheme = strtolower($parts['scheme'] ?? '');
    if ($scheme !== 'http' && $scheme !== 'https') {
        return null;
    }
    if (isset($parts['user']) || isset($parts['pass'])) {
        return null;
    }
    $host = strtolower($parts['host'] ?? '');
    if ($host === '' || $host === 'localhost' || str_ends_with($host, '.local') || str_ends_with($host, '.internal')) {
        return null;
    }

    if (filter_var($host, FILTER_VALIDATE_IP)) {
        if (!filter_var($host, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) {
            return null;
        }
        return $url;
    }

    $ips = @gethostbynamel($host);
    if (!is_array($ips) || count($ips) === 0) {
        return null;
    }
    foreach ($ips as $ip) {
        if (!filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) {
            return null;
        }
    }
    return $url;
}

function fetchSafeFeedBody(string $targetUrl): array
{
    $currentUrl = $targetUrl;
    $maxRedirects = 3;
    $maxBytes = 2 * 1024 * 1024; // 2MB

    for ($hop = 0; $hop <= $maxRedirects; $hop++) {
        if (isSafePublicUrl($currentUrl) === null) {
            return ['status' => 403, 'body' => 'Blocked unsafe target URL'];
        }

        $ch = curl_init($currentUrl);
        if ($ch === false) {
            return ['status' => 500, 'body' => 'Failed to initialize request'];
        }

        $body = '';
        $overflow = false;
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => false,
            CURLOPT_FOLLOWLOCATION => false,
            CURLOPT_HEADER => true,
            CURLOPT_CONNECTTIMEOUT => 6,
            CURLOPT_TIMEOUT => 12,
            CURLOPT_USERAGENT => 'BlossomsArchive-RSSChecker/1.0 (+https://tools.blossomsarchive.com/rss-checker/)',
            CURLOPT_HTTPHEADER => [
                'Accept: application/rss+xml, application/atom+xml, application/xml, text/xml, application/feed+json, application/json;q=0.9, text/html;q=0.5',
            ],
            CURLOPT_WRITEFUNCTION => static function ($ch, string $chunk) use (&$body, &$overflow, $maxBytes): int {
                if (strlen($body) + strlen($chunk) > $maxBytes) {
                    $overflow = true;
                    return 0;
                }
                $body .= $chunk;
                return strlen($chunk);
            },
        ]);

        $ok = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $headerSize = (int) curl_getinfo($ch, CURLINFO_HEADER_SIZE);
        curl_close($ch);

        if ($overflow) {
            return ['status' => 413, 'body' => 'Feed too large'];
        }
        if ($ok === false && $body === '') {
            return ['status' => 502, 'body' => 'Upstream fetch failed'];
        }

        $headersRaw = substr($body, 0, $headerSize);
        $payload = substr($body, $headerSize);

        if ($status >= 300 && $status < 400) {
            if (preg_match('/^Location:\s*(.+)$/im', $headersRaw, $m)) {
                $nextRaw = trim($m[1]);
                if (str_starts_with($nextRaw, '/')) {
                    $p = parse_url($currentUrl);
                    $portPart = isset($p['port']) ? ':' . $p['port'] : '';
                    $nextRaw = ($p['scheme'] ?? 'https') . '://' . ($p['host'] ?? '') . $portPart . $nextRaw;
                }
                $currentUrl = $nextRaw;
                continue;
            }
        }

        return ['status' => $status > 0 ? $status : 502, 'body' => $payload];
    }

    return ['status' => 508, 'body' => 'Too many redirects'];
}

if (isSafePublicUrl($rawUrl) === null) {
    http_response_code(403);
    echo 'Forbidden URL';
    exit;
}

$result = fetchSafeFeedBody($rawUrl);
http_response_code($result['status']);
echo $result['body'];
