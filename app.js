/* Lịch Gia Tiên: tờ lịch âm dương chi tiết + sổ ngày giỗ. Chạy hoàn toàn trên máy, không cần mạng.
   Dữ liệu lịch sinh sẵn bởi tools/sinh_du_lieu.py (bộ tính lịch của web Khổng Khôi).
   Quy tắc sổ giỗ theo Sổ Hương Gia Tiên (web Cát Linh). */
(function () {
  "use strict";
  const LD = window.LICH_DATA;
  const S = LD.S, D = LD.D;
  const $ = (id) => document.getElementById(id);
  const esc = (x) => String(x == null ? "" : x).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const [Y0, M0, N0] = LD.tu.split("-").map(Number);
  const T0 = Date.UTC(Y0, M0 - 1, N0);
  const MS = 864e5;
  const THU = ["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
  const TEN_THANG_AM = ["", "Giêng", "Hai", "Ba", "Tư", "Năm", "Sáu", "Bảy", "Tám", "Chín", "Mười", "Một", "Chạp"];
  const CHI = ["Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi", "Thân", "Dậu", "Tuất", "Hợi"];
  const GIO = ["23h-1h", "1h-3h", "3h-5h", "5h-7h", "7h-9h", "9h-11h", "11h-13h", "13h-15h", "15h-17h", "17h-19h", "19h-21h", "21h-23h"];
  const LE_DUONG = { "1-1": "Tết Dương lịch", "3-2": "Thành lập Đảng CSVN", "8-3": "Quốc tế Phụ nữ", "30-4": "Giải phóng miền Nam",
    "1-5": "Quốc tế Lao động", "19-5": "Ngày sinh Chủ tịch Hồ Chí Minh", "1-6": "Quốc tế Thiếu nhi", "27-7": "Thương binh Liệt sĩ",
    "2-9": "Quốc khánh", "20-10": "Phụ nữ Việt Nam", "20-11": "Nhà giáo Việt Nam", "22-12": "Quân đội Nhân dân", "24-12": "Đêm Giáng sinh" };
  const NGHI = new Set(["1-1", "30-4", "1-5", "2-9"]);

  /* ---------- ngày ---------- */
  const n = D.length;
  const idxOf = (y, m, d) => Math.round((Date.UTC(y, m - 1, d) - T0) / MS);
  const dateOf = (i) => new Date(T0 + i * MS);
  const ymd = (i) => { const t = dateOf(i); return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()]; };
  const iso = (i) => ymd(i).map((x, k) => k ? String(x).padStart(2, "0") : x).join("-");
  const dmy = (i) => { const [y, m, d] = ymd(i); return `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}`; };
  const thuOf = (i) => dateOf(i).getUTCDay();
  const coTrong = (i) => i >= 0 && i < n;
  function nayVN() {
    const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hour12: false }).formatToParts(new Date());
    const g = (t) => +p.find((x) => x.type === t).value;
    return { i: idxOf(g("year"), g("month"), g("day")), gio: g("hour") % 24 };
  }
  const NAY = nayVN(); // đổi được khi qua giờ, qua ngày
  const tenThangAm = (m, nhuan) => "tháng " + TEN_THANG_AM[m] + (nhuan ? " nhuận" : "");
  const amNgan = (r) => r[0] === 1 ? `${r[0]}/${r[1]}${r[3] ? "N" : ""}` : String(r[0]);

  /* Bảng tra âm -> chỉ số ngày */
  const AM = new Map();
  for (let i = 0; i < n; i++) { const r = D[i]; AM.set(`${r[2]}|${r[1]}|${r[3]}|${r[0]}`, i); }
  const amSangIdx = (ld, lm, ly, nhuan) => AM.has(`${ly}|${lm}|${nhuan ? 1 : 0}|${ld}`) ? AM.get(`${ly}|${lm}|${nhuan ? 1 : 0}|${ld}`) : -1;
  const NAM_AM_DAU = D[0][2] + 1, NAM_AM_CUOI = D[n - 1][2] - 1;

  /* ---------- sổ gia tiên (lưu trên máy) ---------- */
  const KHOA = "lich_gia_tien_so_v1";
  let SO = { nguoi: [], le: true, ram: false };
  try { const x = JSON.parse(localStorage.getItem(KHOA) || "null"); if (x && Array.isArray(x.nguoi)) SO = Object.assign(SO, x); } catch (e) { /* sổ hỏng thì mở sổ trống */ }
  const luuSo = () => { try { localStorage.setItem(KHOA, JSON.stringify(SO)); } catch (e) { toast("Máy không cho lưu, hãy bấm Sao lưu sổ"); } };
  const tenNguoi = (p) => { const qh = (p.qh || "").trim(); return qh && !p.ten.toLowerCase().includes(qh.toLowerCase()) ? `${qh} ${p.ten}` : p.ten; };
  function loaiGio(p, ly) {
    if (!p.nam) return "Ngày giỗ";
    const k = ly - Number(p.nam);
    if (k <= 0) return null;
    if (k === 1) return "Giỗ đầu (Tiểu tường)";
    if (k === 2) return "Giỗ hết (Đại tường)";
    return `Giỗ năm thứ ${k}`;
  }
  /* Ngày giỗ của p trong năm âm ly: tháng thường; tháng thiếu thì lùi về ngày cuối tháng. */
  function gioTrongNam(p, ly) {
    const loai = loaiGio(p, ly);
    if (!loai) return null;
    const dau = amSangIdx(1, p.thang, ly, 0);
    if (dau < 0) return null;
    const ngay = Math.min(p.ngay, D[dau][4]);
    return { i: dau + ngay - 1, ly, loai, lui: ngay !== p.ngay, p };
  }
  function gioToi(p, tu) {
    const ly = coTrong(tu) ? D[tu][2] : NAM_AM_DAU;
    for (const y of [ly - 1, ly, ly + 1, ly + 2]) { const g = gioTrongNam(p, y); if (g && g.i >= tu) return g; }
    return null;
  }
  /* Mọi ngày giỗ rơi vào chỉ số i (để tô trên lịch). */
  const GIO_CACHE = new Map();
  function gioCuaNgay(i) {
    if (!coTrong(i)) return [];
    const r = D[i], ly = r[2];
    if (r[3]) return [];
    if (!GIO_CACHE.has(ly)) {
      const m = new Map();
      for (const p of SO.nguoi) { const g = gioTrongNam(p, ly); if (g) { if (!m.has(g.i)) m.set(g.i, []); m.get(g.i).push(g); } }
      GIO_CACHE.set(ly, m);
    }
    return GIO_CACHE.get(ly).get(i) || [];
  }
  const xoaCache = () => GIO_CACHE.clear();

  /* ---------- toast ---------- */
  let tt;
  function toast(msg) { const e = $("toast"); e.textContent = msg; e.classList.add("hien"); clearTimeout(tt); tt = setTimeout(() => e.classList.remove("hien"), 2600); }

  /* ---------- tab ---------- */
  function moTab(t) {
    document.querySelectorAll(".tabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === t));
    document.querySelectorAll(".tab").forEach((s) => s.classList.toggle("on", s.id === "tab-" + t));
    if (t === "thang") veThang();
    if (t === "so") veSo();
    history.replaceState(null, "", "#" + t);
  }
  document.querySelectorAll(".tabs button").forEach((b) => (b.onclick = () => moTab(b.dataset.tab)));

  /* ---------- TỜ LỊCH ---------- */
  let cur = coTrong(NAY.i) ? NAY.i : 0;
  function leCuaNgay(i) {
    const r = D[i], [, m, d] = ymd(i), k = `${d}-${m}`, ra = [];
    r[29].forEach((x) => ra.push({ ten: S[x], am: true }));
    if (LE_DUONG[k]) ra.push({ ten: LE_DUONG[k], am: false, nghi: NGHI.has(k) });
    return ra;
  }
  function veTo() {
    const i = cur, r = D[i], [y, m, d] = ymd(i), thu = thuOf(i);
    const le = leCuaNgay(i), gio = gioCuaNgay(i), tienThuong = gioCuaNgay(i + 1);
    const laDo = thu === 0 || le.some((x) => x.nghi || /Tết|Giao thừa/.test(x.ten));
    const g12 = r[23], hienGio = i === NAY.i ? Math.floor((NAY.gio + 1) / 2) % 12 : -1;
    const muc = S[r[12]];
    const giao = r[25] ? `Hôm nay giao tiết <b>${esc(S[r[25][0]])}</b> lúc ${esc(S[r[25][1]])}` : `Tiết <b>${esc(S[r[24]])}</b>`;
    const tag = (arr, cls) => arr.length ? arr.map((x) => `<span class="the-tag ${cls}">${esc(S[x])}</span>`).join("") : `<span class="mo">Không có</span>`;
    const tl = $("to-lich");
    tl.className = "to-lich" + (laDo ? " do" : "");
    tl.innerHTML = `
      <div class="tl-dau"><div class="thang">Tháng ${m} năm ${y}</div><div class="nam">Năm ${esc(S[r[7]])} · ${esc(S[r[35]])}</div></div>
      <div class="tl-than">
        <div class="tl-so">${d}</div>
        <div class="tl-thu">${THU[thu]}</div>
        <div>${gio.map((g) => `<span class="tl-le gio">🕯 ${esc(g.loai)}: ${esc(tenNguoi(g.p))}</span>`).join("")}
          ${tienThuong.map((g) => `<span class="tl-le gio">🙏 Chiều nay lễ Tiên thường giỗ ${esc(tenNguoi(g.p))}</span>`).join("")}
          ${le.map((x) => `<span class="tl-le">🏮 ${esc(x.ten)}</span>`).join("")}</div>
        <div class="tl-am">
          <div class="cot trai">Ngày <b>${esc(S[r[5]])}</b><br>Tháng <b>${esc(S[r[6]])}</b><br>Năm <b>${esc(S[r[7]])}</b></div>
          <div class="giua"><div class="nhan">Âm lịch</div><div class="ngay-am">${r[0]}</div>
            <div class="thang-am">${tenThangAm(r[1], r[3])} (${r[4] === 30 ? "đủ" : "thiếu"})</div></div>
          <div class="cot phai">${giao}<br>Nạp âm <b>${esc(S[r[8]])}</b><br>Trực <b>${esc(S[r[13]])}</b> · ${esc(S[r[15]])}</div>
        </div>
        <div class="tl-muc ${muc === "tot" ? "tot" : muc === "xau" ? "xau" : "binh"}">${esc(S[r[11]])} · ${esc(S[r[9]])}</div>
        <p class="tl-cau">“${esc(S[r[26]])}”</p>
      </div>
      <div class="tl-khoi">
        <div class="khoi rong"><h4>Giờ trong ngày (xanh là giờ hoàng đạo)</h4>
          <div class="gio12">${g12.map((g, k) => `<div class="${g[2] ? "hd" : ""} ${k === hienGio ? "bay-gio" : ""}"><b>${CHI[k]}</b>${GIO[k]}<br>${esc(S[g[1]])}</div>`).join("")}</div></div>
        <div class="khoi"><h4>Nên làm</h4>${r[30].length ? tag(r[30], "tot") : `<span class="mo">Không có việc lớn nào được chấm tốt hôm nay</span>`}</div>
        <div class="khoi"><h4>Nên tránh</h4>${tag(r[31], "xau")}</div>
        <div class="khoi"><h4>Tuổi xung khắc với ngày</h4><p>${r[21].map((x) => esc(S[x])).join(", ") || "Không có"}</p>
          <p class="nho-chu">Quan hệ can chi ngày: ${esc(S[r[33]])}</p></div>
        <div class="khoi"><h4>Hướng xuất hành</h4><p>Hỷ thần: <b>${esc(S[r[22][0]])}</b></p><p>Tài thần: <b>${esc(S[r[22][1]])}</b></p><p>Hạc thần (tránh): ${esc(S[r[22][2]])}</p></div>
        <div class="khoi"><h4>Sao và trực</h4><p>Nhị thập bát tú: <b>${esc(S[r[15]])}</b> (${esc(S[r[16]])}, hành ${esc(S[r[17]])}) <span class="the-tag ${r[18] ? "tot" : "xau"}">${r[18] ? "sao tốt" : "sao xấu"}</span></p>
          <p>Trực <b>${esc(S[r[13]])}</b> <span class="the-tag ${S[r[14]] === "cat" ? "tot" : S[r[14]] === "hung" ? "xau" : ""}">${S[r[14]] === "cat" ? "cát" : S[r[14]] === "hung" ? "hung" : "bình"}</span></p></div>
        <div class="khoi"><h4>Ngày kỵ</h4>${r[19].length ? r[19].map((x, k) => `<p><span class="the-tag xau">${esc(S[x])}</span> ${esc(S[r[20][k]])}</p>`).join("") : `<p>Không phạm ngày kỵ chung</p>`}</div>
        <div class="khoi"><h4>Xuất hành Khổng Minh</h4><p><b>${esc(S[r[27][0]])}</b> <span class="the-tag ${r[27][1] ? "tot" : "xau"}">${r[27][1] ? "tốt" : "xấu"}</span></p><p class="nho-chu">${esc(S[r[27][2]])}</p></div>
        <div class="khoi"><h4>Lục diệu</h4><p><b>${esc(S[r[28][0]])}</b></p><p class="nho-chu">${esc(S[r[28][2]])}</p></div>
        <div class="khoi rong"><h4>Bành Tổ bách kỵ</h4><p><b>${esc(S[r[32][0]])}</b>: ${esc(S[r[32][1]])}. <b>${esc(S[r[32][2]])}</b>: ${esc(S[r[32][3]])}.</p></div>
      </div>
      <div class="tl-chan">Âm lịch ${r[0]} ${tenThangAm(r[1], r[3])} năm ${esc(S[r[7]])} · Dương lịch ${dmy(i)} · Nội dung tốt xấu tham khảo theo sách lịch truyền thống.</div>`;
    $("to-chon").value = iso(i);
    $("to-lui").disabled = i <= 0; $("to-toi").disabled = i >= n - 1;
  }
  const diTo = (i) => { if (coTrong(i)) { cur = i; veTo(); } else toast("Lịch có từ " + LD.tu + " đến " + LD.den); };
  $("to-lui").onclick = () => diTo(cur - 1);
  $("to-toi").onclick = () => diTo(cur + 1);
  $("to-nay").onclick = () => diTo(NAY.i);
  $("to-chon").min = LD.tu; $("to-chon").max = LD.den;
  $("to-chon").onchange = (e) => { if (e.target.value) { const [y, m, d] = e.target.value.split("-").map(Number); diTo(idxOf(y, m, d)); } };
  $("to-in").onclick = () => inTab("tab-to");
  document.addEventListener("keydown", (e) => {
    if (!$("tab-to").classList.contains("on") || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (e.key === "ArrowLeft") diTo(cur - 1);
    if (e.key === "ArrowRight") diTo(cur + 1);
  });
  let x0 = null;
  $("to-lich").addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  $("to-lich").addEventListener("touchend", (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 60) diTo(cur + (dx < 0 ? 1 : -1)); });

  /* ---------- LỊCH THÁNG ---------- */
  let thY, thM;
  { const [y, m] = ymd(cur); thY = y; thM = m; }
  function veThang() {
    $("th-ten").textContent = `Tháng ${thM} / ${thY}`;
    const dau = idxOf(thY, thM, 1), soNgay = new Date(Date.UTC(thY, thM, 0)).getUTCDate();
    const lech = (thuOf(dau) + 6) % 7; // tuần bắt đầu thứ Hai
    const o = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((t, k) => `<div class="th ${k === 6 ? "cn" : ""}">${t}</div>`);
    const tong = Math.ceil((lech + soNgay) / 7) * 7;
    for (let k = 0; k < tong; k++) {
      const i = dau - lech + k;
      if (!coTrong(i)) { o.push(`<div></div>`); continue; }
      const r = D[i], [, mm, dd] = ymd(i), ngoai = mm !== thM;
      const le = leCuaNgay(i), gio = gioCuaNgay(i);
      const ev = [...gio.map((g) => "🕯 " + tenNguoi(g.p)), ...le.map((x) => "🏮 " + x.ten)];
      const laLe = le.some((x) => x.nghi || /Tết|Giao thừa/.test(x.ten));
      o.push(`<div class="o ${thuOf(i) === 0 ? "cn" : ""} ${laLe ? "le" : ""} ${i === NAY.i ? "hom-nay" : ""} ${ngoai ? "ngoai" : ""} ${ev.length ? "co-ev" : ""}" data-i="${i}" title="${esc(ev.join(" · "))}">
        <i class="cham ${r[10] ? "hd" : "hk"}"></i>
        <span class="dl">${dd}</span>
        <span class="al ${r[0] === 1 || r[0] === 15 ? "vang" : ""}">${amNgan(r)}</span>
        <span class="cc">${esc(S[r[5]])}</span>
        ${r[25] ? `<span class="tk">${esc(S[r[25][0]])}</span>` : ""}
        ${ev.slice(0, 2).map((t) => `<span class="ev">${esc(t)}</span>`).join("")}
      </div>`);
    }
    $("th-luoi").innerHTML = o.join("");
    $("th-luoi").querySelectorAll("[data-i]").forEach((e) => (e.onclick = () => { cur = +e.dataset.i; veTo(); moTab("to"); window.scrollTo({ top: 0, behavior: "smooth" }); }));
  }
  const doiThang = (k) => { thM += k; if (thM < 1) { thM = 12; thY--; } if (thM > 12) { thM = 1; thY++; } if (thY < Y0 || idxOf(thY, thM, 1) >= n) { thM -= k; if (thM < 1) { thM = 12; thY--; } if (thM > 12) { thM = 1; thY++; } toast("Hết phạm vi lịch"); return; } veThang(); };
  $("th-lui").onclick = () => doiThang(-1);
  $("th-toi").onclick = () => doiThang(1);
  $("th-nay").onclick = () => { const [y, m] = ymd(NAY.i); thY = y; thM = m; veThang(); };

  /* ---------- SỔ GIA TIÊN ---------- */
  for (let k = 1; k <= 30; k++) { $("f-ngay").add(new Option("Ngày " + k, k)); $("d-ngay").add(new Option(k, k)); }
  for (let k = 1; k <= 12; k++) { $("f-thang").add(new Option("Tháng " + TEN_THANG_AM[k], k)); $("d-thang").add(new Option("Tháng " + TEN_THANG_AM[k], k)); }
  for (let y = NAM_AM_DAU; y <= NAM_AM_CUOI; y++) $("d-nam").add(new Option(y, y));
  let sua = null;
  const demNgay = (k) => k === 0 ? `Hôm<small>nay</small>` : k === 1 ? `Mai<small>&nbsp;</small>` : `${k}<small>ngày nữa</small>`;
  function veSo() {
    $("so-le").checked = !!SO.le; $("so-ram").checked = !!SO.ram;
    const tu = NAY.i;
    const ds = SO.nguoi.map((p) => ({ p, g: gioToi(p, tu) })).sort((a, b) => (a.g ? a.g.i : 1e9) - (b.g ? b.g.i : 1e9));
    $("so-ds").innerHTML = ds.length ? ds.map(({ p, g }) => {
      const con = g ? g.i - tu : null;
      return `<div class="nguoi ${g && con <= 7 ? "gan" : ""}"><div class="dem">${g ? demNgay(con) : "-"}</div>
        <div class="than"><b>${esc(tenNguoi(p))}</b>
          <div class="nho-chu">Mất ngày ${p.ngay} ${tenThangAm(p.thang)} âm lịch${p.nam ? ` năm ${esc(p.nam)}` : ""}${p.tho ? `, hưởng thọ ${esc(p.tho)}` : ""}${p.mo ? `. An táng: ${esc(p.mo)}` : ""}</div>
          ${g ? `<div>${esc(g.loai)}: <b>${THU[thuOf(g.i)]}, ${dmy(g.i)}</b>${g.lui ? ` <span class="nho-chu">(tháng thiếu nên làm ngày ${D[g.i][0]})</span>` : ""}</div>
            <div class="nho-chu">Lễ Tiên thường chiều ${dmy(g.i - 1).slice(0, 5)}</div>` : `<div class="nho-chu">Ngoài phạm vi lịch hiện có</div>`}
          ${p.ghi ? `<div class="nho-chu">Ghi chú: ${esc(p.ghi)}</div>` : ""}
        </div>
        <div class="nut no-print">${g ? `<button class="btn nho" data-mo="${g.i}">Xem ngày</button>` : ""}<button class="btn nho" data-sua="${p.id}">Sửa</button><button class="btn nho xoa" data-xoa="${p.id}">Xoá</button></div></div>`;
    }).join("") : `<p class="mo">Sổ chưa có ai. Ghi người đầu tiên ở khung bên cạnh, ứng dụng sẽ tự đổi ngày giỗ âm lịch sang dương lịch cho từng năm.</p>`;
    $("so-ds").querySelectorAll("[data-mo]").forEach((b) => (b.onclick = () => { cur = +b.dataset.mo; veTo(); moTab("to"); }));
    $("so-ds").querySelectorAll("[data-xoa]").forEach((b) => (b.onclick = () => {
      const p = SO.nguoi.find((x) => x.id === b.dataset.xoa);
      if (p && confirm(`Xoá ${tenNguoi(p)} khỏi sổ?`)) { SO.nguoi = SO.nguoi.filter((x) => x !== p); luuSo(); xoaCache(); veSo(); toast("Đã xoá khỏi sổ"); }
    }));
    $("so-ds").querySelectorAll("[data-sua]").forEach((b) => (b.onclick = () => {
      const p = SO.nguoi.find((x) => x.id === b.dataset.sua); if (!p) return;
      sua = p.id; $("f-tieu-de").textContent = "Sửa thông tin " + tenNguoi(p); $("f-huy").hidden = false; $("f-luu").textContent = "Lưu thay đổi";
      $("f-qh").value = p.qh || ""; $("f-ten").value = p.ten; $("f-ngay").value = p.ngay; $("f-thang").value = p.thang;
      $("f-nam").value = p.nam || ""; $("f-tho").value = p.tho || ""; $("f-mo").value = p.mo || ""; $("f-ghi").value = p.ghi || "";
      $("so-form").scrollIntoView({ behavior: "smooth" });
    }));
    // Lễ Tết sắp tới
    const le = [];
    for (let i = tu; i < n && le.length < 10; i++) leCuaNgay(i).filter((x) => x.am).forEach((x) => le.length < 10 && le.push({ i, ten: x.ten }));
    $("so-le-ds").innerHTML = le.map((x) => `<div class="nguoi"><div class="dem">${demNgay(x.i - tu)}</div><div class="than"><b>${esc(x.ten)}</b>
      <div class="nho-chu">${THU[thuOf(x.i)]}, ${dmy(x.i)} · ngày ${D[x.i][0]} ${tenThangAm(D[x.i][1], D[x.i][3])} âm lịch</div></div></div>`).join("") || `<p class="mo">Không có.</p>`;
  }
  function huySua() {
    sua = null; $("f-tieu-de").textContent = "Ghi thêm người vào sổ"; $("f-huy").hidden = true; $("f-luu").textContent = "Ghi vào sổ";
    ["f-qh", "f-ten", "f-nam", "f-tho", "f-mo", "f-ghi"].forEach((k) => ($(k).value = "")); $("f-ngay").value = 1; $("f-thang").value = 1;
  }
  $("f-huy").onclick = huySua;
  $("f-luu").onclick = () => {
    const ten = $("f-ten").value.trim();
    if (!ten) { toast("Nhập họ tên người mất"); $("f-ten").focus(); return; }
    const nam = $("f-nam").value.trim();
    if (nam && !/^\d{4}$/.test(nam)) { toast("Năm mất ghi 4 chữ số, vd 2019"); return; }
    const p = { id: sua || ("p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)), qh: $("f-qh").value.trim(), ten,
      ngay: +$("f-ngay").value, thang: +$("f-thang").value, nam, tho: $("f-tho").value.trim(), mo: $("f-mo").value.trim(), ghi: $("f-ghi").value.trim() };
    const k = SO.nguoi.findIndex((x) => x.id === p.id);
    if (k >= 0) SO.nguoi[k] = p; else SO.nguoi.push(p);
    luuSo(); xoaCache(); toast(sua ? "Đã sửa 🙏" : "Đã ghi vào sổ 🙏"); huySua(); veSo();
  };
  $("so-le").onchange = (e) => { SO.le = e.target.checked; luuSo(); };
  $("so-ram").onchange = (e) => { SO.ram = e.target.checked; luuSo(); };
  const NHAC_CO = [30, 15, 7, 3];
  const nhacTruoc = () => (Array.isArray(SO.nhac) ? SO.nhac : [3]).filter((k) => NHAC_CO.includes(k)).sort((a, b) => b - a);
  document.querySelectorAll("[data-nhac]").forEach((c) => {
    c.checked = nhacTruoc().includes(+c.dataset.nhac);
    c.onchange = () => { SO.nhac = NHAC_CO.filter((k) => document.querySelector(`[data-nhac="${k}"]`).checked); luuSo(); };
  });
  $("so-in").onclick = () => inTab("tab-so");

  function taiFile(ten, noiDung, kieu) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([noiDung], { type: kieu }));
    a.download = ten; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  $("so-xuat").onclick = () => {
    taiFile(`so-gia-tien-${iso(NAY.i)}.json`, JSON.stringify({ ung_dung: "Lịch Gia Tiên", luc: new Date().toISOString(), ...SO }, null, 2), "application/json");
    toast("Đã tải bản sao lưu");
  };
  $("so-nap").onchange = (e) => {
    const f = e.target.files[0]; if (!f) return;
    f.text().then((t) => {
      const x = JSON.parse(t);
      if (!x || !Array.isArray(x.nguoi)) throw new Error("File không phải sổ gia tiên");
      const thay = SO.nguoi.length ? confirm(`Bản sao lưu có ${x.nguoi.length} người. Bấm OK để THAY sổ hiện tại, Huỷ để GỘP thêm vào.`) : true;
      const sach = x.nguoi.filter((p) => p && p.ten && p.ngay >= 1 && p.ngay <= 30 && p.thang >= 1 && p.thang <= 12)
        .map((p) => ({ id: String(p.id || "p" + Math.random().toString(36).slice(2)), qh: String(p.qh || ""), ten: String(p.ten), ngay: +p.ngay, thang: +p.thang,
          nam: String(p.nam || ""), tho: String(p.tho || ""), mo: String(p.mo || ""), ghi: String(p.ghi || "") }));
      if (thay) SO.nguoi = sach; else { const co = new Set(SO.nguoi.map((p) => p.id)); SO.nguoi.push(...sach.filter((p) => !co.has(p.id))); }
      luuSo(); xoaCache(); veSo(); toast(`Đã nạp ${sach.length} người`);
    }).catch((err) => toast("Không đọc được file: " + err.message)).finally(() => (e.target.value = ""));
  };

  /* .ics: giỗ (nhắc 8h sáng trước 30/15/7/3 ngày tuỳ chọn, và 7h sáng hôm giỗ), kèm lễ Tết, rằm mùng 1 nếu chọn */
  $("so-ics").onclick = () => {
    if (!SO.nguoi.length && !SO.le && !SO.ram) { toast("Sổ chưa có ai"); return; }
    const tu = NAY.i, den = Math.min(n - 1, tu + 366 * 5);
    const icsEsc = (s) => String(s).replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");
    const enc = new TextEncoder();
    const gon = (dong) => { // gập dòng theo 75 byte của chuẩn iCalendar, không cắt đôi ký tự
      const out = []; let s = "", b = 0;
      for (const ch of dong) { const k = enc.encode(ch).length; if (b + k > 73) { out.push(s); s = " "; b = 1; } s += ch; b += k; }
      out.push(s); return out.join("\r\n");
    };
    const ngayIcs = (i) => iso(i).replace(/-/g, "");
    const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
    const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Lich Gia Tien//VI", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:Sổ Gia Tiên", "X-WR-TIMEZONE:Asia/Ho_Chi_Minh"];
    const ev = (uid, i, tieuDe, moTa, nhac) => {
      L.push("BEGIN:VEVENT", `UID:${uid}@lich-gia-tien`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${ngayIcs(i)}`, `DTEND;VALUE=DATE:${ngayIcs(i + 1)}`,
        gon("SUMMARY:" + icsEsc(tieuDe)), gon("DESCRIPTION:" + icsEsc(moTa)), "TRANSP:TRANSPARENT");
      if (nhac) {
        // nhắc lúc 8h sáng của N ngày trước (sự kiện cả ngày bắt đầu 0h nên lùi N-1 ngày 16 tiếng)
        for (const k of nhacTruoc()) L.push("BEGIN:VALARM", "ACTION:DISPLAY", gon("DESCRIPTION:" + icsEsc(`Còn ${k} ngày: ` + tieuDe)), `TRIGGER:-P${k - 1}DT16H`, "END:VALARM");
        L.push("BEGIN:VALARM", "ACTION:DISPLAY", gon("DESCRIPTION:" + icsEsc("Hôm nay: " + tieuDe)), "TRIGGER:PT7H", "END:VALARM");
      }
      L.push("END:VEVENT");
    };
    let dem = 0;
    for (const p of SO.nguoi) {
      for (let y = D[tu][2]; y <= D[den][2]; y++) {
        const g = gioTrongNam(p, y); if (!g || g.i < tu || g.i > den) continue;
        ev(`gio-${p.id}-${y}`, g.i, `🕯 Giỗ ${tenNguoi(p)}`,
          `${g.loai} của ${tenNguoi(p)}, ngày ${p.ngay} ${tenThangAm(p.thang)} âm lịch${g.lui ? ` (năm nay tháng thiếu nên làm ngày ${D[g.i][0]})` : ""}. Chiều ${dmy(g.i - 1).slice(0, 5)} làm lễ Tiên thường.${p.ghi ? " Ghi chú: " + p.ghi : ""}`, true);
        dem++;
      }
    }
    for (let i = tu; i <= den; i++) {
      const r = D[i];
      if (SO.le) r[29].forEach((x) => ev(`le-${iso(i)}-${x}`, i, "🏮 " + S[x], `${S[x]}, ngày ${r[0]} ${tenThangAm(r[1], r[3])} âm lịch.`, /Giao thừa|Vu Lan|Táo|Mùng 1 Tết/.test(S[x])));
      if (SO.ram && (r[0] === 1 || r[0] === 15) && !r[29].length)
        ev(`ram-${iso(i)}`, i, `🪔 ${r[0] === 1 ? "Mùng 1" : "Rằm"} ${tenThangAm(r[1], r[3])}`, "Thắp hương gia tiên, thần linh.", false);
    }
    L.push("END:VCALENDAR");
    taiFile("so-gia-tien.ics", L.join("\r\n") + "\r\n", "text/calendar");
    toast(`Đã tạo lịch: ${dem} ngày giỗ trong 5 năm tới`);
  };

  /* ---------- ĐỔI NGÀY ---------- */
  function tomTat(i) {
    const r = D[i];
    return `<div class="kq"><b class="lon">${THU[thuOf(i)]}, ${dmy(i)}</b><br>
      Âm lịch: <b>ngày ${r[0]} ${tenThangAm(r[1], r[3])} năm ${esc(S[r[7]])} (${r[2]})</b><br>
      Ngày ${esc(S[r[5]])}, tháng ${esc(S[r[6]])} · ${esc(S[r[11]])}<br>
      ${i === NAY.i ? "Chính là hôm nay." : i > NAY.i ? `Còn ${i - NAY.i} ngày nữa.` : `Cách đây ${NAY.i - i} ngày.`}
      <div class="hang-nut"><button class="btn nho" data-mo="${i}">Mở tờ lịch ngày này</button></div></div>`;
  }
  function ganMo(el) { el.querySelectorAll("[data-mo]").forEach((b) => (b.onclick = () => { cur = +b.dataset.mo; veTo(); moTab("to"); })); }
  function doiAm() {
    const ld = +$("d-ngay").value, lm = +$("d-thang").value, ly = +$("d-nam").value, nh = $("d-nhuan").checked;
    let i = amSangIdx(ld, lm, ly, nh), ghi = "";
    if (i < 0 && ld === 30) { i = amSangIdx(29, lm, ly, nh); if (i >= 0) ghi = `<p class="nho-chu">Tháng ${TEN_THANG_AM[lm]} năm ${ly} chỉ có 29 ngày, đang hiện ngày cuối tháng.</p>`; }
    $("d-kq").innerHTML = i < 0 ? `<div class="kq">${nh ? `Năm ${ly} không có tháng ${TEN_THANG_AM[lm]} nhuận.` : "Ngày này nằm ngoài phạm vi lịch."}</div>` : tomTat(i) + ghi;
    ganMo($("d-kq"));
  }
  ["d-ngay", "d-thang", "d-nam", "d-nhuan"].forEach((k) => ($(k).onchange = doiAm));
  $("d2-ngay").min = LD.tu; $("d2-ngay").max = LD.den;
  $("d2-ngay").onchange = (e) => {
    if (!e.target.value) return;
    const [y, m, d] = e.target.value.split("-").map(Number), i = idxOf(y, m, d);
    $("d2-kq").innerHTML = coTrong(i) ? tomTat(i) : `<div class="kq">Ngoài phạm vi lịch (${LD.tu} đến ${LD.den}).</div>`;
    ganMo($("d2-kq"));
  };

  /* ---------- in ---------- */
  function inTab(id) {
    document.querySelectorAll(".tab").forEach((s) => s.classList.toggle("in-dang", s.id === id));
    window.print();
  }

  /* ---------- khởi động ---------- */
  $("pham-vi").textContent = `Lịch từ ${LD.tu.split("-").reverse().join("/")} đến ${LD.den.split("-").reverse().join("/")}`;
  { const r = D[coTrong(NAY.i) ? NAY.i : 0]; $("d-nam").value = r[2]; $("d-ngay").value = r[0]; $("d-thang").value = r[1]; doiAm(); $("d2-ngay").value = iso(coTrong(NAY.i) ? NAY.i : 0); $("d2-ngay").onchange({ target: $("d2-ngay") }); }
  veTo();
  const h = location.hash.slice(1);
  if (["to", "thang", "so", "doi"].includes(h)) moTab(h);
  // Đổi ngày lúc nửa đêm nếu để mở
  setInterval(() => {
    const x = nayVN();
    if (x.i === NAY.i && x.gio === NAY.gio) return;
    const dangXemHomNay = cur === NAY.i;
    NAY.i = x.i; NAY.gio = x.gio;
    if (dangXemHomNay && coTrong(x.i)) cur = x.i;
    veTo();
    if ($("tab-thang").classList.contains("on")) veThang();
    if ($("tab-so").classList.contains("on") && !sua) veSo();
  }, 60000);
})();
