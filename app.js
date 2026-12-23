import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, YOUTUBE_API_KEY } from './supabase-config.js';

const form = document.querySelector('#composer');
const field = document.querySelector('#message');
const photoInput = document.querySelector('#photo');
const previews = document.querySelector('#previews');
const messages = document.querySelector('#messages');
const profileForm = document.querySelector('#profile-form');
const profileName = document.querySelector('#profile-name');
const profilePhoto = document.querySelector('#profile-photo');
const profilePreview = document.querySelector('#profile-preview');
const profileBio = document.querySelector('#profile-bio');
const profileWebsite = document.querySelector('#profile-website');
const viewProfileDialog = document.querySelector('#view-profile-dialog');
const viewProfileAvatar = document.querySelector('#view-profile-avatar');
const viewProfileName = document.querySelector('#view-profile-name');
const viewProfileBio = document.querySelector('#view-profile-bio');
const viewProfileWebsite = document.querySelector('#view-profile-website');
const editDialog = document.querySelector('#edit-dialog');
const editForm = document.querySelector('#edit-form');
const editText = document.querySelector('#edit-text');
const editImages = document.querySelector('#edit-images');
const deleteDialog = document.querySelector('#delete-dialog');
const deleteForm = document.querySelector('#delete-form');
const profileDialog = document.querySelector('#profile-dialog');
const imageDialog = document.querySelector('#image-dialog');
const enlargedImage = document.querySelector('#enlarged-image');
const authButton = document.querySelector('#auth-button');
const welcomeAuthButton = document.querySelector('#welcome-auth-button');
const welcome = document.querySelector('#welcome');
const chat = document.querySelector('#chat');
const profileButton = document.querySelector('#profile-button');
const headerAvatar = document.querySelector('#header-avatar');
const mobileProfileButton = document.querySelector('#mobile-profile-button');
const mobileHeaderAvatar = document.querySelector('#mobile-header-avatar');
const mobileAuthButton = document.querySelector('#mobile-auth-button');
const roomMenuButton = document.querySelector('#room-menu-button');
const roomMenuList = document.querySelector('#room-menu-list');
const roomTitle = document.querySelector('#room-title');
const rooms = { general: 'General', music: 'Salon 1', creations: 'Salon 2' };
let currentRoom = 'general';
let messagesRequest = 0;
let unreadRequest = 0;
let lastSeen = {};
const menuUnread = document.querySelector('#menu-unread');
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
let imagesBeingEdited = [];
let messageBeingDeleted = null;
if (profile.name === 'Anonyme') profile.name = 'Anonymous';

