export const lightingCopy = {
  title: { ko: "조명", en: "Lighting" },
  summary: { ko: "노멀맵을 붙인 도자기에서 빛이 닿는 방향과 색을 바꿉니다.", en: "Change the light direction and color on a normal-mapped ceramic disc." },
  observe: [
    { ko: "광원 위치를 바꾸면 도자기의 밝은 쪽이 움직입니다.", en: "Moving the light shifts the bright side of the disc." },
    { ko: "빛 색을 바꾸면 같은 그림에 다른 색이 얹힙니다.", en: "Change the light color to tint the same image differently." },
    { ko: "조명을 끄면 원래 그림이 나오고 노멀 드로우가 0이 됩니다.", en: "Turn lighting off to see the original image and zero normal draws." },
  ],
  about: {
    useCase: { ko: "평면 스프라이트에 빛의 방향을 표현할 때", en: "Show directional lighting on a flat sprite." },
    steps: [
      { ko: "광원을 왼쪽에서 오른쪽으로 옮겨 밝은 쪽을 보세요.", en: "Move the light left to right and watch the highlight." },
      { ko: "따뜻한 빛과 차가운 빛을 비교하세요.", en: "Compare warm and cool light." },
      { ko: "조명을 끄고 원본과 노멀 드로우 수를 비교하세요.", en: "Turn lighting off to compare the original and the normal draw count." },
    ],
    reading: { ko: "노멀맵은 픽셀마다 표면이 향하는 방향을 저장합니다. 광원 위치와 색은 씬 파일에서 바뀝니다.", en: "A normal map stores a surface direction at each pixel. The scene file tracks the light's position and color." },
  },
  api: [
    { name: "components.visual.normalTexture", text: { ko: "색 텍스처와 같은 크기의 노멀맵을 연결합니다.", en: "Binds a normal map matching the color texture dimensions." } },
    { name: "runtime.dataScene.view.lighting", text: { ko: "월드 광원 좌표를 렌더 좌표로 바꿉니다.", en: "Converts world lights to render coordinates." } },
    { name: "rendererStats.normalDrawCalls", text: { ko: "노멀을 그리는 추가 호출 수입니다.", en: "Counts the extra normal-map draws." } },
  ],
};

export const lightingControls = {
  enabled: { ko: "조명 적용", en: "Lighting" },
  position: { ko: "광원 X", en: "Light X" },
  color: { ko: "빛 색", en: "Light Color" },
  warm: { ko: "따뜻한 빛", en: "Warm" },
  cool: { ko: "차가운 빛", en: "Cool" },
  original: { ko: "원본", en: "Original" },
  normals: { ko: "노멀 드로우", en: "Normal Draws" },
  hint: { ko: "조명을 끄면 도자기의 원래 색이 보입니다.", en: "Turn lighting off to see the ceramic's original color." },
};
