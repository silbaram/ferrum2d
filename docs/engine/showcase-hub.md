# 기능과 예제 둘러보기

한국어 · [English](../en/engine/showcase-hub.md)

> 예제 사이트를 새로 만드는 중입니다([계획](../planning/example-site-rebuild-plan.md)). 아래 공개 링크는 지금 새 사이트 첫 화면으로 이동합니다.
> 같은 실험은 저장소에서 `pnpm dev:starter-runtime`을 실행한 뒤 `?feature=<id>`로 열 수 있습니다.

설치 없이 엔진 기능을 체험하는 안내입니다. 링크를 열고 화면의 **직접 해보기**와 **관찰할 결과**를 따라 해보세요.
[기능 실험실](https://silbaram.github.io/ferrum2d/starter-runtime/)에서 주제를 선택하거나 아래에서 바로 열 수 있습니다.
소리가 필요한 실험은 화면을 클릭하거나 재생 버튼을 먼저 누르세요.

## 먼저 해볼 세 가지

1. **노멀 조명:** 포인터로 광원을 움직이고 조명 적용을 바꿔 같은 그림이 어떻게 입체적으로 보이는지 비교합니다.
2. **길 찾기:** 벽 반대편을 클릭하고 캐릭터가 장애물을 돌아가는지 봅니다.
3. **9-slice:** 대화창을 늘려 일반 확대와 모서리 보존의 차이를 비교합니다.

## 기능 지도

| 실험 | 바로 열기 | 바꿔볼 설정 |
| --- | --- | --- |
| 스프라이트 그리기 | [열기](https://silbaram.github.io/ferrum2d/?example=sprite) | 스티커 시트 한 장에서 자른 그림을 골라 끌기, 시트 칸(frame) 바꾸기, 회전·크기·기준점·색·불투명도, 기준점을 축으로 돌리기, 같은 시트라 늘지 않는 드로우 콜, 크기를 바꿔도 귀퉁이가 그대로인 9-slice 메모, 그림 없는 원·점·사각형 도형(primitive) |
| 스프라이트 애니메이션 | [열기](https://silbaram.github.io/ferrum2d/?example=animation) | 마을 광장의 풍차·등불·고양이·아이·상자. 앞으로·거꾸로·왕복, 어긋난 시작 프레임, 프레임별 시간, 멈춤과 한 프레임씩 넘기기, flipX, 한 번 재생과 완료 이벤트 |
| 길 찾기 | [열기](https://silbaram.github.io/ferrum2d/?example=navigation) | 정원 미로에서 흙길·잔디·진흙 비용으로 고른 가장 싼 길, 걷는 중 산울타리·진흙 심기와 다시 찾기, 진흙 비용 |
| 충돌과 트리거 | [열기](https://silbaram.github.io/ferrum2d/?example=collision) | 택배 창고: 벽·선반·움직이는 지게차에 막히고 미끄러지기, 택배 줍기, 검색대 트리거의 들어감·나감과 통과 수, 칸막이를 단단함·트리거로 바꾸기, 충돌 모양과 접촉 표시 |
| 강체 물리 | [열기](https://silbaram.github.io/ferrum2d/?example=rigid-bodies) | 시험 창고의 두 레인에서 나무 상자·고무공·얼음·쇠 드럼통·돌·종이 상자 중 하나씩 골라 같은 충격으로 출발시키고 궤적·시작 속도·되튐·거리 비교, 상자 두 개로 만든 ㄴ자 빔(복합 충돌체) 밀기, 볼록 껍질 쐐기, 멈춘 물체의 잠듦 표시와 잠들기 끄기 |
| 캐릭터 이동 | [열기](https://silbaram.github.io/ferrum2d/?example=movement) | 공사장 옆모습: 계단 한도, 30°·65° 경사, 점프 높이, 크레인 빔 타기, 점프대, 상자를 나르는 컨베이어(표면 속도)와 그 속도, 송풍기 바람(캐릭터 힘)과 세기 |
| 노멀 조명 | [열기](https://silbaram.github.io/ferrum2d/?example=lighting) | 지하 유적에서 포인터를 따라가는 등불과 깜빡이는 횃불, 노멀 맵 돋을새김, 기둥 그림자, 조명을 끈 원본 |
| 후처리 | [열기](https://silbaram.github.io/ferrum2d/?example=postprocess) | 비 오는 네온 거리에서 Bloom·CRT·Vignette·Glitch·픽셀 아트와 겹치기, 강도, 움직임을 멈춘 비교, 후처리 패스 |
| 카메라 | [열기](https://silbaram.github.io/ferrum2d/?example=camera) | 화면 세 개 너비의 항구 마을: 엔진 추적, `CameraRigController` 데드존, 랜드마크 둘러보기(버튼·미니맵), 따라가는 시간, 휠 확대, 월드 경계, 흔들기 |
| 게임 UI 테두리 · 9-slice | [열기](https://silbaram.github.io/ferrum2d/?example=game-ui) | 여관 RPG 창: 9-slice 창틀·막대 틀·버튼, 일반 확대 비교, 가방 칸과 물약 사용, 체력·마나 HUD |
| 타일맵 | [열기](https://silbaram.github.io/ferrum2d/?example=tilemap) | 공원 지도를 붓으로 칠하면 타일 규칙이 길·물가·벽 모양을 고르고 물결 타일이 움직이기, 자동 타일 켜고 끄기, 칸 정보·막는 칸 보기, 타일 위의 나무·가로등 스프라이트 |
| 그리기 레이어 | [열기](https://silbaram.github.io/ferrum2d/?example=layers) | 공원을 걷는 캐릭터가 나무 앞뒤를 지날 때 바뀌는 그리기 순서를 꼬리표로 확인하기. 캐릭터 레이어와 발 위치 정렬 바꾸기, 한 장씩 그리기 재생, 레이어 끄기, 게시판을 눌러 엽서의 정렬 순서 바꾸기 |
| 파티클·VFX | [열기](https://silbaram.github.io/ferrum2d/?example=particles) | 밤 축제 광장의 모닥불·연기·분수·눈과 꽃잎, 밤하늘을 눌러 쏘는 불꽃놀이, 바람과 입자 상한 |
| 공간 오디오 | [열기](https://silbaram.github.io/ferrum2d/?example=audio) | 숲속 공터에서 로봇을 걸려 듣는 시냇물·모닥불·새소리의 방향과 크기, 거리 감쇠·기준 거리·패닝, 들리는 범위 |
| 입력 | [열기](https://silbaram.github.io/ferrum2d/?example=input) | 로봇 훈련장: 키→컨트롤→액션→축 흐름 판, 키보드·게임패드·화면 조작을 같은 액션으로, 누른 순간 도장, 물리 키(code) 대시, 누르고 있다 떼면 신호 링, 클릭 깃발과 키로 취소, 입력 끄기 |
| 씬 전환과 페이드 | [열기](https://silbaram.github.io/ferrum2d/?example=scene-transition) | 마을의 네 장소 이동, 검게·하얗게·색 줄이기 전환, 첫 방문의 그림 로딩과 재사용, 느린 연결 |
| 상호작용과 트리거 | [열기](https://silbaram.github.io/ferrum2d/?example=interaction) | 농장 헛간에서 레버로 문 열기, 열쇠와 잠긴 상자(조건), 팻말, 압력판 트리거, 조작 범위와 길 격자 |
| 저장과 불러오기 | [열기](https://silbaram.github.io/ferrum2d/starter-runtime/?feature=save-load) | 위치·수집 진행 저장/복원·전용 슬롯 삭제 |
| 대화와 퀘스트 | [열기](https://silbaram.github.io/ferrum2d/?example=dialogue) | 골목에서 배달 부탁 수락/거절, 소포 플래그 조건, 목표 두 개, 표정이 바뀌는 초상화 |
| HUD·다국어·접근성 | [열기](https://silbaram.github.io/ferrum2d/?example=hud) | 산 위 관측소 상태판: 게임 안의 한국어·영어, 글자 크기, 대비, 동작 감소, 바람·배터리 경고와 확인 버튼 |
| 사격과 벽 충돌 | [열기](https://silbaram.github.io/ferrum2d/?example=projectiles) | 포탑 시험장에서 포인터로 조준, 일반·관통·반사 탄, 탄이 맞은 자리의 불꽃, 탄 속도 |
| 행동 레시피와 상태 머신 | [열기](https://silbaram.github.io/ferrum2d/?example=behavior-fsm) | 박물관 경비의 순찰·수색·추적 네 상태, 경보 문턱 25·50, 눌러서 옮기는 도둑, 상태 표 |
| 컷신과 동작 감소 | [열기](https://silbaram.github.io/ferrum2d/?example=cutscene) | 새벽 항구를 도는 카메라, 자막·종·뱃고동, 증기선을 따라가는 마지막 이동, 동작 감소와 건너뛰기 |
| 에셋 로딩: 취소와 재시도 | [열기](https://silbaram.github.io/ferrum2d/?example=asset-loading) | 창고 선반 여덟 칸을 파일마다 따로 채우기, 취소·파일 누락·재시도·이어 받기·텍스처 해제 |
| 레벨 스트리밍 | [열기](https://silbaram.github.io/ferrum2d/?example=level-streaming) | 3 × 3 조각 세계를 걸으며 조각 불러오기·해제, 보이는 곳만·지나온 곳 남기기·한 조각 미리 정책, 느린 연결과 늦게 보인 조각, 조각 지도 |
| HD-2D 공간 이동 | [열기](https://silbaram.github.io/ferrum2d/?example=hd2d-movement) | 소나무·가로등이 선 계단식 마당: 경사로·층 전환·승강/수평 발판 탑승, 땅을 눌러 길 찾아 걷기 |
| AI 추적과 전투 | [열기](https://silbaram.github.io/ferrum2d/starter-runtime/?feature=ai-combat) | 장애물 우회·근접 피해·원거리 발사체 |
| 부모·자식 연결 | [열기](https://silbaram.github.io/ferrum2d/?example=attachments) | 수레 → 짐 상자 → 깃발, 수레 → 등불의 연결 나무: 수레 위치/회전, 짐 떼기/다시 싣기, 깃발 부모 바꾸기 |
| HD-2D 조명과 그림자 | [열기](https://silbaram.github.io/ferrum2d/?example=hd2d-shadows) | 해 질 녘 돌마당의 가로등·나무·울타리·마을 사람에 점광원·태양을 비추고 평면·부피 그림자, hard·PCF 경계, 사물 그림자를 비교한다. |
| HD-2D 화면 효과 | [열기](https://silbaram.github.io/ferrum2d/?example=hd2d-effects) | 해 질 녘 마을 모퉁이(불 켜진 집·석등)에 안개·Bloom·AO·DOF·ACES를 따로 켜거나 분위기 묶음으로 적용한다. |
| 지형 파괴와 충돌 갱신 | [열기](https://silbaram.github.io/ferrum2d/?example=destructible-terrain) | 채석장 절벽을 삽과 다이너마이트로 깎아 바위 셋을 광차에 담기, 충돌 청크 갱신 |
| 광선과 영역 찾기 | [열기](https://silbaram.github.io/ferrum2d/?example=physics-queries) | 밤의 박물관 수장고에서 포인터를 따라오는 경비 드론이 광선·원·회전하는 사각형·이동 원·가장 가까운 점으로 충돌체 찾기, 번호 붙은 결과와 접촉 법선, 찾을 대상(분류 mask)·센서 포함·첫 물체만(limit)·방향 바꾸기 |
| 관절 | [열기](https://silbaram.github.io/ferrum2d/?example=joints) | 기계 공방에서 진자·두 줄 간판·모터 톱니·시소·레일 승강기와 평형추로 관절 비교 |
| 고속 충돌 | [열기](https://silbaram.github.io/ferrum2d/?example=fast-collisions) | 유리 시험실에서 두께가 다른 세 판과 스텝 자리 표시로 빠를수록 더 두꺼운 판을 건너뛰는 이유와 연속 충돌 비교 |
| 물리 틱과 보간 | [열기](https://silbaram.github.io/ferrum2d/?example=physics-ticks) | 오락실 에어하키대에서 물리를 10·30·60Hz로 바꾸고 표시 보간을 켜고 끄며, 틱마다 찍힌 퍽 자리와 그리기 명령에서 읽은 멈춘 프레임·가장 큰 건너뜀·그림 지연 비교 |
| 쌓기와 접촉 | [열기](https://silbaram.github.io/ferrum2d/?example=stacking) | 계량실 저울 위에 나무·쇠 상자를 곧은 탑·피라미드·엇갈린 탑으로 쌓고, 엔진이 찾은 접촉점과 솔버가 준 힘 화살표, 저울판에 실린 질량 읽기. 상자를 떨어뜨리고 빼내기 |
| 충돌 분류와 마스크 | [열기](https://silbaram.github.io/ferrum2d/?example=collision-filters) | 유리구슬 공방의 분류 기계에서 빨강·파랑·노랑 구슬이 같은 색 유리문으로만 떨어지고, 초록은 끝 통까지, 유령은 아무것도 막지 않고 방 밖으로. 문을 눌러 통과시키는 색 바꾸기, 구슬끼리 부딪힘 끄고 켜기 |
| 충돌 충격과 효과 | [열기](https://silbaram.github.io/ferrum2d/?example=impacts) | 하역장에 나무·쇠·유리 상자를 떨어뜨리거나 던지면 세게 부딪힐 때만 재질별 소리와 파편, 충격 문턱값·쿨다운·소리 |
| 흔들다리와 사슬 | [열기](https://silbaram.github.io/ferrum2d/?example=rope-bridge) | 협곡의 판자 다리·크레인 사슬·나무 인형에 걸린 관절 하중을 색으로 보고, 끊어지는 힘을 넘은 관절이 끊어지는 것과 밧줄 여유 |
| 차량 | [열기](https://silbaram.github.io/ferrum2d/?example=vehicle) | 바퀴 모터(회전 관절)와 서스펜션(프리즘 관절 스프링)으로 짐 실은 트럭을 몰아 언덕길 달리기, 모터 힘·최고 속도·스프링 강도·짐 |
| 바람과 부력 | [열기](https://silbaram.github.io/ferrum2d/?example=buoyancy) | 항구 물막이에서 나무통·상자·통나무·얼음·돌공이 밀도에 따라 뜨고 가라앉으며 선풍기 바람에 밀리기, 물 밀도·바람 세기. 부력·물 저항·바람은 예제가 매 프레임 지속 힘으로 넣기 |
| 무게중심 | [열기](https://silbaram.github.io/ferrum2d/?example=center-of-mass) | 장난감 공방에서 오뚝이와 비탈 위 짐수레의 무게중심·질량을 바꿔 다시 일어서기와 넘어지기 비교, 무게중심 표시와 수직선 |
| 되감기 | [열기](https://silbaram.github.io/ferrum2d/?example=rewind) | 과학관 전시대의 도미노 장치를 런타임 체크포인트로 되감았다 다시 돌리면 모든 몸체가 틱마다 기록과 비트 단위로 같고 종도 같은 시각에 울림. 도미노를 밀면 기록에서 갈라짐 |
| 픽셀 해상도·좌표 정렬 | [열기](https://silbaram.github.io/ferrum2d/?example=pixel-perfect) | 해 질 녘 산골 철길: 소수점 속도로 달리는 기차·구름·물레방아와 좌표 정렬, 카메라 이동, 160 × 96·320 × 192·4:3 가상 해상도와 레터박스 배경색, 커서의 가상 픽셀과 핀 |
| 도트 후처리 | [열기](https://silbaram.github.io/ferrum2d/?example=pixel-postprocess) | 320 × 192로 그린 등대 해안의 색 단계·디더·스캔라인. 팔레트 교체로 낮·노을·밤, 팔레트 순환으로 물결과 별 |
| 스프라이트 재질 | [열기](https://silbaram.github.io/ferrum2d/?example=sprite-materials) | 경기장을 도는 같은 그림의 로봇 네 대에 텍스처별 팀 색 팔레트, 누르면 번쩍이는 피격 색, 4방향·대각·8방향 외곽선과 색·드로우 콜, 밤·경보·흐리게 색 섞기와 양, 매 프레임 바뀌는 맥박, 더하기 블렌드를 겹쳐 적용하고 재질 값 보기 |
| 많이 그리기 | [열기](https://silbaram.github.io/ferrum2d/?example=mass-draw) | 헤엄치는 물고기 떼에서 아틀라스·종류별 모으기·섞기에 따른 드로우 콜을 그리기 명령 띠로 비교하기, 물고기 수, 확대하면 화면 밖을 건너뛰어 줄어드는 보이는 스프라이트와 전체 지도 |
| 글자 | [열기](https://silbaram.github.io/ferrum2d/?example=text) | 픽셀 글꼴로 그린 역 출발 안내판. 시계, 흐르는 안내, 열차를 따라가는 이름표, 직접 쓰는 안내문과 대체 글자. 글자 크기·색·정렬·자간·줄 간격·그림자가 모든 글에 함께 적용되고, 안내판은 크기에 맞춰 줄과 칸을 다시 배치 |

각 실험은 초기화해 다시 비교할 수 있습니다. 아래 패널의 엔진 탭에서 지금 수치를 고정하면 설정을 바꾼 뒤의 값과 나란히 볼 수 있습니다.
API와 설정값이 필요하면
[공통 상세 참조](../README.md#공통-상세-참조)를, AI에게 기능 구현을 맡기려면 [AI 게임 개발 안내](ai-game-development.md)를 사용하세요.

## 게임과 Studio

| 예제 | 바로 열기 | 해볼 일 |
| --- | --- | --- |
| 탑다운 슈터 | [게임 열기](https://silbaram.github.io/ferrum2d/?example=topdown-shooter) | 이동·조준·발사와 적 웨이브 플레이. 쏠 때마다 총구 섬광, 격추한 드론의 폭발과 바닥 그을음 |
| 플랫포머 | [게임 열기](https://silbaram.github.io/ferrum2d/?example=platformer) | 골짜기를 점프로 건너고 승강기를 타 관측소에 도착하며 별 조각을 모으고, 체크포인트 깃발·점프대·밟을 수 있는 딱정벌레 겪기 |
| 벽돌 깨기 | [게임 열기](https://silbaram.github.io/ferrum2d/?example=breakout) | 패들로 공을 받아 여러 번 맞아야 하는 벽돌과 쇠 벽돌 사이에서 벽돌을 깨고, 떨어지는 캡슐로 넓은 패들·공 셋·느린 공 얻기 |
| 핀볼 | [게임 열기](https://silbaram.github.io/ferrum2d/?example=pinball) | 등대 만 테이블에서 관절 모터 플리퍼로 공을 받아 부표 범퍼·새총·레인 불로 점수 내기, 공 셋 |
| 투석기와 탑 | [게임 열기](https://silbaram.github.io/ferrum2d/?example=catapult) | 투석기의 돌을 끌었다 놓아 잠든 나무 탑을 무너뜨리고, 센 충격·쓰러짐·추락으로 항아리를 깨고 관절에 매단 등의 줄 끊기, 돌 넷 |
| 물리 실험실 | [실험 열기](https://silbaram.github.io/ferrum2d/physics-sandbox/) | 시나리오를 선택해 충돌·재질·관절 비교 |
| 작은 빛의 정원 | [게임 열기](https://silbaram.github.io/ferrum2d/pixel-art/) | 클릭 이동·씨앗 수집, 도트 원본·노멀 조명·팔레트 비교 |
| 2D 등불 정원 | [Studio 열기](https://silbaram.github.io/ferrum2d/studio/?scene=garden) | 씬 배치, 게임 미리보기, 실행 비교 |
| HD-2D 마을 | [Studio 열기](https://silbaram.github.io/ferrum2d/studio/?scene=village) | 입체 장면·카메라·빛을 조정하며 확인 |

Studio 조작과 저장 방식은 [간단 사용법](user-guide.md#studio에서-씬을-바꿔보기)에 있습니다.

## 내 프로젝트로 이어가기

[첫 게임 실행하기](developer-quickstart.md)에서 설치·실행·간단한 설정 변경을 따라 해보세요.
웹 예제는 배포된 개발 소스를 사용하므로 설치한 릴리스의 기능과 다를 수 있습니다.
