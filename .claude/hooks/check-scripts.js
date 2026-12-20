// Stop hook: checks that every inline <script> in the given HTML files still parses.
// Exit 2 sends Claude back to fix it; prints nothing when all is well.
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
let bad = 0;
for (const rel of process.argv.slice(2)) {
  const file = path.join(root, rel);
  if (!fs.existsSync(file)) continue;
  const html = fs.readFileSync(file, 'utf8');
  const re = /<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/gi;
  let m, i = 0;
  while ((m = re.exec(html))) {
    const attrs = m[1], code = m[2];
    if (/type=["']?(application\/(ld\+)?json|text\/template)/i.test(attrs) || !code.trim()) continue;
    const isModule = /type=["']?module/i.test(attrs);
    const tmp = path.join(os.tmpdir(), `check-${process.pid}-${i++}.${isModule ? 'mjs' : 'js'}`);
    fs.writeFileSync(tmp, code);
    try { cp.execFileSync(process.execPath, ['--check', tmp], { stdio: 'pipe' }); }
    catch (e) { bad++; console.error(`${rel}: script ${i} does not parse\n` + String(e.stderr || e.message).split('\n').slice(0, 6).join('\n')); }
    finally { fs.rmSync(tmp, { force: true }); }
  }
}
process.exit(bad ? 2 : 0);
