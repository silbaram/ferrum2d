import { copyFile, cp, lstat, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { githubRelease, DEFAULT_GITHUB_REPOSITORY } from "../../packages/create-game/bin/github-release.mjs";
import { runReleaseCommand } from "./release-command.mjs";
import { assertStudioFrontendWithoutExamples } from "../validate/check-studio-build-variants.mjs";
import { stageStudioUpdater, updaterSettings } from "./studio-updater.mjs";
import { fileRecord, nativeChecks, readJson, releaseIdentity, requireNewOutput, requireSource, studioManifestName, studioPlatforms, validateEngineBundle, verifyAsset, writeNewBundle } from "./release-distribution.mjs";

export const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const targets = {
  "x86_64-unknown-linux-gnu": { os: "linux", arch: "x64" }, "aarch64-unknown-linux-gnu": { os: "linux", arch: "arm64" },
  "x86_64-pc-windows-msvc": { os: "windows", arch: "x64" }, "aarch64-pc-windows-msvc": { os: "windows", arch: "arm64" },
  "x86_64-apple-darwin": { os: "macos", arch: "x64" }, "aarch64-apple-darwin": { os: "macos", arch: "arm64" },
};

// Tauri names the Debian package after the product name in kebab case
// ("Ferrum2D Studio" -> "ferrum2-d-studio") and has no setting for it.
export const STUDIO_DEB_PACKAGE = "ferrum2d-studio";
// Names published by earlier releases (0.1.0-beta.10); apt replaces them on upgrade.
export const PREVIOUS_STUDIO_DEB_PACKAGES = Object.freeze(["ferrum2-d-studio"]);

/** Debian control text with the release package name and replacement of older names. */
export function studioDebControl(control) {
  const lines = control.replace(/\n+$/, "").split("\n");
  const index = lines.findIndex(line => line.startsWith("Package:"));
  if (index < 0) throw new Error("Studio .deb control file has no Package field");
  if (lines.some(line => /^(Replaces|Conflicts):/.test(line))) {
    throw new Error("Studio .deb control file already declares Replaces/Conflicts");
  }
  lines[index] = `Package: ${STUDIO_DEB_PACKAGE}`;
  const previous = PREVIOUS_STUDIO_DEB_PACKAGES.join(", ");
  lines.push(`Replaces: ${previous}`, `Conflicts: ${previous}`);
  return `${lines.join("\n")}\n`;
}

async function renameStudioDebPackage(installer, temp, invoke) {
  const unpacked = path.join(temp, "deb-root");
  await invoke("dpkg-deb", ["-R", installer, unpacked], { onOutput: undefined });
  const control = path.join(unpacked, "DEBIAN/control");
  await writeFile(control, studioDebControl(await readFile(control, "utf8")));
  const output = path.join(temp, path.basename(installer));
  await invoke("dpkg-deb", ["--root-owner-group", "-b", unpacked, output], { onOutput: undefined });
  return output;
}

export async function sourceIdentity(root = repositoryRoot, run = runReleaseCommand) {
  const commit = (await run("git", ["rev-parse", "HEAD"], { cwd: root })).stdout.trim();
  const dirty = (await run("git", ["status", "--porcelain", "--untracked-files=normal"], { cwd: root })).stdout.length > 0;
  return requireSource({ commit, dirty });
}

export async function studioReleasePlan(options, { root = repositoryRoot, platform = process.platform, arch = process.arch } = {}) {
  if (options.withUpdater && options.noSign) throw Error("--with-updater cannot be combined with --no-sign (Tauri skips updater signing too)");
  const release = githubRelease(options.version, options.repository), native = studioPlatforms[platform];
  if (options.withUpdater && release.repository !== DEFAULT_GITHUB_REPOSITORY) throw Error("The desktop updater uses the official Ferrum2D repository; fork builds require their own updater configuration");
  if (!native || !["x64", "arm64"].includes(arch)) throw new Error("Studio release preparation requires a native Windows/Linux/macOS x64 or arm64 host");
  const base = release.version.split("-beta.")[0], desktop = path.join(root, "apps/studio-desktop");
  for (const [file, expected] of [["packages/ferrum-web/package.json", "@ferrum2d/ferrum-web"], ["apps/studio-desktop/package.json", "@ferrum2d/studio-desktop"]]) {
    const metadata = await readJson(path.join(root, file));
    if (metadata.name !== expected || metadata.private !== true || metadata.version.split("-")[0] !== base)
      throw new Error(`${file} must retain its name, private: true and base version ${base}`);
  }
  const config = await readJson(path.join(desktop, "src-tauri/tauri.conf.json"));
  const cargo = await readFile(path.join(desktop, "src-tauri/Cargo.toml"), "utf8");
  if (config.version.split("-")[0] !== base || cargo.match(/^version\s*=\s*"([^"]+)"/m)?.[1].split("-")[0] !== base)
    throw new Error("Desktop Tauri/Cargo base version must match the engine");
  if (config.productName !== "Ferrum2D Studio" || config.identifier !== "com.ferrum2d.studio")
    throw new Error("Studio releases require the Ferrum2D Studio product name and com.ferrum2d.studio identifier.");
  return { release: releaseIdentity(release), platform: native.name, arch, bundle: native.bundle,
    output: path.resolve(options.output ?? path.join(root, "artifacts/distribution", release.tag, `studio-${native.name}-${arch}`)),
    ...(options.engineBundle ? { engineBundle: path.resolve(options.engineBundle) } : {}),
    prerequisites: platform === "linux" ? ["Rust native toolchain", "pkg-config", "GTK 3", "WebKitGTK 4.1", "Tauri Linux build libraries", "dpkg-deb"] : ["Rust native toolchain", "Tauri platform build prerequisites"],
    signing: options.noSign ? "disabled" : "platform configuration; not verified by this script",
    updater: Boolean(options.withUpdater),
    published: false, manualReleaseGate: { required: true, checks: nativeChecks } };
}

export async function checkStudioPrerequisites({ root = repositoryRoot, platform = process.platform, run = runReleaseCommand } = {}) {
  if (platform === "linux") {
    try { await run("pkg-config", ["--exists", "gtk+-3.0", "webkit2gtk-4.1"], { cwd: root }); }
    catch (error) { throw new Error(`Studio Linux build prerequisites are missing. Install pkg-config, libwebkit2gtk-4.1-dev, libxdo-dev, libssl-dev, libayatana-appindicator3-dev and librsvg2-dev.\n${error.message}`); }
    try { await run("dpkg-deb", ["--version"], { cwd: root }); }
    catch (error) { throw new Error(`Studio Linux release packaging requires dpkg-deb to set the Debian package name.\n${error.message}`); }
  }
  const rust = await run("rustc", ["-vV"], { cwd: root });
  const target = rust.stdout.match(/^host:\s*(\S+)$/m)?.[1], identity = targets[target];
  if (!identity || identity.os !== studioPlatforms[platform]?.name) throw new Error("Studio build requires a supported native Rust host; cross compilation is not supported");
  return { target, identity };
}

/** Builds the current host only. Test context substitutes commands, never a CLI cross-OS override. */
export async function prepareStudioRelease(options, { root = repositoryRoot, platform = process.platform, arch = process.arch, run = runReleaseCommand } = {}) {
  const plan = await studioReleasePlan(options, { root, platform, arch });
  if (options.plan) return plan;
  const updater = updaterSettings(options.withUpdater);
  await requireNewOutput(plan.output);
  const desktop = path.join(root, "apps/studio-desktop"), native = studioPlatforms[platform];
  const invoke = (command, args, extra = {}) => run(command, args, { cwd: root, timeoutMs: 1_800_000, onOutput: options.quiet ? undefined : text => process.stdout.write(text), ...extra });
  const { target, identity } = await checkStudioPrerequisites({ root, platform, run });
  const source = await sourceIdentity(root, run);
  const cargo = JSON.parse((await invoke("cargo", ["metadata", "--manifest-path", path.join(desktop, "src-tauri/Cargo.toml"), "--no-deps", "--locked", "--format-version", "1"], { onOutput: undefined })).stdout);
  if (typeof cargo.target_directory !== "string" || !path.isAbsolute(cargo.target_directory)) throw new Error("Invalid Cargo target directory");
  const bundleRoot = path.join(cargo.target_directory, target, "release/bundle", native.bundle);
  const previous = new Map();
  for (const file of await installerFiles(bundleRoot, native.extension, plan.release.version)) previous.set(file, (await lstat(file)).mtimeMs);
  const temp = await mkdtemp(path.join(os.tmpdir(), "ferrum-studio-release-"));
  const stagedDirectories = [];
  try {
    let sdkAsset;
    if (plan.engineBundle) {
      const manifest = await validateEngineBundle(plan.engineBundle);
      if (manifest.release.repository !== plan.release.repository || manifest.release.version !== plan.release.version ||
          manifest.source.commit !== source.commit || source.dirty || manifest.source.dirty ||
          !manifest.checks.build || !manifest.checks.packageCheck) {
        throw new Error("Studio requires a checked SDK bundle from the same release and clean commit");
      }
      sdkAsset = manifest.assets.find(asset => asset.package === "@ferrum2d/ferrum-web");
      // Extract from the private, checksum-verified copy. Leave the workspace package.json intact.
      await copyFile(path.join(plan.engineBundle, sdkAsset.file), path.join(temp, sdkAsset.file));
      await verifyAsset(temp, sdkAsset);
      await invoke("tar", ["-xzf", sdkAsset.file, "package/pkg", "package/dist"], { cwd: temp });
      for (const directory of ["pkg", "dist"]) {
        const destination = path.join(root, "packages/ferrum-web", directory);
        await mkdir(destination); // Exclusive: cleanup only directories created by this run.
        stagedDirectories.push(destination);
        await cp(path.join(temp, "package", directory), destination, { recursive: true, force: false,
          filter: async entry => {
            const stat = await lstat(entry);
            if (!stat.isFile() && !stat.isDirectory()) throw new Error(`Unexpected SDK runtime entry: ${entry}`);
            return true;
          } });
      }
      // wasm-pack normally creates this ignore file; it is intentionally excluded from SDK tarballs.
      await writeFile(path.join(root, "packages/ferrum-web/pkg/.gitignore"), "*\n", { flag: "wx" });
    } else if (!options.reuseRuntimeBuild) {
      await invoke("pnpm", ["build:wasm"]);
      await invoke("pnpm", ["--filter", "@ferrum2d/ferrum-web", "build"]);
    }
    const runtime = await fileRecord(path.join(root, "packages/ferrum-web/pkg/ferrum_core_bg.wasm"));
    const icons = path.join(temp, "icons");
    await invoke("pnpm", ["--filter", "@ferrum2d/studio-desktop", "exec", "tauri", "icon", path.join(desktop, "app-icon.svg"), "--output", icons]);
    const iconFiles = ["32x32.png", "128x128.png", "128x128@2x.png", "icon.ico", "icon.icns"].map(file => path.join(icons, file));
    for (const file of iconFiles) await fileRecord(file);
    const config = { version: plan.release.version, bundle: { icon: iconFiles, createUpdaterArtifacts: Boolean(updater) },
      ...(updater ? { plugins: { updater: { pubkey: updater.publicKey, endpoints: [] } } } : {}) };
    await writeFile(path.join(temp, "release-config.json"), JSON.stringify(config));
    const started = Date.now();
    // Cached signatures must never be mistaken for output from this invocation.
    if (updater) {
      const directory = path.join(cargo.target_directory, target, "release/bundle", platform === "linux" ? "appimage" : platform === "darwin" ? "macos" : "nsis");
      for (const entry of await readdir(directory).catch(error => { if (error.code === "ENOENT") return []; throw error; })) {
        if (entry.endsWith(".sig")) await rm(path.join(directory, entry));
      }
    }
    await invoke("pnpm", ["--filter", "@ferrum2d/studio-desktop", "exec", "tauri", "build", "--target", target,
      "--bundles", updater && platform === "linux" ? "deb,appimage" : updater && platform === "darwin" ? "dmg,app" : native.bundle,
      "--ci", "--config", JSON.stringify(config), ...(options.noSign ? ["--no-sign"] : []), "--", "--locked"],
      { env: { ...process.env, VITE_FERRUM_RELEASE_VERSION: plan.release.version } });
    const installers = [];
    for (const file of await installerFiles(bundleRoot, native.extension, plan.release.version)) {
      const stamp = await lstat(file);
      if (stamp.mtimeMs >= started - 1000 && previous.get(file) !== stamp.mtimeMs) installers.push(file);
    }
    if (installers.length === 0) throw new Error("Installer was not produced by this build; refusing stale output");
    if (installers.length !== 1) throw new Error(`Expected exactly one fresh ${plan.release.version} ${native.bundle} installer, found ${installers.length}`);
    const frontend = path.join(root, "apps/studio/dist");
    await fileRecord(path.join(frontend, "index.html"));
    // Installed Studio starts from a new scene; bundled examples belong to the web demo only.
    await assertStudioFrontendWithoutExamples(frontend);
    const wasm = await filesWithExtension(frontend, "wasm");
    if (!(await Promise.all(wasm.map(fileRecord))).some(file => file.sha256 === runtime.sha256)) throw new Error("Packaged frontend does not contain the current engine Wasm");
    const after = await sourceIdentity(root, run);
    if (after.commit !== source.commit || after.dirty !== source.dirty) throw new Error("Source identity changed during the studio build; prepare again from one source tree");
    const stage = path.join(temp, "bundle"); await mkdir(stage);
    const file = `ferrum2d-studio-${plan.release.version}-${identity.os}-${identity.arch}.${native.extension}`;
    const installer = native.extension === "deb" ? await renameStudioDebPackage(installers[0], temp, invoke) : installers[0];
    const original = await fileRecord(installer);
    await copyFile(installer, path.join(stage, file));
    const asset = await fileRecord(path.join(stage, file));
    if (asset.sha256 !== original.sha256) throw new Error("Installer changed during staging");
    const updateAssets = updater ? await stageStudioUpdater({ bundleRoot: path.join(cargo.target_directory, target, "release/bundle"),
      stage, release: plan.release, platform: identity, started, fileRecord }) : undefined;
    const manifest = { format: "ferrum2d.studio-release.bundle", version: 1, release: plan.release, source, published: false,
      platform: { ...identity, target, bundle: native.bundle },
      runtime: { package: "@ferrum2d/ferrum-web", releaseVersion: plan.release.version, wasmSha256: runtime.sha256,
        ...(sdkAsset ? { tarballSha256: sdkAsset.sha256 } : {}) },
      checks: { nativeBuild: true, frontendWasm: true, iconGeneration: true, nativeGui: "not-run", signing: "not-verified" },
      signingRequested: options.noSign ? false : "platform-default", manualReleaseGate: plan.manualReleaseGate,
      assets: [{ ...asset, url: `${githubRelease(plan.release.version, plan.release.repository).baseUrl}/${file}` }],
      ...(updateAssets ? { updater: updateAssets } : {}) };
    const manifestName = studioManifestName(identity.os, identity.arch);
    await writeFile(path.join(stage, manifestName), `${JSON.stringify(manifest, null, 2)}\n`);
    await writeFile(path.join(stage, `STUDIO_SHA256SUMS-${identity.os}-${identity.arch}`), `${asset.sha256}  ${file}\n`);
    await writeFile(path.join(stage, `STUDIO_INSTALL-${identity.os}-${identity.arch}.md`),
      `# Ferrum2D Studio ${plan.release.version}\n\n${file}\n\n${identity.os}/${identity.arch}용 설치 파일이다. 파일 → 프로젝트 열기로 게임 폴더를 연다.\n` +
      `public/scene-authoring.json과 public/assets를 사용한다. 미리보기 엔진을 내장하며 SDK/Node/Rust 별도 설치가 필요하지 않다.\n` +
      `Studio 업데이트는 studio-updater 채널과 서명 검증을 사용한다. OS별 설치 검증은 별도다.\n` +
      `실제 설치·파일 선택·저장/재열기·렌더링 및 서명 상태는 공개 전에 확인해야 한다. 이 묶음은 아직 공개되지 않았다.\n`);
    await writeNewBundle(stage, plan.output, manifestName);
    return { output: plan.output, manifest };
  } finally {
    await Promise.all([...stagedDirectories, temp].map(directory => rm(directory, { recursive: true, force: true })));
  }
}

async function filesWithExtension(root, extension) {
  const entries = await readdir(root, { withFileTypes: true }).catch(error => { if (error.code === "ENOENT") return []; throw error; });
  const result = [];
  for (const entry of entries) {
    if (entry.isSymbolicLink()) throw new Error(`Symlinks are not supported in build output: ${entry.name}`);
    const file = path.join(root, entry.name);
    if (entry.isDirectory()) result.push(...await filesWithExtension(file, extension));
    else if (entry.isFile() && entry.name.endsWith(`.${extension}`)) result.push(file);
  }
  return result.sort();
}
async function installerFiles(root, extension, version) {
  // Match a version field, not beta.10, a suffix of 10.1.0-beta.1, or (for a stable 1.0.0) a 1.0.0-beta.1 leftover.
  const field = new RegExp(`(?:^|[_-])${version.replaceAll(".", "\\.")}(?=[_.]|-(?!beta\\.))`);
  return (await filesWithExtension(root, extension)).filter(file => field.test(path.basename(file)));
}
