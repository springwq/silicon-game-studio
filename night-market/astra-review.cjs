"use strict";

const {open, mkdtemp, writeFile, rm} = require("node:fs/promises");
const {execFile} = require("node:child_process");
const {promisify} = require("node:util");
const {tmpdir} = require("node:os");
const exec = promisify(execFile);
const {resolve, extname, join} = require("node:path");
const {parseJudgeResult, bindResult, isClipId, prompt} = require("./blind.js");

const ORIGIN = "https://api.openai.com";
const MODEL = "gpt-6.3-astra";
const MAX_BYTES = 15 * 1024 * 1024;
const FILE_ID = /^file-[A-Za-z0-9_-]{1,180}$/;
const flag = "--send-synthetic-only";

function checkShape(meta) {
  const duration = Number(meta?.format?.duration);
  const streams = meta?.streams || [];
  const video = streams.find(item => item.codec_type === "video");
  const audio = streams.find(item => item.codec_type === "audio");
  if (!Number.isFinite(duration) || duration < 17.5 || duration > 18.7 ||
      streams.length !== 2 || !video || !audio ||
      video.width !== 640 || video.height !== 400) {
    throw new Error("不是预期的盲片规格：请使用正式游戏导出的约 18 秒、640×400、带合成钟声的 MP4。");
  }
}

async function readClip(path) {
  const full = resolve(path);
  if (extname(full).toLowerCase() !== ".mp4") {
    throw new Error("此命令只接收官方示例支持的 MP4。若游戏导出 WebM，请保留盲片内容转为 MP4，或使用手动导入。");
  }
  const handle = await open(full, "r");
  try {
    const info = await handle.stat();
    if (!info.isFile() || info.size <= 16 || info.size > MAX_BYTES) {
      throw new Error("只接收不超过 15 MiB 的本地 MP4 文件。");
    }
    const clip = Buffer.alloc(info.size);
    const {bytesRead} = await handle.read(clip, 0, info.size, 0);
    if (bytesRead !== info.size || clip.toString("ascii", 4, 8) !== "ftyp") {
      throw new Error("文件不是完整 MP4。");
    }
    // Probe a private, seekable copy of exactly the bytes we will upload.
    const folder = await mkdtemp(join(tmpdir(), "night-market-probe-"));
    try {
      const privatePath = join(folder, "clip.mp4");
      await writeFile(privatePath, clip, {mode: 0o600, flag: "wx"});
      let result;
      try {
        result = await exec("ffprobe", ["-v", "error", "-protocol_whitelist", "file", "-f", "mov",
          "-show_entries", "format=duration:stream=codec_type,width,height",
          "-of", "json", "-i", privatePath], {timeout: 6000, maxBuffer: 16384});
      } catch (error) {
        if (error.code === "ENOENT") throw new Error("找不到 ffprobe。安装 FFmpeg 或改用手动导入；未上传。");
        throw new Error("MP4 无法解码或检查超时；未上传。");
      }
      checkShape(JSON.parse(result.stdout));
    } finally {
      await rm(folder, {recursive: true, force: true});
    }
    return clip;
  } finally {
    await handle.close();
  }
}

function reviewedResult(response) {
  if (response?.status !== "completed" || !Array.isArray(response.output) ||
      !(response.model === MODEL || (typeof response.model === "string" && response.model.startsWith(MODEL + "-")))) {
    throw new Error("Astra 没有返回完整判读。该局仍可练习或手动导入。");
  }
  const calls = new Set(response.output.filter(item => item.type === "video_read_call" &&
    item.execution === "server" && item.status === "completed" && typeof item.call_id === "string").map(item => item.call_id));
  const readSeconds = response.output.filter(item => item.type === "video_read_call_output" &&
    calls.has(item.call_id) && Array.isArray(item.output?.frames))
    .flatMap(item => item.output.frames.map(frame => frame.timestamp_seconds))
    .filter(second => Number.isFinite(second) && second >= 0 && second <= 18);
  if (!readSeconds.length) throw new Error("未收到可核对的 video_read 抽帧结果；不会判输。");
  const parts = response.output.filter(i => i.type === "message" && i.role === "assistant")
    .flatMap(i => Array.isArray(i.content) ? i.content : []);
  if (parts.some(part => part.type === "refusal")) throw new Error("Astra 无法判读该片；不会判输。");
  const result = parseJudgeResult(parts.filter(part => part.type === "output_text").map(part => part.text).join(""));
  if (result.evidence.some(entry => !readSeconds.some(t => Math.abs(t - entry.second) <= 1))) {
    throw new Error("判读引用了未取样的时间附近；未采用此结果，不会判输。");
  }
  return result;
}

