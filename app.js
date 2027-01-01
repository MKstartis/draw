const canvas = document.getElementById("jsCanvas"); // 전체 캔버스
const ctx = canvas.getContext("2d"); // 캔버스
const colors = document.getElementsByClassName("jsColor"); // 색깔
const range = document.getElementById("jsRange"); // 펜 굵기 조절
const mode = document.getElementById("jsMode"); // 배경 채우기
const saveBtn = document.getElementById("jsSave"); // 저장
const remove = document.getElementById("jsRemove"); // 전체 지우기
const eraseBtn = document.getElementById("jsErase"); // 지우개
const INITIAL_COLOR = "#000000"; // 그림판 색깔
const CANVAS_SIZE = 700; // 그림판 크기
const fileInput = document.getElementById("jsFileInput");
const undoBtn = document.getElementById("jsUndo");
const MAX_UNDO = 30; // 되돌리기 기록 최대 개수
const ERASER_SIZE = 36; // 지우개 굵기
const undoStack = [];

canvas.width = CANVAS_SIZE; // 그림판 크기를 CANVAS_SIZE로
canvas.height = CANVAS_SIZE;

ctx.fillStyle = "white"; // 그림판 배경색
ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE); // 크기만큼

ctx.strokeStyle = INITIAL_COLOR; // 선 색깔
ctx.fillStyle = INITIAL_COLOR; // fill 기능 색깔
ctx.lineWidth = 5; // 기본 선 굵기
ctx.lineCap = "round";
ctx.lineJoin = "round";

let painting = false; // 그리기 기본값
let filling = false; // 채우기 기본값
let erasing = false; // 지우기 기본값
let activePointerId = null; // 지금 그리고 있는 포인터
let lastPoint = null; // 직전에 찍은 캔버스 좌표
let strokeCount = 0; // 새로 그리기 시작한 횟수
let restoreToken = 0; // 되돌리기 순서 구분용

