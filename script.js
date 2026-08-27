/* ============================================================
   Generator Proposal TMT — script.js
   ============================================================ */

/* ---------------- Wizard navigation ---------------- */
const stepLabels = ["Data Lembaga", "Pelatihan & Penandatanganan", "Daftar Peserta", "Lampiran"];
let currentStep = 1;
const totalSteps = 4;

function renderStepsBar(){
  const bar = document.getElementById('stepsBar');
  bar.innerHTML = '';
  stepLabels.forEach((label, i)=>{
    const n = i + 1;
    const stepEl = document.createElement('div');
    stepEl.className = 'step' + (n === currentStep ? ' active' : '') + (n < currentStep ? ' done' : '');
    stepEl.innerHTML = `<div class="dot">${n < currentStep ? '✓' : n}</div><div class="label">${label}</div>`;
    bar.appendChild(stepEl);
    if(n < totalSteps){
      const c = document.createElement('div');
      c.className = 'connector' + (n < currentStep ? ' done' : '');
      bar.appendChild(c);
    }
  });
}

function showStep(n){
  document.querySelectorAll('.stepPane').forEach(p=>{
    p.style.display = (parseInt(p.dataset.step) === n) ? 'block' : 'none';
  });
  document.getElementById('btnPrev').style.visibility = (n === 1) ? 'hidden' : 'visible';
  document.getElementById('btnNext').hidden = (n === totalSteps);
  document.getElementById('btnGenerate').hidden = (n !== totalSteps);
  renderStepsBar();
  window.scrollTo({top:0, behavior:'smooth'});
}

function validateStepVisualOnly(n){
  let missingCount = 0;
  const pane = document.querySelector(`.stepPane[data-step="${n}"]`);
  if(!pane) return 0;
  pane.querySelectorAll('[required]').forEach(el=>{
    el.classList.remove('required-err');
    if(!el.value || !el.value.trim()){
      el.classList.add('required-err');
      missingCount++;
    }
  });
  if(n === 4){
    const logo = document.getElementById('fileLogo');
    if(logo && !logo.files.length){ logo.classList.add('required-err'); missingCount++; }
    else if(logo){ logo.classList.remove('required-err'); }
  }
  return missingCount;
}

function validateAllStepsStrict(){
  let ok = true;
  for(let n = 1; n <= totalSteps; n++){
    const pane = document.querySelector(`.stepPane[data-step="${n}"]`);
    if(!pane) continue;
    pane.querySelectorAll('[required]').forEach(el=>{
      el.classList.remove('required-err');
      if(!el.value || !el.value.trim()){
        el.classList.add('required-err');
        ok = false;
      }
    });
  }
  const logo = document.getElementById('fileLogo');
  if(logo){
    if(!logo.files.length){ logo.classList.add('required-err'); ok = false; }
    else { logo.classList.remove('required-err'); }
  }
  return ok;
}

document.querySelectorAll('[required]').forEach(el=>{
  el.addEventListener('input', ()=>{
    if(el.value && el.value.trim()) el.classList.remove('required-err');
  });
  el.addEventListener('change', ()=>{
    if(el.value && el.value.trim()) el.classList.remove('required-err');
  });
});
const fileLogoEl = document.getElementById('fileLogo');
if(fileLogoEl){
  fileLogoEl.addEventListener('change', function(){
    if(this.files.length) this.classList.remove('required-err');
  });
}

document.getElementById('btnNext').addEventListener('click', ()=>{
  const missingCount = validateStepVisualOnly(currentStep);
  if(missingCount > 0){
    showToast(`Ada ${missingCount} field wajib yang belum diisi. Anda bisa lanjut dulu, lengkapi sebelum Generate.`);
  }
  currentStep = Math.min(totalSteps, currentStep + 1);
  showStep(currentStep);
});
document.getElementById('btnPrev').addEventListener('click', ()=>{
  currentStep = Math.max(1, currentStep - 1);
  showStep(currentStep);
});

/* ---------------- Peserta table ---------------- */
let pesertaRows = [];
let pesertaCounter = 0;

function addPesertaRow(){
  pesertaCounter++;
  const id = pesertaCounter;
  pesertaRows.push(id);
  const tbody = document.getElementById('pesertaBody');
  const tr = document.createElement('tr');
  tr.dataset.id = id;
  tr.innerHTML = `
    <td class="noc">${pesertaRows.length}</td>
    <td><input type="text" class="p-nama"></td>
    <td><input type="text" class="p-nik"></td>
    <td><input type="text" class="p-alamat"></td>
    <td>
      <select class="p-seragam">
        <option value="-">-</option>
        <option>S</option><option>M</option><option>L</option>
        <option>XL</option><option>XXL</option><option>XXXL</option>
      </select>
    </td>
    <td><button type="button" class="rm-btn" onclick="removePesertaRow(${id})">Hapus</button></td>
  `;
  tbody.appendChild(tr);
}

function removePesertaRow(id){
  pesertaRows = pesertaRows.filter(x=>x !== id);
  const row = document.querySelector(`tr[data-id="${id}"]`);
  if(row) row.remove();
  document.querySelectorAll('#pesertaBody tr').forEach((tr, i)=>{
    tr.querySelector('.noc').textContent = i + 1;
  });
}
document.getElementById('btnTambahPeserta').addEventListener('click', addPesertaRow);
addPesertaRow();

document.getElementById('pesertaManualChk').addEventListener('change', function(){
  document.getElementById('pesertaTableWrap').style.display = this.checked ? 'none' : 'block';
  document.getElementById('pesertaUploadWrap').hidden = !this.checked;
});

/* ---------------- Dynamic Lampiran management ---------------- */
let lampiranRows = [];
let lampiranCounter = 0;

const defaultLampiranTemplates = [
  { title: 'Instruktur', accept: 'application/pdf,image/*', multiple: true, hint: 'Upload CV instruktur (PDF atau JPG/PNG)' },
  { title: 'Foto Dokumentasi A (Lokasi Pelatihan)', accept: 'image/*', multiple: true, hint: 'Upload foto lokasi pelatihan (JPG/PNG)' },
  { title: 'Foto Dokumentasi B (Fasilitas)', accept: 'image/*', multiple: true, hint: 'Upload foto fasilitas (JPG/PNG)' }
];

function renumberLampiran(){
  const cards = document.querySelectorAll('#lampiranList .lampiran-card');
  cards.forEach((card, idx)=>{
    const badge = card.querySelector('.lampiran-no');
    if(badge) badge.textContent = String(idx + 1);
  });
}

function addLampiranRow(templateIdx){
  lampiranCounter++;
  const id = lampiranCounter;
  lampiranRows.push(id);
  const tpl = templateIdx != null ? defaultLampiranTemplates[templateIdx] : null;
  const list = document.getElementById('lampiranList');
  const card = document.createElement('div');
  card.className = 'lampiran-card';
  card.dataset.id = id;
  const accept = tpl ? tpl.accept : 'application/pdf,image/*,.xlsx,.xls,.csv';
  const multiple = tpl ? tpl.multiple : true;
  const placeholder = tpl ? tpl.title : '';
  const hint = tpl ? tpl.hint : 'Upload PDF, Excel/CSV (otomatis jadi gambar di Word) atau JPG/PNG. Maksimal 5 MB per file.';
  card.innerHTML = `
    <div class="lampiran-header">
      <span class="lampiran-no">${lampiranRows.length}</span>
      <div class="lampiran-title-input">
        <input type="text" class="lamp-judul" placeholder="Judul Lampiran. Contoh: CV Instruktur, Foto Dokumentasi, dll." value="${placeholder}">
      </div>
      <button type="button" class="lampiran-rm" onclick="removeLampiranRow(${id})">Hapus</button>
    </div>
    <div class="lampiran-files">
      <label class="manual-chk">
        <input type="checkbox" class="lamp-manual"> Dilampirkan secara manual (tidak diupload)
      </label>
      <input type="file" class="lamp-file" accept="${accept}" ${multiple ? 'multiple' : ''}>
      <div class="hint">${hint}</div>
      <span class="file-count" style="display:none;">0 file dipilih</span>
    </div>
  `;
  list.appendChild(card);

  const titleInput = card.querySelector('.lamp-judul');
  titleInput.addEventListener('input', ()=>{ titleInput.dataset.touched = '1'; });
  const fileInput = card.querySelector('.lamp-file');
  const countBadge = card.querySelector('.file-count');
  fileInput.addEventListener('change', ()=>{
    if(fileInput.files.length){
      countBadge.style.display = 'inline-block';
      countBadge.textContent = `${fileInput.files.length} file dipilih`;
    } else {
      countBadge.style.display = 'none';
    }
  });
  const manualChk = card.querySelector('.lamp-manual');
  manualChk.addEventListener('change', ()=>{
    fileInput.disabled = manualChk.checked;
    fileInput.style.opacity = manualChk.checked ? '0.5' : '1';
  });
  renumberLampiran();
}

