// app.js를 가짜 DOM에 올려서 캔버스 동작을 확인하는 테스트
// 실행: node --test tests/app.test.js
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const test = require("node:test");
const assert = require("node:assert/strict");

const code = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");

function makeElement(id, tag) {
  return {
    id,
    tagName: (tag || "div").toUpperCase(),
    listeners: {},
    style: { backgroundColor: "" },
    innerText: "",
    value: "",
    files: [],
    width: 0,
    height: 0,
    addEventListener(type, fn) {
      (this.listeners[type] = this.listeners[type] || []).push(fn);
    },
    dispatch(type, event) {
      const list = this.listeners[type] || [];
      const e = Object.assign({ target: this, preventDefault() {} }, event);
      list.forEach((fn) => fn(e));
    },
    getBoundingClientRect() {
      return this.rect || { left: 0, top: 0, width: this.width, height: this.height };
    },
  };
}

function createCtx(canvas) {
  const ops = [];
  const ctx = {
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    lineCap: "butt",
    lineJoin: "miter",
    ops,
    fillRect(...args) { ops.push({ op: "fillRect", args, fillStyle: ctx.fillStyle }); },
    clearRect(...args) { ops.push({ op: "clearRect", args }); },
    beginPath() { ops.push({ op: "beginPath" }); },
    closePath() { ops.push({ op: "closePath" }); },
    moveTo(...args) { ops.push({ op: "moveTo", args }); },
    lineTo(...args) { ops.push({ op: "lineTo", args }); },
    arc(...args) { ops.push({ op: "arc", args }); },
    fill() { ops.push({ op: "fill", fillStyle: ctx.fillStyle }); },
    stroke() {
      ops.push({
        op: "stroke",
        strokeStyle: ctx.strokeStyle,
        lineWidth: ctx.lineWidth,
        lineCap: ctx.lineCap,
      });
    },
    drawImage(...args) { ops.push({ op: "drawImage", args }); },
  };
  return ctx;
}

function loadApp(options) {
  const opts = options || {};
  const elements = {};
  const ids = [
    "jsCanvas", "jsRange", "jsMode", "jsSave", "jsRemove", "jsErase",
    "jsFileInput", "jsUndo",
  ];
  ids.forEach((id) => { elements[id] = makeElement(id); });
  const canvas = elements.jsCanvas;
  canvas.width = 0;
  canvas.height = 0;
  canvas.rect = opts.rect || null; // null이면 width/height 그대로
  const ctx = createCtx(canvas);
  canvas.getContext = () => ctx;

  let stateNo = 0;
  canvas.toDataURL = () => "data:image/png;base64,state" + stateNo++;

  const colors = [];
  for (let i = 0; i < 3; i += 1) {
    const color = makeElement("color" + i);
    color.style.backgroundColor = ["black", "red", "blue"][i];
    colors.push(color);
  }

  const images = [];
  class Image {
    constructor() {
      this.onload = null;
      this.onerror = null;
      this._src = "";
      images.push(this);
    }
    get src() { return this._src; }
    set src(value) { this._src = value; }
  }

  const readers = [];
  class FileReader {
    constructor() {
      this.onload = null;
      this.onerror = null;
      this.result = "";
      readers.push(this);
    }
    readAsDataURL(file) {
      this.result = file.dataUrl;
      if (file.fail) {
        if (this.onerror) this.onerror({ target: this });
        return;
      }
      if (this.onload) this.onload({ target: this });
    }
  }

  const document = {
    getElementById(id) { return elements[id] || null; },
    getElementsByClassName(name) { return name === "jsColor" ? colors : []; },
    createElement(tag) { return makeElement("", tag); },
    body: { appendChild() {}, removeChild() {} },
  };

  const alerts = [];
  const window = {
    prompt: () => opts.promptValue || "",
    alert: (msg) => alerts.push(msg),
  };

  const context = vm.createContext({
    document, window, Image, FileReader, console, Array, Math,
  });
  vm.runInContext(code, context, { filename: "app.js" });

  return {
    elements, canvas, ctx, colors, images, readers, alerts,
    evalIn: (expr) => vm.runInContext(expr, context),
    pointer(type, x, y, extra) {
      const rect = canvas.getBoundingClientRect();
      canvas.dispatch(type, Object.assign({
        pointerId: 1,
        button: 0,
        clientX: rect.left + x,
        clientY: rect.top + y,
      }, extra));
    },
    clearOps() { ctx.ops.length = 0; },
  };
}

