import { describe, expect, it, vi } from "vitest";

import {
  bytesToBase64,
  checkFileExists,
  createAtomicTopicCommit,
  createBlob,
  createCommit,
  createTree,
  getBranchHeadCommitSha,
  getCommitTreeSha,
  updateBranchReference
} from "../../src/lib/github";

const config = {
  token: "ghp_test",
  owner: "aisuyi",
  repo: "linuxdo-sync",
  branch: "main"
};

describe("github helpers", () => {
  it("encodes bytes to base64", () => {
    expect(bytesToBase64(new TextEncoder().encode("hello"))).toBe("aGVsbG8=");
  });

  it("checks whether a file exists", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ path: "posts/1/index.md" }), { status: 200 }))
      .mockResolvedValueOnce(new Response("Not Found", { status: 404 }));

    await expect(checkFileExists(fetchImpl, config, "posts/1/index.md")).resolves.toBe(true);
    await expect(checkFileExists(fetchImpl, config, "posts/2/index.md")).resolves.toBe(false);

    expect(fetchImpl).toHaveBeenNthCalledWith(
      1,
      "https://api.github.com/repos/aisuyi/linuxdo-sync/contents/posts/1/index.md?ref=main",
      expect.any(Object)
    );
  });

  it("reads branch head and commit tree shas", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ object: { sha: "commit-sha" } }), { status: 200 })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ tree: { sha: "tree-sha" } }), { status: 200 })
      );

    await expect(getBranchHeadCommitSha(fetchImpl, config)).resolves.toBe("commit-sha");
    await expect(getCommitTreeSha(fetchImpl, config, "commit-sha")).resolves.toBe("tree-sha");
  });

  it("creates blobs, trees, commits and updates refs", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ sha: "blob-sha" }), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ sha: "tree-sha" }), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ sha: "commit-sha" }), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 200 }));

    await expect(
      createBlob(fetchImpl, config, new TextEncoder().encode("hello"))
    ).resolves.toBe("blob-sha");
    await expect(
      createTree(fetchImpl, config, "base-tree", [
        { path: "posts/1/index.md", mode: "100644", type: "blob", sha: "blob-sha" }
      ])
    ).resolves.toBe("tree-sha");
    await expect(
      createCommit(fetchImpl, config, "sync", "tree-sha", "parent-sha")
    ).resolves.toBe("commit-sha");
    await expect(updateBranchReference(fetchImpl, config, "commit-sha")).resolves.toBeUndefined();
  });

  it("creates one atomic topic commit", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ object: { sha: "parent-commit" } }), { status: 200 })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ tree: { sha: "base-tree" } }), { status: 200 })
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({ sha: "blob-1" }), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ sha: "blob-2" }), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ sha: "tree-1" }), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ sha: "commit-1" }), { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { status: 200 }));

    await expect(
      createAtomicTopicCommit(fetchImpl, config, "sync linux.do topic 1: Title", [
        { path: "posts/1/index.md", bytes: new TextEncoder().encode("# Title") },
        { path: "posts/1/index.html", bytes: new TextEncoder().encode("<h1>Title</h1>") }
      ])
    ).resolves.toBe("commit-1");

    expect(fetchImpl).toHaveBeenLastCalledWith(
      "https://api.github.com/repos/aisuyi/linuxdo-sync/git/refs/heads/main",
      expect.objectContaining({
        method: "PATCH"
      })
    );
  });
});