async function judgeClip(bytes, {key, send, clipId, fetchImpl = fetch, warn = () => {}}) {
  if (send !== true || typeof key !== "string" || !key.trim()) {
    throw new Error("尚未显式启用发送或没有服务端 OPENAI_API_KEY；未发送。");
  }
  if (!isClipId(clipId)) throw new Error("缺少本局盲片 ID；未发送。");
  if (!Buffer.isBuffer(bytes) || bytes.length <= 16 || bytes.length > MAX_BYTES ||
      bytes.toString("ascii", 4, 8) !== "ftyp") throw new Error("无可用的合成 MP4；未发送。");
  async function request(path, opts, timeout) {
    let response;
    try {
      response = await fetchImpl(ORIGIN + path, {
        ...opts,
        headers: {Authorization: "Bearer " + key, ...opts.headers},
        redirect: "error",
        signal: AbortSignal.timeout(timeout)
      });
    } catch {
      throw new Error("OpenAI 请求超时或连接失败；未自动重试。");
    }
    if (!response.ok) throw new Error("OpenAI 请求失败 (HTTP " + response.status + ")；未自动重试。");
    try { return await response.json(); }
    catch { throw new Error("OpenAI 响应无法读取；未自动重试。"); }
  }
  const form = new FormData();
  form.set("purpose", "user_data");
  form.set("expires_after[anchor]", "created_at");
  form.set("expires_after[seconds]", "3600");
  form.set("file", new Blob([bytes], {type: "video/mp4"}), "night-market-blind.mp4");
  const uploaded = await request("/v1/files", {method: "POST", body: form}, 25000);
  if (typeof uploaded.id !== "string" || !FILE_ID.test(uploaded.id)) {
    throw new Error("未获得可用的文件引用；未发起判读，也未自动重试。");
  }
  try {
    const response = await request("/v1/responses", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({
        model: MODEL, store: false, max_tool_calls: 10, max_output_tokens: 2500,
        tools: [{type: "video_read", execution: "server"}],
        input: [{role: "user", content: [
          {type: "input_video_reference", execution: "server", file_id: uploaded.id},
          {type: "input_text", text: prompt}
        ]}]
      })
    }, 120000);
    return bindResult(reviewedResult(response), clipId);
  } finally {
    try {
      const deletion = await request("/v1/files/" + uploaded.id, {method: "DELETE"}, 10000);
      if (deletion?.deleted !== true) throw new Error("未确认删除");
    } catch {
      warn("未确认已删除临时文件；上传时设置了 1 小时过期。不自动重试。");
    }
  }
}

async function cli(argv) {
  const [path, mode, clipFlag, clipId] = argv;
  if (!path || !(mode === "--check" && argv.length === 2) &&
      !(mode === flag && argv.length === 4 && clipFlag === "--clip-id" && isClipId(clipId))) {
    throw new Error("用法：node night-market/astra-review.cjs <盲片.mp4> --check，或 " +
      flag + " --clip-id <本局盲片 ID>。--check 不上传；后者会发送这一个游戏盲片并可能产生 API 费用。绝不要使用真实设备录制文件。");
  }
  const bytes = await readClip(path);
  if (mode === "--check") {
    process.stderr.write("盲片规格通过本地检查；未上传或调用 API。\n");
    return;
  }
  const result = await judgeClip(bytes, {
    key: process.env.OPENAI_API_KEY, send: true, clipId, warn: message => process.stderr.write(message + "\n")
  });
  process.stderr.write("已通过 GPT-6.3 Astra Responses API 的 video_read 抽帧。网页导入仍按未认证的外部结果处理。\n");
  process.stdout.write(JSON.stringify(result) + "\n");
}

if (require.main === module) {
  cli(process.argv.slice(2)).catch(error => {
    process.stderr.write((error.code || error.name === "SyntaxError" ? "本地文件检查未通过；没有判读结果。" : error.message) + "\n");
    process.exitCode = 1;
  });
}
module.exports = {judgeClip, reviewedResult, readClip, checkShape};

