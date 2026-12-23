import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './supabase-config.js';

const form = document.querySelector('#composer');
const field = document.querySelector('#message');
const photoInput = document.querySelector('#photo');
const previews = document.querySelector('#previews');
const messages = document.querySelector('#messages');
const profileForm = document.querySelector('#profile-form');
const profileName = document.querySelector('#profile-name');
const profilePhoto = document.querySelector('#profile-photo');
const profilePreview = document.querySelector('#profile-preview');
const editDialog = document.querySelector('#edit-dialog');
const editForm = document.querySelector('#edit-form');
const editText = document.querySelector('#edit-text');
const deleteDialog = document.querySelector('#delete-dialog');
const deleteForm = document.querySelector('#delete-form');
const profileDialog = document.querySelector('#profile-dialog');
const authButton = document.querySelector('#auth-button');
const profileButton = document.querySelector('#profile-button');
const configured = SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY;
const supabase = configured ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY) : null;
const profileKey = 'asm-chat-profile';
let attachments = [];
let savedMessages = [];
let reactions = [];
let profile = JSON.parse(localStorage.getItem(profileKey) || '{"name":"Anonymous","avatar":""}');
let pendingAvatar = null;
let currentUser = null;
let messageBeingEdited = null;
let messageBeingDeleted = null;
if (profile.name === 'Anonyme') profile.name = 'Anonymous';

function initials(name) { return name.trim().slice(0, 2).toUpperCase() || '?'; }
function showAvatar(image, name) { image.src = profile.avatar || `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="100%" height="100%" fill="#5865f2"/><text x="50%" y="56%" dominant-baseline="middle" text-anchor="middle" fill="white" font-family="Arial" font-size="28">${initials(name)}</text></svg>`)}`; }
function showEmpty(text = 'Write the first message.') { messages.innerHTML = `<div class="empty"><strong>Welcome to # general</strong>${text}</div>`; }

function render(scrollToBottom = false) {
  messages.replaceChildren();
  if (!savedMessages.length) return showEmpty();
  savedMessages.forEach((message) => {
    const { text, images, created_at, author = 'Anonymous', avatar = '' } = message;
    const item = document.createElement('article'); item.className = 'message';
    const avatarBox = document.createElement('div'); avatarBox.className = 'avatar';
    if (avatar) { const image = new Image(); image.src = avatar; image.alt = `${author}'s profile picture`; avatarBox.replaceWith(image); image.className = 'avatar'; item.append(image); } else { avatarBox.textContent = initials(author); item.append(avatarBox); }
    const content = document.createElement('div'); content.innerHTML = `<div class="message-meta"><span class="author"></span><time class="time">${new Date(created_at).toLocaleString('fr-FR')}</time></div>`; content.querySelector('.author').textContent = author; item.append(content);
    if (text) { const paragraph = document.createElement('p'); paragraph.className = 'text'; paragraph.textContent = text; content.append(paragraph); }
    if (images?.length) { const grid = document.createElement('div'); grid.className = 'image-grid'; images.forEach(src => { const image = new Image(); image.src = src; image.alt = 'Shared image'; grid.append(image); }); content.append(grid); }
    const mine = currentUser && message.user_id === currentUser.id;
    const rowReactions = reactions.filter(reaction => reaction.message_id === message?.id);
    const reactionBox = document.createElement('div'); reactionBox.className = 'reactions';
    const picker = document.createElement('span'); picker.dataset.reactionPicker = 'true'; picker.hidden = true;
    ['👍🏼', '❤️', '😂', '💯', '🔥'].forEach(emoji => { const matching = rowReactions.filter(reaction => reaction.emoji === emoji); if (matching.length) { const count = document.createElement('button'); count.className = `reaction ${matching.some(reaction => reaction.user_id === currentUser?.id) ? 'active' : ''}`; count.textContent = `${emoji} ${matching.length}`; count.onclick = () => toggleReaction(message.id, emoji, matching.some(reaction => reaction.user_id === currentUser?.id)); reactionBox.append(count); } const choice = document.createElement('button'); choice.className = 'reaction'; choice.textContent = emoji; choice.onclick = () => toggleReaction(message.id, emoji, matching.some(reaction => reaction.user_id === currentUser?.id)); picker.append(choice); });
    const react = document.createElement('button'); react.className = 'reaction'; react.textContent = 'React'; react.onclick = (event) => { event.stopPropagation(); document.querySelectorAll('[data-reaction-picker]').forEach(menu => { if (menu !== picker) menu.hidden = true; }); picker.hidden = !picker.hidden; }; reactionBox.append(react, picker);
    const toolbar = document.createElement('div'); toolbar.className = 'message-toolbar'; toolbar.append(reactionBox);
    if (mine) { const actions = document.createElement('div'); actions.className = 'message-actions'; const edit = document.createElement('button'); edit.textContent = 'Edit'; edit.onclick = () => editMessage(message); const remove = document.createElement('button'); remove.textContent = 'Delete'; remove.onclick = () => deleteMessage(message.id); actions.append(edit, remove); toolbar.append(actions); }
    content.querySelector('.message-meta').append(toolbar);
    messages.append(item);
  });
  if (scrollToBottom) messages.scrollTop = messages.scrollHeight;
}

