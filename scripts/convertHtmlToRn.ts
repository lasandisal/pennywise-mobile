// This script scans src/components/**/*.tsx and replaces HTML tags with React Native equivalents
// It runs in the repository root. After running, re‑run lint/type‑check.
import * as fs from 'fs';
import * as path from 'path';

const COMPONENTS_ROOT = path.resolve(__dirname, '..', 'src', 'components');

const htmlToRnMap: Record<string, string> = {
  '<div': '<View',
  '</div>': '</View>',
  '<p': '<Text',
  '</p>': '</Text>',
  '<span': '<Text',
  '</span>': '</Text>',
  '<h1': '<Text',
  '<h2': '<Text',
  '<h3': '<Text',
  '<h4': '<Text',
  '<h5': '<Text',
  '<h6': '<Text',
  '</h1>': '</Text>',
  '</h2>': '</Text>',
  '</h3>': '</Text>',
  '</h4>': '</Text>',
  '</h5>': '</Text>',
  '</h6>': '</Text>',
  '<a': '<Pressable',
  '</a>': '</Pressable>',
  '<img': '<Image',
  '</img>': '' // img is self‑closing in HTML; RN Image is self‑closing too
};

function replaceHtmlTags(content: string): string {
  let result = content;
  for (const [html, rn] of Object.entries(htmlToRnMap)) {
    const regex = new RegExp(html, 'g');
    result = result.replace(regex, rn);
  }
  // Convert className -> style (Tailwind works, but keep className for RN).
  return result;
}

function walk(dir: string) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else if (entry.isFile() && full.endsWith('.tsx')) {
      const original = fs.readFileSync(full, 'utf8');
      const transformed = replaceHtmlTags(original);
      if (transformed !== original) {
        fs.writeFileSync(full, transformed, 'utf8');
        console.log('Converted', path.relative(COMPONENTS_ROOT, full));
      }
    }
  }
}

walk(COMPONENTS_ROOT);
console.log('HTML‑to‑React‑Native conversion complete.');