function removeLampiranRow(id){
  lampiranRows = lampiranRows.filter(x=>x !== id);
  const card = document.querySelector(`#lampiranList .lampiran-card[data-id="${id}"]`);
  if(card) card.remove();
  renumberLampiran();
}

document.getElementById('btnTambahLampiran').addEventListener('click', ()=>{
  addLampiranRow(null);
});

/* ---------------- RTL "Lainnya" toggle ---------------- */
document.getElementById('rtlLainnyaChk').addEventListener('change', function(){
  document.getElementById('rtlLainnyaWrap').hidden = !this.checked;
});

/* ---------------- Toast ---------------- */
function showToast(msg){
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(()=>t.classList.remove('show'), 3200);
}

/* ---------------- Data collection ---------------- */
function val(id){ const el = document.getElementById(id); return el ? el.value.trim() : ''; }

function collectData(){
  const rtl = Array.from(document.querySelectorAll('.checks input[type=checkbox]:checked')).map(c=>c.value);
  if(document.getElementById('rtlLainnyaChk').checked){
    const idx = rtl.indexOf('Lainnya');
    const txt = document.getElementById('rtlLainnyaText').value.trim();
    if(idx > -1 && txt) rtl[idx] = txt;
  }
  return {
    namaLembaga: val('namaLembaga'),
    jenisStakeholder: val('jenisStakeholder'),
    bidangUsaha: val('bidangUsaha'),
    alamatLembaga: val('alamatLembaga'),
    emailLembaga: val('emailLembaga'),
    teleponLembaga: val('teleponLembaga'),
    noAkta: val('noAkta'), noSk: val('noSk'), noDomisili: val('noDomisili'),
    latarBelakang: val('latarBelakang'),
    tujuan: val('tujuan'),
    sasaran: val('sasaran'),
    strukturOrganisasiTeks: val('strukturOrganisasiTeks'),
    babIIIGrupDiskusi: val('babIIIGrupDiskusi'),
    babIIIEvaluasiPendampingan: val('babIIIEvaluasiPendampingan'),
    babIIIAksesPasarLegalitas: val('babIIIAksesPasarLegalitas'),
    judulPelatihan: val('judulPelatihan'),
    lokasiPelatihan: val('lokasiPelatihan') || val('alamatLembaga'),
    nomorSurat: val('nomorSurat'),
    tanggalSurat: val('tanggalSurat'),
    programPelatihan: val('programPelatihan'),
    metodeSdm: val('metodeSdm'),
    calonPesertaNarasi: val('calonPesertaNarasi'),
    rtl,
    rtlNarasi: val('rtlNarasi'),
    namaTtd: val('namaTtd'), jabatanTtd: val('jabatanTtd'),
    kotaTtd: val('kotaTtd'), tanggalTtd: val('tanggalTtd'),
    jumlahPeserta: val('jumlahPeserta'),
    pesertaManual: document.getElementById('pesertaManualChk').checked,
    peserta: Array.from(document.querySelectorAll('#pesertaBody tr')).map(tr=>({
      nama: tr.querySelector('.p-nama').value,
      nik: tr.querySelector('.p-nik').value,
      alamat: tr.querySelector('.p-alamat').value,
      seragam: tr.querySelector('.p-seragam').value
    })).filter(p=>p.nama.trim() !== '')
  };
}

/* ============================================================
   DOCX GENERATION
   ============================================================ */

function fileToArrayBuffer(file){
  return new Promise((resolve, reject)=>{
    const r = new FileReader();
    r.onload = ()=>resolve(r.result);
    r.onerror = reject;
    r.readAsArrayBuffer(file);
  });
}

function esc(str){
  return String(str == null ? '' : str)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&apos;');
}

function fmtDate(dstr){
  if(!dstr) return '';
  const d = new Date(dstr + 'T00:00:00');
  const bulan = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
  return `${d.getDate()} ${bulan[d.getMonth()]} ${d.getFullYear()}`;
}

function getYear(){ return new Date().getFullYear(); }

/* === Paragraph helpers === */
function pPlain(text, opts={}){
  const jc = opts.align ? `<w:jc w:val="${opts.align}"/>` : '';
  const spacing = `<w:spacing w:after="${opts.after != null ? opts.after : 160}" w:line="276" w:lineRule="auto"/>`;
  const bold = opts.bold ? '<w:b/>' : '';
  const italic = opts.italic ? '<w:i/>' : '';
  const underline = opts.underline ? '<w:u w:val="single"/>' : '';
  const sz = opts.size ? `<w:sz w:val="${opts.size}"/><w:szCs w:val="${opts.size}"/>` : '<w:sz w:val="24"/><w:szCs w:val="24"/>';
  const rPr = `<w:rPr>${bold}${italic}${underline}${sz}</w:rPr>`;
  const lines = String(text == null ? '' : text).split('\n');
  const runs = lines.map((line, i)=>{
    const br = i > 0 ? '<w:br/>' : '';
    return `<w:r>${rPr}${br}<w:t xml:space="preserve">${esc(line)}</w:t></w:r>`;
  }).join('');
  return `<w:p><w:pPr>${jc}${spacing}</w:pPr>${runs}</w:p>`;
}

function pEmpty(){ return `<w:p><w:pPr><w:spacing w:after="80"/></w:pPr></w:p>`; }
function pPageBreak(){ return `<w:p><w:r><w:br w:type="page"/></w:r></w:p>`; }

/* Section-break paragraph: closes the CURRENT section (the content before it),
   optionally attaching a header to that section only, then starts a new page/section. */
function pSectionBreak(opts={}){
  const headerRef = opts.headerId ? `<w:headerReference w:type="default" r:id="${opts.headerId}"/>` : '';
  return `<w:p><w:pPr><w:sectPr>
    ${headerRef}
    <w:pgSz w:w="11906" w:h="16838"/>
    <w:pgMar w:top="1417" w:right="1417" w:bottom="1417" w:left="1417" w:header="${opts.headerId ? '567' : '708'}" w:footer="708" w:gutter="0"/>
  </w:sectPr></w:pPr></w:p>`;
}

function pBab(number, title){
  return pPlain(`BAB ${number}`, {bold:true, align:'center', size:32, after:60})
       + pPlain(title.toUpperCase(), {bold:true, align:'center', size:32, after:300});
}
function pSubBab(letter, title){
  return pPlain(`${letter}. ${title}`, {bold:true, size:26, after:120});
}