function initials(name) { return name.trim().slice(0, 2).toUpperCase() || '?'; }
function renderMessageText(element, text) {
  const segments = typeof Intl.Segmenter === 'function' ? Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text), part => part.segment) : Array.from(text);
  segments.forEach(segment => {
    if (/\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(segment)) { const emoji = document.createElement('span'); emoji.className = 'message-emoji'; emoji.textContent = segment; element.append(emoji); }
    else element.append(document.createTextNode(segment));
  });
}
function youtubeVideoId(value) {
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol)) return null;
    const host = url.hostname.toLowerCase();
    const parts = url.pathname.split('/').filter(Boolean);
    let id = null;
    if (host === 'youtu.be') id = parts[0];
    else if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com'].includes(host)) {
      if (url.pathname === '/watch') id = url.searchParams.get('v');
      else if (['shorts', 'embed', 'live'].includes(parts[0])) id = parts[1];
    }
    return /^[A-Za-z0-9_-]{11}$/.test(id || '') ? id : null;
  } catch { return null; }
}
const youtubeMetadata = new Map();
function getYoutubeMetadata(id) {
  if (!YOUTUBE_API_KEY) return Promise.resolve(null);
  if (!youtubeMetadata.has(id)) {
    const url = new URL('https://www.googleapis.com/youtube/v3/videos');
    url.search = new URLSearchParams({ part: 'snippet', id, key: YOUTUBE_API_KEY });
    const request = fetch(url).then(response => { if (!response.ok) throw new Error('YouTube API request failed'); return response.json(); }).then(data => data.items?.[0]?.snippet || null).catch(error => { youtubeMetadata.delete(id); console.warn(error); return null; });
    youtubeMetadata.set(id, request);
  }
  return youtubeMetadata.get(id);
}
function createYoutubePreview(id) {
  const card = document.createElement('div'); card.className = 'youtube-card';
  const button = document.createElement('button'); button.type = 'button'; button.className = 'youtube-preview'; button.setAttribute('aria-label', 'Play YouTube video');
  const thumbnail = new Image(); thumbnail.src = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`; thumbnail.alt = ''; thumbnail.loading = 'lazy';
  const play = document.createElement('span'); play.className = 'youtube-play'; play.setAttribute('aria-hidden', 'true');
  button.append(thumbnail, play);
  const details = document.createElement('div'); details.className = 'youtube-details';
  const title = document.createElement('a'); title.href = `https://www.youtube.com/watch?v=${id}`; title.target = '_blank'; title.rel = 'noopener noreferrer'; title.textContent = 'Watch on YouTube';
  const channel = document.createElement('span'); channel.textContent = 'youtube.com';
  details.append(title, channel); card.append(button, details);
  button.onclick = () => { if (button.clientWidth < 200) { window.open(title.href, '_blank', 'noopener,noreferrer'); return; } const player = document.createElement('iframe'); player.className = 'youtube-player'; player.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`; player.title = title.textContent; player.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'; player.allowFullscreen = true; button.replaceWith(player); };
  getYoutubeMetadata(id).then(metadata => { if (!metadata) return; title.textContent = metadata.title || 'Watch on YouTube'; channel.textContent = metadata.channelTitle ? `${metadata.channelTitle} · youtube.com` : 'youtube.com'; });
  return card;
}
function renderTextWithLinks(element, text) {
  const ids = new Set(); const pattern = /https?:\/\/[^\s<>]+/gi; let lastIndex = 0;
  for (const match of text.matchAll(pattern)) {
    renderMessageText(element, text.slice(lastIndex, match.index));
    const raw = match[0]; const value = raw.replace(/[.,!?;:)}\]]+$/, '');
    const id = youtubeVideoId(value);
    if (id) { const link = document.createElement('a'); link.href = value; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.textContent = value; element.append(link); ids.add(id); renderMessageText(element, raw.slice(value.length)); }
    else renderMessageText(element, raw);
    lastIndex = match.index + raw.length;
  }
  renderMessageText(element, text.slice(lastIndex));
  return ids;
}
function showAvatar(image, name) {
  if (profile.avatar) { image.src = profile.avatar; return; }
  image.removeAttribute('src');
  document.fonts.load("500 28px 'Helvetica Neue Medium'").catch(() => {}).then(() => {
    if (image.getAttribute('src')) return;
    const canvas = document.createElement('canvas'); canvas.width = 80; canvas.height = 80;
    const context = canvas.getContext('2d');
    if (!context) return;
    context.fillStyle = '#397aaa'; context.fillRect(0, 0, 80, 80);
    context.fillStyle = '#fff'; context.font = "500 28px 'Helvetica Neue Medium', sans-serif"; context.textAlign = 'center'; context.textBaseline = 'middle'; context.fillText(initials(name), 40, 40);
    image.src = canvas.toDataURL();
  });
}
function showEmpty(text = 'Write the first message.') { const empty = document.createElement('div'); empty.className = 'empty'; const title = document.createElement('strong'); title.textContent = `Welcome to ${rooms[currentRoom]}`; empty.append(title, document.createTextNode(text)); messages.replaceChildren(empty); }
function safeWebsite(value) { try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol) ? url.href : ''; } catch { return ''; } }
let profileRequest = 0;
async function openProfile(message) {
  const request = ++profileRequest;
  const display = (name, avatar, bio = '', website = '') => {
    viewProfileName.textContent = name || 'Anonymous';
    viewProfileAvatar.replaceChildren();
    if (avatar) { const image = new Image(); image.src = avatar; image.alt = ''; viewProfileAvatar.append(image); }
    else viewProfileAvatar.textContent = initials(name || 'Anonymous');
    viewProfileBio.textContent = bio || 'No bio yet.';
    const url = safeWebsite(website);
    viewProfileWebsite.hidden = !url;
    viewProfileWebsite.textContent = url;
    if (url) viewProfileWebsite.href = url; else viewProfileWebsite.removeAttribute('href');
  };
  display(message.author, message.avatar);
  if (!viewProfileDialog.open) viewProfileDialog.showModal();
  if (!message.user_id) return;
  const { data, error } = await supabase.from('profiles').select('*').eq('id', message.user_id).maybeSingle();
  if (request !== profileRequest || !viewProfileDialog.open) return;
  if (error) { viewProfileBio.textContent = 'Unable to load this profile.'; return; }
  if (data) display(data.username, data.avatar, data.bio, data.website);
}
viewProfileDialog.addEventListener('close', () => { profileRequest++; });

function render(scrollToBottom = false) {
  messages.replaceChildren();
  if (!savedMessages.length) return showEmpty();
  savedMessages.forEach((message) => {
    const { text, images, created_at, author = 'Anonymous', avatar = '' } = message;
    const item = document.createElement('article'); item.className = 'message';
    const avatarBox = document.createElement('button'); avatarBox.type = 'button'; avatarBox.className = 'avatar message-avatar'; avatarBox.setAttribute('aria-label', `View ${author}'s profile`);
    if (avatar) { const image = new Image(); image.src = avatar; image.alt = ''; avatarBox.append(image); } else { avatarBox.textContent = initials(author); }
    avatarBox.onclick = () => openProfile(message); item.append(avatarBox);
    const content = document.createElement('div'); content.innerHTML = `<div class="message-meta"><span class="author"></span><time class="time">${new Date(created_at).toLocaleString('fr-FR')}</time></div>`; content.querySelector('.author').textContent = author; item.append(content);
    if (text) { const paragraph = document.createElement('p'); paragraph.className = 'text'; const videoIds = renderTextWithLinks(paragraph, text); content.append(paragraph); videoIds.forEach(id => content.append(createYoutubePreview(id))); }
    if (images?.length) { const grid = document.createElement('div'); grid.className = 'image-grid'; images.forEach(src => { const button = document.createElement('button'); button.type = 'button'; button.className = 'image-open'; button.setAttribute('aria-label', 'Enlarge shared image'); const image = new Image(); image.src = src; image.alt = ''; button.append(image); button.onclick = () => { enlargedImage.src = src; imageDialog.showModal(); }; grid.append(button); }); content.append(grid); }
    const mine = currentUser && message.user_id === currentUser.id;
    const rowReactions = reactions.filter(reaction => reaction.message_id === message?.id);
    const reactionBox = document.createElement('div'); reactionBox.className = 'reactions';
    const picker = document.createElement('span'); picker.dataset.reactionPicker = 'true'; picker.hidden = true;
    ['👍🏼', '❤️', '😂', '💯', '🔥'].forEach(emoji => { const matching = rowReactions.filter(reaction => reaction.emoji === emoji); if (matching.length) { const count = document.createElement('button'); count.className = `reaction ${matching.some(reaction => reaction.user_id === currentUser?.id) ? 'active' : ''}`; count.textContent = `${emoji} ${matching.length}`; count.onclick = () => toggleReaction(message.id, emoji, matching.some(reaction => reaction.user_id === currentUser?.id)); reactionBox.append(count); } const choice = document.createElement('button'); choice.className = 'reaction'; choice.textContent = emoji; choice.onclick = () => toggleReaction(message.id, emoji, matching.some(reaction => reaction.user_id === currentUser?.id)); picker.append(choice); });
    const react = document.createElement('button'); react.type = 'button'; react.className = 'reaction reaction-toggle'; react.textContent = 'React'; react.setAttribute('aria-expanded', 'false'); react.onclick = (event) => { event.stopPropagation(); const opening = picker.hidden; closeReactionPickers(); if (opening) { picker.hidden = false; react.textContent = ''; react.classList.add('is-open'); react.setAttribute('aria-expanded', 'true'); react.setAttribute('aria-label', 'Close reactions'); } }; reactionBox.append(react, picker);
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

function closeReactionPickers() { document.querySelectorAll('[data-reaction-picker]').forEach(menu => { menu.hidden = true; }); document.querySelectorAll('.reaction-toggle').forEach(button => { button.textContent = 'React'; button.classList.remove('is-open'); button.setAttribute('aria-expanded', 'false'); button.removeAttribute('aria-label'); }); }
document.addEventListener('click', event => { if (!event.target.closest('.reactions')) closeReactionPickers(); });
document.querySelector('#close-edit').onclick = () => editDialog.close();
document.querySelector('#cancel-edit').onclick = () => editDialog.close();
editDialog.addEventListener('close', () => { editText.value = ''; editImages.replaceChildren(); imagesBeingEdited = []; messageBeingEdited = null; });
document.querySelector('#close-delete').onclick = () => deleteDialog.close();
document.querySelector('#close-image').onclick = () => imageDialog.close();
imageDialog.addEventListener('click', event => { if (event.target === imageDialog) imageDialog.close(); });
imageDialog.addEventListener('close', () => { enlargedImage.removeAttribute('src'); });
document.querySelector('#cancel-delete').onclick = () => deleteDialog.close();
 [profileDialog, viewProfileDialog, editDialog, deleteDialog].forEach(dialog => dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); }));
