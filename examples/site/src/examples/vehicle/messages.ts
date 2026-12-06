export const vehicleCopy = {
  title: { ko: "차량", en: "Vehicle" },
  summary: {
    ko: "짐을 실은 트럭을 몰고 울퉁불퉁한 언덕길을 달리며, 바퀴를 돌리는 모터와 차체를 받치는 서스펜션을 관절로 만드는 법을 봅니다.",
    en: "Drive a loaded truck over a bumpy hill road and see how joints make the motors that turn the wheels and the suspension that holds the body up.",
  },
  observe: [
    {
      ko: "서 있을 때도 스프링은 차체와 짐의 무게만큼 눌려 있습니다. 쇠 상자를 싣거나 스프링을 무르게 하면 상태 막대의 서스펜션 압축이 커지고, 단단하게 하면 작아지는 대신 요철에서 바퀴가 더 자주 뜹니다.",
      en: "Even standing still the springs are squeezed by the weight of the body and the cargo. Load the iron crate or soften the springs and the suspension squeeze in the status bar grows; stiffen them and it shrinks, but the wheels leave the road more often over bumps.",
    },
    {
      ko: "모터 힘은 바퀴가 낼 수 있는 가장 큰 회전력이고, 최고 속도는 모터가 따라가려는 바퀴의 회전 속도입니다. 힘을 줄이면 긴 오르막에서 느려지고, 쇠 상자까지 실으면 끝내 멈춰 뒤로 밀려 내려옵니다.",
      en: "Motor power is the most torque a wheel can put out, and top speed is the wheel speed the motor tries to reach. Turn the power down and the truck slows on the long climb; add the iron crate and it stalls and rolls back down.",
    },
    {
      ko: "언덕 꼭대기나 턱을 빠르게 넘으면 두 바퀴가 모두 떠서 이벤트 탭에 점프가 남습니다. 짐칸의 상자는 묶여 있지 않고 뒷문도 낮아서, 최고 속도를 올려 요철을 달리면 떨어지기도 합니다.",
      en: "Take a crest or the drop fast and both wheels leave the road, which the Events tab records as a jump. The crate is not tied down and the tailgate is low, so at a higher top speed the bumps can throw it off.",
    },
  ],
  about: {
    useCase: {
      ko: "자동차·수레·탱크처럼 바퀴가 모터로 굴러가고 차체가 스프링 위에 얹힌 탈것을 물리로 만들 때",
      en: "Build vehicles such as cars, carts, and tanks whose wheels are driven by motors and whose body rides on springs.",
    },
    steps: [
      { ko: "→ 또는 D를 누르고 있으면 앞으로, ← 또는 A면 뒤로 갑니다. 손을 떼면 천천히 멈추고, 반대쪽 키를 누르면 브레이크가 걸립니다.", en: "Hold → or D to drive forward and ← or A to back up. Let go and the truck rolls to a stop; press the other way to brake." },
      { ko: "짐과 스프링 강도를 바꾸며 서 있을 때와 요철을 넘을 때 서스펜션 압축과 바퀴 접지를 비교하세요.", en: "Change the cargo and the spring stiffness, and compare the suspension squeeze and wheel contact standing still and over the bumps." },
      { ko: "모터 힘과 최고 속도를 바꿔 긴 오르막을 넘어 결승 깃발까지 달려 보세요. 도착하면 걸린 시간이 이벤트 탭에 남고, R을 누르면 출발점으로 돌아갑니다.", en: "Change the motor power and top speed and drive over the long climb to the checkered flag. The Events tab records the time it took, and R takes you back to the start." },
    ],
    reading: {
      ko: "트럭은 차체·축 둘·바퀴 둘의 다섯 몸체입니다. 축은 차체에 위아래로만 미끄러지는 프리즘 관절로 붙고, 그 모터가 목표 위치 0으로 돌아가려는 힘(강도 × 벗어난 거리 + 감쇠 × 속도)이 스프링과 쇼크 업소버 노릇을 합니다. 한계는 10만큼 들어가고 6만큼 처지게 둡니다. "
        + "바퀴는 축에 회전 관절로 붙고, 그 모터는 목표 회전 속도를 따라가되 모터 힘(maxForce)을 넘는 회전력은 내지 않습니다. 키를 누르고 뗄 때마다 두 바퀴 관절에 새 설정을 넣으며(updateUnifiedPhysicsJoint), 키를 떼면 힘의 10%로 0을 따라가 천천히 멈춥니다. "
        + "스프링 강도도 같은 방법으로 달리는 중에 바꾸며, 감쇠는 강도에 맞춰 함께 바꿔 한 번 출렁이고 자리를 잡게 합니다. "
        + "서스펜션 압축은 축이 차체 쪽으로 들어간 거리를 한계(10)에 대한 비율로 보이고, 바퀴 접지는 물리 엔진이 보고하는 지금 맞닿은 콜라이더 쌍에 바퀴가 있는지로 정합니다. 바퀴는 땅하고만 부딪게 해 두었습니다. "
        + "길은 16 간격으로 잰 높이를 잇는 볼록 조각 160개를 몸체 셋에 나눠 담았습니다. 카메라는 차체를 따라가되 길 밖은 비추지 않습니다. "
        + "고르지 않은 상자는 화면 밖 선반에 있고, 짐을 바꾸면 예제가 고른 상자를 차와 같은 속도로 짐칸에 옮겨 놓습니다.",
      en: "The truck is five bodies: the body, two axles, and two wheels. Each axle is fixed to the body by a prismatic joint that only slides up and down, and that joint's motor pulls back toward position 0 (stiffness × offset + damping × speed), which acts as the spring and the shock absorber. Its limits let the axle rise 10 into the body and drop 6. "
        + "Each wheel turns on its axle on a revolute joint whose motor chases a target spin speed but puts out no more torque than the motor power (maxForce). Each time you press or release a key the two wheel joints get new settings (updateUnifiedPhysicsJoint); with no key held they chase 0 at 10% of the power, so the truck rolls to a stop. "
        + "The spring stiffness changes the same way while driving, and the damping changes with it so the body bounces once and settles. "
        + "Suspension squeeze is how far each axle has risen into the body as a share of its limit (10), and wheel contact is whether a wheel is in the physics engine's list of touching collider pairs. The wheels collide with nothing but the ground. "
        + "The road is 160 convex pieces joining heights measured every 16 units, split across three bodies. The camera follows the body but never shows past the road's ends. "
        + "The crate you did not pick waits on a shelf out of view; changing the cargo moves the chosen crate into the bed at the truck's speed.",
    },
  },
  api: [
    { name: "physics.joints", text: {
      ko: "축을 차체에 잇는 프리즘 관절(한계와 스프링 모터)과 바퀴를 축에 잇는 회전 관절(속도 모터)을 씬 문서에 적습니다.",
      en: "Writes the prismatic joints that tie the axles to the body (limits and a spring motor) and the revolute joints that tie the wheels to the axles (a speed motor) in the scene document.",
    } },
    { name: "engine.updateUnifiedPhysicsJoint", text: {
      ko: "키를 누르고 뗄 때 바퀴 모터의 목표 속도와 힘을, 스프링 강도를 바꿀 때 축 모터의 강도와 감쇠를 바꿉니다.",
      en: "Changes the wheel motors' target speed and torque when a key is pressed or released, and the axle motors' stiffness and damping when the spring stiffness changes.",
    } },
    { name: "engine.queryUnifiedPhysicsCollisionPairs", text: {
      ko: "지금 맞닿은 콜라이더 쌍을 읽어 바퀴마다 땅에 닿았는지 봅니다.",
      en: "Reads the collider pairs touching now to tell whether each wheel is on the ground.",
    } },
    { name: "engine.queryUnifiedPhysicsBodyStates", text: {
      ko: "차체·축·바퀴·상자의 위치와 속도를 읽어 속도, 거리, 서스펜션 압축, 짐 상태를 셉니다.",
      en: "Reads the positions and velocities of the body, axles, wheels, and crates for speed, distance, suspension squeeze, and the cargo state.",
    } },
    { name: "view.setCamera", text: {
      ko: "카메라가 차체를 따라가되 길 양 끝을 넘지 않게 합니다.",
      en: "Has the camera follow the body without going past either end of the road.",
    } },
  ],
};