/* === Image helper === */
function pImage(relId, widthEmu, heightEmu, align){
  const jc = align ? `<w:jc w:val="${align}"/>` : '';
  return `<w:p><w:pPr>${jc}<w:spacing w:after="160"/></w:pPr><w:r><w:drawing>
    <wp:inline distT="0" distB="0" distL="0" distR="0">
      <wp:extent cx="${widthEmu}" cy="${heightEmu}"/>
      <wp:effectExtent l="0" t="0" r="0" b="0"/>
      <wp:docPr id="${relId.replace(/\D/g,'') || 1}" name="Image"/>
      <wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr>
      <a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
        <a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">
          <pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
            <pic:nvPicPr><pic:cNvPr id="0" name="Image"/><pic:cNvPicPr/></pic:nvPicPr>
            <pic:blipFill><a:blip r:embed="${relId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>
            <pic:spPr>
              <a:xfrm><a:off x="0" y="0"/><a:ext cx="${widthEmu}" cy="${heightEmu}"/></a:xfrm>
              <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
            </pic:spPr>
          </pic:pic>
        </a:graphicData>
      </a:graphic>
    </wp:inline>
  </w:drawing></w:r></w:p>`;
}

/* === Table helpers === */
function tableRow(cells, opts={}){
  const bold = opts.headerBold ? '<w:b/>' : '';
  const shading = opts.headerBold ? '<w:shd w:val="clear" w:color="auto" w:fill="EFEFEF"/>' : '';
  const widths = opts.widths || null;
  return `<w:tr>${cells.map((c, ci)=>{
    const tcW = widths && widths[ci] ? `<w:tcW w:w="${widths[ci]}" w:type="dxa"/>` : '';
    return `
    <w:tc>
      <w:tcPr>${tcW}<w:tcBorders><w:top w:val="single" w:sz="4" w:color="999999"/><w:bottom w:val="single" w:sz="4" w:color="999999"/><w:left w:val="single" w:sz="4" w:color="999999"/><w:right w:val="single" w:sz="4" w:color="999999"/></w:tcBorders>${shading}<w:vAlign w:val="top"/></w:tcPr>
      <w:p><w:pPr><w:spacing w:after="40"/></w:pPr><w:r><w:rPr>${bold}<w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr><w:t xml:space="preserve">${esc(c)}</w:t></w:r></w:p>
    </w:tc>`;
  }).join('')}</w:tr>`;
}

function buildPesertaTable(d){
  if(d.pesertaManual || d.peserta.length === 0) return '';
  const colWidths = [600, 2600, 2000, 3000, 900];
  const header = tableRow(['No','Nama','NIK','Alamat','Seragam'], {headerBold:true, widths:colWidths});
  const rows = d.peserta.map((p, i)=>tableRow([String(i+1), p.nama, p.nik || '-', p.alamat || '-', p.seragam !== '-' ? p.seragam : '-'], {widths:colWidths})).join('');
  const totalW = colWidths.reduce((s, w)=>s + w, 0);
  return `<w:tbl>
    <w:tblPr>
      <w:tblW w:w="${totalW}" w:type="dxa"/>
      <w:jc w:val="left"/>
      <w:tblLayout w:type="fixed"/>
      <w:tblLook w:val="04A0"/>
      <w:tblBorders>
        <w:top w:val="single" w:sz="4" w:color="999999"/><w:left w:val="single" w:sz="4" w:color="999999"/>
        <w:bottom w:val="single" w:sz="4" w:color="999999"/><w:right w:val="single" w:sz="4" w:color="999999"/>
        <w:insideH w:val="single" w:sz="4" w:color="999999"/><w:insideV w:val="single" w:sz="4" w:color="999999"/>
      </w:tblBorders>
      <w:tblCellMar>
        <w:top w:w="40" w:type="dxa"/><w:left w:w="80" w:type="dxa"/>
        <w:bottom w:w="40" w:type="dxa"/><w:right w:w="80" w:type="dxa"/>
      </w:tblCellMar>
    </w:tblPr>
    <w:tblGrid>
      <w:gridCol w:w="${colWidths[0]}"/>
      <w:gridCol w:w="${colWidths[1]}"/>
      <w:gridCol w:w="${colWidths[2]}"/>
      <w:gridCol w:w="${colWidths[3]}"/>
      <w:gridCol w:w="${colWidths[4]}"/>
    </w:tblGrid>
    ${header}${rows}
  </w:tbl>${pEmpty()}`;
}

/* === Canvas / blob helpers === */
function canvasToBlob(canvas, type, quality){
  return new Promise((resolve)=>{
    try{ canvas.toBlob(b=>resolve(b), type, quality); }
    catch(e){ console.error('toBlob error:', e); resolve(null); }
  });
}
function blobToArrayBuffer(blob){
  return new Promise((resolve, reject)=>{
    const r = new FileReader();
    r.onload = ()=>resolve(r.result);
    r.onerror = reject;
    r.readAsArrayBuffer(blob);
  });
}

/* === PDF → Images (uses pdf.js) === */
async function convertPdfToImages(file){
  const images = [];
  if(typeof pdfjsLib === 'undefined'){
    console.warn('[convertPdfToImages] pdf.js belum ter-load!');
    images.error = 'pdf.js tidak tersedia di halaman ini (cek koneksi internet / CDN diblok)';
    return images;
  }
  try{
    console.log(`[convertPdfToImages] Start convert: "${file.name}" size=${file.size} bytes type=${file.type}`);
    const buf = await fileToArrayBuffer(file);
    const pdf = await pdfjsLib.getDocument({data: buf}).promise;
    const total = pdf.numPages;
    console.log(`[convertPdfToImages] PDF terbuka. ${total} halaman`);
    if(total === 0){ images.error = 'PDF kosong (0 halaman)'; return images; }

    for(let i = 1; i <= total; i++){
      const page = await pdf.getPage(i);
      let scale = 1.8;
      let viewport = page.getViewport({scale});
      while((viewport.width > 4000 || viewport.height > 4000) && scale > 0.8){
        scale -= 0.2;
        viewport = page.getViewport({scale});
      }
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      const ctx = canvas.getContext('2d');
      if(!ctx){ throw new Error('Canvas context 2D tidak tersedia'); }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({canvasContext: ctx, viewport}).promise;

      const blob = await canvasToBlob(canvas, 'image/jpeg', 0.92);
      if(!blob || blob.size < 200){
        throw new Error(`Halaman ${i}: render menghasilkan blob kosong (size=${blob ? blob.size : 0})`);
      }
      const outBuf = await blobToArrayBuffer(blob);
      images.push({
        buffer: outBuf,
        ext: 'jpeg',
        widthPx: canvas.width,
        heightPx: canvas.height,
        widthEmu: Math.round(canvas.width * 9525 / scale),
        heightEmu: Math.round(canvas.height * 9525 / scale)
      });
      console.log(`[convertPdfToImages] Hal ${i} selesai: ${canvas.width}x${canvas.height} px, blob size=${blob.size}`);
    }
  }catch(e){
    console.error('[convertPdfToImages] FATAL ERROR:', e);
    images.error = e.message || String(e);
  }
  console.log(`[convertPdfToImages] Selesai: ${images.length} halaman berhasil`);
  return images;
}