function renderPreviews() {
  previews.replaceChildren(); previews.hidden = !attachments.length;
  attachments.forEach((file, index) => { const wrap = document.createElement('div'); wrap.className = 'preview'; const image = new Image(); image.src = URL.createObjectURL(file); image.alt = 'Image preview'; const remove = document.createElement('button'); remove.className = 'remove-image'; remove.type = 'button'; remove.ariaLabel = 'Remove image'; remove.textContent = '×'; remove.onclick = () => { attachments.splice(index, 1); renderPreviews(); }; wrap.append(image, remove); previews.append(wrap); });
}

document.addEventListener('click', event => { if (!event.target.closest('.reactions')) document.querySelectorAll('[data-reaction-picker]').forEach(menu => { menu.hidden = true; }); });
document.querySelector('#close-edit').onclick = () => editDialog.close();
document.querySelector('#cancel-edit').onclick = () => editDialog.close();
editDialog.addEventListener('close', () => { editText.value = ''; messageBeingEdited = null; });
document.querySelector('#close-delete').onclick = () => deleteDialog.close();
document.querySelector('#cancel-delete').onclick = () => deleteDialog.close();
 [profileDialog, editDialog, deleteDialog].forEach(dialog => dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); }));
editForm.addEventListener('submit', async event => { event.preventDefault(); const text = editText.value.trim(); if (!text || !messageBeingEdited) return; const { error } = await supabase.from('messages').update({ text, updated_at: new Date().toISOString() }).eq('id', messageBeingEdited.id).eq('user_id', currentUser.id); if (error) return alert(error.message); editDialog.close(); messageBeingEdited = null; loadMessages(); });
deleteForm.addEventListener('submit', async event => { event.preventDefault(); if (!messageBeingDeleted) return; const { error } = await supabase.from('messages').delete().eq('id', messageBeingDeleted).eq('user_id', currentUser.id); if (error) return alert(error.message); deleteDialog.close(); messageBeingDeleted = null; loadMessages(); });

