/* Dedicated synthetic camera. Only the game renderer is sampled; no device, DOM or mic capture. */
(function (root) {
  "use strict";

  const DURATION = 18;
  const BELLS = Object.freeze([5, 11]);
  const IDS = Object.freeze(["01", "02", "03", "04", "05", "06"]);
  const PROMPT = [
    "你是《谁在装 NPC？》的盲审观察员。仅观察随请求提供的游戏盲片画面和游戏合成声，不使用任何其他信息。",
    "请用 video_read 检查片段，必要时反复抽帧；六只猫编号为 01 到 06，其中一只由人操控。根据能逐帧核对的动作选出最可疑的一只。",
    "只输出一个 JSON 对象，不要输出 Markdown：",
    '{"id":"01","evidence":[{"second":5.2,"reason":"写出该秒可直接观察到的动作和同期对照。"}]}',
    "上面的编号、秒数只是格式示例，不是线索。id 必须是两位字符串；evidence 写 1–3 项，second 是从片头起算的数字（0–18 秒，最多两位小数），reason 用中文写具体可见或可听证据，不超过 140 字。没有把握也不要编造，请如实说明证据弱。"
  ].join("\n");

  function keys(value, expected) {
    return value !== null && typeof value === "object" && !Array.isArray(value) &&
      Object.keys(value).length === expected.length &&
      expected.every(key => Object.prototype.hasOwnProperty.call(value, key));
  }

  function isClipId(id) {
    return typeof id === "string" && /^nm1-[0-9a-f]{32}$/.test(id);
  }

  function requireClipId(id) {
    if (!isClipId(id)) throw new Error("缺少当前盲片 ID；请先完成这局的盲片导出。");
    return id;
  }

  function makeClipId() {
    const octets = root.crypto.getRandomValues(new Uint8Array(16));
    return "nm1-" + Array.from(octets, value => value.toString(16).padStart(2, "0")).join("");
  }

  // The opaque local case ID is never sent to the model or encoded in the media.
  function promptFor(clipId) {
    requireClipId(clipId);
    return PROMPT;
  }

  function manualInstructions(clipId) {
    return '办完外部盲审后，在返回 JSON 的根对象手动加入 "clip_id":"' +
      requireClipId(clipId) + '" 再粘贴。只绑定同一盲片；不要把这个 ID 附到模型提示或视频。';
  }

  function decodeJSON(raw) {
    if (typeof raw !== "string" || raw.length > 3000) throw new Error("请输入不超过 3000 字符的 JSON。");
    let value;
    try { value = JSON.parse(raw.trim()); }
    catch { throw new Error("无法读取 JSON。请只粘贴结果对象，不要带 Markdown。"); }
    return value;
  }

  function validateJudgment(value) {
    if (!keys(value, ["id", "evidence"]) || !IDS.includes(value.id) ||
        !Array.isArray(value.evidence) || value.evidence.length < 1 || value.evidence.length > 3) {
      throw new Error("结果需要 01–06 的两位编号，以及 1–3 条证据。");
    }
    const used = new Set();
    const evidence = value.evidence.map(entry => {
      if (!keys(entry, ["second", "reason"]) || typeof entry.second !== "number" ||
          !Number.isFinite(entry.second) || entry.second < 0 || entry.second > DURATION ||
          Math.abs(entry.second * 100 - Math.round(entry.second * 100)) > 1e-8 ||
          used.has(entry.second) || typeof entry.reason !== "string") {
        throw new Error("证据秒数须在 0–18 秒内，最多两位小数，且不能重复。");
      }
      const reason = entry.reason.trim();
      if (!reason || Array.from(reason).length > 140 || /[\u0000-\u001f\u007f-\u009f]/u.test(reason)) {
        throw new Error("每条证据请写一行可核对的理由，最多 140 字。");
      }
      used.add(entry.second);
      return {second: entry.second === 0 ? 0 : entry.second, reason};
    }).sort((a, b) => a.second - b.second);
    return {id: value.id, evidence};
  }

  function parseJudgeResult(raw) {
    return validateJudgment(decodeJSON(raw));
  }

  function parseResult(raw, expectedClipId) {
    requireClipId(expectedClipId);
    const value = decodeJSON(raw);
    if (!keys(value, ["clip_id", "id", "evidence"]) || !isClipId(value.clip_id)) {
      throw new Error("外部结果需要这一盲片的 clip_id，且不能带来源声明等多余字段。");
    }
    if (value.clip_id !== expectedClipId) throw new Error("盲片 ID 不匹配：这不是当前这局的结果。");
    return {clip_id: expectedClipId, ...validateJudgment({id: value.id, evidence: value.evidence})};
  }

  // Server-side CLI only: attach the locally supplied case ID after the native tool completed.
  function bindResult(judgment, clipId) {
    return {clip_id: requireClipId(clipId), ...validateJudgment(judgment)};
  }

  const MIME_TYPES = Object.freeze([
    "video/mp4;codecs=avc1.42001f,mp4a.40.2",
    "video/mp4",
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm"
  ]);

  function supported() {
    return !!(root.document && typeof root.HTMLCanvasElement?.prototype.captureStream === "function" &&
      typeof root.MediaRecorder === "function" &&
      (root.AudioContext || root.webkitAudioContext) &&
      MIME_TYPES.some(type => root.MediaRecorder.isTypeSupported(type)));
  }

  function synthesizeBells(audio, dest, start) {
    for (const beat of BELLS) {
      const at = start + beat;
      [587.33, 880, 1318.51].forEach((hz, i) => {
        const tone = audio.createOscillator();
        const gain = audio.createGain();
        tone.type = "sine";
        tone.frequency.value = hz;
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(0.12 / (i + 1), at + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.77);
        tone.connect(gain).connect(dest);
        tone.start(at);
        tone.stop(at + 0.8);
      });
    }
  }

  async function exportClip(options) {
    if (!supported()) throw new Error("这个浏览器不能生成带声音的游戏盲片。请用桌面版 Chrome 或 Edge。");
    const {drawFrame, frames, width = 760, height = 440, duration = DURATION, onProgress, signal} = options || {};
    if (typeof drawFrame !== "function" || !Number.isInteger(width) || !Number.isInteger(height) ||
        width < 160 || height < 100 || width > 1920 || height > 1080 || duration !== DURATION ||
        (frames != null && (!Array.isArray(frames) || !frames.length))) {
      throw new Error("盲片只支持完整 18 秒的游戏场景。");
    }
    if (root.document.hidden || signal?.aborted) throw new Error("请在当前页面开始盲片导出。");
    const canvas = root.document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d", {alpha: false});
    if (!ctx) throw new Error("无法创建盲片画布。");
    ctx.imageSmoothingEnabled = false;
    const audio = new (root.AudioContext || root.webkitAudioContext)();
    let stream, recorder, dest, raf, blocked, abort;
    const draw = seconds => {
      ctx.save();
      try {
        if (frames) drawFrame(ctx, frames[Math.min(frames.length - 1, Math.floor(seconds / duration * frames.length))], seconds);
        else drawFrame(ctx, seconds);
      } finally { ctx.restore(); }
    };
    try {
      // Must be called directly from a user gesture, not after awaiting another action.
      await audio.resume();
      if (audio.state !== "running") throw new Error("没有开启合成声音。请直接点击导出。");
      if (root.document.hidden || signal?.aborted) throw new Error("盲片导出中断，请重试。");
      draw(0);
      stream = canvas.captureStream(24);
      dest = audio.createMediaStreamDestination();
      for (const track of dest.stream.getAudioTracks()) stream.addTrack(track);
      for (const mimeType of MIME_TYPES) {
        if (!root.MediaRecorder.isTypeSupported(mimeType)) continue;
        try {
          recorder = new root.MediaRecorder(stream, {mimeType, videoBitsPerSecond: 1750000, audioBitsPerSecond: 96000});
          break;
        } catch { /* Some platforms report support for combinations not available to this canvas. */ }
      }
      if (!recorder) throw new Error("浏览器没有可用的盲片编码器。");
      const blob = await new Promise((resolve, reject) => {
        const data = [];
        let finished = false;
        function fail(err) {
          if (finished) return;
          finished = true;
          reject(err);
        }
        abort = () => fail(new Error("盲片导出已取消，没有发送任何内容。"));
        blocked = () => { if (root.document.hidden) fail(new Error("请保持页面在前台，再次导出。")); };
        root.document.addEventListener("visibilitychange", blocked);
        signal?.addEventListener("abort", abort, {once: true});
        if (signal?.aborted) return abort();
        recorder.addEventListener("dataavailable", e => { if (e.data.size) data.push(e.data); });
        recorder.addEventListener("error", () => fail(new Error("编码器未完成盲片。请重试；未发出请求。")));
        recorder.addEventListener("stop", () => {
          if (finished) return;
          if (!data.length) return fail(new Error("盲片为空。请重试。"));
          finished = true;
          resolve(new Blob(data, {type: recorder.mimeType || data[0].type}));
        });
        try {
          recorder.start();
          const start = root.performance.now();
          synthesizeBells(audio, dest, audio.currentTime);
          const step = now => {
            if (finished) return;
            try {
              const seconds = Math.min(duration, Math.max(0, (now - start) / 1000));
              draw(seconds);
              if (onProgress) onProgress(seconds / duration);
              if (seconds < duration) raf = root.requestAnimationFrame(step);
              else recorder.stop();
            } catch (e) { fail(e); }
          };
          raf = root.requestAnimationFrame(step);
        } catch (e) { fail(e); }
      });
      const extension = blob.type.toLowerCase().includes("mp4") ? "mp4" : "webm";
      return {blob, mime: blob.type, filename: "night-market-blind." + extension};
    } finally {
      if (raf != null) root.cancelAnimationFrame(raf);
      if (blocked) root.document.removeEventListener("visibilitychange", blocked);
      if (abort) signal?.removeEventListener("abort", abort);
      if (recorder && recorder.state !== "inactive") {
        try { recorder.stop(); } catch { /* handle cleanup only */ }
      }
      stream?.getTracks().forEach(track => track.stop());
      dest?.stream.getTracks().forEach(track => track.stop());
      await audio.close().catch(() => {});
    }
  }

  function downloadClip(clip) {
    const url = root.URL.createObjectURL(clip.blob);
    const a = root.document.createElement("a");
    a.href = url;
    a.download = clip.filename;
    root.document.body.append(a);
    a.click();
    a.remove();
    root.setTimeout(() => root.URL.revokeObjectURL(url), 60000);
  }

  const api = Object.freeze({prompt: PROMPT, duration: DURATION, exportClip, downloadClip,
    makeClipId, isClipId, promptFor, manualInstructions, parseResult, supported});
  if (typeof module === "object" && module.exports) module.exports = {...api, parseJudgeResult, bindResult};
  else root.NightMarketBlind = api;
})(typeof globalThis !== "undefined" ? globalThis : window);