/* === Excel/CSV → Images (render tabel sebagai gambar via html2canvas) === */
async function convertExcelToImages(file){
  const images = [];
  if(typeof XLSX === 'undefined'){
    images.error = 'Pustaka pembaca Excel (SheetJS) tidak tersedia (cek koneksi internet / CDN diblok)';
    return images;
  }
  if(typeof html2canvas === 'undefined'){
    images.error = 'Pustaka html2canvas tidak tersedia (cek koneksi internet / CDN diblok)';
    return images;
  }
  try{
    console.log(`[convertExcelToImages] Start convert: "${file.name}"`);
    const buf = await fileToArrayBuffer(file);
    const wb = XLSX.read(buf, {type:'array'});
    const sheetNames = wb.SheetNames;
    if(!sheetNames.length){ images.error = 'File Excel tidak memiliki sheet'; return images; }

    for(let s = 0; s < sheetNames.length; s++){
      const sheetName = sheetNames[s];
      const sheet = wb.Sheets[sheetName];
      const htmlStr = XLSX.utils.sheet_to_html(sheet, {id:`xlsx-render-${s}`, editable:false});

      const container = document.createElement('div');
      container.style.position = 'fixed';
      container.style.left = '-99999px';
      container.style.top = '0';
      container.style.background = '#ffffff';
      container.style.padding = '16px';
      container.style.fontFamily = 'Arial, sans-serif';
      container.innerHTML = `<div style="font-weight:700;font-size:14px;margin-bottom:8px;">${esc(sheetName)}</div>${htmlStr}`;

      const table = container.querySelector('table');
      if(table){
        table.style.borderCollapse = 'collapse';
        table.style.fontSize = '12px';
        table.querySelectorAll('td, th').forEach(cell=>{
          cell.style.border = '1px solid #999';
          cell.style.padding = '4px 8px';
          cell.style.whiteSpace = 'nowrap';
        });
      }
      document.body.appendChild(container);

      try{
        const scale = 2;
        const canvas = await html2canvas(container, {backgroundColor:'#ffffff', scale});
        const blob = await canvasToBlob(canvas, 'image/jpeg', 0.92);
        if(!blob || blob.size < 200){
          throw new Error(`Sheet "${sheetName}": render menghasilkan gambar kosong`);
        }
        const outBuf = await blobToArrayBuffer(blob);
        images.push({
          buffer: outBuf,
          ext: 'jpeg',
          widthEmu: Math.round(canvas.width * 9525 / scale),
          heightEmu: Math.round(canvas.height * 9525 / scale),
          fileName: `${file.name} (Sheet: ${sheetName})`,
          pageCount: sheetNames.length
        });
        console.log(`[convertExcelToImages] Sheet "${sheetName}" selesai: ${canvas.width}x${canvas.height}px`);
      } finally {
        container.remove();
      }
    }
  }catch(e){
    console.error('[convertExcelToImages] FATAL ERROR:', e);
    images.error = e.message || String(e);
  }
  return images;
}

/* === Media registry helper === */
function createMediaStore(){
  const media = {};
  const rels = [];
  let relCounter = 1;
  return {
    addImageFromArrayBuffer(buf, ext){
      const e = (ext === 'jpg' || ext === 'JPG' || ext === 'JPEG') ? 'jpeg' : (ext || 'png').toLowerCase();
      const name = `image${relCounter}.${e}`;
      media[name] = buf;
      const id = `rIdImg${relCounter}`;
      const ctype = e === 'png' ? 'image/png' : 'image/jpeg';
      rels.push({id, target:`media/${name}`, type: ctype});
      relCounter++;
      return id;
    },
    getMedia(){ return media; },
    getRels(){ return rels; }
  };
}

/* === Aspect-ratio-safe sizing helper === */
function fitImageEmu(widthPx, heightPx, maxWidthEmu, maxHeightEmu){
  const widthEmuNative = Math.round(widthPx * 9525);
  const heightEmuNative = Math.round(heightPx * 9525);
  const scale = Math.min(maxWidthEmu / widthEmuNative, maxHeightEmu / heightEmuNative, 1);
  return {
    widthEmu: Math.round(widthEmuNative * scale),
    heightEmu: Math.round(heightEmuNative * scale)
  };
}

/* === Image dimension helper === */
function getImageDimensions(buffer, fileNameHint){
  return new Promise((resolve, reject)=>{
    try{
      const blob = new Blob([buffer], {
        type: /\.png$/i.test(fileNameHint || '') ? 'image/png' : 'image/jpeg'
      });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = ()=>{
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        URL.revokeObjectURL(url);
        resolve({widthPx:w, heightPx:h});
      };
      img.onerror = ()=>{
        URL.revokeObjectURL(url);
        reject(new Error('Gagal decode gambar (format tidak didukung / file corrupt)'));
      };
      img.src = url;
    }catch(e){ reject(e); }
  });
}

/* === Full DOCX generation === */
/* === Shared helper: proses satu file (PDF, Excel/CSV, atau gambar) menjadi item gambar siap-tanam ===
   Dipakai bersama oleh: upload Struktur Organisasi, upload Data Peserta, dan kartu Lampiran. */
async function processFileToImageItems(f){
  const items = [];
  const errors = [];
  const isPdf = (f.type && f.type === 'application/pdf') || f.name.toLowerCase().endsWith('.pdf');
  const isExcel = /\.(xlsx|xls|csv)$/i.test(f.name) ||
    ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
     'application/vnd.ms-excel', 'text/csv'].includes(f.type);

  try{
    if(isPdf){
      if(typeof pdfjsLib === 'undefined'){
        errors.push(`PDF "${f.name}" tidak dapat dikonversi (pdf.js tidak ter-load — cek koneksi internet)`);
        return {items, errors};
      }
      const pages = await convertPdfToImages(f);
      if(pages.length === 0){
        errors.push(`PDF "${f.name}" gagal: ${pages.error || '0 halaman terbaca'}`);
      } else {
        pages.forEach(pg => items.push({
          buffer: pg.buffer, ext: pg.ext || 'jpeg',
          widthEmu: pg.widthEmu, heightEmu: pg.heightEmu,
          fileName: f.name, pageCount: pages.length
        }));
      }
    } else if(isExcel){
      const sheets = await convertExcelToImages(f);
      if(sheets.length === 0){
        errors.push(`Excel "${f.name}" gagal: ${sheets.error || '0 sheet terbaca'}`);
      } else {
        sheets.forEach(sh => items.push({
          buffer: sh.buffer, ext: sh.ext || 'jpeg',
          widthEmu: sh.widthEmu, heightEmu: sh.heightEmu,
          fileName: sh.fileName, pageCount: sh.pageCount
        }));
      }
    } else {
      const buf = await fileToArrayBuffer(f);
      if(!buf || buf.byteLength < 100){
        errors.push(`File "${f.name}" kosong / ukuran terlalu kecil`);
        return {items, errors};
      }
      const ext = /\.png$/i.test(f.name) ? 'png' : 'jpeg';
      let dims;
      try{
        dims = await getImageDimensions(buf, f.name);
      }catch(imgErr){
        errors.push(`File "${f.name}" — ${imgErr.message}`);
        return {items, errors};
      }
      const MAX_W_EMU = 5500000;
      const MAX_H_EMU = 8000000;
      let widthEmu = Math.round(dims.widthPx * 9525);
      let heightEmu = Math.round(dims.heightPx * 9525);
      if(widthEmu > MAX_W_EMU){
        const r = MAX_W_EMU / widthEmu;
        widthEmu = MAX_W_EMU; heightEmu = Math.round(heightEmu * r);
      }
      if(heightEmu > MAX_H_EMU){
        const r = MAX_H_EMU / heightEmu;
        heightEmu = MAX_H_EMU; widthEmu = Math.round(widthEmu * r);
      }
      items.push({ buffer: buf, ext, widthEmu, heightEmu, fileName: f.name });
    }
  }catch(e){
    console.error(`processFileToImageItems error (${f.name}):`, e);
    errors.push(`File "${f.name}" error: ${e.message}`);
  }
  return {items, errors};
}

