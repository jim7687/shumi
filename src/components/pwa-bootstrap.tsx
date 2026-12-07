import { BASE_PATH } from "@/lib/paths";

/**
 * Inline head script so Chrome's beforeinstallprompt is captured before React
 * hydrates (it can fire as soon as the service worker is ready).
 */
export function PwaBootstrap() {
  const production = process.env.NODE_ENV === "production";
  const script = `
(function () {
  var BASE = ${JSON.stringify(BASE_PATH)};
  var w = window;
  w.__shumiEarlyInstall = w.__shumiEarlyInstall || null;
  if (!w.__shumiEarlyInstallBound) {
    w.__shumiEarlyInstallBound = true;
    w.addEventListener("beforeinstallprompt", function (event) {
      event.preventDefault();
      w.__shumiEarlyInstall = event;
      w.dispatchEvent(new Event("shumi-install-ready"));
    });
    w.addEventListener("appinstalled", function () {
      w.__shumiEarlyInstall = null;
      w.dispatchEvent(new Event("shumi-install-ready"));
    });
  }
  if (${production ? "true" : "false"} && "serviceWorker" in navigator && !w.__shumiSwQueued) {
    w.__shumiSwQueued = true;
    var sw = (BASE || "") + "/sw.js";
    var scope = BASE ? BASE + "/" : "/";
    navigator.serviceWorker.register(sw, { scope: scope }).catch(function () {});
  }
})();
`;

  return (
    <script
      id="shumi-pwa-bootstrap"
      dangerouslySetInnerHTML={{ __html: script }}
    />
  );
}
