import fs from "fs";
import os from "os";
import path from "path";

export type Config = {
  dbUrl: string;
  currentUserName?: string;
};

// ---- Helper: Get file path ----
function getConfigFilePath(): string {
  return path.join(os.homedir(), ".gatorconfig.json");
}

// ---- Helper: Validate parsed JSON ----
function validateConfig(rawConfig: any): Config {
  if (!rawConfig || typeof rawConfig !== "object") {
    throw new Error("Invalid config file format");
  }

  if (typeof rawConfig.db_url !== "string") {
    throw new Error("Missing or invalid db_url");
  }

  return {
    dbUrl: rawConfig.db_url,
    currentUserName: rawConfig.current_user_name,
  };
}

// ---- Helper: Write config to disk ----
function writeConfig(cfg: Config): void {
  const filePath = getConfigFilePath();

  const rawConfig = {
    db_url: cfg.dbUrl,
    current_user_name: cfg.currentUserName,
  };

  fs.writeFileSync(filePath, JSON.stringify(rawConfig, null, 2), {
    encoding: "utf-8",
  });
}

// ---- Exported: Read config ----
export function readConfig(): Config {
  const filePath = getConfigFilePath();

  const data = fs.readFileSync(filePath, {
    encoding: "utf-8",
  });

  const parsed = JSON.parse(data);
  return validateConfig(parsed);
}

// ---- Exported: Set user ----
export function setUser(userName: string): void {
  const config = readConfig();
  config.currentUserName = userName;
  writeConfig(config);
}
