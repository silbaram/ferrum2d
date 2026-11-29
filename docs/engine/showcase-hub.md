# 기능과 예제 둘러보기

한국어 · [English](../en/engine/showcase-hub.md)

> 예제 사이트를 새로 만드는 중입니다([계획](../planning/example-site-rebuild-plan.md)). 아래 공개 링크는 지금 새 사이트 첫 화면으로 이동합니다.
> 같은 실험은 저장소에서 `pnpm dev:starter-runtime`을 실행한 뒤 `?feature=<id>`로 열 수 있습니다.

설치 없이 엔진 기능을 체험하는 안내입니다. 링크를 열고 화면의 **직접 해보기**와 **관찰할 결과**를 따라 해보세요.
[기능 실험실](https://silbaram.github.io/ferrum2d/starter-runtime/)에서 주제를 선택하거나 아래에서 바로 열 수 있습니다.
소리가 필요한 실험은 화면을 클릭하거나 재생 버튼을 먼저 누르세요.

## 먼저 해볼 세 가지

1. **노멀 조명:** 광원을 움직이고 노멀 적용을 바꿔 같은 그림이 어떻게 입체적으로 보이는지 비교합니다.
2. **길 찾기:** 벽 반대편을 클릭하고 캐릭터가 장애물을 돌아가는지 봅니다.
3. **9-slice:** 대화창을 늘려 일반 확대와 모서리 보존의 차이를 비교합니다.

## 기능 지도

| 실험 | 바로 열기 | 바꿔볼 설정 |
| --- | --- | --- |
| 스프라이트 애니메이션 | [열기](https://silbaram.github.io/ferrum2d/?example=animation) | 대기·신호 클립, 초당 프레임, 반복, 별 점등 표식과 단발 완료 |
| 길 찾기 | [열기](https://silbaram.github.io/ferrum2d/starter-runtime/?feature=navigation) | 벽 반대편 목적지, 포인터·키보드 이동 |
| 물리 재질 | [열기](https://silbaram.github.io/ferrum2d/starter-runtime/?feature=physics) | 고무/점토, 동일한 초기 힘 |
| 캐릭터 이동 | [열기](https://silbaram.github.io/ferrum2d/?example=movement) | 옆에서 본 지형의 계단 한도, 30°·65° 경사, 점프 높이, 움직이는 발판 타기 |
| 노멀 조명 | [열기](https://silbaram.github.io/ferrum2d/starter-runtime/?feature=lighting) | 노멀 적용, 광원 위치, 원본 색상 |
| 후처리 | [열기](https://silbaram.github.io/ferrum2d/starter-runtime/?feature=postprocess) | 원본, Bloom·CRT·vignette·glitch·pixelArt·fade와 강도 |
| 카메라 | [열기](https://silbaram.github.io/ferrum2d/?example=camera) | 화면보다 큰 지도에서 추적/고정, 따라가는 시간, 확대, 월드 경계, 미니맵 |
| 게임 UI 테두리 · 9-slice | [열기](https://silbaram.github.io/ferrum2d/starter-runtime/?feature=nine-slice) | 대화창·가방의 너비/높이 변경, 일반 확대와 모서리 비교, 원본 분할선·테두리 배율 |
| 타일맵 | [열기](https://silbaram.github.io/ferrum2d/?example=tilemap) | 풀·흙길·물·돌벽 붓으로 칸 칠하기, 막는 칸과 그리기 명령 수 |
| 그리기 레이어 | [열기](https://silbaram.github.io/ferrum2d/?example=layers) | 같은 위치에 놓은 카드 두 장의 레이어와 정렬 순서 |
| 파티클·VFX | [열기](https://silbaram.github.io/ferrum2d/starter-runtime/?feature=particles) | 불꽃/먼지 나란히·효과별 이미지와 기본값·방출/정지·잔상 |
| 공간 오디오 | [열기](https://silbaram.github.io/ferrum2d/starter-runtime/?feature=audio) | 음원 좌우·거리·볼륨, 재생/정지 |
| 입력 | [열기](https://silbaram.github.io/ferrum2d/?example=input) | 키보드·게임패드·화면 조이스틱을 같은 액션으로, 누른 순간 표식, 입력 끄기 |
| 씬 전환과 페이드 | [열기](https://silbaram.github.io/ferrum2d/starter-runtime/?feature=scenes) | A/B 왕복·씬/전역 카운터·전환 중 pause |
| 상호작용과 트리거 | [열기](https://silbaram.github.io/ferrum2d/starter-runtime/?feature=interaction) | 거리·스위치 조건·문 사용·구역 출입 |
| 저장과 불러오기 | [열기](https://silbaram.github.io/ferrum2d/starter-runtime/?feature=save-load) | 위치·수집 진행 저장/복원·전용 슬롯 삭제 |
| 대화와 퀘스트 | [열기](https://silbaram.github.io/ferrum2d/starter-runtime/?feature=dialogue) | 수락/거절·소포 조건·목표 완료 |
| HUD·다국어·접근성 | [열기](https://silbaram.github.io/ferrum2d/starter-runtime/?feature=hud) | 체력·한국어/영어·글자 크기·대비 |
| 사격과 벽 충돌 | [열기](https://silbaram.github.io/ferrum2d/starter-runtime/?feature=projectiles) | 동일 속도 일반·벽 관통·반사 |
| 컷신과 동작 감소 | [열기](https://silbaram.github.io/ferrum2d/starter-runtime/?feature=cutscene) | 재생·건너뛰기·자막·효과음·동작 감소 |
| 에셋 로딩과 캐시 | [열기](https://silbaram.github.io/ferrum2d/starter-runtime/?feature=asset-loading) | fetch·세션 메모리 캐시·취소·실패 후 재시도 |
| 레벨 스트리밍 | [열기](https://silbaram.github.io/ferrum2d/starter-runtime/?feature=streaming) | 구역 변경·고유 텍스처 해제·공통 바닥 유지 |
| HD-2D 공간 이동 | [열기](https://silbaram.github.io/ferrum2d/starter-runtime/?feature=hd2d-movement) | 경사로·층 전환·승강/수평 발판 탑승 |
| AI 추적과 전투 | [열기](https://silbaram.github.io/ferrum2d/starter-runtime/?feature=ai-combat) | 장애물 우회·근접 피해·원거리 발사체 |
| 부모·자식 연결 | [열기](https://silbaram.github.io/ferrum2d/starter-runtime/?feature=attachments) | 수레 위치/회전·자식 연결 해제/복귀 |
| HD-2D 조명·그림자·안개 | [열기](https://silbaram.github.io/ferrum2d/starter-runtime/?feature=hd2d-environment) | 점광원·태양·혼합, 태양 방위/고도, hard/PCF, 안개·Bloom·AO·DOF·ACES |
| HD-2D 그림자 비교 | [열기](https://silbaram.github.io/ferrum2d/starter-runtime/?feature=hd2d-shadow-proxy) | 카메라·캐릭터 높이·태양 각도를 바꾸며 그림자 위치 비교 |
| 지형 파괴와 충돌 갱신 | [열기](https://silbaram.github.io/ferrum2d/starter-runtime/?feature=destructible-terrain) | 마스크 깎기·공 낙하·충돌 청크 갱신·초기화 |
| 영역 검색·형상 이동 | [열기](https://silbaram.github.io/ferrum2d/starter-runtime/?feature=physics-queries) | 원·사각형 영역과 이동 원의 실제 충돌 대상 |
| 픽셀 해상도·좌표 정렬 | [열기](https://silbaram.github.io/ferrum2d/starter-runtime/?feature=pixel-perfect) | 가상 해상도, 소수 이동, 화면 좌표 정렬 |
| 스프라이트 표현 | [열기](https://silbaram.github.io/ferrum2d/starter-runtime/?feature=sprite-materials) | 원본·팔레트 교체·피격 색상·외곽선 |
| 렌더링·GPU 자원 | [열기](https://silbaram.github.io/ferrum2d/starter-runtime/?feature=rendering) | 오브젝트 수·명령/드로우 수, 텍스처 준비·해제·추정 메모리 |
| 글자 | [열기](https://silbaram.github.io/ferrum2d/?example=text) | 비트맵 글꼴로 안내판의 글자, 크기, 정렬 바꾸기 |

각 실험은 초기화해 다시 비교할 수 있습니다. API와 설정값이 필요하면
[공통 상세 참조](../README.md#공통-상세-참조)를, AI에게 기능 구현을 맡기려면 [AI 게임 개발 안내](ai-game-development.md)를 사용하세요.

## 게임과 Studio

| 예제 | 바로 열기 | 해볼 일 |
| --- | --- | --- |
| 탑다운 슈터 | [게임 열기](https://silbaram.github.io/ferrum2d/topdown-shooter/) | 이동·조준·발사와 적 웨이브 플레이 |
| 플랫포머 | [게임 열기](https://silbaram.github.io/ferrum2d/?example=platformer) | 골짜기를 점프로 건너고 승강기를 타 관측소에 도착하기 |
| 벽돌깨기 | [게임 열기](https://silbaram.github.io/ferrum2d/breakout/) | 패들로 공을 반사하고 벽돌 없애기 |
| 물리 실험실 | [실험 열기](https://silbaram.github.io/ferrum2d/physics-sandbox/) | 시나리오를 선택해 충돌·재질·관절 비교 |
| 작은 빛의 정원 | [게임 열기](https://silbaram.github.io/ferrum2d/pixel-art/) | 클릭 이동·씨앗 수집, 도트 원본·노멀 조명·팔레트 비교 |
| 2D 등불 정원 | [Studio 열기](https://silbaram.github.io/ferrum2d/studio/?scene=garden) | 씬 배치, 게임 미리보기, 실행 비교 |
| HD-2D 마을 | [Studio 열기](https://silbaram.github.io/ferrum2d/studio/?scene=village) | 입체 장면·카메라·빛을 조정하며 확인 |

Studio 조작과 저장 방식은 [간단 사용법](user-guide.md#studio에서-씬을-바꿔보기)에 있습니다.

## 내 프로젝트로 이어가기

[첫 게임 실행하기](developer-quickstart.md)에서 설치·실행·간단한 설정 변경을 따라 해보세요.
웹 예제는 배포된 개발 소스를 사용하므로 설치한 릴리스의 기능과 다를 수 있습니다.
