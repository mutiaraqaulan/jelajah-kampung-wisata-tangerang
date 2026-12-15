(() => {
 const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
 const data=(window.DATA_KAMPUNG&&DATA_KAMPUNG.features)||[];
 const featured=window.STORY_FEATURED;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const modal=$('#placeModal'); let activeImages=[], imageIndex=0;
 function mapUrl(f){return `peta.html?lokasi=${encodeURIComponent(f?.properties?.id??'')}`;}
 function renderGallery(){
  const im=$('#modalPhoto'), note=$('#modalPhotoNote'), wrap=$('#modalPhotoGallery');
  if(!activeImages.length){wrap.hidden=true;return;}
  wrap.hidden=false;im.hidden=false;im.src='assets/foto/'+activeImages[imageIndex];im.alt=$('#modalTitle').textContent+' — dokumentasi '+(imageIndex+1);
  note.textContent=`Dokumentasi lokasi · ${imageIndex+1}/${activeImages.length}`;
  $('#photoPrev').hidden=activeImages.length<2;$('#photoNext').hidden=activeImages.length<2;
 }
 function showModal(f,item,withPhotos){
  const p=f?.properties||{}, coords=f?.geometry?.coordinates||[];
  $('#modalKicker').textContent=item.kicker||p.kat||'CERITA KAMPUNG';
  $('#modalTitle').textContent=item.title||p.n||'Kampung wisata';
  $('#modalLocation').innerHTML=`<i class="fa-solid fa-location-dot"></i> ${esc([p.kl,p.kc,'Kota Tangerang'].filter(Boolean).join(' · '))}`;
  const mainStory=item.story||`${p.n||'Lokasi ini'} merupakan bagian dari ragam kampung wisata Kota Tangerang. Data yang tersedia mencatat tema kegiatan berupa ${p.tm||p.kat||'kegiatan masyarakat'}${p.kc?` di Kecamatan ${p.kc}`:''}. Informasi ini menjadi pengantar untuk mengenali potensi setempat, memahami aktivitas yang dikembangkan, dan melihat bagaimana lingkungan dapat menjadi ruang belajar bersama.`;
  $('#modalStory').innerHTML=`<p>${esc(mainStory)}</p><p>Setiap kampung memiliki kondisi dan kegiatan yang dapat berubah dari waktu ke waktu. Saat berkunjung, hormati warga dan aktivitas sehari-hari, mintalah izin sebelum memotret orang atau area privat, serta jaga kebersihan lingkungan.</p>`;
  const activities=item.activities||[p.tm||'Mengenal potensi lokal','Mengamati lingkungan dan aktivitas warga','Belajar tentang inisiatif masyarakat'];
  $('#modalActivities').innerHTML=activities.map(x=>`<li>${esc(x)}</li>`).join('');
  $('#modalFacts').innerHTML=`<div class="modal-fact"><b>Tema</b>${esc(p.kat||item.kicker||'Kampung wisata')}</div><div class="modal-fact"><b>Wilayah</b>${esc(p.kc||'Kota Tangerang')}</div><div class="modal-fact"><b>Kelurahan</b>${esc(p.kl||'—')}</div>`;
  activeImages=withPhotos?(item.images||[]):[];imageIndex=0;renderGallery();
  $('#modalMap').href=mapUrl(f);

  modal.querySelector('.story-modal-panel')?.classList.toggle('no-photo',!withPhotos);
  $('#modalPhotoSearch').hidden=true;$('#modalStorySource').hidden=true;
  modal.classList.add('open');modal.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';
 }
 function openPlace(id){const f=data.find(f=>String(f.properties?.id)===String(id));const item=featured[String(id)];if(f&&item)showModal(f,item,true);}
 function openRecord(id){const f=data.find(f=>String(f.properties?.id)===String(id));if(f){const item=featured[String(id)];showModal(f,item||{kicker:f.properties.kat||'CERITA KAMPUNG'},!!item);}}
 const close=()=>{modal?.classList.remove('open');modal?.setAttribute('aria-hidden','true');document.body.style.overflow='';};
 $('#photoPrev')?.addEventListener('click',()=>{imageIndex=(imageIndex+activeImages.length-1)%activeImages.length;renderGallery();});
 $('#photoNext')?.addEventListener('click',()=>{imageIndex=(imageIndex+1)%activeImages.length;renderGallery();});
 const grid=$('#discoverGrid');
 grid?.addEventListener('click',e=>{const c=e.target.closest('[data-place-id]');if(c)openPlace(c.dataset.placeId)});
 grid?.addEventListener('keydown',e=>{const c=e.target.closest('[data-place-id]');if(c&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openPlace(c.dataset.placeId)}});
 $$('[data-close-modal]').forEach(x=>x.addEventListener('click',close));
 addEventListener('keydown',e=>{if(e.key==='Escape')close()});
 // Daftar 112 lokasi dalam carousel horizontal, tanpa gambar
 const rail=$('#browseRail'), count=$('#browseCount'); let activeCategory='Semua';
 const cats=['Semua','Edukasi & Literasi','Pertanian & Ketahanan Pangan','UMKM & Kuliner','Tematik Lainnya'];
 function drawRail(){
  if(!rail)return;
  const filtered=data.filter(f=>{
   const cat=f.properties?.kat||'';
   if(activeCategory==='Semua') return true;
   if(activeCategory==='Pertanian & Ketahanan Pangan') return ['Pertanian & Ketahanan Pangan','Perikanan'].includes(cat);
   if(activeCategory==='Tematik Lainnya') return ['Tematik Lainnya','Seni, Mural & Kerajinan'].includes(cat);
   return cat===activeCategory;
  });
  rail.innerHTML=filtered.map(f=>{const p=f.properties||{};return `<button class="browse-card" data-record-id="${esc(p.id)}"><span class="browse-card-kicker">${esc(p.kat||'Kampung wisata')}</span><strong>${esc(p.n||'Kampung wisata')}</strong><small><i class="fa-solid fa-location-dot"></i> ${esc(p.kl||'')} · ${esc(p.kc||'')}</small><span class="browse-read">Baca cerita <i class="fa-solid fa-arrow-right"></i></span></button>`}).join('');
  count.textContent=`Menampilkan ${filtered.length} dari ${data.length} lokasi pada basis data. Geser untuk melihat pilihan lainnya.`;
 }
 drawRail();
 $('#browseFilters')?.addEventListener('click',e=>{const b=e.target.closest('[data-category]');if(!b)return;activeCategory=b.dataset.category;$$('#browseFilters button').forEach(x=>x.classList.toggle('active',x===b));rail.scrollTo({left:0,behavior:'smooth'});drawRail();});
 rail?.addEventListener('click',e=>{const c=e.target.closest('[data-record-id]');if(c)openRecord(c.dataset.recordId);});
 $('#browsePrev')?.addEventListener('click',()=>rail.scrollBy({left:-340,behavior:'smooth'}));
 $('#browseNext')?.addEventListener('click',()=>rail.scrollBy({left:340,behavior:'smooth'}));
 const storyId=new URLSearchParams(location.search).get('cerita');if(storyId)openRecord(storyId);
 const nav=$('#mainNav'),toggle=$('#menuToggle');toggle?.addEventListener('click',()=>nav.classList.toggle('open'));$$('#mainNav a').forEach(a=>a.addEventListener('click',()=>nav.classList.remove('open')));
 const progress=$('#readingProgress');const update=()=>{const max=document.documentElement.scrollHeight-innerHeight;progress.style.width=(max>0?scrollY/max*100:0)+'%'};addEventListener('scroll',update,{passive:true});update();
 const observer=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');observer.unobserve(e.target)}}),{threshold:.1});
 $$('.section-heading,.story-banner,.chapter-heading,.destination-card,.journey-photo,.story-steps article,.hope-copy').forEach(el=>{el.classList.add('reveal');observer.observe(el)});
})();