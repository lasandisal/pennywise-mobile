// Simple Node script to replace HTML JSX tags with React Native equivalents
// Runs without external dependencies (no ts-node needed)
const fs = require('fs');
const path = require('path');

const COMPONENTS_ROOT = path.resolve(__dirname, '..', 'src', 'components');

const htmlToRnMap = {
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
  '</img>': '' // self‑closing
};

function replaceHtmlTags(content) {
  let result = content;
  for (const [html, rn] of Object.entries(htmlToRnMap)) {
    const regex = new RegExp(html, 'g');
    result = result.replace(regex, rn);
  }
  return result;
}

function walk(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath);
    } else if (entry.isFile() && fullPath.endsWith('.tsx')) {
      const src = fs.readFileSync(fullPath, 'utf8');
      const transformed = replaceHtmlTags(src);
      if (transformed !== src) {
        fs.writeFileSync(fullPath, transformed, 'utf8');
        console.log('Converted', path.relative(COMPONENTS_ROOT, fullPath));
      }
    }
  }
}

walk(COMPONENTS_ROOT);
console.log('HTML‑to‑React‑Native conversion complete.');