async function loadMessages(scrollToBottom = false) { const { data, error } = await supabase.from('messages').select('*').order('created_at'); if (error) throw error; savedMessages = data; const ids = data.map(message => message.id); const result = ids.length ? await supabase.from('reactions').select('*').in('message_id', ids) : { data: [], error: null }; if (result.error) throw result.error; reactions = result.data; render(scrollToBottom); }
async function toggleReaction(messageId, emoji, active) { const result = active ? await supabase.from('reactions').delete().eq('message_id', messageId).eq('emoji', emoji).eq('user_id', currentUser.id) : await supabase.from('reactions').insert({ message_id: messageId, emoji, user_id: currentUser.id }); if (result.error) return alert(result.error.message); loadMessages(); }
function editMessage(message) { messageBeingEdited = message; editText.value = message.text; editDialog.showModal(); editText.focus(); }
function deleteMessage(messageId) { messageBeingDeleted = messageId; deleteDialog.showModal(); }
async function loadProfile() {
  const { data, error } = await supabase.from('profiles').select('username, avatar').eq('id', currentUser.id).maybeSingle();
  if (error) throw error;
  if (data) { profile = { name: data.username, avatar: data.avatar || '' }; return; }
  const name = currentUser.user_metadata?.full_name || currentUser.user_metadata?.name || currentUser.email?.split('@')[0] || 'Anonymous';
  const avatar = currentUser.user_metadata?.avatar_url || '';
  const { error: saveError } = await supabase.from('profiles').insert({ id: currentUser.id, username: name, avatar });
  if (saveError) throw saveError;
  profile = { name, avatar };
}
async function upload(file, folder = '') { const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg'; const name = `${folder}${crypto.randomUUID()}.${extension}`; const { error } = await supabase.storage.from('chat-images').upload(name, file, { contentType: file.type, upsert: false }); if (error) throw error; return supabase.storage.from('chat-images').getPublicUrl(name).data.publicUrl; }

profileButton.onclick = () => { profileName.value = profile.name; pendingAvatar = null; showAvatar(profilePreview, profile.name); profileDialog.showModal(); };
document.querySelector('#close-profile').onclick = () => profileDialog.close();
profilePhoto.onchange = () => { const file = profilePhoto.files[0]; if (!file) return; if (file.size > 5 * 1024 * 1024) return alert('The picture must be smaller than 5 MB.'); pendingAvatar = file; profilePreview.src = URL.createObjectURL(file); };
profileForm.addEventListener('submit', async event => { event.preventDefault(); const name = profileName.value.trim(); if (!name) return; try { const avatar = pendingAvatar ? await upload(pendingAvatar, 'avatars/') : profile.avatar; const { error } = await supabase.from('profiles').upsert({ id: currentUser.id, username: name, avatar, updated_at: new Date().toISOString() }); if (error) throw error; profile = { name, avatar }; localStorage.setItem(profileKey, JSON.stringify(profile)); profileDialog.close(); } catch (error) { alert(`Unable to save the profile picture: ${error.message}`); } });

photoInput.addEventListener('change', () => { const files = [...photoInput.files].filter(file => file.type.startsWith('image/') && file.size <= 5 * 1024 * 1024); attachments.push(...files); photoInput.value = ''; renderPreviews(); });
field.addEventListener('input', () => { field.style.height = 'auto'; field.style.height = `${field.scrollHeight}px`; });
field.addEventListener('keydown', event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); form.requestSubmit(); } });
form.addEventListener('submit', async event => {
  event.preventDefault(); const text = field.value.trim(); if (!text && !attachments.length) return;
  const submit = form.querySelector('button[type="submit"]'); submit.disabled = true;
  try { if (!currentUser) throw new Error('Please sign in with Google first.'); const images = await Promise.all(attachments.map(file => upload(file))); const { error } = await supabase.from('messages').insert({ text, images, author: profile.name, avatar: profile.avatar || null, user_id: currentUser.id }); if (error) throw error; field.value = ''; field.style.height = 'auto'; attachments = []; renderPreviews(); await loadMessages(true); } catch (error) { alert(`Unable to send the message: ${error.message}`); } finally { submit.disabled = false; }
});

async function updateSession(session) {
  currentUser = session?.user || null;
  authButton.textContent = currentUser ? 'Sign out' : 'Continue with Google';
  profileButton.disabled = !currentUser;
  field.disabled = !currentUser;
  form.querySelector('button[type="submit"]').disabled = !currentUser;
  if (!currentUser) return showEmpty('Sign in with Google to join the chat.');
  await loadProfile();
  await loadMessages();
}
authButton.onclick = async () => {
  if (currentUser) return supabase.auth.signOut();
  const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${location.origin}${location.pathname}` } });
  if (error) alert(error.message);
};
if (!configured) showEmpty('Configure Supabase in supabase-config.js.');
else { supabase.auth.getSession().then(({ data }) => updateSession(data.session)); supabase.auth.onAuthStateChange((_event, session) => updateSession(session)); supabase.channel('messages-live').on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, () => currentUser && loadMessages()).subscribe(); }
