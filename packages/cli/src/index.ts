#!/usr/bin/env node

// path: packages/cli/src/index.ts
import { Command } from "commander";
import { scanRepository } from "../../core/src/scanner/scanner.js";

const program = new Command();

program
  .name("forge")
  .description("Repository-aware coding agent for MERN projects")
  .version("0.1.0");

program
  .command("scan")
  .description("Scan the current repository")
  .action(async () => {
    await scanRepository();
});

program.parse();