test("캔버스가 화면에서 줄어 보여도 실제 캔버스 좌표로 그린다", () => {
  const app = loadApp({ rect: { left: 100, top: 50, width: 350, height: 350 } });
  app.pointer("pointerdown", 175, 175);
  app.pointer("pointermove", 350, 350);
  app.pointer("pointerup", 350, 350);

  const moves = app.ctx.ops.filter((o) => o.op === "moveTo");
  const lines = app.ctx.ops.filter((o) => o.op === "lineTo");
  assert.deepEqual(moves[0].args, [350, 350]);
  assert.deepEqual(lines[lines.length - 1].args, [700, 700]);
});

test("캔버스가 700px 그대로면 좌표를 그대로 쓴다", () => {
  const app = loadApp({ rect: { left: 0, top: 0, width: 700, height: 700 } });
  app.pointer("pointerdown", 100, 200);
  const moves = app.ctx.ops.filter((o) => o.op === "moveTo");
  assert.deepEqual(moves[0].args, [100, 200]);
});

test("한 번만 눌러도 점이 찍힌다", () => {
  const app = loadApp();
  app.clearOps();
  app.pointer("pointerdown", 120, 130);
  app.pointer("pointerup", 120, 130);

  const strokes = app.ctx.ops.filter((o) => o.op === "stroke");
  assert.equal(strokes.length, 1);
  const lines = app.ctx.ops.filter((o) => o.op === "lineTo");
  assert.deepEqual(lines[0].args, [120, 130]);
});

test("우클릭으로는 그리지 않는다", () => {
  const app = loadApp();
  app.clearOps();
  app.pointer("pointerdown", 100, 100, { button: 2 });
  app.pointer("pointermove", 150, 150);
  assert.equal(app.ctx.ops.filter((o) => o.op === "stroke").length, 0);
  assert.equal(app.evalIn("undoStack.length"), 0);
});

test("지우개는 빠르게 움직여도 흰 선으로 이어 지우고 색을 되돌린다", () => {
  const app = loadApp();
  app.colors[1].dispatch("click"); // red 선택
  app.elements.jsErase.dispatch("click"); // 지우개 켜기
  assert.equal(app.elements.jsErase.innerText, "Paint");
  app.clearOps();

  app.pointer("pointerdown", 200, 200);
  app.pointer("pointermove", 400, 420);
  app.pointer("pointerup", 400, 420);

  const strokes = app.ctx.ops.filter((o) => o.op === "stroke");
  assert.equal(strokes.length, 2);
  strokes.forEach((s) => {
    assert.equal(s.strokeStyle, "white");
    assert.equal(s.lineWidth, 36);
    assert.equal(s.lineCap, "round");
  });
  const lines = app.ctx.ops.filter((o) => o.op === "lineTo");
  assert.deepEqual(lines[lines.length - 1].args, [400, 420]);
  // 지우개 뒤에도 고른 색과 펜 굵기가 그대로 남는다
  assert.equal(app.ctx.strokeStyle, "red");
  assert.equal(app.ctx.fillStyle, "red");
  assert.equal(app.ctx.lineWidth, 5);
  assert.equal(app.ctx.lineCap, "round");
});

test("채우기 모드에서는 누르고 움직여도 선을 긋지 않고 클릭할 때만 채운다", () => {
  const app = loadApp();
  app.colors[1].dispatch("click");
  app.elements.jsMode.dispatch("click");
  assert.equal(app.elements.jsMode.innerText, "Paint");
  app.clearOps();

  app.pointer("pointerdown", 100, 100);
  app.pointer("pointermove", 200, 200);
  app.pointer("pointerup", 200, 200);
  assert.equal(app.ctx.ops.filter((o) => o.op === "stroke").length, 0);

  app.canvas.dispatch("click", {});
  const fills = app.ctx.ops.filter((o) => o.op === "fillRect");
  assert.equal(fills.length, 1);
  assert.equal(fills[0].fillStyle, "red");
  assert.deepEqual(fills[0].args, [0, 0, 700, 700]);
  assert.equal(app.evalIn("undoStack.length"), 1);
});

