export function shareLinks(url: string, title: string) {
  const address = encodeURIComponent(url);
  const text = encodeURIComponent(title);
  return [
    { label: 'LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${address}` },
    { label: 'X', href: `https://x.com/intent/tweet?url=${address}&text=${text}` },
    { label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${address}` },
    { label: 'Reddit', href: `https://www.reddit.com/submit?url=${address}&title=${text}` },
    { label: 'WhatsApp', href: `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}` },
    { label: 'Telegram', href: `https://t.me/share/url?url=${address}&text=${text}` },
    { label: 'Email', href: `mailto:?subject=${text}&body=${address}` },
  ];
}
