export const hudCopy = {
  title: { ko: "HUD·다국어·접근성", en: "HUD, Localization, and Accessibility" },
  summary: {
    ko: "산 위 기상 관측소의 상태판입니다. 게임 언어·글자 배율·대비·동작 감소를 바꾸고, 바람과 배터리를 움직여 경고를 내 보세요. 경고가 난 장비 위 아이콘이 깜박이고, 상태판의 확인 버튼으로 멈춥니다.",
    en: "The status panel of a mountain-top weather station. Change the game language, text scale, contrast, and reduced motion, and move wind and battery to raise warnings: the icon over each instrument in trouble blinks until you acknowledge it on the panel.",
  },
  observe: [
    {
      ko: "게임 언어를 바꿔도 예제 사이트의 언어는 그대로이고, 풍속·기온 같은 값이 든 문장도 그 언어로 바뀝니다. 글자를 키우거나 높은 대비를 골라도 상태판이 화면 안에서 읽힙니다.",
      en: "The game language changes apart from the site's, and lines with values such as wind and temperature switch with it. Larger text and high contrast keep the panel readable in the view.",
    },
    {
      ko: "풍속 25 m/s 이상은 강풍, 30 이상은 결빙(기온 −9 °C 이하), 배터리 25% 미만은 배터리 부족, 15% 미만은 신호 약함입니다. 동작 감소를 켜면 아이콘이 깜박이지 않고 경고 표시로 멈춥니다.",
      en: "Wind of 25 m/s or more is a gale, 30 or more brings frost (−9 °C or below), a battery under 25% is low, and under 15% the signal weakens. With reduced motion the icons stop blinking and hold the warning sign.",
    },
  ],
  about: {
    useCase: { ko: "플레이 중에도 바꿀 수 있는 언어·글자·대비·움직임 설정과, 화면 낭독기로도 읽히는 상태판", en: "Language, text, contrast, and motion settings players can change during play, and a status panel screen readers can read." },
    steps: [
      { ko: "게임 언어를 영어로 바꾸고 상태판을 읽습니다.", en: "Switch the game language to English and read the panel." },
      { ko: "풍속을 30으로 올리고 깜박이는 아이콘을 본 뒤 확인을 누릅니다.", en: "Raise the wind to 30, watch the icons blink, then press Acknowledge." },
      { ko: "글자 배율, 대비, 동작 감소를 바꿔 봅니다.", en: "Change text scale, contrast, and reduced motion." },
    ],
    reading: {
      ko: "문장은 현지화 번들에서 고른 언어로 꺼내며 {speed} 같은 자리에 값을 넣습니다. 대비 팔레트와 동작 감소는 접근성 설정에서 읽습니다. "
        + "상태판은 이름(aria-label)과 알림 영역(aria-live)이 있는 HTML이라 화면 낭독기가 바뀐 줄을 읽고, 확인 버튼은 키보드로도 누를 수 있습니다. 장비 위 아이콘은 엔진이 그리는 스프라이트의 애니메이션 클립입니다.",
      en: "Lines come from the localization bundle in the chosen language, with values filled into places such as {speed}. The contrast palette and reduced motion come from the accessibility settings. "
        + "The panel is HTML with a name (aria-label) and a live region (aria-live), so screen readers announce changed lines, and the Acknowledge button works from the keyboard. The icons over the instruments are animation clips on engine sprites.",
    },
  },
  api: [
    { name: "LocalizationBundle", text: { ko: "게임 안의 문자열을 번역하고 값을 끼워 넣습니다.", en: "Localizes in-game strings and fills in values." } },
    { name: "resolveAccessibilityOptions", text: { ko: "대비 팔레트와 동작 감소를 해석합니다.", en: "Resolves the contrast palette and motion preference." } },
    { name: "createHudOverlayState", text: { ko: "게임 화면에 이름(aria-label)이 붙은 상태판과 확인 버튼을 그립니다.", en: "Renders a named (aria-label) status panel with an acknowledge button over the game view." } },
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
  wind: { ko: "풍속", en: "Wind" },
  battery: { ko: "배터리", en: "Battery" },
  warnings: { ko: "경고", en: "Warnings" },
  blinking: { ko: "깜박이는 아이콘", en: "Blinking Icons" },
};
export const gameStrings = {
  ko: { strings: {
    title: "관측소 상태", signal: "신호", clear: "수신 중", weak: "약함", battery: "배터리",
    wind: "풍속", speed: "{speed} m/s", temperature: "기온", degrees: "{degrees} °C",
    "warn.signal": "신호 약함", "warn.battery": "배터리 부족", "warn.wind": "강풍", "warn.temperature": "결빙 위험",
    acknowledge: "확인", allClear: "경고 없음",
  } },
  en: { strings: {
    title: "Station Status", signal: "Signal", clear: "Receiving", weak: "Weak", battery: "Battery",
    wind: "Wind", speed: "{speed} m/s", temperature: "Temperature", degrees: "{degrees} °C",
    "warn.signal": "Weak signal", "warn.battery": "Low battery", "warn.wind": "Gale", "warn.temperature": "Frost risk",
    acknowledge: "Acknowledge", allClear: "All clear",
  } },
};
