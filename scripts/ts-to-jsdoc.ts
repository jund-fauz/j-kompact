/**
 * Runs the command line of ts-to-jsdoc without its type check of the whole program.
 *
 * ts-to-jsdoc asks for all type errors again for every file, but only uses them with `noEmitOnError`, which this build does
 * not set. That was more than two thirds of its time. `bun run typecheck` checks the types.
 *
 * Usage (by `buildGas()`): bun scripts/ts-to-jsdoc.ts -f -o <out> <file>...
 */
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

const fromProject = createRequire(join(process.cwd(), 'package.json')),
  main = fromProject.resolve('ts-to-jsdoc'),
  // The ts-morph that ts-to-jsdoc itself uses
  { Project } = createRequire(main)('ts-morph') as { Project: { prototype: { getPreEmitDiagnostics(): unknown[] } } }

Project.prototype.getPreEmitDiagnostics = () => []
fromProject(join(dirname(main), 'bin/ts-to-jsdoc.js'))
