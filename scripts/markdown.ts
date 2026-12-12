import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { site } from '../src/config/site';
import { safeHttps, safeLocalPath, withBase } from '../src/lib/paths';

interface MarkdownNode {
  type: string;
  children?: MarkdownNode[];
  url?: string;
  alt?: string;
  value?: string;
  position?: { start: { line: number } };
}

interface MarkdownFile {
  path?: string;
  messages: { message: string; source?: string }[];
  fail: (message: string) => never;
}

export function protectMarkdown({ base }: { base: string }) {
  return (tree: MarkdownNode, file: MarkdownFile) => {
    function visit(node: MarkdownNode) {
      // Preserve raw HTML as visible text without passing it to the HTML pipeline.
      if (node.type === 'html') node.type = 'text';
      if ((node.type === 'image' || node.type === 'imageReference') && !node.alt?.trim()) {
        file.fail('Markdown images require alternative text.');
      }
      if (typeof node.url === 'string') {
        const path = node.url.split(/[?#]/, 1)[0];
        const image = node.type === 'image';
        const external = safeHttps(node.url);
        if (safeLocalPath(path)) {
          if (image && !existsSync(resolve('public', path.slice(1)))) {
            file.fail(`Missing Markdown image ${path}`);
          }
          node.url = withBase(node.url, base);
        } else if (external && (!image || site.allowedImageHosts.includes(new URL(node.url).hostname))) {
          // Explicitly permitted external destinations.
        } else if (!image && (/^#[^\s]*$/.test(node.url) || /^mailto:[^\s@]+@[^\s@]+$/.test(node.url))) {
          // In-page anchors and email links.
        } else {
          file.fail(`Use a root-relative path, HTTPS URL, or permitted image host: ${node.url}`);
        }
      }
      node.children?.forEach(visit);
    }
    visit(tree);
  };
}

export function validateMath() {
  return (tree: HtmlNode, file: MarkdownFile) => {
    const mathErrors = file.messages.filter(({ source }) => source === 'rehype-katex');
    if (mathErrors.length) file.fail(mathErrors.map(({ message }) => message).join('\n'));
    function visit(node: HtmlNode): HtmlNode {
      if (node.children) node.children = node.children.map(visit);
      if (node.tagName === 'img' && typeof node.properties?.src === 'string') {
        const { src } = node.properties;
        if (safeHttps(src) && !site.allowedImageHosts.includes(new URL(src).hostname)) {
          file.fail(`Image host must be explicitly permitted: ${src}`);
        }
      }
      if (node.tagName === 'table') return {
        type: 'element', tagName: 'div',
        properties: { className: ['table-scroll'], tabIndex: 0, role: 'region', ariaLabel: 'Scrollable table' },
        children: [node],
      };
      if (node.tagName === 'pre' || node.properties?.className?.includes('katex-display')) {
        const equation = node.tagName !== 'pre';
        node.properties = {
          ...node.properties, tabIndex: 0, role: 'region',
          ariaLabel: equation ? 'Displayed equation' : 'Code block',
        };
      }
      return node;
    }
    visit(tree);
  };
}

interface HtmlNode {
  type: string;
  tagName?: string;
  properties?: { className?: string[]; [key: string]: unknown };
  children?: HtmlNode[];
}
