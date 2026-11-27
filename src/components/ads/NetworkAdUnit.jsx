import { useEffect, useRef } from "react";

// Injects an admin-configured Monetag/Adsterra tag. Scripts are only ever
// provided by an active, verified provider — never by visitors.
export default function NetworkAdUnit({ provider }) {
  const hostRef = useRef(null);
  const slug = provider?.slug || "";
  const config = provider?.scriptConfig || "";

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !config) return;

    host.innerHTML = "";

    const sourceMatch = config.match(/<script[^>]*src=["']([^"']+)["']/i);
    const source = sourceMatch
      ? sourceMatch[1]
      : /^(https?:)?\/\//i.test(config.trim())
        ? config.trim()
        : "";

    const script = document.createElement("script");
    script.async = true;
    script.setAttribute("data-lemak-network", slug);

    if (source) {
      script.src = source.startsWith("//") ? `https:${source}` : source;
    } else {
      script.textContent = config;
    }

    host.appendChild(script);

    return () => {
      host.innerHTML = "";
    };
  }, [slug, config]);

  if (!config) return null;

  return <div ref={hostRef} className="min-h-[60px] w-full" />;
}