"use strict";

const {test} = require("node:test");
const assert = require("node:assert/strict");
const {parseResult, parseJudgeResult, prompt, promptFor, makeClipId, isClipId} = require("./blind.js");
const {judgeClip, reviewedResult, checkShape} = require("./astra-review.cjs");

const answer = JSON.stringify({id: "03", evidence: [
  {second: 11.25, reason: "敲钟后仍穿过摊前。"},
  {second: 5, reason: "其余猫暂停时继续向右。"}
]});
const uploaded = {id: "file-unit42"};
const clipId = "nm1-" + "a".repeat(32);
const otherId = "nm1-" + "b".repeat(32);
const boundAnswer = JSON.stringify({clip_id:clipId,...JSON.parse(answer)});
const clip = Buffer.alloc(80);
clip.write("ftyp", 4);

function complete(override = {}) {
  return {
    model: "gpt-6.3-astra", status: "completed",
    output: [
      {type: "video_read_call", execution: "server", status: "completed", call_id: "capture1"},
      {type: "video_read_call_output", call_id: "capture1", output: {
        frames: [{timestamp_seconds: 4.75}, {timestamp_seconds: 11.5}]
      }},
      {type: "message", role: "assistant", content: [{type: "output_text", text: answer}]}
    ],
    ...override
  };
}
function response(data, status = 200) {
  return new Response(JSON.stringify(data), {status});
}
function mock(...rows) {
  const calls = [];
  return {calls, fetchImpl: async (url, opts) => {
    const next = rows[calls.length];
    calls.push({url, opts});
    assert.ok(next, "unexpected extra API request");
    return next;
  }};
}
function setup(...rows) {
  const m = mock(...rows);
  return {...m, run: (more = {}) => judgeClip(clip, {key: "sentinel-placeholder-not-real", send: true, clipId, fetchImpl: m.fetchImpl, ...more})};
}

test("exact ID/schema/seconds, canonical evidence order, invalid input refused", () => {
  assert.deepEqual(parseJudgeResult(answer), {id: "03", evidence: [
    {second: 5, reason: "其余猫暂停时继续向右。"},
    {second: 11.25, reason: "敲钟后仍穿过摊前。"}
  ]});
  for (const value of [
    "",
    answer.replace('"03"', "3"),
    answer.replace('"03"', '"07"'),
    answer.replace("11.25", "19"),
    answer.replace("11.25", "11.257"),
    answer.replace("11.25", "5"),
    answer.replace("11.25", "-1"),
    answer.replace('"reason":', '"player_id":"03","reason":'),
    answer.replace("敲钟后仍穿过摊前。", " "),
    answer.replace("敲钟后仍穿过摊前。", "猫".repeat(141)),
    '~~~json\n' + answer + '\n~~~'
  ]) assert.throws(() => parseJudgeResult(value));
});

test("imports are bound to the exact current clip and cannot self-assert API provenance", () => {
  const ids = Array.from({length:20}, () => makeClipId());
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every(isClipId));
  assert.equal(promptFor(clipId), promptFor(otherId));
  assert.ok(!promptFor(clipId).includes(clipId));
  assert.equal(parseResult(boundAnswer, clipId).clip_id, clipId);
  assert.throws(() => parseResult(boundAnswer, otherId), /不匹配/);
  assert.throws(() => parseResult(answer, clipId), /clip_id/);
  assert.throws(() => parseResult(JSON.stringify({...JSON.parse(boundAnswer),source:"api-verified"}), clipId), /多余/);
});

test("preflight metadata expects 640×400 and game audio", () => {
  const baseline = {format:{duration:"18.012"},streams:[{codec_type:"video",width:640,height:400},{codec_type:"audio"}]};
  assert.doesNotThrow(() => checkShape(baseline));
  assert.throws(() => checkShape({...baseline,streams:baseline.streams.slice(0,1)}));
  assert.throws(() => checkShape({...baseline,streams:[{codec_type:"video",width:1280,height:720},{codec_type:"audio"}]}));
  assert.throws(() => checkShape({...baseline,format:{duration:"3"}}));
});

test("no enable or no key makes zero requests", async () => {
  const m = setup();
  await assert.rejects(() => m.run({send:false}), /未发送/);
  await assert.rejects(() => m.run({key:""}), /未发送/);
  await assert.rejects(() => m.run({clipId:"missing"}), /未发送/);
  assert.equal(m.calls.length, 0);
});