function getCanvasPoint(event) {
  // 캔버스가 화면에서 작게 보여도 실제 캔버스 좌표(0~700)로 바꿔서 계산
  const rect = canvas.getBoundingClientRect();
  const scaleX = rect.width ? canvas.width / rect.width : 1;
  const scaleY = rect.height ? canvas.height / rect.height : 1;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

function saveCanvasState() {
  // 바뀌기 전 상태를 undo stack에 저장
  undoStack.push(canvas.toDataURL());
  if (undoStack.length > MAX_UNDO) {
    undoStack.shift(); // 오래된 기록은 버리기
  }
}

function restoreCanvasState() {
  if (undoStack.length === 0) {
    return;
  }
  const previousState = undoStack.pop(); // 제일 최근 기록 꺼내기
  const token = ++restoreToken;
  const strokeMark = strokeCount;
  const img = new Image();
  img.src = previousState;

  img.onload = function () {
    // 기다리는 동안 다른 되돌리기를 눌렀거나 새로 그리기 시작했으면 덮어쓰지 않는다
    if (token !== restoreToken || strokeMark !== strokeCount) {
      return;
    }
    // 이전 상태로 다시 돌리기
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  };
}

function handleUndoClick() {
  restoreCanvasState();
}

if (undoBtn) {
  undoBtn.addEventListener("click", handleUndoClick);
}

function eraseLine(fromX, fromY, toX, toY) {
  // 지우개도 획을 이어 그려서 빠르게 움직여도 끊기지 않게 한다
  const chosenFill = ctx.fillStyle; // 지우개를 쓴 뒤에도 고른 색을 유지
  const chosenStroke = ctx.strokeStyle;
  const chosenWidth = ctx.lineWidth;
  const chosenCap = ctx.lineCap;
  ctx.strokeStyle = "white";
  ctx.fillStyle = "white";
  ctx.lineWidth = ERASER_SIZE;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.lineTo(toX, toY);
  ctx.stroke();
  ctx.fillStyle = chosenFill;
  ctx.strokeStyle = chosenStroke;
  ctx.lineWidth = chosenWidth;
  ctx.lineCap = chosenCap;
}

function startPainting(event) {
  // 마우스나 손가락을 누를때
  if (filling || painting) {
    return;
  }
  if (event.button !== undefined && event.button !== 0) {
    return; // 우클릭으로는 그리지 않는다
  }
  const point = getCanvasPoint(event);
  painting = true;
  activePointerId = event.pointerId !== undefined ? event.pointerId : null;
  lastPoint = point;
  strokeCount += 1;
  saveCanvasState();

  if (erasing) {
    eraseLine(point.x, point.y, point.x, point.y);
  } else {
    // 한 번만 눌러도 점이 찍히게 하고, 이어서 움직이면 그 점부터 선이 이어진다
    ctx.beginPath();
    ctx.moveTo(point.x, point.y);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();
  }
}

function stopPainting(event) {
  // 마우스를 떼거나 캔버스 밖으로 나갈때
  if (!painting) {
    return;
  }
  if (
    event &&
    event.pointerId !== undefined &&
    activePointerId !== null &&
    event.pointerId !== activePointerId
  ) {
    return; // 다른 손가락이 떨어지는 건 무시
  }
  painting = false;
  activePointerId = null;
  lastPoint = null;
}

function onPointerMove(event) {
  // 그리는 기능
  if (!painting || !lastPoint) {
    return;
  }
  if (
    event.pointerId !== undefined &&
    activePointerId !== null &&
    event.pointerId !== activePointerId
  ) {
    return;
  }
  const point = getCanvasPoint(event);

  if (erasing) {
    eraseLine(lastPoint.x, lastPoint.y, point.x, point.y);
  } else {
    ctx.lineTo(point.x, point.y);
    ctx.stroke();
  }
  lastPoint = point;
}

function handleColorClick(event) {
  // 색깔을 눌렀을때
  const color = event.target.style.backgroundColor;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
}

Array.from(colors).forEach((color) =>
  color.addEventListener("click", handleColorClick)
);

function handleRangeChange(event) {
  // 펜 굵기 기능
  const size = Number(event.target.value);
  ctx.lineWidth = size;
}
if (range) {
  range.addEventListener("input", handleRangeChange);
}

function handleModeClick() {
  if (filling === true) {
    filling = false;
    mode.innerText = "Fill";
  } else {
    filling = true;
    mode.innerText = "Paint";
  }
}
if (mode) {
  mode.addEventListener("click", handleModeClick);
}

function handleCanvasClick() {
  if (filling) {
    saveCanvasState();
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
  }
}

function handleEraseClick() {
  if (erasing === true) {
    erasing = false;
    eraseBtn.innerText = "Erase";
  } else {
    erasing = true;
    eraseBtn.innerText = "Paint";
  }
}

if (eraseBtn) {
  eraseBtn.addEventListener("click", handleEraseClick);
}

function handleSaveClick() {
  const customName = window.prompt("이름을 입력하세요.");

  if (!customName || customName.trim() === "") {
    return;
  }

  const image = canvas.toDataURL("image/png");

  const link = document.createElement("a");
  link.href = image;

  link.download = customName.trim() + ".png";

  document.body.appendChild(link);
  link.click();

  document.body.removeChild(link);
}

if (saveBtn) {
  saveBtn.addEventListener("click", handleSaveClick);
}

function fillBackgroundWhite() {
  // 흰색으로 칠하되 골라 둔 채우기 색은 그대로 둔다
  const chosenFill = ctx.fillStyle;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
  ctx.fillStyle = chosenFill;
}

function handleRemoveClick() {
  saveCanvasState();
  fillBackgroundWhite();
}
if (remove) {
  remove.addEventListener("click", handleRemoveClick);
}

function handleRightClick(event) {
  // 우클릭 팝업 오류 방지
  event.preventDefault();
}

function handleFileUpload(event) {
  const file = event.target.files[0];

  if (file) {
    const reader = new FileReader();

    reader.onload = function (e) {
      const img = new Image();
      img.src = e.target.result;

      img.onload = function () {
        saveCanvasState(); // 불러오기 전 그림도 되돌릴 수 있게 저장
        fillBackgroundWhite();

        // 캔버스에 이미지 그리기
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        event.target.value = ""; // 같은 파일을 다시 골라도 동작하게 초기화
      };

      img.onerror = function () {
        // 이미지가 아닌 파일을 골랐을 때 안내하고 다시 고를 수 있게 초기화
        window.alert("이미지 파일을 불러오지 못했습니다.");
        event.target.value = "";
      };
    };

    reader.onerror = function () {
      window.alert("파일을 읽지 못했습니다.");
      event.target.value = "";
    };

    reader.readAsDataURL(file);
  }
}

if (canvas) {
  canvas.addEventListener("pointerdown", startPainting);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", stopPainting);
  canvas.addEventListener("pointerleave", stopPainting);
  canvas.addEventListener("pointercancel", stopPainting);
  canvas.addEventListener("click", handleCanvasClick);
  canvas.addEventListener("contextmenu", handleRightClick); // 우클릭 팝업 방지
}

if (fileInput) {
  fileInput.addEventListener("change", handleFileUpload);
}
