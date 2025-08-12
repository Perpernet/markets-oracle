// Simple orphan detector for TS/TSX/JS/JSX
// Usage: node scripts/find-orphans.js

const fs = require('fs');
const path = require('path');

const projectRoot = process.cwd();

const exts = ['.ts', '.tsx', '.js', '.jsx'];
const ignoreDirs = new Set([
  'node_modules', '.next', '.turbo', '.git', 'dist', 'build', 'out',
  '.vercel', '.vscode', '.idea', 'venv', '.cache'
]);

function readJSON(p) {
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; }
}

const tsconfig = readJSON(path.join(projectRoot, 'tsconfig.json')) || {};
const baseUrl = tsconfig.compilerOptions && tsconfig.compilerOptions.baseUrl
  ? path.resolve(projectRoot, tsconfig.compilerOptions.baseUrl)
  : projectRoot;
const paths = (tsconfig.compilerOptions && tsconfig.compilerOptions.paths) || {};

function resolveWithPaths(spec) {
  for (const [alias, mapped] of Object.entries(paths)) {
    const prefix = alias.replace(/\*$/, '');
    if (spec.startsWith(prefix)) {
      const rest = spec.slice(prefix.length);
      const targets = Array.isArray(mapped) ? mapped : [mapped];
      for (const t of targets) {
        const candidate = t.replace(/\*$/, rest);
        const resolved = tryResolve(candidate);
        if (resolved) return resolved;
      }
    }
  }
  return null;
}

function tryResolve(spec) {
  // absolute from baseUrl
  let baseCandidate = path.resolve(baseUrl, spec);
  const r1 = resolveFile(baseCandidate); if (r1) return r1;
  // from project root
  baseCandidate = path.resolve(projectRoot, spec);
  const r2 = resolveFile(baseCandidate); if (r2) return r2;
  return null;
}

function resolveFile(base) {
  // if already has extension
  if (exts.includes(path.extname(base)) && fs.existsSync(base) && fs.statSync(base).isFile()) {
    return path.relative(projectRoot, base).replace(/\\/g, '/');
  }
  // try with extensions
  for (const ext of exts) {
    const f = base + ext;
    if (fs.existsSync(f) && fs.statSync(f).isFile()) {
      return path.relative(projectRoot, f).replace(/\\/g, '/');
    }
  }
  // try index.*
  if (fs.existsSync(base) && fs.statSync(base).isDirectory()) {
    for (const ext of exts) {
      const f = path.join(base, 'index' + ext);
      if (fs.existsSync(f) && fs.statSync(f).isFile()) {
        return path.relative(projectRoot, f).replace(/\\/g, '/');
      }
    }
  }
  return null;
}

function walk(dir, acc) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const e of entries) {
    if (ignoreDirs.has(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      walk(full, acc);
    } else if (exts.includes(path.extname(e.name))) {
      const rel = path.relative(projectRoot, full).replace(/\\/g, '/');
      acc.push(rel);
    }
  }
}

function parseImports(file) {
  const src = fs.readFileSync(path.join(projectRoot, file), 'utf8');
  const imports = new Set();
  const patterns = [
    /import\s+[^'"`]+\s+from\s*['"]([^'"`]+)['"]/g,
    /import\s*['"]([^'"`]+)['"]/g,
    /export\s+[^'"`]*?from\s*['"]([^'"`]+)['"]/g,
    /import\s*\(\s*['"]([^'"`]+)['"]\s*\)/g,
    /require\s*\(\s*['"]([^'"`]+)['"]\s*\)/g,
  ];
  for (const re of patterns) {
    let m;
    while ((m = re.exec(src))) {
      const spec = m[1];
      if (!spec) continue;
      let resolved = null;
      if (spec.startsWith('.')) {
        resolved = tryResolve(path.resolve(path.dirname(path.join(projectRoot, file)), spec));
      } else if (spec.startsWith('/')) {
        resolved = tryResolve(spec);
      } else {
        const r = resolveWithPaths(spec);
        resolved = r;
      }
      if (resolved) imports.add(resolved);
    }
  }
  return Array.from(imports);
}

// Collect all files
const allFiles = [];
walk(projectRoot, allFiles);

// Build graph
const graph = new Map();
for (const f of allFiles) {
  graph.set(f, parseImports(f));
}

// Roots: pages/**, components/** (client) and pages/api/** (server)
const roots = allFiles.filter(
  f => f.startsWith('pages/') || f.startsWith('components/')
);
// Also treat API routes as roots explicitly
graph.forEach((_, file) => {
  if (file.startsWith('pages/api/')) roots.push(file);
});

// DFS reachability
const reachable = new Set();
const stack = [...roots];
while (stack.length) {
  const f = stack.pop();
  if (!f || reachable.has(f)) continue;
  reachable.add(f);
  const deps = graph.get(f) || [];
  for (const d of deps) stack.push(d);
}

// Ignore known config files that are not imported but are used by frameworks
const ignoreFiles = new Set([
  'next-env.d.ts', 'next.config.js', 'postcss.config.js', 'tailwind.config.js',
  'scripts/find-orphans.js'
]);
const isTypesDts = (f) => f.startsWith('types/') && f.endsWith('.d.ts');
const isLegacy = (f) => f.startsWith('utils/legacy/') || f.startsWith('legacy/');
const orphans = allFiles.filter(
  f => !reachable.has(f) && !ignoreFiles.has(f) && !isTypesDts(f) && !isLegacy(f)
);

// Print CSV
console.log('path,isOrphan');
for (const f of orphans) console.log(`${f},true`);