test("only the blind file, hosted tool, and the fixed prompt go to OpenAI", async () => {
  const m = setup(response(uploaded), response(complete()), response({deleted:true}));
  assert.deepEqual(await m.run(), parseResult(boundAnswer, clipId));
  assert.deepEqual(m.calls.map(c => [c.opts.method, c.url]), [
    ["POST","https://api.openai.com/v1/files"],
    ["POST","https://api.openai.com/v1/responses"],
    ["DELETE","https://api.openai.com/v1/files/file-unit42"]
  ]);
  assert.equal(m.calls.every(c => c.opts.redirect === "error"), true);
  const upload = m.calls[0].opts.body;
  assert.deepEqual(Array.from(upload.keys()), ["purpose","expires_after[anchor]","expires_after[seconds]","file"]);
  assert.equal(upload.get("file").name, "night-market-blind.mp4");
  assert.equal(upload.get("file").type, "video/mp4");
  assert.deepEqual(Buffer.from(await upload.get("file").arrayBuffer()), clip);
  const body = JSON.parse(m.calls[1].opts.body);
  assert.equal(body.model, "gpt-6.3-astra");
  assert.equal(body.store, false);
  assert.deepEqual(body.tools, [{type:"video_read",execution:"server"}]);
  assert.deepEqual(body.input, [{role:"user",content:[
    {type:"input_video_reference",execution:"server",file_id:uploaded.id},
    {type:"input_text",text:prompt}
  ]}]);
  assert.ok(!JSON.stringify(body).includes(clipId));
  assert.ok(body.max_tool_calls > 0 && body.max_tool_calls <= 10);
  assert.equal(m.calls[2].opts.body, undefined);
});

test("429 on upload or judge never retries, only cleans up once after a successful upload", async () => {
  const upload429 = setup(response({error:"test"}, 429));
  await assert.rejects(() => upload429.run(), /429.*未自动重试/);
  assert.equal(upload429.calls.length, 1);
  const judge429 = setup(response(uploaded), response({error:"test"}, 429), response({deleted:true}));
  await assert.rejects(() => judge429.run(), /429.*未自动重试/);
  assert.deepEqual(judge429.calls.map(x => x.opts.method), ["POST","POST","DELETE"]);
});

test("non-JSON response or output does not return a result or retry the judge", async () => {
  const bodyFailure = setup(response(uploaded), new Response("not-json"), response({deleted:true}));
  await assert.rejects(() => bodyFailure.run(), /响应无法读取/);
  assert.equal(bodyFailure.calls.length, 3);
  const c = complete();
  c.output[2].content[0].text = "non-JSON model text";
  const outputFailure = setup(response(uploaded), response(c), response({deleted:true}));
  await assert.rejects(() => outputFailure.run(), /无法读取 JSON/);
  assert.equal(outputFailure.calls.length, 3);
});

test("no video-read evidence, ungrounded seconds or refusal never becomes a result", () => {
  const noVideo = complete();
  noVideo.output.shift();
  assert.throws(() => reviewedResult(noVideo), /未收到/);
  const noTimestamp = complete();
  noTimestamp.output[1].output.frames = [{timestamp_seconds:1}];
  assert.throws(() => reviewedResult(noTimestamp), /未取样/);
  const refused = complete();
  refused.output[2].content[0] = {type:"refusal",refusal:"declined"};
  assert.throws(() => reviewedResult(refused), /不会判输/);
});

test("cleanup error warns without retrying or erasing a valid result", async () => {
  const m = setup(response(uploaded), response(complete()), response({error:"test"}, 409));
  const messages = [];
  assert.deepEqual(await m.run({warn:x => messages.push(x)}), parseResult(boundAnswer, clipId));
  assert.equal(m.calls.length, 3);
  assert.match(messages[0], /1 小时过期/);
});

test("timeout and offline errors do not retry or return a verdict", async () => {
  for (const failure of [new DOMException("timeout", "TimeoutError"), new TypeError("offline")]) {
    const calls = [];
    const fetchImpl = async (url, opts) => {
      calls.push(opts.method);
      if (calls.length === 1) return response(uploaded);
      if (calls.length === 2) throw failure;
      if (calls.length === 3 && opts.method === "DELETE") return response({deleted:true});
      assert.fail("unexpected retry");
    };
    await assert.rejects(() => judgeClip(clip, {key:"mock-only",send:true,clipId,fetchImpl}), /超时或连接失败.*未自动重试/);
    assert.deepEqual(calls, ["POST","POST","DELETE"]);
  }
});
