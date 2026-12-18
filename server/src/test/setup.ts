// Runs before every test file: loads server/.env, then lets TEST_DATABASE_URL
// override the database, so tests can run on a separate Neon branch.
//
//   TEST_DATABASE_URL=postgresql://...  npm test -w server
//
// Without TEST_DATABASE_URL the tests use DATABASE_URL, but they only create
// and delete their own records (names start with "zz-test-"), never the demo data.
import { existsSync } from "node:fs";

if (existsSync(".env")) process.loadEnvFile(".env");
if (process.env.TEST_DATABASE_URL) process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.NODE_ENV = "test";