async function generateDocx(){
  const d = collectData();

  const allValid = validateAllStepsStrict();

  const missingMap = {
    namaLembaga: {label:'Nama Lembaga', step:1},
    jenisStakeholder: {label:'Jenis Stakeholder', step:1},
    bidangUsaha: {label:'Bidang Usaha', step:1},
    alamatLembaga: {label:'Alamat Lembaga', step:1},
    emailLembaga: {label:'Email Lembaga', step:1},
    teleponLembaga: {label:'Telepon Lembaga', step:1},
    judulPelatihan: {label:'Judul Pelatihan', step:2},
    namaTtd: {label:'Nama Penandatangan', step:2},
    jabatanTtd: {label:'Jabatan Penandatangan', step:2},
    kotaTtd: {label:'Kota Tanda Tangan', step:2}
  };

  const missing = [];
  let firstMissingStep = null;
  Object.entries(missingMap).forEach(([key, info])=>{
    if(!d[key] || !String(d[key]).trim()){
      missing.push(info.label);
      if(firstMissingStep === null) firstMissingStep = info.step;
    }
  });
  if(!document.getElementById('fileLogo').files.length){
    missing.push('Logo Lembaga');
    if(firstMissingStep === null) firstMissingStep = 4;
  }

  if(!allValid || missing.length){
    if(firstMissingStep){
      currentStep = firstMissingStep;
      showStep(currentStep);
    }
    showToast('Gagal generate. Lengkapi field bertanda *: ' + missing.join(', '));
    return;
  }

  const btn = document.getElementById('btnGenerate');
  const oldLabel = btn.textContent;
  btn.disabled = true; btn.textContent = 'Membuat dokumen...';

  try{
    const store = createMediaStore();

    /* ---- Logo & TTD ---- */
    const logoFile = document.getElementById('fileLogo').files[0];
    let logoRel = null;
    let logoDims = null;
    if(logoFile){
      const buf = await fileToArrayBuffer(logoFile);
      const ext = logoFile.type.includes('png') ? 'png' : 'jpeg';
      logoRel = store.addImageFromArrayBuffer(buf, ext);
      try{ logoDims = await getImageDimensions(buf, logoFile.name); }
      catch(e){ console.warn('Gagal baca dimensi logo, pakai fallback persegi:', e); }
    }

    const ttdFile = document.getElementById('fileTtd').files[0];
    let ttdRel = null;
    let ttdDims = null;
    if(ttdFile && !document.getElementById('ttdManualChk').checked){
      const buf = await fileToArrayBuffer(ttdFile);
      const ext = ttdFile.type.includes('png') ? 'png' : 'jpeg';
      ttdRel = store.addImageFromArrayBuffer(buf, ext);
      try{ ttdDims = await getImageDimensions(buf, ttdFile.name); }
      catch(e){ console.warn('Gagal baca dimensi TTD, pakai fallback rectangle:', e); }
    }

    /* ---- Kop Surat (Letterhead header) ---- */
    const kopSuratFile = document.getElementById('fileKopSurat') ? document.getElementById('fileKopSurat').files[0] : null;
    let headerXml = null;
    let headerRelsXml = null;
    let headerMediaName = null;
    let headerMediaBuf = null;
    if(kopSuratFile){
      const buf = await fileToArrayBuffer(kopSuratFile);
      const ext = kopSuratFile.type.includes('png') ? 'png' : 'jpeg';
      let dims = null;
      try{ dims = await getImageDimensions(buf, kopSuratFile.name); }
      catch(e){ console.warn('Gagal baca dimensi kop surat, pakai fallback lebar halaman:', e); }
      // Ukuran kop surat dibatasi secukupnya saja (bukan selebar halaman penuh)
      // supaya tidak melebar/stretch — sekitar 15cm lebar x 3cm tinggi maksimum,
      // gambar tidak pernah diperbesar melebihi ukuran aslinya (lihat fitImageEmu).
      const maxHeaderWidthEmu = 5400000;  // ±15 cm
      const maxHeaderHeightEmu = 1080000; // ±3 cm
      const box = dims
        ? fitImageEmu(dims.widthPx, dims.heightPx, maxHeaderWidthEmu, maxHeaderHeightEmu)
        : { widthEmu: maxHeaderWidthEmu, heightEmu: 900000 };

      headerMediaName = `image_kopsurat.${ext}`;
      headerMediaBuf = buf;
      const headerRelId = 'rIdHeaderImg1';
      headerRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="${headerRelId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${headerMediaName}"/>
</Relationships>`;
      headerXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
  xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
  xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing">
  ${pImage(headerRelId, box.widthEmu, box.heightEmu, 'center')}
</w:hdr>`;
    }

    // PENTING: di Word, sebuah section yang tidak mendeklarasikan headerReference
    // sendiri akan MEWARISI header dari section sebelumnya ("link to previous").
    // Supaya kop surat benar-benar berhenti setelah halaman Surat Permohonan,
    // section terakhir (BAB I s/d Lampiran) perlu diberi header KOSONG secara
    // eksplisit — bukan dibiarkan tanpa headerReference sama sekali.
    const emptyHeaderXml = headerXml ? `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:p/>
</w:hdr>` : null;

    const logoCoverBox = logoDims ? fitImageEmu(logoDims.widthPx, logoDims.heightPx, 2800000, 2800000) : {widthEmu:2800000, heightEmu:2800000};
    const logoHeaderBox = logoDims ? fitImageEmu(logoDims.widthPx, logoDims.heightPx, 1400000, 1400000) : {widthEmu:1400000, heightEmu:1400000};
    const ttdBox = ttdDims ? fitImageEmu(ttdDims.widthPx, ttdDims.heightPx, 1400000, 800000) : {widthEmu:1200000, heightEmu:700000};

    /* ---- Process dynamic Lampiran ---- */
    btn.textContent = 'Memproses lampiran & PDF...';
    const rawLampiranFromDom = Array.from(document.querySelectorAll('#lampiranList .lampiran-card'));
    console.log(`[Lampiran] Total lampiran cards: ${rawLampiranFromDom.length}`);
    const processedLampiran = [];

    for(let i = 0; i < rawLampiranFromDom.length; i++){
      const card = rawLampiranFromDom[i];
      const judul = (card.querySelector('.lamp-judul')?.value || '').trim();
      const manual = card.querySelector('.lamp-manual')?.checked || false;
      const fileInput = card.querySelector('.lamp-file');
      const files = fileInput ? Array.from(fileInput.files || []) : [];
      console.log(`[Lampiran #${i+1}] judul="${judul}", fileCount=${files.length}, manual=${manual}`);
      if(!judul && files.length === 0 && !manual) continue;

      const processed = {
        no: i + 1,
        judul: judul || `Lampiran ${i+1}`,
        manual: manual || files.length === 0,
        items: [],
        fileCount: files.length,
        convertErrors: []
      };

      if(processed.manual || files.length === 0){
        processedLampiran.push(processed);
        continue;
      }

      for(let j = 0; j < files.length; j++){
        const {items, errors} = await processFileToImageItems(files[j]);
        processed.items.push(...items);
        processed.convertErrors.push(...errors);
      }
      processedLampiran.push(processed);
    }

    /* ---- Struktur Organisasi ---- */
    const strukturFile = document.getElementById('fileStrukturOrganisasi').files[0];
    let strukturItems = [];
    let strukturErrors = [];
    if(strukturFile){
      const {items, errors} = await processFileToImageItems(strukturFile);
      strukturItems = items;
      strukturErrors = errors;
    }

    /* ---- Data Peserta: upload opsional, otomatis masuk sebagai Lampiran bernomor ---- */
    const pesertaFiles = Array.from(document.getElementById('filePesertaData').files || []);
    if(pesertaFiles.length){
      const pesertaLamp = { no: processedLampiran.length + 1, judul: 'Daftar Peserta Pelatihan', manual:false, items:[], fileCount: pesertaFiles.length, convertErrors:[] };
      for(let k = 0; k < pesertaFiles.length; k++){
        const {items, errors} = await processFileToImageItems(pesertaFiles[k]);
        pesertaLamp.items.push(...items);
        pesertaLamp.convertErrors.push(...errors);
      }
      processedLampiran.push(pesertaLamp);
    }

    /* =========================== BUILD DOCUMENT BODY =========================== */
    let body = '';

    /* HALAMAN COVER */
    body += pPlain('', {after:800});
    body += pPlain('PROPOSAL PELATIHAN TAILOR MADE TRAINING', {bold:true, align:'center', size:32, after:80});
    body += pPlain(`PELATIHAN ${d.judulPelatihan.toUpperCase()}`, {bold:true, align:'center', size:28, after:80});
    body += pPlain(`TAHUN ${getYear()}`, {bold:true, align:'center', size:28, after:400});
    if(logoRel){ body += pImage(logoRel, logoCoverBox.widthEmu, logoCoverBox.heightEmu, 'center'); }
    body += pEmpty();
    body += pPlain(d.namaLembaga.toUpperCase(), {bold:true, align:'center', size:36, after:400});
    body += pPlain(`Alamat : ${d.alamatLembaga}`, {align:'center', size:24, after:80});
    if(d.emailLembaga) body += pPlain(`Email : ${d.emailLembaga}`, {align:'center', size:24, after:80});
    body += pSectionBreak(); // tutup section Cover (tanpa header), lanjut ke halaman Surat Permohonan

    /* HALAMAN SURAT PERMOHONAN */
    if(logoRel){ body += pImage(logoRel, logoHeaderBox.widthEmu, logoHeaderBox.heightEmu, 'right'); }
    body += pPlain(`Nomor${d.nomorSurat ? ' : '+d.nomorSurat : ' : ............................'}`, {after:40});
    const tglSur = d.tanggalSurat ? fmtDate(d.tanggalSurat) : fmtDate(new Date().toISOString().slice(0,10));
    body += pPlain(`Tanggal : ${tglSur}`, {after:40});
    body += pPlain('Lampiran : 1 (satu) set lampiran', {after:40});
    body += pEmpty();
    body += pPlain('Kepada Yth', {after:40});
    body += pPlain('Kepala Balai Besar Pelatihan Vokasi dan Produktivitas (BBPVP)', {bold:true, after:40});
    body += pPlain('Cipocok Jaya, Serang', {after:40});
    body += pPlain('Banten 42118', {after:260});
    body += pPlain('Perihal : Program Pelatihan Tailor Made Training', {bold:true, after:260});

    const latarSurat = d.latarBelakang || `Dalam rangka peningkatan sumber daya manusia yang produktif untuk segenap warga ${d.namaLembaga}, maka perlu diadakan pelatihan ${d.judulPelatihan} agar dapat berdaya saing dan berdaya guna untuk meningkatkan keterampilan serta menunjang kebutuhan sehari-hari, khususnya para calon peserta pelatihan.`;
    const latarSuratSingkat = latarSurat.length > 800 ? latarSurat.slice(0, 800) + '...' : latarSurat;
    body += pPlain(latarSuratSingkat, {align:'both', after:160});
    body += pPlain(`Sehubungan dengan hal tersebut di atas, maka dipandang bahwa kami membutuhkan pelatihan ${d.judulPelatihan} ke Balai Besar Pelatihan Vokasi dan Produktivitas (BBPVP) Serang sebagaimana pokok surat diatas. Besar harapan kami terkabulnya permohonan ini.`, {align:'both', after:160});
    body += pPlain('Demikian surat permohonan ini kami sampaikan, sebagai bahan pertimbangan dari permohonan ini, kami lampirkan proposal. Atas perhatiannya kami ucapkan terima kasih.', {align:'both', after:260});

    body += pPlain(d.namaLembaga, {align:'right', bold:true, after:60});
    if(ttdRel){ body += pImage(ttdRel, ttdBox.widthEmu, ttdBox.heightEmu, 'right'); }
    else { body += pEmpty(); body += pEmpty(); body += pEmpty(); }
    body += pPlain(d.namaTtd, {align:'right', bold:true, underline:true, after:20});
    body += pPlain(d.jabatanTtd, {align:'right', after:200});

    body += pPlain('Tembusan:', {after:80});
    body += pPlain('1. ............................', {after:40});
    body += pPlain('2. ............................', {after:400});
    // Tutup section Surat Permohonan di sini — kop surat (jika diunggah) dipasang
    // sebagai header KHUSUS section ini saja, sehingga hanya tampil di halaman ini.
    body += pSectionBreak({headerId: headerXml ? 'rIdHeader1' : null});

    /* BAB I */
    body += pBab('I', 'PENDAHULUAN');
    body += pSubBab('A', 'Latar Belakang');
    const bab1ALatar = d.latarBelakang ||
      (`Sehubungan dengan kebutuhan peningkatan kompetensi sumber daya manusia, dengan ini kami dari ${d.namaLembaga}, yang bergerak di bidang ${d.bidangUsaha}, beralamat di ${d.alamatLembaga}, bermaksud mengajukan permohonan penyelenggaraan pelatihan "${d.judulPelatihan}" bekerja sama dengan Balai Besar Pelatihan Vokasi dan Produktivitas (BBPVP) Serang.`
      + `\n\nPelatihan ini dipandang perlu karena seiring berkembangnya zaman dan tuntutan industri, SDM yang kompeten di bidang ${d.bidangUsaha} menjadi suatu kebutuhan mutlak.`);
    body += pPlain(bab1ALatar, {align:'both', after:200});

    body += pSubBab('B', 'Tujuan');
    if(d.tujuan){
      body += pPlain(d.tujuan, {align:'both', after:200});
    } else {
      body += pPlain(`Tujuan diselenggarakannya pelatihan "${d.judulPelatihan}" antara lain:`, {after:80, align:'both'});
      body += pPlain('1. Meningkatkan pengetahuan dan keterampilan peserta di bidang yang relevan.', {after:40, align:'both'});
      body += pPlain('2. Menghasilkan SDM yang kompeten dan siap bersaing di dunia kerja.', {after:40, align:'both'});
      body += pPlain(`3. Mendukung program ${d.namaLembaga} dalam peningkatan kualitas layanan dan produktivitas.`, {after:40, align:'both'});
      body += pPlain('4. Menjadi wadah pembelajaran berkelanjutan bagi seluruh peserta.', {after:200, align:'both'});
    }

    body += pSubBab('C', 'Sasaran');
    if(d.sasaran){
      body += pPlain(d.sasaran, {align:'both', after:200});
    } else {
      body += pPlain('Sasaran yang ingin dicapai dari penyelenggaraan pelatihan ini adalah:', {after:80, align:'both'});
      body += pPlain(`1. Terselenggaranya pelatihan "${d.judulPelatihan}" dengan baik dan lancar.`, {after:40, align:'both'});
      if(d.jumlahPeserta) body += pPlain(`2. Terjadinya peningkatan kompetensi sebanyak ${d.jumlahPeserta} orang peserta pelatihan.`, {after:40, align:'both'});
      body += pPlain('3. 80% peserta dinyatakan lulus dan kompeten sesuai standar yang ditetapkan.', {after:40, align:'both'});
      body += pPlain('4. Tersusunnya rencana aksi tindak lanjut pasca pelatihan bagi seluruh peserta.', {after:200, align:'both'});
    }

    body += pSubBab('D', 'Struktur Organisasi');
    if(d.strukturOrganisasiTeks){
      body += pPlain(d.strukturOrganisasiTeks, {align:'both', after:120});
    }
    if(strukturItems.length){
      strukturItems.forEach(item=>{
        const relId = store.addImageFromArrayBuffer(item.buffer, item.ext || 'jpeg');
        const maxW = 5400000, maxH = 6500000;
        const scale = Math.min(maxW / item.widthEmu, maxH / item.heightEmu, 1);
        const w = Math.round(item.widthEmu * scale);
        const h = Math.round(item.heightEmu * scale);
        body += pImage(relId, w, h, 'center');
      });
      if(strukturErrors.length){
        body += pPlain('Catatan: sebagian file gambar struktur organisasi gagal dimuat — ' + strukturErrors.join('; '), {italic:true, size:22, align:'both', after:160});
      }
    } else if(strukturErrors.length){
      body += pPlain('Gambar struktur organisasi yang diunggah gagal ditampilkan: ' + strukturErrors.join('; '), {italic:true, align:'both', after:160});
    } else if(!d.strukturOrganisasiTeks){
      body += pPlain('(Deskripsi atau bagan struktur organisasi dapat diisi/diunggah pada Langkah 1).', {italic:true, align:'both', after:200});
    }
    body += pPageBreak();

    /* BAB II */
    body += pBab('II', 'RENCANA PENYELENGGARAAN PELATIHAN KERJA');
    body += pSubBab('A', 'Lokasi Pelatihan');
    body += pPlain(`Pelatihan direncanakan dilaksanakan di ${d.lokasiPelatihan || d.alamatLembaga}.`, {align:'both', after:200});

    body += pSubBab('B', 'Program Pelatihan');
    if(d.programPelatihan){
      body += pPlain(d.programPelatihan, {align:'both', after:200});
    } else {
      body += pPlain(`Program pelatihan "${d.judulPelatihan}" direncanakan memuat materi-materi yang relevan dengan kebutuhan kompetensi di bidang ${d.bidangUsaha}. Program disusun secara bertahap mulai dari materi dasar, menengah, hingga praktek langsung sehingga peserta mampu menguasai kompetensi yang diharapkan.`, {align:'both', after:200});
    }

    body += pSubBab('C', 'Metode Pelatihan dan SDM Pelatihan');
    if(d.metodeSdm){
      body += pPlain(d.metodeSdm, {align:'both', after:200});
    } else {
      body += pPlain('Metode pelatihan yang digunakan adalah kombinasi ceramah interaktif, diskusi kelompok, tanya jawab, dan praktek langsung (perbandingan 30% teori dan 70% praktek) agar peserta memiliki pengalaman nyata.', {after:80, align:'both'});
      body += pPlain('SDM pelatihan (instruktur) diisi oleh tenaga profesional yang memiliki kompetensi dan pengalaman di bidangnya, sehingga penyampaian materi dapat berjalan optimal.', {after:200, align:'both'});
    }

    body += pSubBab('D', 'Calon Peserta Pelatihan');
    if(d.calonPesertaNarasi){ body += pPlain(d.calonPesertaNarasi, {align:'both', after:120}); }
    if(d.jumlahPeserta){ body += pPlain(`Jumlah calon peserta pelatihan yang direncanakan adalah sebanyak ${d.jumlahPeserta} orang.`, {after:80, align:'both'}); }
    if(d.peserta.length && !d.pesertaManual){
      body += pPlain('Berikut daftar calon peserta pelatihan:', {after:80, align:'both', bold:true});
      body += buildPesertaTable(d);
    } else if(d.pesertaManual){
      body += pPlain(
        pesertaFiles.length
          ? 'Daftar calon peserta pelatihan dapat dilihat pada bagian Lampiran.'
          : 'Daftar calon peserta pelatihan dilampirkan secara terpisah bersama surat ini.',
        {italic:true, align:'both', after:120}
      );
    } else if(!d.calonPesertaNarasi && !d.jumlahPeserta){
      body += pPlain('Calon peserta pelatihan berasal dari lingkungan lembaga/perusahaan yang memenuhi kriteria yang telah ditentukan. Daftar rinci peserta dapat dilampirkan pada bagian lampiran atau diserahkan secara terpisah.', {align:'both', after:120});
    }
    body += pPageBreak();

    /* BAB III */
    body += pBab('III', 'RENCANA PASCA PELATIHAN');

    body += pSubBab('A', 'Pembuatan Grup Diskusi Virtual Pendampingan Eksklusif');
    body += pPlain(d.babIIIGrupDiskusi || `Guna menjaga keberlanjutan komunikasi dan pendampingan setelah pelatihan "${d.judulPelatihan}" berakhir, akan dibentuk grup diskusi virtual eksklusif (melalui WhatsApp/Telegram atau platform sejenis) yang mempertemukan peserta, instruktur, dan tim pendamping. Grup ini berfungsi sebagai ruang konsultasi, berbagi informasi, serta wadah tanya jawab bagi peserta dalam menerapkan hasil pelatihan di lapangan.`, {align:'both', after:200});

    body += pSubBab('B', 'Program Evaluasi & Pendampingan Manajemen Usaha Terpadu');
    body += pPlain(d.babIIIEvaluasiPendampingan || `Sebagai tindak lanjut pelatihan, akan dilaksanakan program evaluasi dan pendampingan manajemen usaha secara terpadu dan berkala. Program ini mencakup pemantauan perkembangan peserta, evaluasi capaian kompetensi, serta pendampingan dalam aspek pengelolaan usaha (manajemen keuangan, operasional, dan pemasaran) agar hasil pelatihan dapat diimplementasikan secara berkelanjutan dan memberikan dampak nyata bagi peserta.`, {align:'both', after:200});

    body += pSubBab('C', 'Akselerasi Akses Pasar dan Legalitas Melalui Jejaring Yayasan');
    body += pPlain(d.babIIIAksesPasarLegalitas || `Untuk mempercepat keberhasilan peserta pasca pelatihan, akan dilakukan upaya akselerasi akses pasar serta pendampingan legalitas usaha (perizinan, sertifikasi, dan dokumen pendukung lainnya) dengan memanfaatkan jejaring dan kemitraan yang dimiliki oleh yayasan/lembaga. Melalui jejaring ini, peserta diharapkan memperoleh peluang pasar yang lebih luas serta kemudahan dalam melengkapi aspek legalitas usaha maupun profesi yang ditekuni.`, {align:'both', after:200});

    body += pPageBreak();

    /* BAB IV */
    body += pBab('IV', 'RENCANA PASCA PELATIHAN');
    if(d.rtlNarasi){ body += pPlain(d.rtlNarasi, {align:'both', after:160}); }
    if(d.rtl.length){
      body += pPlain(d.rtlNarasi ? 'Adapun rincian rencana tindak lanjut peserta:' : `Rencana tindak lanjut (RTL) bagi peserta setelah mengikuti pelatihan "${d.judulPelatihan}" antara lain:`, {after: d.rtlNarasi ? 60 : 80, align:'both', bold: !!d.rtlNarasi});
      d.rtl.forEach((item, idx)=>{ body += pPlain(`${idx+1}. ${item}`, {after:60, align:'both'}); });
    }
    if(!d.rtlNarasi && d.rtl.length === 0){
      body += pPlain('Peserta yang telah mengikuti pelatihan diharapkan dapat menerapkan pengetahuan dan keterampilannya di lingkungan kerja masing-masing, serta berbagi pengetahuan kepada rekan yang lain. Monitoring dan evaluasi pasca pelatihan juga akan dilakukan untuk melihat dampak nyata pelatihan, antara lain pendampingan oleh instruktur, evaluasi capaian kompetensi, serta monitoring progress penerapan di lapangan.', {align:'both', after:120});
    }
    body += pPageBreak();

    /* BAB V */
    body += pBab('V', 'PENUTUP');
    body += pPlain(`Demikian proposal pengajuan Pelatihan ${d.judulPelatihan} kami ajukan. Besar harapan kami agar proposal dapat terealisasi guna bermanfaat bagi masyarakat khususnya seluruh peserta yang dinyatakan lulus akan masuk ke dunia kerja ataupun yang ingin melangkah menjadi pelaku usaha/praktisi di bidangnya.`, {align:'both', after:160});
    body += pPlain(`Ucapan terima kasih kami sampaikan kepada semua stakeholder dan multistakeholder terkait yang telah memberikan dukungan kepada kami untuk bisa terselenggaranya kegiatan tersebut.`, {align:'both', after:160});
    body += pPlain('Permohonan maaf kami ucapkan atas segala kekurangan dalam penyusunan proposal ini. Kiranya dapat dijadikan perbaikan dimasa yang akan datang. Atas perhatiannya kami ucapkan terima kasih.', {align:'both', after:300});

    const tglTtd = d.tanggalTtd ? fmtDate(d.tanggalTtd) : '';
    body += pPlain(`${d.kotaTtd}${tglTtd ? ', ' + tglTtd : ''}`, {align:'right', after:40});
    body += pPlain(d.namaLembaga, {align:'right', bold:true, after:60});
    if(ttdRel){ body += pImage(ttdRel, ttdBox.widthEmu, ttdBox.heightEmu, 'right'); }
    else { body += pEmpty(); body += pEmpty(); body += pEmpty(); }
    body += pPlain(d.namaTtd, {align:'right', bold:true, underline:true, after:20});
    body += pPlain(d.jabatanTtd, {align:'right', after:200});
    body += pPageBreak();

    /* LAMPIRAN */
    body += pPlain('Lampiran – Lampiran:', {bold:true, size:28, after:200});
    if(processedLampiran.length === 0){
      body += pPlain('(Lampiran dapat ditambahkan di Langkah 4 dengan menekan tombol "+ Tambah Lampiran").', {italic:true, align:'both'});
    } else {
      processedLampiran.forEach((lamp, lampIdx)=>{
        const nomor = lampIdx + 1;
        const judul = lamp.judul || `Lampiran ${nomor}`;
        body += pPlain(`${nomor}. ${judul}${judul.endsWith(':') ? '' : ':'}`, {bold:true, size:26, after:80});

        if(lamp.manual && lamp.fileCount === 0){
          body += pPlain('Dilampirkan secara manual (terpisah dari dokumen ini).', {italic:true, align:'both', after:160});
        } else if(lamp.items.length === 0 && lamp.convertErrors.length > 0){
          body += pPlain('File lampiran berhasil diupload namun gagal ditampilkan sebagai gambar di dokumen Word ini:', {italic:true, align:'both', after:80});
          lamp.convertErrors.forEach(err => body += pPlain(`   • ${err}`, {size:22, after:40, align:'both'}));
          body += pEmpty();
          body += pPlain('Silakan lampirkan file-file tersebut secara manual terpisah.', {italic:true, align:'both', after:160});
        } else if(lamp.items.length === 0){
          body += pPlain('(Belum ada file yang diupload untuk lampiran ini).', {italic:true, align:'both', after:160});
        } else {
          lamp.items.forEach((item, itemIdx)=>{
            const relId = store.addImageFromArrayBuffer(item.buffer, item.ext || 'jpeg');
            const rawW = item.widthEmu || 5500000;
            const rawH = item.heightEmu || 3800000;
            const maxW = 5800000;
            const w = Math.min(rawW, maxW);
            const ratio = w / rawW;
            const h = Math.max(200000, Math.round(rawH * ratio));
            if(item.fileName && item.pageCount && (itemIdx === 0 || lamp.items[itemIdx-1].fileName !== item.fileName)){
              body += pPlain(item.fileName, {size:22, italic:true, after:60, align:'both'});
            }
            body += pImage(relId, w, h, 'center');
          });
          if(lamp.convertErrors.length){
            body += pEmpty();
            body += pPlain('Catatan — sebagian file tidak dapat ditampilkan:', {italic:true, size:22, after:40, align:'both'});
            lamp.convertErrors.forEach(err => body += pPlain(`   • ${err}`, {size:22, after:30, align:'both'}));
          }
        }
        if(lampIdx < processedLampiran.length - 1) body += pPageBreak();
      });
    }

    /* =========================== XMLs =========================== */
    btn.textContent = 'Menyusun dokumen...';

    // Section terakhir (BAB I s/d Lampiran): kalau kop surat diunggah, pasang
    // header KOSONG eksplisit di sini agar tidak ikut mewarisi header dari
    // section "Surat Permohonan" sebelumnya. Kop surat hanya dipasang pada
    // section "Surat Permohonan" lewat pSectionBreak() di atas.
    const finalHeaderRef = emptyHeaderXml ? '<w:headerReference w:type="default" r:id="rIdHeaderEmpty"/>' : '';
    const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
  xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
  xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing">
  <w:body>
    ${body}
    <w:sectPr>
      ${finalHeaderRef}
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1417" w:right="1417" w:bottom="1417" w:left="1417" w:header="708" w:footer="708" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`;

    const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="png" ContentType="image/png"/>
  <Default Extension="jpeg" ContentType="image/jpeg"/>
  <Default Extension="jpg" ContentType="image/jpeg"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
  ${headerXml ? '<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>' : ''}
  ${emptyHeaderXml ? '<Override PartName="/word/header2.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>' : ''}
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
  <Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>
</Types>`;

    const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>`;

    const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
  ${headerXml ? '<Relationship Id="rIdHeader1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>' : ''}
  ${emptyHeaderXml ? '<Relationship Id="rIdHeaderEmpty" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header2.xml"/>' : ''}
  ${store.getRels().map(r=>`<Relationship Id="${r.id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="${r.target}"/>`).join('\n  ')}
</Relationships>`;

    const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="24"/><w:lang w:val="id-ID"/></w:rPr></w:rPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
</w:styles>`;

    const coreXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <dc:title>Proposal TMT - ${esc(d.judulPelatihan)}</dc:title>
  <dc:creator>${esc(d.namaLembaga)}</dc:creator>
</cp:coreProperties>`;

    const appXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties">
  <Application>Generator Proposal TMT</Application>
</Properties>`;

    const zip = new JSZip();
    zip.file('[Content_Types].xml', contentTypes);
    zip.folder('_rels').file('.rels', rootRels);
    const wordFolder = zip.folder('word');
    wordFolder.file('document.xml', documentXml);
    wordFolder.file('styles.xml', stylesXml);
    wordFolder.folder('_rels').file('document.xml.rels', docRels);
    if(headerXml){
      wordFolder.file('header1.xml', headerXml);
      wordFolder.folder('_rels').file('header1.xml.rels', headerRelsXml);
    }
    if(emptyHeaderXml){
      wordFolder.file('header2.xml', emptyHeaderXml);
    }
    const mediaFolder = wordFolder.folder('media');
    Object.entries(store.getMedia()).forEach(([name, buf]) => mediaFolder.file(name, buf));
    if(headerMediaName){ mediaFolder.file(headerMediaName, headerMediaBuf); }
    zip.folder('docProps').file('core.xml', coreXml);
    zip.folder('docProps').file('app.xml', appXml);

    const blob = await zip.generateAsync({type:'blob', mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
    const fname = `Proposal-TMT-${(d.namaLembaga || 'Lembaga').replace(/[^a-z0-9]+/gi,'-')}-${(d.judulPelatihan || 'Pelatihan').replace(/[^a-z0-9]+/gi,'-')}.docx`;
    saveAs(blob, fname);

    const totalLamp = processedLampiran.length;
    const lampWithContent = processedLampiran.filter(l => l.items.length > 0).length;
    const lampErrCount = processedLampiran.reduce((s, l) => s + (l.convertErrors ? l.convertErrors.length : 0), 0);
    const summaryMsg = totalLamp
      ? ` (${lampWithContent}/${totalLamp} lampiran dimuat${lampErrCount > 0 ? `, ${lampErrCount} file error` : ''})`
      : '';
    showToast('Proposal berhasil diunduh.' + summaryMsg);
  }catch(err){
    console.error(err);
    showToast('Terjadi kesalahan saat membuat dokumen: ' + err.message);
  }finally{
    btn.disabled = false; btn.textContent = oldLabel;
  }
}

document.getElementById('btnGenerate').addEventListener('click', generateDocx);

/* ---------------- init ---------------- */
document.getElementById('tanggalSurat').valueAsDate = new Date();
document.getElementById('tanggalTtd').valueAsDate = new Date();
addLampiranRow(0);
addLampiranRow(1);
addLampiranRow(2);
showStep(currentStep);