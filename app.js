import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './supabase-config.js';

const form = document.querySelector('#composer');
const field = document.querySelector('#message');
const photoInput = document.querySelector('#photo');
const previews = document.querySelector('#previews');
const messages = document.querySelector('#messages');
const configured = SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY;
const supabase = configured ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY) : null;
let attachments = [];
let savedMessages = [];

function showEmpty(text = 'Écrivez le premier message.') {
  messages.innerHTML = `<div class="empty"><strong>Bienvenue dans # général</strong>${text}</div>`;
}

function render() {
  messages.replaceChildren();
  if (!savedMessages.length) return showEmpty();
  savedMessages.forEach(({ text, images, created_at }) => {
    const item = document.createElement('article');
    item.className = 'message';
    item.innerHTML = `<div class="avatar">VO</div><div><div class="message-meta"><span class="author">Vous</span><time class="time">${new Date(created_at).toLocaleString('fr-FR')}</time></div></div>`;
    const content = item.lastElementChild;
    if (text) { const paragraph = document.createElement('p'); paragraph.className = 'text'; paragraph.textContent = text; content.append(paragraph); }
    if (images?.length) {
      const grid = document.createElement('div'); grid.className = 'image-grid';
      images.forEach(src => { const image = new Image(); image.src = src; image.alt = 'Image envoyée'; grid.append(image); });
      content.append(grid);
    }
    messages.append(item);
  });
  messages.scrollTop = messages.scrollHeight;
}

function renderPreviews() {
  previews.replaceChildren();
  previews.hidden = !attachments.length;
  attachments.forEach((file, index) => {
    const wrap = document.createElement('div'); wrap.className = 'preview';
    const image = new Image(); image.src = URL.createObjectURL(file); image.alt = 'Aperçu de l’image';
    const remove = document.createElement('button'); remove.className = 'remove-image'; remove.type = 'button'; remove.ariaLabel = 'Retirer l’image'; remove.textContent = '×';
    remove.onclick = () => { attachments.splice(index, 1); renderPreviews(); };
    wrap.append(image, remove); previews.append(wrap);
  });
}

async function loadMessages() {
  const { data, error } = await supabase.from('messages').select('*').order('created_at');
  if (error) throw error;
  savedMessages = data; render();
}

photoInput.addEventListener('change', () => {
  const files = [...photoInput.files].filter(file => file.type.startsWith('image/') && file.size <= 5 * 1024 * 1024);
  attachments.push(...files); photoInput.value = ''; renderPreviews();
});

field.addEventListener('input', () => { field.style.height = 'auto'; field.style.height = `${field.scrollHeight}px`; });
field.addEventListener('keydown', event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); form.requestSubmit(); } });

form.addEventListener('submit', async event => {
  event.preventDefault();
  const text = field.value.trim();
  if (!text && !attachments.length) return;
  const submit = form.querySelector('button[type="submit"]'); submit.disabled = true;
  try {
    const images = await Promise.all(attachments.map(async file => {
      const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const name = `${crypto.randomUUID()}.${extension}`;
      const { error } = await supabase.storage.from('chat-images').upload(name, file, { contentType: file.type, upsert: false });
      if (error) throw error;
      return supabase.storage.from('chat-images').getPublicUrl(name).data.publicUrl;
    }));
    const { error } = await supabase.from('messages').insert({ text, images });
    if (error) throw error;
    field.value = ''; field.style.height = 'auto'; attachments = []; renderPreviews(); await loadMessages();
  } catch (error) {
    alert(`Impossible d’envoyer le message : ${error.message}`);
  } finally { submit.disabled = false; }
});

if (!configured) {
  showEmpty('Configurez Supabase dans supabase-config.js.');
} else {
  loadMessages().catch(error => showEmpty(`Erreur de connexion : ${error.message}`));
  supabase.channel('messages-live').on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, () => loadMessages()).subscribe();
}