document.querySelector('#close-view-profile').onclick = () => viewProfileDialog.close();
editForm.addEventListener('submit', async event => {
  event.preventDefault(); const text = editText.value.trim();
  if (!messageBeingEdited || !currentUser) return;
  const removeEmptyMessage = !text && !imagesBeingEdited.length;
  const editedMessage = messageBeingEdited, userId = currentUser.id, images = [...imagesBeingEdited];
  const submit = editForm.querySelector('button[type="submit"]'); submit.disabled = true;
  try {
    const operation = removeEmptyMessage ? supabase.from('messages').delete() : supabase.from('messages').update({ text, images, updated_at: new Date().toISOString() });
    const { data, error } = await operation.eq('id', editedMessage.id).eq('user_id', userId).select('id').maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('The message could not be updated.');
    if (editDialog.open && messageBeingEdited === editedMessage) editDialog.close();
    if (currentUser?.id === userId) loadMessages();
  } catch (error) { alert(`Unable to edit the message: ${error.message}`); }
  finally { submit.disabled = false; }
});
deleteForm.addEventListener('submit', async event => { event.preventDefault(); if (!messageBeingDeleted) return; const { error } = await supabase.from('messages').delete().eq('id', messageBeingDeleted).eq('user_id', currentUser.id); if (error) return alert(error.message); deleteDialog.close(); messageBeingDeleted = null; loadMessages(); });

