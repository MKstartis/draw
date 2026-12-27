function login() {
  // 로그인 폼에서 사용자 입력을 가져옴
  var id = document.getElementById("id");
  var pw = document.getElementById("pw");

  // 빈칸이나 공백만 있는지 확인
  if (id.value.trim() === "" || pw.value.trim() === "") {
    alert("로그인 할수없습니다.");
  } else {
    location.href = "main.html";
  }
}

function create_id() {
  var id = document.querySelector("#id");
  var pw = document.querySelector("#pw");

  if (id.value.trim() === "" || pw.value.trim() === "") {
    alert("회원가입을 할 수 없습니다.");
  } else {
    location.href = "index.html";
  }
}
