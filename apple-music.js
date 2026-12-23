let sdkPromise;

export function loadMusicKit() {
  if (window.MusicKit) return Promise.resolve(window.MusicKit);
  if (!sdkPromise) {
    sdkPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      const timeout = setTimeout(() => fail(new Error("MusicKit did not load. Check your connection and try again.")), 15000);
      function cleanup() {
        clearTimeout(timeout);
        document.removeEventListener("musickitloaded", loaded);
      }
      function loaded() {
        cleanup();
        resolve(window.MusicKit);
      }
      function fail(error) {
        cleanup();
        script.remove();
        sdkPromise = undefined;
        reject(error);
      }
      document.addEventListener("musickitloaded", loaded, { once: true });
      script.onerror = () => fail(new Error("Could not load MusicKit. Check your connection and try again."));
      script.src = "https://js-cdn.music.apple.com/musickit/v3/musickit.js";
      document.head.append(script);
    });
  }
  return sdkPromise;
}

export function validatePlaylistUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("Enter a valid Apple Music playlist link.");
  }
  if (url.protocol !== "https:" || url.hostname !== "music.apple.com" || !url.pathname.includes("/playlist/")) {
    throw new Error("Enter a shareable https://music.apple.com playlist link.");
  }
  return url.href;
}

export async function connectAppleMusic(sdk, token, url) {
  if (!token.trim()) throw new Error("Enter your signed MusicKit developer token.");
  const playlist = validatePlaylistUrl(url);
  await sdk.configure({ developerToken: token.trim(), app: { name: "Santa Bag Shuffle", build: "1.0" } });
  const music = sdk.getInstance();
  await music.authorize();
  await music.setQueue({ url: playlist });
  return music;
}
