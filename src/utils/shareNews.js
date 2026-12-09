export const getNewsShareUrl = (newsItem) => {
  if (!newsItem || !newsItem.id) return window.location.origin;
  return `${window.location.origin}/berita/${encodeURIComponent(newsItem.id)}`;
};

export const copyTextToClipboard = async (text) => {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
};

export const copyNewsLink = async (newsItem, showToast) => {
  const url = getNewsShareUrl(newsItem);
  const copied = await copyTextToClipboard(url);
  if (copied && showToast) {
    showToast('Link berita berhasil disalin! Siap dibagikan.');
  }
  return copied;
};

export const shareNewsNativeOrCopy = async (newsItem, showToast) => {
  const url = getNewsShareUrl(newsItem);
  const shareData = {
    title: `${newsItem.judul} | PPI Polandia`,
    text: newsItem.ringkasan || newsItem.judul,
    url
  };

  if (navigator.share) {
    try {
      await navigator.share(shareData);
      return true;
    } catch (err) {
      if (err && err.name === 'AbortError') return false;
    }
  }

  return copyNewsLink(newsItem, showToast);
};
