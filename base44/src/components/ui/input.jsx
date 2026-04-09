<!DOCTYPE html>
<html lang="en">
  <head>
    <script>self["MonacoEnvironment"] = (function (paths) {
          return {
            globalAPI: false,
            getWorkerUrl : function (moduleId, label) {
              var result =  paths[label];
              if (/^((http:)|(https:)|(file:)|(\/\/))/.test(result)) {
                var currentUrl = String(window.location);
                var currentOrigin = currentUrl.substr(0, currentUrl.length - window.location.hash.length - window.location.search.length - window.location.pathname.length);
                if (result.substring(0, currentOrigin.length) !== currentOrigin) {
                  var js = '/*' + label + '*/importScripts("' + result + '");';
                  var blob = new Blob([js], { type: 'application/javascript' });
                  return URL.createObjectURL(blob);
                }
              }
              return result;
            }
          };
        })({
  "editorWorkerService": "/monacoeditorwork/editor.worker.bundle.js",
  "typescript": "/monacoeditorwork/ts.worker.bundle.js",
  "json": "/monacoeditorwork/json.worker.bundle.js",
  "css": "/monacoeditorwork/css.worker.bundle.js",
  "html": "/monacoeditorwork/html.worker.bundle.js",
  "javascript": "/monacoeditorwork/ts.worker.bundle.js",
  "less": "/monacoeditorwork/css.worker.bundle.js",
  "scss": "/monacoeditorwork/css.worker.bundle.js",
  "handlebars": "/monacoeditorwork/html.worker.bundle.js",
  "razor": "/monacoeditorwork/html.worker.bundle.js"
});</script>

    <!-- Runtime config — must load before Vite injects module scripts into <head> -->
    <script src="/api/frontend-config.js"></script>

    <script src="https://cdn.tailwindcss.com"></script>
    <script>tailwind.config = { darkMode: 'class' }</script>
    <script src="https://accounts.google.com/gsi/client" async></script>
    <meta charset="utf-8" />
    <link rel="icon" href="/logo_v3.png" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />

    <meta name="theme-color" content="#000000" />
    <meta
      name="description"
      content="Build useful apps, fast with Base44."
    />

    <meta name="mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-status-bar-style" content="black">
    <meta name="apple-mobile-web-app-title" content="Base44">
    <link rel="apple-touch-icon" href="/logo_v3.png">
    <link rel="manifest" href="/manifest.json" />
    <title>Base44</title>

    <!-- Open Graph / Facebook -->
    <meta property="og:type" content="website" />
    <meta property="og:url" content="https://app.base44.com" />
    <meta property="og:title" content="Base44" />
    <meta property="og:site_name" content="Base44" />
    <meta property="og:description" content="Build useful apps, fast with Base44." />
    <meta property="og:image" content="https://app.base44.com/link_preview_v3.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="Base44 link preview" />

    <!-- Twitter -->
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:url" content="https://app.base44.com" />
    <meta name="twitter:title" content="Base44" />
    <meta name="twitter:description" content="Build useful apps, fast with Base44." />
    <meta name="twitter:image" content="https://app.base44.com/link_preview_v3.png" />
    <meta name="twitter:image:alt" content="Base44 link preview" />
    <script type="module" crossorigin src="/static/index-DJGTBeRg.js"></script>
    <link rel="modulepreload" crossorigin href="/static/vendor-ui-2B4kRTPD.js">
    <link rel="modulepreload" crossorigin href="/static/vendor-monaco-kUzn8ZZg.js">
    <link rel="modulepreload" crossorigin href="/static/vendor-utils-DxZHnZll.js">
    <link rel="modulepreload" crossorigin href="/static/vendor-data-DSK7EPtj.js">
    <link rel="stylesheet" crossorigin href="/static/vendor-monaco-Cdw5dZYH.css">
    <link rel="stylesheet" crossorigin href="/static/index-5hEzUMxe.css">
  </head>
  <body>
    <noscript>You need to enable JavaScript to run this app.</noscript>
    <div id="root"></div>
  </body>
</html>
