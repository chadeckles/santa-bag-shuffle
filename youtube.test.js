import test from "node:test";
import assert from "node:assert/strict";
import { youtubeVideoId, randomStopDelay } from "./youtube.js";

test("accepts supported YouTube video links and rejects other links", () => {
  for (const url of [
    "https://www.youtube.com/watch?v=a_YN0YWNM-w",
    "https://youtu.be/a_YN0YWNM-w?t=12",
    "https://m.youtube.com/shorts/a_YN0YWNM-w",
    "https://www.youtube.com/embed/a_YN0YWNM-w"
  ]) assert.equal(youtubeVideoId(url), "a_YN0YWNM-w");
  for (const url of ["https://youtube.com/playlist?list=PL123", "https://youtube.com.evil.example/watch?v=a_YN0YWNM-w", "http://youtube.com/watch?v=a_YN0YWNM-w", "bad"]) {
    assert.throws(() => youtubeVideoId(url), /YouTube video link|link to a YouTube video/);
  }
});

test("random stop is between 8 and 20 seconds", () => {
  assert.equal(randomStopDelay(() => 0), 8000);
  assert.equal(randomStopDelay(() => 0.999999), 20000);
});
