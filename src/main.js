import { shayaris } from './content/shayaris.js';
import { letter } from './content/letter.js';
const root = document.querySelector('#root');
const siteBase = new URL('./', document.baseURI).pathname;
let memories = [];
let memoriesStatus = 'loading';
let memoriesError = '';
let memoriesRequest;
root.innerHTML = `<main class="page-shell"><div class="ambient ambient-one"></div><div class="ambient ambient-two"></div>
<header class="masthead"><span class="tiny-rule"></span><p class="eyebrow">A little keepsake for the year ahead</p><h1>To My Favourite <em>Person</em></h1><p class="subtitle">One more year of memories, laughter, love and us.</p><div class="year-mark"><span>✳</span><b>2027</b><span>✳</span></div></header>
<section class="cards" aria-label="Your keepsake">
<button class="memory-card card" data-open="memories"><div class="card-top"><span class="number">01</span><span class="card-icon">▧</span></div><div class="memory-art"><div class="sun"></div><div class="arch arch-back"></div><div class="arch arch-front">♡</div><span class="art-sparkle s1">✦</span><span class="art-sparkle s2">✧</span><span class="art-stem">〰</span></div><div class="card-copy"><p class="card-kicker">The moments that made us</p><h2>Our Memories</h2><p class="card-description">Little pieces of forever, gathered in one place.</p><span class="card-link">Open the album <b>→</b></span></div></button>
<button class="poetry-card card" data-open="shayaris"><div class="card-top"><span class="number">02</span><span class="card-icon">◫</span></div><div class="poem-preview"><span class="quote-mark">“</span><p>Aapki nazron mein<br>kuch aisa <em>jaadu hai.</em></p><span class="preview-line"></span><small>WORDS FROM THE HEART</small></div><div class="card-copy"><p class="card-kicker">A few words, just for you</p><h2>Shayaris</h2><p class="card-description">For the feelings that are too lovely to leave unsaid.</p><span class="card-link">Read the verses <b>→</b></span></div></button>
<button class="letter-card card" data-open="letter"><div class="card-top"><span class="number">03</span><span class="card-icon">✉</span></div><div class="envelope-stage"><div class="envelope-shadow"></div><div class="envelope"><div class="envelope-paper"><span>for you, always</span><b>♡</b></div><div class="env-back"></div><div class="env-left"></div><div class="env-right"></div><div class="env-flap"></div><div class="seal">♡</div></div><span class="envelope-spark">✧</span></div><div class="card-copy"><p class="card-kicker">A little something to keep</p><h2>A Letter For You</h2><p class="card-description">A note from my heart to the person who holds it.</p><span class="card-link">Open your letter <b>→</b></span></div></button>
</section><section class="music-note" aria-label="A song for us"><div class="music-heading"><span class="music-overline">A LITTLE MUSIC FOR US</span><p>Found on the softer side of the year.</p></div><div class="cassette" id="cassette"><div class="cassette-topline"><span>STEREO · HIGH BIAS</span><span>90</span></div><div class="cassette-label"><span class="label-script">a song for us</span><strong>OUR LITTLE FOREVER</strong><span class="label-stars">✳ &nbsp; ✧ &nbsp; ✳</span></div><div class="tape-window"><div class="tape-reel reel-left"><i></i></div><div class="tape-path"></div><div class="tape-reel reel-right"><i></i></div></div><div class="cassette-bottomline"><span>MADE WITH LOVE</span><span>2027</span><span>♥</span></div></div><div class="tape-controls"><button class="play-toggle" id="play-toggle" aria-label="Play song" aria-pressed="false"><span class="play-glyph">▶</span></button><span class="time-current">0:00</span><input id="song-seek" type="range" min="0" max="100" step="0.1" value="0" aria-label="Song position"><span class="time-total">0:45</span></div><p class="song-caption">Your song, playing just for this moment.</p><audio id="song" preload="metadata" src="${siteBase}audio/our-song.mp3"></audio></section><footer><span class="footer-flower">✿</span><p>Here's to another year of choosing each other.<br><em>Happy New Year, my love.</em> <span class="footer-heart">♥</span></p><span class="footer-flower">✿</span></footer><div id="overlay-root"></div></main>`;
let active = '', photo = 0, poem = 0, paused = false, slideshowTimer, trigger;
const safe = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function open(which, source) { active = which; trigger = source; if (which === 'memories') { photo = 0; paused = false; } if (which === 'shayaris') poem = 0; renderModal(); document.querySelector('.close')?.focus(); }
function close() { active = ''; clearInterval(slideshowTimer); document.body.style.overflow = ''; document.querySelector('#overlay-root').innerHTML = ''; trigger?.focus(); }
function renderModal() {
 document.body.style.overflow = 'hidden'; let html = '';
 if (active === 'memories') html = `<p class="modal-eyebrow">THE MOMENTS THAT MADE US</p><h2>Our Memories</h2>${memoriesStatus === 'loading' ? `<div class="album-message"><span class="album-spinner" aria-hidden="true"></span><h3>Gathering our moments…</h3><p>Your album is getting ready.</p></div>` : memoriesStatus === 'error' ? `<div class="album-message album-error"><span class="empty-icon">♡</span><h3>The album is taking a little longer.</h3><p>${safe(memoriesError || 'Please try loading your memories again.')}</p><button class="retry-memories" data-retry-memories>Try again</button></div>` : memories.length ? `<div class="slideshow"><img src="${safe(memories[photo].src)}" alt="A memory together"><button class="slide-arrow left" aria-label="Previous photo">←</button><button class="slide-arrow right" aria-label="Next photo">→</button>${memories[photo].caption || memories[photo].date ? `<p class="photo-caption">${safe(memories[photo].date || '')}${memories[photo].date && memories[photo].caption ? ' · ' : ''}${safe(memories[photo].caption || '')}</p>` : ''}<div class="dots">${memories.map((_,i)=>`<button class="dot ${i===photo?'selected':''}" aria-label="Photo ${i+1}" data-photo="${i}"></button>`).join('')}</div></div>` : `<div class="empty-album"><div class="empty-icon">▧</div><h3>Your memories will live here.</h3><p>Add photographs to <code>public/images/memories/</code>; the album will pick them up on the next preview or deployment.</p><span>Every little moment, right where it belongs.</span></div>`}`;
 if (active === 'shayaris') { const s = shayaris[poem]; html = `<p class="modal-eyebrow">A FEW WORDS, JUST FOR YOU</p><div class="poetry-view"><span class="big-quote">“</span><p class="poem-label">${safe(s.label)}</p><div class="poem-lines">${s.lines.map(x=>`<p>${safe(x)}</p>`).join('')}</div><span class="poem-divider">✳ &nbsp; ✧ &nbsp; ✳</span><p class="poem-signoff">with love, always</p></div><div class="poem-controls"><button aria-label="Previous shayari" data-poem="-1">←</button><span>${String(poem+1).padStart(2,'0')} <i>/</i> ${String(shayaris.length).padStart(2,'0')}</span><button aria-label="Next shayari" data-poem="1">→</button></div>`; }
 if (active === 'letter') html = `<div class="letter-wrap"><div class="letter-opening" aria-hidden="true"><div class="opening-envelope"><div class="opening-paper">for you, always</div><div class="opening-envelope-back"></div><div class="opening-envelope-flap"></div><span class="opening-seal">♡</span></div></div><div class="letter-paper"><div class="letter-ornament">✿</div><p class="letter-date">A NOTE FOR THE NEW YEAR · 2027</p><div class="letter-body">${letter.split('\n').map(x=>x ? `<p>${safe(x)}</p>` : '<div class="letter-gap"></div>').join('')}</div><div class="letter-bottom">with all my love <b>♥</b></div></div></div>`;
 document.querySelector('#overlay-root').innerHTML = `<div class="overlay"><section class="modal modal-${active}" role="dialog" aria-modal="true"><button class="close" aria-label="Close">×</button>${html}</section></div>`;
 document.querySelector('.close').onclick = close; document.querySelector('.overlay').onmousedown = e => { if(e.target.classList.contains('overlay')) close(); };
 document.querySelectorAll('[data-photo]').forEach(b=>b.onclick=()=>{photo=+b.dataset.photo;renderModal();});
 document.querySelector('[data-retry-memories]')?.addEventListener('click',()=>{memoriesRequest=null;loadMemories();});
 document.querySelector('.slideshow img')?.addEventListener('error',()=>{
   memories.splice(photo,1);
   if(memories.length){photo%=memories.length;}
   else {memoriesError='None of the listed photographs could be opened. Check the filenames in the manifest.';memoriesStatus='error';}
   renderModal();
 },{once:true});
 document.querySelector('.slide-arrow.left')?.addEventListener('click',()=>{photo=(photo+memories.length-1)%memories.length;renderModal();}); document.querySelector('.slide-arrow.right')?.addEventListener('click',()=>{photo=(photo+1)%memories.length;renderModal();});
 document.querySelector('.slideshow')?.addEventListener('mouseenter',()=>{paused=true;clearInterval(slideshowTimer);}); document.querySelector('.slideshow')?.addEventListener('mouseleave',()=>{paused=false;startSlideshow();}); document.querySelector('.slideshow')?.addEventListener('pointerdown',()=>{paused=true;clearInterval(slideshowTimer);});
 document.querySelectorAll('[data-poem]').forEach(b=>b.onclick=()=>{poem=(poem+(+b.dataset.poem)+shayaris.length)%shayaris.length;renderModal();});
 startSlideshow();
}
function startSlideshow(){clearInterval(slideshowTimer);if(active==='memories'&&memories.length>1&&!paused)slideshowTimer=setInterval(()=>{photo=(photo+1)%memories.length;renderModal();},5000);}
async function loadMemories(){
  if (memoriesRequest) return memoriesRequest;
  memoriesStatus='loading'; memoriesError='';
  if(active==='memories') renderModal();
  memoriesRequest=(async()=>{
    try {
      const response=await fetch(`${siteBase}images/memories/manifest.json`,{cache:'no-cache'});
      if (!response.ok) throw new Error('The photo list could not be loaded. Please try again.');
      const payload=await response.json();
      const entries=Array.isArray(payload)?payload:(Array.isArray(payload.images)?payload.images:[]);
      memories=entries.map(entry=>typeof entry==='string'?{file:entry}:entry).filter(entry=>{
        return entry&&typeof entry.file==='string'&&entry.file===entry.file.split(/[\\/]/).pop()&&/\.(avif|gif|jpe?g|png|webp)$/i.test(entry.file);
      }).map(entry=>({src:`${siteBase}images/memories/${encodeURIComponent(entry.file)}`,caption:typeof entry.caption==='string'?entry.caption:'',date:typeof entry.date==='string'?entry.date:''}));
      memoriesStatus='ready';
    } catch (error) {
      memoriesStatus='error';
      memoriesError=error instanceof Error ? error.message : 'The photo album could not be reached. Please try again.';
    } finally {
      if(active==='memories') renderModal();
    }
  })();
  await memoriesRequest;
  return memoriesRequest;
}
root.addEventListener('click',e=>{const b=e.target.closest('[data-open]');if(b)open(b.dataset.open,b);});
const song = document.querySelector('#song'), playToggle = document.querySelector('#play-toggle'), seek = document.querySelector('#song-seek');
const stamp = value => { if(!Number.isFinite(value)) return '0:00'; const m=Math.floor(value/60),s=Math.floor(value%60); return `${m}:${String(s).padStart(2,'0')}`; };
playToggle.addEventListener('click',async()=>{if(song.paused){try{await song.play();}catch{playToggle.setAttribute('aria-label','Play song');}}else song.pause();});
song.addEventListener('play',()=>{document.querySelector('#cassette').classList.add('is-playing');playToggle.setAttribute('aria-label','Pause song');playToggle.setAttribute('aria-pressed','true');playToggle.querySelector('.play-glyph').textContent='Ⅱ';});
song.addEventListener('pause',()=>{document.querySelector('#cassette').classList.remove('is-playing');playToggle.setAttribute('aria-label','Play song');playToggle.setAttribute('aria-pressed','false');playToggle.querySelector('.play-glyph').textContent='▶';});
song.addEventListener('loadedmetadata',()=>{document.querySelector('.time-total').textContent=stamp(song.duration);});
song.addEventListener('timeupdate',()=>{document.querySelector('.time-current').textContent=stamp(song.currentTime);if(Number.isFinite(song.duration))seek.value=String(song.currentTime/song.duration*100);});
song.addEventListener('ended',()=>{song.currentTime=0;});
seek.addEventListener('input',()=>{if(Number.isFinite(song.duration))song.currentTime=Number(seek.value)/100*song.duration;});
loadMemories();
document.addEventListener('keydown',e=>{if(!active)return;if(e.key==='Escape')close();if(active==='shayaris'&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){poem=(poem+(e.key==='ArrowRight'?1:-1)+shayaris.length)%shayaris.length;renderModal();}if(active==='memories'&&(e.key==='ArrowRight'||e.key==='ArrowLeft')&&memories.length){photo=(photo+(e.key==='ArrowRight'?1:-1)+memories.length)%memories.length;renderModal();}});
