import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

const spawnSyncMock = vi.fn();

vi.mock("node:child_process", () => ({
  spawnSync: (...args: unknown[]) => spawnSyncMock(...args),
}));

import { installNpmPackages } from "./install.ts";

describe("installNpmPackages", () => {
  const createdDirs: string[] = [];

  afterEach(() => {
    spawnSyncMock.mockReset();
    vi.unstubAllEnvs();
    for (const dir of createdDirs.splice(0)) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("writes package.json when missing and runs npm install with lockfile flags", () => {
    const dir = join(tmpdir(), `pullfrog-install-test-${Date.now()}`);
    createdDirs.push(dir);
    vi.stubEnv("NPM_REGISTRY", "https://registry.example.test");
    vi.stubEnv("npm_execpath", "/tmp/node/lib/npm-cli.js");
    spawnSyncMock.mockReturnValue({ status: 0, stdout: "", stderr: "" });

    const ok = installNpmPackages({ dir, packages: ["@opencode-ai/plugin@1.18.29"] });

    expect(ok).toBe(true);
    expect(existsSync(join(dir, "package.json"))).toBe(true);
    expect(readFileSync(join(dir, "package.json"), "utf-8")).toBe("{}\n");
    expect(spawnSyncMock).toHaveBeenCalledTimes(1);
    const [cmd, args, opts] = spawnSyncMock.mock.calls[0];
    expect(cmd).toBe(process.execPath);
    expect(args).toEqual([
      "/tmp/node/lib/npm-cli.js",
      "install",
      "--no-audit",
      "--no-fund",
      "--ignore-scripts",
      "--save-exact",
      "--package-lock",
      "--registry=https://registry.example.test",
      "@opencode-ai/plugin@1.18.29",
    ]);
    expect(opts.cwd).toBe(dir);
    expect(opts.env.npm_config_package_lock).toBe("true");
  });

  it("preserves an existing package.json and returns false on failure", () => {
    const dir = join(tmpdir(), `pullfrog-install-test-fail-${Date.now()}`);
    createdDirs.push(dir);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "package.json"), '{"name":"custom"}\n');
    vi.stubEnv("npm_execpath", "/tmp/pnpm.cjs");
    spawnSyncMock.mockReturnValue({ status: 1, stdout: "", stderr: "network error" });

    const ok = installNpmPackages({ dir, packages: ["@opencode-ai/plugin@1.18.29"] });

    expect(ok).toBe(false);
    expect(readFileSync(join(dir, "package.json"), "utf-8")).toBe('{"name":"custom"}\n');
    expect(spawnSyncMock.mock.calls[0][0]).toBe("npm");
  });
});
