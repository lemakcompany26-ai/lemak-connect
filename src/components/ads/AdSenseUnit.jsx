import { useEffect, useRef } from "react";

const SCRIPT_ID = "lemak-adsense-script";

export default function AdSenseUnit({ clientId, adUnitId }) {
  const pushed = useRef(false);

  useEffect(() => {
    if (!clientId || !adUnitId) return;

    if (!document.getElementById(SCRIPT_ID)) {
      const script = document.createElement("script");
      script.id = SCRIPT_ID;
      script.async = true;
      script.crossOrigin = "anonymous";
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(clientId)}`;
      document.head.appendChild(script);
    }

    if (pushed.current) return;
    pushed.current = true;

    try {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
    } catch {
      // AdSense not ready — the slot simply stays empty.
    }
  }, [clientId, adUnitId]);

  if (!clientId || !adUnitId) return null;

  return (
    <ins
      className="adsbygoogle block w-full"
      style={{ display: "block" }}
      data-ad-client={clientId}
      data-ad-slot={adUnitId}
      data-full-width-responsive="true"
    />
  );
}