export const vehicleControls = {
  power: { ko: "모터 힘", en: "Motor Power" },
  top: { ko: "최고 속도(km/h)", en: "Top Speed (km/h)" },
  stiffness: { ko: "스프링 강도", en: "Spring Stiffness" },
  cargoLabel: { ko: "짐", en: "Cargo" },
  cargoKinds: {
    none: { ko: "없음", en: "None" },
    wood: { ko: "나무 상자", en: "Crate" },
    iron: { ko: "쇠 상자", en: "Iron Crate" },
  },
  hint: { ko: "←·→ 또는 A·D로 달리고 R로 출발점에 돌아갑니다. 터치 화면에서는 조이스틱과 R 단추를 씁니다.", en: "Drive with ← → or A D, and press R to go back to the start. On a touch screen use the joystick and the R button." },
  marks: { ko: "스프링과 접지", en: "Springs and Contact" },
  speed: { ko: "속도", en: "Speed" },
  distance: { ko: "거리", en: "Distance" },
  contact: { ko: "바퀴 접지", en: "Wheel Contact" },
  compression: { ko: "서스펜션 압축", en: "Suspension Squeeze" },
  cargo: { ko: "짐", en: "Cargo" },
  cargoState: {
    on: { ko: "실음", en: "On board" },
    lost: { ko: "떨어짐", en: "Lost" },
    none: { ko: "없음", en: "None" },
  },
  rear: { ko: "뒤", en: "rear" },
  front: { ko: "앞", en: "front" },
  down: { ko: "닿음", en: "on" },
  up: { ko: "뜸", en: "off" },
  events: {
    air: { ko: "점프", en: "Jump" },
    lost: { ko: "짐 떨어짐", en: "Cargo lost" },
    flip: { ko: "뒤집힘", en: "Rolled over" },
    finish: { ko: "도착", en: "Finished" },
    load: { ko: "짐 실음", en: "Cargo loaded" },
    unload: { ko: "짐 내림", en: "Cargo removed" },
  },
};
