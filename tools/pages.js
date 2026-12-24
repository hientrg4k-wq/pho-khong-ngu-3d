// Puts the built game (dist/index.html, dist/data, dist/icon.png) on the branch gh-pages, which GitHub Pages serves at
// https://hientrg4k-wq.github.io/pho-khong-ngu-3d/ (an address of its own: added to the home screen of an iPhone the game
// fills the screen). The working folder and the other branches are not touched.   node tools/pages.js [--push]
const { execFileSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const ROOT = path.join(__dirname, '..'), IDX = path.join(os.tmpdir(), 'pkn-pages-index-' + process.pid), env = { ...process.env, GIT_INDEX_FILE: IDX };
const git = (args, o = {}) => execFileSync('git', args, { cwd: ROOT, env, encoding: 'utf8', ...o })?.trim();
const maybe = args => { try { return git(args, { stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { return ''; } };
try {
  const put = (as, file) => { const h = git(['hash-object', '-w', '--no-filters', file]); git(['update-index', '--add', '--cacheinfo', '100644,' + h + ',' + as]); };
  const D = path.join(ROOT, 'dist'); git(['read-tree', '--empty']);
  put('index.html', path.join(D, 'index.html')); put('icon.png', path.join(D, 'icon.png')); put('sw.js', path.join(D, 'sw.js'));
  for (const f of fs.readdirSync(path.join(D, 'data'))) put('data/' + f, path.join(D, 'data', f));
  const none = git(['hash-object', '-w', '--stdin'], { input: '' }); git(['update-index', '--add', '--cacheinfo', '100644,' + none + ',.nojekyll']);   // serve the files as they are
  const tree = git(['write-tree']), old = maybe(['rev-parse', '-q', '--verify', 'refs/remotes/origin/gh-pages']) || maybe(['rev-parse', '-q', '--verify', 'refs/heads/gh-pages']);
  if (old && git(['rev-parse', old + '^{tree}']) === tree) console.log('gh-pages: không có gì mới');
  else {
    const me = ['-c', 'user.name=hientrg4k-wq', '-c', 'user.email=noreply@anthropic.com'];
    const c = git([...me, 'commit-tree', tree, ...(old ? ['-p', old] : []), '-m', 'Bản chơi từ ' + git(['rev-parse', '--short', 'HEAD'])]);
    git(['update-ref', 'refs/heads/gh-pages', c]); console.log('gh-pages:', c.slice(0, 7), git(['ls-tree', '-r', '--name-only', c]).split('\n').length, 'file');
  }
  if (process.argv.includes('--push')) git(['push', 'origin', 'gh-pages'], { stdio: ['ignore', 'inherit', 'inherit'], encoding: undefined });
} finally { try { fs.unlinkSync(IDX); } catch (e) { /* never made */ } }
