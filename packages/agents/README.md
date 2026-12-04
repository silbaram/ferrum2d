# @ferrum2d/agents

Ferrum2D consumer game development용 AI agent, skill, Gemini command, shared harness를 프로젝트에 설치하는 CLI다. Node.js 24 이상이 필요하다.

GitHub Release 생성기로 만든 게임에서는 같은 버전에 고정된 명령을 사용한다.

```bash
npm run ferrum:agents
```

기존 프로젝트에는 공개된 Release의 agents `.tgz` 링크를 사용한다.

```bash
ferrum_agents_url="<GitHub Release의 agents .tgz 다운로드 URL>"
npx --yes --allow-remote=root "$ferrum_agents_url" init --tools codex,claude,gemini
```

이 패키지는 Ferrum2D 엔진 개발용 agent를 설치하지 않는다. 설치 대상은 `@ferrum2d/ferrum-web`을 사용하는 게임 프로젝트다.

설치 내용:

- Codex: `.codex/config.toml`, `.codex/agents/consumer-*.toml`, `.agents/skills/ferrum-consumer-*`
- Claude: `.claude/agents/consumer-*.md`, `.claude/skills/ferrum-consumer-*/SKILL.md`
- Gemini CLI: `.gemini/commands/ferrum/*.toml`, `GEMINI.md`
- Shared harness: `.agents/harness/ferrum-game-development.md`, `.agents/harness/ferrum-runtime-replay.md`, `.agents/harness/ferrum-game-presentation.md`
- 기능 안내서: `.agents/harness/ferrum-feature-guide.md`. 요구사항별 기능·공개 API·사용 조건·버전별 문서와 짧은 설정 예시를 제공한다.

게임 기능을 구현하기 전에 [기능 안내서 원본](templates/shared/.agents/harness/ferrum-feature-guide.md)을 읽고 실제 설치된 runtime 버전/타입과 대조한다. root `AGENTS.md`/`CLAUDE.md`/`GEMINI.md`와 공통 development/presentation harness가 이 안내서로 연결한다. 전체 기능 설명은 이 파일 하나에서 관리한다. 기능 기준은 **엔진 `0.1.0-beta.10`**이다. [해당 버전의 공개 API](https://github.com/silbaram/ferrum2d/blob/ferrum-web-v0.1.0-beta.10/docs/engine/public-api.md)를 확인한다.

설치만 요청한 경우 여기서 마친다. 게임 개발을 시작하면 일곱 역할 중 작업에 맞는 역할을 고르고, 픽셀 자산은 에셋 역할에서 픽셀 아트 스킬을 함께 사용한다.
