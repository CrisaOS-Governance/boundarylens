import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { BoundaryLensModelClient } from "../src/model-client.mjs";
import { runStructuredAudit } from "../src/structured-audit-service.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const envPath = path.join(root, ".env");
const preferredModels = ["gpt-5.6", "gpt-5.6-sol", "gpt-5.6-terra", "gpt-5.6-luna"];

function hiddenPrompt(message) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== "function") {
      reject(new Error("Secure setup must be run in an interactive Terminal window."));
      return;
    }

    process.stdout.write(message);
    let value = "";

    const cleanup = () => {
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stdin.removeListener("data", onData);
    };

    const onData = (chunk) => {
      const text = String(chunk);

      for (const character of text) {
        if (character === "\u0003") {
          cleanup();
          process.stdout.write("\nSetup cancelled.\n");
          process.exit(130);
        }

        if (character === "\r" || character === "\n") {
          cleanup();
          process.stdout.write("\n");
          resolve(value.trim());
          return;
        }

        if (character === "\u007f" || character === "\b") {
          value = value.slice(0, -1);
          continue;
        }

        if (character >= " ") value += character;
      }
    };

    process.stdin.setEncoding("utf8");
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.on("data", onData);
  });
}

async function discoverModel(apiKey) {
  const response = await fetch("https://api.openai.com/v1/models", {
    headers: { Authorization: `Bearer ${apiKey}` }
  });

  if (!response.ok) {
    let message = `OpenAI model check failed (${response.status}).`;
    try {
      const body = await response.json();
      if (body?.error?.message) message += ` ${body.error.message}`;
    } catch {}
    throw new Error(message);
  }

  const body = await response.json();
  const ids = new Set((body.data ?? []).map((model) => model.id));
  return preferredModels.find((id) => ids.has(id)) ?? null;
}

function serializeEnv({ apiKey, model }) {
  // Quote and escape without displaying the secret.
  const safeKey = apiKey.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  return [
    `OPENAI_API_KEY="${safeKey}"`,
    `OPENAI_MODEL=${model}`,
    "OPENAI_REASONING_EFFORT=medium",
    "PORT=8000",
    ""
  ].join("\n");
}

async function run() {
  console.log("\nCRISAOS BoundaryLens — Secure Live Setup");
  console.log("The key will be hidden while entered and saved only inside this project.");
  console.log("Press Control-C to cancel.\n");

  const apiKey = await hiddenPrompt("Paste the newly created OpenAI API key, then press Return: ");
  if (apiKey.length < 20) throw new Error("No usable API key was entered.");

  process.stdout.write("Checking project access and GPT-5.6 availability… ");
  const model = await discoverModel(apiKey);
  if (!model) {
    throw new Error(
      "The key works, but this project did not report access to a GPT-5.6 model."
    );
  }
  console.log(`found ${model}.`);

  await fs.writeFile(envPath, serializeEnv({ apiKey, model }), {
    encoding: "utf8",
    mode: 0o600
  });
  await fs.chmod(envPath, 0o600);
  console.log("Saved private configuration to .env with owner-only permissions.");

  process.stdout.write("Running a synthetic live BoundaryLens audit… ");
  const client = new BoundaryLensModelClient({ apiKey, model });
  const result = await runStructuredAudit(
    {
      answer:
        "The archive opened correctly, so the backup is complete and no files are missing.",
      evidence:
        "The ZIP archive opened. The manifest, record count, and full folder inventory were not checked.",
      context: "general"
    },
    client
  );

  if (!result.claims?.length || !result.rewriteValidation) {
    throw new Error("The live response did not satisfy the BoundaryLens contract.");
  }

  console.log("passed.");
  console.log("\nLIVE VERIFICATION RESULT");
  console.log(`Model: ${result.model}`);
  console.log(`Claims separated: ${result.claims.length}`);
  console.log(`Integrity score: ${result.overallScore}/100`);
  console.log(`Band: ${result.integrityBand}`);
  console.log(`Rewrite validated: ${result.rewriteValidation.isValid ? "yes" : "corrected"}`);
  console.log("\nSetup complete. Start BoundaryLens with: npm start\n");
}

run().catch((error) => {
  console.error(`\nSetup stopped: ${error.message}`);
  console.error("No key value was printed.");
  process.exitCode = 1;
});
