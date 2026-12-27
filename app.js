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
let snapshotPending = false; // 선을 긋기 직전에 상태를 저장할지 여부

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
  const img = new Image();
  img.src = previousState;

  img.onload = function () {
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

function startPainting(event) {
  // 마우스 누를때
  if (filling) {
    return;
  }
  painting = true;
  const x = event.offsetX;
  const y = event.offsetY;

  if (erasing) {
    saveCanvasState();
    erase(x, y);
  } else {
    // 선을 실제로 그리기 시작할 때 상태를 저장한다
    snapshotPending = true;
    ctx.beginPath();
    ctx.moveTo(x, y);
  }
}

function stopPainting() {
  // 마우스를 뗄때
  painting = false;
  snapshotPending = false;
}

function onMouseMove(event) {
  // 그리는 기능
  if (!painting) {
    return;
  }
  const x = event.offsetX;
  const y = event.offsetY;

  if (erasing) {
    erase(x, y);
  } else {
    if (snapshotPending) {
      saveCanvasState();
      snapshotPending = false;
    }
    ctx.lineTo(x, y);
    ctx.stroke();
  }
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
  const size = event.target.value;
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

function erase(x, y) {
  const radius = 18; // 지우개 크기 조절 (필요에 따라 조절)
  const chosenFill = ctx.fillStyle; // 지우개를 쓴 뒤에도 고른 색을 유지
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.fillStyle = "white"; // 원 내부를 흰색으로 채우기
  ctx.fill();
  ctx.closePath();
  ctx.fillStyle = chosenFill;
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
    };

    reader.readAsDataURL(file);
  }
}

if (canvas) {
  canvas.addEventListener("mousemove", onMouseMove);
  canvas.addEventListener("mousedown", startPainting);
  canvas.addEventListener("mouseup", stopPainting);
  canvas.addEventListener("mouseleave", stopPainting);
  canvas.addEventListener("click", handleCanvasClick);
  canvas.addEventListener("contextmenu", handleRightClick); // 우클릭 팝업 방지
}

if (fileInput) {
  fileInput.addEventListener("change", handleFileUpload);
}