function saveLastSeen() { if (currentUser) localStorage.setItem(`asm-chat-last-seen:${currentUser.id}`, JSON.stringify(lastSeen)); }
function markRoomRead(room, data) { if (document.hidden || !currentUser) return; const latest = data.at(-1)?.created_at; if (latest && (!lastSeen[room] || Date.parse(latest) > Date.parse(lastSeen[room]))) { lastSeen[room] = latest; saveLastSeen(); } }
async function refreshUnread() {
  if (!currentUser) return;
  const userId = currentUser.id; const request = ++unreadRequest;
  const results = await Promise.all(Object.keys(rooms).map(async room => {
    if (room === currentRoom && !document.hidden) return [room, 0];
    const { count, error } = await supabase.from('messages').select('id', { count: 'exact', head: true }).eq('room', room).gt('created_at', lastSeen[room]).or(`user_id.is.null,user_id.neq.${userId}`);
    if (error) { console.error('Unable to count unread messages:', error); return [room, null]; }
    return [room, count || 0];
  }));
  if (request !== unreadRequest || currentUser?.id !== userId) return;
  let total = 0;
  results.forEach(([room, count]) => { if (count === null) return; const badge = roomMenuList.querySelector(`[data-room="${room}"] .unread-count`); badge.hidden = count === 0; badge.textContent = count > 99 ? '99+' : String(count); badge.setAttribute('aria-label', `${count} unread messages`); total += count; });
  menuUnread.hidden = total === 0; menuUnread.textContent = total > 99 ? '99+' : String(total); roomMenuButton.setAttribute('aria-label', total ? `Choose chat, ${total} unread messages` : 'Choose chat');
}
async function loadMessages(scrollToBottom = false) { const room = currentRoom; const request = ++messagesRequest; const { data, error } = await supabase.from('messages').select('*').eq('room', room).order('created_at'); if (request !== messagesRequest || !currentUser) return; if (error) { showEmpty('Unable to load messages. Check that the chat rooms database update has been applied.'); console.error(error); return; } const ids = data.map(message => message.id); const result = ids.length ? await supabase.from('reactions').select('*').in('message_id', ids) : { data: [], error: null }; if (request !== messagesRequest || !currentUser) return; if (result.error) { showEmpty('Unable to load reactions.'); console.error(result.error); return; } savedMessages = data; reactions = result.data; render(scrollToBottom); markRoomRead(room, data); refreshUnread(); }
function closeRoomMenu() { roomMenuList.hidden = true; roomMenuButton.setAttribute('aria-expanded', 'false'); }
roomMenuButton.onclick = () => { const opening = roomMenuList.hidden; roomMenuList.hidden = !opening; roomMenuButton.setAttribute('aria-expanded', String(opening)); };
roomMenuList.addEventListener('click', event => { const button = event.target.closest('[data-room]'); if (!button) return; closeRoomMenu(); if (button.dataset.room === currentRoom) return; currentRoom = button.dataset.room; roomTitle.textContent = rooms[currentRoom]; roomMenuList.querySelectorAll('[data-room]').forEach(item => item.setAttribute('aria-current', String(item === button))); savedMessages = []; reactions = []; messages.replaceChildren(); showEmpty('Loading messages…'); loadMessages(true); });
document.addEventListener('click', event => { if (!event.target.closest('.room-menu')) closeRoomMenu(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape' && !roomMenuList.hidden) { closeRoomMenu(); roomMenuButton.focus(); } });
async function toggleReaction(messageId, emoji, active) { const result = active ? await supabase.from('reactions').delete().eq('message_id', messageId).eq('emoji', emoji).eq('user_id', currentUser.id) : await supabase.from('reactions').insert({ message_id: messageId, emoji, user_id: currentUser.id }); if (result.error) return alert(result.error.message); loadMessages(); }
function renderEditImages() {
  editImages.replaceChildren();
  imagesBeingEdited.forEach((src, index) => {
    const preview = document.createElement('div'); preview.className = 'edit-image';
    const image = new Image(); image.src = src; image.alt = `Attached image ${index + 1}`;
    const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'edit-image-remove'; remove.setAttribute('aria-label', `Remove image ${index + 1}`);
    remove.onclick = () => { imagesBeingEdited.splice(index, 1); renderEditImages(); };
    preview.append(image, remove); editImages.append(preview);
  });
}
function editMessage(message) { messageBeingEdited = message; imagesBeingEdited = [...(message.images || [])]; editText.value = message.text || ''; renderEditImages(); editDialog.showModal(); editText.focus(); }
function deleteMessage(messageId) { messageBeingDeleted = messageId; deleteDialog.showModal(); }
async function loadProfile() {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', currentUser.id).maybeSingle();
  if (error) throw error;
  if (data) { profile = { name: data.username, avatar: data.avatar || '', bio: data.bio || '', website: data.website || '' }; return; }
  const name = currentUser.user_metadata?.full_name || currentUser.user_metadata?.name || currentUser.email?.split('@')[0] || 'Anonymous';
  const avatar = currentUser.user_metadata?.avatar_url || '';
  const { error: saveError } = await supabase.from('profiles').insert({ id: currentUser.id, username: name, avatar });
  if (saveError) throw saveError;
  profile = { name, avatar };
}

async function upload(file, folder = '') { const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg'; const name = `${folder}${crypto.randomUUID()}.${extension}`; const { error } = await supabase.storage.from('chat-images').upload(name, file, { contentType: file.type, upsert: false }); if (error) throw error; return supabase.storage.from('chat-images').getPublicUrl(name).data.publicUrl; }

function openProfileEditor() { closeRoomMenu(); profileName.value = profile.name; profileBio.value = profile.bio || ''; profileWebsite.value = profile.website || ''; pendingAvatar = null; showAvatar(profilePreview, profile.name); profileDialog.showModal(); }
profileButton.onclick = openProfileEditor;
mobileProfileButton.onclick = openProfileEditor;
document.querySelector('#close-profile').onclick = () => profileDialog.close();
profilePhoto.onchange = () => { const file = profilePhoto.files[0]; if (!file) return; if (file.size > 5 * 1024 * 1024) return alert('The picture must be smaller than 5 MB.'); pendingAvatar = file; profilePreview.src = URL.createObjectURL(file); };
profileForm.addEventListener('submit', async event => { event.preventDefault(); const name = profileName.value.trim(); if (!name) return; const website = profileWebsite.value.trim(); if (website && !safeWebsite(website)) { profileWebsite.setCustomValidity('Please enter an http or https URL.'); profileWebsite.reportValidity(); return; } try { const avatar = pendingAvatar ? await upload(pendingAvatar, 'avatars/') : profile.avatar; const bio = profileBio.value.trim(); const { error } = await supabase.from('profiles').upsert({ id: currentUser.id, username: name, avatar, bio, website, updated_at: new Date().toISOString() }); if (error) throw error; profile = { name, avatar, bio, website }; showAvatar(headerAvatar, profile.name); showAvatar(mobileHeaderAvatar, profile.name); localStorage.setItem(profileKey, JSON.stringify(profile)); profileDialog.close(); } catch (error) { alert(`Unable to save your profile: ${error.message}`); } });
profileWebsite.addEventListener('input', () => profileWebsite.setCustomValidity(''));

photoInput.addEventListener('change', () => { const files = [...photoInput.files].filter(file => file.type.startsWith('image/') && file.size <= 5 * 1024 * 1024); attachments.push(...files); photoInput.value = ''; renderPreviews(); });
field.addEventListener('input', () => { field.style.height = 'auto'; field.style.height = `${field.scrollHeight}px`; });
field.addEventListener('keydown', event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); form.requestSubmit(); } });
form.addEventListener('submit', async event => {
  event.preventDefault(); const text = field.value.trim(); if (!text && !attachments.length) return;
  const submit = form.querySelector('button[type="submit"]'); submit.disabled = true;
  closeRoomMenu(); roomMenuButton.disabled = true;
  const room = currentRoom;
  try { if (!currentUser) throw new Error('Please sign in with Google first.'); const images = await Promise.all(attachments.map(file => upload(file))); const { error } = await supabase.from('messages').insert({ text, images, author: profile.name, avatar: profile.avatar || null, user_id: currentUser.id, room }); if (error) throw error; field.value = ''; field.style.height = 'auto'; attachments = []; renderPreviews(); if (room === currentRoom) await loadMessages(true); } catch (error) { alert(`Unable to send the message: ${error.message}`); } finally { submit.disabled = !currentUser; roomMenuButton.disabled = false; }
});

async function updateSession(session) {
  currentUser = session?.user || null;
  if (currentUser && location.href.endsWith('#')) history.replaceState(history.state, '', location.pathname + location.search);
  if (!currentUser) { messagesRequest++; closeRoomMenu(); }
  if (currentUser) { try { lastSeen = JSON.parse(localStorage.getItem(`asm-chat-last-seen:${currentUser.id}`) || '{}'); } catch { lastSeen = {}; } const now = new Date().toISOString(); Object.keys(rooms).forEach(room => { if (!lastSeen[room]) lastSeen[room] = now; }); saveLastSeen(); }
  welcome.hidden = !!currentUser;
  chat.hidden = !currentUser;
  authButton.textContent = currentUser ? 'Sign out' : 'Continue with Google';
  profileButton.disabled = !currentUser;
  mobileProfileButton.disabled = !currentUser;
  field.disabled = !currentUser;
  form.querySelector('button[type="submit"]').disabled = !currentUser;
  if (!currentUser) return showEmpty('Sign in with Google to join the chat.');
  await loadProfile();
  showAvatar(headerAvatar, profile.name);
  showAvatar(mobileHeaderAvatar, profile.name);
  await loadMessages();
}
async function handleAuth() {
  if (!supabase) return alert('Configure Supabase in supabase-config.js.');
  if (currentUser) return supabase.auth.signOut();
  const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${location.origin}${location.pathname}` } });
  if (error) alert(error.message);
}
authButton.onclick = handleAuth;
mobileAuthButton.onclick = () => { closeRoomMenu(); handleAuth(); };
welcomeAuthButton.onclick = handleAuth;
document.addEventListener('visibilitychange', () => { if (currentUser) { if (!document.hidden) loadMessages(); else refreshUnread(); } });
if (!configured) showEmpty('Configure Supabase in supabase-config.js.');
else { supabase.auth.getSession().then(({ data }) => updateSession(data.session)); supabase.auth.onAuthStateChange((_event, session) => updateSession(session)); supabase.channel('messages-live').on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, () => { if (currentUser) { loadMessages(); refreshUnread(); } }).subscribe(); }
