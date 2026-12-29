/* Trang báo cáo có đăng nhập. Mọi quyền do máy chủ kiểm tra; phần này chỉ hiển thị. */
(function () {
  "use strict";
  var K = window.KTGS, C = window.APP_CONFIG || {}, esc = K.esc;
  var $ = function (id) { return document.getElementById(id); }, main = $("noi-dung"), hop = $("hop");
  var KHO = "ktgs:phien"; // mã phiên chỉ giữ trong thẻ đang mở, đóng thẻ là hết
  var toi = null, muc = "", nhapDo = false, dot = 0, luotMo = 0;

  /* ---------- Máy chủ ---------- */
  function goi(viec, d) {
    var d0 = luotMo, y = Object.assign({ viec: viec, the: sessionStorage.getItem(KHO) || "" }, d || {});
    return fetch(C.BAO_CAO_API_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(y), credentials: "omit" })
      .then(function (r) { return r.json(); }, function () { throw new Error("Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại."); })
      .catch(function (e) { throw e instanceof SyntaxError ? new Error("Máy chủ chưa phản hồi đúng. Thử lại sau ít phút.") : e; })
      .then(function (r) {
        if (d0 && d0 !== dot) return new Promise(function () {}); // đã sang mục khác: bỏ kết quả của mục cũ
        if (r.ok) return r.kq;
        var e = new Error(r.loi); e.ds = r.ds || []; e.ma = r.ma;
        if (r.ma === "het_phien" && toi) { thoat(); bao(r.loi); }
        throw e;
      });
  }
  /** Mật khẩu được băm ngay trên máy người dùng; máy chủ không bao giờ nhận mật khẩu gốc. */
  function bam(ma, mk) {
    var b = new TextEncoder();
    return crypto.subtle.importKey("raw", b.encode(mk.normalize("NFC")), "PBKDF2", false, ["deriveBits"]).then(function (k) {
      return crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", iterations: 310000, salt: b.encode("ktgs-ninhson|" + ma.trim().toLowerCase()) }, k, 256);
    }).then(function (x) { return [].map.call(new Uint8Array(x), function (n) { return ("0" + n.toString(16)).slice(-2); }).join(""); });
  }
  function yeuMatKhau(ma, mk) {
    if (mk.length < 8 || !/[a-zA-ZÀ-ỹ]/.test(mk) || !/\d/.test(mk)) return "Mật khẩu cần ít nhất 8 ký tự, có cả chữ và số.";
    if (mk.toLowerCase().indexOf(ma.toLowerCase()) !== -1) return "Mật khẩu không được chứa tên đăng nhập.";
    return "";
  }
  function matKhauTam() {
    var bang = "abcdefghjkmnpqrstuvwxyz", so = "23456789", ra = "", n = new Uint32Array(10);
    crypto.getRandomValues(n);
    n.forEach(function (x, i) { var a = i === 4 || i === 9 ? so : bang + so; ra += a[x % a.length] + (i === 4 ? "-" : ""); });
    return ra;
  }

  /* ---------- Tiện ích hiển thị ---------- */
  var hen;
  function bao(m) { $("toast").textContent = m; $("toast").className = "on"; clearTimeout(hen); hen = setTimeout(function () { $("toast").className = ""; }, 5000); }
  function moHop(h, rong) { hop.innerHTML = h; hop.className = rong ? "rong" : ""; if (!hop.open) hop.showModal(); hop.scrollTop = 0; }
  function dongHop() { if (hop.open) hop.close(); hop.innerHTML = ""; }
  function chon(o, v, trong) {
    return (trong == null ? "" : '<option value="">' + esc(trong) + "</option>") + Object.keys(o).map(function (k) { return '<option value="' + esc(k) + '"' + (k === String(v) ? " selected" : "") + ">" + esc(o[k]) + "</option>"; }).join("");
  }
  function o(ten, trong, ghi) { return '<label class="o"><span>' + ten + "</span>" + trong + (ghi ? "<small>" + ghi + "</small>" : "") + "</label>"; }
  function nut(viec, ten, lop, them) { return '<button type="button" class="btn ' + (lop || "line") + '" data-viec="' + viec + '" ' + (them || "") + ">" + ten + "</button>"; }
  function khung(b) { return '<div class="frame">' + b + "</div>"; }
  function thang(ky) { return ky.slice(5) + "/" + ky.slice(0, 4); }
  function gio(s) { return s ? s.slice(11, 16) + " ngày " + s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : ""; }
  function kyNay() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2); }
  function dsKy() {
    var d = new Date(), ra = {}, i;
    for (i = -1; i < 18; i++) { var x = new Date(d.getFullYear(), d.getMonth() - i, 1), k = x.getFullYear() + "-" + ("0" + (x.getMonth() + 1)).slice(-2); if (i >= 0 || d.getDate() >= 15) ra[k] = "Tháng " + thang(k); }
    return ra;
  }
  function mocKy(ky) { var y = +ky.slice(0, 4), m = +ky.slice(5), t = m === 1 ? 12 : m - 1; return "15/" + ("0" + t).slice(-2) + "/" + (m === 1 ? y - 1 : y) + " đến 14/" + thang(ky); }
  var TT = { nhap: ["Bản nháp", "none"], da_gui: ["Đã gửi", "new"], da_nhan: ["Đã tiếp nhận", "ok"], tra_lai: ["Trả lại để sửa", "old"], chua: ["Chưa gửi", "none"] };
  function nhan(t) { return '<span class="tag ' + TT[t][1] + '">' + TT[t][0] + "</span>"; }
  function hienLoi(el, e) {
    var cu = el.querySelector(".loi"); if (cu) cu.remove();
    if (!e) return;
    el.insertAdjacentHTML("beforeend", '<div class="loi" role="alert" tabindex="-1">' + esc(e.message) + (e.ds && e.ds.length ? "<ul>" + e.ds.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "") + "</div>");
    el.querySelector(".loi").focus();
  }
  /** Đánh dấu ô chữ có tên người, trả về tên các ô đó. Máy chủ kiểm tra lại lần nữa. */
  function soatTen(f, chiO) {
    return TEN_NGUOI.loi([].slice.call(f.querySelectorAll("textarea:not(:disabled)")).filter(function (x) { return !chiO || x === chiO; }).map(function (x) {
      var ten = x.closest(".o").querySelector("span").textContent, r = TEN_NGUOI.tim(x.value), nhac = x.parentNode.querySelector(".co-ten");
      if (!r.length) { x.removeAttribute("aria-invalid"); if (nhac) nhac.remove(); }
      else {
        x.setAttribute("aria-invalid", "true");
        if (!nhac) { nhac = document.createElement("small"); nhac.className = "co-ten"; nhac.setAttribute("role", "alert"); x.insertAdjacentElement("afterend", nhac); }
        var c = "Có tên người: " + r.join(", ") + ". Xóa tên thì mới gửi, lưu được."; if (nhac.textContent !== c) nhac.textContent = c;
      }
      return [ten, x.value];
    }));
  }
  /** Còn tên người thì dừng, không gửi gì lên máy chủ. */
  function chanTen(f) {
    var ds = soatTen(f); if (!ds.length) return;
    [].forEach.call(f.querySelectorAll("textarea[aria-invalid]"), function (x) { var d = x.closest("details"); if (d) d.open = true; });
    var e = new Error(TEN_NGUOI.nhac); e.ds = ds; throw e;
  }
  /** Khóa nút trong lúc chờ để không gửi hai lần. */
  function cho(b, p) {
    if (b) b.disabled = true;
    return p.then(function (x) { if (b) b.disabled = false; return x; }, function (e) { if (b) b.disabled = false; throw e; });
  }

  /* ---------- Đăng nhập ---------- */
  function veVao() {
    toi = null; dau();
    main.innerHTML = '<section class="panel vao"><h2>Đăng nhập báo cáo</h2><p class="muted">Dùng tài khoản do UBKT Đảng ủy xã cấp cho cơ quan, đơn vị.</p>' +
      '<form data-gui="vao">' + o("Tên đăng nhập", '<input name="ma" required autocomplete="username" autocapitalize="none" spellcheck="false">') +
      o("Mật khẩu", '<input name="mk" type="password" required autocomplete="current-password">') +
      '<button class="btn red">Đăng nhập</button><button type="button" class="phu" data-viec="quen">Quên mật khẩu</button></form></section>';
    main.querySelector("input").focus();
  }
  function veKhoiPhuc() {
    main.innerHTML = '<section class="panel vao"><h2>Nhận quyền quản trị bằng mã</h2><p class="muted">Dùng khi cài đặt lần đầu hoặc khi người quản trị cũ không còn đăng nhập được. Mỗi mã dùng một lần.</p>' +
      '<form data-gui="khoiPhuc">' + o("Mã cài đặt hoặc mã khôi phục", '<input name="kp" required autocomplete="off" autocapitalize="characters" spellcheck="false">') +
      o("Tên đăng nhập của người nhận quyền", '<input name="ma" required autocomplete="username" autocapitalize="none" spellcheck="false">') + haiMatKhau() +
      '<button class="btn red">Nhận quyền quản trị</button><button type="button" class="phu" data-viec="veVao">Quay lại đăng nhập</button></form></section>';
  }
  function haiMatKhau() {
    return o("Mật khẩu mới", '<input name="moi" type="password" required autocomplete="new-password">', "Ít nhất 8 ký tự, có cả chữ và số.") +
      o("Nhập lại mật khẩu mới", '<input name="lai" type="password" required autocomplete="new-password">');
  }
  function veDoiMatKhau(batBuoc) {
    main.innerHTML = '<section class="panel vao"><h2>Đổi mật khẩu</h2>' + (batBuoc ? '<p class="muted">Đây là lần đăng nhập bằng mật khẩu tạm. Đặt mật khẩu riêng của đơn vị để tiếp tục.</p>' : "") +
      '<form data-gui="doi"><input type="text" name="u" value="' + esc(toi.ma) + '" autocomplete="username" hidden>' +
      o(batBuoc ? "Mật khẩu tạm" : "Mật khẩu hiện tại", '<input name="cu" type="password" required autocomplete="current-password">') + haiMatKhau() + '<button class="btn red">Đổi mật khẩu</button></form></section>';
  }
  function veKhai() {
    main.innerHTML = '<section class="panel vao"><h2>Người sử dụng tài khoản</h2><p class="muted">Mỗi tài khoản do một người được phân công sử dụng và chịu trách nhiệm. Thông tin chỉ UBKT Đảng ủy xã xem được. Thay người thì báo UBKT cấp lại mật khẩu.</p><form data-gui="khai">' +
      o("Họ và tên", '<input name="hoTen" required maxlength="60" autocomplete="name">') + o("Chức vụ, nhiệm vụ", '<input name="chucVu" required maxlength="80" placeholder="Ví dụ: Phó Bí thư chi bộ">') + '<button class="btn red">Lưu, tiếp tục</button></form></section>';
    main.querySelector("input").focus();
  }
  function nhanPhien(h) {
    if (h.the) sessionStorage.setItem(KHO, h.the); toi = h; dau();
    if (h.phaiDoi) return veDoiMatKhau(true); if (h.canKhai) return veKhai();
    moMuc(dsMuc()[0][0]);
  }
  /** Mục Đổi mật khẩu có thêm phần người sử dụng. */
  function veCuaToi() {
    veDoiMatKhau(false);
    main.insertAdjacentHTML("beforeend", '<section class="panel vao"><h2>Người sử dụng tài khoản</h2><p>' + esc(toi.nguoi) + '</p><p class="muted">Thay người thì báo UBKT Đảng ủy xã cấp lại mật khẩu để người mới khai lại.</p></section>');
  }
  function thoat() { sessionStorage.removeItem(KHO); nhapDo = false; dongHop(); veVao(); }
  function dsMuc() {
    if (toi.vaiTro === "don_vi") return [["nhap", "Báo cáo tháng"], ["daGui", "Báo cáo đã gửi"]].concat(toi.mau[toi.donVi.loai].phanKy ? [["ky", "Báo cáo quý, năm"]] : [], [["ct", "Chương trình năm"]]);
    var m = [["tienDo", "Bảng theo dõi"], ["tongHop", "Tổng hợp"], ["ky", "Báo cáo quý, năm"], ["ct", "Chương trình năm"]];
    if (toi.xemNk && toi.vaiTro !== "quan_tri") m.push(["nhatKy", "Nhật ký"]);
    return toi.vaiTro === "quan_tri" ? m.concat([["taiKhoan", "Tài khoản"], ["donVi", "Đơn vị báo cáo"], ["quanTri", "Quản trị"], ["nhatKy", "Nhật ký"]]) : m;
  }
  function dau() {
    $("toi").hidden = !toi; $("muc").hidden = !toi || toi.phaiDoi || toi.canKhai;
    if (!toi) return;
    $("toi").innerHTML = "<span><b>" + esc(toi.donVi ? toi.donVi.ten : toi.ten) + "</b>" + esc(toi.dm.vaiTro[toi.vaiTro]) + "</span>" + nut("thoat", "Đăng xuất", "line khong-in");
    $("muc").innerHTML = dsMuc().concat([["matKhau", "Đổi mật khẩu"]]).map(function (m) { return '<button type="button" data-muc="' + m[0] + '" aria-pressed="' + (m[0] === muc) + '">' + m[1] + "</button>"; }).join("");
  }
  var VE = { ct: veCt, ky: veKy, nhap: veNhap, daGui: veDaGui, tienDo: veTienDo, tongHop: veTongHop, taiKhoan: veTaiKhoan, donVi: veDonVi, quanTri: veQuanTri, nhatKy: veNhatKy, matKhau: veCuaToi };
  function moMuc(m) {
    if (nhapDo && !window.confirm("Số liệu vừa nhập chưa gửi và chưa lưu nháp. Rời khỏi trang này?")) return;
    nhapDo = false; muc = m; dau(); main.innerHTML = '<p class="empty">Đang tải…</p>'; window.scrollTo(0, 0);
    var luc = muc, d = ++dot;
    Promise.resolve().then(function () { luotMo = d; try { return VE[m](); } finally { luotMo = 0; } }).catch(function (e) {
      if (!toi || luc !== muc) return;
      main.innerHTML = '<section class="panel">' + nut("taiLai", "Tải lại") + "</section>"; hienLoi(main.firstChild, e);
    });
  }

  /* ---------- Đơn vị: nhập báo cáo ---------- */
  var cuaToi = [], ky = "", cbDang = "";
  /** Các chi bộ mà đảng ủy trực thuộc phải báo cáo; rỗng thì nhập số chung như trước. */
  function chiBoToi() { return toi.donVi && toi.donVi.chiBo || []; }
  /** Chi bộ có phần nhập riêng nên không còn trong ô chọn nơi giải quyết, nơi quyết định của đảng ủy. */
  function chuTheNhap(nhom, r) { var ds = toi.mau[toi.donVi.loai][nhom]; if (r && r.cb) return ["chi_bo"]; return chiBoToi().length ? ds.filter(function (c) { return c !== "chi_bo"; }) : ds; }
  function oCb(r) { return r.cb ? '<input type="hidden" name="cb" value="' + esc(r.cb) + '">' : ""; }
  function veNhap() { return goi("baoCaoCuaToi").then(function (ds) { cuaToi = ds; ky = ky || kyNay(); veMau(); }); }
  function veDaGui() {
    return goi("baoCaoCuaToi").then(function (ds) {
      cuaToi = ds.sort(function (a, b) { return a.ky < b.ky ? 1 : -1; });
      main.innerHTML = '<section class="panel"><h2>Báo cáo đã gửi</h2>' + (ds.length ? khung('<table class="ds"><thead><tr><th>Tháng</th><th>Tình trạng</th><th>Cập nhật</th><th></th></tr></thead><tbody>' + ds.map(function (b) {
        return "<tr><td>" + thang(b.ky) + "</td><td>" + nhan(b.trangThai) + (b.lyDo ? "<small>Lý do: " + esc(b.lyDo) + "</small>" : "") + "</td><td>" + gio(b.luc) + '</td><td><div class="viec">' +
          nut("xemCuaToi", "Xem", "line nho", 'data-ky="' + b.ky + '"') + nutWord(b, toi.donVi.loai, "nho") + (b.trangThai === "da_nhan" ? "" : nut("suaCuaToi", "Sửa", "line nho", 'data-ky="' + b.ky + '"')) + "</div></td></tr>";
      }).join("") + "</tbody></table>") : '<p class="empty">Đơn vị chưa có báo cáo nào.</p>') + "</section>";
    });
  }
  /** Bản Word chỉ có khi UBKT đã tiếp nhận; máy chủ quyết định qua b.word. */
  function nutWord(b, loai, co) { return b.word && toi.mau[loai].phanLoi ? nut("taiWord", "Tải báo cáo Word", "line " + (co || ""), 'data-khoa="' + esc(b.khoa) + '"') : ""; }
  function oSo(ten, v) { return '<input name="' + ten + '" inputmode="numeric" maxlength="3" placeholder="0" value="' + (v || "") + '" autocomplete="off">'; }
  /** goc, bang: đường dẫn tên ô và số đã có; bỏ trống thì là khối của chính đơn vị. */
  function bangNhap(k, dl, goc, bang) {
    goc = goc || "bang." + k[0]; bang = bang || (dl.bang || {})[k[0]] || {};
    var cot = k[2].reduce(function (s, h) { h[2].forEach(function (c) { if (s.indexOf(c) === -1) s.push(c); }); return s; }, []), ten = Object.assign({ nct: "Trong đó ngoài chương trình" }, toi.dm.cot), co = function (h, c) { return c === "nct" ? h[0] !== "ktdh" : h[2].indexOf(c) !== -1; }; cot.splice(1, 0, "nct");
    return '<div class="phan">' + (goc.indexOf("cb.") ? "<h3>" + esc(k[1]) + "</h3>" : "") + '<div class="frame trong"><table class="so nhap"><thead><tr><th class="trai">Nhiệm vụ</th>' + cot.map(function (c) { return "<th>" + ten[c] + "</th>"; }).join("") + "</tr></thead><tbody>" +
      k[2].map(function (h) {
        var v = bang[h[0]] || {};
        return "<tr><th>" + esc(h[1]) + "</th>" + cot.map(function (c) {
          return !co(h, c) ? '<td class="khong" aria-label="không áp dụng">–</td>' : '<td data-ten="' + ten[c] + '">' + oSo([goc, h[0], c].join("."), v[c]).replace("<input", '<input aria-label="' + esc(h[1] + ", " + ten[c]) + '"') + "</td>";
        }).join("") + "</tr>";
      }).join("") + "</tbody></table></div>" + k[2].filter(function (h) { return h[0] !== "ktdh"; }).map(function (h) {
        return '<div class="ngoai-ct" data-nct="' + goc + "." + h[0] + '" hidden>' + o(esc(h[1]) + ": nội dung, đối tượng của cuộc ngoài chương trình", '<textarea name="' + goc + "." + h[0] + '.nctGhi" maxlength="300" disabled>' + esc((bang[h[0]] || {}).nctGhi || "") + "</textarea>", "Ghi tên tổ chức đảng hoặc số đảng viên, lý do bổ sung. Không ghi tên người.") + "</div>";
      }).join("") + k[2].map(function (h) { return Object.keys(h[3]).map(function (dt) { return oChiTiet(goc + "." + h[0], h, dt, bang); }).join(""); }).join("") + "</div>";
  }
  function bieuVu(nhom, ct, dt) { var b = toi.dm.bieuVu[nhom]; return (b[ct] || b.chung)[dt]; }
  function tenPhan(b, p, id) { return p === "kq" ? "Kết quả" : p === "them" ? "Số liệu khác" : b.ndTen || (id === "gs" ? "Nội dung giám sát" : "Nội dung kiểm tra"); }
  /** Kết quả và nội dung của một nhiệm vụ, chỉ hiện khi đã ghi số đối tượng. */
  function oChiTiet(goc, h, dt, bang) {
    var b = toi.dm.bieu[h[3][dt]], v = ((bang[h[0]] || {}).ct || {})[dt] || {};
    return '<details class="chi-tiet" data-goc="' + goc + '" data-dt="' + dt + '" data-bieu="' + h[3][dt] + '" hidden><summary><b>' + esc(h[1]) + ', <span data-so></span></b><span class="muted" data-du></span></summary><div>' +
      ["kq", "nd", "them"].filter(function (p) { return b[p]; }).map(function (p) {
        return "<h4>" + tenPhan(b, p, h[0]) + (p === "nd" ? " <small>Một đối tượng có nhiều nội dung thì ghi ở từng nội dung.</small>" : "") + '</h4><div class="dong-so">' + Object.keys(b[p]).map(function (c) {
          return "<label><span>" + esc(b[p][c]) + "</span>" + oSo([goc, "ct", dt, p, c].join("."), (v[p] || {})[c]) + "</label>";
        }).join("") + "</div>";
      }).join("") + "</div></details>";
  }
  function oNoiDung(ten, nhom, ct, dt, co) {
    var nd = toi.dm.bieu[bieuVu(nhom, ct, dt)].nd; co = co || [];
    return '<fieldset class="noi-dung"><legend>' + ten + ' <small>Chọn một hoặc nhiều nội dung.</small></legend>' + Object.keys(nd).map(function (k) {
      return '<label><input type="checkbox" name="nd" value="' + k + '"' + (co.indexOf(k) === -1 ? "" : " checked") + "><span>" + esc(nd[k]) + "</span></label>";
    }).join("") + "</fieldset>";
  }
  function hangToCao(r) {
    r = r || {}; var dm = toi.dm, ct = chonChuThe(chuTheNhap("toCao", r));
    return '<div class="hang" data-hang="toCao">' + oCb(r) + (Object.keys(ct).length > 1 ? o("Nơi giải quyết", '<select name="ct">' + chon(ct, r.ct, "Chọn") + "</select>") + o("Đối tượng", '<select name="dt">' + chon(dm.doiTuong, r.dt || "dv") + "</select>") : "") +
      o("Kết luận", '<select name="kl">' + chon(dm.ketLuan, r.kl, "Chọn") + "</select>") + o("Kết quả xử lý", '<select name="xl">' + chon(dm.xuLy, r.xl, "Chọn") + "</select>") +
      '<label class="o so-luot"><span>Số lượt</span>' + oSo("sl", r.sl) + "</label>" + oNoiDung("Nội dung tố cáo", "toCao", r.ct || Object.keys(ct)[0], r.dt || "dv", r.nd) + nut("boHang", "Bỏ dòng", "line nho xoa") + "</div>";
  }
  function hangKyLuat(r) {
    r = r || {}; var dm = toi.dm, ct = chonChuThe(chuTheNhap("kyLuat", r)), mot = Object.keys(ct).length === 1;
    var dt = r.dt || "dv", ht = mot || dt === "tcd" ? { khien_trach: dm.hinhThuc.khien_trach, canh_cao: dm.hinhThuc.canh_cao } : dm.hinhThuc, dv = dt === "dv";
    return '<div class="hang" data-hang="kyLuat">' + oCb(r) + (mot ? "" : o("Nơi quyết định", '<select name="ct">' + chon(ct, r.ct, "Chọn") + "</select>") + o("Đối tượng", '<select name="dt">' + chon(dm.doiTuong, dt) + "</select>")) +
      o("Hình thức", '<select name="ht">' + chon(ht, r.ht, "Chọn") + "</select>") +
      (dv ? o("Xử lý hành chính", '<select name="hc">' + chon(dm.hanhChinh, r.hc || "khong") + "</select>") + o("Xử lý hình sự", '<select name="hs">' + chon(dm.hinhSu, r.hs || "khong") + "</select>") : "") +
      '<label class="o so-luot"><span>Số lượt</span>' + oSo("sl", r.sl) + "</label>" + (dv ? '<label class="o so-luot"><span>Cấp ủy viên</span>' + oSo("cuv", r.cuv) + "</label>" : "") + oNoiDung("Nội dung vi phạm", "kyLuat", r.ct || Object.keys(ct)[0], dt, r.nd) + nut("boHang", "Bỏ dòng", "line nho xoa") + "</div>";
  }
  /** Phần các chi bộ trực thuộc đảng ủy: bảng tình hình từng chi bộ, ô chọn chi bộ, mỗi chi bộ một phần nhập đúng việc của chi bộ. */
  function phanChiBo(k, dl) {
    var ds = chiBoToi(), ten = {}, cot = ["Kiểm tra: số cuộc", "Kiểm tra: đảng viên", "Giám sát: số cuộc", "Giám sát: đảng viên", "Tố cáo: lượt", "Kỷ luật: lượt"], cu = dl.cb || {};
    ds.forEach(function (c) { ten[c.ma] = c.ten; }); if (!ten[cbDang]) cbDang = ds[0].ma;
    var hang = function (nhom, ma) { return (dl[nhom] || []).filter(function (r) { return r.ct === "chi_bo" && r.cb === ma; }).map(nhom === "toCao" ? hangToCao : hangKyLuat).join(""); };
    var gop = !dl.cb && Object.keys((dl.bang || {}).chi_bo || {}).some(function (h) { return dl.bang.chi_bo[h].cuoc; });
    return '<div class="phan" id="chi-bo"><h3>3. Các chi bộ trực thuộc đảng ủy</h3><p class="muted">Số của chi bộ cộng riêng ở dòng “Tổng các chi bộ”, không cộng vào số của đảng ủy và UBKT đảng ủy. Chi bộ nào cũng phải có số liệu hoặc đánh dấu không phát sinh.</p>' +
      (gop ? '<p class="warn">Báo cáo này trước đây ghi số chung của các chi bộ. Ghi lại theo từng chi bộ trước khi gửi.</p>' : "") +
      '<div class="frame trong"><table class="so" id="tinh-cb"><thead><tr><th class="trai">Chi bộ</th><th class="trai">Tình trạng</th>' + cot.map(function (c) { return "<th>" + c + "</th>"; }).join("") + "<th></th></tr></thead><tbody>" +
      ds.map(function (c) { return '<tr data-dong-cb="' + c.ma + '"><th>' + esc(c.ten) + '</th><td class="trai" data-tt></td>' + cot.map(function () { return "<td data-n>0</td>"; }).join("") + "<td>" + nut("nhapCb", "Nhập", "line nho", 'data-ma="' + c.ma + '"') + "</td></tr>"; }).join("") +
      '</tbody><tfoot><tr><th class="trai" colspan="2">Tổng các chi bộ</th>' + cot.map(function () { return "<td data-t>0</td>"; }).join("") + "<td></td></tr></tfoot></table></div>" +
      '<div class="nut">' + nut("kpsConLai", "Đánh dấu không phát sinh cho các chi bộ chưa ghi", "line nho") + '</div><div class="luoi" style="margin-top:14px">' + o("Chọn chi bộ để báo cáo", '<select data-doi="chiBo" id="chon-cb">' + chon(ten, cbDang) + "</select>") + "</div>" +
      ds.map(function (c) {
        var x = cu[c.ma] || {};
        return '<div class="mot-cb" data-cb="' + c.ma + '"' + (c.ma === cbDang ? "" : " hidden") + '><h3>' + esc(c.ten) + '</h3><label class="chon"><input type="checkbox" name="cb.' + c.ma + '.kps" data-doi="kpsCb"' + (x.kps ? " checked" : "") + '>Chi bộ không phát sinh số liệu trong kỳ</label><div data-than' + (x.kps ? " hidden" : "") + ">" + bangNhap(k, dl, "cb." + c.ma + ".bang", x.bang || {}) +
          [["toCao", "Giải quyết tố cáo đảng viên", "Thêm dòng tố cáo", "themToCao"], ["kyLuat", "Thi hành kỷ luật đảng viên (khiển trách, cảnh cáo)", "Thêm dòng kỷ luật", "themKyLuat"]].map(function (n) {
            var h = hang(n[0], c.ma); return "<details" + (h ? " open" : "") + "><summary><b>" + n[1] + '</b><span class="muted" data-tom-cb="' + n[0] + '"></span></summary><div><div data-ds="' + n[0] + ":" + c.ma + '">' + h + '</div><div class="nut">' + nut(n[3], n[2], "line nho", 'data-cb="' + c.ma + '"') + "</div></div></details>";
          }).join("") + "</div></div>";
      }).join("") + "</div>";
  }
  function moChiBo(ma) { cbDang = ma; $("chon-cb").value = ma; [].forEach.call(main.querySelectorAll(".mot-cb"), function (x) { x.hidden = x.dataset.cb !== ma; }); }
  /** Tính lại bảng tình hình các chi bộ từ các ô đang nhập. */
  function tinhChiBo(f, v) {
    if (!$("tinh-cb")) return; var tong = [0, 0, 0, 0, 0, 0];
    chiBoToi().forEach(function (c) {
      var d = f.querySelector('.mot-cb[data-cb="' + c.ma + '"]'), g = "cb." + c.ma + ".bang.", kps = f.elements["cb." + c.ma + ".kps"].checked;
      var luot = function (k) { return [].reduce.call(d.querySelectorAll('[data-hang="' + k + '"] [name=sl]'), function (s, x) { return s + (Number(x.value) || 0); }, 0); };
      var n = kps ? [0, 0, 0, 0, 0, 0] : [v(g + "ktch.cuoc") + v(g + "ktdh.cuoc"), v(g + "ktch.dv") + v(g + "ktdh.dv"), v(g + "gs.cuoc"), v(g + "gs.dv"), luot("toCao"), luot("kyLuat")];
      var h = f.querySelector('[data-dong-cb="' + c.ma + '"]'), co = n.some(Boolean), tt = h.querySelector("[data-tt]");
      tt.innerHTML = kps ? '<span class="tag none">Không phát sinh</span>' : co ? '<span class="tag ok">Có số liệu</span>' : '<span class="tag old">Chưa ghi</span>'; h.dataset.trong = kps || co ? "" : "1";
      [].forEach.call(h.querySelectorAll("[data-n]"), function (x, i) { x.textContent = n[i]; tong[i] += n[i]; });
      [["toCao", 4], ["kyLuat", 5]].forEach(function (x) { d.querySelector('[data-tom-cb="' + x[0] + '"]').textContent = n[x[1]] ? n[x[1]] + " lượt" : "Không phát sinh"; });
    });
    [].forEach.call(f.querySelectorAll("#tinh-cb [data-t]"), function (x, i) { x.textContent = tong[i]; });
  }
  function chonChuThe(ds) { var ra = {}; ds.forEach(function (k) { ra[k] = toi.dm.chuThe[k]; }); return ra; }
  /** Bảng dọc: mỗi dòng một loại, mỗi cột một chủ thể. */
  function bangDoc(ten, ct, dong, dl) {
    return '<table class="so"><thead><tr><th class="trai">' + ten + "</th>" + ct.map(function (c) { return "<th>" + (ct.length > 1 ? toi.dm.chuThe[c] : "Số lượng") + "</th>"; }).join("") + "</tr></thead><tbody>" + dong.map(function (d) {
      return d[2] ? '<tr class="cong"><th>' + d[1] + "</th>" + ct.map(function (c) { return '<td data-cong="' + c + "." + d[0] + '">0</td>'; }).join("") + "</tr>"
        : "<tr><th>" + d[1] + "</th>" + ct.map(function (c) { return "<td>" + oSo([dl[0], c, d[0]].join("."), (dl[1][c] || {})[d[0]]).replace("<input", '<input aria-label="' + esc(d[1] + ", " + toi.dm.chuThe[c]) + '"') + "</td>"; }).join("") + "</tr>";
    }).join("") + "</tbody></table>";
  }
  function dongDon() {
    var dm = toi.dm;
    return Object.keys(dm.donLoai).map(function (k) { return [k, dm.donLoai[k]]; }).concat([["tong", "Tổng số đơn nhận", 1], ["du", "Trong đó đủ điều kiện xử lý"], ["thieu", "Không đủ điều kiện xử lý", 1]])
      .concat(Object.keys(dm.donXuLy).map(function (k) { return [k, dm.donXuLy[k]]; })).concat([["conlai", "Còn chưa ghi kết quả xử lý", 1]]);
  }
  function veMau() {
    var b = cuaToi.filter(function (x) { return x.ky === ky; })[0], dl = b ? b.duLieu : {}, m = toi.mau[toi.donVi.loai], tt = b ? b.trangThai : "chua", khoa = tt === "da_nhan";
    var dm = toi.dm, dai = function (id, ten, co, trong) { return '<details id="' + id + '"' + (co ? " open" : "") + "><summary><b>" + ten + '</b><span class="muted" data-tom="' + id + '"></span></summary><div>' + trong + "</div></details>"; };
    var don = m.donThu.some(function (c) { var g = (dl.donThu || {})[c] || {}; return Object.keys(g).some(function (k) { return g[k]; }); });
    var kn = m.khieuNai.some(function (c) { var g = (dl.khieuNai || {})[c] || {}; return Object.keys(g).some(function (k) { return g[k]; }); });
    // Có danh sách chi bộ thì phần chi bộ tách thành mục 3, các mục sau lùi một số
    var coCb = chiBoToi().length > 0, cuaDu = function (r) { return !coCb || r.ct !== "chi_bo"; }, lui = coCb ? 1 : 0, khoiCb = m.khoi.filter(function (k) { return k[0] === "chi_bo"; })[0];
    var chu = dl.chu || {}, tc = (dl.toCao || []).filter(cuaDu), kl = (dl.kyLuat || []).filter(cuaDu);
    main.innerHTML = cauCanhBao() + '<section class="panel"><div class="loc phan-dau">' + o("Tháng báo cáo", '<select data-doi="ky">' + chon(dsKy(), ky) + "</select>") + "<p>" + nhan(tt) + (b ? ' <span class="muted">' + gio(b.luc) + "</span>" : "") + "</p></div>" +
      '<p class="muted">Số liệu từ ' + mocKy(ky) + ". Chỉ tính việc đã có thông báo kết luận hoặc quyết định trong kỳ; giám sát chỉ tính giám sát chuyên đề.</p>" +
      (b && b.lyDo ? '<p class="warn"><b>UBKT trả lại:</b> ' + esc(b.lyDo) + "</p>" : "") +
      (khoa ? '<p class="warn">UBKT đã tiếp nhận báo cáo này. Cần sửa thì liên hệ UBKT để được trả lại.</p><div class="nut">' + nutWord(b, toi.donVi.loai) + '</div></section>' + '<section class="panel">' + xemBaoCao(dl, toi.donVi.loai) + "</section>" :
        "</section>" + '<form class="panel" data-gui="baoCao" novalidate><label class="chon"><input type="checkbox" name="kps" data-doi="kps"' + (dl.khongPhatSinh ? " checked" : "") + '>Trong kỳ không phát sinh số liệu</label><div id="so-lieu"' + (dl.khongPhatSinh ? " hidden" : "") + ">" +
        '<div class="phan"><h3>1. Kiểm tra, giám sát</h3><p class="muted">Chỉ gõ số vào ô có phát sinh, ô trống tính là 0. Ghi số tổ chức đảng, đảng viên xong thì phần kết quả và nội dung hiện ngay dưới bảng. Một việc chỉ ghi ở nơi đã ban hành kết luận.</p></div>' + m.khoi.filter(function (k) { return !coCb || k[0] !== "chi_bo"; }).map(function (k) { return bangNhap(k, dl); }).join("") +
        (m.toCao.length ? '<div class="phan"><h3>2. Tố cáo, đơn thư, kỷ luật' + (coCb ? " của đảng ủy, UBKT đảng ủy" : "") + '</h3><p class="muted">Bấm vào từng mục khi có phát sinh.</p>' +
          dai("m-tc", "Giải quyết tố cáo", tc.length, '<div data-ds="toCao">' + tc.map(hangToCao).join("") + '</div><div class="nut">' + nut("themToCao", "Thêm dòng tố cáo", "line nho") + "</div>") +
          dai("m-don", "Tiếp nhận, xử lý đơn thư", don, bangDoc("Phân loại", m.donThu, dongDon(), ["donThu", dl.donThu || {}])) +
          (m.khieuNai.length ? dai("m-kn", "Giải quyết khiếu nại kỷ luật đảng", kn, bangDoc("Kết quả giải quyết", m.khieuNai, Object.keys(dm.khieuNai).map(function (k) { return [k, dm.khieuNai[k]]; }), ["khieuNai", dl.khieuNai || {}])) : "") +
          dai("m-kl", "Thi hành kỷ luật đảng", kl.length, '<p class="muted">Mỗi dòng là một nhóm giống nhau về hình thức và nội dung vi phạm. Xóa tên, cho rút, đình chỉ sinh hoạt không tính là kỷ luật.</p><div data-ds="kyLuat">' + kl.map(hangKyLuat).join("") + '</div><div class="nut">' + nut("themKyLuat", "Thêm dòng kỷ luật", "line nho") + "</div>") + "</div>" : "") + (coCb ? phanChiBo(khoiCb, dl) : "") + "</div>" +
        '<div class="phan"><h3>' + ((m.toCao.length ? 3 : 2) + lui) + '. Tóm tắt</h3><div class="luoi">' + Object.keys(toi.chu).map(function (k) { return o(toi.chu[k], '<textarea name="chu.' + k + '" maxlength="2000">' + esc(chu[k] || "") + "</textarea>", k === "ketQua" ? "Bắt buộc, vài câu là đủ." : "Không có thì để trống."); }).join("") + "</div></div>" +
        (m.phanLoi ? '<div class="phan"><h3>' + ((m.toCao.length ? 4 : 3) + lui) + '. Phần lời báo cáo</h3><p class="muted">Không bắt buộc. Ghi ở đây thì bản Word tải về sau khi UBKT tiếp nhận có sẵn nội dung; ô trống sẽ để dòng chấm.</p>' +
          dai("m-loi", "Nội dung bằng lời", Object.keys(dl.phanLoi || {}).length, '<div class="luoi">' + m.phanLoi.map(function (x) { return o(x[1], '<textarea name="phanLoi.' + x[0] + '" maxlength="1500">' + esc((dl.phanLoi || {})[x[0]] || "") + "</textarea>"); }).join("") + "</div>") + "</div>" : "") +
        '<p class="warn">Không ghi tên đảng viên, người phản ánh, khiếu nại, tố cáo, nội dung vụ việc hoặc nội dung mật. Có tên người thì hệ thống không cho gửi, không cho lưu.</p><div class="nut"><button class="btn red">Gửi báo cáo</button>' + (tt === "da_gui" ? "" : nut("luuNhap", "Lưu nháp")) + "</div></form>");
    tinhTong(); soatTen(main.querySelector("form[data-gui=baoCao]") || main);
  }
  function docMau() {
    var f = main.querySelector("form"), dl = { bang: {}, donThu: {}, khieuNai: {}, chu: {}, toCao: [], kyLuat: [], khongPhatSinh: f.kps.checked };
    if (dl.khongPhatSinh) { [].forEach.call(f.querySelectorAll("textarea:not([name$=nctGhi])"), function (x) { var p = x.name.split("."); (dl[p[0]] = dl[p[0]] || {})[p[1]] = x.value; }); return dl; }
    [].forEach.call(f.querySelectorAll("[name*='.']"), function (x) {
      if (boQua(x)) return;
      var p = x.name.split("."), g = dl; p.slice(0, -1).forEach(function (k) { g = g[k] = g[k] || {}; }); g[p[p.length - 1]] = x.type === "checkbox" ? x.checked : x.value.trim();
    });
    [].forEach.call(f.querySelectorAll("[data-hang]"), function (h) { if (!boQua(h)) dl[h.getAttribute("data-hang")].push(docHang(h)); });
    return dl;
  }
  /** Chi bộ đã đánh dấu không phát sinh thì không gửi các ô bên trong. */
  function boQua(x) { var t = x.closest("[data-than]"); return !!t && t.hidden; }
  function docHang(h) {
    var r = { ct: "chi_bo", dt: "dv", nd: [] };
    [].forEach.call(h.querySelectorAll("[name]"), function (x) { if (x.name !== "nd") r[x.name] = x.value.trim(); else if (x.checked) r.nd.push(x.value); });
    return r;
  }
  function tinhTong() {
    var f = main.querySelector("form[data-gui=baoCao]"); if (!f) return;
    var v = function (ten) { var x = f.elements[ten]; return x ? Number(x.value) || 0 : 0; };
    [].forEach.call(f.querySelectorAll(".chi-tiet"), function (d) { tinhChiTiet(d, v); });
    [].forEach.call(f.querySelectorAll("[data-nct]"), function (d) { d.hidden = !v(d.dataset.nct + ".nct"); d.querySelector("textarea").disabled = d.hidden || f.kps.checked || boQua(d); });
    if ($("m-loi")) { var oLoi = [].slice.call(f.querySelectorAll("#m-loi textarea")); f.querySelector('[data-tom="m-loi"]').textContent = "Đã ghi " + oLoi.filter(function (x) { return x.value.trim(); }).length + "/" + oLoi.length + " ô"; }
    tinhChiBo(f, v);
    if (!$("m-tc")) return;
    var m = toi.mau[toi.donVi.loai], dm = toi.dm, tatCa = 0;
    var cong = function (nhom, ct, ds) { return Object.keys(ds).reduce(function (s, k) { return s + v([nhom, ct, k].join(".")); }, 0); };
    m.donThu.forEach(function (c) {
      var t = cong("donThu", c, dm.donLoai), gan = { tong: t, thieu: t - v("donThu." + c + ".du"), conlai: t - cong("donThu", c, dm.donXuLy) }; tatCa += t;
      Object.keys(gan).forEach(function (k) { f.querySelector('[data-cong="' + c + "." + k + '"]').textContent = gan[k]; });
    });
    var tom = function (id, n, dv) { var x = f.querySelector('[data-tom="' + id + '"]'); if (x) x.textContent = n ? n + " " + dv : "Không phát sinh"; };
    var luot = function (k) { return [].reduce.call(f.querySelectorAll('[data-ds="' + k + '"] [name=sl]'), function (s, x) { return s + (Number(x.value) || 0); }, 0); };
    tom("m-don", tatCa, "đơn"); tom("m-tc", luot("toCao"), "lượt"); tom("m-kl", luot("kyLuat"), "lượt");
    tom("m-kn", m.khieuNai.reduce(function (s, c) { return s + cong("khieuNai", c, dm.khieuNai); }, 0), "lượt");
  }
  /** Hiện phần chi tiết khi có đối tượng và nhắc phần còn thiếu. */
  function tinhChiTiet(d, v) {
    var g = d.dataset.goc, dt = d.dataset.dt, b = toi.dm.bieu[d.dataset.bieu], n = v(g + "." + dt), q = function (p, k) { return v([g, "ct", dt, p, k].join(".")); }, thieu = [];
    if (d.hidden && n) d.open = true;
    d.hidden = !n; if (!n) return;
    if (b.kq.tot) { var kq = q("kq", "tot") + q("kq", b.kq.han ? "han" : "chua"); if (kq !== n) thieu.push("kết quả mới ghi " + kq + "/" + n); }
    if (b.nd && Object.keys(b.nd).reduce(function (s, k) { return s + q("nd", k); }, 0) < (b.ndTheo ? q("kq", b.ndTheo) : n)) thieu.push("chưa ghi đủ nội dung");
    d.querySelector("[data-so]").textContent = n + " " + toi.dm.doiTuong[dt].toLowerCase();
    var du = d.querySelector("[data-du]"), chu = thieu.join(", "); du.textContent = chu ? chu.charAt(0).toUpperCase() + chu.slice(1) : "Đã ghi đủ";
    du.classList.toggle("con-thieu", !!chu);
  }
  function guiMau(b, nhap) {
    var f = main.querySelector("form"), p = f.querySelector(".loi"); if (p) p.remove();
    try { chanTen(f); } catch (e) { hienLoi(f, e); return Promise.resolve(); }
    return cho(b, goi("guiBaoCao", { ky: ky, duLieu: docMau(), nhap: nhap })).then(function () {
      nhapDo = false; bao(nhap ? "Đã lưu nháp." : "Đã gửi báo cáo tháng " + thang(ky) + "."); return veNhap();
    }).catch(function (e) { if (toi) hienLoi(f, e); });
  }

  /* ---------- Xem một báo cáo ---------- */
  function xemBaoCao(dl, loai) {
    var dm = toi.dm, m = toi.mau[loai], ra = [], ten = dm.cot, cot = Object.keys(ten), nhieu = m.toCao.length > 1;
    if (dl.khongPhatSinh) ra.push("<p>Trong kỳ không phát sinh số liệu.</p>");
    var dong = [];
    m.khoi.forEach(function (k) { k[2].forEach(function (h) { var v = ((dl.bang || {})[k[0]] || {})[h[0]] || {}; if (v.cuoc) dong.push("<tr><th>" + (m.khoi.length > 1 ? esc(k[1]) + ": " : "") + esc(h[1]) + "</th>" + cot.map(function (c) { return "<td>" + (v[c] == null ? "–" : v[c]) + "</td>"; }).join("") + "</tr>"); }); });
    if (dong.length) ra.push('<div class="phan"><h3>Kiểm tra, giám sát</h3>' + khung('<table class="so"><thead><tr><th class="trai">Nhiệm vụ</th>' + cot.map(function (c) { return "<th>" + ten[c] + "</th>"; }).join("") + "</tr></thead><tbody>" + dong.join("") + "</tbody></table>") + "</div>");
    var ct = [], noi = function (r) { return tenNoi(r, dl); }; tachKhoi(dl, loai).forEach(function (t) { moiChiTiet(t.dl, loai, function (k, h, dt, b, v, n) {
      var liet = function (p) { return Object.keys(b[p] || {}).filter(function (c) { return v[p][c]; }).map(function (c) { return "<li>" + esc(b[p][c]) + ": <b>" + v[p][c] + "</b></li>"; }).join(""); };
      ct.push("<tr><th>" + (m.khoi.length > 1 ? esc(t.ten) + ": " : "") + esc(h[1]) + "<br>" + n + " " + dm.doiTuong[dt].toLowerCase() + '</th><td class="trai"><ul>' + liet("kq") + liet("them") + '</ul></td><td class="trai"><ul>' + liet("nd") + "</ul></td></tr>");
    }); });
    var ngoai = dsNgoai(dl, loai);
    if (ngoai.length) ra.push(bangLiet("Cuộc ngoài chương trình năm", ["Nơi thực hiện", "Nhiệm vụ", "Số cuộc", "Nội dung, đối tượng"], ngoai));
    if (dl.cb && !dl.khongPhatSinh) ra.push('<div class="phan"><h3>Số liệu từng chi bộ trực thuộc</h3>' + khung(bangCb([{ ten: "", cb: soTungCb(dl) }])) + "</div>");
    if (ct.length) ra.push('<div class="phan"><h3>Kết quả, nội dung kiểm tra, giám sát</h3>' + khung('<table class="so chi-tiet-xem"><thead><tr><th class="trai">Nhiệm vụ</th><th class="trai">Kết quả</th><th class="trai">Nội dung</th></tr></thead><tbody>' + ct.join("") + "</tbody></table>") + "</div>");
    if ((dl.toCao || []).length) ra.push(bangLiet("Giải quyết tố cáo", (nhieu ? ["Nơi giải quyết", "Đối tượng"] : []).concat(["Nội dung tố cáo", "Kết luận", "Kết quả xử lý", "Số lượt"]), dl.toCao.map(function (r) { return (nhieu ? [noi(r), dm.doiTuong[r.dt]] : []).concat([tenNoiDung("toCao", r), dm.ketLuan[r.kl], dm.xuLy[r.xl], r.sl]); })));
    var don = m.donThu.filter(function (c) { return tongDon((dl.donThu || {})[c]); });
    if (don.length) ra.push(bangDon(don.map(function (c) { return [dm.chuThe[c], dl.donThu[c]]; })));
    var kn = m.khieuNai.filter(function (c) { var g = (dl.khieuNai || {})[c] || {}; return Object.keys(g).some(function (k) { return g[k]; }); });
    if (kn.length) ra.push(bangLiet("Giải quyết khiếu nại kỷ luật đảng", ["Nơi giải quyết"].concat(giaTri(dm.khieuNai)), kn.map(function (c) { return [dm.chuThe[c]].concat(Object.keys(dm.khieuNai).map(function (k) { return dl.khieuNai[c][k]; })); })));
    if ((dl.kyLuat || []).length) ra.push(bangLiet("Thi hành kỷ luật đảng", (nhieu ? ["Nơi quyết định", "Đối tượng"] : []).concat(["Hình thức", "Nội dung vi phạm", "Hành chính", "Hình sự", "Số lượt", "Cấp ủy viên"]), dl.kyLuat.map(function (r) { return (nhieu ? [noi(r), dm.doiTuong[r.dt]] : []).concat([dm.hinhThuc[r.ht], tenNoiDung("kyLuat", r), dm.hanhChinh[r.hc], dm.hinhSu[r.hs], r.sl, r.cuv]); })));
    Object.keys(toi.chu).forEach(function (k) { if ((dl.chu || {})[k]) ra.push('<div class="phan"><h3>' + toi.chu[k] + '</h3><p style="white-space:pre-line">' + esc(dl.chu[k]) + "</p></div>"); });
    (m.phanLoi || []).forEach(function (x) { var s = (dl.phanLoi || {})[x[0]]; if (s) ra.push('<div class="phan"><h3>' + esc(x[1]) + '</h3><p style="white-space:pre-line">' + esc(s) + "</p></div>"); });
    return ra.join("");
  }
  /** Các cuộc ngoài chương trình của một báo cáo: [nơi thực hiện, nhiệm vụ, số cuộc, nội dung]. Số cộng nhiều tháng thì nội dung xem ở mục Chương trình năm. */
  function dsNgoai(dl, loai) {
    var ra = []; tachKhoi(dl, loai).forEach(function (t) { t.k[2].forEach(function (h) { var v = (t.dl.bang[t.k[0]] || {})[h[0]] || {}; if (v.nct) ra.push([t.ten, h[1], v.nct, v.nctGhi || "Xem ở mục Chương trình năm"]); }); }); return ra;
  }
  /** Tên nơi giải quyết, quyết định; chi bộ của đảng ủy thì ghi đúng tên chi bộ. */
  function tenNoi(r, dl) { return r.cb && dl.cb && dl.cb[r.cb] ? dl.cb[r.cb].ten : toi.dm.chuThe[r.ct]; }
  /** Tách một báo cáo theo nơi thực hiện: mỗi khối một phần, riêng các chi bộ của đảng ủy thì mỗi chi bộ một phần. */
  function tachKhoi(dl, loai) {
    var ra = [];
    toi.mau[loai].khoi.forEach(function (k) {
      var them = function (ten, bang) { var b = {}; b[k[0]] = bang || {}; ra.push({ k: k, ten: ten, dl: { bang: b } }); };
      if (k[0] === "chi_bo" && dl.cb) { Object.keys(dl.cb).forEach(function (ma) { them(dl.cb[ma].ten, dl.cb[ma].bang); }); them(k[1], dl.cbGop); }
      else them(k[1], (dl.bang || {})[k[0]]);
    });
    return ra;
  }
  /** Số của từng chi bộ: { mã: { ten, n: [6 số] } }; mã rỗng là số ghi chung của báo cáo cũ. */
  function soTungCb(dl) {
    var ra = {}, tinh = function (ma, ten, bang) {
      var b = { duLieu: { bang: { chi_bo: bang || {} } } }, kt = congO(lay(b, "chi_bo", "kt")), gs = congO(lay(b, "chi_bo", "gs")), luot = function (nhom) { return (dl[nhom] || []).reduce(function (s, r) { return s + (r.ct === "chi_bo" && (r.cb || "") === ma ? r.sl : 0); }, 0); };
      ra[ma] = { ten: ten, n: [kt.cuoc, kt.dv, gs.cuoc, gs.dv, luot("toCao"), luot("kyLuat")] };
    };
    Object.keys(dl.cb || {}).forEach(function (ma) { tinh(ma, dl.cb[ma].ten, dl.cb[ma].bang); });
    tinh("", "Số ghi chung, không rõ chi bộ", dl.cb ? dl.cbGop : (dl.bang || {}).chi_bo);
    if (!ra[""].n.some(Boolean)) delete ra[""];
    return ra;
  }
  /** ds: [{ ten: tên đảng ủy, cb: kết quả soTungCb }]. Tên đảng ủy rỗng thì không có dòng nhóm. */
  function bangCb(ds) {
    var tong = [0, 0, 0, 0, 0, 0], o6 = function (n) { return n.map(function (x) { return "<td>" + x + "</td>"; }).join(""); };
    var than = ds.map(function (d) {
      var t = [0, 0, 0, 0, 0, 0], con = Object.keys(d.cb).map(function (ma) { d.cb[ma].n.forEach(function (x, i) { t[i] += x; tong[i] += x; }); return "<tr><th>" + esc(d.cb[ma].ten) + "</th>" + o6(d.cb[ma].n) + "</tr>"; }).join("");
      return (d.ten ? '<tr class="cong"><th>Các chi bộ thuộc ' + esc(d.ten) + "</th>" + o6(t) + "</tr>" : "") + con;
    }).join("");
    return '<table class="so"><thead><tr><th rowspan="2" class="trai">Chi bộ</th><th colspan="2">Kiểm tra</th><th colspan="2">Giám sát chuyên đề</th><th rowspan="2">Lượt giải quyết tố cáo</th><th rowspan="2">Lượt kỷ luật</th></tr><tr>' + "xx".split("").map(function () { return "<th>Số cuộc</th><th>Đảng viên</th>"; }).join("") + "</tr></thead><tbody>" + than + '</tbody><tfoot><tr><th class="trai">Tổng các chi bộ</th>' + o6(tong) + "</tr></tfoot></table>";
  }
  function tenNoiDung(nhom, r) { var nd = toi.dm.bieu[bieuVu(nhom, r.ct, r.dt)].nd; return (r.nd || []).map(function (k) { return nd[k]; }).join("; "); }
  /** Duyệt từng phần chi tiết đã ghi: khối, nhiệm vụ, đối tượng, biểu, số liệu, số đối tượng. */
  function moiChiTiet(dl, loai, f) {
    toi.mau[loai].khoi.forEach(function (k) { k[2].forEach(function (h) { var o = ((dl.bang || {})[k[0]] || {})[h[0]] || {}; Object.keys(h[3]).forEach(function (dt) { if (o[dt] && o.ct && o.ct[dt]) f(k, h, dt, toi.dm.bieu[h[3][dt]], o.ct[dt], o[dt], h[3][dt]); }); }); });
  }
  function giaTri(x) { return Object.keys(x).map(function (k) { return x[k]; }); }
  function bangLiet(ten, cot, dong) {
    return '<div class="phan"><h3>' + ten + "</h3>" + khung('<table class="so"><thead><tr>' + cot.map(function (c) { return "<th>" + c + "</th>"; }).join("") + "</tr></thead><tbody>" + dong.map(function (d) { return "<tr>" + d.map(function (x) { return "<td" + (typeof x === "number" ? "" : ' class="trai"') + ">" + esc(String(x == null ? "" : x)) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>") + "</div>";
  }
  function tongDon(g) { return g ? Object.keys(toi.dm.donLoai).reduce(function (s, k) { return s + (g[k] || 0); }, 0) : 0; }
  function bangDon(ds) {
    var dm = toi.dm, a = Object.keys(dm.donLoai), b = Object.keys(dm.donXuLy);
    return '<div class="phan"><h3>Tiếp nhận, xử lý đơn thư</h3>' + khung('<table class="so"><thead><tr><th rowspan="2" class="trai">Nơi nhận</th><th rowspan="2">Tổng số đơn</th><th colspan="' + a.length + '">Phân loại</th><th colspan="2">Điều kiện xử lý</th><th colspan="' + b.length + '">Kết quả xử lý</th></tr><tr>' +
      a.map(function (k) { return "<th>" + dm.donLoai[k] + "</th>"; }).join("") + "<th>Đủ</th><th>Không đủ</th>" + b.map(function (k) { return "<th>" + dm.donXuLy[k] + "</th>"; }).join("") + "</tr></thead><tbody>" + ds.map(function (d) {
        var g = d[1], t = tongDon(g), td = function (k) { return "<td>" + (g[k] || 0) + "</td>"; };
        return "<tr><th>" + esc(d[0]) + '</th><td class="cong">' + t + "</td>" + a.map(td).join("") + td("du") + "<td>" + (t - (g.du || 0)) + "</td>" + b.map(td).join("") + "</tr>";
      }).join("") + "</tbody></table>") + "</div>";
  }

  /* ---------- Báo cáo quý I, 6 tháng, 9 tháng, năm ---------- */
  var kyDon = "", kyTh = "", xemKy = null, TEN_KY = { q1: "Quý I năm ", t6: "6 tháng đầu năm ", t9: "9 tháng đầu năm ", nam: "Năm " }, SO_THANG = { q1: 3, t6: 6, t9: 9, nam: 12 };
  /** Năm báo cáo bắt đầu 15/11 năm trước: từ báo cáo tháng 12 đến báo cáo tháng 11. */
  function namBaoCao() { var d = new Date(), m = d.getMonth() + 1; return d.getFullYear() + (m === 12 || (m === 11 && d.getDate() >= 15) ? 1 : 0); }
  function dsKyDon() { var ra = {}, n = namBaoCao(); [n, n - 1].forEach(function (y) { if (y >= 2027) Object.keys(TEN_KY).forEach(function (k) { ra[y + "-" + k] = TEN_KY[k] + y; }); }); return ra; }
  function kyDonNay() { var d = new Date(), n = namBaoCao(), m = d.getMonth() + 1 + (d.getDate() >= 15 ? 1 : 0), i = m % 12 + 1; return n + "-" + (i <= 3 ? "q1" : i <= 6 ? "t6" : i <= 9 ? "t9" : "nam"); }
  function khoangKy(ma) { var y = +ma.slice(0, 4), a = (y - 1) + "-12", s = SO_THANG[ma.slice(5)], b = y + "-" + ("0" + (s - 1)).slice(-2), nay = Object.keys(dsKy())[0]; return [a, b > nay ? nay : b]; }
  function veKy() {
    kyDon = kyDon || kyDonNay();
    return goi("dsKy", { ky: kyDon }).then(function (x) {
      xemKy = x;
      var k = x.ky, dau = '<section class="panel"><div class="loc">' + o("Kỳ báo cáo", '<select data-doi="kyDon">' + chon(dsKyDon(), kyDon) + "</select>") + '</div><p class="muted">Số liệu từ ' + k.tu + " đến " + k.den + ", tự cộng từ báo cáo các tháng đã được UBKT tiếp nhận. Đủ " + k.thang.length + " tháng thì tải được bản Word.</p>";
      if (toi.vaiTro === "don_vi") return veKyDonVi(x.dong[0], k, dau);
      if (!x.dong.length) { main.innerHTML = dau + '<p class="empty">Đồng chí chưa được giao phụ trách tổng hợp báo cáo.</p></section>'; return; }
      main.innerHTML = dau + khung('<table class="so"><thead><tr><th class="trai">Đơn vị</th><th>Đã tiếp nhận</th><th class="trai">Tháng còn thiếu</th><th>Phần lời</th><th></th></tr></thead><tbody>' + nhomDonVi(x.dong, 5, function (d) {
        var thieu = k.thang.filter(function (t) { return d.thang[t] !== "da_nhan"; });
        return "<tr><th>" + esc(d.ten) + "</th><td>" + (k.thang.length - thieu.length) + "/" + k.thang.length + '</td><td class="trai">' + (thieu.length ? thieu.map(thang).join(", ") : "Đủ") + "</td><td>" + (Object.keys(d.loi).length || "Chưa ghi") + (Object.keys(d.loi).length ? "/" + toi.mau[d.loai].phanKy.length + " ô" : "") + '</td><td><div class="viec">' +
          nut("xemKy", "Xem", "line nho", 'data-ma="' + esc(d.donVi) + '"') + (d.du ? nut("wordKy", "Tải Word", "line nho", 'data-ma="' + esc(d.donVi) + '"') : "") + "</div></td></tr>";
      }) + "</tbody></table>") + "</section>";
    });
  }
  function veKyDonVi(d, k, dau) {
    var m = toi.mau[d.loai].phanKy, coGoi = m.some(function (x) { return d.goiY[x[0]] && !d.loi[x[0]]; });
    main.innerHTML = dau + '<div class="thang-ky">' + k.thang.map(function (t) { return "<span>" + thang(t) + " " + nhan(d.thang[t]) + "</span>"; }).join("") + "</div>" +
      (d.du ? "" : '<p class="warn">Chưa đủ các tháng nên chưa tải được bản Word. Phần lời vẫn ghi và lưu trước được.</p>') + '</section><section class="panel"><h2>Số liệu đã cộng</h2>' + (xemBaoCao(d.duLieu, d.loai) || '<p class="empty">Chưa có số liệu được tiếp nhận.</p>') + "</section>" +
      '<form class="panel" data-gui="loiKy"><h2>Phần lời báo cáo</h2><p class="muted">Số liệu tự điền vào bản Word. Đơn vị ghi phần nhận xét, đánh giá; ô trống sẽ để dòng chấm.' + (d.luc ? " Đã lưu lúc " + gio(d.luc) + "." : "") + "</p>" + (coGoi ? '<div class="nut">' + nut("chepThang", "Chép lời các tháng vào ô trống", "line nho") + "</div>" : "") +
      '<div class="luoi">' + m.map(function (x) { return o(x[1], '<textarea name="' + x[0] + '" maxlength="1500">' + esc(d.loi[x[0]] || "") + "</textarea>"); }).join("") + "</div>" +
      '<p class="warn">Không ghi tên đảng viên, người phản ánh, khiếu nại, tố cáo, nội dung vụ việc hoặc nội dung mật. Có tên người thì hệ thống không cho gửi, không cho lưu.</p><div class="nut"><button class="btn red">Lưu phần lời</button>' + (d.du ? nut("wordKy", "Lưu và tải báo cáo Word", "line", 'data-ma="' + esc(d.donVi) + '"') : "") + "</div></form>"; soatTen(main.querySelector("form[data-gui=loiKy]"));
  }
  function luuLoiKy(f) { try { chanTen(f); } catch (e) { return Promise.reject(e); } var l = {}; [].forEach.call(f.querySelectorAll("textarea"), function (x) { l[x.name] = x.value; }); return goi("luuLoiKy", { ky: kyDon, loi: l }).then(function () { nhapDo = false; }); }
  function wordKy(b) {
    var f = main.querySelector("form[data-gui=loiKy]"), ky2 = kyDon;
    cho(b, (f ? luuLoiKy(f) : Promise.resolve()).then(function () { return goi("taiWordKy", { ky: ky2, donVi: b.dataset.ma }); })).then(function (v) { WORD.tai(v); bao("Đã tải bản Word. Đơn vị rà soát, điền chỗ trống, ký và gửi kèm biểu số liệu theo quy định."); }).catch(function (e) { if (toi) hienLoi(hop.open ? hop : f || main.firstChild, e); });
  }
  /** Chỉ điền ô đang trống, không ghi đè phần đơn vị đã viết. */
  function chepThang() {
    var n = 0, dai = 0, g = xemKy.dong[0].goiY; [].forEach.call(main.querySelectorAll("form[data-gui=loiKy] textarea"), function (x) { if (!x.value.trim() && g[x.name]) { x.value = g[x.name].slice(0, 1500); n++; if (g[x.name].length > 1500) dai++; } });
    if (n) nhapDo = true; soatTen(main.querySelector("form[data-gui=loiKy]")); bao("Đã chép vào " + n + " ô. " + (dai ? dai + " ô dài quá nên bị cắt bớt. " : "") + "Rà soát, viết gọn lại rồi lưu.");
  }

  /* ---------- UBKT: tiến độ, tổng hợp ---------- */
  var xem = null, tu = "", den = "";
  function taiDs(a, b) { return goi("dsBaoCao", { tu: a, den: b }).then(function (x) { x.donVi.sort(function (p, q) { return p.thuTu - q.thuTu; }); xem = x; }); }
  function nhomDonVi(ds, cot, f) {
    return Object.keys(toi.dm.loai).map(function (l) { var x = ds.filter(function (d) { return d.loai === l; }); return x.length ? '<tr class="nhom"><td colspan="' + cot + '">' + toi.dm.loai[l] + " (" + x.length + ")</td></tr>" + x.map(f).join("") : ""; }).join("");
  }
  /** Ủy viên không được giao tổng hợp thì không có số liệu để xem. */
  function chuaGiao() { if (xem.donVi.length) return false; main.innerHTML = '<section class="panel"><p class="empty">Đồng chí chưa được giao phụ trách tổng hợp báo cáo. Quản trị giao ở mục Đơn vị báo cáo.</p></section>'; return true; }
  function veTienDo() {
    ky = ky || kyNay();
    return taiDs(ky, ky).then(function () {
      if (chuaGiao()) return;
      var cua = {}, dv, dm = toi.dm; xem.baoCao.forEach(function (b) { cua[b.donVi] = b; });
      dv = xem.donVi.filter(function (d) { return d.hoatDong || cua[d.ma]; });
      var phai = dv.filter(function (d) { return d.batBuoc && d.hoatDong; }), dem = function (t) { return phai.filter(function (d) { return (cua[d.ma] ? cua[d.ma].trangThai : "chua") === t; }).length; };
      var cot = Object.keys(dm.theoDoi), tong = {}, tinh = function (b) { return b && (b.trangThai === "da_gui" || b.trangThai === "da_nhan"); }; cot.forEach(function (k) { tong[k] = 0; });
      dv.forEach(function (d) { if (tinh(cua[d.ma])) cot.forEach(function (k) { tong[k] += cua[d.ma].so[k]; }); });
      main.innerHTML = cauCanhBao() + '<section class="panel khong-in"><div class="loc">' + o("Tháng báo cáo", '<select data-doi="kyXem">' + chon(dsKy(), ky) + "</select>") + nut("in", "In bảng") + nut("xuatTheoDoi", "Tải bảng Excel") + nut("guiBang", "Nhắc người phụ trách xem bảng", "red") + "</div>" +
        '<p class="muted">Phụ trách tổng hợp: ' + esc(xem.phuTrach || "chưa giao") + ". " + (xem.nhanThu ? "Mỗi khi đơn vị gửi báo cáo, người phụ trách nhận thư báo tên đơn vị, kỳ báo cáo và địa chỉ đăng nhập để xem; thư không kèm số liệu." : "Người phụ trách chưa có email nên chưa nhận được thư.") + "</p></section>" +
        '<section class="panel"><h2>Bảng theo dõi, tổng hợp báo cáo tháng ' + thang(ky) + '</h2><p class="muted">Số liệu từ ' + mocKy(ky) + ". Dòng tổng chỉ cộng báo cáo đã gửi, đã tiếp nhận. Số của đảng ủy, UBKT đảng ủy và các chi bộ trực thuộc đảng ủy để ở ba dòng riêng.</p>" +
        '<div class="dem"><div><b>' + dem("da_gui") + "</b>Chờ tiếp nhận</div><div><b>" + dem("da_nhan") + "</b>Đã tiếp nhận</div><div><b>" + dem("tra_lai") + "</b>Trả lại để sửa</div><div><b>" + dem("chua") + "</b>Chưa gửi, trên " + phai.length + " đơn vị</div></div>" +
        (dv.length ? khung('<table class="so theo-doi"><thead><tr><th rowspan="2" class="trai">Đơn vị</th><th rowspan="2" class="trai">Tình trạng</th><th colspan="3">Kiểm tra</th><th colspan="3">Giám sát chuyên đề</th>' + cot.slice(6).map(function (k) { return '<th rowspan="2">' + dm.theoDoi[k] + "</th>"; }).join("") + '<th rowspan="2" class="khong-in">Báo cáo</th></tr><tr>' +
          "xx".split("").map(function () { return "<th>Số cuộc</th><th>Tổ chức đảng</th><th>Đảng viên</th>"; }).join("") + "</tr></thead><tbody>" + nhomDonVi(dv, cot.length + 3, function (d) {
            var b = cua[d.ma], ba = tinh(b) && b.soCt, soDong = function (s) { return cot.map(function (k) { return "<td>" + (s ? s[k] : "") + "</td>"; }).join(""); };
            return "<tr><th>" + esc(d.ten) + '</th><td class="trai">' + (b || d.batBuoc ? nhan(b ? b.trangThai : "chua") : '<span class="muted">Khi có phát sinh</span>') + (b ? "<small>" + gio(b.luc) + "</small>" : "") + "</td>" + soDong(ba ? ba.cap_uy : tinh(b) ? b.so : null) +
              '<td class="khong-in">' + (b ? nut("xemBC", "Xem", "line nho", 'data-khoa="' + esc(b.khoa) + '"') : "") + "</td></tr>" +
              (ba ? [["UBKT " + d.ten, "ubkt"], ["Các chi bộ thuộc " + d.ten, "chi_bo"]].map(function (x) { return '<tr class="con"><th>' + esc(x[0]) + '</th><td class="trai"></td>' + soDong(ba[x[1]]) + '<td class="khong-in"></td></tr>'; }).join("") : "");
          }) + '</tbody><tfoot><tr><th class="trai" colspan="2">Tổng cộng</th>' + cot.map(function (k) { return "<td>" + tong[k] + "</td>"; }).join("") + '<td class="khong-in"></td></tr></tfoot></table>') : "") +
        '<div class="nut khong-in">' + nut("chepChuaGui", "Chép danh sách chưa gửi") + "</div></section>";
    });
  }
  function hopBaoCao(b) {
    var d = xem.donVi.filter(function (x) { return x.ma === b.donVi; })[0];
    moHop('<h2 id="hop-h">' + esc(d.ten) + "</h2><p>Báo cáo tháng " + thang(b.ky) + ", gửi lúc " + gio(b.luc) + " " + nhan(b.trangThai) + "</p>" + (b.lyDo ? '<p class="warn">Lý do trả lại: ' + esc(b.lyDo) + "</p>" : "") + xemBaoCao(b.duLieu, d.loai) +
      '<div class="khong-in">' + (b.trangThai === "tra_lai" ? "" : '<div class="luoi">' + o("Lý do nếu trả lại", '<input id="ly-do" maxlength="500">') + "</div>") + '<div class="nut">' +
      (b.trangThai === "da_gui" ? nut("tiepNhan", "Tiếp nhận", "red", 'data-khoa="' + esc(b.khoa) + '"') : "") + (b.trangThai === "tra_lai" ? "" : nut("traLai", "Trả lại để sửa", "line", 'data-khoa="' + esc(b.khoa) + '"')) + nutWord(b, d.loai) + nut("in", "In") + nut("dong", "Đóng") + "</div></div>", true);
  }
  function xuLy(b, cach) {
    var bc = xem.baoCao.filter(function (x) { return x.khoa === b.dataset.khoa; })[0];
    cho(b, goi("xuLyBaoCao", { khoaBC: bc.khoa, luc: bc.luc, cach: cach, lyDo: $("ly-do") ? $("ly-do").value : "" })).then(function () { dongHop(); bao(cach === "tiep_nhan" ? "Đã tiếp nhận báo cáo." : "Đã trả lại báo cáo."); return veTienDo(); }).catch(function (e) { if (toi) hienLoi(hop.open ? hop : main, e); });
  }
  function congO(ds) { var t = { cuoc: 0, tcd: 0, dv: 0, cuv: 0 }; ds.forEach(function (x) { Object.keys(t).forEach(function (k) { t[k] += x[k] || 0; }); }); return t; }
  /** Lấy các dòng số của một khối; loai: "kt" cộng mọi loại kiểm tra, "gs" là giám sát. */
  function lay(b, khoi, loai) { var g = (b.duLieu.bang || {})[khoi] || {}; return Object.keys(g).filter(function (k) { return k.indexOf(loai) === 0; }).map(function (k) { return g[k]; }); }
  function wordTongHop(b, phan) {
    cho(b, goi("taiWordTongHop", { ky: kyTh, tu: tu, den: den, phan: phan })).then(function (x) { WORD.tai(x.vb); bao("Đã tải bản Word từ " + x.nhan + "/" + x.phai + " báo cáo đã tiếp nhận." + (x.du ? "" : " Số liệu chưa đủ, xem danh sách đơn vị còn thiếu trong bản Word.")); }).catch(function (e) { if (toi) hienLoi(main.firstChild, e); });
  }
  function veTongHop() {
    den = den || kyNay(); tu = tu || den;
    if (kyTh) { var kh = khoangKy(kyTh); tu = kh[0]; den = kh[1]; }
    if (tu > den) { var t = tu; tu = den; den = t; }
    return taiDs(tu, den).then(function () {
      if (chuaGiao()) return;
      var dm = toi.dm, loaiCua = {}, bc, C4 = ["cuoc", "tcd", "dv", "cuv"], h = [];
      xem.donVi.forEach(function (d) { loaiCua[d.ma] = d; });
      bc = xem.baoCao.filter(function (b) { return b.trangThai === "da_gui" || b.trangThai === "da_nhan"; });
      var phai = xem.donVi.filter(function (d) { return d.batBuoc && d.hoatDong; }), so = function (v) { return C4.map(function (c) { return "<td>" + v[c] + "</td>"; }).join(""); };
      var dau2 = function (ten) { return '<thead><tr><th rowspan="2" class="trai">' + ten + '</th><th colspan="4">Kiểm tra</th><th colspan="4">Giám sát chuyên đề</th></tr><tr>' + "xx".split("").map(function () { return C4.map(function (c) { return "<th>" + dm.cot[c] + "</th>"; }).join(""); }).join("") + "</tr></thead>"; };
      // Theo chủ thể
      var ct = [["Đảng ủy trực thuộc", "dang_uy", "cap_uy"], ["UBKT đảng ủy trực thuộc", "dang_uy", "ubkt"], ["Chi bộ thuộc đảng ủy trực thuộc", "dang_uy", "chi_bo"], ["Chi bộ trực thuộc Đảng ủy xã", "chi_bo", "chi_bo"], ["Cơ quan tham mưu", "co_quan", "co_quan"]], tk = [], tg = [];
      var dongCt = ct.map(function (x) {
        var kt = [], gs = []; bc.forEach(function (b) { if (loaiCua[b.donVi].loai === x[1]) { kt = kt.concat(lay(b, x[2], "kt")); gs = gs.concat(lay(b, x[2], "gs")); } });
        tk = tk.concat(kt); tg = tg.concat(gs); return "<tr><th>" + x[0] + "</th>" + so(congO(kt)) + so(congO(gs)) + "</tr>";
      }).join("");
      h.push('<div class="phan"><h3>1. Kiểm tra, giám sát theo chủ thể</h3>' + khung('<table class="so">' + dau2("Chủ thể") + "<tbody>" + dongCt + "</tbody><tfoot><tr><th class=\"trai\">Tổng cộng</th>" + so(congO(tk)) + so(congO(tg)) + "</tr></tfoot></table>") + "</div>");
      // Theo nhiệm vụ
      var nv = {}; bc.forEach(function (b) { toi.mau[loaiCua[b.donVi].loai].khoi.forEach(function (k) { k[2].forEach(function (r) { (nv[r[0]] = nv[r[0]] || [r[1], []])[1].push((b.duLieu.bang[k[0]] || {})[r[0]] || {}); }); }); });
      h.push(bangLiet("2. Kết quả theo nhiệm vụ", ["Nhiệm vụ"].concat(giaTri(dm.cot)), ["ktch", "ktdh", "ktnv", "ktkl", "kttc", "ktdp", "gs"].filter(function (k) { return nv[k]; }).map(function (k) { var c = congO(nv[k][1]); return [nv[k][0]].concat(giaTri(c)); })));
      // Theo từng biểu, xếp như biểu mẫu để chép sang phần mềm thống kê
      var bieu = {}, noi = ct.map(function (x) { return x[1] + "." + x[2]; });
      bc.forEach(function (b) {
        moiChiTiet(b.duLieu, loaiCua[b.donVi].loai, function (k, x, dt, q, v, n, ma) {
          var g = bieu[ma] = bieu[ma] || { ten: x[1], id: x[0], dt: dt, so: {} }, c = noi.indexOf(loaiCua[b.donVi].loai + "." + k[0]);
          var them = function (khoa, s) { var a = g.so[khoa] = g.so[khoa] || noi.map(function () { return 0; }); a[c] += s; };
          them("n", n); ["kq", "nd", "them"].forEach(function (p) { Object.keys(v[p] || {}).forEach(function (m) { them(p + "." + m, v[p][m]); }); });
        });
      });
      Object.keys(bieu).sort().forEach(function (ma) {
        var g = bieu[ma], b = dm.bieu[ma], cot = noi.map(function (x, i) { return i; }).filter(function (i) { return g.so.n[i]; });
        var hang = function (ten, khoa) { var a = g.so[khoa] || []; return "<tr><th>" + esc(ten) + "</th>" + cot.map(function (i) { return "<td>" + (a[i] || 0) + "</td>"; }).join("") + '<td class="cong">' + a.reduce(function (s, x) { return s + x; }, 0) + "</td></tr>"; };
        h.push('<div class="phan"><h3>' + b.ten + ". " + esc(g.ten) + ": " + dm.doiTuong[g.dt].toLowerCase() + "</h3>" + khung('<table class="so"><thead><tr><th class="trai">Chỉ tiêu</th>' + cot.map(function (i) { return "<th>" + ct[i][0] + "</th>"; }).join("") + "<th>Tổng</th></tr></thead><tbody>" + hang("Tổng số", "n") +
          ["kq", "nd", "them"].filter(function (p) { return b[p]; }).map(function (p) { return '<tr class="nhom"><td class="trai" colspan="' + (cot.length + 2) + '">' + tenPhan(b, p, g.id) + "</td></tr>" + Object.keys(b[p]).map(function (k) { return hang(b[p][k], p + "." + k); }).join(""); }).join("") + "</tbody></table>") + "</div>");
      });
      // Bảng nội dung của tố cáo, kỷ luật: mỗi biểu một bảng, dòng là nội dung, cột do nơi gọi đưa vào
      var bangVu = function (nhom, ten, cot) {
        var g = {}; bc.forEach(function (b) { (b.duLieu[nhom] || []).forEach(function (r) { var ma = bieuVu(nhom, r.ct, r.dt); (g[ma] = g[ma] || []).push(r); }); });
        Object.keys(g).sort().forEach(function (ma) {
          var nd = dm.bieu[ma].nd, hang = function (ten, loc) { return [ten].concat(cot.map(function (c) { return g[ma].reduce(function (s, r) { return s + (loc(r) && c[1](r) ? r.sl : 0); }, 0); })); };
          h.push(bangLiet(dm.bieu[ma].ten + ". " + ten + ": " + dm.doiTuong[g[ma][0].dt].toLowerCase() + (dm.bieuVu[nhom].ubkt[g[ma][0].dt] === ma ? " (UBKT)" : " (cấp ủy, chi bộ)"), ["Nội dung"].concat(cot.map(function (c) { return c[0]; })),
            [hang("Tổng số", function () { return true; })].concat(Object.keys(nd).map(function (k) { return hang(nd[k], function (r) { return (r.nd || []).indexOf(k) !== -1; }); }).filter(function (x) { return x[1]; }))));
        });
      }, tatCa = ["Số lượt", function () { return true; }], la = function (ten, ds) { return [ten, function (r) { return ds.indexOf(r.kl) !== -1; }]; };
      // Tố cáo, đơn thư, khiếu nại
      var gom = function (ten, khoa) { var g = {}; bc.forEach(function (b) { (b.duLieu[ten] || []).forEach(function (r) { var k = khoa(r); g[k] = (g[k] || 0) + r.sl; }); }); return Object.keys(g).sort().map(function (k) { return k.split("|").concat([g[k]]); }); };
      var tc = gom("toCao", function (r) { return [dm.chuThe[r.ct], dm.doiTuong[r.dt], dm.ketLuan[r.kl], dm.xuLy[r.xl]].join("|"); });
      h.push(tc.length ? bangLiet("3. Giải quyết tố cáo", ["Nơi giải quyết", "Đối tượng", "Kết luận", "Kết quả xử lý", "Số lượt"], tc) : khongCo("3. Giải quyết tố cáo"));
      if (tc.length) bangVu("toCao", "Nội dung, kết luận tố cáo", [tatCa, la(dm.ketLuan.rut, ["rut"]), la(dm.ketLuan.chua, ["chua"]), la(dm.ketLuan.sai, ["sai"]), la("Tố đúng và đúng một phần", ["dung_kd", "dung_vp", "dung_phai", "dung_da"]),
        la("Trong đó: có vi phạm chưa đến mức phải kỷ luật", ["dung_vp"]), la("Phải thi hành kỷ luật", ["dung_phai", "dung_da"]), la("Đã thi hành kỷ luật", ["dung_da"])]);
      var congDon = function (nhom, loai) { var g = {}; bc.forEach(function (b) { var x = b.duLieu[nhom] || {}; Object.keys(x).forEach(function (c) { if (loai && loai !== loaiCua[b.donVi].loai + "." + c) return; Object.keys(x[c]).forEach(function (k) { g[k] = (g[k] || 0) + x[c][k]; }); }); }); return g; };
      var don = [["Đảng ủy trực thuộc", congDon("donThu", "dang_uy.cap_uy")], ["UBKT đảng ủy trực thuộc", congDon("donThu", "dang_uy.ubkt")], ["Chi bộ trực thuộc Đảng ủy xã", congDon("donThu", "chi_bo.chi_bo")]].filter(function (x) { return tongDon(x[1]); });
      h.push(don.length ? bangDon(don.concat([["Tổng cộng", congDon("donThu")]])).replace("<h3>", "<h3>4. ") : khongCo("4. Tiếp nhận, xử lý đơn thư"));
      var kn = congDon("khieuNai"), coKn = Object.keys(kn).some(function (k) { return kn[k]; });
      h.push(coKn ? bangLiet("5. Giải quyết khiếu nại kỷ luật đảng", giaTri(dm.khieuNai), [Object.keys(dm.khieuNai).map(function (k) { return kn[k] || 0; })]) : khongCo("5. Giải quyết khiếu nại kỷ luật đảng"));
      // Kỷ luật: hình thức, rồi nội dung và xử lý kèm theo
      var kl = []; bc.forEach(function (b) { kl = kl.concat(b.duLieu.kyLuat || []); });
      if (kl.length) {
        var dem = function (loc) { return kl.filter(loc).reduce(function (s, r) { return s + r.sl; }, 0); }, ht = Object.keys(dm.hinhThuc);
        var hang = function (ten, loc) { return [ten, dem(loc)].concat(ht.map(function (k) { return dem(function (r) { return loc(r) && r.ht === k; }); })); }, dvl = function (r) { return r.dt === "dv"; }, tcl = function (r) { return r.dt === "tcd"; };
        var ds = [hang("Đảng viên", dvl), hang("Trong đó cấp ủy viên", dvl), hang("Tổ chức đảng", tcl)];
        ds[1] = ["Trong đó cấp ủy viên", kl.reduce(function (s, r) { return s + r.cuv; }, 0)].concat(ht.map(function (k) { return kl.reduce(function (s, r) { return s + (r.ht === k ? r.cuv : 0); }, 0); }));
        h.push(bangLiet("6. Thi hành kỷ luật đảng", ["Đối tượng", "Số lượt"].concat(giaTri(dm.hinhThuc)), ds));
        bangVu("kyLuat", "Nội dung vi phạm", [tatCa].concat(ht.map(function (k) { return [dm.hinhThuc[k], function (r) { return r.ht === k; }]; })));
        var kem = []; [["hc", dm.hanhChinh, "Hành chính"], ["hs", dm.hinhSu, "Hình sự"]].forEach(function (x) { Object.keys(x[1]).forEach(function (k) { var n = dem(function (r) { return r.dt === "dv" && r[x[0]] === k; }); if (n && k !== "khong") kem.push([x[2], x[1][k], n]); }); });
        h.push(kem.length ? bangLiet("Xử lý hành chính, hình sự kèm theo", ["Loại", "Kết quả", "Số lượt"], kem) : khongCo("Xử lý hành chính, hình sự kèm theo"));
      } else h.push(khongCo("6. Thi hành kỷ luật đảng"));
      // Từng đơn vị
      h.push('<div class="phan"><h3>7. Số liệu từng đơn vị</h3>' + khung('<table class="so">' + dau2("Đơn vị").replace('<th colspan="4">Kiểm tra', '<th rowspan="2">Số báo cáo</th><th colspan="4">Kiểm tra') + "<tbody>" + xem.donVi.filter(function (d) { return d.hoatDong || bc.some(function (b) { return b.donVi === d.ma; }); }).map(function (d) {
        var c = bc.filter(function (b) { return b.donVi === d.ma; }), v = function (l, ct) { var a = []; c.forEach(function (b) { Object.keys(b.duLieu.bang).forEach(function (k) { if (!ct || k === ct) a = a.concat(lay(b, k, l)); }); }); return congO(a); };
        // Đảng ủy trực thuộc: ba chủ thể ba dòng, không cộng lẫn
        return (d.loai === "dang_uy" ? [[d.ten, "cap_uy", c.length], ["UBKT " + d.ten, "ubkt", ""], ["Các chi bộ thuộc " + d.ten, "chi_bo", ""]] : [[d.ten, "", c.length]]).map(function (x) { return "<tr" + (x[2] === "" ? ' class="con"' : "") + "><th>" + esc(x[0]) + "</th><td>" + x[2] + "</td>" + so(v("kt", x[1])) + so(v("gs", x[1])) + "</tr>"; }).join("");
      }).join("") + "</tbody></table>") + "</div>");
      // Từng chi bộ của các đảng ủy trực thuộc, cộng các tháng trong kỳ
      var cacCb = xem.donVi.filter(function (d) { return d.loai === "dang_uy"; }).map(function (d) {
        var g = {}; bc.filter(function (b) { return b.donVi === d.ma; }).forEach(function (b) { var s = soTungCb(b.duLieu); Object.keys(s).forEach(function (ma) { var x = g[ma] = g[ma] || { n: [0, 0, 0, 0, 0, 0] }; x.ten = s[ma].ten; s[ma].n.forEach(function (n, i) { x.n[i] += n; }); }); });
        return { ten: d.ten, cb: g };
      }).filter(function (d) { return Object.keys(d.cb).length; });
      h.push(cacCb.length ? '<div class="phan"><h3>8. Số liệu từng chi bộ thuộc đảng ủy trực thuộc</h3>' + khung(bangCb(cacCb)) + "</div>" : khongCo("8. Số liệu từng chi bộ thuộc đảng ủy trực thuộc"));
      ["ketQua", "khoKhan", "deXuat"].forEach(function (k, i) {
        var y = bc.filter(function (b) { return b.duLieu.chu[k]; });
        if (y.length) h.push('<div class="phan"><h3>' + (9 + i) + ". " + toi.chu[k] + '</h3><ul class="y-kien">' + y.map(function (b) { return "<li><b>" + esc(loaiCua[b.donVi].ten) + (tu === den ? "" : " (" + thang(b.ky) + ")") + ":</b> " + esc(b.duLieu.chu[k]) + "</li>"; }).join("") + "</ul></div>");
      });
      var gui = {}; bc.forEach(function (b) { gui[b.donVi + b.ky] = 1; });
      var thieu = 0, soKy = (den.slice(0, 4) - tu.slice(0, 4)) * 12 + (den.slice(5) - tu.slice(5)) + 1; phai.forEach(function (d) { thieu += soKy - bc.filter(function (b) { return b.donVi === d.ma; }).length; });
      main.innerHTML = '<section class="panel khong-in"><div class="loc">' + o("Kỳ", '<select data-doi="kyTh">' + chon(dsKyDon(), kyTh, "Chọn theo tháng") + "</select>") + o("Từ tháng", '<select data-doi="tu">' + chon(dsKy(), tu) + "</select>") + o("Đến tháng", '<select data-doi="den">' + chon(dsKy(), den) + "</select>") + nut("in", "In tổng hợp") + nut("xuat", "Tải bảng Excel") + nut("wordTh", "Tải Word tổng hợp", "red") + nut("nhanXet", "Tải nhận xét của cơ sở") + '</div><p class="muted">Bản Word chỉ cộng báo cáo đã tiếp nhận; phần việc của cấp xã để trống cho UBKT ghi.</p></section>' +
        '<section class="panel"><h2>Tổng hợp kiểm tra, giám sát, kỷ luật đảng ' + (kyTh ? dsKyDon()[kyTh].charAt(0).toLowerCase() + dsKyDon()[kyTh].slice(1) + " (báo cáo tháng " + thang(tu) + " đến " + thang(den) + ")" : tu === den ? "tháng " + thang(tu) : "từ tháng " + thang(tu) + " đến tháng " + thang(den)) + '</h2><p class="muted">Gồm ' + bc.length + " báo cáo đã gửi" + (thieu > 0 ? ", còn thiếu " + thieu + " báo cáo nên số liệu chưa đủ" : ", đủ các đơn vị phải báo cáo") + ".</p>" + h.join("") + "</section>";
    });
  }
  function khongCo(ten) { return '<div class="phan"><h3>' + ten + "</h3><p>Không phát sinh.</p></div>"; }
  /* ---------- Xuất Excel ---------- */
  function lucXuat() { var d = new Date(), h = function (n) { return ("0" + n).slice(-2); }; return "Xuất lúc " + h(d.getHours()) + ":" + h(d.getMinutes()) + " ngày " + h(d.getDate()) + "/" + h(d.getMonth() + 1) + "/" + d.getFullYear(); }
  function xuatTheoDoi() {
    var t = new EXCEL.Trang("Theo dõi " + ky.split("-").reverse().join("-"), [42, 24].concat(giaTri(toi.dm.theoDoi).map(function (x, i) { return i < 6 ? 11 : 14; })));
    t.dauTrang("BẢNG THEO DÕI, TỔNG HỢP BÁO CÁO THÁNG " + thang(ky), "Số liệu từ " + mocKy(ky) + ". Dòng tổng chỉ cộng báo cáo đã gửi, đã tiếp nhận. " + lucXuat() + ".");
    var v = EXCEL.chepBang(t, main.querySelector(".theo-doi")); t.giu = v.hetDau; t.lap = [v.dau, v.hetDau];
    EXCEL.tai([t], "bang-theo-doi-" + ky);
  }
  function xuat() {
    var dm = toi.dm, K = EXCEL.K, dv = {}, tt = {}, kt = [], ct = [], tc = [], don = [], kn = [], kl = [], yk = [], nct = [];
    var kyChu = tu === den ? "Tháng " + thang(tu) : "Từ tháng " + thang(tu) + " đến tháng " + thang(den), phu = kyChu + ". " + lucXuat() + ".", so = function (x) { return x == null ? "" : x; };
    xem.donVi.forEach(function (x, i) { dv[x.ma] = x; tt[x.ma] = i; });
    xem.baoCao.filter(function (b) { return b.trangThai !== "tra_lai"; }).sort(function (a, b) { return a.ky === b.ky ? tt[a.donVi] - tt[b.donVi] : a.ky < b.ky ? -1 : 1; }).forEach(function (b) {
      var l = b.duLieu, loai = dv[b.donVi].loai, dau = [thang(b.ky), dv[b.donVi].ten];
      tachKhoi(l, loai).forEach(function (t) { var k = t.k; k[2].forEach(function (h) { var v = t.dl.bang[k[0]][h[0]] || {}; if (v.cuoc) kt.push(dau.concat([t.ten, h[1], v.cuoc, so(v.tcd), so(v.dv), so(v.cuv)])); });
      moiChiTiet(t.dl, loai, function (k, h, dt, q, v) { ["kq", "nd", "them"].forEach(function (p) { Object.keys(q[p] || {}).forEach(function (c) { if ((v[p] || {})[c]) ct.push(dau.concat([t.ten, h[1], dm.doiTuong[dt], tenPhan(q, p, h[0]), q[p][c], v[p][c], q.ten])); }); }); }); });
      dsNgoai(l, loai).forEach(function (r) { nct.push(dau.concat(r)); });
      (l.toCao || []).forEach(function (r) { tc.push(dau.concat([tenNoi(r, l), dm.doiTuong[r.dt], tenNoiDung("toCao", r), dm.ketLuan[r.kl], dm.xuLy[r.xl], r.sl])); });
      Object.keys(l.donThu || {}).forEach(function (c) { var d = l.donThu[c]; if (tongDon(d)) don.push(dau.concat([dm.chuThe[c], tongDon(d)], Object.keys(dm.donLoai).map(function (k) { return d[k] || 0; }), [d.du || 0], Object.keys(dm.donXuLy).map(function (k) { return d[k] || 0; }))); });
      Object.keys(l.khieuNai || {}).forEach(function (c) { var d = l.khieuNai[c], v = Object.keys(dm.khieuNai).map(function (k) { return d[k] || 0; }); if (v.some(Boolean)) kn.push(dau.concat([dm.chuThe[c]], v)); });
      (l.kyLuat || []).forEach(function (r) { kl.push(dau.concat([tenNoi(r, l), dm.doiTuong[r.dt], dm.hinhThuc[r.ht], tenNoiDung("kyLuat", r), r.dt === "dv" ? dm.hanhChinh[r.hc] : "", r.dt === "dv" ? dm.hinhSu[r.hs] : "", r.sl, r.cuv || 0])); });
      Object.keys(toi.chu).forEach(function (k) { if (l.chu && l.chu[k]) yk.push(dau.concat([toi.chu[k], l.chu[k]])); });
    });
    var trang = [], phan = [].slice.call(main.querySelectorAll(".phan")), laDv = function (p) { return /^[78]\. /.test(p.querySelector("h3").textContent); };
    // Trang đầu: các bảng tổng hợp như trên màn hình; phần tóm tắt bằng chữ nằm ở trang riêng
    var laBieu = function (p) { return /^Biểu /.test(p.querySelector("h3").textContent); }, xep = function (t, ds) {
      ds.forEach(function (p) {
        t.them([[p.querySelector("h3").textContent, K.muc]], 26); var b = p.querySelector("table");
        if (b) { var v = EXCEL.chepBang(t, b); while (t.rong.length < v.soCot) t.rong.push(15); } else t.them([["Không phát sinh.", K.phu]], 20);
        t.them([], 12);
      });
      t.giu = 3; trang.push(t);
    };
    var th = new EXCEL.Trang("Tổng hợp", [52].concat("x".repeat(9).split("").map(function () { return 15; })));
    th.dauTrang("TỔNG HỢP KIỂM TRA, GIÁM SÁT, KỶ LUẬT ĐẢNG", main.querySelectorAll(".panel p.muted")[0].textContent + " " + phu);
    xep(th, phan.filter(function (p) { return !laDv(p) && !laBieu(p) && !p.querySelector(".y-kien"); }));
    phan.filter(laDv).forEach(function (p) {
      if (!p.querySelector("table")) return; var cb = /^8/.test(p.querySelector("h3").textContent);
      var t = new EXCEL.Trang(cb ? "Theo chi bộ" : "Theo đơn vị", [cb ? 58 : 48, cb ? 13 : 10].concat("x".repeat(cb ? 5 : 8).split("").map(function () { return 13; }))); t.dauTrang(cb ? "SỐ LIỆU TỪNG CHI BỘ THUỘC ĐẢNG ỦY TRỰC THUỘC" : "SỐ LIỆU KIỂM TRA, GIÁM SÁT TỪNG ĐƠN VỊ", phu);
      var v = EXCEL.chepBang(t, p.querySelector("table")); t.giu = v.hetDau; t.lap = [v.dau, v.hetDau]; trang.push(t);
    });
    if (phan.some(laBieu)) {
      var bm = new EXCEL.Trang("Theo biểu mẫu", [78, 16, 16, 16, 16]); bm.dauTrang("SỐ LIỆU THEO TỪNG BIỂU MẪU", phu); xep(bm, phan.filter(laBieu));
    }
    var hai = [["Tháng", 11, "giua"], ["Đơn vị", 34, "chu"]], C = giaTri(dm.cot), them = function (ten, tieuDe, cot, ds) { if (ds.length) trang.push(EXCEL.danhSach(ten, tieuDe, phu, hai.concat(cot), ds)); }, cs = function (ten, w) { return [ten, w || 13, "so", true]; };
    them("Kiểm tra, giám sát", "CÁC CUỘC KIỂM TRA, GIÁM SÁT", [["Chủ thể", 34, "chu"], ["Nhiệm vụ", 44, "chu"]].concat(C.map(function (x) { return cs(x); })), kt);
    them("Ngoài chương trình", "CÁC CUỘC NGOÀI CHƯƠNG TRÌNH NĂM", [["Nơi thực hiện", 34, "chu"], ["Nhiệm vụ", 40, "chu"], cs("Số cuộc", 11), ["Nội dung, đối tượng", 70, "chu"]], nct);
    them("Kết quả, nội dung", "KẾT QUẢ, NỘI DUNG KIỂM TRA, GIÁM SÁT", [["Chủ thể", 30, "chu"], ["Nhiệm vụ", 34, "chu"], ["Đối tượng", 15, "chu"], ["Phần", 22, "chu"], ["Chỉ tiêu", 56, "chu"], ["Số lượng", 11, "so"], ["Biểu mẫu", 12, "giua"]], ct);
    them("Tố cáo", "GIẢI QUYẾT TỐ CÁO", [["Nơi giải quyết", 28, "chu"], ["Đối tượng", 15, "chu"], ["Nội dung tố cáo", 48, "chu"], ["Kết luận", 32, "chu"], ["Kết quả xử lý", 28, "chu"], cs("Số lượt", 11)], tc);
    them("Đơn thư", "TIẾP NHẬN, XỬ LÝ ĐƠN THƯ", [["Nơi tiếp nhận", 28, "chu"], cs("Tổng số đơn")].concat(giaTri(dm.donLoai).map(function (x) { return cs(x, 14); }), [cs("Đủ điều kiện xử lý", 14)], giaTri(dm.donXuLy).map(function (x) { return cs(x, 14); })), don);
    them("Khiếu nại kỷ luật", "GIẢI QUYẾT KHIẾU NẠI KỶ LUẬT ĐẢNG", [["Nơi giải quyết", 28, "chu"]].concat(giaTri(dm.khieuNai).map(function (x) { return cs(x, 16); })), kn);
    them("Kỷ luật", "THI HÀNH KỶ LUẬT ĐẢNG", [["Nơi quyết định", 28, "chu"], ["Đối tượng", 15, "chu"], ["Hình thức", 18, "chu"], ["Nội dung vi phạm", 48, "chu"], ["Xử lý hành chính", 20, "chu"], ["Xử lý hình sự", 20, "chu"], cs("Số lượt", 11), cs("Trong đó cấp ủy viên", 13)], kl);
    them("Tóm tắt, kiến nghị", "TÓM TẮT, KHÓ KHĂN, KIẾN NGHỊ CỦA CÁC ĐƠN VỊ", [["Phần", 28, "chu"], ["Nội dung", 90, "chu"]], yk);
    EXCEL.tai(trang, "tong-hop-ktgs-" + tu + (tu === den ? "" : "-den-" + den));
  }
  /* ---------- Chương trình năm, cảnh báo tiến độ ---------- */
  var ctNam = "", ctThem = 0, ctLoc = "", ctX = null, ctSua = null, MAU_MUC = { khong_co: "none", xong: "ok", dung: "ok", sap: "new", chua_ct: "none", thieu_bc: "none", cham: "old", nguy_co: "old", khong: "old" };
  var LOC_CT = { can: ["Cần đôn đốc", ["sap", "cham", "nguy_co", "khong"]], cham: ["Chậm, không hoàn thành chỉ tiêu", ["cham", "nguy_co", "khong"]], thieu: ["Chưa đủ căn cứ", ["thieu_bc"]], chua: ["Chưa nhập chương trình", ["chua_ct"]] };
  function theMuc(m, chu) { return '<span class="tag ' + MAU_MUC[m] + '">' + ctX.muc[m] + "</span>" + (chu ? "<small>" + esc(chu) + "</small>" : ""); }
  /** Danh sách năm do máy chủ trả; năm vừa bấm Thêm năm được giữ hẳn khi đã lưu chương trình của năm đó. */
  function dsNam(x) { var ra = {}, i, m = x.dsNam[x.dsNam.length - 1]; x.dsNam.forEach(function (n) { ra[n] = "Năm " + n; }); if (toi.vaiTro === "don_vi") ra[x.nam] = "Năm " + x.nam; else for (i = m + 1; i <= Math.max(ctThem, x.nam); i++) ra[i] = "Năm " + i; return ra; }
  /** Câu cảnh báo máy chủ tính lúc đăng nhập, hiện ở trang đầu của từng loại tài khoản. */
  function cauCanhBao() { return toi.canhBao ? '<div class="' + (toi.canhBao.nang ? "warn" : "warn nhe") + ' canh-ct khong-in"><span>' + esc(toi.canhBao.chu) + "</span>" + nut("moCt", "Xem chương trình năm", "line nho") + "</div>" : ""; }
  function veCt() {
    ctSua = null; ctNam = ctNam || String(namBaoCao());
    return goi("tienDoNam", { nam: Number(ctNam) }).then(function (x) {
      ctX = x; var chonNam = o("Năm chương trình", '<select data-doi="ctNam">' + chon(dsNam(x), ctNam) + "</select>") + (x.nhap ? nut("themNam", "Thêm năm") : "");
      if (toi.vaiTro === "don_vi") {
        var d = x.dong[0]; main.innerHTML = '<section class="panel"><div class="loc">' + chonNam + "</div>" + (d.co ? "<h2>Chương trình kiểm tra, giám sát năm " + x.nam + "</h2>" + chiTietCt(d) : '<p class="empty">UBKT Đảng ủy xã chưa nhập chương trình năm ' + x.nam + " của đơn vị.</p>") + "</section>"; return;
      }
      if (!x.dong.length) { main.innerHTML = '<section class="panel"><p class="empty">Đồng chí chưa được giao phụ trách tổng hợp báo cáo. Quản trị giao ở mục Đơn vị báo cáo.</p></section>'; return; }
      var dem = function (ds) { return x.dong.filter(function (d) { return ds.indexOf(d.muc) !== -1; }).length; }, loc = LOC_CT[ctLoc], ds = x.dong.filter(function (d) { return !loc || loc[1].indexOf(d.muc) !== -1; }), ten = {}; Object.keys(LOC_CT).forEach(function (k) { ten[k] = LOC_CT[k][0]; });
      var o5 = function (v) { var co = v.muc !== "chua_ct"; return "<td>" + (co ? v.tong : "–") + "</td><td>" + (co ? v.den : "–") + "</td><td>" + v.xong + "</td><td>" + v.ngoai + '</td><td class="trai">' + theMuc(v.muc, v.chu) + "</td>"; };
      var nutDv = function (d) { return '<td class="khong-in"><div class="viec">' + (d.co ? nut("xemCt", "Xem", "line nho", 'data-ma="' + esc(d.donVi) + '"') : "") + (x.nhap ? nut("suaCt", d.co ? "Sửa" : "Nhập", "line nho", 'data-ma="' + esc(d.donVi) + '"') : "") + "</div></td>"; };
      main.innerHTML = '<section class="panel khong-in"><div class="loc">' + chonNam + o("Hiện đơn vị", '<select data-doi="ctLoc">' + chon(ten, ctLoc, "Tất cả") + "</select>") + nut("in", "In bảng") + nut("xuatCt", "Tải bảng Excel") + nut("chepCham", "Chép danh sách cần đôn đốc", "red") + "</div></section>" +
        '<section class="panel"><h2>Tiến độ thực hiện chương trình kiểm tra, giám sát năm ' + x.nam + '</h2><p class="muted">Cộng dồn từ báo cáo tháng đã tiếp nhận, trừ cuộc ngoài chương trình. Kiểm tra khi có dấu hiệu vi phạm, tố cáo, kỷ luật không tính vào tiến độ.</p>' +
        '<div class="dem"><div><b>' + dem(["xong", "dung", "khong_co"]) + "</b>Đúng tiến độ, hoàn thành</div><div><b>" + dem(["sap"]) + "</b>Sắp đến hạn</div><div><b>" + dem(["cham", "nguy_co", "khong"]) + "</b>Chậm, không hoàn thành chỉ tiêu</div><div><b>" + dem(["thieu_bc", "chua_ct"]) + "</b>Chưa đủ căn cứ, chưa nhập</div></div>" +
        (ds.length ? khung('<table class="so theo-doi tien-do"><thead><tr><th rowspan="2" class="trai">Đơn vị</th><th colspan="5">Kiểm tra theo chương trình (số cuộc)</th><th colspan="5">Giám sát chuyên đề (số cuộc)</th><th rowspan="2" class="khong-in">Chương trình</th></tr><tr>' +
          "xx".split("").map(function () { return "<th>Cả năm</th><th>Đến hết quý " + x.quy + "</th><th>Đã xong</th><th>Ngoài chương trình</th><th>Tình trạng</th>"; }).join("") + "</tr></thead><tbody>" + nhomDonVi(ds, 12, function (d) {
            if (d.loai !== "dang_uy") return "<tr><th>" + esc(d.ten) + "</th>" + o5(d.phan[0].kt) + o5(d.phan[0].gs) + nutDv(d) + "</tr>";
            var cb = d.phan.filter(function (p) { return p.khoi === "chi_bo"; }), gop = function (v) { return gopCb(cb, v); };
            return "<tr><th>" + esc(d.ten) + "</th>" + o5(d.phan[0].kt) + o5(d.phan[0].gs) + nutDv(d) + '</tr><tr class="con"><th>UBKT ' + esc(d.ten) + "</th>" + o5(d.phan[1].kt) + o5(d.phan[1].gs) + '<td class="khong-in"></td></tr><tr class="con"><th>' + cb.length + " chi bộ thuộc " + esc(d.ten) + "</th>" + o5(gop("kt")) + o5(gop("gs")) + '<td class="khong-in"></td></tr>';
          }) + "</tbody></table>") : '<p class="empty">Không có đơn vị nào thuộc nhóm này.</p>') + "</section>" + '<section class="panel"><h2>Các cuộc ngoài chương trình</h2><p class="muted">Đơn vị ghi trong báo cáo tháng; không tính vào tiến độ.</p>' + bangNgoai(ds, true) + "</section>";
    });
  }
  /** Gộp các chi bộ thành một dòng: số thì cộng, tình trạng lấy chi bộ nặng nhất và nêu số chi bộ. */
  function gopCb(cb, v) {
    var r = { tong: 0, den: 0, xong: 0, ngoai: 0, muc: "khong_co", chu: "" }, thu = Object.keys(ctX.muc);
    cb.forEach(function (p) { ["tong", "den", "xong", "ngoai"].forEach(function (k) { r[k] += p[v][k]; }); if (thu.indexOf(p[v].muc) > thu.indexOf(r.muc)) r.muc = p[v].muc; });
    var nang = cb.filter(function (p) { return p[v].muc === r.muc; }); if (MAU_MUC[r.muc] !== "ok" && r.muc !== "khong_co") r.chu = nang.length + "/" + cb.length + " chi bộ" + (nang.length < 4 && nang[0][v].chu ? ". " + nang.map(function (p) { return p.ten + ", " + p[v].chu.charAt(0).toLowerCase() + p[v].chu.slice(1); }).join(". ") : ""); return r;
  }
  function bangNgoai(ds, coDv) {
    var dong = []; ds.forEach(function (d) { d.ngoai.forEach(function (n) { dong.push([thang(n.thang)].concat(coDv ? [d.ten] : [], [d.loai === "dang_uy" ? n.noi : coDv ? "" : n.noi, n.viec, n.so, n.ghi])); }); });
    return dong.length ? bangLiet("", ["Tháng"].concat(coDv ? ["Đơn vị"] : [], ["Nơi thực hiện", "Nhiệm vụ", "Số cuộc", "Nội dung, đối tượng"]), dong).replace("<h3></h3>", "") : '<p class="muted">Chưa có cuộc nào ngoài chương trình trong các báo cáo đã tiếp nhận.</p>';
  }
  /** Bảng từng quý của một đơn vị: đã xong trên số chương trình. */
  function chiTietCt(d) {
    return '<p class="muted">' + (d.vanBan ? "Theo " + esc(d.vanBan) + ". " : "") + "Cập nhật lúc " + gio(d.luc) + ". Mỗi ô ghi số cuộc đã xong trên số cuộc theo chương trình.</p>" + (d.thieu.length ? '<p class="warn">Báo cáo chưa được tiếp nhận: tháng ' + d.thieu.map(thang).join(", ") + ". Số đã xong có thể còn thiếu.</p>" : "") +
      khung('<table class="so tien-do"><thead><tr><th class="trai">Nơi thực hiện</th><th class="trai">Nhiệm vụ</th>' + ["Quý I", "Quý II", "Quý III", "Quý IV", "Cả năm"].map(function (q, i) { return "<th" + (i < 4 && i === ctX.quyHet ? ' class="quy-nay"' : "") + ">" + q + "</th>"; }).join("") + '<th>Còn phải làm</th><th>Ngoài chương trình</th><th class="trai">Tình trạng</th></tr></thead><tbody>' + d.phan.map(function (p) {
        return ["kt", "gs"].map(function (v, i) { var x = p[v]; return "<tr>" + (i ? "" : '<th rowspan="2">' + esc(p.ten) + "</th>") + '<td class="trai">' + ctX.viec[v] + "</td>" + x.lam.map(function (n, q) { return "<td>" + n + "/" + (x.ct ? x.ct[q] : "–") + "</td>"; }).join("") + '<td class="cong">' + x.xong + "/" + (x.ct ? x.tong : "–") + "</td><td>" + Math.max(0, (x.tong || (x.ct || []).reduce(function (s, a) { return s + a; }, 0)) - x.xong) + "</td><td>" + x.ngoai + '</td><td class="trai">' + theMuc(x.muc, x.chu) + "</td></tr>"; }).join("");
      }).join("") + "</tbody></table>") + '<p class="muted" style="margin-top:12px">Quý I gồm báo cáo tháng 12 năm trước, tháng 01, 02; quý II: tháng 03 đến 05; quý III: tháng 06 đến 08; quý IV: tháng 09 đến 11.</p>' +
      '<div class="phan"><h3>Cuộc ngoài chương trình</h3>' + bangNgoai([d]) + "</div>";
  }
  function dongCt(ma) { return ctX.dong.filter(function (d) { return d.donVi === ma; })[0]; }
  /** Trang nhập chương trình của một đơn vị: tổng năm và từng quý, sai tổng thì báo ngay tại dòng. */
  function veNhapCt(d) {
    ctSua = d; var o1 = function (p, v, k, ten) { var c = ((d.duLieu[p.ma] || {})[v] || {}), n = k === "tong" ? c.tong : (c.q || [])[k]; return '<td data-ten="' + ten + '">' + oSo([p.ma, v, k].join("."), n).replace("<input", '<input aria-label="' + esc(p.ten + ", " + ten) + '"') + "</td>"; };
    main.innerHTML = '<form class="panel" data-gui="luuCt" novalidate><h2>' + (d.co ? "Sửa" : "Nhập") + " chương trình năm " + ctX.nam + ": " + esc(d.ten) + '</h2><p class="muted">Ghi số cuộc cả năm và số cuộc phải xong trong từng quý. Bốn quý ít hơn tổng năm vẫn lưu được, có ghi chú; hết năm chưa đủ thì đánh giá không hoàn thành chỉ tiêu năm. Không ghi kiểm tra khi có dấu hiệu vi phạm.</p><div class="luoi">' + o("Văn bản ban hành chương trình", '<input name="vanBan" maxlength="200" value="' + esc(d.vanBan) + '">', "Số, ký hiệu, ngày ban hành. Không ghi tên người.") + (d.co ? o("Lý do điều chỉnh", '<input name="lyDo" maxlength="300" required>', "Bắt buộc khi sửa; được lưu vào nhật ký.") : "") + "</div>" +
      '<div class="frame trong" style="margin-top:16px"><table class="so nhap nhap-ct"><thead><tr><th rowspan="2" class="trai">Nơi thực hiện</th><th colspan="5">Kiểm tra theo chương trình</th><th colspan="5">Giám sát chuyên đề</th><th rowspan="2">Đối chiếu</th></tr><tr>' + "xx".split("").map(function () { return "<th>Cả năm</th><th>Quý I</th><th>Quý II</th><th>Quý III</th><th>Quý IV</th>"; }).join("") + "</tr></thead><tbody>" +
      d.phan.map(function (p) { return '<tr data-phan="' + esc(p.ma) + '"><th>' + esc(p.ten) + "</th>" + ["kt", "gs"].map(function (v) { var t = v === "kt" ? "Kiểm tra, " : "Giám sát, "; return o1(p, v, "tong", t + "cả năm") + ["I", "II", "III", "IV"].map(function (q, i) { return o1(p, v, i, t + "quý " + q); }).join(""); }).join("") + '<td class="trai" data-khop data-ten="Đối chiếu"></td></tr>'; }).join("") +
      '</tbody></table></div><p class="muted" style="margin-top:12px">Quý I tính từ 15/11 năm trước đến 14/02; quý II đến 14/5; quý III đến 14/8; quý IV đến 14/11.</p><div class="nut"><button class="btn red">Lưu chương trình</button>' + nut("boCt", "Quay lại") + "</div>" +
      (d.su.length ? '<div class="phan"><h3>Các lần điều chỉnh</h3><ul class="y-kien">' + d.su.map(function (s) { return "<li><b>" + gio(s.luc) + ":</b> " + esc(s.lyDo) + "</li>"; }).join("") + "</ul></div>" : "") + "</form>";
    khopCt(); window.scrollTo(0, 0);
  }
  function docCt(f) {
    var ra = {}; [].forEach.call(f.querySelectorAll("[data-phan]"), function (h) { var m = h.dataset.phan; ra[m] = {}; ["kt", "gs"].forEach(function (v) { var g = function (k) { return f.elements[[m, v, k].join(".")].value.trim(); }; ra[m][v] = { tong: g("tong"), q: [g(0), g(1), g(2), g(3)] }; }); }); return ra;
  }
  function khopCt() {
    var f = main.querySelector("form[data-gui=luuCt]"); if (!f) return; var v = docCt(f);
    [].forEach.call(f.querySelectorAll("[data-phan]"), function (h) {
      var sai = [["kt", "Kiểm tra"], ["gs", "Giám sát"]].map(function (x) { var c = v[h.dataset.phan][x[0]], s = c.q.reduce(function (t, n) { return t + (Number(n) || 0); }, 0); return s === (Number(c.tong) || 0) ? "" : x[1] + ": bốn quý " + s + ", cả năm " + (Number(c.tong) || 0) + (s < Number(c.tong) ? ", thiếu " + (c.tong - s) : ""); }).filter(Boolean);
      h.querySelector("[data-khop]").innerHTML = sai.length ? '<b class="con-thieu">' + sai.join("<br>") + "</b>" : '<span class="tag ok">Khớp</span>';
    });
  }
  function xuatCt() {
    var t = new EXCEL.Trang("Tiến độ " + ctX.nam, [42, 9, 11, 9, 13, 30, 9, 11, 9, 13, 30]), n = main.querySelectorAll(".panel h2")[1].parentNode.querySelector("table"), bang = main.querySelector("table.tien-do"), trang = [t];
    if (!bang) return bao("Không có đơn vị nào trong bảng.");
    t.dauTrang("TIẾN ĐỘ THỰC HIỆN CHƯƠNG TRÌNH KIỂM TRA, GIÁM SÁT NĂM " + ctX.nam, "Cộng dồn từ báo cáo đã tiếp nhận, trừ cuộc ngoài chương trình. " + lucXuat() + ".");
    var v = EXCEL.chepBang(t, bang); t.giu = v.hetDau; t.lap = [v.dau, v.hetDau];
    if (n) { var g = new EXCEL.Trang("Ngoài chương trình", [11, 36, 32, 32, 10, 70]); g.dauTrang("CÁC CUỘC NGOÀI CHƯƠNG TRÌNH NĂM " + ctX.nam, lucXuat() + "."); var w = EXCEL.chepBang(g, n); g.giu = w.hetDau; g.lap = [w.dau, w.hetDau]; trang.push(g); }
    EXCEL.tai(trang, "tien-do-chuong-trinh-" + ctX.nam);
  }
  function chepCham() {
    var ds = ctX.dong.filter(function (d) { return LOC_CT.can[1].indexOf(d.muc) !== -1; }); if (!ds.length) return bao("Không có đơn vị nào cần đôn đốc.");
    var chu = "Các đơn vị cần đôn đốc thực hiện chương trình kiểm tra, giám sát năm " + ctX.nam + ":\n" + ds.map(function (d, i) {
      var y = []; d.phan.forEach(function (p) { ["kt", "gs"].forEach(function (v) { if (LOC_CT.can[1].indexOf(p[v].muc) !== -1) y.push((d.loai === "dang_uy" ? p.ten + ", " : "") + p[v].chu.charAt(0).toLowerCase() + p[v].chu.slice(1)); }); });
      return (i + 1) + ". " + d.ten + "\n" + y.map(function (s) { return "- " + s; }).join("\n");
    }).join("\n");
    navigator.clipboard.writeText(chu).then(function () { bao("Đã chép " + ds.length + " đơn vị, dán vào tin nhắn để nhắc."); }, function () { bao("Trình duyệt không cho chép."); });
  }

  /* ---------- Quản trị ---------- */
  var ch = null;
  function taiCh() { return goi("dsCauHinh").then(function (x) { x.donVi.sort(function (a, b) { return a.thuTu - b.thuTu; }); ch = x; }); }
  function canBo(chiHoatDong) { var r = {}; ch.taiKhoan.forEach(function (t) { if (t.vaiTro !== "don_vi" && (!chiHoatDong || t.hoatDong)) r[t.ma] = t.ten; }); return r; }
  function dsTam() { return ch.taiKhoan.filter(function (t) { return t.coMatKhau && t.phaiDoi && t.hoatDong && t.ma !== toi.ma; }); }
  function veTaiKhoan() {
    return taiCh().then(function () {
      var chua = ch.taiKhoan.filter(function (t) { return !t.coMatKhau && t.hoatDong; }), tam = dsTam();
      main.innerHTML = '<section class="panel"><div class="head-row"><h2>Tài khoản (' + ch.taiKhoan.length + ")</h2>" + nut("themTK", "Thêm tài khoản", "red nho") + "</div>" + '<p class="muted">Mỗi người một tài khoản. Đơn vị có hai người cùng làm thì thêm tài khoản thứ hai, chọn cùng đơn vị báo cáo. Thay người thì cấp lại mật khẩu.</p>' +
        (chua.length ? '<p class="warn">' + chua.length + " tài khoản chưa có mật khẩu nên chưa đăng nhập được.</p>" + '<div class="nut">' + nut("capTatCa", "Cấp mật khẩu tạm cho " + chua.length + " tài khoản", "line nho") + "</div>" : "") +
        (tam.length ? '<p class="muted">' + tam.length + " tài khoản đang dùng mật khẩu tạm. Mật khẩu đã cấp không xem lại được; mất danh sách thì cấp lại. Cấp xong, tải được phiếu Word để gửi từng nơi.</p>" + '<div class="nut">' + nut("capLaiTam", "Cấp lại và xem mật khẩu tạm của " + tam.length + " tài khoản", "line nho") + "</div>" : "") +
        khung('<table class="ds"><thead><tr><th>Tài khoản</th><th>Người sử dụng</th><th>Vai trò</th><th>Tình trạng</th><th>Đăng nhập gần nhất</th><th></th></tr></thead><tbody>' + ch.taiKhoan.map(function (t) {
          var m = 'data-ma="' + esc(t.ma) + '"';
          return "<tr><td>" + esc(t.ten) + "<small>" + esc(t.ma) + "</small></td><td>" + (t.nguoi ? esc(t.nguoi) : '<span class="muted">Chưa khai</span>') + "</td><td>" + toi.dm.vaiTro[t.vaiTro] + "</td><td>" + (!t.hoatDong ? '<span class="tag old">Đã khóa</span>' : !t.coMatKhau ? '<span class="tag none">Chưa cấp mật khẩu</span>' : t.phaiDoi ? '<span class="tag new">Đang dùng mật khẩu tạm</span>' : '<span class="tag ok">Đang dùng</span>') +
            "</td><td>" + (gio(t.lanCuoi) || "Chưa đăng nhập") + '</td><td><div class="viec">' + nut("suaTK", "Sửa", "line nho", m) + (t.ma === toi.ma ? "" : nut("capMot", "Cấp mật khẩu", "line nho", m)) + "</div></td></tr>";
        }).join("") + "</tbody></table>") + "</section>";
    });
  }
  function hopTK(t) {
    var moi = !t; t = t || { ma: "", ten: "", vaiTro: "don_vi", donVi: "", email: "", hoatDong: true };
    var dv = {}, vai = Object.assign({}, toi.dm.vaiTro), qt = t.vaiTro === "quan_tri"; ch.donVi.forEach(function (d) { dv[d.ma] = d.ten; }); if (!qt) delete vai.quan_tri;
    moHop('<h2 id="hop-h">' + (moi ? "Thêm tài khoản" : "Sửa tài khoản") + '</h2><form data-gui="luuTK" data-moi="' + (moi ? 1 : "") + '"><div class="luoi">' +
      o("Tên đăng nhập", '<input name="ma" required maxlength="40" autocapitalize="none" value="' + esc(t.ma) + '"' + (moi ? "" : " readonly") + ">", moi ? "Chữ thường không dấu, số, gạch nối." : "Không đổi được. Cần tên khác thì thêm tài khoản mới.") +
      o("Tên cơ quan hoặc cá nhân", '<input name="ten" required maxlength="120" value="' + esc(t.ten) + '">') +
      o("Vai trò", '<select name="vaiTro" data-doi="vaiTro"' + (qt ? " disabled" : "") + ">" + chon(vai, t.vaiTro) + "</select>", qt ? "Đổi ở mục Quản trị." : "") +
      '<div id="o-dv"' + (t.vaiTro === "don_vi" ? "" : " hidden") + ">" + o("Báo cáo cho đơn vị", '<select name="donVi">' + chon(dv, t.donVi, "Chọn đơn vị") + "</select>") + "</div>" +
      '<div id="o-mail"' + (t.vaiTro === "don_vi" ? " hidden" : "") + ">" + o("Email nhận báo cáo", '<input name="email" type="email" maxlength="120" value="' + esc(t.email) + '">', "Khi đồng chí này phụ trách tổng hợp, mỗi báo cáo đơn vị gửi có thư báo đến địa chỉ này.") + "</div></div>" +
      '<label class="chon"><input type="checkbox" name="hoatDong"' + (t.hoatDong ? " checked" : "") + '>Cho phép đăng nhập</label><div class="nut"><button class="btn red">Lưu</button>' + nut("dong", "Hủy") + (moi || qt ? "" : nut("xoaTK", "Xóa tài khoản", "line xoa", 'data-ma="' + esc(t.ma) + '"')) + "</div></form>");
  }
  var vuaCap = []; // mật khẩu vừa cấp, chỉ giữ đến khi đóng bảng
  function wordMK(tach) {
    var url = location.origin + location.pathname, n = new Date(), hai = function (x) { return ("0" + x).slice(-2); }, ngay = hai(n.getDate()) + "/" + hai(n.getMonth() + 1) + "/" + n.getFullYear();
    if (!tach) { EXCEL.taiVe(WORD.tepPhieu(vuaCap, url, ngay), "phieu-tai-khoan" + (vuaCap.length === 1 ? "-" + vuaCap[0].ma : "") + ".docx"); return Promise.resolve(); }
    return Promise.all(vuaCap.map(function (t) { return WORD.tepPhieu([t], url, ngay).arrayBuffer().then(function (x) { return ["phieu-tai-khoan-" + t.ma + ".docx", new Uint8Array(x)]; }); })).then(function (tep) { EXCEL.taiVe(EXCEL.nen(tep, "application/zip"), "phieu-tai-khoan-tung-noi.zip"); });
  }
  function capMatKhau(b, ds) {
    var ra = [], chu = b.textContent;
    return cho(b, ds.reduce(function (p, t, i) {
      return p.then(function () { b.textContent = "Đang tạo " + (i + 1) + "/" + ds.length; var mk = matKhauTam(); return bam(t.ma, mk).then(function (k) { ra.push({ ma: t.ma, ten: t.ten, mk: mk, khoa: k }); }); });
    }, Promise.resolve()).then(function () { return goi("datMatKhau", { ds: ra.map(function (x) { return { ma: x.ma, khoa: x.khoa }; }) }); })).then(function () {
      var url = location.origin + location.pathname; vuaCap = ra;
      moHop('<h2 id="hop-h">Mật khẩu tạm</h2><p class="warn khong-in"><b>Chỉ hiện một lần.</b> Tải phiếu Word hoặc in ngay, rồi giao riêng từng nơi, không gửi chung vào nhóm. Lần đăng nhập đầu phải đổi mật khẩu.</p><div class="nut khong-in" style="margin-bottom:16px">' + (ra.length > 1 ? nut("wordMKTach", "Tải từng tệp Word để gửi riêng", "red") + nut("wordMK", "Tải một tệp Word để in") : nut("wordMK", "Tải phiếu Word", "red")) + nut("in", "In phiếu") + nut("dongTK", "Đã lưu xong, đóng") + "</div>" + ra.map(function (x) {
        return '<div class="hang phieu"><div><b>' + esc(x.ten) + "</b><br>" + esc(url) + '</div><div>Tên đăng nhập<br><span class="mk">' + esc(x.ma) + '</span></div><div>Mật khẩu tạm<br><span class="mk">' + x.mk + "</span></div></div>";
      }).join(""), true);
      hop.dataset.giu = "1";
    }).catch(function (e) { b.textContent = chu; if (toi) hienLoi(b.closest("section, dialog"), e); });
  }
  function veDonVi() {
    return taiCh().then(function () {
      var pt = timTK(ch.phuTrach);
      main.innerHTML = '<section class="panel"><h2>Ủy viên phụ trách tổng hợp</h2><p class="muted">Một người nhận và tổng hợp báo cáo của tất cả đơn vị. Chọn xong hệ thống lưu ngay.</p><div class="luoi">' + o("Người phụ trách", '<select data-doi="phuTrach">' + chon(canBo(true), ch.phuTrach, "Chọn người phụ trách") + "</select>") + "</div>" +
        (!pt ? '<p class="warn">Chưa giao người phụ trách nên chưa có thư báo khi đơn vị gửi báo cáo.</p>' : pt.email ? '<p class="muted">Thư báo gửi đến ' + esc(pt.email) + ".</p>" : '<p class="warn">Người phụ trách chưa có email nhận báo cáo.</p><div class="nut">' + nut("suaTK", "Ghi email", "line nho", 'data-ma="' + esc(pt.ma) + '"') + "</div>") + "</section>" +
        '<section class="panel"><div class="head-row"><h2>Đơn vị báo cáo (' + ch.donVi.length + ")</h2>" + nut("themDV", "Thêm đơn vị", "red nho") + '</div>' +
        khung('<table class="ds"><thead><tr><th>Đơn vị</th><th>Báo cáo</th><th></th></tr></thead><tbody>' + nhomDonVi(ch.donVi, 3, function (d) {
          return "<tr><td>" + esc(d.ten) + "<small>" + esc(d.ma) + (d.loai === "dang_uy" ? ", " + d.chiBo.filter(function (c) { return c.hd; }).length + " chi bộ" : "") + '</small></td><td>' + (d.hoatDong ? (d.batBuoc ? '<span class="tag ok">Hằng tháng</span>' : '<span class="tag none">Khi có phát sinh</span>') : '<span class="tag old">Đã ngừng</span>') + '</td><td><div class="viec">' + nut("suaDV", "Sửa", "line nho", 'data-ma="' + esc(d.ma) + '"') + "</div></td></tr>";
        }) + "</tbody></table>") + "</section>";
    });
  }
  function hopDV(d) {
    var moi = !d; d = d || { ma: "", ten: "", loai: "chi_bo", batBuoc: true, hoatDong: true };
    moHop('<h2 id="hop-h">' + (moi ? "Thêm đơn vị báo cáo" : "Sửa đơn vị") + '</h2><form data-gui="luuDV" data-moi="' + (moi ? 1 : "") + '"><div class="luoi">' +
      o("Mã đơn vị", '<input name="ma" required maxlength="40" autocapitalize="none" value="' + esc(d.ma) + '"' + (moi ? "" : " readonly") + ">", "Chữ thường không dấu, số, gạch nối.") + o("Tên đơn vị", '<input name="ten" required maxlength="120" value="' + esc(d.ten) + '">') +
      o("Loại đơn vị", '<select name="loai">' + chon(toi.dm.loai, d.loai) + "</select>", "Quyết định mẫu báo cáo của đơn vị.") + "</div>" + (d.loai === "dang_uy" && !moi ? '<fieldset class="ds-cb"><legend>Chi bộ trực thuộc</legend><p class="muted">Đảng ủy báo cáo theo từng chi bộ dưới đây. Chi bộ giải thể, sáp nhập thì bỏ chọn “Đang hoạt động”; số liệu cũ vẫn giữ.</p><div id="ds-cb">' + d.chiBo.map(oChiBo).join("") + '</div><div class="nut">' + nut("themCb", "Thêm chi bộ", "line nho") + "</div></fieldset>" : "") +
      '<label class="chon"><input type="checkbox" name="batBuoc"' + (d.batBuoc ? " checked" : "") + '>Phải báo cáo hằng tháng</label><label class="chon"><input type="checkbox" name="hoatDong"' + (d.hoatDong ? " checked" : "") + ">Đang hoạt động</label>" + (moi ? '<p class="muted">Lưu xong, sang mục Tài khoản để thêm tài khoản cho đơn vị.</p>' : "") +
      '<div class="nut"><button class="btn red">Lưu</button>' + nut("dong", "Hủy") + (moi ? "" : nut("xoaDV", "Xóa đơn vị", "line xoa", 'data-ma="' + esc(d.ma) + '"')) + "</div></form>");
  }
  function oChiBo(c) { return '<div class="dong-cb" data-ma="' + esc(c.ma) + '"><input name="tenCb" maxlength="120" aria-label="Tên chi bộ" value="' + esc(c.ten) + '"><label class="chon"><input type="checkbox" name="hdCb"' + (c.hd ? " checked" : "") + ">Đang hoạt động</label></div>"; }
  function homNay() { var d = new Date(), h = function (n) { return ("0" + n).slice(-2); }; return d.getFullYear() + "-" + h(d.getMonth() + 1) + "-" + h(d.getDate()); }
  /** Ngày 17 gần nhất đã qua: xong kỳ báo cáo là phải sao lưu. */
  function hanSaoLuu() { var n = homNay(), d = new Date(); if (+n.slice(8) < 17) d = new Date(d.getFullYear(), d.getMonth() - 1, 1); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-17"; }
  function cachDay(luc, ngay) { return !luc || (Date.now() - new Date(luc.replace(" ", "T") + "+07:00")) / 86400000 > ngay; }
  function oMk(ten) { return o(ten || "Mật khẩu đăng nhập của đồng chí", '<input name="mk" type="password" required autocomplete="current-password">'); }
  function veQuanTri() {
    return taiCh().then(function () {
      var cb = canBo(true), a = ch.anToan, kt; delete cb[toi.ma]; kt = Object.assign({}, cb);
      main.innerHTML = '<section class="panel"><h2>Sao lưu dữ liệu</h2><p class="muted">Làm sau mỗi kỳ báo cáo, từ ngày 17. Tệp được mã hóa ngay trên máy này, không kèm mật khẩu tài khoản. Chép tệp vào 02 thiết bị của cơ quan, một thiết bị không nối mạng; mật khẩu tệp cất riêng.</p>' +
        (!a.saoLan || a.saoLan < hanSaoLuu() ? '<p class="warn">' + (a.saoLan ? "Lần sao lưu gần nhất lúc " + gio(a.saoLan) + ", chưa sao lưu sau kỳ báo cáo vừa qua." : "Chưa sao lưu lần nào.") + "</p>" : '<p class="muted">Lần gần nhất: ' + gio(a.saoLan) + ".</p>") +
        '<form data-gui="saoLuu"><div class="luoi">' + oMk() + o("Đặt mật khẩu cho tệp", '<input name="tep1" type="password" required autocomplete="new-password">', "Ít nhất 12 ký tự. Quên thì không ai mở được tệp.") + o("Nhập lại mật khẩu tệp", '<input name="tep2" type="password" required autocomplete="new-password">') + '</div><div class="nut"><button class="btn red">Tải bản sao lưu</button></div></form></section>' +
        '<section class="panel"><h2>Thử phục hồi</h2><p class="muted">Làm 06 tháng một lần. Trang ghi thử toàn bộ bản sao lưu vào nơi tạm, đọc lại, so từng ô rồi xóa nơi tạm; số liệu đang dùng không thay đổi.</p>' +
        (cachDay(a.phLan, 183) ? '<p class="warn">' + (a.phLan ? "Lần thử đạt gần nhất đã quá 06 tháng: " + gio(a.phLan) + "." : "Chưa thử phục hồi lần nào.") + "</p>" : '<p class="muted">Lần thử đạt gần nhất: ' + gio(a.phLan) + ".</p>") +
        '<form data-gui="phucHoi"><div class="luoi">' + o("Tệp sao lưu", '<input name="tep" type="file" required accept=".ktgs">') + o("Mật khẩu của tệp", '<input name="mkTep" type="password" required autocomplete="off">') + oMk() + '</div><div class="nut"><button class="btn red">Thử phục hồi</button></div></form><div id="kq-ph"></div></section>' +
        '<section class="panel"><h2>Thiết lập an toàn</h2><form data-gui="anToan"><div class="luoi">' + o("Người kiểm tra nhật ký", '<select name="nguoiKiem">' + chon(kt, a.nguoiKiem, "Chưa giao") + "</select>", "Không phải người quản trị. Mỗi tháng kiểm tra một lần.") + "</div>" +
        '<div class="nut"><button class="btn red">Lưu thiết lập</button></div></form>' +
        '<h3 style="margin-top:22px">Tài khoản Google giữ dữ liệu</h3><p class="muted">Người giữ tài khoản này mở được toàn bộ Bảng tính, không qua phân quyền của trang. Dùng tài khoản của cơ quan, bật xác minh hai bước, chỉ mở khi có việc. Khi mở bằng quyền chỉnh sửa hoặc sửa thẳng Bảng tính, nhật ký có ghi lại; mở ở chế độ chỉ xem thì không ghi được.</p>' +
        (a.chiaSe == null ? "" : a.chiaSe > 1 ? '<p class="warn">Bảng tính đang chia sẻ đích danh cho ' + a.chiaSe + " tài khoản Google, kể cả chủ sở hữu. Chỉ nên để một tài khoản của cơ quan; gỡ bớt trong phần Chia sẻ của Bảng tính.</p>" : '<p class="muted">Bảng tính chưa chia sẻ đích danh cho tài khoản nào khác. Định kỳ mở phần Chia sẻ để kiểm tra thêm quyền truy cập chung vẫn ở mức Bị hạn chế.</p>') + "</section>" +
        '<section class="panel"><h2>Chuyển quyền quản trị</h2><p class="muted">Dùng khi thay đổi vị trí công tác. Người nhận phải đã đăng nhập và tự đổi mật khẩu. Sau khi chuyển, đồng chí chỉ còn quyền xem và tổng hợp.</p><form data-gui="chuyen"><div class="luoi">' +
        o("Người nhận quyền", '<select name="den" required>' + chon(cb, "", "Chọn tài khoản") + "</select>") + oMk("Mật khẩu của đồng chí") + '</div><div class="nut"><button class="btn red">Chuyển quyền</button></div></form></section>' +
        '<section class="panel"><h2>Mã khôi phục</h2><p class="muted">Dùng để giao quyền quản trị cho người khác khi người quản trị đột xuất không còn đăng nhập được. In ra, niêm phong và lưu tại cơ quan. Tạo mã mới thì mã cũ hết tác dụng.</p><form data-gui="maKP"><div class="luoi">' +
        oMk("Mật khẩu của đồng chí") + '</div><div class="nut"><button class="btn line">Tạo mã khôi phục</button></div></form></section>';
    });
  }
  function veNhatKy() {
    return goi("nhatKy").then(function (x) {
      var s = x.soat;
      main.innerHTML = '<section class="panel"><h2>Kiểm tra nhật ký</h2><div class="dem"><div><b>' + x.tong + "</b>việc đã ghi</div><div><b>" + x.sai + "</b>lần đăng nhập sai trong 30 ngày</div><div><b>" + x.moThang + "</b>lần mở, sửa thẳng Bảng tính trong 30 ngày</div><div><b>" + s.loi + "</b>chỗ không khớp chữ ký</div></div>" +
        (s.loi ? '<p class="warn">Nhật ký có dấu hiệu bị sửa, xóa ngoài trang. Báo cáo lãnh đạo UBKT, không tự xóa dữ liệu.</p>' : '<p class="muted">Đã soát ' + s.tong + " dòng, chưa phát hiện dòng bị sửa hoặc xóa.</p>") +
        '<p class="muted">Lưu ít nhất 12 tháng, không xóa. ' + (x.dau ? "Dòng đầu tiên: " + gio(x.dau) + ". " : "") + "Người kiểm tra: " + (x.nguoi ? esc(x.nguoi) : "chưa giao") + ".</p>" +
        (cachDay(x.lan, 31) ? '<p class="warn">' + (x.lan ? "Lần kiểm tra gần nhất: " + gio(x.lan) + ", đã quá một tháng." : "Chưa có lần kiểm tra nào.") + "</p>" : '<p class="muted">Lần kiểm tra gần nhất: ' + gio(x.lan) + ".</p>") +
        (x.duocKiem ? '<form data-gui="xacNhanNk"><div class="luoi">' + o("Nội dung cần ghi lại (nếu có)", '<input name="ghiChu" maxlength="300">') + '</div><div class="nut"><button class="btn red">Xác nhận đã kiểm tra</button></div></form>' : "") + "</section>" +
        '<section class="panel"><h2>200 việc gần nhất</h2>' + khung('<table class="ds"><thead><tr><th>Thời gian</th><th>Tài khoản</th><th>Việc</th><th>Chi tiết</th></tr></thead><tbody>' + x.ds.map(function (r) { return "<tr><td>" + gio(r[0]) + "</td><td>" + esc(r[1]) + "</td><td>" + (/sai|trực tiếp|khôi phục/i.test(r[2]) ? '<b class="con-thieu">' + esc(r[2]) + "</b>" : esc(r[2])) + "</td><td>" + esc(r[3]) + "</td></tr>"; }).join("") + "</tbody></table>") + "</section>";
    });
  }
  var TEN_BANG = { DonVi: "Đơn vị", TaiKhoan: "Tài khoản", BaoCao: "Báo cáo tháng", BaoCaoKy: "Phần lời báo cáo kỳ", ChuongTrinh: "Chương trình năm", LichSu: "Các bản gửi trước", NhatKy: "Nhật ký" }, tepMo = null;
  function ketQuaPh(x) {
    $("kq-ph").innerHTML = '<p class="' + (x.dat ? "muted" : "warn") + '" style="margin-top:16px"><b>' + (x.dat ? "Đạt. Bản sao lưu lúc " + gio(x.luc) + " phục hồi được đầy đủ." : "Không đạt. Bản sao lưu có dòng không khớp, cần tải bản khác.") + "</b></p>" +
      khung('<table class="ds"><thead><tr><th>Phần dữ liệu</th><th>Số dòng trong tệp</th><th>Dòng lỗi</th><th>Đang có trên trang</th></tr></thead><tbody>' + x.bang.map(function (r) { return "<tr><td>" + TEN_BANG[r[0]] + "</td><td>" + r[1] + "</td><td>" + r[2] + "</td><td>" + r[3] + "</td></tr>"; }).join("") + "</tbody></table>") +
      (x.dat ? '<p class="muted" style="margin-top:12px">Ghi kết quả vào sổ theo dõi sao lưu, phục hồi. Chỉ khi bị mất dữ liệu mới bấm nút dưới đây; trang chỉ bổ sung dòng đang thiếu, không ghi đè dòng đang có.</p><div class="nut">' + nut("phucHoiThat", "Bổ sung dữ liệu bị mất") + "</div>" : "");
  }

  /* ---------- Sự kiện ---------- */
  function timTK(ma) { return ch.taiKhoan.filter(function (t) { return t.ma === ma; })[0]; }
  function timDV(ma) { return ch.donVi.filter(function (d) { return d.ma === ma; })[0]; }
  function cuaKy(k) { return cuaToi.filter(function (b) { return b.ky === k; })[0]; }
  function xoaCauHinh(b, viec, hoi, ve) {
    if (!window.confirm(hoi)) return;
    cho(b, goi(viec, { ma: b.dataset.ma })).then(function () { dongHop(); bao("Đã xóa."); return ve(); }).catch(function (e) { if (toi) hienLoi(hop.open ? hop : main, e); });
  }
  var BAM = {
    quen: function () { moHop('<h2 id="hop-h">Quên mật khẩu</h2><p>Đơn vị liên hệ UBKT Đảng ủy xã để được cấp mật khẩu tạm.</p><p class="muted" style="margin-top:10px">Quản trị viên quên mật khẩu, hoặc cài đặt lần đầu, thì dùng mã.</p><div class="nut">' + nut("dong", "Đóng", "red") + nut("moKhoiPhuc", "Tôi có mã khôi phục") + "</div>"); },
    moKhoiPhuc: function () { dongHop(); veKhoiPhuc(); }, veVao: veVao,
    thoat: function () { if (nhapDo && !window.confirm("Số liệu vừa nhập chưa gửi và chưa lưu nháp. Vẫn đăng xuất?")) return; goi("dangXuat").catch(function () {}); toi = null; thoat(); },
    taiLai: function () { moMuc(muc); }, moLai: function () { nhanPhien(toi); },
    phucHoiThat: function (b) {
      if (!tepMo || !window.confirm("Bổ sung vào trang các dòng đang thiếu so với bản sao lưu? Đơn vị, báo cáo đã xóa trước đây cũng sẽ có lại.")) return;
      cho(b, goi("phucHoi", tepMo)).then(function (r) { tepMo = null; $("kq-ph").innerHTML = '<p class="muted" style="margin-top:16px"><b>' + (r.length ? "Đã bổ sung: " + r.map(function (x) { return x[1] + " dòng " + TEN_BANG[x[0]].toLowerCase(); }).join(", ") + ". Tài khoản bổ sung đang khóa, cần mở và cấp mật khẩu." : "Trang không thiếu dòng nào so với bản sao lưu.") + "</b></p>"; }).catch(function (e) { if (toi) hienLoi($("kq-ph"), e); });
    },
    dong: dongHop, in: function () { window.print(); }, xuat: xuat, xuatTheoDoi: xuatTheoDoi,
    guiBang: function (b) { cho(b, goi("guiBang", { ky: ky })).then(function (ten) { bao("Đã gửi thư nhắc xem bảng tháng " + thang(ky) + " cho " + ten + "."); }).catch(function (e) { if (toi) hienLoi(main.firstChild, e); }); },
    wordMK: function () { wordMK(); bao("Đã tải phiếu Word."); }, wordMKTach: function (b) { cho(b, wordMK(true)).then(function () { bao("Đã tải tệp nén gồm " + vuaCap.length + " phiếu. Mở tệp nén rồi gửi mỗi nơi đúng phiếu của mình."); }).catch(function (e) { hienLoi(hop, e); }); },
    dongTK: function () { vuaCap = []; delete hop.dataset.giu; dongHop(); veTaiKhoan(); },
    luuNhap: function (b) { guiMau(b, true); },
    themToCao: function (b) { themHang("toCao", hangToCao, b.dataset.cb); }, themKyLuat: function (b) { themHang("kyLuat", hangKyLuat, b.dataset.cb); },
    nhapCb: function (b) { moChiBo(b.dataset.ma); $("chon-cb").focus(); $("chon-cb").scrollIntoView({ block: "start" }); },
    kpsConLai: function () {
      var ds = main.querySelectorAll('[data-dong-cb][data-trong="1"]'); if (!ds.length) return bao("Các chi bộ đã có số liệu hoặc đã đánh dấu.");
      [].forEach.call(ds, function (h) { var x = main.querySelector("form").elements["cb." + h.dataset.dongCb + ".kps"]; x.checked = true; DOI.kpsCb(x); }); nhapDo = true; bao("Đã đánh dấu không phát sinh cho " + ds.length + " chi bộ.");
    },
    themCb: function () { $("ds-cb").insertAdjacentHTML("beforeend", oChiBo({ ma: "", ten: "", hd: 1 })); $("ds-cb").lastChild.querySelector("input").focus(); },
    boHang: function (b) { b.closest(".hang").remove(); nhapDo = true; tinhTong(); },
    xemCuaToi: function (b) { var x = cuaKy(b.dataset.ky); moHop('<h2 id="hop-h">Báo cáo tháng ' + thang(x.ky) + "</h2><p>" + esc(toi.donVi.ten) + " " + nhan(x.trangThai) + "</p>" + xemBaoCao(x.duLieu, toi.donVi.loai) + '<div class="nut khong-in">' + nutWord(x, toi.donVi.loai) + nut("in", "In") + nut("dong", "Đóng") + "</div>", true); },
    taiWord: function (b) { cho(b, goi("taiWord", { khoaBC: b.dataset.khoa })).then(function (v) { WORD.tai(v); bao("Đã tải bản Word. Đơn vị rà soát, điền chỗ trống, ký và gửi kèm biểu số liệu theo quy định."); }).catch(function (e) { if (toi) hienLoi(hop.open ? hop : main.firstChild, e); }); },
    wordKy: wordKy, chepThang: chepThang, wordTh: function (b) { wordTongHop(b, "baoCao"); }, nhanXet: function (b) { wordTongHop(b, "nhanXet"); },
    xemKy: function (b) { var d = xemKy.dong.filter(function (x) { return x.donVi === b.dataset.ma; })[0]; moHop('<h2 id="hop-h">' + esc(d.ten) + "</h2><p>Số liệu đã cộng " + esc(xemKy.ky.ten) + "</p>" + (xemBaoCao(d.duLieu, d.loai) || '<p class="empty">Chưa có số liệu được tiếp nhận.</p>') + '<div class="nut khong-in">' + nut("in", "In") + nut("dong", "Đóng") + "</div>", true); },
    suaCuaToi: function (b) { ky = b.dataset.ky; moMuc("nhap"); },
    xemBC: function (b) { hopBaoCao(xem.baoCao.filter(function (x) { return x.khoa === b.dataset.khoa; })[0]); },
    tiepNhan: function (b) { xuLy(b, "tiep_nhan"); }, traLai: function (b) { xuLy(b, "tra_lai"); },
    chepChuaGui: function () {
      var co = {}; xem.baoCao.forEach(function (b) { co[b.donVi] = b.trangThai; });
      var ds = xem.donVi.filter(function (d) { return d.hoatDong && d.batBuoc && (!co[d.ma] || co[d.ma] === "tra_lai"); });
      if (!ds.length) return bao("Các đơn vị đã gửi đủ.");
      navigator.clipboard.writeText("Các đơn vị chưa gửi báo cáo tháng " + thang(ky) + ":\n" + ds.map(function (d, i) { return (i + 1) + ". " + d.ten; }).join("\n")).then(function () { bao("Đã chép " + ds.length + " đơn vị, dán vào tin nhắn để nhắc."); }, function () { bao("Trình duyệt không cho chép."); });
    },
    themNam: function () { var ds = Object.keys(dsNam(ctX)); ctThem = Number(ds[ds.length - 1]) + 1; if (ctThem > 2099) { ctThem = 2099; return bao("Không thêm được năm nữa."); } ctNam = String(ctThem); moMuc("ct"); bao("Đã thêm năm " + ctNam + ". Nhập chương trình của ít nhất một đơn vị để giữ năm này."); },
    moCt: function () { ctNam = ""; ctLoc = ""; moMuc("ct"); }, xuatCt: xuatCt, chepCham: chepCham,
    xemCt: function (b) { var d = dongCt(b.dataset.ma); moHop('<h2 id="hop-h">' + esc(d.ten) + "</h2><p>Chương trình kiểm tra, giám sát năm " + ctX.nam + "</p>" + chiTietCt(d) + '<div class="nut khong-in">' + nut("in", "In") + nut("dong", "Đóng") + "</div>", true); },
    suaCt: function (b) { veNhapCt(dongCt(b.dataset.ma)); }, boCt: function () { moMuc("ct"); },
    themTK: function () { hopTK(); }, suaTK: function (b) { hopTK(timTK(b.dataset.ma)); },
    capMot: function (b) { var t = timTK(b.dataset.ma); if (!t.coMatKhau || window.confirm("Mật khẩu hiện tại của " + t.ten + " sẽ hết tác dụng. Cấp mật khẩu tạm mới?")) capMatKhau(b, [t]); },
    capLaiTam: function (b) { var ds = dsTam(); if (window.confirm("Mật khẩu tạm đã cấp trước đó của " + ds.length + " tài khoản sẽ hết tác dụng. Nơi đã tự đổi mật khẩu không bị ảnh hưởng. Cấp lại?")) capMatKhau(b, ds); },
    capTatCa: function (b) { capMatKhau(b, ch.taiKhoan.filter(function (t) { return !t.coMatKhau && t.hoatDong; })); },
    xoaTK: function (b) { xoaCauHinh(b, "xoaTaiKhoan", "Xóa hẳn tài khoản " + b.dataset.ma + "? Báo cáo đã gửi vẫn giữ nguyên.", veTaiKhoan); },
    themDV: function () { hopDV(); }, suaDV: function (b) { hopDV(timDV(b.dataset.ma)); },
    xoaDV: function (b) { xoaCauHinh(b, "xoaDonVi", "Xóa hẳn đơn vị " + b.dataset.ma + "?", veDonVi); }
  };
  function themHang(k, f, cb) { var ds = main.querySelector('[data-ds="' + k + (cb ? ":" + cb : "") + '"]'); ds.insertAdjacentHTML("beforeend", f(cb ? { cb: cb, ct: "chi_bo" } : null)); ds.lastChild.querySelector("select").focus(); }

  var DOI = {
    ctNam: function (x) { ctNam = x.value; moMuc("ct"); }, ctLoc: function (x) { ctLoc = x.value; moMuc("ct"); },
    ky: function (x) { if (nhapDo && !window.confirm("Số liệu vừa nhập chưa gửi và chưa lưu nháp. Đổi sang tháng khác?")) { x.value = ky; return; } nhapDo = false; ky = x.value; veMau(); },
    kyXem: function (x) { ky = x.value; moMuc("tienDo"); }, kyDon: function (x) { if (nhapDo && !window.confirm("Phần lời vừa ghi chưa lưu. Đổi sang kỳ khác?")) { x.value = kyDon; return; } nhapDo = false; kyDon = x.value; moMuc("ky"); }, kyTh: function (x) { kyTh = x.value; moMuc("tongHop"); }, tu: function (x) { kyTh = ""; tu = x.value; moMuc("tongHop"); }, den: function (x) { kyTh = ""; den = x.value; moMuc("tongHop"); },
    kps: function (x) { $("so-lieu").hidden = x.checked; tinhTong(); },
    chiBo: function (x) { moChiBo(x.value); }, kpsCb: function (x) { x.closest(".mot-cb").querySelector("[data-than]").hidden = x.checked; tinhTong(); },
    vaiTro: function (x) { $("o-dv").hidden = x.value !== "don_vi"; $("o-mail").hidden = x.value === "don_vi"; },
    phuTrach: function (x) { x.disabled = true; goi("phanCong", { uyVien: x.value }).then(function () { bao("Đã giao người phụ trách tổng hợp."); return veDonVi(); }).catch(function (e) { x.disabled = false; if (toi) { bao(e.message); x.value = ch.phuTrach; } }); }
  };
  function haiKhop(f, ma) { var m = f.moi.value !== f.lai.value ? "Hai lần nhập mật khẩu mới không giống nhau." : yeuMatKhau(ma, f.moi.value); if (m) throw new Error(m); }
  var GUI = {
    vao: function (f) { return bam(f.ma.value, f.mk.value).then(function (k) { return goi("dangNhap", { ma: f.ma.value, khoa: k }); }).then(nhanPhien); },
    khai: function (f) { return goi("khaiNguoi", { hoTen: f.hoTen.value, chucVu: f.chucVu.value }).then(nhanPhien); },
    anToan: function (f) { return goi("luuAnToan", { nguoiKiem: f.nguoiKiem.value }).then(function () { bao("Đã lưu thiết lập an toàn."); return veQuanTri(); }); },
    xacNhanNk: function (f) { return goi("xacNhanNk", { ghiChu: f.ghiChu.value }).then(function () { bao("Đã ghi nhận lần kiểm tra."); return veNhatKy(); }); },
    saoLuu: function (f) {
      var mk = f.tep1.value; if (mk !== f.tep2.value) throw new Error("Hai lần nhập mật khẩu tệp không giống nhau."); if (mk.length < 12) throw new Error("Mật khẩu tệp cần ít nhất 12 ký tự."); if (mk === f.mk.value) throw new Error("Mật khẩu tệp phải khác mật khẩu đăng nhập.");
      return bam(toi.ma, f.mk.value).then(function (k) { return goi("saoLuu", { khoa: k }); }).then(function (d) { return AN_TOAN.dong(d, mk).then(function (b) { EXCEL.taiVe(b, "sao-luu-ktgs-" + d.luc.slice(0, 16).replace(" ", "-").replace(":", "") + ".ktgs"); }); }).then(function () { bao("Đã tải bản sao lưu. Chép vào 02 thiết bị của cơ quan rồi xóa khỏi thư mục Tải về."); return veQuanTri(); });
    },
    phucHoi: function (f) {
      tepMo = null; $("kq-ph").innerHTML = "";
      return f.tep.files[0].text().then(function (c) { return AN_TOAN.mo(c, f.mkTep.value); }).then(function (d) { return bam(toi.ma, f.mk.value).then(function (k) { return goi("thuPhucHoi", { khoa: k, tep: d }).then(function (x) { if (x.dat) tepMo = { khoa: k, tep: d }; ketQuaPh(x); }); }); });
    },
    khoiPhuc: function (f) { haiKhop(f, f.ma.value); return bam(f.ma.value, f.moi.value).then(function (k) { return goi("khoiPhuc", { maKP: f.kp.value, ma: f.ma.value, khoa: k }); }).then(function (h) { nhanPhien(h); bao("Đã nhận quyền quản trị."); }); },
    doi: function (f) { haiKhop(f, toi.ma); return Promise.all([bam(toi.ma, f.cu.value), bam(toi.ma, f.moi.value)]).then(function (k) { return goi("doiMatKhau", { khoa: k[0], khoaMoi: k[1] }); }).then(function (h) { nhanPhien(h); bao("Đã đổi mật khẩu."); }); },
    baoCao: function (f, b) { return guiMau(b, false); },
    loiKy: function (f) { return luuLoiKy(f).then(function () { bao("Đã lưu phần lời."); return veKy(); }); },
    luuCt: function (f) { return goi("luuChuongTrinh", { nam: ctX.nam, donVi: ctSua.donVi, luc: ctSua.luc, vanBan: f.vanBan.value, lyDo: f.lyDo ? f.lyDo.value : "", ct: docCt(f) }).then(function () { nhapDo = false; bao("Đã lưu chương trình năm " + ctX.nam + "."); return goi("toi"); }).then(function (h) { toi.canhBao = h.canhBao; return veCt(); }); },
    luuTK: function (f) { return goi("luuTaiKhoan", { moi: !!f.dataset.moi, tk: { ma: f.ma.value, ten: f.ten.value, vaiTro: f.vaiTro.value, donVi: f.donVi.value, email: f.vaiTro.value === "don_vi" ? "" : f.email.value, hoatDong: f.hoatDong.checked } }).then(function () { dongHop(); bao("Đã lưu tài khoản."); return muc === "donVi" ? veDonVi() : veTaiKhoan(); }); },
    luuDV: function (f) { return goi("luuDonVi", { moi: !!f.dataset.moi, dv: { ma: f.ma.value, ten: f.ten.value, loai: f.loai.value, batBuoc: f.batBuoc.checked, hoatDong: f.hoatDong.checked, chiBo: f.querySelector("#ds-cb") ? [].map.call(f.querySelectorAll(".dong-cb"), function (x) { return { ma: x.dataset.ma, ten: x.querySelector("[name=tenCb]").value, hd: x.querySelector("[name=hdCb]").checked }; }) : undefined } }).then(function () { dongHop(); bao("Đã lưu đơn vị."); return veDonVi(); }); },
    chuyen: function (f) {
      var ten = f.den.options[f.den.selectedIndex].text;
      if (!window.confirm("Chuyển quyền quản trị cho " + ten + "? Đồng chí sẽ phải đăng nhập lại.")) return Promise.resolve();
      return bam(toi.ma, f.mk.value).then(function (k) { return goi("chuyenQuanTri", { den: f.den.value, khoa: k }); }).then(function () { toi = null; thoat(); bao("Đã chuyển quyền quản trị cho " + ten + "."); });
    },
    maKP: function (f) { return bam(toi.ma, f.mk.value).then(function (k) { return goi("taoMaKhoiPhuc", { khoa: k }); }).then(function (m) { f.reset(); moHop('<h2 id="hop-h">Mã khôi phục quản trị</h2><p class="mk" style="margin-block:16px;font-size:22px">' + esc(m) + '</p><p>Chỉ hiện một lần, dùng được một lần. Vào trang đăng nhập, chọn “Quên mật khẩu” rồi “Tôi có mã khôi phục”.</p><div class="nut khong-in">' + nut("in", "In", "red") + nut("dong", "Đóng") + "</div>"); }); }
  };
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-viec], [data-muc]"); if (!b) return;
    if (b.dataset.muc) moMuc(b.dataset.muc); else BAM[b.dataset.viec](b);
  });
  document.addEventListener("submit", function (e) {
    var f = e.target, b = f.querySelector("button:not([type=button])"); e.preventDefault(); hienLoi(f);
    cho(b, Promise.resolve().then(function () { return GUI[f.dataset.gui](f, b); })).catch(function (x) { if (f.isConnected) hienLoi(f, x); });
  });
  document.addEventListener("change", function (e) {
    var x = e.target; if (x.dataset.doi) DOI[x.dataset.doi](x);
    // Đổi nơi giải quyết, đối tượng thì danh mục nội dung đổi theo
    var h = x.closest("[data-hang]"); if (!h || (x.name !== "dt" && x.name !== "ct")) return;
    var r = docHang(h), kl = h.dataset.hang === "kyLuat", moi = document.createElement("div"); if (x.name === "dt") { r.nd = []; r.ht = ""; }
    moi.innerHTML = (kl ? hangKyLuat : hangToCao)(r); moi = moi.firstChild; h.replaceWith(moi); moi.querySelector("[name=" + x.name + "]").focus(); tinhTong();
  });
  document.addEventListener("input", function (e) {
    var q = e.target.closest("form[data-gui=loiKy], form[data-gui=baoCao]"); if (q && e.target.tagName === "TEXTAREA") soatTen(q, e.target);
    if (e.target.closest("form[data-gui=luuCt]")) { if (e.target.inputMode === "numeric") e.target.value = e.target.value.replace(/\D/g, ""); nhapDo = true; khopCt(); }
    if (e.target.closest("form[data-gui=loiKy]")) nhapDo = true; var f = e.target.closest("form[data-gui=baoCao]"); if (!f) return;
    if (e.target.inputMode === "numeric") e.target.value = e.target.value.replace(/\D/g, "");
    nhapDo = true; tinhTong();
  });
  // Phiếu mật khẩu chỉ hiện một lần nên không đóng bằng phím Esc
  hop.addEventListener("cancel", function (e) { if (hop.dataset.giu) e.preventDefault(); });
  window.addEventListener("beforeunload", function (e) { if (nhapDo) e.preventDefault(); });

  /* ---------- Khởi động ---------- */
  if (!K.isHttp(C.BAO_CAO_API_URL)) main.innerHTML = '<section class="panel vao"><h2>Trang báo cáo đang được chuẩn bị</h2><p class="muted">Đơn vị cần gửi báo cáo ngay thì liên hệ UBKT Đảng ủy xã.</p><p style="margin-top:16px"><a class="btn red" href="index.html#bao-cao">Đến mục báo cáo</a></p></section>';
  else if (!window.crypto || !crypto.subtle) main.innerHTML = '<section class="panel vao"><h2>Trình duyệt không hỗ trợ</h2><p class="muted">Mở trang bằng Chrome, Edge hoặc Safari bản mới.</p></section>';
  else if (sessionStorage.getItem(KHO)) goi("toi").then(nhanPhien, function (e) { sessionStorage.removeItem(KHO); veVao(); bao(e.message); });
  else veVao();
})();
