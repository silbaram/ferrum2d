export const assetLoadingCopy = {
  title: { ko: "에셋 로딩: 취소와 재시도", en: "Asset Loading: Cancel and Retry" },
  summary: {
    ko: "항구 창고의 선반 여덟 칸을 화물 그림으로 채웁니다. 그림마다 따로 요청하고, 도착하는 대로 칸에 놓입니다. 요청을 취소하거나 일부러 실패시킨 뒤 다시 시도해 보세요.",
    en: "Fill the eight bays of a harbour warehouse shelf with cargo pictures. Each picture is its own request and takes its bay the moment it arrives. Cancel the request or make it fail, then retry.",
  },
  observe: [
    {
      ko: "모래시계가 받는 중인 칸, 점선 고리가 차례를 기다리는 칸, 빨간 X가 실패한 칸입니다. 실패 체험은 다섯째 생선 상자를 없는 파일로 요청합니다.",
      en: "An hourglass marks the bay being fetched, a dotted ring the bays waiting their turn, and a red cross the one that failed. Missing File requests the fifth, the fish crate, from a file that does not exist.",
    },
    {
      ko: "이어 받기가 꺼져 있으면 취소·실패 때 도착한 그림을 해제해 텍스처 수가 줄고, 켜면 남겨 두었다가 다음 요청에서 나머지만 받습니다.",
      en: "With Resume off, a cancel or failure releases the pictures that arrived and the texture count drops; with it on, they stay and the next request fetches only the rest.",
    },
  ],
  about: {
    useCase: { ko: "화면을 떠나면 요청을 정리하고, 끊긴 다운로드를 처음부터 또는 이어서 받을 때", en: "Clean up requests when leaving a view, and restart or resume downloads that stop." },
    steps: [
      { ko: "불러오기를 누르고 세 칸쯤 찼을 때 취소합니다.", en: "Press Load and cancel when about three bays are full." },
      { ko: "실패 체험으로 다섯째 화물에서 멈추게 한 뒤 다시 시도합니다.", en: "Use Missing File to stop at the fifth cargo, then retry." },
      { ko: "이어 받기를 켜고 같은 순서로 해 보며 텍스처 수를 비교합니다.", en: "Turn on Resume, do the same, and compare the texture count." },
    ],
    reading: {
      ko: "요청 간격은 취소를 눌러 볼 수 있도록 예제가 파일 사이에 두는 기다림입니다. 파일마다 engine.loadAssets를 한 번 부르고 AbortController의 신호를 넘기며, 해제는 engine.releaseAssets가 맡습니다. 칸의 모습은 씬 파일을 다시 적용해 바꿉니다.",
      en: "Request spacing is a wait the example puts between files so there is time to cancel. Each file is one engine.loadAssets call with an AbortController's signal, and engine.releaseAssets releases textures. The bays change by reapplying the scene file.",
    },
  },
  api: [
    { name: "engine.loadAssets", text: { ko: "파일을 불러오며 중단 신호를 받습니다.", en: "Loads files and takes an abort signal." } },
    { name: "AbortController.abort", text: { ko: "진행 중인 요청을 취소합니다.", en: "Cancels a pending request." } },
    { name: "engine.releaseAssets", text: { ko: "도착한 텍스처를 렌더러에서 해제합니다.", en: "Releases arrived textures from the renderer." } },
  ],
};
export const cargoNames = [
  { ko: "과일 상자", en: "Fruit crate" }, { ko: "나무 통", en: "Barrel" }, { ko: "공구함", en: "Toolbox" },
  { ko: "화분", en: "Potted plant" }, { ko: "생선 상자", en: "Fish crate" }, { ko: "등불", en: "Lantern" },
  { ko: "밧줄", en: "Rope" }, { ko: "닻", en: "Anchor" },
];
export const assetLoadingControls = {
  action: { ko: "요청 조작", en: "Request" },
  load: { ko: "불러오기", en: "Load" },
  cancel: { ko: "취소", en: "Cancel" },
  missing: { ko: "실패 체험", en: "Missing File" },
  retry: { ko: "다시 시도", en: "Retry" },
  spacing: { ko: "요청 간격", en: "Request Spacing" },
  resume: { ko: "이어 받기", en: "Resume" },
  state: { ko: "요청 상태", en: "Request Status" },
  idle: { ko: "대기", en: "Ready" },
  loading: { ko: "불러오는 중", en: "Loading" },
  complete: { ko: "완료", en: "Complete" },
  cancelled: { ko: "취소됨", en: "Canceled" },
  failed: { ko: "실패", en: "Failed" },
  files: { ko: "채운 칸", en: "Bays Filled" },
  failures: { ko: "실패 수", en: "Failures" },
  retries: { ko: "다시 시도 수", en: "Retries" },
  arrived: { ko: "도착", en: "Arrived" },
  failedEvent: { ko: "실패", en: "Failed" },
  cancelledEvent: { ko: "취소", en: "Canceled" },
  released: { ko: "해제", en: "Released" },
};
