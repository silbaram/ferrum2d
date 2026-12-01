export const hudCopy = {
  title: { ko: "HUD·다국어·접근성", en: "HUD, Localization, and Accessibility" },
  summary: { ko: "관측 상태판의 언어, 글자 크기, 대비와 표식 움직임을 바꿉니다.", en: "Change the status panel’s language, text size, contrast, and beacon motion." },
  observe: [
    { ko: "게임 언어를 바꿔도 예제 사이트의 언어는 그대로입니다.", en: "The game language changes independently of the site language." },
    { ko: "글자를 키우고 높은 대비를 선택할 수 있습니다.", en: "The panel supports larger text and a high-contrast palette." },
    { ko: "동작 감소를 켜면 관측 표식이 고정됩니다.", en: "Reduced motion keeps the beacon marker still." },
  ],
  about: {
    useCase: { ko: "플레이 중에도 변경할 수 있는 화면 접근성 옵션", en: "Accessibility settings players can change during play." },
    steps: [
      { ko: "게임 언어를 영어로 바꾸고 게임 화면의 글을 읽습니다.", en: "Switch the game language to English and read the game panel." },
      { ko: "글자 배율과 대비를 바꿉니다.", en: "Change text scale and contrast." },
      { ko: "동작 감소를 켜고 관측 표식을 봅니다.", en: "Turn on reduced motion and watch the beacon." },
    ],
    reading: { ko: "언어는 현지화 번들, 대비와 동작 감소는 접근성 설정에서 읽습니다.", en: "Language comes from the localization bundle. Contrast and motion come from the accessibility settings." },
  },
  api: [
    { name: "LocalizationBundle", text: { ko: "게임 안의 문자열을 번역합니다.", en: "Localizes in-game strings." } },
    { name: "resolveAccessibilityOptions", text: { ko: "대비 팔레트와 동작 감소를 해석합니다.", en: "Resolves the contrast palette and motion preference." } },
    { name: "createHudOverlayState", text: { ko: "게임 화면에 이름(aria-label)이 붙은 상태판을 그립니다.", en: "Renders a status panel with an accessible name (aria-label) over the game view." } },
  ],
};
export const hudControls = {
  language: { ko: "게임 언어", en: "Game Language" },
  ko: { ko: "한국어", en: "Korean" }, en: { ko: "영어", en: "English" },
  scale: { ko: "글자 배율", en: "Text Scale" },
  contrast: { ko: "대비", en: "Contrast" },
  normal: { ko: "기본", en: "Default" }, high: { ko: "높은 대비", en: "High Contrast" },
  motion: { ko: "동작 감소", en: "Reduced Motion" },
  on: { ko: "켜짐", en: "On" }, off: { ko: "꺼짐", en: "Off" },
};
export const gameStrings = {
  ko: { strings: { title: "관측소 상태", signal: "신호", clear: "수신 중", marker: "표식", still: "고정", pulse: "깜박임" } },
  en: { strings: { title: "Station Status", signal: "Signal", clear: "Receiving", marker: "Beacon", still: "Still", pulse: "Pulsing" } },
};
