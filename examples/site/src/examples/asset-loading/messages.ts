export const assetLoadingCopy = {
  title: { ko: "에셋 로딩: 취소와 재시도", en: "Asset Loading: Cancel and Retry" },
  summary: { ko: "화물 이미지 요청을 취소하거나 실패한 뒤 다시 시도합니다.", en: "Cancel a cargo image request or retry after a failed load." },
  observe: [
    { ko: "파일이 도착할 때마다 진행 수가 늘어납니다.", en: "The progress count advances as each file arrives." },
    { ko: "취소하면 중간에 도착한 텍스처를 해제합니다.", en: "Canceling releases textures that already arrived." },
    { ko: "없는 파일로 실패한 뒤 다시 시도하면 두 화물이 표시됩니다.", en: "After a missing file causes a failure, retry to display both crates." },
  ],
  about: {
    useCase: { ko: "화면을 떠나면 요청을 정리하고, 실패한 다운로드를 다시 시작할 때", en: "Clean up requests when leaving a view and restart downloads that fail." },
    steps: [
      { ko: "불러온 뒤 진행이 1 / 2일 때 취소합니다.", en: "Start the load and cancel at 1 / 2." },
      { ko: "실패 체험으로 없는 파일을 요청합니다.", en: "Use Missing File to make a request fail." },
      { ko: "다시 시도로 두 화물을 받은 뒤 초기화합니다.", en: "Retry to fetch both crates, then reset the example." },
    ],
    reading: { ko: "취소를 눌러 볼 수 있도록 두 요청 사이에 간격을 둡니다. 파일 수는 한 파일씩 부른 loadAssets의 진행 콜백을 예제가 더한 값입니다.", en: "The requests are spaced apart to give you time to cancel. The file count adds up the progress callbacks of one loadAssets call per file." },
  },
  api: [
    { name: "engine.loadAssets", text: { ko: "파일을 불러오며 진행 콜백과 중단 신호를 받습니다.", en: "Loads files with a progress callback and an abort signal." } },
    { name: "AbortController.abort", text: { ko: "진행 중인 요청을 취소합니다.", en: "Cancels a pending request." } },
    { name: "engine.releaseAssets", text: { ko: "도착한 텍스처를 렌더러에서 해제합니다.", en: "Releases completed textures from the renderer." } },
  ],
};
export const assetLoadingControls = {
  action: { ko: "요청 조작", en: "Request" },
  load: { ko: "불러오기", en: "Load" },
  cancel: { ko: "취소", en: "Cancel" },
  missing: { ko: "실패 체험", en: "Missing File" },
  retry: { ko: "다시 시도", en: "Retry" },
  state: { ko: "요청 상태", en: "Request Status" },
  idle: { ko: "대기", en: "Ready" },
  loading: { ko: "불러오는 중", en: "Loading" },
  complete: { ko: "완료", en: "Complete" },
  cancelled: { ko: "취소됨", en: "Canceled" },
  failed: { ko: "실패", en: "Failed" },
  files: { ko: "파일", en: "Files" },
  failures: { ko: "실패 수", en: "Failures" },
  retries: { ko: "다시 시도 수", en: "Retries" },
};
