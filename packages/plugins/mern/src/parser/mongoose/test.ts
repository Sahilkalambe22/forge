import { parse } from "@babel/parser";

import { analyzeMongoose } from "./analyzer.js";

const ast = parse(
`
import mongoose, { model } from "mongoose";

const UserSchema = {};

const User = model(
  "User",
  UserSchema,
);

const Product = mongoose.model(
  "Product",
  ProductSchema,
);
`,
{
    sourceType: "module",
    plugins: ["typescript"],
});

const result = analyzeMongoose(ast);

console.log(result);

console.assert(
    result.models.length === 2,
);

console.assert(
    result.models[0].name === "User",
);

console.assert(
    result.models[1].name === "Product",
);

console.log("✓ Mongoose analyzer passed");