test("되돌리기를 연달아 두 번 누르면 늦게 끝난 복원은 버리고 마지막 것만 적용한다", () => {
  const app = loadApp();
  app.pointer("pointerdown", 10, 10);
  app.pointer("pointermove", 50, 50);
  app.pointer("pointerup", 50, 50);
  app.pointer("pointerdown", 60, 60);
  app.pointer("pointermove", 90, 90);
  app.pointer("pointerup", 90, 90);
  assert.equal(app.evalIn("undoStack.length"), 2);

  app.clearOps();
  app.elements.jsUndo.dispatch("click");
  app.elements.jsUndo.dispatch("click");
  assert.equal(app.images.length, 2);

  // 첫 번째 복원이 늦게 끝나도 무시
  app.images[0].onload();
  assert.equal(app.ctx.ops.filter((o) => o.op === "drawImage").length, 0);

  // 두 번째 복원만 적용
  app.images[1].onload();
  const draws = app.ctx.ops.filter((o) => o.op === "drawImage");
  assert.equal(draws.length, 1);
  assert.equal(draws[0].args[0], app.images[1]);
});

test("되돌리기를 기다리는 사이 새로 그리면 복원이 새 그림을 덮지 않는다", () => {
  const app = loadApp();
  app.pointer("pointerdown", 10, 10);
  app.pointer("pointerup", 10, 10);
  app.clearOps();
  app.elements.jsUndo.dispatch("click");
  assert.equal(app.images.length, 1);

  app.pointer("pointerdown", 300, 300); // 복원 전에 새로 그리기 시작
  app.images[0].onload();
  assert.equal(app.ctx.ops.filter((o) => o.op === "drawImage").length, 0);
});

test("되돌리기 기록은 최근 30개까지만 남긴다", () => {
  const app = loadApp();
  for (let i = 0; i < 35; i += 1) {
    app.pointer("pointerdown", i, i);
    app.pointer("pointerup", i, i);
  }
  assert.equal(app.evalIn("undoStack.length"), 30);
});

test("전체 지우기 뒤에도 고른 채우기 색이 남는다", () => {
  const app = loadApp();
  app.colors[2].dispatch("click"); // blue
  app.clearOps();
  app.elements.jsRemove.dispatch("click");
  const fills = app.ctx.ops.filter((o) => o.op === "fillRect");
  assert.equal(fills.length, 1);
  assert.equal(fills[0].fillStyle, "white");
  assert.equal(app.ctx.fillStyle, "blue");
  assert.equal(app.evalIn("undoStack.length"), 1);
});

test("이미지를 불러오면 캔버스에 그리고 같은 파일을 다시 골라도 되게 비운다", () => {
  const app = loadApp();
  const file = { dataUrl: "data:image/png;base64,abc" };
  app.elements.jsFileInput.value = "fake-path";
  app.elements.jsFileInput.files = [file];
  app.elements.jsFileInput.dispatch("change");
  assert.equal(app.images.length, 1);
  app.images[0].onload();
  assert.equal(app.ctx.ops.filter((o) => o.op === "drawImage").length, 1);
  assert.equal(app.elements.jsFileInput.value, "");
  assert.equal(app.evalIn("undoStack.length"), 1);
});

test("이미지가 아닌 파일을 고르면 안내하고 파일 칸을 비운다", () => {
  const app = loadApp();
  app.elements.jsFileInput.value = "fake-path";
  app.elements.jsFileInput.files = [{ dataUrl: "data:text/plain,abc" }];
  app.elements.jsFileInput.dispatch("change");
  assert.equal(app.images.length, 1);
  app.images[0].onerror();
  assert.equal(app.alerts.length, 1);
  assert.match(app.alerts[0], /이미지/);
  assert.equal(app.elements.jsFileInput.value, "");
});

test("파일을 읽지 못하면 안내하고 파일 칸을 비운다", () => {
  const app = loadApp();
  app.elements.jsFileInput.value = "fake-path";
  app.elements.jsFileInput.files = [{ dataUrl: "", fail: true }];
  app.elements.jsFileInput.dispatch("change");
  assert.equal(app.alerts.length, 1);
  assert.equal(app.elements.jsFileInput.value, "");
});

test("굵기 슬라이더와 색 선택이 그리기 설정에 반영된다", () => {
  const app = loadApp();
  app.elements.jsRange.value = "12";
  app.elements.jsRange.dispatch("input");
  assert.equal(app.ctx.lineWidth, 12);
  app.colors[2].dispatch("click");
  assert.equal(app.ctx.strokeStyle, "blue");
  assert.equal(app.ctx.fillStyle, "blue");
});

test("저장 이름이 비어 있으면 내려받지 않는다", () => {
  const app = loadApp({ promptValue: "   " });
  assert.doesNotThrow(() => app.elements.jsSave.dispatch("click"));
});
