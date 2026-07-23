import { parseDocument } from "./parser.js";
import { createDocument } from "../testing/index.js";

const source = `
import express from "express";

const app = express();

app.get("/users", getUsers);
router.post("/login", loginUser);
`;

const document = parseDocument(
  createDocument("server.ts", source),
);

if (document) {
  console.log(document.express);
} else {
  console.error("Failed to parse document");
}