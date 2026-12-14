import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { installBundledSkills } from "./skills.ts";

describe("installBundledSkills", () => {
  const createdDirs: string[] = [];

  afterEach(() => {
    for (const dir of createdDirs.splice(0)) {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("writes bundled skills to .claude and .agents without creating $HOME/.opencode", () => {
    const home = join(tmpdir(), `pullfrog-skills-test-${Date.now()}`);
    createdDirs.push(home);
    mkdirSync(home, { recursive: true });

    installBundledSkills({ home });

    expect(existsSync(join(home, ".opencode"))).toBe(false);
    expect(readFileSync(join(home, ".claude", "skills", "git-archaeology", "SKILL.md"), "utf8")).toContain(
      "git-archaeology"
    );
    expect(readFileSync(join(home, ".agents", "skills", "git-archaeology", "SKILL.md"), "utf8")).toContain(
      "git-archaeology"
    );
  });
});
