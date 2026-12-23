export function youtubeVideoId(value) {
  let url;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error("Enter a valid YouTube video link.");
  }
  if (url.protocol !== "https:") throw new Error("Enter a valid YouTube video link.");
  const host = url.hostname.toLowerCase();
  let id;
  if (host === "youtu.be") id = url.pathname.slice(1).split("/")[0];
  else if (["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com"].includes(host)) {
    if (url.pathname === "/watch") id = url.searchParams.get("v");
    else if (url.pathname.startsWith("/shorts/") || url.pathname.startsWith("/embed/")) id = url.pathname.split("/")[2];
  }
  if (!id || !/^[a-zA-Z0-9_-]{11}$/.test(id)) throw new Error("Enter a link to a YouTube video, not a playlist.");
  return id;
}

export function randomStopDelay(random = Math.random) {
  return 8000 + Math.floor(random() * 12001);
}

let apiPromise;
export function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    const previous = window.onYouTubeIframeAPIReady;
    const timer = setTimeout(() => fail("YouTube took too long to load. Check your connection and retry."), 15000);
    function fail(message) {
      clearTimeout(timer);
      window.onYouTubeIframeAPIReady = previous;
      script.remove();
      apiPromise = undefined;
      reject(new Error(message));
    }
    window.onYouTubeIframeAPIReady = () => {
      clearTimeout(timer);
      window.onYouTubeIframeAPIReady = previous;
      if (previous) previous();
      if (window.YT?.Player) resolve(window.YT);
      else {
        apiPromise = undefined;
        reject(new Error("YouTube did not initialize. Please retry."));
      }
    };
    script.onerror = () => fail("Could not load YouTube. Check your connection and retry.");
    script.src = "https://www.youtube.com/iframe_api";
    document.head.append(script);
  });
  return apiPromise;
}
