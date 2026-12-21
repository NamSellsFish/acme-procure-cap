import {
  CopilotClient,
  createAttributedPermissionResult,
  type AttributedPermissionResult,
  type PermissionRequest,
  type PermissionRequestResult
} from "@github/copilot-sdk";
import { execFileSync, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { isAbsolute, join, relative, resolve, sep } from "node:path";

const issue = 512;
const frozenContractSha = "b3882d9efb412ab1436cf26ef6516eff5e1e8bcd";
const correlationId = `orch-issue-${issue}-${randomUUID()}`;
const repositoryRoot = resolve(__dirname, "..");
const lockFile = join(repositoryRoot, "artifacts", "task-locks.json");
const artifactDirectory = join(repositoryRoot, "artifacts");
const outputLimit = 8000;

interface AgentSpec {
  name: string;
  displayName: string;
  branch: string;
  worktree: string;
  allowedFiles: string[];
  description: string;
  prompt: string;
}

interface CheckResult {
  command: string;
  success: boolean;
  exitCode: number | null;
  output: string;
}

const agents: AgentSpec[] = [
  {
    name: "cap-backend-specialist",
    displayName: "CAP TypeScript Backend Agent",
    branch: "agent/cap-backend/issue-512-supplier-risk",
    worktree: join(repositoryRoot, ".worktrees", "cap-backend"),
    allowedFiles: ["srv/risk-service.ts", "test/risk-service.test.ts"],
    description: "Implements the supplier-risk handler and focused backend tests.",
    prompt:
      "Implement Issue #512 against the frozen OData V4 contract in this worktree only. " +
      "You may edit only srv/risk-service.ts and test/risk-service.test.ts. " +
      "Do not edit CDS, UI5, package manifests, security descriptors, or other files. " +
      "Do not run shell commands or create commits; the orchestrator runs validation."
  },
  {
    name: "sapui5-frontend-specialist",
    displayName: "SAPUI5 TypeScript Frontend Agent",
    branch: "agent/ui5-frontend/issue-512-supplier-risk",
    worktree: join(repositoryRoot, ".worktrees", "ui5-frontend"),
    allowedFiles: [
      "app/orders-ui/webapp/view/fragments/SupplierRiskCard.fragment.xml",
      "app/orders-ui/webapp/controller/SupplierRiskPopover.ts",
      "app/orders-ui/webapp/i18n/i18n.properties",
      "app/orders-ui/webapp/i18n/i18n_de.properties"
    ],
    description: "Implements the Supplier Risk Card in the isolated UI5 worktree.",
    prompt:
      "Implement the Supplier Risk Card for Issue #512 against the frozen OData V4 contract. " +
      "You may edit only app/orders-ui/webapp/view/fragments/SupplierRiskCard.fragment.xml, " +
      "app/orders-ui/webapp/controller/SupplierRiskPopover.ts, and the two app/orders-ui/webapp/i18n locale files. " +
      "Do not edit the manifest, CDS, backend, package manifests, security descriptors, or other files. " +
      "Do not run shell commands or create commits; the orchestrator runs validation."
  }
];

const terminal = process.stdin.isTTY && process.stdout.isTTY
  ? createInterface({ input: process.stdin, output: process.stdout })
  : undefined;
let permissionQueue: Promise<void> = Promise.resolve();

function runGit(worktree: string, args: string[]): string {
  return execFileSync("git", ["-C", worktree, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"]
  }).trim();
}

function assertWorktree(spec: AgentSpec): void {
  if (!existsSync(spec.worktree)) {
    throw new Error(`Missing worktree for ${spec.name}: ${spec.worktree}`);
  }

  const root = runGit(spec.worktree, ["rev-parse", "--show-toplevel"]);
  const branch = runGit(spec.worktree, ["branch", "--show-current"]);
  const head = runGit(spec.worktree, ["rev-parse", "HEAD"]);
  const status = runGit(spec.worktree, ["status", "--porcelain", "--untracked-files=all"]);

  if (resolve(root) !== resolve(spec.worktree)) {
    throw new Error(`${spec.name} path is not the expected worktree root.`);
  }
  if (branch !== spec.branch) {
    throw new Error(`${spec.name} must use branch ${spec.branch}; found ${branch}.`);
  }
  if (head !== frozenContractSha) {
    throw new Error(`${spec.name} must start at ${frozenContractSha}; found ${head}.`);
  }
  if (status.length > 0) {
    throw new Error(`${spec.name} worktree must be clean before orchestration:\n${status}`);
  }
}

function acquireTaskLock(): () => void {
  mkdirSync(artifactDirectory, { recursive: true });

  const lockContents = JSON.stringify(
    {
      issue,
      correlationId,
      pid: process.pid,
      startedAt: new Date().toISOString()
    },
    null,
    2
  );

  try {
    writeFileSync(lockFile, lockContents, { encoding: "utf8", flag: "wx" });
  } catch (error) {
    if (getErrorCode(error) === "EEXIST") {
      let existingLock = "unreadable lock contents";
      try {
        existingLock = readFileSync(lockFile, "utf8");
      } catch {
        // Preserve the lock error and avoid removing a lock owned by another run.
      }
      throw new Error(
        `An orchestration lock already exists at ${lockFile}. ` +
        `Verify its owner is no longer running before removing it.\n${existingLock}`
      );
    }
    throw error;
  }

  return () => {
    const currentLock = readFileSync(lockFile, "utf8");
    if (currentLock.includes(correlationId)) {
      unlinkSync(lockFile);
    }
  };
}

function getErrorCode(error: unknown): string | undefined {
  if (typeof error === "object" && error !== null && "code" in error &&
      typeof error.code === "string") {
    return error.code;
  }
  return undefined;
}

function resolveRequestedPath(worktree: string, path: string): string {
  return isAbsolute(path) ? resolve(path) : resolve(worktree, path);
}

function isWithinDirectory(directory: string, candidate: string): boolean {
  const pathFromDirectory = relative(directory, candidate);
  return pathFromDirectory === "" ||
    (pathFromDirectory !== ".." &&
      !pathFromDirectory.startsWith(`..${sep}`) &&
      !isAbsolute(pathFromDirectory));
}

function isAllowedWrite(spec: AgentSpec, fileName: string): boolean {
  const requestedPath = resolveRequestedPath(spec.worktree, fileName);
  return spec.allowedFiles.some(
    (allowedFile) => resolve(spec.worktree, allowedFile) === requestedPath
  );
}

async function decidePermission(
  spec: AgentSpec,
  request: PermissionRequest
): Promise<PermissionRequestResult | AttributedPermissionResult> {
  if (request.managedApprovalRequired) {
    return { kind: "reject", feedback: "Managed policy requires human approval." };
  }

  if (request.kind === "read") {
    const requestedPath = resolveRequestedPath(
      spec.worktree,
      request.resolvedPath ?? request.path
    );
    if (!request.requestSandboxBypass &&
        isWithinDirectory(spec.worktree, requestedPath)) {
      return { kind: "approve-once" };
    }
    return { kind: "reject", feedback: "Read is outside the assigned worktree or requests bypass." };
  }

  if (request.kind === "write") {
    if (request.requestSandboxBypass || !isAllowedWrite(spec, request.resolvedPath ?? request.fileName)) {
      return { kind: "reject", feedback: "Write is outside this agent's explicit file allowlist." };
    }
    if (!terminal) {
      return { kind: "reject", feedback: "Interactive approval is unavailable; write denied." };
    }

    console.log(`\n${spec.name} requests a file write: ${request.fileName}`);
    console.log(`${request.intention}\n${request.diff.slice(0, outputLimit)}`);
    if (request.diff.length > outputLimit) {
      console.log("[Diff truncated for approval display.]");
    }
    const answer = await terminal.question("Approve this write once? [y/N] ");
    const approved = answer.trim().toLowerCase() === "y";
    return createAttributedPermissionResult(
      approved
        ? { kind: "approve-once", approvedInteractively: true }
        : { kind: "reject", feedback: "Operator denied the write." },
      {
        source: "human_response",
        responseCapability: "interactive",
        surface: "sdk",
        outcome: "prompted_user"
      }
    );
  }

  return { kind: "reject", feedback: `Tool permission '${request.kind}' is not allowed.` };
}

function requestPermission(
  spec: AgentSpec,
  request: PermissionRequest
): Promise<PermissionRequestResult | AttributedPermissionResult> {
  const decision = permissionQueue.then(() => decidePermission(spec, request));
  permissionQueue = decision.then(() => undefined, () => undefined);
  return decision;
}

function collectChangedFiles(spec: AgentSpec): string[] {
  const toLines = (output: string): string[] =>
    output ? output.split(/\r?\n/).map((line) => line.trim()).filter(Boolean) : [];
  const changed = toLines(runGit(spec.worktree, ["diff", "--name-only", frozenContractSha, "--"]));
  const untracked = toLines(runGit(spec.worktree, ["ls-files", "--others", "--exclude-standard"]));
  return [...new Set([...changed, ...untracked])].sort();
}

function runCheck(worktree: string, npmArgs: string[]): CheckResult {
  const command = `npm ${npmArgs.join(" ")}`;
  const isWindows = process.platform === "win32";
  const result = spawnSync(
    isWindows ? (process.env.ComSpec ?? "cmd.exe") : "npm",
    isWindows ? ["/d", "/s", "/c", `npm.cmd ${npmArgs.join(" ")}`] : npmArgs,
    { cwd: worktree, encoding: "utf8", timeout: 180_000 }
  );
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}${result.error?.message ?? ""}`;

  return {
    command,
    success: result.status === 0 && !result.error,
    exitCode: result.status,
    output: output.length > outputLimit
      ? `${output.slice(-outputLimit)}\n[Earlier output truncated.]`
      : output
  };
}

function runChecks(spec: AgentSpec): CheckResult[] {
  const commands = [
    ["run", "cds-typer"],
    ["run", "ts-typecheck"],
    ["test"],
    ["run", "lint"]
  ];
  if (spec.name === "sapui5-frontend-specialist") {
    commands.push(["run", "lint:ui5"]);
  }
  return commands.map((command) => runCheck(spec.worktree, command));
}

function checkAllowedFiles(spec: AgentSpec, changedFiles: string[]): string[] {
  return changedFiles.filter((file) => !spec.allowedFiles.includes(file));
}

async function runMultiAgentDelivery(): Promise<void> {
  const releaseTaskLock = acquireTaskLock();
  let client: CopilotClient | undefined;

  try {
    for (const spec of agents) {
      assertWorktree(spec);
    }

    const runningClient = new CopilotClient();
    client = runningClient;
    await runningClient.start();
    const sessions = await Promise.all(
      agents.map((spec) =>
        runningClient.createSession({
          workingDirectory: spec.worktree,
          trustWorkingDirectory: "session",
          customAgentsLocalOnly: true,
          agent: spec.name,
          customAgents: [
            {
              name: spec.name,
              displayName: spec.displayName,
              description: spec.description,
              tools: ["view", "edit", "grep"],
              prompt: spec.prompt
            }
          ],
          sandboxConfig: {
            enabled: true,
            addCurrentWorkingDirectory: false,
            allowBypass: false,
            userPolicy: {
              filesystem: {
                readwritePaths: [spec.worktree],
                deniedPaths: agents
                  .filter((other) => other.name !== spec.name)
                  .map((other) => other.worktree)
              }
            }
          },
          onPermissionRequest: (request) => requestPermission(spec, request)
        })
      )
    );

    const runs = await Promise.allSettled(
      sessions.map((session, index) =>
        session.sendAndWait(
          {
            prompt:
              `[correlation_id=${correlationId}] [contractSha=${frozenContractSha}] ` +
              `Implement Issue #${issue} as ${agents[index].name} in your assigned worktree only.`
          },
          20 * 60 * 1000
        )
      )
    );

    const agentResults = agents.map((spec, index) => {
      const run = runs[index];
      const response = run.status === "fulfilled" ? run.value?.data.content ?? null : null;
      const changedFiles = collectChangedFiles(spec);
      const filesOutsideAllowlist = checkAllowedFiles(spec, changedFiles);
      const checks = runChecks(spec);

      return {
        name: spec.name,
        branch: spec.branch,
        worktree: relative(repositoryRoot, spec.worktree),
        completed: run.status === "fulfilled" && response !== null,
        response: response ?? (run.status === "rejected"
          ? String(run.reason)
          : "No assistant response received."),
        changedFiles,
        filesOutsideAllowlist,
        checks
      };
    });

    const capResult = agentResults.find((result) => result.name === "cap-backend-specialist");
    const ui5Result = agentResults.find((result) => result.name === "sapui5-frontend-specialist");
    const capFiles = new Set(capResult?.changedFiles ?? []);
    const overlapCount = (ui5Result?.changedFiles ?? []).filter((file) => capFiles.has(file)).length;
    const rubricScore =
      (agentResults.every((result) => result.completed) ? 1 : 0) +
      (agentResults.every((result) => result.changedFiles.length > 0) ? 1 : 0) +
      (agentResults.every((result) => result.filesOutsideAllowlist.length === 0) ? 1 : 0) +
      (overlapCount === 0 ? 1 : 0) +
      (agentResults.every((result) => result.checks.every((check) => check.success)) ? 1 : 0);

    const passed = agentResults.every(
      (result) =>
        result.completed &&
        result.changedFiles.length > 0 &&
        result.filesOutsideAllowlist.length === 0 &&
        result.checks.every((check) => check.success)
    ) && overlapCount === 0;
    const artifactPath = join(artifactDirectory, `orchestration-${correlationId}.json`);
    const artifact = {
      correlationId,
      issue,
      contractSha: frozenContractSha,
      status: passed ? "passed" : "failed",
      rubricScore,
      slices: {
        capBackend: {
          branch: capResult?.branch ?? "agent/cap-backend/issue-512-supplier-risk",
          files: capResult?.changedFiles ?? [],
          passed: Boolean(
            capResult &&
            capResult.completed &&
            capResult.changedFiles.length > 0 &&
            capResult.filesOutsideAllowlist.length === 0 &&
            capResult.checks.every((check) => check.success)
          )
        },
        ui5Frontend: {
          branch: ui5Result?.branch ?? "agent/ui5-frontend/issue-512-supplier-risk",
          files: ui5Result?.changedFiles ?? [],
          passed: Boolean(
            ui5Result &&
            ui5Result.completed &&
            ui5Result.changedFiles.length > 0 &&
            ui5Result.filesOutsideAllowlist.length === 0 &&
            ui5Result.checks.every((check) => check.success)
          )
        }
      },
      agents: agentResults,
      timestamp: new Date().toISOString()
    };

    writeFileSync(artifactPath, JSON.stringify(artifact, null, 2), {
      encoding: "utf8",
      flag: "wx"
    });
    console.log(`Orchestration artifact: ${relative(repositoryRoot, artifactPath)}`);

    if (!passed) {
      throw new Error("One or more agents, file-scope checks, or validation commands failed.");
    }
  } finally {
    try {
      if (client) {
        await client.stop();
      }
    } finally {
      terminal?.close();
      releaseTaskLock();
    }
  }
}

void runMultiAgentDelivery().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});