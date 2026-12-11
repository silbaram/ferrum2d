const label = (ko: string, en: string) => ({ ko, en });
export const words = {
  play: label("게임", "Game"), pick: label("열쇠 줍기", "Pick up key"), unlock: label("문 열기", "Unlock door"),
  file: label("게임 파일", "Game file"), save: label("저장", "Save"), load: label("불러오기", "Load"),
  key: label("열쇠", "Key"), door: label("문", "Door"), held: label("있음", "Held"), none: label("없음", "None"),
  open: label("열림", "Open"), closed: label("닫힘", "Closed"), restored: label("복원 횟수", "Loads"),
  needKey: label("열쇠를 먼저 주우세요.", "Pick up the key first."),
  saved: label("파일을 저장했습니다.", "Saved the file."), loaded: label("저장한 방으로 돌아왔습니다.", "Restored the room."),
  failed: label("파일을 처리하지 못했습니다. 지금 방에서 계속할 수 있습니다.", "File operation failed. You can keep playing in this room."),
};
export const saveLoadCopy = {
  title: label("저장과 불러오기", "Save and Load"),
  summary: label("열쇠를 주워 게임 파일을 저장하세요. 방을 초기화한 뒤 파일을 열면 그 열쇠로 문을 열 수 있습니다.",
    "Pick up the key and save a game file. Reset the room, load the file and unlock the door with the saved key."),
  observe: [label("주운 열쇠는 방에서 사라지고 상태 막대에 남습니다.", "A collected key disappears from the room and appears in the status bar."),
    label("파일을 열면 저장했을 때의 열쇠와 문 상태가 돌아옵니다.", "Loading restores both the key and the door to their saved state.")],
  about: {
    useCase: label("게임을 닫았다가 같은 빌드에서 이어 할 때 씁니다.", "Resume a game later with the same build."),
    steps: [label("열쇠 줍기와 저장을 차례로 누르세요.", "Pick up the key, then select Save."),
      label("처음 값으로 돌아가 문이 잠겨 있는지 확인하세요.", "Reset and try opening the locked door."),
      label("불러오기에서 저장한 파일을 선택한 뒤 문을 여세요.", "Load your saved file and unlock the door.")],
    reading: label("열쇠 소지와 문 상태는 씬 변수에, 남은 물체는 엔진에 저장됩니다. 파일 선택을 취소하면 현재 방에 머뭅니다.",
      "Scene variables store the key and door state. The engine stores the remaining objects. Cancelling the file picker keeps the current room."),
  },
  api: [
    { name: "createNativeGameFileSession", text: label("엔진과 씬 자원을 한 파일로 저장합니다.", "Saves the engine and scene resources to one file.") },
    { name: "runtime.reconnectDataScene", text: label("복원된 엔진의 변수와 물체를 다시 연결합니다.", "Reconnects the restored engine's variables and objects.") },
  ],
};
